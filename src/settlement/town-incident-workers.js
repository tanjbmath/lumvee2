import { entrance, makeNavigation } from './layout.js';

const actions = {
  fire: { alarm:true, tool:'bucket', work:'water', cleanup:'pick' },
  storm: { alarm:true, tool:'sack', work:'drop', cleanup:'pick' },
  accident: { alarm:true, tool:'crate', work:'drop', cleanup:'pick' },
  drought: { alarm:false, tool:'bucket', work:'water', cleanup:'water' },
  outbreak: { alarm:false, tool:'mug', work:'pour', cleanup:'drop' },
};

const walkingSpeed = 2.15;
const runningSpeed = 3.45;
const handoffSeconds = 1.6;
const alertSeconds = 1;
const regroupSeconds = 1.3;

function measuredPath(points) {
  const legs = [];
  let length = 0;
  for (let i=1;i<points.length;i++) {
    const from = points[i-1], to = points[i];
    const size = Math.hypot(to.x-from.x,to.z-from.z);
    if (size < .01) continue;
    legs.push({from,to,size,start:length});
    length += size;
  }
  return {legs,length};
}

function atDistance(path,distance) {
  const leg = path.legs.find(leg=>distance<leg.start+leg.size) ?? path.legs.at(-1);
  const t = Math.min(1,(distance-leg.start)/leg.size);
  return { x:leg.from.x+(leg.to.x-leg.from.x)*t, z:leg.from.z+(leg.to.z-leg.from.z)*t,
    facing:Math.atan2(leg.to.x-leg.from.x,leg.to.z-leg.from.z) };
}

export function planIncidentWorkers(incident,placements,ownedPlots) {
  const {site,active,spec} = incident;
  const setup = actions[active.kind];
  const navigation = makeNavigation(placements,ownedPlots);
  return [-1,1].flatMap((side,index)=>{
    const work = navigation.project(entrance(site,1.35,side*2.6));
    const supply = navigation.project(entrance(site,5.5,side*4.2));
    if (!work || !supply) return [];
    const route = navigation.route(work,supply);
    if (!route) return [];
    const points = [work,...route];
    const away = measuredPath(points);
    if (away.length < 1 || away.length > 10) return [];
    const back = measuredPath(points.toReversed());
    return [{ away,back,setup,delay:index*1.5,duration:spec.duration,index }];
  });
}

export function incidentWorkerPose(plan,elapsed,recovering,reducedMotion=false) {
  const {setup,away,back,delay,duration} = plan;
  const time = elapsed-delay;
  const runEnd = alertSeconds+away.length/runningSpeed;
  const alarmTime = runEnd+regroupSeconds;
  const walkTime = away.length/walkingSpeed;
  const cycle = walkTime*2+handoffSeconds+.6;
  if (reducedMotion) return { ...atDistance(back,back.length),motion:'idle',tool:setup.tool };
  if (time < 0) return setup.alarm ? { ...atDistance(away,0),motion:'talk',alert:true } : null;
  if (setup.alarm && time < alarmTime) {
    if (time >= runEnd) return { ...atDistance(back,0),motion:'talk',alert:true,clipTime:time-runEnd };
    const running = time >= alertSeconds;
    const position = running ? atDistance(away,(time-alertSeconds)*runningSpeed) : atDistance(back,back.length);
    return { ...position,
      motion:running?'run':'talk',alert:true,clipTime:time };
  }
  const helpingTime = time-(setup.alarm ? alarmTime : 0);
  const rounds = Math.floor((duration-delay-(setup.alarm ? alarmTime : 0)-.7)/cycle);
  if (helpingTime >= rounds*cycle) return null;
  const step = helpingTime%cycle;
  if (step < walkTime) return { ...atDistance(back,step*walkingSpeed),motion:'walk',tool:setup.tool,clipTime:step };
  if (step < walkTime+handoffSeconds) {
    const motion = recovering ? setup.cleanup : setup.work;
    return { ...atDistance(back,back.length),motion,tool:motion==='pick'?null:setup.tool,clipTime:step-walkTime };
  }
  const returnTime = step-walkTime-handoffSeconds;
  return { ...atDistance(away,returnTime*walkingSpeed),motion:returnTime<walkTime?'walk':'idle',
    tool:recovering && setup.cleanup==='pick' ? setup.tool : null,clipTime:returnTime };
}
