import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitizens } from '../src/settlement/citizens.js';
import { eraModel, hasIndustrialModel, hasModernModel, industrialEra, medievalEra, modernEra } from '../src/settlement/building-eras.js';
import { districtIndustrialProgress, districtModernProgress, eraPath } from '../src/settlement/progression.js';
import { decodeSettlement, newSettlement, settleLesson, stepSettlement, upgradeCost } from '../src/settlement/simulation.js';
import { decodeScene, publicScene } from '../src/settlement/visit-protocol.js';
import { railServiceOpen } from '../src/settlement/trade.js';
import { incidentChance } from '../src/settlement/town-incidents.js';
import { sawReward } from '../src/settlement/carpentry.js';
import { barrowReward } from '../src/settlement/logistics.js';

const anchors={industry:'workshop',residential:'cabin',agriculture:'field',entertainment:'camp',education:'school',commerce:'tradeStall',environment:'nursery',healthcare:'clinic'};
const result={score:70,difficulty:'easy',language:'en'};
const request=(sector,id=sector)=>({id,sector,activity:'arithmetic-practice'});
const fixture=()=>{
  const state=newSettlement();
  state.gold=30_000;
  for(const district of Object.values(state.districts)){
    district.level=8;district.resource=999;
  }
  for(const pose of state.buildings)if(hasIndustrialModel(pose.kind))pose.era=industrialEra;
  return state;
};
const allowModern=(state,sector)=>{
  for(const id of eraPath[sector][0]??[])state.buildings.find(p=>p.sector===id).era=modernEra;
};
const finish=(state,job)=>{
  job.elapsed=job.duration-.1;
  assert.equal(stepSettlement(state,.11)[0].id,job.id);
  return state.buildings.find(site=>site.id===job.pose.id);
};

for(const [sector,kind] of Object.entries(anchors))test(`${sector} reaches Modern via a normal quiz without changing the original footprint`,()=>{
  const state=fixture();allowModern(state,sector);
  const progress=districtModernProgress(state,sector);
  assert.equal(progress.ready,true);
  assert.equal(progress.first.kind,kind);
  assert.equal(hasModernModel(kind),true);
  const prior={...progress.first};
  const gold=state.gold,cost=upgradeCost(state,sector);
  const job=settleLesson(state,request(sector),result,()=>0);
  assert.equal(job.pose.id,prior.id);
  assert.equal(job.pose.era,modernEra);
  assert.equal(job.upgrade,true);
  assert.ok(state.gold<gold && gold-state.gold<=cost.gold);
  assert.equal(state.buildings.find(site=>site.id===job.pose.id).era,industrialEra);
  assert.equal(settleLesson(state,request(sector,'another'),result,()=>0),null);
  const restored=decodeSettlement(JSON.stringify(state));
  const completed=finish(restored,restored.jobs[0]);
  for(const field of ['x','z','angle','kind','id','sector'])assert.equal(completed[field],prior[field]);
  assert.equal(eraModel(completed),`modern/${kind}`);
  assert.equal(districtModernProgress(restored,sector).converted,1);
  assert.equal(districtModernProgress(restored,sector).first?.kind,sector==='residential'?'cottageRed':undefined);
  assert.equal(districtIndustrialProgress(restored,sector).converted,districtIndustrialProgress(restored,sector).sites.length);
  assert.equal(settleLesson(restored,request(sector),result,()=>0),null,'A reload cannot repeat the same lesson.');
  const visit=decodeScene(publicScene(restored,createCitizens(restored,()=>1),true));
  assert.equal(visit.state.buildings.find(site=>site.id===prior.id).era,modernEra);
  assert.equal(visit.state.gold,0);
});

