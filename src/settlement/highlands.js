// Hills use the same elevations for art, access paths and plot footprints.
// The summit cap is scenery over a reserved second bench: removing it never
// changes the elevation or footing of an existing plot or building.
export const stonewatch='stonewatchRidge';
export const terraceSeconds=32;
export const terraceLevel=10;
export const ridgeDigs=Object.freeze([
  {x:-17.0,z:-37.6,h:1.6,r:1.43},
  {x:-15.0,z:-37.5,h:2.25,r:2.1},
  {x:-12.7,z:-37.8,h:2.9,r:2.22},
  {x:-10.6,z:-37.0,h:1.8,r:1.72},
  {x:-10.45,z:-39.55,h:1.15,r:1.48},
]);
export const summits=Object.freeze({
  [stonewatch]:{x:-13.4,z:-37,h:5.3,flatX:6.7,flatZ:4.65,run:11.0,south:-26.8,east:1.8},
  slatePeak:{x:-44.8,z:-34.8,h:6.1,flatX:4.7,flatZ:4.35,run:11.5,south:-23},
  pineCrown:{x:42.8,z:-34.3,h:6.4,flatX:5.0,flatZ:4.55,run:14.0,south:-24.1,west:27.8},
});
export const mountainPlots=Object.freeze({
  [stonewatch]:{name:'Stonewatch Ridge',bounds:[-23.5,-4.3,-46.1,-27.0], badge:[-13.4,-34.3],
    buildBounds:[-18.1,-8.8,-35.47,-31.7], mountain:true,landPrice:12000,entry:true,kind:'ridgeStation',icon:'hammer',color:'#dcc38a'},
  slatePeak:{name:'Slate Peak',bounds:[-54,-36,-44,-26],badge:[-44.8,-34.8],buildBounds:[-49,-40.6,-38.7,-30.9],
    mountain:true,landPrice:14000,entry:false,approach:'birchHollow',kind:'ridgeShelter',icon:'land',color:'#bfcbb4'},
  pineCrown:{name:'Pine Crown',bounds:[32.4,53,-44.7,-25.4],badge:[42.8,-34.3],buildBounds:[38.25,47.35,-38.4,-30.2],
    mountain:true,landPrice:16000,entry:true,kind:'ridgeShelter',icon:'land',color:'#bdcf94'},
});
export const ridgeApron=Object.freeze({x:-16.3,z:-38.3,angle:0,id:'stonewatch-terrace',kind:'ridgeAnnex',sector:stonewatch,level:1});
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const hills=Object.values(summits);
export function highlandHeight(x,z){
  if(z>=-23)return 0;
  let y=0;
  for(const m of hills){
    if(z>=m.south+0.001||Math.abs(x-m.x)>=m.flatX+m.run)continue;
    const dx=Math.max(0,Math.abs(x-m.x)-m.flatX), north=Math.max(0,m.z-m.flatZ-z);
    const south=smooth((m.south-z)/(m.south-m.z-m.flatZ));
    y+=m.h*(1-smooth(Math.hypot(dx,north)/m.run))*south
      *(m.east==null?1:smooth((m.east-x)/5))*(m.west==null?1:smooth((x-m.west)/4));
  }
  return y;
}
export function ridgeGrade(x,z){
  const d=.48, sx=(highlandHeight(x+d,z)-highlandHeight(x-d,z))/(2*d),
    sz=(highlandHeight(x,z+d)-highlandHeight(x,z-d))/(2*d);
  return Math.hypot(sx,sz);
}
const reached=(state,sector,eras)=>state.buildings.some(p=>p.sector===sector&&eras.includes(p.era));
export const ridgeMedieval=state=>reached(state,'industry',['medieval','industrial','modern','space']);
export const ridgeModern=state=>state.districts.industry.level>=terraceLevel&&reached(state,'industry',['modern','space']);
export const ridgeOperational=state=>state.buildings.some(p=>p.kind==='ridgeStation'&&p.sector===stonewatch);
export const ridgeTerraced=state=>state.buildings.some(p=>p.kind==='ridgeAnnex'&&p.sector===stonewatch);
export function restoreHighlandWorks(raw,state){
  if(!state.ownedPlots.includes(stonewatch)||!ridgeOperational(state)||!raw||
    !Number.isFinite(raw.startedAt)||raw.startedAt<0||raw.startedAt>state.time||
    (raw.finishedAt!=null&&(!Number.isFinite(raw.finishedAt)||raw.finishedAt<raw.startedAt+terraceSeconds-1e-6||raw.finishedAt>state.time)))return null;
  return {startedAt:raw.startedAt,finishedAt:raw.finishedAt??null};
}
export function highlandStage(state){
  if(!state.ownedPlots.includes(stonewatch))return 'wild';
  if(ridgeTerraced(state))return 'complete';
  const works=state.highlandWorks;
  if(works?.finishedAt!=null)return 'building';
  if(works)return 'grading';
  return ridgeOperational(state)?'station':ridgeMedieval(state)?'ready':'owned';
}
export function advanceHighland(state,canBuild){
  if(!state.ownedPlots.includes(stonewatch)||!ridgeOperational(state)||ridgeTerraced(state))return;
  if(state.highlandWorks==null){
    if(ridgeModern(state)&&!state.jobs.some(j=>j.pose.sector===stonewatch))
      state.highlandWorks={startedAt:state.time,finishedAt:null};
    return;
  }
  const works=state.highlandWorks;
  if(works.finishedAt==null&&state.time-works.startedAt>=terraceSeconds)works.finishedAt=state.time;
  if(works.finishedAt==null||state.jobs.some(j=>j.pose.sector===stonewatch)
    ||state.time-(works.lastChecked??-Infinity)<2)return;
  works.lastChecked=state.time;
  if(!canBuild(ridgeApron))return;
  state.jobs.push({id:'project-'+state.nextId++,pose:{...ridgeApron},upgrade:false,elapsed:0,duration:24});
}
