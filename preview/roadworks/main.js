import {newSettlement,buyPlot,stepSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {snapshot} from '../modern/fixture.js';

const params=new URLSearchParams(location.search);
const scene=params.get('scene');
if(scene==='avatar'||scene==='stroll'){
  const {previewTour}=await import('./tour.js');
  await previewTour(scene,params);
}else{
const era=params.get('scene')==='era', capture=params.has('capture');
const state=era?snapshot('paving'):newSettlement();
state.gold=100000;state.time=80;
const village=createCitizens(state,()=>.27);
const view=await createSettlementView(document.querySelector('#world'),state,village);
document.querySelector('h1').textContent=era?'Sunmeadow road upgrade':'Bridgewood access road';
document.querySelector('#replay').href=era?'?scene=era':'?scene=land';
if(capture)document.body.classList.add('capture');
view.resetCamera();
if(era){view.lookAt(-12,1.3,true);view.orbit(-40,-30);view.zoom(.60);}
else{view.lookAt(-38.7,-2.9,true);view.orbit(-45,-22);view.zoom(.61);}
view.render(.01);
if(era){const job=state.jobs[0];job.elapsed=job.duration;stepSettlement(state,0);}
else if(!buyPlot(state,'bridgewood'))throw Error('Could not buy Bridgewood');
village.rebuild();view.invalidate();view.render(.01);
let seconds=0,last=performance.now();
function draw(dt){
  seconds+=dt;
  document.querySelector('p').textContent=seconds<1.05?'1 · Crew marks out the lane':
    seconds<7.2?'2 · Crew lays the new surface':'3 · Road open';
  view.invalidate();view.render(dt);
}
if(capture){
  // Attend to the actual gameplay render at the requested animation frame.
  const target=Math.max(0,Math.min(8,Number(params.get('time'))||0));
  for(let t=0;t<target;t+=.12)draw(Math.min(.12,target-t));
  await new Promise(r=>setTimeout(r,450));
  view.invalidate();view.render(0);
  window.roadworkReady=true;
}else{
  requestAnimationFrame(function frame(now){
    const dt=Math.min(.10,(now-last)/1000);last=now;
    draw(dt);
    if(seconds<7.7)requestAnimationFrame(frame);
  });
  window.roadworkReady=true;
}

}
