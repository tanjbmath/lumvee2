import test from 'node:test';
import assert from 'node:assert/strict';
import {landPlots,sectors} from '../src/settlement/definitions.js';
import {highlandHeight,highlandStage,ridgeApron,ridgeGrade,stonewatch,terraceLevel} from '../src/settlement/highlands.js';
import {buyPlot,canReachPlot,conditions,decodeSettlement,newSettlement,occupied,plotPrice,startPlotBuilding,stepSettlement,storeBuildSites} from '../src/settlement/simulation.js';
import {entrance,makeNavigation,placementProblem} from '../src/settlement/layout.js';
import {plotRoads} from '../src/settlement/plot-roads.js';
import {publicScene,decodeScene} from '../src/settlement/visit-protocol.js';
const tick=(s,n)=>{for(let i=0;i<n;i++)stepSettlement(s,1);};
const fund=()=>{const s=newSettlement();s.gold=100000;return s;};
function establish(s){
  s.buildings.find(p=>p.kind==='workshop').era='medieval';
  assert.ok(buyPlot(s,stonewatch));
  const j=startPlotBuilding(s,stonewatch);assert.ok(j);j.elapsed=j.duration;stepSettlement(s,0);
}
test('three purchasable mountain sites use existing pricing and approach rules',()=>{
  const s=fund();
  assert.ok(canReachPlot(s,stonewatch));
  assert.ok(canReachPlot(s,'pineCrown'));
  assert.equal(canReachPlot(s,'slatePeak'),false);
  for(const id of ['bridgewood','birchHollow','slatePeak','pineCrown',stonewatch]){
    const before=s.gold,price=plotPrice(s,id);assert.ok(buyPlot(s,id));assert.equal(s.gold,before-price);
    assert.equal(buyPlot(s,id),false);
    assert.ok(plotRoads(s.ownedPlots).some(road=>road[0]===id));
  }
  assert.ok(plotRoads(s.ownedPlots).some(road=>road[0]==='slate-approach'));
  const j=startPlotBuilding(s,'pineCrown');assert.ok(j);
  assert.ok(highlandHeight(j.pose.x,j.pose.z)>4.5);
  assert.ok(makeNavigation(occupied(s),s.ownedPlots).route({x:0,z:0},entrance(j.pose)));
});
test('no existing district gets a terrain lift and new footprints are level',()=>{
  for(const {bounds:[a,b,c,d]} of Object.values(sectors))
    for(let x=a;x<=b;x+=1.5)for(let z=c;z<=d;z+=1.5)assert.equal(highlandHeight(x,z),0);
  assert.ok(ridgeGrade(ridgeApron.x,ridgeApron.z)<.07);
  assert.ok(landPlots[stonewatch].buildBounds);
});
test('Stonewatch is locked in Forest and the completed Medieval district supports real Timberworks output',()=>{
  const s=fund();assert.ok(buyPlot(s,stonewatch));
  assert.equal(highlandStage(s),'owned');assert.equal(startPlotBuilding(s,stonewatch),null);
  s.buildings.find(p=>p.kind==='workshop').era='medieval';assert.equal(highlandStage(s),'ready');
  const before=conditions(s).industry,j=startPlotBuilding(s,stonewatch);
  assert.ok(j);assert.equal(startPlotBuilding(s,stonewatch),null);
  assert.equal(conditions(s).industry,before);j.elapsed=j.duration;
  stepSettlement(s,0);
  assert.equal(highlandStage(s),'station');assert.ok(Math.abs(conditions(s).industry/before-1.06)<1e-9);
});
test('only a finished Modern site and district level open one non-destructive, resumable terrace and annex',()=>{
  let s=fund();establish(s);const record=structuredClone(s.buildings);
  s.districts.industry.level=terraceLevel;stepSettlement(s,1);
  assert.equal(highlandStage(s),'station');
  s.buildings.find(p=>p.kind==='workshop').era='modern';s.districts.industry.level--;stepSettlement(s,1);
  assert.equal(highlandStage(s),'station');
  s.districts.industry.level++;s.lessons.push({id:'original',activity:'arithmetic-practice'});const originalGold=s.gold;
  stepSettlement(s,1);assert.equal(highlandStage(s),'grading');
  const before=structuredClone(s.highlandWorks);
  tick(s,14);s=decodeSettlement(JSON.stringify(s));assert.deepEqual(s.highlandWorks,before);
  assert.equal(s.jobs.length,0);tick(s,18);assert.equal(highlandStage(s),'building');
  assert.equal(s.jobs.filter(j=>j.pose.kind==='ridgeAnnex').length,1);
  s=decodeSettlement(JSON.stringify(s));tick(s,38);
  assert.equal(s.buildings.filter(p=>p.kind==='ridgeAnnex').length,1);
  assert.equal(highlandStage(s),'complete');
  assert.equal(s.gold,originalGold);
  assert.deepEqual(s.lessons,[{id:'original',activity:'arithmetic-practice'}]);
  assert.deepEqual(s.buildings.slice(0,record.length).map(({id,x,z,angle})=>[id,x,z,angle]),record.map(({id,x,z,angle})=>[id,x,z,angle]));
  assert.ok(storeBuildSites(s,'trailStone').some(site=>site.sector===stonewatch));
  assert.ok(placementProblem({...ridgeApron,x:ridgeApron.x+.1},occupied(s),s.ownedPlots)||
    !makeNavigation(s.buildings,s.ownedPlots).clear({x:ridgeApron.x,z:ridgeApron.z}));
  const packet=publicScene(s,{people:[]},true);
  const visitor=decodeScene(packet);
  assert.ok(visitor?.state);
  assert.equal(highlandStage(visitor.state),'complete');
  assert.equal(Object.hasOwn(packet,'gold'),false);
});
