const outdoorRoles = new Set(['chop', 'mine', 'farm']);
const nextPhase = new Map([
  ['work', 'pick'], ['till', 'plant'], ['plant', 'water'], ['water', 'grow'], ['harvest', 'leaveField'],
]);

export function firstPlayStage(state) {
  if (state.lessons.length || state.jobs.length) return null;
  return ['worker', 'quiz'].includes(state.firstPlayGuide) ? state.firstPlayGuide : null;
}

export const isGuideWorker = person => outdoorRoles.has(person?.role);

// Watch actual work, not time spent following the worker on their way there.
export function watchFirstTask() {
  let target, phase, watched = 0;
  return (person, before, seconds) => {
    if (target !== person || phase !== before || !nextPhase.has(before)) watched = 0;
    target = person;
    phase = before;
    if (!isGuideWorker(person) || !nextPhase.has(before)) return false;
    watched += seconds;
    return watched >= .75 && nextPhase.get(before) === person.phase;
  };
}

export function firstReadyDistrict(districts, isReady, preferred) {
  if (preferred && isReady(preferred)) return preferred;
  return districts.find(isReady) ?? null;
}
