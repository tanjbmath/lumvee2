import './style.css';
import { adviceTopic, advise } from './advisor.js';
import { createCitizens } from './citizens.js';
import { buildings, clamp, sectorAt, sectors, tuning } from './definitions.js';
import { fillSymbols, symbol } from './icons.js';
import { chooseLesson, launchLesson, lessonMessage } from './lessons.js';
import { placementProblem } from './layout.js';
import { settlementStorage } from './persistence.js';
import { canUpgrade, energize, languages, occupied, settleLesson, settlementMilestone, stepSettlement, upgradeCost } from './simulation.js';
import { createSettlementView } from './view.js';

const el = id => document.getElementById(id);
const bind = (id, callback) => el(id).addEventListener('click', callback);
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const count = value => number.format(Math.floor(value));
const world = el('settlement-world');
const root = el('settlement');
const dialog = el('game-dialog');
const districtInfo = el('district-info');
const layoutPanel = el('layout-panel');
const markerLayer = el('district-labels');
let selected = null, design = false, draft = null, draftIssue = '';
let session = null, wasDesign = false, muted = true, audio, noticeTimeout, advisorPrevious, activeTopic, sawTap = false;
let pendingSave = null;

fillSymbols();
const storage = settlementStorage(message => {
  const label = el('save-label');
  label.classList.add('issue');
  label.title = message;
  label.lastElementChild.textContent = 'Temporary session';
  notice(message, 8500);
});
const { state } = storage;
const village = createCitizens(state);
let view;

const sectorButtons = Object.fromEntries(Object.entries(sectors).map(([id,spec]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'district-pin';
  button.style.setProperty('--district',spec.color);
  button.setAttribute('aria-pressed','false');
  button.innerHTML = `<span class="pin-icon">${symbol(spec.icon)}</span><span class="pin-copy">${spec.name}</span><i class="pin-state" aria-hidden="true"></i>`;
  button.addEventListener('click', () => chooseDistrict(id));
  markerLayer.append(button);
  return [id,button];
}));

const questButtons = Object.fromEntries(Object.entries(sectors).map(([id,spec]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'district-challenge';
  button.setAttribute('aria-label',`Challenge for ${spec.name}`);
  button.title = 'MiniSTEP challenge';
  button.innerHTML = symbol('spark');
  button.hidden = true;
  button.addEventListener('click',() => openLesson(id));
  markerLayer.append(button);
  return [id,button];
}));

const rests = village.people.map(() => {
  const tag = document.createElement('span');
  tag.className = 'sleep-tag';
  tag.hidden = true;
  tag.textContent = 'Zzz';
  el('activity-effects').append(tag);
  return tag;
});

function notice(message, duration = 3300) {
  el('notice-text').textContent = message;
  el('notice').hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { el('notice').hidden = true; }, duration);
}

function chime(notes) {
  if (muted || !audio || audio.state !== 'running') return;
  notes.forEach((frequency,i) => {
    const voice = audio.createOscillator(), gain = audio.createGain();
    const start = audio.currentTime + i * .076;
    voice.type = 'sine';
    voice.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(.058,start + .014);
    gain.gain.exponentialRampToValueAtTime(.0001,start + .27);
    voice.connect(gain).connect(audio.destination);
    voice.start(start);
    voice.stop(start + .28);
  });
}

function save() {
  if (pendingSave) return pendingSave;
  pendingSave = storage.transact(village.snapshot).catch(() => notice('Alderbrook could not be saved. Keep this tab open to try again.'))
    .finally(() => { pendingSave = null; });
  return pendingSave;
}

function chooseDistrict(id) {
  if (design && draft) return;
  selected = id;
  view.setSelection(selected,design);
  if (!design) {
    sawTap = true;
    if (energize(state,id)) {
      village.wakeDistrict(id);
      const pin = sectorButtons[id];
      pin.classList.remove('pin-flash');
      requestAnimationFrame(() => pin.classList.add('pin-flash'));
      chime([392,523]);
      void save();
    }
  }
  updateSelection();
}

function clearDistrict() {
  selected = null;
  view.setSelection(null,design);
  updateSelection();
}

