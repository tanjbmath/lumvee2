import test from 'node:test';
import assert from 'node:assert/strict';
import {landPlots,sectorAt,sectors} from '../src/settlement/definitions.js';
import {createPlayerWalker} from '../src/settlement/avatar-walker.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {plotWalkStations} from '../src/settlement/plot-walk.js';
import {buyPlot,decodeSettlement,newSettlement,occupied,startPlotBuilding} from '../src/settlement/simulation.js';
import {createVisitWalk,decodeScene,publicScene} from '../src/settlement/visit-protocol.js';
import {avatarLook} from '../src/settlement/avatar-profile.js';

const purchaseOrder=['beach','bridgewood','heronWood','birchHollow','mossGrove','eastgate','fernGlade','hazelGrove','pineRidge'];
const fixture=(plots=purchaseOrder)=>{
  const state=newSettlement();state.gold=1e8;
  for(const id of plots)assert.ok(buyPlot(state,id),id);
  return state;
};
const physicallyInside=(id,{x,z})=>{
  const [a,b,c,d]=landPlots[id].bounds;
  return x>a && x<b && z>c && z<d;
};
test('custom citizen touches every owned lane and still tours ordinary districts without save writes',()=>{
  const state=fixture(), nav=makeNavigation(occupied(state),state.ownedPlots);
  const stations=new Map(state.ownedPlots.map(id=>[id,plotWalkStations(nav,id)]));
  for(const [id,station] of stations)assert.ok(station?.enter,id);
  const before=JSON.stringify(state),walker=createPlayerWalker(state),plots=new Set(),districts=new Set();
  for(let i=0;i<5000&&plots.size<state.ownedPlots.length;i++){
    walker.step(.24);
    const position=walker.person, {x,z,sector}=position;
    assert.ok(nav.clear(position),`${sector} at ${x}, ${z}`);
    const area=sectorAt(x,z);
    if(Object.hasOwn(sectors,area))districts.add(area);
    const view=stations.get(sector)?.view;
    if(view&&Math.hypot(view.x-x,view.z-z)<.03&&physicallyInside(sector,position))plots.add(sector);
  }
  assert.deepEqual([...plots].sort(),[...purchaseOrder].sort());
  assert.deepEqual([...districts].sort(),Object.keys(sectors).sort());
  assert.equal(JSON.stringify(state),before);
});
test('avatar tour learns purchases without a reload and stays out of all other locked plots',()=>{
  const state=fixture([]),walker=createPlayerWalker(state);
  for(let i=0;i<50;i++)walker.step(.24);
  assert.ok(buyPlot(state,'bridgewood'));
  let saw=false;
  for(let i=0;i<2000;i++){
    walker.step(.24);
    const position=walker.person;
    if(physicallyInside('bridgewood',position))saw=true;
    for(const id of purchaseOrder.filter(id=>id!=='bridgewood'))assert.equal(physicallyInside(id,position),false,id);
    if(saw)break;
  }
  assert.ok(saw);
});
test('a visiting Custom Citizen tours owned host plots on clear ground without changing the host save',()=>{
  const state=fixture(),before=JSON.stringify(state), nav=makeNavigation(occupied(state),state.ownedPlots,.7);
  const walk=createVisitWalk(state,{startedAt:0,seed:3,cosmetics:avatarLook(state.avatar)});
  const seen=new Set();
  for(let time=0;time<1300&&seen.size<purchaseOrder.length;time+=.12){
    const point=walk(time);
    assert.ok(nav.clear(point));
    for(const id of purchaseOrder)if(physicallyInside(id,point))seen.add(id);
  }
  assert.deepEqual([...seen].sort(),[...purchaseOrder].sort());
  assert.equal(JSON.stringify(state),before);
});
test('off-duty strolls use the real lane, survive reload and give no rewards; jobs interrupt an idle builder',()=>{
  const state=fixture(['bridgewood']);
  const village=createCitizens(state,()=>1),moss=village.people.find(p=>p.id==='moss');
  state.districts.industry.activity=70;moss.round=1;moss.elapsed=moss.duration;
  const balance=state.gold, resource=state.districts.industry.resource;
  village.step(.1);assert.equal(moss.phase,'strollStart');
  village.snapshot();
  const resumed=createCitizens(decodeSettlement(JSON.stringify(state)),()=>1);
  assert.equal(resumed.people.find(p=>p.id==='moss').phase,'strollStart');
  let visited=false,sawWalk=false;
  for(let i=0;i<250;i++){
    village.step(.15);
    if(moss.phase==='strollLane'){
      visited=true;
      if(moss.moving){assert.equal(village.visual(moss).motion,'walk');sawWalk=true;}
    }
    if(moss.phase==='strollLook')break;
  }
  assert.ok(visited&&sawWalk);assert.equal(moss.phase,'strollLook');
  assert.ok(physicallyInside('bridgewood',moss));
  const wire=publicScene(state,village,true);
  assert.equal(wire.citizens.find(p=>p.id==='moss').phase,'idle');
  assert.ok(decodeScene(wire),'public scenes use backward-compatible walk and idle phases');
  assert.equal(state.gold,balance);
  assert.equal(state.districts.industry.resource,resource);
  const ash=village.people.find(p=>p.id==='ash');
  moss.phase='idle';moss.round=2;
  ash.phase='idle';ash.round=3;ash.elapsed=100;
  village.step(.1);assert.equal(ash.phase,'strollStart');
  const job=startPlotBuilding(state,'bridgewood');assert.ok(job);
  village.step(.1);
  assert.equal(ash.phase,'prepare');assert.equal(ash.projectId,job.id);
});
