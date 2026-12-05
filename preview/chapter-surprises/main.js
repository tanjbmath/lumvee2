import {chapterMomentPreview} from './fixture.js';
import {townShows} from '../../src/settlement/town-show-catalog.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
const {state,show}=chapterMomentPreview();
state.time=show.startedAt+6;
document.querySelector('h1').textContent=townShows[show.id].name;
const view=await createSettlementView(document.querySelector('#world'),state,createCitizens(state,()=>.4),{showReview:true});
view.lookAt(show.x,show.z,8);
view.orbit(-44,-30);
for(let i=0;i<8;i++){
 view.invalidate();view.render(.07);
 await new Promise(r=>setTimeout(r,90));
}
window.chapterPreviewReady=show.id;