function updateSelection() {
  for (const [id,button] of Object.entries(sectorButtons)) button.setAttribute('aria-pressed',String(id === selected));
  if (design) { drawLayout(); return; }
  districtInfo.hidden = !selected;
  if (!selected) return;
  const spec = sectors[selected];
  districtInfo.style.setProperty('--district',spec.color);
  districtInfo.innerHTML = `
    <div class="panel-top">
      <span class="pin-icon">${symbol(spec.icon)}</span><div><strong>${spec.name}</strong><span>${spec.short}</span></div>
      <button id="close-district" class="panel-dismiss" type="button" aria-label="Close district">${symbol('close')}</button>
    </div>
    <div class="district-details"><span>${spec.currency}</span><strong id="district-resource"></strong></div>
    <div id="activity-bar" class="activity-bar" role="meter" aria-label="District activity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    <p id="district-progress" class="selection-copy"></p>
    <button id="district-lesson" class="primary-btn" type="button" hidden>${symbol('spark')} Start a MiniSTEP challenge</button>`;
  bind('close-district',clearDistrict);
  bind('district-lesson',() => openLesson(selected));
  updateStats();
}

function setDesign(enabled) {
  design = enabled;
  if (!design) cancelDraft(false);
  districtInfo.hidden = true;
  layoutPanel.hidden = !design;
  root.classList.toggle('editing',design);
  el('design').setAttribute('aria-pressed',String(design));
  view.setSelection(selected,design);
  updateSelection();
  if (!design) void save();
}

function drawLayout() {
  const content = el('layout-content');
  if (draft) {
    content.innerHTML = `
      <div class="layout-adjust">
        <label>Rotate <input id="rotation" type="range" min="-180" max="180" step="1" value="${Math.round(draft.angle * 180 / Math.PI)}"></label>
        <button id="cancel-placement" class="text-btn" type="button" aria-label="Cancel move">${symbol('close')}</button>
        <button id="confirm-placement" class="primary-btn" type="button" aria-label="Confirm move">${symbol('check')}</button>
      </div>
      <p id="placement-hint" class="placement-hint"></p>`;
    el('rotation').addEventListener('input', event => adjustDraft({ angle: Number(event.target.value) * Math.PI / 180 }));
    bind('cancel-placement',() => cancelDraft());
    bind('confirm-placement',commitPlacement);
    adjustDraft();
    return;
  }
  if (!selected) {
    content.innerHTML = '<p class="placement-hint">Choose a district to move its buildings.</p>';
    return;
  }
  const changing = new Set(state.jobs.map(job => job.pose.id));
  const items = state.buildings.filter(item => item.sector === selected && !changing.has(item.id));
  content.replaceChildren();
  const list = document.createElement('div');
  list.className = 'layout-list';
  for (const item of items) {
    const button = document.createElement('button');
    button.className = 'text-btn';
    button.type = 'button';
    button.innerHTML = `<span>${buildings[item.kind].name}</span>${symbol('arrow')}`;
    button.addEventListener('click', () => startPlacement(item));
    list.append(button);
  }
  if (items.length) content.append(list);
  else content.innerHTML = '<p class="placement-hint">This district’s buildings are under construction.</p>';
}

function startPlacement(pose) {
  draft = { ...pose, angle: Math.atan2(Math.sin(pose.angle),Math.cos(pose.angle)) };
  view.lookAt(pose.x,pose.z + (matchMedia('(max-width: 740px)').matches ? 2.6 : 1.2),true);
  drawLayout();
}

function adjustDraft(changes = {}) {
  if (!draft) return;
  Object.assign(draft,changes);
  draftIssue = placementProblem(draft, occupied(state));
  const hint = el('placement-hint');
  hint.textContent = draftIssue || 'Drag the model, rotate, then tap the check mark.';
  hint.classList.toggle('invalid',Boolean(draftIssue));
  el('confirm-placement').disabled = Boolean(draftIssue);
  view.setPreview(draft,!draftIssue);
}

function cancelDraft(redraw = true) {
  draft = null;
  if (!view) return;
  view.setPreview(null);
  if (redraw) drawLayout();
}

function commitPlacement() {
  if (!draft || draftIssue) return;
  const { id, x, z, angle } = draft;
  const item = state.buildings.find(pose => pose.id === id);
  Object.assign(item,{ x, z, angle });
  village.rebuild(id);
  cancelDraft();
  void save();
  chime([440,588]);
}

function setDialog(html, embedded = false) {
  el('dialog-content').innerHTML = html;
  dialog.classList.toggle('quiz-frame',embedded);
  if (!dialog.open) {
    wasDesign = design;
    dialog.showModal();
  }
}

