// Real worker state machine, dwelling, walk animation and house marker, with
// an isolated save for repeatable frames. This entry is not a production page.
import '../../src/settlement/style.css';
import {newSettlement} from '../../src/settlement/simulation.js';
import {createCitizens,isRestHome} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {distance} from '../../src/settlement/definitions.js';
import {entrance} from '../../src/settlement/layout.js';

const state=newSettlement(),village=createCitizens(state,()=>1);
state.time=37;
const moss=village.people.find(p=>p.id==='moss');
for(const worker of village.people)if(worker!==moss){
  worker.elapsed=0;worker.duration=999;
}
Object.assign(moss,{x:3.38,z:-2.46,phase:'idle',elapsed:0,duration:0,round:2});
state.districts.industry.activity=5;
const frames=new Map();
let home;
for(let i=0;i<460;i++){
  village.step(.06);
  home=state.buildings.find(p=>p.id===moss.placeId&&isRestHome(p))??home;
  const mode=moss.phase,label=mode==='homeTravel'&&home&&distance(moss,entrance(home))<2.68?'walk':
    mode==='homeRest'?'rest':mode==='homeExit'&&moss.elapsed>.63?'leave':null;
  if(label&&!frames.has(label))frames.set(label,structuredClone(village.people));
  if(frames.size===3)break;
}
if(frames.size!==3)throw Error('Worker did not complete a home rest');
const view=await createSettlementView(document.querySelector('#world'),state,village);
const tag=document.querySelector('.citizen-tag');
const doorway=entrance(home);
view.lookAt(home.x-.38,home.z+1.15,8.8);
view.orbit(-63,-20);
window.restFrame=(name)=>{
  frames.get(name).forEach((p,i)=>Object.assign(village.people[i],structuredClone(p)));
  for(let i=0;i<4;i++){view.invalidate();view.render(.11);}
  const {restingHome}=village.visual(moss);
  tag.hidden=!restingHome;
  if(restingHome){
    const p=view.project(doorway.x,doorway.z,1.9);
    tag.style.transform=`translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0)`;
  }
  return {phase:moss.phase,house:home.id,hidden:village.visual(moss).hidden,marker:!tag.hidden};
};
window.restFrame('walk');
window.restReady=true;
