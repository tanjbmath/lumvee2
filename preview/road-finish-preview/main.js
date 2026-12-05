import {newSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {placementProblem} from '../../src/settlement/layout.js';
const p=new URLSearchParams(location.search), stage=p.get('era')??'forest';
const state=newSettlement(),fork=p.get('scene')==='fork';state.time=32;state.buildings[0].x=-12.6;
const mill={id:'preview-mill',kind:'sawmill',sector:'industry',angle:.7,level:3,x:-7,z:-14};
const move=placementProblem(mill,state.buildings,[]);
if(move)throw Error(move);
state.buildings.push(mill);
if(fork){
  for(const [id,x,z] of [['home-east',12.2,-12],['home-west',10.2,-7.3]]){
    const home=state.buildings.find(b=>b.id===id);
    Object.assign(home,{x,z,angle:1.4});
    const problem=placementProblem(home,state.buildings,[]);
    if(problem)throw Error(problem);
  }
}
for(const b of state.buildings)b.era=stage==='forest'?undefined:stage;
for(const d of Object.values(state.districts))d.level=5;
const village=createCitizens(state,()=>.37);
const view=await createSettlementView(document.querySelector('#world'),state,village);
if(fork){view.lookAt(13,-5.8,17.2);view.orbit(-34,28);}
else{view.lookAt(-3.9,-14.5,15.8);view.orbit(-19,18);}
for(let t=0;t<8;t++){
  const dt=.10;village.step(dt);view.render(dt);
  await new Promise(r=>setTimeout(r,220));
}
await document.fonts.ready;
await new Promise(r=>setTimeout(r,600));
view.invalidate();view.render(.01);
window.previewReady=stage;