function openGuide() {
  state.hasSeenGuide = true;
  void save();
  setDialog(`
    <h2 id="dialog-title">Rowan’s village guide</h2>
    <div class="guide-steps">
      <div>${symbol('bolt')} <span>Tap a district when it slows down. Citizens work on their own and bring back goods.</span></div>
      <div>${symbol('spark')} <span>When a district is ready, take a MiniSTEP challenge and watch the builders reveal a surprise.</span></div>
      <div>${symbol('design')} <span>Open Design mode to pause the village and rearrange buildings.</span></div>
      <div>${symbol('compass')} <span>Drag to pan. Scroll or pinch to zoom. Shift-drag, right-drag or twist with two fingers to orbit.</span></div>
    </div>
    <div class="guide-footer"><label>Rowan’s language
      <select id="advisor-language">${Object.entries(languages).map(([id,name]) => `<option value="${id}" ${id === state.language ? 'selected' : ''}>${name}</option>`).join('')}</select>
    </label><a href="./expedition.html">Open Forest Expedition</a></div>`);
  el('advisor-language').addEventListener('change', event => {
    state.language = event.target.value;
    void save();
  });
}

function openAdvisor() {
  const topic = adviceTopic(state) ?? 'welcome';
  advisorPrevious = advise(topic,state.language,advisorPrevious);
  setDialog(`<h2 id="dialog-title">Rowan</h2><p lang="${advisorPrevious.language}">${advisorPrevious.message}</p>${topic === 'welcome'
    ? '<button id="rowan-action" class="primary-btn" type="button">Village guide</button>'
    : `<button id="rowan-action" class="primary-btn" type="button">Visit ${sectors[topic].name}</button>`}`);
  bind('rowan-action',() => {
    if (topic === 'welcome') { openGuide(); return; }
    dialog.close();
    chooseDistrict(topic);
    const [x,z] = sectors[topic].badge;
    view.lookAt(x,z + 2,true);
  });
}

function openLesson(sector) {
  if (!canUpgrade(state,sector) || design) return;
  const name = sectors[sector].name;
  setDialog(`<h2 id="dialog-title">A challenge for ${name}</h2>
    <p>Pick a subject. MiniSTEP will choose the questions. Choose your language and difficulty in the activity when offered.</p>
    <div class="lesson-options">
      <button id="words-lesson" type="button" class="primary-btn">${symbol('guide')} Word games</button>
      <button id="arithmetic-lesson" type="button" class="primary-btn">${symbol('plus')} Arithmetic</button>
    </div>`);
  bind('words-lesson',() => showLesson(sector,'words'));
  bind('arithmetic-lesson',() => showLesson(sector,'arithmetic'));
}

function showLesson(sector, category) {
  const activity = chooseLesson(category,state.lessons);
  const { title, url } = launchLesson(activity);
  const frame = document.createElement('iframe');
  frame.title = `MiniSTEP ${title}`;
  frame.allow = 'fullscreen';
  session = { id: crypto.randomUUID(), sector, activity, frame, settling: false };
  setDialog(`<h2 id="dialog-title">${title}</h2>
    <p class="quiz-status" id="quiz-status" role="status">Connecting to MiniSTEP…</p><div id="lesson-frame"></div>`,true);
  el('lesson-frame').append(frame);
  frame.src = url;
  const request = session;
  request.connection = setTimeout(() => {
    if (session === request && el('quiz-status')) el('quiz-status').textContent = 'MiniSTEP is taking longer to connect. Close this challenge to try again.';
  }, 10000);
}

async function completeLesson(event) {
  const request = session;
  if (!request || request.settling || !dialog.open) return;
  const result = lessonMessage(event,request.frame.contentWindow,request.activity);
  if (!result) return;
  if (result.type === 'ready') {
    clearTimeout(request.connection);
    el('quiz-status').textContent = 'Complete the round to start a surprise project.';
  } else if (result.type === 'close') dialog.close();
  else if (result.type === 'incomplete' || result.score < 10) {
    el('quiz-status').textContent = 'Finish the round and answer at least one question correctly to start a project.';
  } else if (result.type === 'completion') {
    request.settling = true;
    try {
      const job = await storage.transact(village.snapshot,() => session === request ? settleLesson(state,request,result) : null);
      if (session !== request) return;
      if (job) {
        village.rebuild();
        dialog.close();
        chime([392,493,659]);
        notice('A crew is on the way. Watch what takes shape!', 4800);
      } else el('quiz-status').textContent = 'The district is busy. Your resources are ready for a future challenge.';
    } catch {
      el('quiz-status').textContent = 'Alderbrook could not settle this challenge. Try again when the village is ready.';
    }
  }
}

