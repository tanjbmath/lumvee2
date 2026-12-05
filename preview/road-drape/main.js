import {newSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';

const params=new URLSearchParams(location.search);
const site=params.get('site')??'hill';
const poses={
  hill:{x:31.4,z:-25.55,s:9.1,yaw:-76,plot:'pineCrown'},
  mountain:{x:-52.75,z:-25.75,s:9.3,yaw:-112,plot:'slatePeak'},
  coast:{x:-.4,z:43,s:7.2,yaw:-20,plot:'beach'},
};
const {x,z,s,yaw,plot}=poses[site];
const state=newSettlement();
state.time=36;
state.ownedPlots=plot==='slatePeak'?['bridgewood','birchHollow','slatePeak']:[plot];
const village=createCitizens(state,()=>.49);
const view=await createSettlementView(document.querySelector('#world'),state,village);
view.lookAt(x,z,s);view.orbit(yaw,25);
for(let i=0;i<6;i++){
  view.invalidate();view.render(0);
  await new Promise(r=>setTimeout(r,55));
}
window.roadReady=true;
