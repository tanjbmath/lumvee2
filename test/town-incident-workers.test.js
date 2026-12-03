import assert from 'node:assert/strict';
import test from 'node:test';
import { makeNavigation } from '../src/settlement/layout.js';
import { newSettlement, occupied } from '../src/settlement/simulation.js';
import { activeTownIncident, townIncidents } from '../src/settlement/town-incidents.js';
import { incidentWorkerPose, planIncidentWorkers } from '../src/settlement/town-incident-workers.js';

test('each incident has a route for two workers and a distinct response', () => {
  const state = newSettlement();
  const layout = occupied(state);
  const navigation = makeNavigation(layout,state.ownedPlots);
  for (const [kind,spec] of Object.entries(townIncidents)) {
    state.incidents = {active:{kind,startedAt:0}};
    const plans = planIncidentWorkers(activeTownIncident(state),layout,state.ownedPlots);
    assert.equal(plans.length,2,kind);
    for (const plan of plans) {
      const snapshots = Array.from({length:spec.duration*10},(_,i)=>
        incidentWorkerPose(plan,i/10,i/10>spec.duration*.65)).filter(Boolean);
      assert.ok(snapshots.every(pose=>navigation.clear(pose)),kind);
      assert.ok(snapshots.some(pose=>pose.motion==='walk' && pose.tool),kind);
      assert.equal(snapshots.some(pose=>pose.motion==='run' && pose.alert),['fire','storm','accident'].includes(kind),kind);
      const recovery = Array.from({length:spec.duration*4},(_,i)=>i/4)
        .filter(time=>time>spec.duration*.65).map(time=>incidentWorkerPose(plan,time,true)).filter(Boolean);
      assert.ok(recovery.some(pose=>['pick','water','drop'].includes(pose.motion)),kind);
      const gentle = incidentWorkerPose(plan,1,false,true);
      assert.equal(gentle.motion,'idle',kind);
      assert.ok(navigation.clear(gentle),kind);
      assert.equal(incidentWorkerPose(plan,spec.duration+1,true),null,kind);
    }
  }
});
