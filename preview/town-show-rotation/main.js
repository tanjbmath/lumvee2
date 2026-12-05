// Run the real scheduler instead of staging a show by hand. Captures a slot
// in the same built-out town where the old rotation stopped entirely.
import {fullReserveTown} from '../reserves/full-town.js';
import {activeTownShow,tryTownShow} from '../../src/settlement/town-shows.js';
import {townShows} from '../../src/settlement/town-show-catalog.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';

const state=fullReserveTown(true);
for(let serial=0;serial<=170;serial+=2){
  state.time+=220;
  tryTownShow(state,{seed:222,serial,nextAt:state.time+45},200,false);
}
const event=activeTownShow(state);
if(!event)throw Error('Late rotation ended without a show');
state.time=event.startedAt+7;
document.querySelector('h1').textContent=townShows[event.id].name;
const village=createCitizens(state,()=>.27);
const view=await createSettlementView(document.getElementById('world'),state,village,{showReview:true});
view.lookAt(event.x+.48,event.z-.28,10.4);
view.orbit(23,-28);
for(let i=0;i<10;i++){
  view.invalidate();view.render(.08);
  await new Promise(r=>setTimeout(r,85));
}
window.rotationReady={id:event.id,slot:state.townShow.serial,buildings:state.buildings.length};