function updateStats() {
  el('gold').textContent = count(state.gold);
  el('day').textContent = `Day ${Math.floor(state.time / tuning.dayLength) + 1}`;
  const night = state.time % tuning.dayLength > tuning.dayLength * .59;
  const dayIcon = el('day-icon'), daySymbol = night ? 'moon' : 'sun';
  if (dayIcon.dataset.symbol !== daySymbol) { dayIcon.dataset.symbol = daySymbol; dayIcon.innerHTML = symbol(daySymbol); }
  el('milestone').textContent = settlementMilestone(state);
  for (const [id,button] of Object.entries(sectorButtons)) {
    button.classList.toggle('eligible',canUpgrade(state,id));
    button.classList.toggle('working',state.jobs.some(job => job.pose.sector === id));
    button.classList.toggle('sleeping',state.districts[id].activity < 24);
  }
  if (!design || activeTopic === undefined) activeTopic = adviceTopic(state);
  el('advisor').hidden = design || !(activeTopic || state.hasSeenGuide || sawTap);
  el('starter-tip').hidden = state.hasSeenGuide || sawTap || design;
  if (design || !selected || districtInfo.hidden) return;
  const district = state.districts[selected], spec = sectors[selected];
  const cost = upgradeCost(state,selected);
  const project = state.jobs.find(job => job.pose.sector === selected);
  const eligible = canUpgrade(state,selected);
  el('district-resource').textContent = count(district.resource);
  const activity = Math.floor(district.activity);
  el('activity-bar').setAttribute('aria-valuenow',activity);
  el('activity-bar').firstElementChild.style.width = `${activity}%`;
  el('district-progress').textContent = project ? 'The crew is working on a surprise.' : eligible ? 'This district is ready to grow.'
    : `Next challenge needs ${cost.gold} Gold and ${cost.resource} ${spec.currency}.`;
  el('district-lesson').hidden = !eligible;
}

function viewLabels() {
  for (const [id,pin] of Object.entries(sectorButtons)) {
    const [x,z] = sectors[id].badge;
    const p = view.project(x,z,3.25);
    pin.hidden = !p.visible || Boolean(design && draft);
    pin.style.left = `${p.x}px`;
    pin.style.top = `${p.y}px`;
    const challenge = questButtons[id];
    challenge.hidden = pin.hidden || design || !canUpgrade(state,id);
    challenge.style.left = `${p.x + pin.offsetWidth / 2 - 3}px`;
    challenge.style.top = `${p.y - 25}px`;
  }
  village.people.forEach((person,i) => {
    const tag = rests[i];
    if (!village.visual(person).sleeping) { tag.hidden = true; return; }
    const p = view.project(person.x,person.z,1.45 + Math.sin(state.time * 1.7 + i) * .12);
    tag.hidden = !p.visible;
    tag.style.left = `${p.x}px`;
    tag.style.top = `${p.y}px`;
  });
}

