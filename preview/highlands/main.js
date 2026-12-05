import {mountainFixture} from './fixture.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {summits} from '../../src/settlement/highlands.js';
const p=new URLSearchParams(location.search),stage=p.get('stage')??'wild',freeze=p.has('capture');
const copy={
 estuary:['Alderbrook’s river mouth','The channel widens into the coast, with planted banks and a small passing flock.'],
 wild:['Three summits for sale','Slate Peak, Stonewatch Ridge and Pine Crown, with forested ridges behind them.'],
 station:['Medieval · Stonewatch District','The hilltop sorting yard helps supply Timberworks below.'],
 grading:['Modern · Summit terracing','Workers cut back the rocky crown. The sorting yard keeps its place.'],
 complete:['Modern · Stonewatch Highland','A level terrace holds the new Materials Lab and room for more buildings.'],
};
if(freeze)document.body.classList.add('capture');
document.querySelector('h1').textContent=copy[stage][0];
document.querySelector('header p').textContent=copy[stage][1];
const state=mountainFixture(stage),village=createCitizens(state,()=>.39);
const view=await createSettlementView(document.getElementById('world'),state,village);
if(stage==='wild'){view.lookAt(-1,-44,75);view.orbit(Number(p.get('yaw')??19),-59);view.setSelection('stonewatchRidge',false);}
else if(stage==='estuary'){view.lookAt(-23,46,25);view.orbit(-11,42);}
else{view.lookAt(-13.5,-38.15,21.5);view.orbit(Number(p.get('yaw')??-27),19);}
view.invalidate();view.render(.14);
await new Promise(r=>setTimeout(r,1300));
for(let i=0;i<5;i++){view.invalidate();view.render(.10);await new Promise(r=>setTimeout(r,80));}
if(stage==='wild')for(const [id,text] of [['slatePeak','Slate Peak'],['stonewatchRidge','Stonewatch Ridge'],['pineCrown','Pine Crown']]){
 const {x,z}=summits[id], where=view.project(x,z,1.8), tag=document.createElement('span');
 tag.className='label';tag.textContent=text;tag.style.left=where.x+'px';tag.style.top=where.y+'px';document.body.append(tag);
}
window.highlandPreview={stage,lit:state.time,buildings:state.buildings.length};
if(!freeze){
 let last=performance.now();
 requestAnimationFrame(function frame(t){
  const dt=Math.min(.065,(t-last)/1000);last=t;
  // Record the motion at a representative moment; fast-forwarding the chapter
  // takes place only in the fixture, not in the real game.
  if(stage==='grading'&&state.time<52)state.time+=dt;
  view.render(dt);requestAnimationFrame(frame);
 });
}
