import { clamp } from './definitions.js';

export const carrotModels = ['carrotSeedling','carrotYoung','carrotGrowing','carrotMature'];
export const pastureOf = state => state.buildings.find(pose=>pose.kind==='pasture' && pose.sector==='agriculture');
export const newCow = () => ({x:-1.25,z:-.9,facing:0,phase:'idle',elapsed:0,round:0,feedUntil:0});
const points = [[1.35,-.9],[1.35,.75],[-1.35,.75],[-1.35,-.9]];
const feed = {x:0,z:1.25};

export function validFarmExtras(state) {
  const field = state.cropField;
  if (field != null && !state.buildings.some(p=>p.id===field && p.kind==='secondField' && p.sector==='agriculture')) return false;
  const pastures = state.buildings.filter(p=>p.kind==='pasture');
  if (pastures.length>1 || pastures.some(p=>p.sector!=='agriculture')) return false;
  const cow = state.cow;
  if (!pastures.length) return cow == null;
  return cow && [cow.x,cow.z,cow.facing,cow.elapsed,cow.feedUntil].every(Number.isFinite)
    && Math.abs(cow.x)<=1.5 && Math.abs(cow.z)<=1.4 && cow.elapsed>=0 && cow.feedUntil>=0
    && ['idle','walk','eat'].includes(cow.phase) && Number.isSafeInteger(cow.round) && cow.round>=0;
}

// Local coordinates keep the animal within its enclosure even when the player rotates or moves it.
export function cowWorld(pose,cow) {
  const c=Math.cos(pose.angle), s=Math.sin(pose.angle);
  return {x:pose.x+c*cow.x+s*cow.z,z:pose.z-s*cow.x+c*cow.z,angle:pose.angle+cow.facing};
}

export function stepCow(state,dt) {
  const cow=state.cow;
  if (!cow || !pastureOf(state)) return;
  const feeding=state.time<cow.feedUntil;
  const [x,z]=points[cow.round%points.length];
  const target=feeding?feed:{x,z};
  const dx=target.x-cow.x,dz=target.z-cow.z,gap=Math.hypot(dx,dz);
  if (feeding || cow.phase==='walk') {
    if (gap>.035) {
      const step=Math.min(gap,dt*.82);
      cow.x+=dx/gap*step; cow.z+=dz/gap*step;
      cow.facing=Math.atan2(dx,dz); cow.phase='walk'; cow.elapsed=0;
      return;
    }
    cow.x=target.x; cow.z=target.z;
    if (feeding) {cow.phase='eat';cow.facing=0;cow.elapsed=0;return;}
    cow.phase='eat';cow.elapsed=0;
    return;
  }
  cow.elapsed+=dt;
  if(cow.phase==='eat' && cow.elapsed>=5){cow.phase='idle';cow.elapsed=0;}
  if(cow.phase==='idle' && cow.elapsed>=3){cow.round++;cow.phase='walk';cow.elapsed=0;}
}

export function cropStage(growth) {
  return growth<=0 ? -1 : Math.min(3,Math.floor(clamp(growth,0,1)*4));
}
