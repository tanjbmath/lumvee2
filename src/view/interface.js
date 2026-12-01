import { caches, districts, distance, resourceNodes, resourceTypes, sites } from '../forest/map.js';
import { canCraft, chipGoal, collectedChips, inventory, journal, supplies } from '../forest/progression.js';
import { harvestDuration } from '../game/play.js';
import { classes, freshGuildKnowledge, guildCost } from '../game/classes.js';
import { guildActivities, quizUrl, readMiniStepMessage } from '../game/ministep.js';
import { buildings, territorySite, normalizePose, buildingLimit } from '../game/territory.js';
import { drawTrailMap } from './terrain.js';

const paths = {
  leaf: '<path d="M20 4c-8-.8-14 2.3-14 9 0 3.5 2.7 5 5 5 6.1 0 8.8-6 9-14Z"/><path d="M4 21 15 10"/>',
  book: '<path d="M5 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2Zm-.7 12h14.5M8 8h6m-6 4h4"/>',
  flag: '<path d="M5 21V4m0 1c5-5 8 4 14 0v10c-6 4-9-5-14 0"/>',
  heart: '<path d="M20.3 5.8a4.6 4.6 0 0 0-6.5 0L12 7.6l-1.8-1.8a4.6 4.6 0 0 0-6.5 6.5l8.3 8.3 8.3-8.3a4.6 4.6 0 0 0 0-6.5Z" fill="currentColor" stroke="none"/>',
  bag: '<path d="M8 9V7a4 4 0 0 1 8 0v2M5.5 9h13l1.1 9.5a1.7 1.7 0 0 1-1.7 1.9H6.1a1.7 1.7 0 0 1-1.7-1.9L5.5 9Z"/><path d="M8.5 13.5h7V17h-7z"/>',
  wind: '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 12h16a2 2 0 1 1-2 2m-14 2h8a2 2 0 1 1-2 2"/>',
  sword: '<path d="M6 17 3 20m2-6 5 5m-3-3L18 5l3-1-1 4L9 19"/>',
  hand: '<path d="M8 13V6.7a1.5 1.5 0 0 1 3 0V12m0-2a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v3c0 3.5-2.5 6-6 6h-1.5a5 5 0 0 1-4-2L4.8 14.5a1.5 1.5 0 0 1 2.3-1.8L9.5 15"/>',
  hammer: '<path d="m13 10-8 9-2-2 8-9m1-3 2-2 6 5-3 4-2-1 1-2-4-4Z"/>',
  flame: '<path d="M12 3c1 5 5 5 5 9 1.1-.5 1.8-1.5 2-2.5 2.4 5.3-1.2 11.5-7 11.5-5.4 0-8.5-4.7-6.7-9.5.6 1.1 1.4 1.6 2.5 1.9 0-4.1 2.5-4.5 4.2-10.4Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  shield: '<path d="M12 3 5 6v5c0 5 3.5 8.2 7 10 3.5-1.8 7-5 7-10V6l-7-3Z"/><path d="M12 7v9"/>',
  spark: '<path d="M12 3v7m0 4v7M3 12h7m4 0h7M6 6l2 2m8 8 2 2m0-12-2 2m-8 8-2 2"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export const element = id => document.getElementById(id);

export function initInterface(game, world) {
  document.querySelectorAll('[data-icon]').forEach(item => { item.innerHTML = icon(item.dataset.icon); });
  const steps = element('steps');
  for (const _ of journal) steps.append(document.createElement('i'));
  const questTitle = element('quest-title');
  const questDetail = element('quest-detail');
  const requirements = element('requirements');
  const minimap = element('minimap');
  const objectiveKey = element('objective-key');
  const interact = element('interact');
  const combatHint = element('combat-hint');
  const region = element('region');
  const health = element('health');
  const panel = element('panel');
  const panelBody = element('panel-body');
  const panelClose = panel.querySelector('.close');
  let practice = null;
  const classIcons = { scout: 'wind', guardian: 'shield', mage: 'spark' };
  const markers = element('markers');
  const markerInfo = [
    ...Object.values(sites).filter(site => site !== sites.warden && site !== sites.standingStone).map(site => ({ site, name: site.name, icon: site.icon })),
    { site: territorySite, name: territorySite.name, icon: 'hammer' },
    ...resourceNodes.map(site => ({ site, name: resourceTypes[site.kind].name, icon: 'hammer' })),
    ...caches.map(site => ({ site, name: 'Trail cache', icon: 'bag' })),
    ...game.enemies.map(site => ({ site, name: site.stats.name, enemy: true })),
  ];
  function addMarker(item) {
    item.el = document.createElement('div');
    item.el.className = 'marker';
    item.el.hidden = true;
    if (item.enemy) item.el.dataset.enemy = '';
    item.el.innerHTML = `${item.icon ? icon(item.icon) : ''}<span>${item.name}</span>${item.enemy ? '<i></i>' : ''}`;
    markers.append(item.el);
    return item;
  }
  for (const item of markerInfo) addMarker(item);
  let buildingMarkers = [];
  let lastBuildingSites;
  function syncBuildingMarkers() {
    if (lastBuildingSites === game.buildingSites) return;
    lastBuildingSites = game.buildingSites;
    for (const item of buildingMarkers) item.el.remove();
    buildingMarkers = game.buildingSites.map(site => addMarker({ site, name: site.name, icon: site.icon, building: true }));
  }

  element('attack').addEventListener('click', () => game.attack());
  element('dodge').addEventListener('click', () => game.dodge());
  interact.addEventListener('click', useInteraction);
  element('guide').addEventListener('click', openGuide);
  element('bag').addEventListener('click', openBag);

  function useInteraction() {
    const result = game.interact();
    if (result === 'guild') openGuild();
    if (result === 'territory') openTerritory();
    if (result === 'workshop') openWorkshop();
  }

  function setPanel(content, { wide = false, required = false } = {}) {
    panel.classList.toggle('quiz-panel', wide);
    panelClose.hidden = required;
    panelBody.innerHTML = content;
    if (!panel.open) panel.showModal();
  }

  function clearPractice() {
    if (practice) clearTimeout(practice.timeout);
    practice = null;
  }
  panel.addEventListener('close', clearPractice);
  panel.addEventListener('cancel', event => { if (!game.progress.classId) event.preventDefault(); });

  function classChoices(except) {
    return `<div class="class-choices">${Object.entries(classes).filter(([id]) => id !== except).map(([id, item]) =>
      `<button type="button" class="class-option" data-class="${id}"><span class="class-symbol ${id}">${icon(classIcons[id])}</span>
        <span><strong>${item.name}</strong><small>${item.role}</small><span>${item.detail}</span></span></button>`).join('')}</div>`;
  }

  function chooseClass() {
    setPanel(`<h2 id="panel-title">Choose your class</h2><p>Pick your first class for free. You can train for a different one at Embercamp Guild.</p>${classChoices()}`, { required: true });
    for (const button of panelBody.querySelectorAll('[data-class]')) {
      button.addEventListener('click', () => {
        if (game.chooseStartingClass(button.dataset.class)) panel.close();
      });
    }
  }

  function openGuild() {
    clearPractice();
    const request = game.progress.classChange;
    const gold = inventory(game.progress).gold;
    const freshKP = freshGuildKnowledge(request);
    const title = `<h2 id="panel-title">Embercamp Guild</h2><p>Current class <strong>${game.classStats.name}</strong></p>`;
    if (!request) {
      setPanel(`${title}<p>A class change costs <strong>${guildCost.gold} gold</strong> and <strong>${guildCost.knowledge} fresh Knowledge Points</strong>. Choose a class to open a request and start earning its points.</p>${classChoices(game.classId)}`);
      for (const button of panelBody.querySelectorAll('[data-class]')) {
        button.addEventListener('click', () => { if (game.requestClassChange(button.dataset.class)) openGuild(); });
      }
      return;
    }
    const canChange = gold >= guildCost.gold && freshKP >= guildCost.knowledge;
    const activities = Object.entries(guildActivities).map(([id, item]) => `<button type="button" data-activity="${id}">${item.name}</button>`).join('');
    setPanel(`${title}<h3>Training for ${classes[request.target].name}</h3>
      <dl class="bag-list"><dt>Gold</dt><dd>${gold} / ${guildCost.gold}</dd><dt>Fresh Knowledge Points</dt><dd>${freshKP} / ${guildCost.knowledge}</dd></dl>
      ${freshKP < guildCost.knowledge ? `<p>Complete a MiniSTEP round to earn fresh points for this request. Each activity, difficulty and language can count once.</p><div class="practice-options">${activities}</div>` : ''}
      ${gold < guildCost.gold ? `<p>Hunt in Mossward or open trail caches to earn more gold.</p>` : ''}
      <div class="guild-actions"><button class="salve" id="confirm-class-change" type="button"${canChange ? '' : ' disabled'}>Change class</button>
      <button class="cancel-request" id="cancel-class-change" type="button">Cancel request</button></div>`);
    for (const button of panelBody.querySelectorAll('[data-activity]')) button.addEventListener('click', () => openPractice(button.dataset.activity));
    panelBody.querySelector('#confirm-class-change').addEventListener('click', () => { if (game.confirmClassChange()) openGuild(); });
    panelBody.querySelector('#cancel-class-change').addEventListener('click', () => {
      if (freshKP > 0 && !window.confirm('Cancel this request and discard its fresh Knowledge Points?')) return;
      if (game.cancelClassChange()) openGuild();
    });
  }

  function openPractice(activity) {
    clearPractice();
    const request = game.progress.classChange;
    if (!request || !Object.hasOwn(guildActivities, activity)) return;
    setPanel(`<h2 id="panel-title">${guildActivities[activity].name}</h2>
      <div class="practice-header"><p id="practice-status" role="status">Connecting to MiniSTEP…</p><button class="salve" type="button">Back to guild</button></div>`, { wide: true });
    panelBody.querySelector('button').addEventListener('click', openGuild);
    const frame = document.createElement('iframe');
    frame.title = `MiniSTEP ${guildActivities[activity].name}`;
    frame.className = 'practice-frame';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.referrerPolicy = 'no-referrer';
    frame.src = quizUrl(activity);
    const status = panelBody.querySelector('#practice-status');
    practice = { frame, status, activity, requestId: request.id, ready: false, credited: false,
      timeout: setTimeout(() => { status.textContent = 'MiniSTEP did not load. Return to the guild to try again.'; }, 16000) };
    panelBody.append(frame);
  }

  window.addEventListener('message', event => {
    if (!practice || !panel.open || practice.requestId !== game.progress.classChange?.id) return;
    const result = readMiniStepMessage(event, practice.frame.contentWindow, practice.activity);
    if (!result) return;
    if (result.type === 'close') { openGuild(); return; }
    if (result.type === 'ready') {
      practice.ready = true;
      clearTimeout(practice.timeout);
      practice.status.textContent = 'Finish the round to earn fresh Knowledge Points for your guild request.';
      return;
    }
    if (!practice.ready || practice.credited) return;
    if (result.type === 'incomplete' || result.points === 0) {
      practice.status.textContent = 'Complete the whole round with a positive score to earn points.';
      return;
    }
    const before = freshGuildKnowledge(game.progress.classChange);
    if (game.acceptGuildPractice({ ...result, requestId: practice.requestId, completedAt: Date.now() })) {
      const current = freshGuildKnowledge(game.progress.classChange);
      practice.credited = true;
      practice.status.textContent = `Earned ${current - before} fresh KP. Guild progress ${current} / ${guildCost.knowledge}.`;
    } else {
      practice.status.textContent = 'This activity, difficulty and language has already counted. Choose another to keep earning points.';
    }
  });

  let placement = null;
  let dragPointer = null;
  let dragOffset = null;
  const surface = element('world');
  const root = element('game');
  const toolbar = document.createElement('section');
  toolbar.id = 'placement-toolbar';
  toolbar.hidden = true;
  toolbar.setAttribute('aria-label', 'Building placement');
  toolbar.innerHTML = '<div class="placement-copy"><strong id="placement-name"></strong><span id="placement-message" role="status"></span></div>' +
    '<label class="placement-rotation">Rotate <output id="placement-angle">0°</output><input id="placement-rotate" type="range" min="0" max="359" step="1" value="0" aria-label="Building rotation in degrees"></label>' +
    '<div class="placement-actions"><button type="button" id="placement-cancel" aria-label="Cancel placement">' + icon('close') + '</button>' +
    '<button type="button" id="placement-confirm" aria-label="Confirm placement"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button></div>';
  root.append(toolbar);
  const rotate = toolbar.querySelector('#placement-rotate');
  const confirm = toolbar.querySelector('#placement-confirm');
  const message = toolbar.querySelector('#placement-message');

  function refreshPlacement() {
    if (!placement) return;
    const issue = game.placementIssue(placement.kind, placement.pose, placement.moving);
    const valid = !issue;
    message.textContent = issue || 'Ready · drag to move';
    toolbar.dataset.valid = String(valid);
    confirm.disabled = !valid;
    rotate.value = placement.pose.angle;
    toolbar.querySelector('#placement-angle').textContent = placement.pose.angle + '°';
    world.setPlacement({ ...placement, valid });
  }

  function startPlacement(kind, moving = null) {
    const existing = game.progress.territory.placed.find(item => item.slot === moving);
    if (moving === null ? !game.canPurchase(kind) : !game.atHomestead || existing?.kind !== kind) return;
    const source = moving === null && buildings[kind].requires ? 'workshop' : 'territory';
    placement = { kind, moving, source, pose: existing ? normalizePose(existing) : game.suggestPlacement(kind) };
    root.dataset.placing = 'true';
    toolbar.hidden = false;
    toolbar.querySelector('#placement-name').textContent = (existing ? 'Move ' : 'Place ') + buildings[kind].name;
    panel.close();
    refreshPlacement();
    rotate.focus({ preventScroll: true });
  }

  function releaseDrag(event) {
    if (event && event.pointerId !== dragPointer) return;
    const id = dragPointer;
    dragPointer = null; dragOffset = null;
    if (id !== null && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }
  function endPlacement() {
    releaseDrag();
    const source = placement?.source;
    placement = null;
    toolbar.hidden = true;
    delete root.dataset.placing;
    world.setPlacement(null);
    if (source === 'workshop') openWorkshop();
    else openTerritory();
  }
  rotate.addEventListener('input', () => {
    if (!placement) return;
    placement.pose.angle = Number(rotate.value);
    refreshPlacement();
  });
  toolbar.querySelector('#placement-cancel').addEventListener('click', endPlacement);
  confirm.addEventListener('click', () => {
    if (!placement) return;
    if (game.confirmPlacement(placement.kind, placement.pose, placement.moving)) endPlacement();
    else refreshPlacement();
  });
  function movePreview(event) {
    const point = world.groundPoint(event.clientX, event.clientY);
    if (!point || !placement) return;
    placement.pose = normalizePose({ x: point.x + dragOffset.x, z: point.z + dragOffset.z, angle: placement.pose.angle });
    refreshPlacement();
  }
  surface.addEventListener('pointerdown', event => {
    if (!placement || dragPointer !== null || event.button !== 0) return;
    const point = world.groundPoint(event.clientX,event.clientY);
    if (!point) return;
    event.preventDefault();
    dragPointer = event.pointerId;
    // Preserve the grab offset near the preview; tapping elsewhere jumps to that location.
    const dx = placement.pose.x - point.x, dz = placement.pose.z - point.z;
    dragOffset = Math.hypot(dx,dz) < buildings[placement.kind].size ? { x: dx, z: dz } : { x: 0, z: 0 };
    surface.setPointerCapture(dragPointer);
    movePreview(event);
  });
  surface.addEventListener('pointermove', event => {
    if (placement && event.pointerId === dragPointer) { event.preventDefault(); movePreview(event); }
  });
  surface.addEventListener('pointerup', event => { if (event.pointerId === dragPointer) { movePreview(event); releaseDrag(event); } });
  for (const type of ['pointercancel','lostpointercapture']) surface.addEventListener(type, releaseDrag);
  window.addEventListener('blur', () => releaseDrag());
  window.addEventListener('keydown', event => {
    if (!placement) return;
    if (event.code === 'Escape') { event.preventDefault(); endPlacement(); return; }
    if (event.target instanceof HTMLInputElement) return;
    const steps = { ArrowUp: [0,-0.5], ArrowDown: [0,0.5], ArrowLeft: [-0.5,0], ArrowRight: [0.5,0] };
    if (!Object.hasOwn(steps,event.code)) return;
    event.preventDefault();
    const [dx,dz] = steps[event.code];
    placement.pose = normalizePose({ ...placement.pose, x: placement.pose.x+dx, z: placement.pose.z+dz });
    refreshPlacement();
  });

  function buildOptions(predicate) {
    return Object.entries(buildings).filter(([, spec]) => predicate(spec)).map(([kind,spec]) =>
      '<button type="button" data-build="' + kind + '"' + (game.canPurchase(kind) ? '' : ' disabled') +
      '><strong>' + spec.name + '</strong><small>' + spec.wood + ' wood · ' + spec.stone + ' flint</small><span>' +
      spec.detail + '</span></button>').join('');
  }
  function materialSummary() {
    const bag = inventory(game.progress);
    return '<p><strong>' + bag.wood + ' wood · ' + bag.stone + ' flint · ' +
      game.progress.territory.placed.length + '/' + buildingLimit + ' buildings</strong></p>';
  }
  function bindBuildOptions() {
    for (const button of panelBody.querySelectorAll('[data-build]')) button.addEventListener('click', () => startPlacement(button.dataset.build));
  }
  function openTerritory() {
    if (!game.atHomestead) return;
    const existing = game.progress.territory.placed.map(item => '<button type="button" data-move="' + item.slot + '"><strong>' +
      buildings[item.kind].name + '</strong><small>Move / rotate</small></button>').join('');
    setPanel('<h2 id="panel-title">Construction signpost</h2><p>Build a cottage or workshop, or rearrange your homestead. Walk up to a building to use it.</p>' +
      materialSummary() + '<div class="build-options">' + buildOptions(spec => !spec.requires) + '</div>' +
      (existing ? '<h3>Move or rotate buildings</h3><div class="build-options">' + existing + '</div>' : '') +
      '<p>Visit your workshop to craft decorations.</p>');
    bindBuildOptions();
    for (const button of panelBody.querySelectorAll('[data-move]')) button.addEventListener('click', () => {
      const item = game.progress.territory.placed.find(item => item.slot === Number(button.dataset.move));
      if (item) startPlacement(item.kind,item.slot);
    });
  }
  function openWorkshop() {
    if (!game.atBuilding('workshop')) return;
    setPanel('<h2 id="panel-title">Workshop</h2><p>Craft decorations for your homestead. Drag and rotate the item, then confirm its placement.</p>' +
      materialSummary() + '<div class="build-options">' + buildOptions(spec => spec.requires === 'workshop') + '</div>');
    bindBuildOptions();
  }

  function openGuide() {
    setPanel(`<h2 id="panel-title">Field Guide</h2>
      <p>Follow gold markers on the trail map. The white arrow shows your position and facing.</p>
      <h3>Explore the forest</h3><p>Move with <b>WASD</b>, arrow keys or the touch joystick. Interact with <b>E</b> or the hand button.</p>
      <h3>Gather materials</h3><p>Approach a lumber tree or flint-bearing rock, then interact once to chop or mine. Moving cancels the action. After the gear quest, harvested sites regenerate.</p>
      <h3>Read the fight</h3><p>Face an enemy and strike with <b>Space</b> or the sword button. Move away or dodge with <b>Shift</b> when an orange warning ring appears.</p>
      <h3>Rest and resupply</h3><p>Recover at Rowan’s campfire or the far-bank waystone. Trail caches hold healing salves.</p>
      <h3>Train at the guild</h3><p>Explore and earn gold. Start a guild request to earn fresh Knowledge Points for a class change through MiniSTEP.</p>
      <h3>Build a homestead</h3><p>After crafting your first gear, visit the banner southeast of camp. Choose a building, drag and rotate it, then confirm on a green footprint. Gathered resources return after 30 seconds. Walk up to your cottage and interact to rest; use your workshop to craft decorations. The signpost is for construction and rearranging buildings.</p>
      <p>Trail and homestead progress save to this browser.</p>`);
  }

  function openBag() {
    const bag = inventory(game.progress);
    const entries = [['Class', game.classStats.name], ['Gold', bag.gold], ['Lumber', bag.wood], ['Flint', bag.stone], ['Rune chips', bag.chips], ['Healing salves', bag.salve]];
    if (bag.kit) entries.push([game.classStats.kit, 'Equipped']);
    if (bag.brace) entries.push(['Bridge brace', 'Ready']);
    if (bag.seal) entries.push(['Heartwood Seal', 'Ready']);
    setPanel(`<h2 id="panel-title">Trail Satchel</h2><dl class="bag-list">${entries.map(([name, amount]) => `<dt>${name}</dt><dd>${amount}</dd>`).join('')}</dl>
      <button class="salve" type="button" ${bag.salve < 1 || game.player.health >= game.maxHealth ? 'disabled' : ''}>Use healing salve</button>
      <h3>Exploration</h3><p>${game.progress.explored.length} of ${districts.length} landmarks visited · ${game.progress.found.length} of ${caches.length} trail caches found</p>`);
    panelBody.querySelector('button').addEventListener('click', () => { game.useSalve(); openBag(); });
  }

  let lastTrail = '';
  let lastNearby;
  let lastHealth;
  let lastMax;
  let lastRegion;
  let lastHint;
  let sincePaint = 0;
  function update(dt, world) {
    sincePaint += dt;
    const status = `${game.stage}:${game.progress.gathered.length}:${game.progress.defeated.length}`;
    if (status !== lastTrail) {
      lastTrail = status;
      objectiveKey.hidden = game.stage === 6;
      const entry = journal[game.stage];
      questTitle.textContent = entry.title;
      questDetail.textContent = game.stage === 6 ? entry.detail + ' Build your homestead near Embercamp.' : entry.detail;
      if (canCraft(game.progress)) questDetail.textContent = 'Supplies collected. Return to the Embercamp workbench.';
      [...steps.children].forEach((dot, index) => { dot.className = index < game.stage || game.stage === 6 ? 'done' : index === game.stage ? 'active' : ''; });
      const bag = inventory(game.progress);
      const checklist = game.stage === 1 ? [[bag.wood, supplies.wood, 'lumber'], [bag.stone, supplies.stone, 'flint']]
        : game.stage === 3 ? [[collectedChips(game.progress), chipGoal, 'rune chips']] : [];
      requirements.innerHTML = checklist.map(([count, goal, name]) => `<span class="requirement${count >= goal ? ' met' : ''}">${Math.min(count, goal)}/${goal} ${name}</span>`).join('');
    }
    const site = game.nearby();
    const nearby = site?.action ?? '';
    if (nearby !== lastNearby) {
      lastNearby = nearby;
      interact.disabled = !site;
      interact.setAttribute('aria-label', nearby || 'Interact');
      interact.title = nearby;
    }
    if (game.player.health !== lastHealth || lastMax !== game.maxHealth) {
      lastHealth = game.player.health;
      lastMax = game.maxHealth;
      health.setAttribute('aria-valuenow', lastHealth);
      health.setAttribute('aria-valuemax', lastMax);
      health.querySelector('b').textContent = lastHealth;
      health.querySelector('i').style.width = `${lastHealth / lastMax * 100}%`;
    }
    if (game.region !== lastRegion) {
      lastRegion = game.region;
      region.textContent = lastRegion;
    }
    const warning = game.enemies.some(enemy => enemy.health > 0 && enemy.phase === 'windup' && distance(game.player, enemy) <= enemy.stats.reach + 0.7);
    const hint = warning ? 'Incoming strike · Dodge!' : game.harvest
      ? (game.harvest.node.kind === 'wood' ? 'Chopping' : 'Mining') + ' · ' + Math.min(100, Math.floor((1 - game.harvest.remaining / harvestDuration) * 100)) + '%'
      : '';
    if (hint !== lastHint) {
      lastHint = hint;
      combatHint.textContent = hint;
    }
    if (sincePaint > 0.055) {
      drawTrailMap(minimap, game);
      sincePaint = 0;
    }
    const objectives = game.objective();
    syncBuildingMarkers();
    for (const { site: marker, el, enemy, name, building } of [...markerInfo, ...buildingMarkers]) {
      const current = objectives.includes(marker);
      const near = building ? site?.type === 'building' && site.slot === marker.slot : site && site.x === marker.x && (site.z === marker.z || marker === sites.bridge);
      const gone = building || marker === territorySite ? game.stage < 2 : marker.kind ? !game.isResourceAvailable(marker) : marker.id && game.progress.found.includes(marker.id);
      const range = distance(game.player, marker);
      const lift = marker.labelHeight ?? resourceTypes[marker.kind]?.labelHeight ?? (enemy ? marker.type === 'warden' ? 3.27 : 2.26 : marker === sites.bench ? 1.65 : 1.5);
      const point = world.project(marker === sites.bridge ? { ...marker, z: -4.5 } : marker, lift);
      const canShow = point.visible && !gone && (enemy ? marker.health > 0 && range < 9 : (near || (current && range < 19) || ((marker === sites.guild || marker === territorySite || building) && range < 19 && game.stage >= 2)));
      el.hidden = !canShow;
      if (!canShow) continue;
      el.classList.toggle('active', !enemy && (current || !!near));
      el.querySelector('span').textContent = near && !enemy ? nearby : name;
      if (enemy) el.style.setProperty('--hp', `${marker.health / marker.stats.health * 100}%`);
      el.style.transform = `translate(${Math.round(point.left)}px,${Math.round(point.top)}px) translate(-50%,-100%)`;
    }
  }
  return { update, panel, openBag, chooseClass, interact: useInteraction, get placing() { return !!placement; } };
}

let toastTimer;
export function tell(title, message) {
  const toast = element('toast');
  const heading = document.createElement('strong');
  heading.textContent = title;
  toast.replaceChildren(heading, document.createTextNode(message));
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4600);
}
