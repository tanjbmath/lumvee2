import { industrialEra } from './building-eras.js';
import { buildings } from './definitions.js';
import { millPoint } from './industrial-work.js';

export const stationSpecs = {
  residential:{type:'maintenance',motion:'hammer',tool:'mallet',activity:'Maintaining the brick houses',after:'door',duration:3.1},
  education:{type:'drafting',motion:'talk',activity:'Drawing plans at the survey table',after:'door',duration:3.5},
  commerce:{type:'weighing',motion:'talk',tool:'crate',activity:'Weighing a freight crate',after:'drop',duration:2.4},
  environment:{type:'pump',motion:'water',tool:'bucket',activity:'Pumping water for the nursery',after:'tendReturn',duration:2.3},
  healthcare:{type:'supplies',motion:'drop',tool:'crate',activity:'Stocking the clinic supply station',after:'careSupplies',duration:1.65},
};
export const industrialServicePhases = ['industrialApproach','industrialService'];

export function industrialService(pose) {
  if (pose?.era!==industrialEra || !Object.hasOwn(stationSpecs,pose.sector) || pose.kind==='orchard' || pose.kind==='lanternPost') return null;
  const {width,depth} = buildings[pose.kind];
  const spec = stationSpecs[pose.sector];
  const side = spec.type==='weighing' ? width*.22 : -width*.30;
  const reach = depth/2+.21;
  return { spec,side,reach,target:millPoint(pose,side,reach+.85),facing:millPoint(pose,side,reach) };
}
