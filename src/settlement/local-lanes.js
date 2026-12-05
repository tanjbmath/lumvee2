import { openReserveLots, reserveRoads, reserveScenery } from './district-reserves.js';
import {buildAreas,landPlots,sectors,settlementBounds,freightRail,riverAt,riverHalfWidth,distance} from './definitions.js';
import {entrance,fieldSpots,footprint,makeNavigation,roadDistance,roadPaths,branchRoadPaths,fixedBranchIndices} from './layout.js';
import {plotRoads,plotRoadScenery} from './plot-roads.js';

const step=.7, half=.37, searchMargin=4, outerMargin=.36;
export const localLaneHalfWidth=half;
const order=['forest','medieval','industrial','modern','space'];
const grade=era=>Math.max(0,order.indexOf(era));
const adjacent=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const fixedRoads=[...roadPaths,...fixedBranchIndices.map(i=>branchRoadPaths[i])];
const quantize=n=>Number(n.toFixed(4));
const pointKey=p=>quantize(p.x)+','+quantize(p.z);
const roadKey=(area,a,b)=>{const k=[pointKey(a),pointKey(b)].sort();return area+':'+k.join('>');};
const within=(p,[l,r,t,b],margin=0)=>p.x>=l-margin&&p.x<=r+margin&&p.z>=t-margin&&p.z<=b+margin;
const lerp=(a,b,t)=>({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)});
const isGround=p=>Math.abs(p.x-riverAt(p.z))>=riverHalfWidth(p.z)+half
  &&(p.x<freightRail.start-.5||p.x>freightRail.exit+.5||Math.abs(p.z-freightRail.z)>=1.25);
const sceneryLanes=new WeakMap(), sceneryReserves=new WeakMap();
const excluded=new Set(['lanternPost']);
const blockers=new Set(['pine','treeLarge','treeSmall','mountain','rockTall','rock','fence']);
const physical=state=>[...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)];
const sceneryRadius=({name,size})=>name.startsWith('tree')||name==='pine'?size*.12+.13:name==='fence'?size*.33:size*.31;

