import {CatmullRomCurve3,Vector3} from 'three';
import {bridgeLane,riverAt,riverHalfWidth} from './definitions.js';
import {branchRoadPaths,footprint,roadPaths} from './layout.js';

export const trafficEras=Object.freeze(['forest','medieval','industrial','modern','space']);
const road=(points)=>new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)));
const [avenue,spine,park,ring]=roadPaths.map(road);
const approach=road(branchRoadPaths[5]);
const westGate=[[-31.95,-.55],[-23,.84]];
const plaza=[0,0], northFork=[.28,-24.8], northPark=[28.8,-26.5], parkGate=[28.9,-.55];

function portion(curve,from,to){
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()*2.8));
  function nearest([x,z]) {
    let index=0, best=Infinity;
    points.forEach((p,i)=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;index=i;}});
    return index;
  }
  const first=nearest(from),last=nearest(to);
  return first<last?points.slice(first,last+1):points.slice(last,first+1).reverse();
}
function linked(parts){
  const points=[];
  for(const [i,part] of parts.entries()){
    // Leave room for a rounded corner instead of pivoting the coach at a join.
    const trimmed=part.slice(i?2:0,i===parts.length-1?part.length:-2);
    points.push(...trimmed);
  }
  const curve=new CatmullRomCurve3(points);
  curve.arcLengthDivisions=Math.ceil(points.length*3);
  return curve;
}
const north=portion(spine,[1,-52],northFork);
const townNorth=portion(spine,northFork,plaza);
const townSouth=portion(spine,plaza,[1.25,46]);
const west=[portion(approach,...westGate),portion(avenue,westGate[1],plaza)];
const scenic=[portion(ring,northFork,northPark),portion(park,northPark,parkGate),portion(avenue,parkGate,plaza)];
const reverse=points=>[...points].reverse();
export const trafficRoutes=Object.freeze([
  ['market-crossing',linked([north,townNorth,townSouth])],
  ['school-loop',linked([north,...scenic,townSouth])],
  ['bridge-to-school',linked([...west,reverse(townNorth),reverse(north)])],
  ['bridge-to-south',linked([...west,townSouth])],
].map(([id,curve])=>{
  const length=curve.getLength();
  const samples=curve.getSpacedPoints(Math.ceil(length/.45));
  return Object.freeze({id,curve,length,samples});
}));

// The currently finished town era, not a queued upgrade or a purchased decoration.
export function passingTrafficEra(state){
  let era=0;
  for(const pose of [...state.buildings,...(state.storedBuildings??[])]){
    if(!pose.id?.startsWith('store-'))era=Math.max(era,trafficEras.indexOf(pose.era));
  }
  return trafficEras[era];
}

const speeds={forest:3.0,medieval:3.35,industrial:4.2,modern:5.0,space:5.8};
export function trafficPose(route,distance,backwards=false){
  const u=Math.min(1,Math.max(0,distance/route.length));
  const station=backwards?1-u:u;
  const point=route.curve.getPointAt(station);
  const tangent=route.curve.getTangentAt(station);
  const sign=backwards?-1:1;
  return {x:point.x,z:point.z,angle:Math.atan2(tangent.x*sign,tangent.z*sign),
    envelope:Math.min(1,distance/1.9,(route.length-distance)/1.9)};
}

export function trafficRouteClear(route,state) {
  const boxes=[...state.buildings,...(state.jobs??[]).filter(job=>!job.upgrade&&job.pose).map(job=>job.pose)]
    .map(pose=>footprint(pose,.67));
  return route.samples.every(p=>{
    if(Math.abs(p.x-riverAt(p.z))<riverHalfWidth(p.z)-.14&&!bridgeLane(p.x,p.z))return false;
    return !boxes.some(box=>box.axes.every(([x,z],i)=>
      Math.abs((p.x-box.x)*x+(p.z-box.z)*z)<box.half[i]));
  });
}

// Cosmetic and session-local: no save fields, no economy, no effect on the
// shuffled town events, freight, worker pathfinding or co-op authority.
export function createPassingTraffic(random=Math.random) {
  let next=42+random()*26, previous=null, active=null, checkedLayout=null;
  return {
    get active(){return active;},
    advance(dt,state,enabled=true,layout=null){
      if(dt<=0||!enabled)return active;
      if(active){
        if(checkedLayout!==layout){
          checkedLayout=layout;
          if(!trafficRouteClear(active.route,state)){active=null;next=22;return null;}
        }
        active.distance+=dt*speeds[active.era];
        if(active.distance>=active.route.length){
          active=null;
          next=85+random()*65;
        }
        return active;
      }
      next-=dt;
      if(next>0)return null;
      const passable=trafficRoutes.filter(route=>trafficRouteClear(route,state));
      const alternates=passable.filter(route=>route!==previous);
      const choices=alternates.length?alternates:passable;
      if(!choices.length){next=22;return null;}
      const route=choices[Math.floor(random()*choices.length)];
      const backwards=random()<.5;
      previous=route;
      checkedLayout=layout;
      active={route,backwards,era:passingTrafficEra(state),distance:0};
      return active;
    },
  };
}
