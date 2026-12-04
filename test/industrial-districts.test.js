import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { eraModel, hasIndustrialModel, hasMedievalModel, hasModernModel, industrialEra, medievalEra, modernEra } from '../src/settlement/building-eras.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { buildings, goldStore, sectors } from '../src/settlement/definitions.js';
import { districtIndustrialProgress, districtModernProgress, eraPath } from '../src/settlement/progression.js';
import { decodeSettlement, newSettlement, settleLesson, stepSettlement } from '../src/settlement/simulation.js';

function lateTown() {
  const state=newSettlement();
  state.buildings.push({id:'building-102',kind:'joinery',sector:'industry',x:-6,z:-12,angle:0,level:2,era:industrialEra});
  for (const pose of state.buildings) {
    if (hasMedievalModel(pose.kind)) pose.era=pose.sector==='industry'?industrialEra:medievalEra;
  }
  for (const district of Object.values(state.districts)) district.level=6;
  state.discoveries.push('advanced-carpentry','wheelbarrow-haulage');
  return state;
}

function challenge(state,sector,id) {
  state.gold=10000;
  state.districts[sector].resource=10000;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},{score:90,difficulty:'medium'},()=>.999);
}

test('all regular district sites have an Industrial treatment and Gold Store models remain era-independent',()=>{
  const state=lateTown();
  const candidates=Object.entries(sectors).flatMap(([sector,spec])=>[...spec.developments,spec.mature].map(kind=>({sector,kind})));
  candidates.push(...state.buildings,
    {sector:'industry',kind:'smithYard'},{sector:'residential',kind:'lanternPost'},
    {sector:'agriculture',kind:'pasture'});
  for(const {sector,kind} of candidates) {
    assert.ok(hasIndustrialModel(kind),kind);
    const model=eraModel({sector,kind,era:industrialEra});
    assert.ok(model?.startsWith('industrial/'),kind);
    if(model!=='industrial/open')assert.ok(existsSync(new URL(`../src/assets/${model}.glb`,import.meta.url)),model);
  }
  for(const [kind,spec] of Object.entries(goldStore)) {
    assert.equal(eraModel({id:`store-${kind}`,sector:spec.legacySector??'residential',kind,era:industrialEra}),null);
    assert.ok(buildings[kind].model);
  }
  assert.equal(eraModel({sector:'healthcare',kind:'tradeStall',era:industrialEra}),null);
});

test('each district observes its local and pathway gates, then rebuilds every eligible site in place',()=>{
  for(const sector of Object.keys(sectors).filter(id=>id!=='industry')){
    const state=lateTown();
    state.buildings.filter(p=>p.sector!==sector).forEach(p=>p.era=hasMedievalModel(p.kind)?medievalEra:undefined);
    if(eraPath[sector].length)assert.equal(districtIndustrialProgress(state,sector).ready,false,sector);
    for(const id of eraPath[sector][0]??[])state.buildings.find(p=>p.sector===id).era=modernEra;
    if(sector==='agriculture')state.buildings.push({id:'farm-mill',kind:'mill',sector,x:-15,z:14,angle:0,level:1,era:medievalEra});
    state.districts[sector].level=5;
    assert.equal(districtIndustrialProgress(state,sector).ready,false);
    state.districts[sector].level=6;
    const neighbors=structuredClone(state.buildings.filter(pose=>pose.sector!==sector));
    const original=state.buildings.filter(pose=>pose.sector===sector).map(pose=>({...pose}));
    assert.ok(districtIndustrialProgress(state,sector).ready,sector);
    for(let i=0;i<original.length;i++){
      const job=challenge(state,sector,`industrial-${sector}-${i}`);
      assert.equal(job.upgrade,true,sector);
      assert.equal(job.pose.era,industrialEra,sector);
      const originalPose=original.find(pose=>pose.id===job.pose.id);
      assert.deepEqual(job.pose,{...originalPose,level:originalPose.level+1,era:industrialEra});
      job.elapsed=job.duration;
      stepSettlement(state,0);
    }
    assert.equal(districtIndustrialProgress(state,sector).converted,original.length);
    assert.deepEqual(state.buildings.filter(pose=>pose.sector!==sector),neighbors);
    assert.equal(districtIndustrialProgress(decodeSettlement(JSON.stringify(state)),sector).converted,original.length);
    while(districtModernProgress(state,sector).first){
      const {first,converted}=districtModernProgress(state,sector);
      const modern=challenge(state,sector,`modern-${sector}-${converted}`);
      assert.equal(modern.pose.id,first.id);
      assert.equal(modern.pose.era,modernEra);
      modern.elapsed=modern.duration;
      stepSettlement(state,0);
    }
    const next=challenge(state,sector,`new-${sector}`);
    if(next?.pose && hasIndustrialModel(next.pose.kind)) assert.equal(next.pose.era,hasModernModel(next.pose.kind)?modernEra:industrialEra);
  }
});

test('Industrial districts use their own workstations and activities through normal citizen routines',()=>{
  const state=lateTown();
  for(const pose of state.buildings)pose.era=industrialEra;
  const village=createCitizens(state,()=>1);
  const seen=new Set();
  for(let i=0;i<2100;i++){
    village.step(.15);
    state.time+=.15;
    for(const person of village.people){
      if(person.phase==='industrialService')seen.add(person.sector);
      if(person.phase==='water' && village.details(person).activity==='Opening the irrigation sluice')seen.add('agriculture');
      if(person.phase==='social' && village.details(person).activity.includes('bandstand'))seen.add('entertainment');
    }
    if(seen.size===7)break;
  }
  for(const sector of Object.keys(sectors).filter(id=>id!=='industry'))assert.ok(seen.has(sector),sector);
});
