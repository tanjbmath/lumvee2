// Reproducible capacity fixture: all current civic sites, including the
// optional Modern projects that remain visible in Space. Not a save import.
import {snapshot} from '../modern/fixture.js';
import {sectors} from '../../src/settlement/definitions.js';
import {spaceLandmarksByDistrict} from '../../src/settlement/space-landmarks.js';
import {modernDiscoveryKind} from '../../src/settlement/modern-discoveries.js';

const quarter=Math.PI/2;
// Per district: Modern commission, first Space project, second Space project.
const sites={
 industry:[[1,-40.6,14.55,quarter],[2,-49.7,16,Math.PI],[1,-36.48,16.93,Math.PI]],
 residential:[[1,10.8,-50.1,0],[2,28.83,39.3,Math.PI],[2,28.75,43.46,Math.PI]],
 agriculture:[[1,-14.6,28.15,Math.PI],[2,-14.6,37.8,-quarter],[1,-17.87,27.99,Math.PI]],
 entertainment:[[1,36.6,29.85,Math.PI],[2,36.25,39.45,quarter],[1,40.68,29.26,Math.PI]],
 education:[[1,21.5,-50.05,0],[2,28.9,-50.55,0],[2,29.25,-53.86,Math.PI]],
 commerce:[[1,59.25,-18.15,Math.PI],[2,70.8,-18.4,Math.PI],[1,63.35,-20.93,-quarter]],
 environment:[[1,48.85,29.25,Math.PI],[2,60.65,30.8,Math.PI],[1,52.95,26.94,-quarter]],
 healthcare:[[1,21.6,50.4,Math.PI],[2,8.85,50.6,Math.PI],[1,17.47,49.79,Math.PI]],
};
export function fullReserveTown(space=true){
  const state=snapshot('modern');
  // Fix the tight crop aisle in this demo fixture only. Never relocate a save.
  state.buildings.find(p=>p.id==='barley').z=12;
  if(space)for(const pose of state.buildings)pose.era='space';
  state.reserveTiers=Object.fromEntries(Object.keys(sectors).map(sector=>[sector,space?2:1]));
  for(const [sector,placements] of Object.entries(sites)){
    for(const [i,[reserve,x,z,angle]] of placements.entries()){
      if(i>0&&!space)break;
      const kind=i===0?modernDiscoveryKind[sector]:spaceLandmarksByDistrict[sector][i-1];
      state.buildings.push({id:'reserve-demo-'+kind,kind,sector,level:1,era:i===0?'modern':'space',reserve,x,z,angle});
    }
  }
  return state;
}
