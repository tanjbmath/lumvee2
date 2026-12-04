import assert from 'node:assert/strict';
import test from 'node:test';
import { newSettlement, settleLesson, stepSettlement, decodeSettlement } from '../src/settlement/simulation.js';
import { eraEntry, eraPath, districtEnteredEra, districtEras, districtMedievalProgress, districtIndustrialProgress, districtModernProgress, forestProgress } from '../src/settlement/progression.js';
import { rowanPath, rowanPathLine } from '../src/settlement/rowan-path.js';
import { sectors } from '../src/settlement/definitions.js';
import { snapshot } from '../preview/modern/fixture.js';

const challenge=(state,sector)=>{
  state.gold=100_000;state.districts[sector].resource=10_000;
  return settleLesson(state,{id:'path-'+state.lessons.length,sector,activity:'arithmetic-practice'},{score:70,difficulty:'easy'},()=>.56);
};
const finish=(state,job)=>{
  assert.ok(job?.duration);
  job.supplied=true;job.elapsed=job.duration;
  assert.equal(stepSettlement(state,0)[0]?.pose.id,job.pose.id);
};

test('the first completed site opens the branch, not a quiz or a queued project',()=>{
  const s=snapshot('forest');
  assert.ok(forestProgress(s).ready);
  assert.equal(rowanPath(s)?.sector,'education');
  assert.match(rowanPathLine(rowanPath(s,'industry'),'en'),/Hearthside/);
  assert.match(rowanPathLine(rowanPath(s,'healthcare'),'ms'),/Hearthside \(Perumahan\) dan Sunmeadow \(Pertanian\)/);
  assert.match(rowanPathLine(rowanPath(s,'entertainment'),'zh'),/Sunmeadow（农业）或Coppercross（贸易）/);
  assert.notEqual(challenge(s,'industry').pose.era,'medieval','a locked district can still improve at its current era');
  finish(s,s.jobs[0]);
  const school=challenge(s,'education');
  assert.equal(school.pose.era,'medieval');
  assert.equal(eraEntry(s,'residential','medieval').allowed,false);
  finish(s,school);
  assert.equal(eraEntry(s,'residential','medieval').allowed,true);
  assert.equal(eraEntry(s,'environment','medieval').allowed,true);
  assert.equal(eraEntry(s,'industry','medieval').allowed,false);
  finish(s,challenge(s,'residential'));
  assert.equal(eraEntry(s,'industry','medieval').allowed,true);
  assert.equal(eraEntry(s,'healthcare','medieval').allowed,false);
  assert.ok(s.buildings.some(p=>p.sector==='residential'&&!p.era));
});

test('the approved path has no dead ends from Medieval through Modern',()=>{
  const s=snapshot('forest');
  for(const era of districtEras.filter(era=>era!=='space')){
    const targets=Object.keys(eraPath);
    for(const sector of targets){
      const job=challenge(s,sector);
      assert.equal(job.pose.era,era,`${era} ${sector}`);
      finish(s,job);
    }
    // Finish the existing rebuilds in the era before attempting the next one.
    const marker=[districtMedievalProgress,districtIndustrialProgress,districtModernProgress][districtEras.indexOf(era)];
    for(const sector of targets)while(marker(s,sector).first){
      const job=challenge(s,sector);
      assert.equal(job.pose.era,era);
      finish(s,job);
    }
    assert.ok(targets.every(id=>districtEnteredEra(s,id,era)));
  }
});

test('a previous save keeps Industrial entry and later eras satisfy earlier dependencies',()=>{
  const s=newSettlement(),home=s.buildings.find(p=>p.id==='home-east');
  home.era='modern';
  s.buildings.find(p=>p.id==='home-west').era='medieval';
  s.districts.residential.level=8;
  const restored=decodeSettlement(JSON.stringify(s));
  assert.ok(eraEntry(restored,'industry','industrial').allowed);
  assert.ok(eraEntry(restored,'industry','medieval').allowed);
  assert.equal(challenge(restored,'residential').pose.era,'industrial');
});

test('a festival can follow either food or trade, without requiring both',()=>{
  for(const source of ['agriculture','commerce']){
    const s=newSettlement();
    s.buildings.find(p=>p.sector===source).era='modern';
    assert.ok(eraEntry(s,'entertainment','modern').allowed);
    assert.equal(eraEntry(s,'healthcare','modern').allowed,false);
  }
});


test('every Rowan era hint labels the district and its role without renaming districts',()=>{
  const english=['Education','Housing','Environment','Industry','Farming','Trade','Healthcare','Recreation'];
  for(const [i,sector] of Object.keys(eraPath).entries()){
    const hint={sector,era:'modern',missing:[]};
    assert.ok(rowanPathLine(hint,'en').includes(`${sectors[sector].name} (${english[i]})`));
  }
  const hint={sector:'industry',era:'modern',missing:[['residential']]};
  assert.equal(rowanPathLine(hint,'en'),'Before Timberworks (Industry) can go Modern, finish a Modern rebuild in Hearthside (Housing).');
});
