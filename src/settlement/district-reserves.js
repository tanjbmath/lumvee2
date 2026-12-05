// Each reserve is a separate legal clearing, not an enlargement of the base
// rectangle. Shared approaches are deduplicated; a tier never buys nearby land.
const northHomes=[[.64,-46.55],[5.7,-46.55],[10.8,-46.55]];
const northSchool=[[10.8,-46.55],[15.4,-46.55],[21.7,-46.55]];
const eastStart=[[28.85,26],[30.6,25],[35.3,24.9]];
const eastPark=[[35.3,24.9],[43.6,24.65]];
const eastGarden=[[43.6,24.65],[48.7,24.7]];
const tradeStart=[[28.8,-26.5],[30.9,-23.95],[34,-23.85],[50,-23.9],[55,-23.87]];
const coastStart=[[1.25,47],[6.5,46.82],[11.5,46.95]];
const path=(id,points)=>Object.freeze({id,points});
const lane={
 northHomes:path('north-homes',northHomes),northSchool:path('north-school',northSchool),
 eastStart:path('east-start',eastStart),eastPark:path('east-park',eastPark),eastGarden:path('east-garden',eastGarden),
 tradeStart:path('trade-start',tradeStart),coastStart:path('coast-start',coastStart),
};
const lot=(bounds,site,paths)=>Object.freeze({bounds:Object.freeze(bounds),site:Object.freeze(site),paths:Object.freeze(paths)});

export const districtReserves=Object.freeze({
 industry:[
  lot([-45,-34,9.7,20],[-40.4,14.7],[
    path('west-bank',[[-31.94,-.55],[-31.2,2.35],[-31.23,7.8],[-33,9.9],[-34.3,12.7],[-35.8,14.7],[-37.55,14.7]])]),
  lot([-53.2,-46,10.7,23.5],[-49.5,15.9],[
    path('west-workshops',[[-33,9.9],[-37.2,8.9],[-43.1,8.9],[-46.05,9.15],[-48.9,9.95]])]),
 ],
 residential:[
  lot([5.5,15.2,-53.6,-45.1],[10.8,-50.2],[lane.northHomes]),
  lot([26.68,31.12,35.8,46.2],[28.8,39.4],[
    path('east-homes',[[28.85,26],[29.65,29.4],[30.4,33.1],[30.6,35.55]])]),
 ],
 agriculture:[
  lot([-20.8,-9,24.2,33.8],[-14.8,28.3],[
    path('south-farms',[[.1,25],[-3.4,25.4],[-8,25.45],[-12.5,25.55],[-14.8,25.55]])]),
  lot([-20.8,-9,34.3,41.6],[-14.5,37.8],[
    path('lower-meadow',[[-14.8,25.55],[-17.7,25.55],[-21.85,25.6],[-22.05,31.8],[-21.87,35],[-21,36.8]])]),
 ],
 entertainment:[
  lot([31.3,42.7,25.9,34.9],[36.7,30.1],[lane.eastStart]),
  lot([31.4,42.7,35.5,44.7],[36,39.55],[lane.eastPark,
    path('festival-glen',[[43.6,24.65],[43.4,28.4],[43.42,33.7],[43.6,36.4],[43.55,38]])]),
 ],
 education:[
  lot([17.1,26.3,-54,-45.15],[21.7,-50.2],[lane.northHomes,lane.northSchool]),
  lot([26.75,32.1,-55.5,-42],[29.4,-48],[
    path('north-science',[[21.7,-46.55],[25.4,-46.55],[27.2,-46.65],[28.35,-46.84]])]),
 ],
 commerce:[
  lot([54.4,64.9,-23,-13],[59.1,-18.5],[lane.tradeStart,
    path('north-trade',[[55,-23.87],[58,-22.9],[59.1,-21.2]])]),
  lot([65.5,77,-22.8,-13.2],[70.7,-18.4],[
    path('trade-east',[[55,-23.87],[61.3,-24.2],[66.2,-24.2],[70.6,-23.65]])]),
 ],
 environment:[
  lot([44,54.9,25.3,35.6],[48.7,29.25],[lane.eastStart,lane.eastPark,lane.eastGarden]),
  lot([55.8,67.5,26.4,35.5],[60.9,30.9],[
    path('garden-east',[[48.7,24.7],[53.6,24.6],[57.25,24.8],[59.4,25.7]])]),
 ],
 healthcare:[
  lot([15.4,26.1,46,53.2],[21.4,50],[lane.coastStart,
    path('coast-east',[[11.5,46.95],[16.7,47.35],[21.4,47.35]])]),
  lot([2.2,13.8,47.55,53],[8.75,50.5],[lane.coastStart]),
 ],
});
for(const lots of Object.values(districtReserves))Object.freeze(lots);

export function reserveBounds(pose) {
  if(!Number.isInteger(pose?.reserve)||pose.reserve<1||!Object.hasOwn(districtReserves,pose.sector))return null;
  return districtReserves[pose.sector][pose.reserve-1]?.bounds??null;
}
export function reserveTierAt(sector,x,z) {
  const lots=Object.hasOwn(districtReserves,sector)?districtReserves[sector]:[];
  return lots.findIndex(({bounds:[l,r,t,b]})=>x>=l&&x<=r&&z>=t&&z<=b)+1;
}
export const reserveLotKey=(sector,tier)=>'reserve:'+sector+':'+tier;
export function openReserveLots(tiers={}) {
  return Object.entries(districtReserves).flatMap(([sector,lots])=>lots.slice(0,tiers[sector]??0)
    .map((lot,i)=>({...lot,sector,tier:i+1,id:reserveLotKey(sector,i+1)})));
}
export function reserveRoads(tiers={}) {
  const paths=new Map();
  for(const lot of openReserveLots(tiers))for(const road of lot.paths){
    // Sole builder for shared links even when two neighbouring lots open them.
    if(!paths.has(road.id))paths.set(road.id,{...road,sector:lot.sector});
  }
  return Array.from(paths.values());
}

// All 16 routes are fixed; storing a building does not close an approach.
const allTiers=Object.fromEntries(Object.keys(districtReserves).map(id=>[id,districtReserves[id].length]));
const allLots=openReserveLots(allTiers);
const segments=points=>points.slice(1).map((end,i)=>[points[i],end]);
const allPaths=reserveRoads(allTiers).map(road=>({...road,segments:segments(road.points)}));
export function distanceToReserveSegment(x,z,[ax,az],[bx,bz]){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
}
export const plannedReserveRoadPoints=Object.freeze(allPaths.flatMap(({segments})=>
  segments.flatMap(([[x,z],[ex,ez]])=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(ex-x,ez-z)/.25));
    return Array.from({length:steps+1},(_,i)=>({x:x+(ex-x)*i/steps,z:z+(ez-z)*i/steps}));
  })));

const plantKinds=new Set(['pine','treeLarge','treeSmall','bush','rock','grass','flowers','rockTall','fence']);
export function reserveScenery({name,x,z,size}) {
  if(!plantKinds.has(name))return {lots:[],roads:[]};
  const tree=['pine','treeLarge','treeSmall'].includes(name);
  const margin=tree?size*.16:.1;
  const lots=allLots.filter(({bounds:[l,r,t,b]})=>x>=l-margin&&x<=r+margin&&z>=t-margin&&z<=b+margin).map(l=>l.id);
  const roads=allPaths.filter(({segments})=>segments.some(([a,b])=>
    distanceToReserveSegment(x,z,a,b)<.48+(tree?size*.22:size*.17))).map(p=>p.id);
  return {lots,roads};
}
