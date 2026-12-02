import './style.css';
import '../toy-ui.css';
import {createCitizens} from './citizens.js';
import {sectorAt,sectors} from './definitions.js';
import {createSettlementView} from './view.js';
import {bindWorldInput} from './input.js';
import {fillSymbols,symbol} from './icons.js';
import {decodeScene,layoutKey,gateway} from './visit-protocol.js';

const el=id=>document.getElementById(id),world=el('settlement-world'),markers=el('district-labels');
const send=(type,payload={})=>parent.postMessage({channel:'lumvee-visit-local',type,...payload},location.origin);
fillSymbols();
let state,village,view,input,selected=null,latest=null,layout='',running=false,last=0,loading=false,targets=new Map();
const tags=new Map();
function clearCitizen(){selected=null;el('citizen-info').hidden=true;view?.stopFollowing();}
function intent(type,payload){send('intent',{action:type,payload});}
function choose(person){
  selected=person;view.followCitizen(person);el('citizen-info').hidden=false;
  intent('wake-citizen',{id:person.id});
}
function labels(){
  if(selected){
    const detail=village.details(selected);
    el('citizen-name').textContent=selected.name;
    el('citizen-role').textContent=detail.occupation+' · '+detail.district.name;
    el('citizen-activity').textContent=detail.activity;
  }
  const p=view.project(gateway.x,gateway.z,1.4),arrow=el('return-gateway');
  arrow.hidden=!p.visible;
  if(!arrow.hidden)arrow.style.transform='translate3d('+Math.round(p.x)+'px,'+Math.round(p.y)+'px,0)';
  for(const person of village.people){
    const {sleeping,unwell}=village.visual(person);
    let tag=tags.get(person.id);
    if(!sleeping&&!unwell){if(tag)tag.hidden=true;continue;}
    if(!tag){tag=document.createElement('span');tag.className='citizen-tag';markers.append(tag);tags.set(person.id,tag);}
    const kind=unwell?'care':'sleep';
    if(tag.dataset.kind!==kind){tag.dataset.kind=kind;tag.innerHTML=unwell?symbol('care'):'Zzz';}
    const pos=view.project(person.x,person.z,1.6);
    tag.hidden=!pos.visible;
    if(!tag.hidden)tag.style.transform='translate3d('+Math.round(pos.x)+'px,'+Math.round(pos.y)+'px,0)';
  }
}
function apply(frame){
  const next=frame.state,key=layoutKey(next);
  running=frame.running;
  const rosterChanged=key!==layout;
  Object.assign(state,next);
  if(rosterChanged){layout=key;village.rebuild();}
  const records=new Map(next.citizens.map(p=>[p.id,p]));
  for(const person of village.people){
    const record=records.get(person.id);
    if(!record)continue;
    const hidden=village.visual(person).hidden;
    const {x,z,facing,...rest}=record;
    // Use local roster definitions; only accept validated render-state fields.
    const target={x,z,facing};
    if(rosterChanged||hidden||Math.hypot(person.x-x,person.z-z)>6){person.x=x;person.z=z;person.facing=facing;}
    Object.assign(person,rest);
    targets.set(person.id,target);
  }
  view?.invalidate();
}
async function open(frame){
  loading=true;
  try{
    state=frame.state;running=frame.running;layout=layoutKey(state);
    village=createCitizens(state,()=>1);
    for(const person of village.people){
      const record=state.citizens.find(p=>p.id===person.id);
      if(record){person.moving=record.moving;targets.set(person.id,{x:record.x,z:record.z,facing:record.facing});}
    }
    view=await createSettlementView(world,state,village);
    view.lookAt(72,-7.1,false);
    input=bindWorldInput(world,view,{markerLayer:markers,dragDraft:()=>false,placeDraft:()=>{},pan(dx,dy,single){if(selected&&!single)return;clearCitizen();view.pan(dx,dy);},tap(x,y,type){
      const person=view.citizenAt(x,y,type!=='mouse');
      if(person){choose(person);return;}
      const point=view.groundPoint(x,y),sector=sectorAt(point.x,point.z);
      if(sector&&Object.hasOwn(sectors,sector))intent('wake-sector',{sector});
    }});
    el('zoom-in').onclick=()=>view.zoom(.81);
    el('zoom-out').onclick=()=>view.zoom(1.24);
    el('center-camera').onclick=()=>{clearCitizen();view.resetCamera();};
    el('close-citizen').onclick=clearCitizen;
    el('return-gateway').onclick=()=>send('return');
    if(latest)apply(latest);
    el('loading').hidden=true;
    requestAnimationFrame(render);
  }catch{el('loading-text').textContent='Could not load the visiting village. Return home to try again.';send('failed');}
}
function render(now){
  const dt=Math.min(.12,(now-(last||now))/1000);last=now;
  if(!document.hidden){
    const blend=1-Math.exp(-dt*13);
    for(const person of village.people){
      const to=targets.get(person.id);if(!to)continue;
      person.x+=(to.x-person.x)*blend;person.z+=(to.z-person.z)*blend;
      person.facing+=Math.atan2(Math.sin(to.facing-person.facing),Math.cos(to.facing-person.facing))*blend;
    }
    input.flush();view.render(dt,input.active(),running?dt:0);labels();
  }
  requestAnimationFrame(render);
}
window.addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==location.origin||event.data?.channel!=='lumvee-visit-local'||event.data.type!=='scene')return;
  const frame=decodeScene(event.data.scene);
  if(!frame){send('failed');return;}
  latest=frame;
  if(view)apply(frame);else if(!loading)void open(frame);
});
if(parent!==window)send('ready');
else el('loading-text').textContent='Open a visit through the village gateway.';
