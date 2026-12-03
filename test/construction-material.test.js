import assert from 'node:assert/strict';
import test from 'node:test';
import {createCitizens} from '../src/settlement/citizens.js';
import {constructionMaterial,constructionReleaseTime} from '../src/settlement/construction-material.js';
import {entrance} from '../src/settlement/layout.js';
import {decodeSettlement,newSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {decodeScene,publicScene} from '../src/settlement/visit-protocol.js';

function pending(id,era){
  const state=newSettlement(),original=state.buildings.find(item=>item.id===id);
  const pose={...original,level:2,...(era&&{era})};
  const job={id:'project-qa',pose,upgrade:true,elapsed:3,duration:60};
  state.jobs.push(job);
  const village=createCitizens(state,()=>1);
  const builder=village.people.find(person=>person.id==='ash');
  Object.assign(builder,entrance(pose),{projectId:job.id,phase:'drop',elapsed:0,duration:.95,facing:pose.angle+Math.PI});
  return {state,village,job,builder};
}

for(const [label,id,era,asset] of [
  ['Forest','shop',null,'wood'],['Medieval','shop','medieval','flint'],
  ['Industrial','shop','industrial','crate'],['Industrial open field','barley','industrial','sack'],
]){
  test(`${label} construction places the actual held material at the worker handoff`,()=>{
    const {state,village,job,builder}=pending(id,era);
    assert.equal(constructionMaterial(job).asset,asset);
    assert.equal(job.supplied,undefined);
    village.step(constructionReleaseTime-.01);
    assert.equal(village.visual(builder).tool,asset);
    assert.equal(job.supplied,undefined);
    village.step(.02);
    assert.equal(builder.phase,'drop');
    assert.equal(village.visual(builder).tool,null);
    assert.equal(job.supplied,true);
    village.step(.4);
    assert.equal(builder.phase,'build');
    assert.equal(village.visual(builder).tool,'mallet');
    assert.equal(job.supplied,true);
    village.snapshot();
    const restored=decodeSettlement(JSON.stringify(state));
    assert.equal(restored.jobs[0].supplied,true);
    const visitor=decodeScene(publicScene(state,village,true));
    assert.equal(visitor.state.jobs[0].supplied,true);
  });
}

test('a reload before delivery waits for the real handoff, while finishing without delivery is unchanged',()=>{
  const {state,village,job}=pending('barley',null);
  assert.equal(constructionMaterial(job).asset,'sack');
  village.step(.4);
  village.snapshot();
  const before=decodeSettlement(JSON.stringify(state));
  assert.equal(before.jobs[0].supplied,undefined);
  const rebuilt=createCitizens(before,()=>1);
  rebuilt.step(.17);
  assert.equal(before.jobs[0].supplied,true);
  // Pending outcomes from old saves still finish normally when no worker arrives.
  const unattended=decodeSettlement(JSON.stringify(state));
  const oldDuration=unattended.jobs[0].duration;
  const oldGold=unattended.gold;
  unattended.jobs[0].elapsed=oldDuration-.1;
  assert.equal(stepSettlement(unattended,.11).length,1);
  assert.equal(unattended.jobs.length,0);
  assert.equal(unattended.gold,oldGold);
});
