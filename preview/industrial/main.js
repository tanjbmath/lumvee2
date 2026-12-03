import './style.css';
import { createCitizens } from '../../src/settlement/citizens.js';
import { bindWorldInput } from '../../src/settlement/input.js';
import { industrialEra, medievalEra } from '../../src/settlement/building-eras.js';
import { sawReward } from '../../src/settlement/carpentry.js';
import { barrowReward } from '../../src/settlement/logistics.js';
import { newSettlement, settleLesson, stepSettlement } from '../../src/settlement/simulation.js';
import { createSettlementView } from '../../src/settlement/view.js';

const world = document.querySelector('#world');
const loading = document.querySelector('#loading');
const state = newSettlement();
const mill = {id:'building-101',kind:'joinery',sector:'industry',x:-6,z:-12,angle:0,level:2,era:medievalEra};
state.buildings.push(mill);
for (const pose of state.buildings) {
  if (['industry','residential','entertainment','education'].includes(pose.sector)) {
    pose.era = medievalEra;
    pose.level = 2;
  }
}
state.time = 20;
state.gold = 200;
state.districts.industry.resource = 70;
state.discoveries.push(sawReward,barrowReward);
const job = settleLesson(state,{id:'preview-mill',sector:'industry',activity:'arithmetic-practice'},
  {score:100,difficulty:'hard'},()=>.999);
if (job?.pose.era!==industrialEra) throw Error('Preview requires an Industrial joinery');
job.elapsed = job.duration;
stepSettlement(state,0);
const village = createCitizens(state,()=>.5);
const wren = village.people.find(person=>person.id==='wren');
for (let i=0;i<240 && wren.phase!=='millFeed';i++) {
  state.time+=.1;
  village.step(.1);
}

async function showPreview() {
  const view = await createSettlementView(world,state,village);
  const input = bindWorldInput(world,view,{
    markerLayer:document.querySelector('#world-markers'),
    dragDraft:()=>false, placeDraft:()=>{}, pan:view.pan, tap:()=>{},
  });
  const pause = document.querySelector('#pause');
  const town = document.querySelector('#town');
  const millButton = document.querySelector('#mill');
  const stage = document.querySelector('#stage');
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let previous = performance.now(), shownStage;
  function setPause() {
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed',String(paused));
  }
  function focus(close) {
    view.lookAt(close ? mill.x : 1.6, close ? mill.z+3.1 : -7.4,true);
    if (close) view.zoom(.66);
    town.setAttribute('aria-pressed',String(!close));
    millButton.setAttribute('aria-pressed',String(close));
  }
  pause.addEventListener('click',()=>{ paused=!paused; setPause(); });
  town.addEventListener('click',()=>focus(false));
  millButton.addEventListener('click',()=>focus(true));
  setPause();
  focus(matchMedia('(max-width: 740px)').matches);
  const frame = now => {
    const dt = paused || document.hidden ? 0 : Math.min(.18,Math.max(0,(now-previous)/1000));
    previous = now;
    state.time += dt;
    if (dt) village.step(dt);
    input.flush();
    view.render(dt,input.active());
    const current = village.details(wren).activity;
    if (current!==shownStage) {
      stage.textContent = current;
      shownStage = current;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());
  loading.hidden=true;
  document.querySelector('.controls').hidden=false;
}

showPreview().catch(error=>{
  console.error(error);
  loading.textContent='The preview could not load. Check that WebGL is available and reload.';
});
