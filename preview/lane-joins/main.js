import {newSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {placementProblem} from '../../src/settlement/layout.js';

const p=new URLSearchParams(location.search),phase=p.get('phase')??'after';
const state=newSettlement();state.time=32;
Object.assign(state.buildings.find(b=>b.id==='green'),{x:9,z:12.3,angle:0});
const booth={id:'preview-games',kind:'market',sector:'entertainment',angle:0,level:1,x:18,z:12.48};
state.buildings.push(booth);
const world=document.querySelector('#world');
const village=createCitizens(state,()=>.37);
const view=await createSettlementView(world,state,village);
view.lookAt(12.6,12.25,18.5);
view.orbit(-20,23);
view.render(0);
if(phase!=='before'){
  const target={...booth,x:15.5};
  const problem=placementProblem(target,state.buildings,[]);
  if(problem)throw Error(problem);
  Object.assign(booth,target);
  village.rebuild(booth.id);
  view.invalidate();view.render(0); // Confirmed move in Design; roads stay as they were.
  if(phase!=='paused'){
    const frames=phase==='work'?17:37;
    for(let i=0;i<frames;i++){
      view.render(.24); // Actual resumed renderer and animation.
      if(i%10===0)await new Promise(r=>setTimeout(r,75));
    }
  }
}
await new Promise(r=>setTimeout(r,450));
view.invalidate();view.render(0);
window.laneJoinPreviewReady=phase;
