import { entrance, makeNavigation } from './layout.js';
import { distance } from './definitions.js';

export const barrowReward='wheelbarrow-haulage';
export const barrowPhases=['barrowFetch','barrowLoad','barrowPush','barrowUnload','barrowReturn','barrowPark'];
export const barrowMoving=['barrowPush','barrowReturn','barrowPark'];
export const barrowAttached=['barrowLoad','barrowPush','barrowUnload','barrowReturn','barrowPark'];
export const barrowLoaded=(phase,elapsed)=>phase==='barrowPush'||(phase==='barrowLoad'&&elapsed>=.6)||(phase==='barrowUnload'&&elapsed<.6);
export const barrowScale=1.24;
export const barrowOffset=.75;

// The worker is the route anchor, so include the entire cart ahead of them in
// the conservative swept clearance. Fall back to normal carrying if blocked.
export function planBarrow(placements,ownedPlots){
  const joinery=placements.find(p=>p.kind==='joinery'&&p.sector==='industry');
  const shop=placements.find(p=>p.id==='shop');
  if(!joinery||!shop)return null;
  const nav=makeNavigation(placements,ownedPlots,1.48);
  const choices=pose=>[0,-1.15,1.15,-2,2].flatMap(side=>[2.25,3.25].map(offset=>({...entrance(pose,offset,side),angle:pose.angle}))).filter(point=>nav.clear(point));
  for(const start of choices(joinery))for(const end of choices(shop)){
    if(distance(start,end)<2.8)continue;
    const path=nav.route(start,end);
    if(path)return {start,end,nav,joineryId:joinery.id,shopId:shop.id};
  }
  return null;
}

export function barrowPose(anchor,angle){
  return {x:anchor.x+Math.sin(angle)*barrowOffset,z:anchor.z+Math.cos(angle)*barrowOffset,angle};
}
