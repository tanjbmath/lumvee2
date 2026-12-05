import assert from 'node:assert/strict';
import test from 'node:test';
import {discoverySnapshot,snapshot} from '../preview/modern/fixture.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {modernDiscoveries,modernDiscoveryKind,modernDiscoveryChance} from '../src/settlement/modern-discoveries.js';
import {districtSpaceProgress,eraPath,modernDiscoveryProgress} from '../src/settlement/progression.js';
import {decodeSettlement,newSettlement,settleLesson,stepSettlement} from '../src/settlement/simulation.js';
import {placementProblem} from '../src/settlement/layout.js';
import {decodeScene,publicScene} from '../src/settlement/visit-protocol.js';

const result={score:65,difficulty:'easy'};
const fund=(s,sector)=>{s.gold=30_000;s.districts[sector].resource=2500;};
const build=(s,sector,roll,id=sector)=>settleLesson(s,{id,sector,activity:'arithmetic-practice'},result,()=>roll);

test('rare civic projects wait for balanced Modern development; difficulty and mastery improve chances',()=>{
  assert.equal(modernDiscoveryProgress(newSettlement(),'industry'),null);
  const industrial=snapshot('industrial');
  for(const sector of Object.keys(modernDiscoveryKind))assert.equal(modernDiscoveryProgress(industrial,sector),null);
  const state=snapshot('modern');
  for(const p of state.buildings)if(!['industry','entertainment','education'].includes(p.sector))p.era='industrial';
  assert.equal(modernDiscoveryProgress(state,'industry'),null,'Three developed districts do not qualify');
  state.buildings.find(p=>p.kind==='nursery').era='modern';
  assert.deepEqual(modernDiscoveryProgress(state,'industry'),{kind:'solarWorkshop',guaranteed:false});
  const chance=(score,difficulty)=>modernDiscoveryChance({score,difficulty});
  assert.ok(chance(40,'easy')<chance(90,'easy'));
  assert.ok(chance(90,'easy')<chance(90,'medium')&&chance(90,'medium')<chance(90,'hard'));
});

test('a mature town can build each unique Civic discovery on Easy with an unlucky roll',()=>{
  const town=discoverySnapshot();
  const state=structuredClone(town);
  state.buildings=state.buildings.filter(p=>!Object.hasOwn(modernDiscoveries,p.kind));
  state.discoveries=state.discoveries.filter(k=>!Object.hasOwn(modernDiscoveries,k));
  // At this maturity the older ordinary buildings get priority. All
  // eight original civic rewards must still be reachable afterwards.
  for(const sector of Object.keys(eraPath)) {
    for(let i=0;districtSpaceProgress(state,sector).first && i<12;i++) {
      fund(state,sector);
      const upgrade=build(state,sector,.999,`space-${sector}-${i}`);
      assert.equal(upgrade.pose.era,'space');
      upgrade.elapsed=upgrade.duration;
      stepSettlement(state,0);
    }
  }
  for(const [sector,kind] of Object.entries(modernDiscoveryKind)){
    fund(state,sector);
    assert.deepEqual(modernDiscoveryProgress(state,sector),{kind,guaranteed:true});
    const job=build(state,sector,.999,`guaranteed-${sector}`);
    assert.equal(job.pose.kind,kind);
    assert.equal(job.upgrade,false);
    assert.equal(placementProblem(job.pose,state.buildings),'');
    assert.equal(modernDiscoveryProgress(state,sector),null);
    const recovered=decodeSettlement(JSON.stringify(state));
    assert.equal(recovered.jobs.find(j=>j.id===job.id).pose.kind,kind);
    job.supplied=true;job.elapsed=job.duration;
    assert.equal(stepSettlement(state,0)[0].pose.kind,kind);
    assert.equal(modernDiscoveryProgress(state,sector),null);
    fund(state,sector);
    assert.equal(build(state,sector,0,`guaranteed-${sector}`),null,'Replay never grants another project');
  }
  assert.equal(state.buildings.length,56);
  const decoded=decodeScene(publicScene(state,createCitizens(state,()=>.27),true));
  assert.equal(decoded.state.buildings.filter(p=>Object.hasOwn(modernDiscoveries,p.kind)).length,8);
  const corrupt=structuredClone(state);
  corrupt.buildings.find(p=>p.kind==='waterLab').sector='industry';
  assert.throws(()=>decodeSettlement(JSON.stringify(corrupt)),/Invalid Forest Epoch save/);
});

test('a full core district opens the next reserve for an eligible discovery',()=>{
  const state=snapshot('modern');
  assert.equal(modernDiscoveryProgress(state,'industry').guaranteed,true);
  fund(state,'industry');
  const job=build(state,'industry',.999);
  assert.equal(job.upgrade,false);
  assert.equal(job.pose.kind,'solarWorkshop');
  assert.equal(job.pose.reserve,1);
  assert.equal(state.reserveTiers.industry,1);
  assert.ok(!state.discoveries.includes('solarWorkshop'),'Only completion records the discovery');
});

test('the second wave appears later without requiring a lucky first-wave discovery',()=>{
  const state=snapshot('modern');
  const advancedSector='agriculture';
  assert.equal(modernDiscoveryProgress(state,advancedSector).guaranteed,true,'No civic build is required');
  for(const p of state.buildings)if(['commerce','environment','healthcare'].includes(p.sector))p.era='industrial';
  assert.equal(modernDiscoveryProgress(state,advancedSector),null,'Fewer than six Modern districts cannot roll late projects');
  assert.ok(modernDiscoveryProgress(state,'industry'),'An early project is already eligible at this maturity');
  const spare=state.buildings.find(p=>p.kind==='tradeStall');
  spare.era='modern';
  for(const p of state.buildings)if(['cottageRed','roseCottage','well','guestHouse'].includes(p.kind))p.era='industrial';
  assert.deepEqual(modernDiscoveryProgress(state,advancedSector),{kind:'verticalFarm',guaranteed:false});
});