function sample(path,gap=2.6,baseRoad){
  const seeds=[];
  let along=0,next=0;
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z);
    if(length<.001)continue;
    while(next<along+length){
      const f=(next-along)/length;
      seeds.push({x:x+(u-x)*f,z:z+(v-z)*f,baseRoad});next+=gap;
    }
    along+=length;
  }
  const [x,z]=path.at(-1);seeds.push({x,z,baseRoad});
  return seeds;
}
function push(heap,item){
  let i=heap.length;heap.push(item);
  while(i>0){
    const p=(i-1)>>1;
    if(heap[p][0]<=item[0])break;
    heap[i]=heap[p];i=p;
  }
  heap[i]=item;
}
function pop(heap){
  const first=heap[0],item=heap.pop();
  if(!heap.length)return first;
  let i=0;
  while(true){
    let j=i*2+1;
    if(j>=heap.length)break;
    if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;
    if(heap[j][0]>=item[0])break;
    heap[i]=heap[j];i=j;
  }
  heap[i]=item;return first;
}
// Liang–Barsky-style ray clip in the footprint's own rotated coordinates.
function meetsBox(a,b,box){
  let enter=0,leave=1;
  for(let i=0;i<2;i++){
    const [x,z]=box.axes[i],s=(a.x-box.x)*x+(a.z-box.z)*z,
      d=(b.x-a.x)*x+(b.z-a.z)*z, limit=box.half[i];
    if(Math.abs(d)<1e-8){if(Math.abs(s)>limit)return false;continue;}
    const u=(-limit-s)/d,v=(limit-s)/d;
    enter=Math.max(enter,Math.min(u,v));leave=Math.min(leave,Math.max(u,v));
    if(enter>leave)return false;
  }
  return true;
}
function gapToSegment(p,a,b){
  const x=b.x-a.x,z=b.z-a.z;
  const den=x*x+z*z;
  if(den<.00001)return distance(a,p);
  const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/den));
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);
}
function zoneRouter(id,bounds,nav,roads,scenery,blocks,activePlotLanes){
  const l=Math.max(settlementBounds.left,bounds[0]-searchMargin),
    r=Math.min(settlementBounds.right,bounds[1]+searchMargin),top=Math.max(settlementBounds.top,bounds[2]-searchMargin),
    bottom=Math.min(settlementBounds.bottom,bounds[3]+searchMargin);
  const left=Math.ceil(l/step),up=Math.ceil(top/step),w=Math.floor(r/step)-left+1,h=Math.floor(bottom/step)-up+1;
  const index=(i,j)=>i+j*w,inGrid=(i,j)=>i>=0&&j>=0&&i<w&&j<h;
  const points=Array.from({length:w*h},(_,i)=>({x:quantize((left+i%w)*step),z:quantize((up+Math.floor(i/w))*step)}));
  const surroundings=scenery.filter(p=>blockers.has(p.name)&&within(p,bounds,searchMargin+Math.min(8,p.size*.4)))
    .filter(p=>{
      if(!activePlotLanes.size)return true;
      let lanes=sceneryLanes.get(p);
      if(!lanes){lanes=plotRoadScenery(p);sceneryLanes.set(p,lanes);}
      return !lanes.some(id=>activePlotLanes.has(id));
    }).map(p=>({...p,radius:sceneryRadius(p)}));
  const nearbyBoxes=blocks.map(p=>footprint(p,half+.045));
  const other=Object.entries(sectors).filter(([key])=>key!==id).map(([,spec])=>spec.bounds);
  const atClear=p=>isGround(p)&&nav.clear(p)&&!other.some(rect=>within(p,rect,-outerMargin))
    && !surroundings.some(s=>distance(p,s)<s.radius+half);
  const safe=(a,b)=>{
    if(nearbyBoxes.some(box=>meetsBox(a,b,box))
      ||surroundings.some(s=>gapToSegment(s,a,b)<s.radius+half))return false;
    const n=Math.max(1,Math.ceil(distance(a,b)/.23));
    for(let i=0;i<=n;i++)if(!atClear(lerp(a,b,i/n)))return false;
    return true;
  };
  const clear=Uint8Array.from(points,p=>atClear(p)?1:0);
  const cost=new Float64Array(points.length).fill(Infinity),back=new Int32Array(points.length).fill(-2);
  const root=new Map(),heap=[];
  const candidates=(p,pad=.5)=> {
    const i=Math.round(p.x/step)-left,j=Math.round(p.z/step)-up, list=[];
    const n=Math.ceil(pad/step);
    for(let y=j-n;y<=j+n;y++)for(let x=i-n;x<=i+n;x++)if(inGrid(x,y))list.push(index(x,y));
    return list;
  };
  for(const anchor of roads){
    if(!within(anchor,bounds,searchMargin+.5)||!atClear(anchor))continue;
    for(const i of candidates(anchor,step)){
      const point=points[i],d=distance(point,anchor);
      if(clear[i]&&d<1.00&&d<cost[i]&&safe(point,anchor)){
        cost[i]=d;back[i]=-1;root.set(i,anchor);push(heap,[d,i]);
      }
    }
  }
  while(heap.length){
    const [d,i]=pop(heap);
    if(d!==cost[i])continue;
    const x=i%w,z=Math.floor(i/w);
    for(const [u,v] of adjacent){
      const nx=x+u,nz=z+v;
      if(!inGrid(nx,nz))continue;
      const j=index(nx,nz);
      if(!clear[j]||(u&&v&&(!clear[index(nx,z)]||!clear[index(x,nz)])))continue;
      const trial=d+(u&&v?step*Math.SQRT2:step);
      if(trial>=cost[j]||!safe(points[i],points[j]))continue;
      cost[j]=trial;back[j]=i;push(heap,[trial,j]);
    }
  }
  const direct=destinations=>{
    let best=-1,score=Infinity,door=null;
    for(const p of destinations)if(atClear(p)){
      for(const i of candidates(p,1.42)){
        const d=distance(points[i],p),metric=cost[i]+d;
        if(d<=1.58&&metric<score&&safe(points[i],p)){
          score=metric;door=p;best=i;
        }
      }
    }
    if(best<0)return null;
    const route=[door];
    for(let i=best;i>=0;i=back[i]){
      if(distance(points[i],route.at(-1))>.055)route.push(points[i]);
      if(back[i]===-1){
        const anchor=root.get(i);
        if(distance(anchor,route.at(-1))>.055)route.push(anchor);
        else route[route.length-1]=anchor;
      }
    }
    return route.reverse();
  };
  return {direct,safe};
}

// A short fork is preferable to two parallel driveways. Reuse an existing
// trunk only when the connector is clear and the detour remains small.
const runLengths=points=>points.reduce((all,p,i)=>{
  all.push(i?all[i-1]+distance(points[i-1],p):0);
  return all;
},[]);
function shareApproach(direct,approaches,safe){
  const lengths=runLengths(direct),full=lengths.at(-1);
  let best=null;
  for(const path of approaches){
    if(distance(direct[0],path[0])>6||distance(direct[0],path[0])<.06)continue;
    const older=runLengths(path);
    for(let i=1;i<direct.length;i++){
      if(lengths[i]<2||full-lengths[i]<.20)continue;
      for(let j=1;j<path.length;j++){
        if(older[j]<1.75||older.at(-1)-older[j]<.48)continue;
        const gap=distance(direct[i],path[j]);
        if(gap>3.2||lengths[i]-gap<1.35)continue;
        const total=older[j]+gap+full-lengths[i];
        if(total>full+Math.min(3.2,full*.38))continue;
        const gain=lengths[i]-gap-Math.max(0,total-full)*.65;
        if((best&&gain<=best.gain)||!safe(direct[i],path[j]))continue;
        const suffix=direct.slice(i+(gap<.06?1:0));
        const prefix=path.slice(0,j+1);
        const prefixPoints=new Set(prefix.map(pointKey));
        if(suffix.some(p=>prefixPoints.has(pointKey(p))))continue;
        best={gain,points:[...prefix,...suffix]};
      }
    }
  }
  return best?.points??direct;
}

