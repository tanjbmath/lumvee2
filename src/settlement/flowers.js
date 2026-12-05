import {buildings,landPlots,riverAt,riverHalfWidth,sectors,shoreline} from './definitions.js';
import {openReserveLots,plannedReserveRoadPoints,distanceToReserveSegment} from './district-reserves.js';
import {branchRoadPaths,entrance,fieldSpots,roadDistance} from './layout.js';
import {landscapeDecor} from './landscape.js';
import {plotRoads} from './plot-roads.js';
import {pointUnderBuilding} from './town-trees.js';
import {hasModernModel,isModernOrLater,spaceEra} from './building-eras.js';
import {ridgeGrade} from './highlands.js';
import {flowerCatalogue,zodiacCatalogue} from './flower-catalog.js';

export const flowerDay=24*60*60*1000;
export const zodiacChance=.05;
export const duplicateFlowerGold=50;
export const maxDisplayedFlowers=36;
const seedCap=10000,legacySeedCap=99,storeCap=999,bedCap=3;
export const mysterySeedPrice=120;
const ranks=['Common','Uncommon','Rare','Epic','Exceptional'];
const weights=[40,26,18,10,6];
const familyIds=[...new Set(flowerCatalogue.map(r=>r[2]))];
const idOf=s=>s.toLowerCase().replaceAll(' ','-');
export const flowers=Object.freeze(Object.fromEntries([
  ...flowerCatalogue.map(([id,name,family,tier])=>[id,{id,name,family,tier:ranks[tier],zodiac:false}]),
  ...zodiacCatalogue.map(([sign,name,collection])=>['zodiac-'+idOf(sign),{id:'zodiac-'+idOf(sign),name,sign,tier:'Zodiac',zodiac:true,collection}]),
]));
// Old seed IDs are accepted only to migrate already-owned stock and locked-in blooms.
const legacySeeds=Object.fromEntries([
  ...familyIds.map(family=>[idOf(family),family]),
  ...zodiacCatalogue.map(([sign],i)=>['zodiac-'+idOf(sign),familyIds[i%familyIds.length]]),
]);
const zodiacIds=Object.values(flowers).filter(f=>f.zodiac).map(f=>f.id);
const normalByRank=weights.map((_,tier)=>flowerCatalogue.filter(r=>r[3]===tier).map(r=>r[0]));
const isLegacySeed=id=>typeof id==='string'&&Object.hasOwn(legacySeeds,id);
const validFlower=id=>typeof id==='string'&&Object.hasOwn(flowers,id);
const fresh=()=>({seeds:{mystery:1},beds:[],stored:{},placed:[],observed:[],serial:1});
const active=state=>Array.isArray(state.buildings)?state.buildings:[];
const ownedBuilds=state=>[...active(state),...(state.storedBuildings??[])];
export function fernbankSpace(state){return ownedBuilds(state).some(p=>p.sector==='environment'&&p.era===spaceEra);}
export function flowersUnlocked(state){
  if(state.garden)return true;
  const built=ownedBuilds(state);
  if(built.some(p=>p.era===spaceEra))return true;
  const modern=built.filter(p=>hasModernModel(p.kind)&&isModernOrLater(p.era));
  return modern.some(p=>p.sector==='environment'&&p.kind==='nursery')&&new Set(modern.map(p=>p.kind)).size>=25;
}
export function openGarden(state){
  if(!flowersUnlocked(state))return null;
  return state.garden??=(fresh());
}
function boundedMap(raw,valid,limit){
  const out={};
  if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [id,n] of Object.entries(raw))
    if(valid(id)&&Number.isSafeInteger(n)&&n>0)out[id]=Math.min(n,typeof limit==='function'?limit(id):limit);
  return out;
}
const accepted=(id)=>validFlower(id)&&flowers[id].zodiac;
const targetMatch=(seed,bloom)=>validFlower(bloom) && (seed==='mystery'||(isLegacySeed(seed)
  && (flowers[bloom].zodiac?seed===bloom:flowers[bloom].family===legacySeeds[seed])));
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<150&&Math.abs(p.z)<150;
const timestamp=t=>Number.isSafeInteger(t)&&t>=0&&t<8.64e15;
export function restoreGarden(raw,state){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  if(!raw.seeds||!Array.isArray(raw.placed)||!Array.isArray(raw.beds))return null;
  const g=fresh();
  // Preserve each prior packet and convert the unused legacy free seed to one Mystery Seed.
  const inventory=boundedMap(raw.seeds,id=>id==='mystery'||isLegacySeed(id),id=>id==='mystery'?seedCap:legacySeedCap);
  g.seeds={mystery:Math.min(seedCap,Object.values(inventory).reduce((a,b)=>a+b,0)+(raw.gift===true?1:0))};
  g.stored=boundedMap(raw.stored,validFlower,id=>accepted(id)?1:storeCap);
  const ids=new Set();
  const takeId=id=>typeof id==='string'&&/^flower-[1-9][0-9]{0,8}$/.test(id)&&!ids.has(id);
  const collection=new Set(Object.keys(g.stored).filter(accepted));
  const putAway=id=>{if(!accepted(id)||!collection.has(id)){
    g.stored[id]=Math.min(storeCap,(g.stored[id]??0)+1);
    if(accepted(id))collection.add(id);
  }};
  for(const v of raw.placed.slice(0,maxDisplayedFlowers)){
    if(!v||!takeId(v.id)||!validFlower(v.kind)||(accepted(v.kind)&&collection.has(v.kind)))continue;
    if(!finitePoint(v)||!Number.isFinite(v.angle)||!flowerSpot(state,v,g.placed,g.beds)){putAway(v.kind);continue;}
    if(accepted(v.kind))collection.add(v.kind);
    ids.add(v.id);g.placed.push({id:v.id,kind:v.kind,x:v.x,z:v.z,angle:v.angle,visitorAt:timestamp(v.visitorAt)?v.visitorAt:null});
  }
  const viable={...state,garden:g};
  for(const v of raw.beds.slice(0,bedCap)){
    if(!v||!takeId(v.id)||!targetMatch(v.seed,v.bloom))continue;
    const plantedAt=timestamp(v.plantedAt)?v.plantedAt:null;
    const point=finitePoint(v)&&flowerSpot(state,v,g.placed,g.beds,'environment')?v:findFernBed(viable);
    if(!point)g.beds.push({id:v.id,seed:'mystery',bloom:v.bloom,x:null,z:null,plantedAt});
    else g.beds.push({id:v.id,seed:'mystery',bloom:v.bloom,x:point.x,z:point.z,plantedAt});
    ids.add(v.id);
  }
  g.observed=[...new Set((Array.isArray(raw.observed)?raw.observed:[]).filter(validFlower))].slice(0,74);
  g.serial=Math.max(Number.isSafeInteger(raw.serial)&&raw.serial>0&&raw.serial<999999999?raw.serial:1,
    1+Math.max(0,...[...ids].map(id=>Number(id.slice(7)))));
  return g;
}
const isNear=(p,x,z,r)=>(p.x-x)**2+(p.z-z)**2<r*r;
const existsAt=g=>g.filter(finitePoint);
const sceneObstacles=landscapeDecor().filter(p=>['treeLarge','treeSmall','pine','mountain','rockTall','fence'].includes(p.name));
const branchPieces=branchRoadPaths.flatMap(points=>points.slice(1).map((b,i)=>[points[i],b]));
const rects=(state,only)=>[
  ...Object.entries(sectors).filter(([id])=>!only||only===id).map(([id,p])=>({sector:id,bounds:p.buildBounds??p.bounds})),
  ...openReserveLots(state.reserveTiers).filter(p=>!only||only===p.sector),
  ...(only?[]:(state.ownedPlots??[]).flatMap(id=>landPlots[id]?.buildBounds||landPlots[id]&&!landPlots[id].mountain?[{sector:id,bounds:landPlots[id].buildBounds??landPlots[id].bounds}]:[])),
];
export const flowerAreas=state=>rects(state).map(a=>a.bounds);
export function flowerSpot(state,point,placed=state.garden?.placed??[],beds=state.garden?.beds??[],only=null){
  if(!finitePoint(point))return null;
  const {x,z}=point;
  const area=rects(state,only).find(({bounds:[l,r,t,b]})=>x>=l+.55&&x<=r-.55&&z>=t+.55&&z<=b-.55);
  if(!area||z>shoreline(x)-1.25||Math.abs(x-riverAt(z))<riverHalfWidth(z)+.89||ridgeGrade(x,z)>.23
    ||roadDistance(x,z)<1.51||plannedReserveRoadPoints.some(p=>isNear(p,x,z,1.28))
    ||branchPieces.some(([a,b])=>distanceToReserveSegment(x,z,a,b)<.9)
    ||plotRoads(state.ownedPlots??[]).some(([,,,ps])=>ps.slice(1).some((p,i)=>distanceToReserveSegment(x,z,ps[i],p)<1.25))
    ||sceneObstacles.some(p=>isNear(p,x,z,Math.max(.63,p.size*.21)))
    ||(state.townTrees??[]).some(p=>isNear(p,x,z,.88))
    ||[...existsAt(placed),...existsAt(beds)].some(p=>p.id!==point.id&&isNear(p,x,z,1.15)))return null;
  const poses=[...active(state),...(state.jobs??[]).filter(j=>!j.upgrade).map(j=>j.pose)];
  if(poses.some(p=>pointUnderBuilding(p,point,.43)||(buildings[p.kind]?.style==='field'
    ?fieldSpots(p).some(({edge})=>isNear(edge,x,z,1.08))
    :isNear(entrance(p),x,z,1.23))))return null;
  return {...area,x,z};
}
export function findFlowerSpot(state,origin,options={}){
  const {only=null,id=null,reach=()=>true}=options;
  const points=[];
  for(const {bounds:[l,r,t,b]} of rects(state,only))for(let x=l+.8;x<r-.53;x+=1.18)for(let z=t+.8;z<b-.53;z+=1.18)
    points.push({id,x:Math.round(x*100)/100,z:Math.round(z*100)/100});
  const score=p=>origin?(p.x-origin.x)**2+(p.z-origin.z)**2:0;
  points.sort((a,b)=>score(a)-score(b));
  for(const p of points){const fit=flowerSpot(state,p,undefined,undefined,only);if(fit&&reach(fit))return fit;}
  return null;
}
export function findFernBed(state,reach){
  const nursery=active(state).find(p=>p.sector==='environment'&&p.kind==='nursery');
  const at=(state.garden?.beds??[]).find(finitePoint)??(nursery?entrance(nursery,2.8):{x:42.6,z:13.6});
  return findFlowerSpot(state,at,{only:'environment',reach});
}
export function chooseBloom(roll){
  const x=Number.isFinite(roll)?Math.min(.9999999999,Math.max(0,roll)):0;
  if(x>=1-zodiacChance){
    const i=Math.floor((x-(1-zodiacChance))*zodiacIds.length/zodiacChance);
    return zodiacIds[Math.min(zodiacIds.length-1,i)];
  }
  let n=100*x/(1-zodiacChance);
  for(let i=0;i<weights.length;i++){
    if(n<weights[i]||i===weights.length-1){
      const group=normalByRank[i];
      return group[Math.min(group.length-1,Math.floor(n/weights[i]*group.length))];
    }
    n-=weights[i];
  }
}
export function buyFlowerSeed(state){
  if(!flowersUnlocked(state)||state.gold<mysterySeedPrice)return false;
  const g=openGarden(state);
  if((g.seeds.mystery??0)>=seedCap)return false;
  state.gold-=mysterySeedPrice;
  g.seeds.mystery=(g.seeds.mystery??0)+1;
  return true;
}
export function sowFlower(state,point,roll=Math.random){
  const g=openGarden(state);
  if(!g||g.beds.length>=bedCap||!(g.seeds.mystery>0))return null;
  const legal=point&&flowerSpot(state,point,undefined,undefined,'environment');
  if(!legal)return null;
  const bed={id:'flower-'+g.serial++,seed:'mystery',bloom:chooseBloom(roll()),x:legal.x,z:legal.z,plantedAt:null};
  g.beds.push(bed);g.seeds.mystery--;
  return bed;
}
export const flowerRipe=(bed,now=Date.now())=>bed.plantedAt!==null&&now>=bed.plantedAt+flowerDay;
export function finishFlowerPlanting(state,id,now=Date.now()){
  const bed=state.garden?.beds.find(p=>p.id===id);
  if(!bed||bed.plantedAt!==null||!timestamp(now)||!finitePoint(bed))return false;
  bed.plantedAt=now;
  return true;
}
const holds=(g,kind)=>Boolean(g.stored[kind]||g.placed.some(p=>p.kind===kind));
export function pluckFlower(state,id,now=Date.now()){
  const g=state.garden,bed=g?.beds.find(p=>p.id===id);
  if(!bed||!flowerRipe(bed,now))return null;
  const duplicate=accepted(bed.bloom)&&holds(g,bed.bloom);
  if(!duplicate&&g.stored[bed.bloom]>=storeCap)return null;
  g.beds=g.beds.filter(p=>p.id!==id);
  if(duplicate)state.gold+=duplicateFlowerGold;
  else g.stored[bed.bloom]=(g.stored[bed.bloom]??0)+1;
  g.seeds.mystery=Math.min(seedCap,(g.seeds.mystery??0)+1);
  return {kind:bed.bloom,gold:duplicate?duplicateFlowerGold:0};
}
export function placeFlower(state,kind,pose,id=null){
  const g=state.garden;
  if(!g||!validFlower(kind))return null;
  const moving=id&&g.placed.find(p=>p.id===id&&p.kind===kind);
  if(id&&!moving||!moving&&(!g.stored[kind]||g.placed.length>=maxDisplayedFlowers))return null;
  const legal=flowerSpot(state,{...pose,id});
  if(!legal||!Number.isFinite(pose.angle))return null;
  if(moving){Object.assign(moving,{x:legal.x,z:legal.z,angle:pose.angle});return moving;}
  const flower={id:'flower-'+g.serial++,kind,x:legal.x,z:legal.z,angle:pose.angle,visitorAt:null};
  if(--g.stored[kind]===0)delete g.stored[kind];
  g.placed.push(flower);
  return flower;
}
export function storeFlower(state,id){
  const g=state.garden,item=g?.placed.find(p=>p.id===id);
  if(!item||g.stored[item.kind]>=storeCap)return false;
  g.placed=g.placed.filter(p=>p.id!==id);
  g.stored[item.kind]=(g.stored[item.kind]??0)+1;
  return true;
}
export function maintainGarden(state,now=Date.now()){
  const g=state.garden;
  if(!g)return false;
  let change=false;
  for(const p of g.placed.slice()){
    if(!flowerSpot(state,p)&&storeFlower(state,p.id))change=true;
  }
  for(const p of g.beds){
    if(finitePoint(p)&&flowerSpot(state,p,undefined,undefined,'environment'))continue;
    if(finitePoint(p)){p.x=p.z=null;change=true;}
    const at=findFernBed(state);
    if(at){p.x=at.x;p.z=at.z;change=true;}
  }
  if(fernbankSpace(state))for(const p of g.placed){
    // Sightings are optional and never pay a reward; record once per bloom type.
    if(g.observed.includes(p.kind))continue;
    if(p.visitorAt===null){p.visitorAt=now;change=true;}
    if(now-p.visitorAt>30000){g.observed.push(p.kind);change=true;}
  }
  return change;
}
