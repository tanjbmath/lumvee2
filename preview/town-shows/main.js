import {townShowFixture} from './fixture.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {showEras,showPools,townShows} from '../../src/settlement/town-show-catalog.js';
import {stageTownShow,showDuration} from '../../src/settlement/town-shows.js';
import {sectors} from '../../src/settlement/definitions.js';

const params=new URLSearchParams(location.search), capture=params.has('capture');
const spec=Object.hasOwn(townShows,params.get('show'))?townShows[params.get('show')]:showPools.shared[0];
let era=spec.era==='shared'?params.get('era'):spec.era;
if(!showEras.includes(era))era='forest';
if(capture)document.documentElement.dataset.capture='';
const state=townShowFixture(era);
const start=state.time;
const event=stageTownShow(state,spec.id,Number(params.get('spot'))||0);
if(!event)throw Error('No event clearing for '+spec.id);
state.townShow={serial:0,seen:{},recent:[],event};
const selector=document.querySelector('#show');
for(const [name,items] of Object.entries(showPools)){
  const group=document.createElement('optgroup');
  group.label=name==='shared'?'Every era':name[0].toUpperCase()+name.slice(1);
  for(const item of items)group.append(new Option(item.name,item.id));
  selector.append(group);
}
selector.value=spec.id;
selector.addEventListener('change',()=>{const href=new URL(location.href);href.searchParams.set('show',selector.value);location.href=href;});
document.querySelector('small').textContent=(spec.era==='shared'?'All eras':era+' era')+' · '+sectors[spec.sector].name;
document.querySelector('h1').textContent=spec.name;
document.querySelector('p').textContent=spec.description;
const village=createCitizens(state,()=>.27);
const view=await createSettlementView(document.getElementById('world'),state,village,{showReview:true});
view.lookAt(event.x,event.z,matchMedia('(max-width: 540px)').matches?6.9:6.8);
view.orbit(Number(params.get('yaw')??-8),Number(params.get('pitch')??-14));
let age=Number(params.get('age')??8.5), paused=capture, last=performance.now();
function draw(){
  state.time=start+age%showDuration;
  view.invalidate();view.render(.08);
}
draw();
await new Promise(resolve=>setTimeout(resolve,900));
for(let i=0;i<3;i++){draw();await new Promise(resolve=>setTimeout(resolve,100));}
window.townShowPreview={id:spec.id,era,at:[event.x,event.z],count:Object.keys(townShows).length};
document.getElementById('play').addEventListener('click',e=>{paused=!paused;e.target.textContent=paused?'Play':'Pause';});
if(!capture)requestAnimationFrame(function frame(t){
  if(!paused&&!document.hidden){age+=Math.min(.08,(t-last)/1000);draw();}
  last=t;requestAnimationFrame(frame);
});
