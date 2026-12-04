import { isIndustrialOrLater } from './building-eras.js';

export const incidentTiming = {
  first: [115, 205],
  between: [220, 390],
  retry: [75, 130],
  recoveryStart: .65,
};

const readiness = { level:5, perMissingLevel:.018, missingSupport:.04 };
const recoveryBudget = {
  goldShare:.35, resourceShare:.30, earlyGrowth:.20, growthPerLevel:.40,
  maxResourceScale:5, maxGoldScale:60, goldUpkeep:.125, prosperityGold:12_000, maxProsperityBonus:.35,
  industrialScale:1.15,
};

export const townIncidents = {
  outbreak: {
    site: 'willowrest-clinic', sector: 'healthcare', duration: 50, icon: 'care', chance: .06, severity:1.15,
    support: ['apothecary','birchInfirmary','recoveryLodge'], cost: {gold:30,resource:22},
    title: 'Illness outbreak', message: 'Willowrest Clinic has set out extra care supplies.',
    recovery: 'The outbreak is easing. A herbalist or infirmary helps prevent future outbreaks.',
  },
  drought: {
    site: 'barley', sector: 'agriculture', duration: 52, icon: 'sun', chance: .06, severity:1.05,
    support: ['farmWell','irrigationWheel'], cost: {gold:0,resource:28},
    title: 'Dry spell', message: 'Dust is blowing over the fields. Water buckets are ready.',
    recovery: 'The fields are getting water. A farm well helps crops weather dry spells.',
  },
  fire: {
    site: 'shop', sector: 'industry', duration: 38, icon: 'spark', chance: .06, severity:1.30,
    support: ['well'], cost: {gold:36,resource:16},
    title: 'Workshop fire', message: 'Workers are rushing for buckets to put out a fire by the workshop.',
    recovery: 'The flames are out. A town well helps crews contain future fires.',
  },
  storm: {
    site: 'fernbank-nursery', sector: 'environment', duration: 44, icon: 'waves', chance: .05, severity:1.1,
    support: ['rangersLodge'], cost: {gold:28,resource:20},
    title: 'Fernbank storm', message: 'A heavy shower is passing over the nursery. Workers are securing supplies.',
    recovery: 'The rain is easing. Rangers help Fernbank prepare for severe weather.',
  },
  accident: {
    site: 'coppercross-market', sector: 'commerce', duration: 40, icon: 'storage', chance: .06, severity:.75,
    support: ['tradersHall','weighHouse','exchange'], cost: {gold:18,resource:0},
    title: 'Market mishap', message: 'Crates toppled at Coppercross. Workers jumped clear and are tidying up.',
    recovery: 'The crates are gathered. Better market facilities make handling goods safer.',
  },
};

function scheduledAt(time, [min,max], random) {
  return time + min + (max-min)*random();
}

export function incidentChance(state,kind) {
  const {sector,chance,support} = townIncidents[kind];
  const levelGap = Math.max(0,readiness.level-state.districts[sector].level);
  const prepared = state.buildings.some(site=>support.includes(site.kind));
  const saferWorkshop = kind==='fire' && state.buildings.some(site=>site.id==='shop'&&isIndustrialOrLater(site.era));
  return (chance + levelGap*readiness.perMissingLevel + (prepared ? 0 : readiness.missingSupport)) * (saferWorkshop ? .78 : 1);
}

function spendRecoveryCost(state, spec) {
  const district = state.districts[spec.sector];
  const matureLevels = Math.max(0,district.level-2);
  const earlyScale = district.level === 1 ? 1 : 1+recoveryBudget.earlyGrowth;
  const industry = matureLevels > 0 && state.buildings.some(site=>site.id===spec.site && isIndustrialOrLater(site.era));
  const scale = (earlyScale + matureLevels*recoveryBudget.growthPerLevel*spec.severity)
    * (industry ? recoveryBudget.industrialScale : 1);
  const prosperity = matureLevels > 0 ? Math.min(1,state.gold/recoveryBudget.prosperityGold) : 0;
  // Established districts have more stock and equipment to restore after an incident.
  // Keep the growth curve separate from local materials and cap both the sticker price and affordable spend.
  const upkeep = matureLevels**2*recoveryBudget.goldUpkeep*spec.severity;
  const goldScale = Math.min(recoveryBudget.maxGoldScale,(scale+upkeep)*(1+prosperity*recoveryBudget.maxProsperityBonus));
  const resourceScale = Math.min(recoveryBudget.maxResourceScale,scale);
  const gold = Math.min(Math.round(spec.cost.gold*goldScale),Math.floor(state.gold*recoveryBudget.goldShare));
  const resource = Math.min(Math.round(spec.cost.resource*resourceScale),Math.floor(district.resource*recoveryBudget.resourceShare));
  state.gold -= gold;
  district.resource -= resource;
  return {gold,resource};
}

function restoreCost(value, maximum) {
  return Number.isSafeInteger(value) && value >= 0 && value <= maximum ? value : 0;
}

export function restoreIncidents(value, state) {
  if (!value || !Number.isFinite(value.nextAt) || value.nextAt < 0) return null;
  const lastKind = Object.hasOwn(townIncidents,value.lastKind) ? value.lastKind : null;
  const active = value.active;
  const spec = active && Object.hasOwn(townIncidents,active.kind) && townIncidents[active.kind];
  const valid = spec && Number.isFinite(active.startedAt) && active.startedAt >= 0
    && active.startedAt <= state.time && state.time < active.startedAt + spec.duration
    && state.buildings.some(site=>site.id===spec.site);
  const cost = valid ? {
    gold:restoreCost(active.cost?.gold,Math.round(spec.cost.gold*recoveryBudget.maxGoldScale)),
    resource:restoreCost(active.cost?.resource,Math.round(spec.cost.resource*recoveryBudget.maxResourceScale)),
  } : null;
  return { nextAt:value.nextAt, lastKind, active:valid ? { kind:active.kind, startedAt:active.startedAt, cost } : null };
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
  // Leave room for a quiet check so preparedness lowers actual incident frequency.
  let roll = random();
  const kind = available.find(kind=>(roll -= incidentChance(state,kind)) < 0);
  if (!kind) {
    schedule.nextAt = scheduledAt(state.time,incidentTiming.retry,random);
    return;
  }
  const cost = spendRecoveryCost(state,townIncidents[kind]);
  schedule.active = { kind, startedAt:state.time, cost };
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