// Facing dead ends can also form a through-lane, even when each one keeps
// its own useful approach. Limit the span, and never pave through a site or
// insert a short link across an arterial road.
function connectEnds(id,paths,edges,safe,bounds){
  const ends=Object.entries(paths).map(([user,points])=>{
    const last=points.at(-1),lengths=runLengths(points),length=lengths.at(-1);
    const approach=points[lengths.findLastIndex(n=>length-n>=.8)]??points[0];
    return {user,root:points[0],last,approach,length};
  });
  const candidates=[];
  function faces(end,target,gap){
    const dx=end.last.x-end.approach.x,dz=end.last.z-end.approach.z;
    return (dx*(target.x-end.last.x)+dz*(target.z-end.last.z))>=-.36*gap*Math.hypot(dx,dz);
  }
  for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++){
    const a=ends[i],b=ends[j],gap=distance(a.last,b.last);
    if(gap<.7||gap>7||a.length<1.5||b.length<1.5||distance(a.root,b.root)<.06)continue;
    if(!faces(a,b.last,gap)||!faces(b,a.last,gap))continue;
    candidates.push({a,b,gap});
  }
  candidates.sort((a,b)=>a.gap-b.gap);
  const used=new Set(),parents=new Map();
  function root(key){
    while(parents.has(key))key=parents.get(key);
    return key;
  }
  for(const {a,b,gap} of candidates){
    const ar=root(pointKey(a.root)),br=root(pointKey(b.root));
    if(ar===br||used.has(a.user)||used.has(b.user))continue;
    const segments=Math.ceil(gap/.65);
    const points=Array.from({length:segments+1},(_,i)=>lerp(a.last,b.last,i/segments));
    if(points.some(p=>!within(p,bounds,.85)||roadDistance(p.x,p.z)<1.32)
        ||!safe(a.last,b.last))continue;
    parents.set(br,ar);used.add(a.user);used.add(b.user);
    for(let i=1;i<points.length;i++){
      const from=points[i-1],to=points[i],key=roadKey(id,from,to);
      if(!edges.has(key))edges.set(key,{a:from,b:to,origin:i<=segments/2?a.root:b.root,
        along:a.length+gap*i/segments,users:[a.user,b.user],connector:true});
    }
  }
}

const baseRoots=fixedRoads.flatMap((path,i)=>sample(path,2.6,i<roadPaths.length?'main':'branch'));
function destinations(pose){
  return pose.kind==='field'||pose.kind==='secondField'
    ?fieldSpots(pose).map(spot=>spot.edge)
    :[entrance(pose,.62),entrance(pose,.86),entrance(pose,1.1)];
}

