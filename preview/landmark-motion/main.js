import {newSettlement,buyStoreItem,placeStoreItem,storeBuildSites} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
const kind=new URLSearchParams(location.search).get('kind')??'irrigationWheel';
const state=newSettlement();
state.gold=1_000_000;
const spots=storeBuildSites(state,kind);
const area=(kind==='timberloopCoaster'?'environment':'education');
const spot=spots.find(p=>p.sector===area)??spots[0];
if(!spot||!buyStoreItem(state,kind)||!placeStoreItem(state,kind,spot))throw Error('No valid landmark placement: '+kind);
state.time=36.19;
const village=createCitizens(state,()=>.49);
const view=await createSettlementView(document.querySelector('#world'),state,village,{onWorldSound:()=>true});
view.lookAt(spot.x,spot.z-.28,kind==='timberloopCoaster'?11.7:8.15);
view.orbit(kind==='timberloopCoaster'?-62:kind==='greatBell'?22:-110,-35);
window.stepLandmark=(seconds=0)=>{
 for(let k=0;k<Math.max(1,Math.round(seconds*20));k++){
   if(seconds)state.time+=.05;
   view.invalidate();view.render(seconds?.05:0);
 }
};
for(let i=0;i<9;i++){
 window.stepLandmark(0);
 await new Promise(r=>setTimeout(r,80));
}
window.landmarkReady=true;
