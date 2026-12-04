import { modernSiteOrLater, spaceSite } from './building-eras.js';
import { buildings } from './definitions.js';
import { millPoint } from './industrial-work.js';

export const modernWorkPhases = ['modernApproach','modernPrepare','modernWork','modernFinish'];

export const modernWorkSpecs = {
  workshop: {side:-.3, task:'Repairing a timber crate', motion:'hammer', tool:'mallet', finish:'pick', time:3.3, after:'wood'},
  cabin: {side:.34, task:'Watering the doorstep planters', motion:'water', tool:'bucket', finish:'drop', time:2.5, after:'door'},
  field: {side:.28, task:'Checking the crop moisture sensor', motion:'talk', finish:'cheer', time:2.1, after:'field'},
  secondField: {side:.28, task:'Checking the crop moisture sensor', motion:'talk', finish:'cheer', time:2.1, after:'field'},
  farmWell: {side:.26, task:'Regulating the irrigation flow', motion:'talk', finish:'talk', time:3.05, after:'field'},
  camp: {side:-.25, task:'Putting on a show for the neighbourhood', prepare:'drop', motion:'cheer', finish:'play', time:3.4, after:'social'},
  school: {side:-.3, task:'Trying an experiment on the discovery bench', motion:'pour', tool:'mug', finish:'cheer', time:3.05, after:'door'},
  tradeStall: {side:.28, task:'Sorting and checking the incoming cargo', prepare:'drop', motion:'talk', finish:'pick', time:2.7, after:'drop', cargo:true},
  nursery: {side:-.3, task:'Sorting returns at the greenhouse', motion:'pick', finish:'drop', time:2.5, after:'tendReturn'},
  clinic: {side:-.3, task:'Packing a first-aid supply kit', motion:'pick', finish:'drop', time:2.5, after:'careSupplies'},
};

const spaceTasks = {
  workshop: {task:'Tuning a survey rover'},
  cabin: {task:'Testing the rooftop water loop'},
  field: {task:'Reading a soil sensor in the grow arches'},
  secondField: {task:'Testing water-smart crop beds'},
  farmWell: {task:'Setting the irrigation controller'},
  camp: {task:'Testing the constellation light controls'},
  school: {task:'Testing how the observatory dome turns',motion:'talk',tool:null},
  tradeStall: {task:'Weighing a cargo pod before dispatch'},
  nursery: {task:'Checking a water filter',motion:'water',tool:'bucket'},
  clinic: {task:'Packing supplies into a care pod'},
};
const spaceWorkSpecs = Object.fromEntries(Object.entries(spaceTasks)
  .map(([kind,task])=>[kind,{...modernWorkSpecs[kind],...task}]));

export function modernWorkStation(pose) {
  const kind = modernSiteOrLater(pose);
  const spec = (spaceSite(pose) ? spaceWorkSpecs : modernWorkSpecs)[kind];
  if (!spec) return null;
  const {width,depth} = buildings[kind];
  const offset = spec.side * width;
  const reach = depth / 2 + .2;
  return { kind, spec, target:millPoint(pose,offset,reach+.78), facing:millPoint(pose,offset,reach) };
}

export function modernWorkVisual(pose, person) {
  const stage = {modernApproach:'approach',modernPrepare:'prepare',modernWork:'work',modernFinish:'finish'}[person.phase];
  if (!stage) return null;
  const station = modernWorkStation(pose);
  if (!station) return null;
  const progress = person.duration ? Math.min(1, person.elapsed / person.duration) : 0;
  // Swing repeats in the rendered 1.35s hammer clip; pickup/pour play once over the whole phase.
  const swing = (person.elapsed % 1.35) / 1.35;
  const contact = stage==='work' && (station.spec.motion==='hammer'
    ? swing >= .48 && swing < .64 : progress >= .30 && progress < .74);
  return { id:pose.id, kind:station.kind, spec:station.spec, stage, progress, contact, target:station.target, facing:station.facing };
}
