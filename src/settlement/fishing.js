import {riverAt,riverHalfWidth,clamp} from './definitions.js';
import {entrance,makeNavigation} from './layout.js';

export const fishingReward='river-fishing';
export const fishingPhases=['fishTravel','fishCast','fishWait','fishReel','fishPack','fishCarry','fishDrop'];
export const fishingAtBank=['fishCast','fishWait','fishReel','fishPack'];
export const fishingWithRod=['fishCast','fishWait','fishReel'];
export const fishingWithCargo=(phase,elapsed)=>phase==='fishCarry'||(phase==='fishPack'&&elapsed>=.62)||(phase==='fishDrop'&&elapsed<.55);
export const fishingAssets=['fishingRod','fishingFloat','riverFish','fishBarrel'];
export const waterHeight=-.30;

// No permanent structure or new currency. Find a clear dry bank, a catch
// point inside the water, and a route to an actual completed granary.
export function fishingPlan(placements,ownedPlots,nav=makeNavigation(placements,ownedPlots)){
  const granary=placements.find(p=>p.kind==='granary'&&p.sector==='agriculture');
  if(!granary)return null;
  const destination=entrance(granary);
  if(!nav.clear(destination))return null;
  for(const z of [10,14,18,7,21]){
    const bank={x:riverAt(z)+riverHalfWidth(z)+1.05,z};
    const water={x:riverAt(z)+riverHalfWidth(z)*.35,z};
    if(nav.clear(bank)&&nav.route(bank,destination))return {bank,water,destination,granaryId:granary.id};
  }
  return null;
}

// The float is cast through an arc, bobs on the river, then rises with
// the catch. Every transform is reproducible from the saved task timer.
export function fishingMotion(phase,elapsed,duration){
  const t=clamp(elapsed/Math.max(.001,duration),0,1);
  if(phase==='fishCast')return {pitch:.18+1.02*Math.sin(t*Math.PI/2),reach:t,height:.7*Math.sin(Math.PI*t),reel:0};
  if(phase==='fishWait')return {pitch:1.2+.025*Math.sin(elapsed*4),reach:1,height:.035*Math.sin(elapsed*5)-(t>.85?.07:0),reel:0};
  if(phase==='fishReel')return {pitch:1.2-.95*t,reach:1-.8*t,height:.68*Math.sin(Math.PI*t/2),reel:elapsed*10};
  return {pitch:.25,reach:.2,height:0,reel:0};
}
