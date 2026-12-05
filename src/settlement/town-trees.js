import {buildings,landPlots,riverAt,riverHalfWidth,sectors,shoreline,settlementBounds} from './definitions.js';
import {plannedReserveRoadPoints,openReserveLots,distanceToReserveSegment} from './district-reserves.js';
import {branchRoadPaths,entrance,fieldSpots,footprint,roadDistance} from './layout.js';
import {plotRoads} from './plot-roads.js';
import {ridgeGrade} from './highlands.js';

export const maxTownTrees=18;
export const treeGrowthSeconds=50;
export const plantingPhases=['treeCarry','treeDig','treeSet','treeWater'];
const greens=['treeSmall','treeLarge','pine'];
const boundsContains=([l,r,t,b],x,z,margin=0)=>x>=l+margin&&x<=r-margin&&z>=t+margin&&z<=b-margin;
const areaList=state=>[
  ...Object.values(sectors).map(s=>s.bounds),
  ...openReserveLots(state.reserveTiers).map(a=>a.bounds),
  ...state.ownedPlots.flatMap(id=>{
    const plot=landPlots[id];
    return plot&&!plot.mountain ? [plot.buildBounds??plot.bounds] : [];
  }),
];
const listOfPoses=state=>[...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
const close=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r;
const branchPieces=branchRoadPaths.flatMap(points=>points.slice(1).map((b,i)=>[points[i],b]));
export const treeModel=shape=>greens[shape]??greens[0];

export function pointUnderBuilding(pose,point,margin=.20){
  const box=footprint(pose,margin);
  return box.axes.every(([x,z],i)=>Math.abs((point.x-box.x)*x+(point.z-box.z)*z)<=box.half[i]);
}

export function clearTownTreesAt(state,pose){
  if(!state.townTrees?.length)return 0;
  const remaining=state.townTrees.filter(t=>!pointUnderBuilding(pose,t,.44));
  const removed=state.townTrees.length-remaining.length;
  if(removed)state.townTrees=remaining;
  return removed;
}

export function restoreTownTrees(raw,state){
  if(!Array.isArray(raw))return [];
  const areas=areaList(state), buildings=listOfPoses(state);
  const kept=[];
  for(const t of raw.slice(0,maxTownTrees)){
    if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.z)||!Number.isFinite(t.at)
      ||t.at<0||t.at>state.time||!Number.isInteger(t.shape)||!greens[t.shape]
      ||!boundsContains([settlementBounds.left,settlementBounds.right,settlementBounds.top,settlementBounds.bottom],t.x,t.z)
      ||!areas.some(bounds=>boundsContains(bounds,t.x,t.z,.75))
      ||kept.some(other=>close(t,other,2.6))||buildings.some(p=>pointUnderBuilding(p,t,.44)))continue;
    kept.push({x:t.x,z:t.z,at:t.at,shape:t.shape});
  }
  return kept;
}

function legalTreePoint(state,point,nav,areas,poses,paidPieces,scenery){
  const {x,z}=point;
  if(!areas.some(bounds=>boundsContains(bounds,x,z,1.05))||z>shoreline(x)-2.6
    ||Math.abs(x-riverAt(z))<riverHalfWidth(z)+1.45 || ridgeGrade(x,z)>.28
    ||roadDistance(x,z)<2.30||plannedReserveRoadPoints.some(p=>close(p,point,1.48))
    || paidPieces.some(([a,b])=>distanceToReserveSegment(x,z,a,b)<1.47)
    || branchPieces.some(([a,b])=>distanceToReserveSegment(x,z,a,b)<1.35))return false;
  if(!nav.clear(point)||(state.townTrees??[]).some(tree=>close(tree,point,3.7))
    ||[...(state.garden?.placed??[]),...(state.garden?.beds??[])].some(p=>p.x!==null&&close(p,point,1.3))
    ||scenery.some(item=>close(item,point,Math.max(1.2,item.size*.28))))return false;
  return poses.every(pose=>{
    if(pointUnderBuilding(pose,point,.68))return false;
    if(buildings[pose.kind].style==='field')return fieldSpots(pose).every(({edge})=>!close(edge,point,1.45));
    return !close(entrance(pose),point,2.20);
  });
}
const pieces=state=>plotRoads(state.ownedPlots).flatMap(([,,,points])=>points.slice(1).map((b,i)=>[points[i],b]));

export function findTownTreeSite(state,nav,worker,scenery,random=Math.random){
  if((state.townTrees?.length??0)>=maxTownTrees)return null;
  const areas=areaList(state), poses=listOfPoses(state), paid=pieces(state);
  for(let i=0;i<40;i++){
    const [l,r,t,b]=areas[Math.floor(random()*areas.length)%areas.length];
    const point={x:Math.round((l+1.1+random()*(r-l-2.2))*100)/100,z:Math.round((t+1.1+random()*(b-t-2.2))*100)/100};
    if(!legalTreePoint(state,point,nav,areas,poses,paid,scenery))continue;
    for(const [dx,dz] of [[0,.86],[0,-.86],[.86,0],[-.86,0]]){
      const stand={x:point.x+dx,z:point.z+dz};
      if(!nav.clear(stand))continue;
      const route=nav.route(worker,stand);
      if(!route)continue;
      let length=0,previous=worker;
      for(const step of route){length+=Math.hypot(step.x-previous.x,step.z-previous.z);previous=step;}
      if(length>120)continue;
      return {point,stand,shape:Math.min(2,Math.floor(random()*3)),route};
    }
  }
  return null;
}

export function finishTownTreePlanting(state,site,nav,scenery){
  if(!site||(state.townTrees?.length??0)>=maxTownTrees
    ||!legalTreePoint(state,site.point,nav,areaList(state),listOfPoses(state),pieces(state),scenery))return null;
  const tree={...site.point,at:state.time,shape:site.shape};
  (state.townTrees??=[]).push(tree);
  return tree;
}
