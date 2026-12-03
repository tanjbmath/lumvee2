import './style.css';
import { createCitizens } from '../../src/settlement/citizens.js';
import { bindWorldInput } from '../../src/settlement/input.js';
import { newSettlement } from '../../src/settlement/simulation.js';
import { createSettlementView } from '../../src/settlement/view.js';
import { millStage, millStages, prepareTimberworks } from './mill.js';

const world = document.querySelector('#world');
const loading = document.querySelector('#loading');
const state = newSettlement();
const workshop = state.buildings.find(pose=>pose.id==='shop');
for (const pose of state.buildings) {
  if (['residential','entertainment','education'].includes(pose.sector)) {
    pose.era = 'medieval';
    pose.level = 2;
  }
}
state.time = 20;
const village = createCitizens(state,()=>.5);

async function showPreview() {
  const view = await createSettlementView(world,state,village,prepareTimberworks);
  const input = bindWorldInput(world,view,{
    markerLayer:document.querySelector('#world-markers'),
    dragDraft:()=>false, placeDraft:()=>{}, pan:view.pan, tap:()=>{},
  });
  const pause = document.querySelector('#pause');
  const town = document.querySelector('#town');
  const mill = document.querySelector('#mill');
  const stage = document.querySelector('#stage');
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let previous = performance.now(), shownStage;
  function setPause() {
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed',String(paused));
  }
  function focus(close) {
    view.lookAt(close ? workshop.x : -1.6, close ? workshop.z+2.9 : -4.7,true);
    if (close) view.zoom(.66);
    town.setAttribute('aria-pressed',String(!close));
    mill.setAttribute('aria-pressed',String(close));
  }
  pause.addEventListener('click',()=>{ paused=!paused; setPause(); });
  town.addEventListener('click',()=>focus(false));
  mill.addEventListener('click',()=>focus(true));
  setPause();
  focus(matchMedia('(max-width: 740px)').matches);
  const frame = now => {
    const dt = paused || document.hidden ? 0 : Math.min(.18,Math.max(0,(now-previous)/1000));
    previous = now;
    state.time += dt;
    if (dt) village.step(dt);
    input.flush();
    view.render(dt,input.active());
    const current = millStage(state.time);
    if (current!==shownStage) {
      stage.textContent = millStages[current];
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
