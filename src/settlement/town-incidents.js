export const incidentTiming = {
  first: [115, 205],
  between: [220, 390],
  recoveryStart: .65,
};

export const townIncidents = {
  outbreak: {
    site: 'willowrest-clinic', duration: 50, icon: 'care',
    title: 'Illness outbreak', message: 'Willowrest Clinic has set out extra care supplies.',
    recovery: 'The outbreak is easing. The clinic is packing away its supplies.',
  },
  drought: {
    site: 'barley', duration: 52, icon: 'sun',
    title: 'Dry spell', message: 'Dust is blowing over the fields. Water buckets are ready.',
    recovery: 'The dust is settling, and the fields are getting water.',
  },
  fire: {
    site: 'shop', duration: 38, icon: 'spark',
    title: 'Workshop fire', message: 'A small fire has started by the workshop. Water buckets are ready.',
    recovery: 'The flames are out. The last of the smoke is clearing.',
  },
  storm: {
    site: 'fernbank-nursery', duration: 44, icon: 'waves',
    title: 'Fernbank storm', message: 'A heavy shower is passing over the nursery.',
    recovery: 'The rain is easing over Fernbank.',
  },
  accident: {
    site: 'coppercross-market', duration: 40, icon: 'storage',
    title: 'Market mishap', message: 'A stack of crates toppled at Coppercross. Everyone is safe.',
    recovery: 'The fallen crates have been gathered for cleanup.',
  },
};

function scheduledAt(time, [min,max], random) {
  return time + min + (max-min)*random();
}

export function restoreIncidents(value, state) {
  if (!value || !Number.isFinite(value.nextAt) || value.nextAt < 0) return null;
  const lastKind = Object.hasOwn(townIncidents,value.lastKind) ? value.lastKind : null;
  const active = value.active;
  const spec = active && Object.hasOwn(townIncidents,active.kind) && townIncidents[active.kind];
  const valid = spec && Number.isFinite(active.startedAt) && active.startedAt >= 0
    && active.startedAt <= state.time && state.time < active.startedAt + spec.duration
    && state.buildings.some(site=>site.id===spec.site);
  return { nextAt:value.nextAt, lastKind, active:valid ? { kind:active.kind, startedAt:active.startedAt } : null };
}

export function stepIncidents(state, random = Math.random) {
  const schedule = state.incidents ??= {
    nextAt:scheduledAt(state.time,incidentTiming.first,random), lastKind:null, active:null,
  };
  if (schedule.active) {
    const {kind,startedAt} = schedule.active;
    if (state.time < startedAt + townIncidents[kind].duration) return;
    schedule.active = null;
  }
  if (state.time < schedule.nextAt) return;
  const available = Object.keys(townIncidents).filter(kind => kind !== schedule.lastKind
    && !state.jobs.some(job=>job.pose.id===townIncidents[kind].site)
    && state.buildings.some(site=>site.id===townIncidents[kind].site));
  if (available.length === 0) return;
  const kind = available[Math.floor(random()*available.length)];
  schedule.active = { kind, startedAt:state.time };
  schedule.lastKind = kind;
  schedule.nextAt = scheduledAt(state.time+townIncidents[kind].duration,incidentTiming.between,random);
}

export function activeTownIncident(state) {
  const active = state.incidents?.active;
  if (!active) return null;
  const spec = townIncidents[active.kind];
  const site = state.buildings.find(pose=>pose.id===spec.site);
  if (!site) return null;
  const elapsed = state.time-active.startedAt;
  return { active,spec,site,elapsed,recovering:elapsed >= spec.duration*incidentTiming.recoveryStart };
}