// In play and in visits this derives the same lanes from completed buildings.
// Construction footprints can temporarily redirect a lane; no player save
// records, Gold, quiz choices, citizen task routes or shared infrastructure change.
export function localLaneNetwork(state,scenery=[],cache=new Map()){
  const plots=plotRoads(state.ownedPlots),blocks=physical(state),nav=makeNavigation(blocks,state.ownedPlots,half+.04);
  const activePlotLanes=new Set(plots.map(([id])=>id));
  const plotRoots=plots.flatMap(([, , , path])=>sample(path,1.75,'plot'));
  const zones={}, routes={};
  const openedLots=openReserveLots(state.reserveTiers);
  const openedRoads=reserveRoads(state.reserveTiers);
  const ids=new Set(openedLots.map(lot=>lot.id)), roadIds=new Set(openedRoads.map(road=>road.id));
  const reserveStamp=JSON.stringify(state.reserveTiers??{});
  const clearScenery=openedLots.length ? scenery.filter(item=>{
    let occupied=sceneryReserves.get(item);
    if(!occupied){occupied=reserveScenery(item);sceneryReserves.set(item,occupied);}
    return !occupied.lots.some(id=>ids.has(id))&&!occupied.roads.some(id=>roadIds.has(id));
  }):scenery;
  const districtStage=Object.fromEntries(Object.keys(sectors).map(id=>[id,0]));
  for(const pose of [...state.buildings,...(state.storedBuildings??[])])if(Object.hasOwn(districtStage,pose.sector))districtStage[pose.sector]=Math.max(districtStage[pose.sector],grade(pose.era));
  const paint=sector=>({stage:districtStage[sector]??0,park:sector==='agriculture'||sector==='environment'});
  const allAreas=[...Object.entries(buildAreas),...openedLots.map(lot=>[lot.id,lot])];
  for(const [id,spec] of allAreas){
    const sector=spec.sector??id, tier=spec.tier;
    const poses=state.buildings.filter(p=>p.sector===sector&&(p.reserve||undefined)===tier&&!excluded.has(p.kind));
    if(!poses.length)continue;
    const ownsPlot=Object.hasOwn(landPlots,id);
    if(ownsPlot&&!state.ownedPlots.includes(id))continue;
    const roots=tier ? openedRoads.flatMap(({points,sector})=>sample(points,1.12,'reserve').map(p=>({...p,reservePaint:paint(sector)})))
      : ownsPlot ? plots.filter(([,areas])=>areas.includes(id)).flatMap(([, , ,path])=>sample(path,1.53,'plot'))
      : [...baseRoots,...plotRoots];
    if(!roots.length)continue;
    const blockers=blocks.filter(p=>within(p,spec.bounds,searchMargin+7));
    const signature=JSON.stringify([state.ownedPlots,tier && [reserveStamp,districtStage],blockers.map(p=>[p.id,p.kind,p.x,p.z,p.angle,p.era,p.reserve])]);
    const saved=cache.get(id);
    if(saved?.signature===signature){zones[id]=saved.zone;Object.assign(routes,saved.routes);continue;}
    const router=zoneRouter(sector,spec.bounds,nav,roots,tier?clearScenery:scenery,blockers,activePlotLanes),localRoutes={};
    const approaches=[];
    const stage=poses.reduce((rank,p)=>Math.max(rank,grade(p.era)),0),surface=id==='agriculture'||id==='environment'||ownsPlot?'garden':'lane';
    const edges=new Map();zones[id]={stage,surface,edges};
    for(const pose of poses){
      const route=router.direct(destinations(pose));
      if(!route||route.length<2)continue;
      const points=shareApproach(route,approaches,router.safe);
      approaches.push(points);
      localRoutes[pose.id]=routes[pose.id]=points;
      let length=0;
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],k=roadKey(id,a,b);
        length+=distance(a,b);
        if(!edges.has(k))edges.set(k,{a,b,origin:points[0],along:length,users:[]});
        edges.get(k).users.push(pose.id);
      }
    }
    connectEnds(id,localRoutes,edges,router.safe,spec.bounds);
    cache.set(id,{signature,zone:zones[id],routes:localRoutes});
  }
  // Put trunks in their own zones (never attached to a single building),
  // so scenery and roads stay after that building moves into Storage.
  for(const {id,points,sector} of openedRoads){
    const key='approach:'+id, stage=districtStage[sector]??0, edges=new Map();
    zones[key]={stage,surface:'reserve',edges};
    const trace=points.flatMap(([x,z],i)=>i===0?[{x,z}]:sample([points[i-1],[x,z]],.62,'reserve').filter((_,j)=>j>0));
    const origin={...trace[0],reservePaint:paint(sector)}, lengths=runLengths(trace);
    for(let i=1;i<trace.length;i++){
      const a=trace[i-1],b=trace[i];
      edges.set(roadKey(key,a,b),{a,b,origin,along:lengths[i],users:[],reserveTrunk:true});
    }
  }
  return {zones,routes};
}
export function laneChanges(before,after){
  const regions=new Set([...Object.keys(before.zones),...Object.keys(after.zones)]);
  return [...regions].map(id=>{
    const old=before.zones[id], next=after.zones[id];
    const prior=old?.edges??new Map(),current=next?.edges??new Map();
    const shared=[],removed=[],added=[];
    for(const [key,part] of prior)if(!current.has(key))removed.push(part);
    for(const [key,part] of current)(prior.has(key)?shared:added).push(part);
    removed.sort((a,b)=>b.along-a.along);added.sort((a,b)=>a.along-b.along);
    return {id,stage:next?.stage??old?.stage??0,previousStage:old?.stage??0,
      surface:next?.surface??old?.surface??'lane',added,removed,shared};
  });
}

export function laneOpenGround(state){
  const nav=makeNavigation(physical(state),state.ownedPlots,half+.04);
  return ({a,b})=>nav.lineClear(a,b);
}

export function laneLayoutStamp(state){
  const phases=state.jobs.filter(job=>!job.upgrade).map(({pose})=>[pose.id,pose.x,pose.z,pose.angle,pose.kind]);
  return JSON.stringify([state.ownedPlots,state.reserveTiers??{},state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle,p.sector,p.era,p.reserve]),phases]);
}
