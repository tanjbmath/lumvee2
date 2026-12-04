import {buildingName,modernEra} from '../../src/settlement/building-eras.js';
import {discoverySnapshot,snapshot} from './fixture.js';
import {modernDiscoveries} from '../../src/settlement/modern-discoveries.js';
import {modernTownEvents,stageModernTownEvent} from '../../src/settlement/modern-town-events.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {sectors} from '../../src/settlement/definitions.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {bindWorldInput} from '../../src/settlement/input.js';

const labelPositions={industry:[-16,-17],residential:[19,-14],agriculture:[-17,24],entertainment:[19,24],
  education:[23,-43],commerce:[50,-17],environment:[52,23],healthcare:[21,43]};
const params=new URLSearchParams(location.search), capture=params.has('capture');
const stage=['forest','medieval','industrial','modern','paving'].includes(params.get('era'))?params.get('era'):'modern';
const skyline={guestHouse:{angle:-65,roof:4.2},tradersHall:{angle:-70,roof:4.2},mapmakersTower:{angle:195,roof:4.75}};
const specials={...skyline,...modernDiscoveries,...modernTownEvents};
const district=params.get('district'),focus=district==='roads'||Object.hasOwn(sectors,district)
  || (stage==='modern' && Object.hasOwn(specials,district))?district:'town';
const world=document.querySelector('#world'), state=stage==='modern'?discoverySnapshot():snapshot(stage),
  village=createCitizens(state,()=>.27), view=await createSettlementView(world,state,village);
const baseTime=state.time;
let frameTime=performance.now(),paused=capture;
const label=(x,z,title)=>{
  const p=view.project(x,z,.2);
  const tag=document.createElement('span');tag.className='pin';tag.textContent=title;
  tag.style.left=p.x+'px';tag.style.top=p.y+'px';document.querySelector('#markers').append(tag);
};
function choose(id){
  const markers=document.querySelector('#markers');markers.replaceChildren();
  state.modernTownEvent=null;
  state.time=baseTime;
  const event=stage==='modern' && Object.hasOwn(modernTownEvents,id) && stageModernTownEvent(state,id);
  const landmark=stage==='modern' && Object.hasOwn(modernDiscoveries,id) && state.buildings.find(p=>p.kind===id);
  if(event && capture)state.time+=6.8;
  const tower=stage==='modern' && Object.hasOwn(skyline,id) ? state.buildings.find(p=>p.kind===id) : null;
  document.querySelector('#caption h1').textContent=event?modernTownEvents[id].name:landmark?buildingName(landmark):tower?buildingName(tower):stage==='paving'?'Sunmeadow road works':id==='town'?
    `${stage[0].toUpperCase()+stage.slice(1)} Alderbrook`
    :id==='roads'?`Sunmeadow crossroads · ${stage}`:`${sectors[id].name} · ${stage}`;
  document.querySelector('#caption div').textContent=stage==='paving'?'A supplied project opens a paving work patch':
    event?'A natural town event · '+sectors[modernTownEvents[id].sector].name
    :landmark?(modernDiscoveries[landmark.kind].advanced?'Late Modern discovery · ':'Optional civic discovery · ')+sectors[landmark.sector].name
    :tower?'Modern skyline · '+sectors[tower.sector].name : stage==='modern'?'48 Modern upgrades · 8 optional civic discoveries':'Same routes, different street surfaces';
  view.resetCamera();
  if(id==='town'){
    view.lookAt(14,-1.7,false);view.zoom(1.82);
  }else if(event){
    view.lookAt(event.x,event.z-(id==='kites'?.9:0),true);view.orbit(id==='prisms'?-148:-45,-35);view.zoom(.56);
  }else if(landmark){
    view.lookAt(landmark.x,landmark.z-.55,true);view.orbit(id==='kineticGarden'?345:id==='storySculpture'?-140:id==='verticalFarm'?-85:-55,-45);view.zoom(.54);
  }else if(tower){
    view.lookAt(tower.x,tower.z-.8,true);view.orbit(skyline[id].angle,-46);view.zoom(.56);
  }else if(id==='roads'){
    view.lookAt(-7.6,2.4,true);view.zoom(.82);
  }else{
    const local=state.buildings.filter(p=>p.sector===id);
    const xs=local.map(p=>p.x), zs=local.map(p=>p.z);
    view.lookAt((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,true);
    view.zoom(.86);
  }
  view.render(.14);
  if(id==='town')for(const [sector,[x,z]] of Object.entries(labelPositions))label(x,z,sectors[sector].name);
}
const selector=document.querySelector('#focus');
selector.add(new Option('Whole town','town'));selector.add(new Option('Sunmeadow crossroads','roads'));
for(const [id,zone] of Object.entries(sectors))selector.add(new Option(zone.name,id));
if(stage==='modern'){
  for(const kind of [...Object.keys(skyline),...Object.keys(modernDiscoveries)])selector.add(new Option(buildingName(state.buildings.find(p=>p.kind===kind)),kind));
  for(const [kind,{name}] of Object.entries(modernTownEvents))selector.add(new Option(name,kind));
}
selector.value=focus;
const eras=document.querySelector('#stage');eras.value=stage;
eras.addEventListener('change',()=>{
  const url=new URL(location.href);url.searchParams.set('era',eras.value);url.searchParams.set('district',selector.value);location.href=url;
});
selector.addEventListener('change',()=>choose(selector.value));
document.querySelector('#pause').addEventListener('click',event=>{
  paused=!paused;event.target.textContent=paused?'Play':'Pause';
});
if(capture)document.documentElement.dataset.capture='';
const input=bindWorldInput(world,view,{markerLayer:document.querySelector('#markers'),dragDraft:()=>false,placeDraft:()=>{},pan(dx,dy){
  document.querySelector('#markers').replaceChildren();view.pan(dx,dy);
},tap:()=>{}});
if(capture){
  // Sample real citizen scripts at an active moment without changing the
  // chosen construction stage or paying a fabricated shipment.
  for(let i=0;i<130;i++)village.step(.2);
}
choose(focus);
await new Promise(r=>setTimeout(r,550));
for(let i=0;i<8;i++){view.invalidate();view.render(.12);await new Promise(r=>setTimeout(r,110));}
window.modernReview={focus:choose,models:state.buildings.filter(p=>p.era===modernEra).length,
  towerPick:kind=>{
    const p=state.buildings.find(p=>p.kind===kind);
    if(!p||!Object.hasOwn(skyline,kind))return null;
    const pixel=view.project(p.x,p.z-.65,skyline[kind].roof);
    return view.buildingAt(pixel.x,pixel.y)?.kind;
  },landmarks:state.buildings.filter(p=>Object.hasOwn(modernDiscoveries,p.kind)).length,
  event:()=>state.modernTownEvent?.kind??null,
  paving:state.jobs.some(j=>j.supplied),districts:new Set(state.buildings.map(p=>p.sector)).size,mode:stage};
if(!capture){
 requestAnimationFrame(function frame(now){
  const dt=paused||document.hidden?0:Math.min(.15,Math.max(0,(now-frameTime)/1000));
  frameTime=now;
  if(dt){state.time+=dt;village.step(dt);}
  input.flush();view.render(dt,input.active());
  requestAnimationFrame(frame);
 });
}
