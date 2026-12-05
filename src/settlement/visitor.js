import './style.css';
import '../toy-ui.css';
import {createCitizens} from './citizens.js';
import {sectorAt,sectors} from './definitions.js';
import {openReserveLots} from './district-reserves.js';
import {createSettlementView} from './view.js';
import {bindWorldInput} from './input.js';
import {fillSymbols,symbol} from './icons.js';
import {decodeScene,layoutKey,gateway,createVisitWalk,visitWalkKey} from './visit-protocol.js';

const el=id=>document.getElementById(id),world=el('settlement-world'),markers=el('district-labels');
const send=(type,payload={})=>parent.postMessage({channel:'lumvee-visit-local',type,...payload},location.origin);
fillSymbols();
let state,village,view,input,selected=null,latest=null,layout='',running=false,last=0,loading=false,targets=new Map();
const tags=new Map();
let guestWalk=null,guestKey='',guestTime=0,guestTarget=0;
function activeSector(x,z){
  return sectorAt(x,z)??openReserveLots(state.reserveTiers).find(({bounds:[l,r,t,b]})=>x>=l&&x<=r&&z>=t&&z<=b)?.sector;
}
function clearCitizen(){selected=null;el('citizen-info').hidden=true;view?.stopFollowing();}
function intent(type,payload){send('intent',{action:type,payload});}
function choose(person){
  selected=person;view.followCitizen(person);el('citizen-info').hidden=false;
  if(!person.avatarKind)intent('wake-citizen',{id:person.id});
}
function labels(){
  if(selected){
    const area=sectors[activeSector(selected.x,selected.z)]??{name:'Alderbrook'};
    const detail=selected.avatarKind ? {occupation:'Your visitor',district:area,activity:selected.moving?'Exploring Alderbrook':'Looking around'} : village.details(selected);
    el('citizen-name').textContent=selected.name;
    el('citizen-role').textContent=detail.occupation+' · '+detail.district.name;
    el('citizen-activity').textContent=detail.activity;
  }
  const p=view.project(gateway.x,gateway.z,1.4),arrow=el('return-gateway');
  arrow.hidden=!p.visible;
  if(!arrow.hidden)arrow.style.transform='translate3d('+Math.round(p.x)+'px,'+Math.round(p.y)+'px,0)';
  const restingDoors=new Set();
  for(const person of village.people){
    const {sleeping,unwell,restingHome}=village.visual(person);
    let tag=tags.get(person.id);
    if((!sleeping&&!unwell)||restingHome&&restingDoors.has(restingHome.id)){if(tag)tag.hidden=true;continue;}
    if(restingHome)restingDoors.add(restingHome.id);
    if(!tag){tag=document.createElement('span');tag.className='citizen-tag';markers.append(tag);tags.set(person.id,tag);}
    const kind=unwell?'care':'sleep';
    if(tag.dataset.kind!==kind){tag.dataset.kind=kind;tag.innerHTML=unwell?symbol('care'):'Zzz';}
    const anchor=restingHome?village.followPoint(person):person;
    const pos=view.project(anchor.x,anchor.z,restingHome?1.9:1.6);
    tag.hidden=!pos.visible;
    if(!tag.hidden)tag.style.transform='translate3d('+Math.round(pos.x)+'px,'+Math.round(pos.y)+'px,0)';
  }
}
function apply(frame){
  const next=frame.state,key=layoutKey(next);
  running=frame.running;
  const rosterChanged=key!==layout;
  Object.assign(state,next);
  const nextGuestKey=frame.guest ? JSON.stringify(frame.guest)+visitWalkKey(state) : '';
  if(nextGuestKey!==guestKey){
    guestWalk=frame.guest ? createVisitWalk(state,frame.guest) : null;
    guestKey=nextGuestKey;guestTime=next.time;
    if(!guestWalk)view?.setVisitorAvatar(null);
  }
  guestTarget=next.time;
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
    view=await createSettlementView(world,state,village,{showPlayerAvatar:false});
    view.lookAt(72,-7.1,false);
    input=bindWorldInput(world,view,{markerLayer:markers,dragDraft:()=>false,placeDraft:()=>{},pan(dx,dy,single){if(selected&&!single)return;clearCitizen();view.pan(dx,dy);},tap(x,y,type){
      const person=view.citizenAt(x,y,type!=='mouse');
      if(person){choose(person);return;}
      const point=view.groundPoint(x,y),sector=activeSector(point.x,point.z);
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
    if(guestWalk){
      // Smooth across normal snapshot jitter without running ahead indefinitely.
      guestTime=running ? Math.max(guestTarget-.35,Math.min(guestTarget+.3,guestTime+dt)) : guestTarget;
      view.setVisitorAvatar(guestWalk(guestTime,running));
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
