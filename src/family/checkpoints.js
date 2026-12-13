import { decodeSettlement } from '../settlement/simulation.js';

const checkpointInterval = 60_000;

export function profileStorage(source,onIssue,onStatus) {
  const key = `lumvee-epochs:pending:${source.uid}:${source.id}`;
  let { encoded,revision } = source;
  let desired = encoded;
  let attempt = null, timer = null, inFlight = null, stale = false, reportedIssue = false, savedAt = source.savedAt ?? null;

  try {
    const pending = JSON.parse(sessionStorage.getItem(key));
    if (pending?.base === revision) {
      desired = pending.desired;
      attempt = pending.attempt;
    } else if (pending?.attempt?.token && pending.attempt.token === source.token) {
      desired = pending.desired;
    }
    // Ignore a broken browser checkpoint while preserving the last good cloud save.
    if (desired !== encoded) decodeSettlement(desired);
  } catch {
    desired = encoded;
    attempt = null;
  }
  const state = decodeSettlement(desired);

  function remember() {
    try {
      if (desired === encoded) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key,JSON.stringify({base:revision,desired,attempt}));
    } catch { /* The active tab can still retry saving to the cloud. */ }
  }

  function schedule() {
    if (!stale && !inFlight && timer === null && desired !== encoded) timer = setTimeout(flush,checkpointInterval);
  }

  function flush() {
    clearTimeout(timer);
    timer = null;
    if (inFlight) return inFlight;
    if (stale) return Promise.resolve(false);
    if (desired === encoded) {
      onStatus?.(!navigator.onLine ? 'offline' : savedAt ? 'saved' : 'pending',savedAt);
      return Promise.resolve(true);
    }
    onStatus?.('saving',savedAt);
    attempt ??= { token:crypto.randomUUID(), encoded:desired };
    remember();
    inFlight = source.commit(revision,attempt.token,attempt.encoded).then(next => {
      if (next === null) {
        stale = true;
        onStatus?.('conflict',savedAt);
        onIssue('A newer save exists for this child. Return to Family lodge and reopen the profile.');
        return false;
      }
      revision = next.revision;
      savedAt = next.savedAt;
      encoded = attempt.encoded;
      attempt = null;
      remember();
      onStatus?.('saved',savedAt);
      reportedIssue = false;
      return true;
    }).catch(() => {
      onStatus?.('offline',savedAt);
      if (!reportedIssue) onIssue('Couldn’t reach this child’s cloud save. Keep this tab open to retry.');
      reportedIssue = true;
      return false;
    }).finally(() => {
      inFlight = null;
      schedule();
    });
    return inFlight;
  }

  function transact(prepare,change) {
    prepare();
    const result = change?.();
    desired = JSON.stringify(state);
    remember();
    if (desired !== encoded) onStatus?.(navigator.onLine ? 'pending' : 'offline',savedAt);
    schedule();
    return Promise.resolve(result);
  }

  schedule();
  return { state,transact,flush,name:source.name,savedAt:()=>savedAt };
}
