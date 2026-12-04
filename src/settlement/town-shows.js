import {buildings,sectors,riverAt,riverHalfWidth,freightRail} from './definitions.js';
import {entrance,makeNavigation,roadPaths,branchRoadPaths} from './layout.js';
import {plotRoads} from './plot-roads.js';
import {showEras,showPools,townShows} from './town-show-catalog.js';

export const showDuration=28;
const radius=1.98, maxSerial=8_000_000;
const lifetime=Object.keys(showPools);
const offsets=[Math.PI,Math.PI*.5,-Math.PI*.5,Math.PI*.75,-Math.PI*.75,Math.PI*.25,-Math.PI*.25,0];
const roadSegments=paths=>paths.flatMap(path=>path.slice(1).map((end,i)=>[path[i],end]));
const roads=roadSegments(roadPaths), spurs=roadSegments(branchRoadPaths);
const roadGap=({x,z},[[ax,az],[bx,bz]])=>{
  const dx=bx-ax, dz=bz-az;
  const p=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-ax-dx*p,z-az-dz*p);
};
const mix=value=>{
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  return (value^(value>>>16))>>>0;
};
const specFor=id=>Object.hasOwn(townShows,id)?townShows[id]:null;
const occupied=state=>[...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)];
const venue=pose=>pose && !pose.id.startsWith('store-') && Object.hasOwn(sectors,pose.sector);
const eraOf=poses=>poses.reduce((era,p)=>Math.max(era,showEras.indexOf(p.era)),0);
const fitsDistrict=({x,z},sector)=>{
  const [l,r,t,b]=sectors[sector].bounds;
  return x>=l+radius&&x<=r-radius&&z>=t+radius&&z<=b-radius;
};
const baseGuard=(state,all=occupied(state))=>{
  const nav=makeNavigation(all,state.ownedPlots,radius);
  const doors=all.map(p=>entrance(p,1));
  const plotSegments=roadSegments(plotRoads(state.ownedPlots).map(([, , , points])=>points));
  return point=>nav.clear(point)
    && Math.abs(point.x-riverAt(point.z))>riverHalfWidth(point.z)+radius+.2
    && (point.x<freightRail.start-radius||Math.abs(point.z-freightRail.z)>radius+1.3)
    && !doors.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<radius+.64)
    && !roads.some(segment=>roadGap(point,segment)<radius+1.5)
    && !spurs.some(segment=>roadGap(point,segment)<radius+.94)
    && !plotSegments.some(segment=>roadGap(point,segment)<radius+.7);
};

