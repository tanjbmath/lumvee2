import { makeNavigation } from './layout.js';
import { sectors } from './definitions.js';

export const animalRewards = [
  { id:'woodland-deer', sector:'environment', model:'deer', label:'Deer are browsing along Fernbank’s woodland edge.',
    homes:[[47,15],[50,10]], size:1.86, range:1.8, speed:.89, rest:5, browse:'Eating',
    eligible:state=>state.buildings.some(pose=>['rangersLodge','orchard'].includes(pose.kind)) },
  { id:'village-dog', sector:'residential', model:'villageDog', label:'A dog has made its home in Hearthside.',
    homes:[[9,-11],[15,-9]], size:1.15, range:1.85, speed:1.18, rest:3.5, browse:'Idle_2_HeadLow',
    eligible:state=>Boolean(state.recruits.residential) },
  { id:'farm-chickens', sector:'agriculture', model:'chicken', label:'Chickens have arrived in Sunmeadow.',
    homes:[[-5.3,7.8],[-5.1,15.5],[-6.4,19]], size:.65, range:.66, speed:.56, rest:2,
    eligible:state=>Boolean(state.recruits.agriculture) && state.buildings.some(pose=>pose.kind==='farmWell') },
  { id:'pasture-sheep', sector:'agriculture', model:'sheep', label:'Sheep are grazing in Sunmeadow.',
    homes:[[-15.8,15.6],[-16.9,18.4]], size:1.27, range:1.16, speed:.66, rest:6, browse:'Idle_Eating',
    eligible:state=>Boolean(state.cow) },
];

export function animalRoutes(reward, placements, ownedPlots) {
  const navigation = makeNavigation(placements,ownedPlots,reward.size * .44);
  const [left,right,top,bottom] = sectors[reward.sector].bounds;
  const sites = [];
  for (let z = top + 1.2; z < bottom - 1; z += 1.4) {
    for (let x = left + 1.2; x < right - 1; x += 1.4) sites.push({x,z});
  }
  const routes = [];
  for (const [homeX,homeZ] of reward.homes) {
    const distance = point => Math.hypot(point.x-homeX,point.z-homeZ);
    for (const center of [...sites].sort((a,b)=>distance(a)-distance(b))) {
      const { x, z } = center, radius = reward.range;
      if (routes.some(route=>Math.hypot(route.center.x-x,route.center.z-z) < radius * 2 + .55)) continue;
      const points = [{x:x-radius,z},{x:x+radius*.65,z:z-radius*.63},{x:x+radius*.58,z:z+radius*.76}];
      if (points.some((p,index)=>p.x < left || p.x > right || p.z < top || p.z > bottom
        || !navigation.lineClear(p,points[(index+1)%points.length]))) continue;
      routes.push({ center, points });
      break;
    }
  }
  return routes;
}

export function animalPose(reward, route, time, index) {
  const legs = route.points.map((from,i) => {
    const to = route.points[(i+1)%route.points.length];
    return { from, to, seconds:Math.hypot(to.x-from.x,to.z-from.z)/reward.speed };
  });
  const rest = reward.rest + index * .43;
  const duration = legs.reduce((sum,leg)=>sum+leg.seconds+rest,0);
  let elapsed = (time + index*5.13) % duration;
  for (const [i,leg] of legs.entries()) {
    if (elapsed >= leg.seconds + rest) {
      elapsed -= leg.seconds + rest;
      continue;
    }
    const { from, to } = leg;
    const t = Math.max(0,(elapsed-rest)/leg.seconds);
    return {
      x:from.x+(to.x-from.x)*t, z:from.z+(to.z-from.z)*t,
      angle:Math.atan2(to.x-from.x,to.z-from.z),
      clip:t > 0 ? 'Walk' : i % 2 === 0 && reward.browse ? reward.browse : 'Idle',
    };
  }
}
