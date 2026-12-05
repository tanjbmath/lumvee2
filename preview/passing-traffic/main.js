import {newSettlement} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {passingTrafficEra,trafficRoutes,trafficPose,trafficRouteClear} from '../../src/settlement/passing-traffic.js';
import {snapshot} from '../modern/fixture.js';
import {fullReserveTown} from '../reserves/full-town.js';

const era=new URLSearchParams(location.search).get('era')??'forest';
const state=era==='forest'?newSettlement():era==='space'?fullReserveTown():snapshot(era);
state.time=36;
state.trade.cart=null;
const actualEra=passingTrafficEra(state);
if(actualEra!==era)throw Error(`Preview era mismatch: ${actualEra}`);
const route=trafficRoutes.find(r=>r.id==='school-loop');
if(!trafficRouteClear(route,state))throw Error('Preview route blocked');
const locationByEra={
 forest:{x:-9.8,z:.4,span:8.8,yaw:-92,backwards:false},
 medieval:{x:8.9,z:-.5,span:8.9,yaw:101,backwards:false},
 industrial:{x:.36,z:-9.3,span:7.6,yaw:-70,backwards:false},
 modern:{x:14.1,z:-24.7,span:8.3,yaw:110,backwards:true},
 space:{x:22.2,z:-.85,span:8.9,yaw:126,backwards:false},
};
// Use the normal street instead of the scenic loop for the Timberworks shot.
const lane=era==='industrial'?trafficRoutes[0]:era==='forest'?trafficRoutes[2]:route;
const {x,z,span,yaw,backwards}=locationByEra[era];
const points=lane.samples;
const start=points.reduce((best,p,i)=>
  (p.x-x)**2+(p.z-z)**2 < (points[best].x-x)**2+(points[best].z-z)**2?i:best,0);
const startDistance=(backwards?1-start/(points.length-1):start/(points.length-1))*lane.length;
let frame={era,route:lane,backwards,distance:startDistance};
const village=createCitizens(state,()=>.49);
const view=await createSettlementView(document.querySelector('#world'),state,village,{trafficPreview:{advance:()=>frame}});
view.lookAt(x,z,span);view.orbit(yaw,-42);
window.trafficFrame=(step=0,tracking=false)=>{
  frame={...frame,distance:startDistance+step};
  if(tracking){
    const pos=trafficPose(lane,frame.distance,backwards);
    view.lookAt(pos.x,pos.z,span);
  }
  view.invalidate();
  view.render(.066);
  return {era,route:lane.id,...trafficPose(lane,frame.distance,backwards)};
};
for(let i=0;i<9;i++){
  window.trafficFrame();
  await new Promise(resolve=>setTimeout(resolve,42));
}
window.trafficReady=true;
