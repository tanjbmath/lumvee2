import {snapshot} from '../modern/fixture.js';
import {buyPlot,decodeSettlement,startPlotBuilding,stepSettlement} from '../../src/settlement/simulation.js';
import {highlandStage,stonewatch,terraceLevel,terraceSeconds} from '../../src/settlement/highlands.js';
const tick=(state,n)=>{for(let i=0;i<n;i++)stepSettlement(state,1);};
export function mountainFixture(mode='wild'){
  const state=snapshot(['wild','estuary'].includes(mode)?'forest':mode==='station'?'medieval':'modern');
  state.time=27;
  if(['wild','estuary'].includes(mode))return state;
  state.gold=50_000;
  state.districts.industry.level=terraceLevel-(mode==='station'?2:1);
  if(!buyPlot(state,stonewatch)||!buyPlot(state,'pineCrown'))throw Error('Highland purchase fails');
  const job=startPlotBuilding(state,stonewatch);
  if(!job)throw Error('Stonewatch cannot be placed');
  job.elapsed=job.duration;stepSettlement(state,0);
  if(mode!=='station'){
    state.districts.industry.level=terraceLevel;
    tick(state,mode==='grading'?15:terraceSeconds+28);
  }
  const previous=state.time;
  state.time=42;
  if(state.highlandWorks){
    const delta=state.time-previous;
    state.highlandWorks.startedAt+=delta;
    if(state.highlandWorks.startedAt<0&&mode==='complete')state.time+=150;
    if(state.highlandWorks.startedAt<0&&mode==='complete')state.highlandWorks.startedAt+=150;
    if(state.highlandWorks.finishedAt!=null)state.highlandWorks.finishedAt+=state.time-previous;
  }
  const restored=decodeSettlement(JSON.stringify(state));
  if(highlandStage(restored)!==mode)throw Error('Unexpected milestone: '+highlandStage(restored)+' wanted '+mode);
  return restored;
}