function lookForSpot(state,spec,clear,seed){
  const district=state.buildings.filter(p=>p.sector===spec.sector&&venue(p));
  const era=showEras[eraOf(district)];
  if(!district.length||(spec.era!=='shared'&&era!==spec.era))return null;
  const sites=spec.era==='shared'?district:district.filter(p=>(p.era??'forest')===era);
  const candidates=[];
  for(const pose of sites){
    const {width,depth}=buildings[pose.kind];
    const shift=seed%offsets.length;
    for(const distance of [.6,1.55,2.7,4.2,5.3]){
      for(const angle of [...offsets.slice(shift),...offsets.slice(0,shift)]){
        const angleWorld=angle+pose.angle, sin=Math.sin(angle),cos=Math.cos(angle);
        // Ray reaches the nearest edge of the rectangle, then clears a buffer.
        const boundary=Math.min(width*.5/Math.max(Math.abs(sin),1e-8),depth*.5/Math.max(Math.abs(cos),1e-8));
        const x=pose.x+Math.sin(angleWorld)*(boundary+radius+distance);
        const z=pose.z+Math.cos(angleWorld)*(boundary+radius+distance);
        if(fitsDistrict({x,z},spec.sector)&&clear({x,z}))candidates.push({x,z,siteId:pose.id,
          siteX:pose.x,siteZ:pose.z,siteAngle:pose.angle,era,angle:angleWorld});
      }
      if(candidates.length)return candidates[seed%candidates.length];
    }
  }
  return null;
}
const record=(state,spec,spot)=>({id:spec.id,startedAt:state.time,...spot});
export function stageTownShow(state,id,seed=0){
  const spec=specFor(id);
  const all=occupied(state);
  const spot=spec&&lookForSpot(state,spec,baseGuard(state,all),seed);
  return spot?record(state,spec,spot):null;
}
export function showGroundClear(state,show){
  return baseGuard(state)(show);
}
export function activeTownShow(state){
  const event=state.townShow?.event;
  if(!event||state.time<event.startedAt||state.time>=event.startedAt+showDuration)return null;
  const spec=specFor(event.id), anchor=state.buildings.find(p=>p.id===event.siteId);
  if(!spec||!venue(anchor)||anchor.sector!==spec.sector||anchor.x!==event.siteX||anchor.z!==event.siteZ||anchor.angle!==event.siteAngle)return null;
  if(spec.era!=='shared'&&showEras[eraOf(state.buildings.filter(p=>p.sector===spec.sector&&venue(p)))]!==spec.era)return null;
  return event;
}
export function restoreTownShow(raw,time){
  if(!raw||!Number.isInteger(raw.serial)||raw.serial<0||raw.serial>=maxSerial)return null;
  const seen=Object.fromEntries(lifetime.map(era=>[era,
    Array.isArray(raw.seen?.[era])?[...new Set(raw.seen[era].slice(0,20).filter(id=>specFor(id)?.era===era))]:[]]));
  const recent=Array.isArray(raw.recent)?[...new Set(raw.recent.slice(0,5).filter(specFor))]:[];
  const data=raw.event, spec=specFor(data?.id);
  if(!spec||!showEras.includes(data.era)||(spec.era!=='shared'&&spec.era!==data.era)
    ||typeof data.siteId!=='string'||data.siteId.length>90
    ||![data.x,data.z,data.siteX,data.siteZ,data.siteAngle,data.angle,data.startedAt].every(Number.isFinite)
    ||data.startedAt<0||data.startedAt>time||time-data.startedAt>=showDuration||!fitsDistrict(data,spec.sector))
    return {serial:raw.serial,seen,recent,event:null};
  const {id,x,z,siteId,siteX,siteZ,siteAngle,angle,era,startedAt}=data;
  return {serial:raw.serial,seen,recent,event:{id,x,z,siteId,siteX,siteZ,siteAngle,angle,era,startedAt}};
}

export function tryTownShow(state,cycle,originalGap,legacyActive){
  const {serial,seed,nextAt}=cycle;
  // Odd legacy intervals remain reserved for the three existing Modern shows.
  // Nothing is queued, caught up, or accelerated past a legacy encounter.
  if(legacyActive||serial%2||state.townShow?.serial===serial||nextAt-state.time<showDuration+5)return;
  const draw=mix(seed^Math.imul(serial+1,0x9e3779b1));
  const delay=serial===0?27+draw%10:45+draw%39;
  if(nextAt-state.time>originalGap-delay)return;
  const previous=state.townShow??{seen:{},recent:[]};
  const seen={...previous.seen}, recent=previous.recent;
  state.townShow={serial,seen,recent,event:null};
  if(serial&&draw%8===0)return; // Occasionally leave a quiet interval.
  const already=eraOf(state.buildings.filter(venue));
  const pools=showEras.slice(0,already+1).reverse();
  // A mixed-era town favors its newest chapter but still gives older
  // neighborhoods their own moments as long as those districts fit.
  if(pools.length>1&&((draw>>>5)&3)===0){
    const older=1+((draw>>>8)%(pools.length-1));pools.unshift(pools.splice(older,1)[0]);
  }
  if(draw&1)pools.unshift('shared');
  else pools.splice(1,0,'shared');
  const all=occupied(state),clear=baseGuard(state,all);
  const spots=new Map();
  for(const pool of pools){
    const row=showPools[pool];
    if(seen[pool]?.length===row.length)seen[pool]=[];
    const tried=new Set(seen[pool]);
    const order=row.slice().sort((a,b)=>mix(draw^Math.imul(a.index+41,0x85ebca6b))-mix(draw^Math.imul(b.index+41,0x85ebca6b)));
    for(const spec of order){
      if(tried.has(spec.id)||recent.includes(spec.id))continue;
      const key=spec.era+':'+spec.sector;
      if(!spots.has(key))spots.set(key,lookForSpot(state,spec,clear,draw));
      const spot=spots.get(key);
      if(!spot)continue;
      seen[pool]=[...tried,spec.id];
      state.townShow={serial,seen,recent:[spec.id,...recent].slice(0,5),event:record(state,spec,spot)};
      return;
    }
  }
}