test('all Industrial sites finish first; older buildings and unsupported sites are never mislabeled Modern',()=>{
  const state=fixture();
  allowModern(state,'residential');
  const older=state.buildings.find(site=>site.id==='home-west');
  older.era=medievalEra;
  assert.equal(districtModernProgress(state,'residential').ready,false);
  const industrial=settleLesson(state,request('residential','first'),result,()=>0);
  assert.equal(industrial.pose.id,older.id);
  assert.equal(industrial.pose.era,industrialEra);
  finish(state,industrial);
  assert.equal(districtModernProgress(state,'residential').ready,true);
  assert.equal(hasModernModel('well'),true);
  assert.equal(eraModel({id:'well',sector:'residential',kind:'well',era:modernEra}),'modern/well');
  assert.equal(eraModel({id:'wrong',sector:'industry',kind:'cabin',era:modernEra}),null);
});

test('Sunmeadow rebuilds field then irrigation station then secondary field',()=>{
  const state=fixture();
  allowModern(state,'agriculture');
  state.buildings.push(
    {id:'farmwell',kind:'farmWell',sector:'agriculture',x:-15,z:8,angle:0,level:1,era:industrialEra},
    {id:'more-field',kind:'secondField',sector:'agriculture',x:-17,z:14,angle:0,level:1,era:industrialEra},
  );
  for(const kind of ['field','farmWell','secondField']){
    const job=settleLesson(state,request('agriculture',kind),result,()=>0);
    assert.equal(job.pose.kind,kind);
    assert.equal(job.pose.era,modernEra);
    finish(state,job);
  }
  assert.equal(districtModernProgress(state,'agriculture').converted,3);
});

test('the Modern Coppercross depot keeps existing freight rail access',()=>{
  const state=fixture();allowModern(state,'commerce');
  const job=settleLesson(state,request('commerce'),result,()=>0);
  assert.equal(railServiceOpen(state),true);
  finish(state,job);
  assert.equal(railServiceOpen(state),true);
});

test('the Modern workshop preserves Industrial fire protection',()=>{
  const state=fixture();allowModern(state,'industry');
  const before=incidentChance(state,'fire');
  const job=settleLesson(state,request('industry'),result,()=>0);
  finish(state,job);
  assert.equal(incidentChance(state,'fire'),before);
});

test('Industrial Timberworks and farm remain in their existing order before Modern begins',()=>{
  const state=fixture();
  const workshop=state.buildings.find(site=>site.id==='shop');
  workshop.era=medievalEra;
  state.buildings.push({id:'joinery-test',kind:'joinery',sector:'industry',x:-15,z:-12,angle:0,level:1,era:medievalEra});
  state.discoveries.push(sawReward,barrowReward);
  allowModern(state,'industry');allowModern(state,'agriculture');
  assert.equal(districtIndustrialProgress(state,'industry').ready,true);
  assert.equal(districtModernProgress(state,'industry').ready,false);
  const joinery=settleLesson(state,request('industry','industrial-joinery'),result,()=>0);
  assert.equal(joinery.pose.id,'joinery-test');
  assert.equal(joinery.pose.era,industrialEra);
  finish(state,joinery);
  assert.equal(districtModernProgress(state,'industry').ready,false);
  const depot=settleLesson(state,request('industry','industrial-workshop'),result,()=>0);
  assert.equal(depot.pose.id,'shop');
  assert.equal(depot.pose.era,industrialEra);
  finish(state,depot);
  const repair=settleLesson(state,request('industry','modern-workshop'),result,()=>0);
  assert.equal(repair.pose.id,'shop');
  assert.equal(repair.pose.era,modernEra);

  const field=state.buildings.find(site=>site.id==='barley');
  field.era=undefined;
  state.buildings.push({id:'mill-test',kind:'mill',sector:'agriculture',x:-15,z:14,angle:0,level:2,era:medievalEra});
  const first=settleLesson(state,request('agriculture','industrial-field'),result,()=>0);
  assert.equal(first.pose.id,'barley');
  assert.equal(first.pose.era,industrialEra);
  finish(state,first);
  const mill=settleLesson(state,request('agriculture','industrial-mill'),result,()=>0);
  assert.equal(mill.pose.id,'mill-test');
  assert.equal(mill.pose.era,industrialEra);
  finish(state,mill);
  assert.equal(settleLesson(state,request('agriculture','modern-field'),result,()=>0).pose.era,modernEra);
});
