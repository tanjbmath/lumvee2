import {newSettlement,buyPlot,startPlotBuilding,stepSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';

const params=new URLSearchParams(location.search);
const name=params.get('site')??'beach';
const fixtures={
  beach:{plot:'beach',x:-4.0,z:44.5,size:12,yaw:-32,era:null,sector:'healthcare'},
  'beach-medieval':{plot:'beach',x:-3.0,z:43.6,size:12,yaw:-32,era:'medieval',sector:'healthcare'},
  'western-modern':{plot:'bridgewood',x:-32.1,z:-1.25,size:10.8,yaw:95,era:'modern',sector:'agriculture'},
};
const {plot,x,z,size,yaw,era,sector}=fixtures[name];
const state=newSettlement();
state.gold=1_000_000;
if(!buyPlot(state,plot))throw Error('Preview could not buy '+plot);
const building=startPlotBuilding(state,plot);
if(!building)throw Error('Preview could not place '+plot+' shelter');
building.elapsed=building.duration;building.supplied=true;
stepSettlement(state,0);
const anchor=state.buildings.find(p=>p.sector===sector);
if(era)anchor.era=era;
state.time=36;
const village=createCitizens(state,()=>.49);
const view=await createSettlementView(document.querySelector('#world'),state,village);
view.lookAt(x,z,size);view.orbit(yaw,19);
for(let i=0;i<8;i++){
  view.invalidate();view.render(0);
  await new Promise(r=>setTimeout(r,55));
}
window.roadReady=true;
