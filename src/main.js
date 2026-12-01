import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './theme.css';
import { scenery } from './forest/scenery.js';
import { decodeProgress, freshProgress } from './forest/progression.js';
import { Expedition } from './game/play.js';
import { element, initInterface, tell } from './view/interface.js';
import { createWorld } from './view/world.js';

const saveKey = 'lumvee-epochs:local-expedition';
const keys = new Set();
const controlCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

async function start() {
  let previous;
  let saveIssue;
  let progress;
  try {
    previous = localStorage.getItem(saveKey);
    progress = decodeProgress(previous);
  } catch {
    progress = freshProgress();
    saveIssue = 'Your saved expedition could not be opened. This session can be played without overwriting it.';
  }
  function flagSaveIssue(message) {
    if (saveIssue) return;
    saveIssue = message;
    setTimeout(() => tell('Trail save', saveIssue), 400);
  }
  const storageUnavailable = () => flagSaveIssue('Browser storage is unavailable. This session can be played with temporary progress.');
  const objects = scenery();
  const game = new Expedition(progress, objects.filter(item => item.radius), {
    tell,
    save(next) {
      if (saveIssue) return;
      const encoded = JSON.stringify(next);
      function write() {
        if (saveIssue) return;
        try {
          if (localStorage.getItem(saveKey) !== previous) {
            flagSaveIssue('This expedition was changed in another tab. Reload to continue from the saved progress.');
            return;
          }
          localStorage.setItem(saveKey, encoded);
          previous = encoded;
        } catch { storageUnavailable(); }
      }
      if (navigator.locks) void navigator.locks.request(saveKey, write).catch(storageUnavailable);
      else write();
    },
  });
  const world = await createWorld(element('world'), game, objects);
  const ui = initInterface(game);
  const stick = bindInput(game, ui);
  let previousFrame = performance.now();
  let lastDraw = previousFrame;

  function frame(now) {
    const dt = Math.min(0.135, Math.max(0, (now - previousFrame) / 1000));
    previousFrame = now;
    const active = !ui.panel.open && !document.hidden;
    if (active) {
      const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stick.x;
      const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + stick.z;
      const length = Math.max(1, Math.hypot(x, z));
      const vector = { x: x / length, z: z / length };
      const updates = Math.ceil(dt / 0.028);
      for (let i = 0; i < updates; i++) game.update(dt / updates, vector);
    }
    if (active || (!document.hidden && now - lastDraw > 200)) {
      world.render(active ? dt : 0);
      ui.update(active ? dt : 0.06, world);
      lastDraw = now;
    }
    requestAnimationFrame(frame);
  }
  world.render(0);
  ui.update(0.06, world);
  element('loading').hidden = true;
  if (!game.progress.classId) ui.chooseClass();
  if (saveIssue) tell('Trail save', saveIssue);
  requestAnimationFrame(frame);
}

function bindInput(game, ui) {
  const joystick = element('joystick');
  const knob = joystick.querySelector('i');
  const vector = { x: 0, z: 0 };
  let pointer;
  function release(event) {
    if (event && event.pointerId !== pointer) return;
    if (pointer !== undefined && joystick.hasPointerCapture(pointer)) joystick.releasePointerCapture(pointer);
    pointer = undefined;
    vector.x = vector.z = 0;
    knob.style.transform = '';
  }
  function steer(event) {
    if (event.pointerId !== pointer) return;
    const rect = joystick.getBoundingClientRect();
    const x = event.clientX - rect.x - rect.width / 2;
    const z = event.clientY - rect.y - rect.height / 2;
    const radius = rect.width * 0.31;
    const length = Math.max(radius, Math.hypot(x, z));
    vector.x = x / length;
    vector.z = z / length;
    knob.style.transform = `translate(${vector.x * radius}px, ${vector.z * radius}px)`;
  }
  joystick.addEventListener('pointerdown', event => {
    if (pointer !== undefined || ui.panel.open || event.button !== 0) return;
    pointer = event.pointerId;
    joystick.setPointerCapture(pointer);
    steer(event);
  });
  joystick.addEventListener('pointermove', steer);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(event, release);
  const clear = () => { keys.clear(); release(); };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  ui.panel.addEventListener('close', clear);

  window.addEventListener('keydown', event => {
    if (ui.panel.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Space' && event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')) return;
    if (controlCodes.has(event.code)) {
      event.preventDefault();
      keys.add(event.code);
      return;
    }
    if (!['KeyE', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyI'].includes(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'KeyE') ui.interact();
    if (event.code === 'Space') game.attack();
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') game.dodge();
    if (event.code === 'KeyI') { clear(); ui.openBag(); }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  return vector;
}

start().catch(error => {
  console.error(error);
  element('loading-message').textContent = 'The trail could not load. Check that WebGL is available, then reload to try again.';
});
