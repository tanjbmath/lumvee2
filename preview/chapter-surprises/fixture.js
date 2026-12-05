import {snapshot} from '../modern/fixture.js';
import {activeTownShow,tryTownShow} from '../../src/settlement/town-shows.js';
import {settleLesson,stepSettlement} from '../../src/settlement/simulation.js';
import {districtReserves} from '../../src/settlement/district-reserves.js';
import {sectors} from '../../src/settlement/definitions.js';

function quiz(state){
 state.gold=90000;state.districts.commerce.resource=9000;
 return settleLesson(state,{id:'quiet-demo',sector:'commerce',activity:'arithmetic-practice'},{score:70,difficulty:'easy'},()=>.999);
}
export function chapterMomentPreview(){
 const state=snapshot('modern');
 state.chapterShows={};
 for(const p of state.buildings.filter(p=>p.sector==='commerce').slice(2))p.era='industrial';
 const job=quiz(state);
 if(!job?.upgrade||job.pose.era!=='modern')throw Error('Ordinary rebuild lost priority');
 job.supplied=true;job.elapsed=job.duration;stepSettlement(state,0);
 if(state.chapterShows['modern:commerce']!=='waiting')throw Error('Chapter moment not queued');
 // A normal slot picks the moment without a summon button or extra Gold.
 const current=state.time;
 tryTownShow(state,{seed:222,serial:0,nextAt:current+45},200,false);
 const show=activeTownShow(state);
 if(!show||state.chapterShows['modern:commerce']!=='seen')throw Error('No safe preview spot');
 return {state,show};
}
export function earnedPlanPreview(){
 const state=snapshot('modern');
 const site=state.buildings.find(p=>p.sector==='commerce');
 const bounds=[sectors.commerce.bounds,...districtReserves.commerce.map(r=>r.bounds)];
 let i=0;
 for(const [l,r,t,b] of bounds)for(let x=l+1;x<r;x+=2.3)for(let z=t+1;z<b;z+=2.3)
  state.buildings.push({...site,id:'preview-obstacle-'+(++i),x,z});
 const result=quiz(state);
 if(result?.type!=='blueprint')throw Error('Crowded fixture failed to bank its blueprint');
 // The preview player has since freed space. This isolated save can use the
 // Build card in the real, unchanged entry point rather than a mocked menu.
 state.buildings=state.buildings.filter(p=>!p.id.startsWith('preview-obstacle-'));
 state.time=35;state.hasSeenGuide=true;state.firstPlayGuide='done';
 return state;
}
