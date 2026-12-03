import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeSettlement, newSettlement, stepSettlement } from '../src/settlement/simulation.js';
import { activeTownIncident, incidentTiming, stepIncidents, townIncidents } from '../src/settlement/town-incidents.js';

test('incidents use active play time, recover automatically and avoid immediate repeats', () => {
  const state = newSettlement();
  stepSettlement(state,0);
  assert.equal(state.incidents,null);
  stepIncidents(state,()=>0);
  assert.equal(state.incidents.nextAt,incidentTiming.first[0]);
  state.time = state.incidents.nextAt-1;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state),null);
  state.time++;
  const baseline = structuredClone(state);
  for (const [index,kind] of Object.keys(townIncidents).entries()) {
    const sample = structuredClone(baseline);
    stepIncidents(sample,()=>(index+.5)/Object.keys(townIncidents).length);
    assert.equal(activeTownIncident(sample).active.kind,kind);
  }
  stepIncidents(state,()=>0);
  const incident = activeTownIncident(state);
  assert.equal(incident.active.kind,'outbreak');
  assert.equal(incident.recovering,false);
  state.time += 35;
  assert.equal(activeTownIncident(state).recovering,true);
  state.time = incident.active.startedAt+incident.spec.duration;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state),null);
  state.time = state.incidents.nextAt;
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state).active.kind,'drought');
  assert.equal(state.gold,baseline.gold);
  assert.deepEqual(state.buildings,baseline.buildings);
  assert.deepEqual(state.districts,baseline.districts);
});

test('events skip sites under construction and survive reload without rerolling', () => {
  const state = newSettlement();
  state.time=120;
  state.incidents={nextAt:120,lastKind:null,active:null};
  const pose=state.buildings.find(site=>site.id==='willowrest-clinic');
  state.jobs.push({id:'clinic-job',pose:{...pose,level:2},upgrade:true,elapsed:0,duration:30});
  stepIncidents(state,()=>0);
  assert.equal(activeTownIncident(state).active.kind,'drought');
  const restored=decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.incidents,state.incidents);
  stepSettlement(restored,1);
  assert.deepEqual(restored.incidents,state.incidents);
  assert.equal(activeTownIncident(restored).elapsed,1);
});

test('older saves open and invalid optional event data cannot invalidate a village', () => {
  const state = newSettlement();
  delete state.incidents;
  assert.equal(decodeSettlement(JSON.stringify(state)).incidents,null);
  state.incidents={nextAt:220,lastKind:'unknown',active:{ kind:'unknown', startedAt:0 }};
  assert.deepEqual(decodeSettlement(JSON.stringify(state)).incidents,{nextAt:220,lastKind:null,active:null});
});
