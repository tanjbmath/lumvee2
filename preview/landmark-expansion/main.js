import {landmarkExpansion} from '../../src/settlement/store-expansion.js';
import {createBooth} from './thumbnail.js';

const params = new URLSearchParams(location.search);
const world=document.querySelector('#world'), select=document.querySelector('#kind');
const items=Object.entries(landmarkExpansion);
if(params.has('capture'))document.body.classList.add('clean');
for(const [kind,spec] of items)select.add(new Option(spec.name,kind));
const booth = params.get('scene')==='placement'?null:createBooth(world);
const allowed = kind=>Object.hasOwn(landmarkExpansion,kind);
const picture = async kind=>{
  if(!allowed(kind))throw new Error('Unknown landmark');
  return booth(landmarkExpansion[kind]);
};
if(params.get('scene')==='placement'){
  const [{newSettlement,buyPlot,buyStoreItem,placeStoreItem,storeBuildSites},{createCitizens},{createSettlementView},
    {hasMedievalModel,medievalEra}]=await Promise.all([
    import('../../src/settlement/simulation.js'),import('../../src/settlement/citizens.js'),import('../../src/settlement/view.js'),
    import('../../src/settlement/building-eras.js'),
  ]);
  const kind=allowed(params.get('kind'))?params.get('kind'):'timberloopCoaster';
  const state=newSettlement();
  state.time=42;
  state.gold=500000;
  for(const pose of state.buildings)if(hasMedievalModel(pose.kind))pose.era=medievalEra;
  if(!buyPlot(state,'bridgewood') || !buyStoreItem(state,kind))throw new Error('Preview could not purchase '+kind);
  const pos=storeBuildSites(state,kind)[0];
  if(!placeStoreItem(state,kind,pos))throw new Error('Preview could not place '+kind);
  if(kind==='timberloopCoaster' && buyPlot(state,'beach')){
    const add='lanternDanceHall';
    if(buyStoreItem(state,add)) {
      const spot=storeBuildSites(state,add).find(p=>p.sector==='beach');
      if(spot)placeStoreItem(state,add,spot);
    }
  }
  // The actual game renderer, simulation and placement APIs, on a private demo town.
  world.replaceChildren();
  const village=createCitizens(state,()=>.375);
  const view=await createSettlementView(world,state,village);
  view.lookAt(pos.x+.45,pos.z+.3,15.5);
  view.orbit(7,18);
  window.placedReady = true;
  window.rideFrames = (seconds)=>{
    for(let i=0;i<Math.ceil(seconds/.1);i++)view.render(.1);
  };
  view.render(.01);
  if(!params.has('capture')){
    let last=performance.now();
    requestAnimationFrame(function frame(now){
      const dt=Math.min(.05,(now-last)/1000);last=now;
      view.render(dt);
      requestAnimationFrame(frame);
    });
  }
  select.value=kind;
  select.addEventListener('change',()=>{
    params.set('kind',select.value);
    location.search=params.toString();
  });
}else{
  select.addEventListener('change',()=>void picture(select.value));
  const initial=params.get('kind');
  if(allowed(initial))select.value=initial;
  if(!params.has('capture'))await picture(select.value);
  window.landmarkPicture = picture;
  window.landmarkIDs = items.map(([key])=>key);
}