function attachInput() {
  const pointers = new Map();
  let lastPair = null, moved = false, draggingBuilding = false;

  function pair() {
    if (pointers.size !== 2) return null;
    const [a,b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(b.x - a.x,b.y - a.y), angle: Math.atan2(b.y - a.y,b.x - a.x) };
  }

  world.addEventListener('contextmenu',event => event.preventDefault());
  world.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.button !== 2) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!pointers.size) {
      moved = false;
      draggingBuilding = Boolean(draft) && event.button === 0 && !event.shiftKey;
      world.setPointerCapture(event.pointerId);
    }
    pointers.set(event.pointerId,{ ...point, origin: point, rotate: event.button === 2 || event.shiftKey });
    lastPair = pair();
    if (lastPair) moved = true;
    world.setPointerCapture(event.pointerId);
  });

  world.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const x = event.clientX, y = event.clientY;
    const start = !moved && Math.hypot(x - previous.origin.x,y - previous.origin.y) > 5;
    moved ||= start;
    pointers.set(event.pointerId,{ ...previous, x, y });
    if (!moved) return;
    world.classList.add('dragging');
    const currentPair = pair();
    if (currentPair && lastPair) {
      view.pan(currentPair.x - lastPair.x,currentPair.y - lastPair.y);
      if (currentPair.distance > 5) view.zoom(lastPair.distance / currentPair.distance);
      const twist = Math.atan2(Math.sin(currentPair.angle - lastPair.angle),Math.cos(currentPair.angle - lastPair.angle));
      view.orbit(-twist * 110,0);
    } else if (previous.rotate) view.orbit(x - previous.x,y - previous.y);
    else if (draggingBuilding && draft) {
      const point = view.groundPoint(x,y);
      adjustDraft({ x: point.x, z: point.z });
    } else view.pan(x - previous.x,y - previous.y);
    lastPair = currentPair;
  });

  function release(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) {
      world.classList.remove('dragging');
      if (!moved && event.type === 'pointerup' && event.button === 0) {
        const point = view.groundPoint(event.clientX,event.clientY);
        if (design && draft) adjustDraft({ x: point.x, z: point.z });
        else {
          const district = sectorAt(point.x,point.z);
          if (district) chooseDistrict(district);
        }
      }
      draggingBuilding = false;
    } else draggingBuilding = false;
    lastPair = pair();
  }

  for (const event of ['pointerup','pointercancel','lostpointercapture']) world.addEventListener(event,release);
  world.addEventListener('wheel', event => {
    event.preventDefault();
    view.zoom(Math.exp(clamp(event.deltaY,-150,150) * .002));
  },{ passive: false });
  world.addEventListener('keydown', event => {
    const scroll = { ArrowUp: [0,24],ArrowDown: [0,-24],ArrowLeft: [24,0],ArrowRight: [-24,0] }[event.key];
    if (scroll) {
      event.preventDefault();
      if (event.shiftKey) view.orbit(...scroll);
      else view.pan(...scroll);
    }
  });
}

async function start() {
  view = await createSettlementView(world,state,village);
  view.render(0);
  viewLabels();
  updateStats();
  el('loading').hidden = true;
  attachInput();

  bind('design',() => setDesign(!design));
  bind('exit-design',() => setDesign(false));
  bind('guide',openGuide);
  bind('advisor',openAdvisor);
  bind('close-dialog',() => dialog.close());
  bind('zoom-in',() => view.zoom(.81));
  bind('zoom-out',() => view.zoom(1.24));
  bind('center-camera',() => view.resetCamera());
  bind('hide-hud',() => {
    root.classList.add('hud-hidden');
    el('show-hud').hidden = false;
    el('show-hud').focus();
  });
  bind('show-hud',() => {
    root.classList.remove('hud-hidden');
    el('show-hud').hidden = true;
    el('hide-hud').focus();
  });
  bind('sound',() => {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    muted = !muted;
    if (!muted) void audio.resume().then(() => chime([392,523]));
    el('sound').setAttribute('aria-pressed',String(!muted));
    el('sound').innerHTML = symbol(muted ? 'mute' : 'speaker');
  });
  dialog.addEventListener('close',() => {
    if (session) clearTimeout(session.connection);
    session = null;
    el('dialog-content').replaceChildren();
    dialog.classList.remove('quiz-frame');
    if (wasDesign) el('guide').focus();
  });
  window.addEventListener('message',event => { void completeLesson(event); });
  document.addEventListener('visibilitychange',() => { if (document.hidden) void save(); });
  window.addEventListener('pagehide',() => { void save(); });
  window.addEventListener('keydown',event => {
    if (dialog.open || event.key !== 'Escape') return;
    if (draft) cancelDraft();
    else if (design) setDesign(false);
    else clearDistrict();
  });

  let previous = performance.now(), latestStats = 0, lastSave = state.time;
  function frame(now) {
    const dt = Math.min(.24,Math.max(0,(now - previous) / 1000));
    previous = now;
    if (!document.hidden) {
      const moving = !design && !dialog.open;
      if (moving) {
        village.step(dt);
        const completed = stepSettlement(state,dt);
        if (completed.length) {
          village.rebuild();
          for (const job of completed) view.reveal(job.pose);
          notice(completed.length > 1 ? 'The crews have finished their projects!' : `${buildings[completed[0].pose.kind].name} is ready!`,4800);
          chime([440,554,659,880]);
          void save();
        }
        if (state.time - lastSave >= 5) {
          lastSave = state.time;
          void save();
        }
      }
      view.render(moving ? dt : 0);
      viewLabels();
      if (now - latestStats > 200) {
        latestStats = now;
        updateStats();
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start().catch(error => {
  console.error(error);
  el('loading-text').textContent = 'Alderbrook could not load. Check that WebGL is available and reload to try again.';
  el('load-fallback').hidden = false;
});
