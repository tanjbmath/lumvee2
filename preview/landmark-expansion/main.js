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
  const requested=params.get('kind');
  const kind=allowed(requested)||requested==='greatBell'?requested:'timberloopCoaster';
  if(kind==='greatBell')select.add(new Option('The Very Big Doorbell',kind));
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
  const capture=params.has('capture');
  const cues=[],tracked=[];
  let seconds=0;
  const view=await createSettlementView(world,state,village,capture?{
    onWorldSound(sound,mix){
      if(sound!=='organPuff'&&sound!=='doorbellKnock')return false;
      cues.push({sound,seconds,volume:mix.volume,pan:mix.pan});return true;
    },
    onWorldSoundTrack(tag,mix){if(!mix&&tracked.length<24)tracked.push([tag,seconds]);},
  }:undefined);
  const close=kind==='timberloopCoaster'?15.5:kind==='brasshourTower'?13.5:10.8;
  view.lookAt(pos.x+.2,pos.z+.28,close);
  view.orbit(7,18);
  window.placedReady = true;
  if(capture){
    window.advanceLandmark=dt=>{seconds+=dt;view.invalidate();view.render(dt);};
    window.rideFrames=length=>{
      for(let i=0;i<Math.ceil(length/.1);i++)window.advanceLandmark(.1);
    };
    window.landmarkCues=()=>({cues,tracked});
    window.lookAway=()=>view.lookAt(12,-12,20);
  }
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
