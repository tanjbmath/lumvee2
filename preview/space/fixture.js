import { snapshot } from '../modern/fixture.js';
import { spaceEra } from '../../src/settlement/building-eras.js';
import { districtSpaceProgress, eraPath } from '../../src/settlement/progression.js';
import { spaceLandmarkKinds } from '../../src/settlement/space-landmarks.js';
import { decodeSettlement, settleLesson, stepSettlement } from '../../src/settlement/simulation.js';

export function spacePreviewLesson(state,sector){
  state.gold=100_000;
  state.districts[sector].resource=10_000;
  return settleLesson(state,{id:'space-preview-'+state.lessons.length,sector,activity:'arithmetic-practice'},{score:85,difficulty:'easy'},()=>.999);
}
export function finishPreviewJob(state,job){
  job.supplied=true;job.elapsed=job.duration;stepSettlement(state,0);
}
export function spaceSnapshot(mode='space'){
  const state=snapshot('modern');
  if(mode==='modern')return state;
  if(mode==='landmarks')for(const p of state.buildings)if(p.id.startsWith('demo-')){
    const old=p.id;
    p.id='building-'+old;
    if(state.crops[old]){state.crops[p.id]=state.crops[old];delete state.crops[old];}
  }
  for(const district of Object.keys(eraPath)){
    while(districtSpaceProgress(state,district).first){
      const job=spacePreviewLesson(state,district);
      if(job?.pose.era!==spaceEra)throw Error(district+' did not follow the normal Space upgrade path');
      if(mode==='construction'){
        job.supplied=true;job.elapsed=job.duration*.62;
        return decodeSettlement(JSON.stringify(state));
      }
      finishPreviewJob(state,job);
      if(mode==='flagships')break;
    }
  }
  if(mode==='landmarks'){
    for(const district of Object.keys(eraPath))for(let i=0;i<3;i++){
      const job=spacePreviewLesson(state,district);
      if(job?.pose)finishPreviewJob(state,job);
    }
    for(const kind of spaceLandmarkKinds)if(!state.buildings.some(p=>p.kind===kind))throw Error('Preview could not naturally build '+kind);
  }
  return decodeSettlement(JSON.stringify(state));
}
