import {flowerDay,flowerRipe,flowerAreas,flowerSpot,findFlowerSpot,findFernBed,flowersUnlocked,fernbankSpace,
  flowers,mysterySeedPrice,buyFlowerSeed,sowFlower,pluckFlower,placeFlower,storeFlower,maintainGarden} from './flowers.js';
import './flowers-ui.css';
import {landmarkPlanPose} from './chapter-rewards.js';
import {clearTownTreesAt} from './town-trees.js';
import {highlandStage,stonewatch,terraceLevel} from './highlands.js';
import { spaceLandmarks, spaceLandmarkKinds } from './space-landmarks.js';
import {createWorldSounds} from './world-sounds.js';
import {createSoundtrack,soundtrackEra} from './soundtrack.js';
import { modernDiscoveries } from './modern-discoveries.js';
import './style.css';
import '../toy-ui.css';
import './alderbrook-ui.css';
import './avatar-store.css';
import './landmark-store.css';
import './building-storage.css';
import { groupedLandmarks, landmarkCategories } from './landmark-catalog.js';
import { adviceTopic, advise } from './advisor.js';
import { rowanPath, rowanPathLine, rowanChapterLine } from './rowan-path.js';
import { createCitizens } from './citizens.js';
import { buildings, buildAreas, freightRail, goldStore, landPlots, sectorAt, sectors, tuning } from './definitions.js';
import { fillCarvedSymbols as fillSymbols, carvedSymbol as symbol } from './carved-icons.js';
import { bindWorldInput } from './input.js';
import { chooseLesson, launchLesson, lessonMessage } from './lessons.js';
import { fitEditControls } from './design-controls.js';
import { districtReserves, openReserveLots, reserveTierAt } from './district-reserves.js';
import { finishFirstShipmentGuide, firstPlayStage, firstReadyDistrict, firstShipmentCart, isGuideWorker, watchFirstTask } from './first-play.js';
import { animalRewards } from './roaming-animals.js';
import { districtIndustrialProgress, districtModernProgress, districtSpaceProgress, townSpaceProgress, forestProgress } from './progression.js';
import { buildingName, industrialEra, medievalEra, spaceEra, isModernOrLater, isIndustrialOrLater } from './building-eras.js';
import { settlementStorage } from './persistence.js';
import { activeTownIncident } from './town-incidents.js';
import { buyPlot, buyStoreItem, canReachPlot, canUpgrade, energize, languages, newSettlement, plotPrice,
  editBuildingPose, placeStoreItem, restoreStoredBuilding, settleLesson, startPlotBuilding, stepSettlement,
  storageBlockReason, storeBuilding, storeBuildSites, storedBuildSites, upgradeCost, validateStoredPlacement } from './simulation.js';
import { cartPosition, marketCapacity, marketOpen, collectionReady, railServiceOpen, requestCollection } from './trade.js';
import { createSettlementView } from './view.js';
import { bindVisibleSettlementHeight } from './visible-viewport.js';
import { bindVisits } from './visit-ui.js';
import { acceptSantaGift, activeSantaVisit } from './santa-visit.js';
import { activeDucklingVisit, helpDuckling } from './duckling-visit.js';
import {activeTownMoment, inviteTownMoment, owlcrestSky} from './town-moments.js';
import {activeTownVisit, settleTownVisit} from './town-visits.js';
import {createTownVisitControls} from './town-visit-controls.js';
import {shootingStarFact} from './shooting-star-facts.js';
import {avatarGoods,avatarLook,chooseAvatarGood,normalizeAvatarName,meetChieftain,renameAvatar,restoreAvatar} from './avatar-profile.js';

const el = id => document.getElementById(id);
const bind = (id, callback) => el(id).addEventListener('click', callback);
bind('load-retry', () => location.reload());

function showMapLoadError(message, action) {
  el('loading').hidden = false;
  el('loading').classList.add('map-loader-failed');
  el('loading-text').textContent = message;
  el(action).hidden = false;
}
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const count = value => number.format(Math.floor(value));
const compactGold = new Intl.NumberFormat(undefined,{ notation:'compact',maximumFractionDigits:1 });
const narrowHud = matchMedia('(max-width: 740px)');
const world = el('settlement-world');
const root = el('settlement');
bindVisibleSettlementHeight(root);
const storePictures = Object.fromEntries(Object.entries(import.meta.glob('../assets/settlement/store/*.webp',
  { eager:true, query:'?url', import:'default' })).map(([path,url])=>[path.split('/').at(-1).replace('.webp',''),url]));
const dialog = el('game-dialog');
const districtInfo = el('district-info');
const citizenInfo = el('citizen-info');
const layoutPanel = el('layout-panel');
const editControls=el('building-edit-controls');
const buildingStoragePanel=document.createElement('section');
buildingStoragePanel.id='building-storage-panel';
buildingStoragePanel.className='building-storage-panel hud';
buildingStoragePanel.setAttribute('aria-labelledby','building-storage-title');
buildingStoragePanel.hidden=true;
layoutPanel.after(buildingStoragePanel);
const markerLayer = el('district-labels');
const incidentCard = el('town-incident');
const coach = el('first-play'), coachLabel = el('first-play-label'), coachBeacon = el('first-play-beacon');
const coachIcon = el('first-play-action').firstElementChild;
const watchTask = watchFirstTask();
let coachWorker, coachDistrict, coachCart, watchedDistrict;
let selected = null, citizen = null, design = false, draft = null, draftIssue = '';
let session = null, wasDesign = false, muted = true, audio, noticeTimeout, advisorPrevious, activeTopic, sawTap = false;
let pendingSave = null, santaPending=false;
let layoutUndo = null, storageUndo = null, storageOpen=false, storageTab='all';
let draftFromStore = false, draftFromStorage = null, placementPending = false, draftSites = [];
const storageDomains={
  industry:'Industry', residential:'Housing', agriculture:'Farming', entertainment:'Recreation',
  education:'Education', commerce:'Commerce', environment:'Environment', healthcare:'Healthcare',
};
let leavingForFamily = false, allowUnsyncedExit = false, avatarPurchasePending=false;

fillSymbols();
const townVisitControls=createTownVisitControls(root);
let lastCloudSavedAt = null;
let currentSaveStatus = 'local';
function relativeSaveTime(timestamp) {
  const elapsed = Math.max(0,Date.now() - Number(timestamp));
  if (!Number.isFinite(elapsed)) return 'time unavailable';
  if (elapsed < 60_000) return 'just now';
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}
function renderSaveStatus(status, savedAt = lastCloudSavedAt) {
  currentSaveStatus = status;
  const label = el('save-label');
  const icon = status === 'saved' || status === 'local' ? 'check'
    : status === 'saving' ? 'spark' : status === 'pending' ? 'check' : 'close';
  const lastSaved = savedAt ? `Last saved ${relativeSaveTime(savedAt)}` : 'Not saved yet';
  const copy = {
    local: 'Local saved', pending: lastSaved, saving: 'Saving…',
    saved: lastSaved,
    offline: 'Offline', conflict: 'Save conflict', issue: 'Save paused',
  };
  label.dataset.state = status;
  label.classList.toggle('issue',status === 'offline' || status === 'conflict' || status === 'issue');
  label.firstElementChild.innerHTML = symbol(icon);
  label.lastElementChild.textContent = copy[status] ?? 'Save status';
  label.title = status === 'local' ? 'Progress is saved on this device only'
    : savedAt ? `Last confirmed cloud save: ${new Date(savedAt).toLocaleString()}`
    : status === 'saved' || status === 'pending' ? 'No cloud save has been confirmed yet' : 'Cloud save status';
}
setInterval(() => {
  if (currentSaveStatus === 'saved' || currentSaveStatus === 'pending') {
    renderSaveStatus(currentSaveStatus,lastCloudSavedAt);
  }
},30_000);
function showSaveIssue(message, statusText) {
  if (statusText === 'Temporary session') renderSaveStatus('issue');
  el('save-label').title = message;
  notice(message,8500);
}
function showCloudSave(name,hasCloudSave) {
  renderSaveStatus(!navigator.onLine ? 'offline' : hasCloudSave ? 'saved' : 'pending',lastCloudSavedAt);
}

async function loadStorage() {
  const params = new URLSearchParams(location.search);
  if (!params.has('slot') && !params.has('profile')) {
    return settlementStorage(message => showSaveIssue(message,'Temporary session'));
  }
  el('loading-text').textContent = 'Opening your saved village…';
  const [{ openVillage, observeParent },{ profileStorage }] = await Promise.all([
    import('../family/profiles.js'),
    import('../family/checkpoints.js'),
  ]);
  const villageSource = await openVillage(params.get('slot'),params.get('profile'));
  lastCloudSavedAt = villageSource.savedAt;
  const cloud = profileStorage(villageSource,message => showSaveIssue(message,'Save paused'),(status,savedAt) => {
    if (savedAt) lastCloudSavedAt = savedAt;
    renderSaveStatus(status,savedAt ?? lastCloudSavedAt);
  });
  showCloudSave(cloud.name,villageSource.encoded !== null);
  el('family-link').title = `Family lodge · ${cloud.name}`;
  observeParent(user => {
    if (user?.uid !== villageSource.uid) location.replace('./family.html');
  });
  return cloud;
}

const storage = await loadStorage().catch(error => {
  showMapLoadError(error.code ? 'This village could not be opened. Return to Family Lodge to try again.'
    : error.message, 'load-family');
  return { state:newSettlement(), unavailable:true };
});
const { state } = storage;
const village = createCitizens(state);
let progress = forestProgress(state);
let view,visits;
let deviceStorage;
try { deviceStorage = window.localStorage; } catch { /* private storage can be unavailable */ }
const soundtrack = createSoundtrack({getEra:()=>soundtrackEra(state), storage:deviceStorage});
let fiddlerPlaying = false;
function syncSoundtrack() {
  soundtrack.suspend(Boolean(document.hidden || visits?.visiting || dialog.classList.contains('quiz-frame') || leavingForFamily || fiddlerPlaying));
}

const areaMarkers = Object.entries(buildAreas).map(([id,spec]) => {
  const holder = document.createElement('div');
  holder.className = 'district-marker';
  holder.style.setProperty('--district',spec.color);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'district-pin';
  button.setAttribute('aria-label',spec.name);
  button.setAttribute('aria-pressed','false');
  button.title = spec.name;
  button.innerHTML = `<span class="pin-icon">${symbol(spec.icon)}</span><i class="pin-state" aria-hidden="true"></i>`;
  button.addEventListener('click',() => chooseDistrict(id));
  holder.append(button);
  markerLayer.append(holder);

  if (Object.hasOwn(landPlots,id)) return { id,holder,button };

  const challenge = document.createElement('button');
  challenge.type = 'button';
  challenge.className = 'district-challenge';
  challenge.setAttribute('aria-label',`Challenge for ${spec.name}`);
  challenge.title = 'MiniSTEP challenge';
  challenge.innerHTML = symbol('spark');
  challenge.hidden = true;
  challenge.addEventListener('click',() => openLesson(id));

  holder.append(challenge);
  let storageFull;
  if (id === 'commerce') {
    storageFull = document.createElement('button');
    storageFull.type = 'button';
    storageFull.className = 'district-storage-full';
    storageFull.setAttribute('aria-label','Call cart to collect goods');
    storageFull.title = 'Call cart';
    storageFull.innerHTML = `<span>${symbol('storage')}</span>`;
    storageFull.hidden = true;
    storageFull.addEventListener('click',event => {
      event.stopPropagation();
      if (design || dialog.open || leavingForFamily || !requestCollection(state)) return;
      // Hide synchronously, before the next simulation/HUD update.
      storageFull.hidden = true;
      wakeDistrict('commerce');
      if (state.trade.cart.rail) viewFreightTerminal();
      updateStats();
      void save();
    });
    holder.append(storageFull);
  }
  return { id,holder,button,challenge,storageFull };
});
const sectorButtons = Object.fromEntries(areaMarkers.map(({id,button}) => [id,button]));

const citizenTags = [];
const fernPlantingLeaf=document.createElement('span');
fernPlantingLeaf.className='fern-planting-leaf';
fernPlantingLeaf.id='fern-planting-leaf';
fernPlantingLeaf.setAttribute('role','img');
fernPlantingLeaf.setAttribute('aria-label','Fern is planting a flower');
fernPlantingLeaf.innerHTML=symbol('leaf');
fernPlantingLeaf.hidden=true;
el('activity-effects').append(fernPlantingLeaf);
let fernFocus=null, fernFollowing=false;

function stopFernFocus(){
  fernFocus=null;
  if(fernFollowing){view?.stopFollowing(false);fernFollowing=false;}
}
function watchFernBed(bed){
  clearCitizen(false);
  view.cancelEventCamera(false);
  view.lookAt(bed.x,bed.z+.25,8);
  if(bed.plantedAt===null){
    fernFocus={id:bed.id,until:state.time+65};
    // An idle worker can start at once; existing tasks, travel and care are not interrupted.
    village.offerFlowerWork();
    updateFernFocus();
  }
}
function updateFernFocus(){
  if(!fernFocus)return;
  const bed=state.garden?.beds.find(p=>p.id===fernFocus.id);
  if(!bed||bed.plantedAt!==null||state.time>fernFocus.until||design||dialog.open||visits?.visiting){
    stopFernFocus();return;
  }
  const fern=village.people.find(p=>p.id==='fern');
  if(fern?.treeSite?.flower===bed.id&&!fernFollowing){
    view.followCitizen(fern);
    fernFollowing=true;
  }
}
function positionFernLeaf(){
  const fern=village.people.find(p=>p.id==='fern');
  const bed=fern?.treeSite?.flower&&state.garden?.beds.find(p=>p.id===fern.treeSite.flower);
  const allowed=bed&&bed.plantedAt===null&&!design&&!dialog.open&&!visits?.visiting
    && !root.classList.contains('hud-hidden')&&!village.visual(fern).hidden;
  const p=allowed?view.project(fern.x,fern.z,1.95):null;
  fernPlantingLeaf.hidden=!p?.visible;
  if(p?.visible)fernPlantingLeaf.style.transform=`translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0)`;
}

function citizenTag(index) {
  if (citizenTags[index]) return citizenTags[index];
  const tag = document.createElement('span');
  tag.className = 'citizen-tag';
  tag.hidden = true;
  el('activity-effects').append(tag);
  citizenTags[index] = tag;
  return tag;
}

function notice(message, duration = 3300) {
  el('notice-text').textContent = message;
  el('notice').hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { el('notice').hidden = true; }, duration);
}

const worldSounds=createWorldSounds(()=>audio,()=>!muted&&!document.hidden&&!dialog.open&&!design);
document.addEventListener('visibilitychange',()=>{if(document.hidden)worldSounds.stop();});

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
  pendingSave = storage.transact(village.snapshot).then(() => {
    if (!storage.flush) renderSaveStatus('local');
  }).catch(() => {
    renderSaveStatus('issue');
    notice('Alderbrook could not be saved. Keep this tab open to try again.');
  }).finally(() => { pendingSave = null; });
  return pendingSave;
}

async function syncProfile() {
  await save();
  if (!storage.flush) return true;
  return await storage.flush() && await storage.flush();
}

function wakeDistrict(id) {
  sawTap = true;
  if (!energize(state,id)) return;
  village.wakeDistrict(id);
  const pin = sectorButtons[id];
  pin.classList.remove('pin-flash');
  requestAnimationFrame(() => pin.classList.add('pin-flash'));
  chime([392,523]);
  void save();
}

function chooseDistrict(id) {
  if (design && draft) return;
  if (design && Object.hasOwn(landPlots,id) && !state.ownedPlots.includes(id)) setDesign(false);
  clearCitizen(false);
  selected = id;
  view.setSelection(selected,design);
  if (!design && Object.hasOwn(sectors,id)) wakeDistrict(id);
  updateSelection();
}

function clearDistrict() {
  selected = null;
  view.setSelection(null,design);
  updateSelection();
}

function clearCitizen(restore = true) {
  stopFernFocus();
  if (!citizen) return;
  watchTask(null);
  citizen = null;
  citizenInfo.hidden = true;
  view.stopFollowing(restore);
}

function chooseCitizen(person) {
  stopFernFocus();
  if (selected) clearDistrict();
  citizen = person;
  sawTap = true;
  const changed = !person.avatarKind && village.tapCitizen(person);
  el('citizen-name').textContent = person.avatarKind==='player' ? (state.avatar.name||person.name) : person.name;
  updateCitizen();
  citizenInfo.hidden = false;
  view.followCitizen(person);
  if (changed) {
    chime([392,523]);
    void save();
  }
  updateStats();
}

function updateCitizen() {
  if (!citizen) return;
  const here=sectors[sectorAt(citizen.x,citizen.z)]??{name:'Alderbrook',icon:'spark',color:'#e3ba65'};
  const { occupation,district,activity } = citizen.avatarKind
    ? {occupation:citizen.avatarKind==='player'?'Chieftain':'Visiting chieftain',district:here,activity:citizen.activity??(citizen.moving?'Exploring the village':'Looking around')}
    : village.details(citizen);
  const subtitle = `${occupation} · ${district.name}`;
  if (el('citizen-role').textContent !== subtitle) {
    el('citizen-role').textContent = subtitle;
    el('citizen-icon').innerHTML = symbol(district.icon);
    citizenInfo.style.setProperty('--district',district.color);
  }
  const task = el('citizen-activity');
  if (task.textContent !== activity) task.textContent = activity;
}

function jumpToDistrict(id) {
  clearCitizen(false);
  if (design || Object.hasOwn(landPlots,id)) chooseDistrict(id);
  else {
    if (selected) clearDistrict();
    wakeDistrict(id);
  }
  const [x,z] = buildAreas[id].badge;
  view.lookAt(x,z + 2.2,true);
}

function viewFreightTerminal() {
  clearCitizen(false);
  view.lookAt(freightRail.platform.x+2,freightRail.platform.z,true);
  view.zoom(.69);
}

function updateSelection() {
  for (const [id,button] of Object.entries(sectorButtons)) button.setAttribute('aria-pressed',String(id === selected));
  if (design) { view.setBuildableAreas?.(buildableRects()); drawLayout(); return; }
  districtInfo.hidden = !selected;
  if (!selected) return;
  if (Object.hasOwn(landPlots,selected)) {
    drawPlotDetails(selected);
    return;
  }
  const spec = sectors[selected];
  districtInfo.style.setProperty('--district',spec.color);
  districtInfo.innerHTML = `
    <div class="panel-top">
      <span class="pin-icon">${symbol(spec.icon)}</span><div><strong>${spec.name}</strong><span>${spec.short}</span></div>
      <button id="close-district" class="panel-dismiss" type="button" aria-label="Close district">${symbol('close')}</button>
    </div>
    <div class="district-details"><span>${spec.currency}</span><strong id="district-resource"></strong></div>
    <div id="activity-bar" class="activity-bar" role="meter" aria-label="District activity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    ${selected === 'healthcare' ? '<p id="district-health" class="selection-copy"></p>' : ''}
    ${selected === 'commerce' ? '<p id="district-trade" class="selection-copy"></p><button id="freight-terminal" class="text-btn" type="button" hidden>View freight terminal</button>' : ''}
    <p id="district-progress" class="selection-copy"></p>
    <button id="district-lesson" class="primary-btn" type="button" hidden>${symbol('spark')} Start a MiniSTEP challenge</button>`;
  bind('close-district',clearDistrict);
  bind('district-lesson',() => openLesson(selected));
  if (selected==='commerce') bind('freight-terminal',viewFreightTerminal);
  updateStats();
}

function drawPlotDetails(id) {
  const plot = landPlots[id], building = buildings[plot.kind];
  const owned = state.ownedPlots.includes(id);
  const shelterId = `plot-${id}`;
  const finished = state.buildings.some(pose=>pose.id === shelterId);
  const working = state.jobs.some(job=>job.pose.id === shelterId);
  const price = owned ? building.price : plotPrice(state,id);
  const stateOfRidge=id===stonewatch?highlandStage(state):null;
  const ridgeCopy={wild:'Buy this summit to open the uphill lane. Medieval Timberworks can establish the Stonewatch district here.',
    owned:'This summit is yours. Finish a Medieval Timberworks upgrade to open the sorting yard.',
    ready:'Build a sorting yard to establish Stonewatch’s hill district. It helps Timberworks produce supplies.',
    station:`Stonewatch is sorting stone for Timberworks. Modern Timberworks level ${terraceLevel} unlocks summit terracing.`,
    grading:'Workers are cutting back the rocky crown and leaving the existing yard intact.',
    building:state.jobs.some(job=>job.pose.kind==='ridgeAnnex')?'The crown is level. Builders are putting up a materials lab on the new terrace.':'The crown is level. Keep the sorting yard’s access clear so builders can reach the terrace.',
    complete:'The materials lab helps Timberworks. Use the remaining flat areas to place your own store landmarks.'};
  const description = stateOfRidge&&!working ? ridgeCopy[stateOfRidge] : finished ? 'Villagers can visit to unwind. Rest places lower village stress.'
    : working ? 'The crew is building a place for villagers to rest.'
    : owned ? `Build a ${building.name} to give villagers a place to unwind and lower village stress.`
    : `Add this plot to your town. A ${building.name} costs another ${count(building.price)} Gold.`;
  districtInfo.style.setProperty('--district',plot.color);
  districtInfo.innerHTML = `
    <div class="panel-top">
      <span class="pin-icon">${symbol(plot.icon)}</span><div><strong>${plot.name}</strong><span>${owned ? (id===stonewatch&&finished?'Highland industry district':'Owned land') : 'Land for sale'}</span></div>
      <button id="close-district" class="panel-dismiss" type="button" aria-label="Close land details">${symbol('close')}</button>
    </div>
    <p class="selection-copy">${description}</p>
    ${!working && !finished && (!owned||!stateOfRidge||stateOfRidge==='ready') ? `<button id="plot-action" class="primary-btn" type="button" data-price="${price}">
      ${symbol('coin')} ${owned ? `Build ${building.name}` : 'Buy land'} · ${count(price)} Gold</button>` : ''}`;
  bind('close-district',clearDistrict);
  if (el('plot-action')) bind('plot-action',() => { void purchasePlotItem(id,owned); });
  updateStats();
}

async function purchasePlotItem(id, owned) {
  const action = el('plot-action');
  action.dataset.pending = 'true';
  action.disabled = true;
  try {
    const result = await storage.transact(village.snapshot,
      () => owned ? startPlotBuilding(state,id) : buyPlot(state,id));
    if (result) {
      village.rebuild();
      view.invalidate();
      notice(owned ? 'A crew is on its way.' : `${landPlots[id].name} is yours! Roadwork has started.`);
      chime([392,493,659]);
    } else if (owned && state.gold >= buildings[landPlots[id].kind].price) notice('Make room on this plot to build its shelter.');
  } catch {
    notice('The purchase could not be saved. Try again.');
  }
  if (selected === id && !design) drawPlotDetails(id);
}

function setDesign(enabled) {
  if(placementPending)return;
  if (enabled) {clearCitizen();view.cancelEventCamera();closeSkyNote();stopFiddlerTune();worldSounds.stop();}
  else {layoutUndo = null;storageUndo=null;storageOpen=false;}
  design = enabled;
  if (!design) cancelDraft(false);
  districtInfo.hidden = true;
  layoutPanel.hidden = !design;
  editControls.hidden=true;
  buildingStoragePanel.hidden=!design||!storageOpen;
  root.classList.toggle('editing',design);
  const toggle=el('design');
  toggle.setAttribute('aria-pressed',String(design));
  toggle.dataset.symbol=design?'play':'design';
  toggle.innerHTML=symbol(toggle.dataset.symbol);
  toggle.title=design?'Resume village':'Design mode';
  toggle.setAttribute('aria-label',toggle.title);
  world.setAttribute('aria-label',design?'Design mode. Select a building to move or rotate it. Drag empty ground to pan.':'Alderbrook. Drag to pan, select a district icon for details, or tap a citizen to follow them.');
  view.setSelection(selected,design);
  updateSelection();
  updateStats();
  if (!design) void save();
}

function storedCards() {
  return [
    ...(state.landmarkBlueprints??[]).map(plan=>({...landmarkPlanPose(plan),blueprint:true})),
    ...(state.storedBuildings??[]),
    ...state.unplacedLandmarks.map(kind=>({kind,id:`store-${kind}`,level:1})),
  ];
}

function drawBuildingStorage() {
  buildingStoragePanel.hidden=!design||!storageOpen||Boolean(draft);
  if(buildingStoragePanel.hidden)return;
  const priorTabs=buildingStoragePanel.querySelector('.storage-tabs')?.scrollLeft??0;
  const priorItems=buildingStoragePanel.querySelector('.storage-items')?.scrollLeft??0;
  const items=storedCards();
  const plantsOpen=flowersUnlocked(state);
  const groups=[['all','All',''],...(plantsOpen?[['plants','Plants','Fernbank']]:[]),['landmarks','Landmarks','Gold Store'],
    ...Object.entries(sectors).map(([id,spec])=>[id,spec.name,storageDomains[id]])];
  const plants=Object.entries(state.garden?.stored??{}).filter(([,n])=>n>0).map(([kind,qty])=>({kind,qty,plant:true}));
  const cards=storageTab==='plants'?plants
    :items.filter(p=>storageTab==='all'||storageTab===(Object.hasOwn(goldStore,p.kind)?'landmarks':p.sector));
  const tabButton=([id,name,domain])=>`<button type="button" data-storage-tab="${id}" class="storage-tab" aria-pressed="${id===storageTab}">${name}${domain?`<small>${domain}</small>`:''}</button>`;
  const art=p=>storePictures[p.kind]
    ? `<img src="${storePictures[p.kind]}" alt="" loading="lazy" width="55" height="57">`
    : `<span class="storage-art" aria-hidden="true">${symbol(sectors[p.sector]?.icon??'storage')}</span>`;
  const plans=items.filter(p=>p.blueprint).length;
  const entry=(p,i)=>p.plant?`<button type="button" class="storage-item" data-storage-entry="${i}" aria-label="Place ${flowers[p.kind].name}, ${p.qty} stored">
    <span class="storage-art" aria-hidden="true">${symbol('leaf')}</span><span><strong>${flowers[p.kind].name}</strong><small>${flowers[p.kind].tier} · ×${p.qty}</small></span></button>`:`<button type="button" class="storage-item" data-storage-entry="${i}" aria-label="${p.blueprint?'Build':'Place'} ${buildingName(p)}">
    ${art(p)}<span><strong>${buildingName(p)}</strong><small>${p.blueprint?'Blueprint · '+sectors[p.sector].name:(sectors[p.sector]?.name??'Gold Store')+' · Level '+p.level}</small></span>
  </button>`;
  buildingStoragePanel.innerHTML=`
    <header><div class="storage-heading">${symbol('storage')}<div><h2 id="building-storage-title">Building Storage</h2><span>${storageTab==='plants'?`${plants.reduce((n,p)=>n+p.qty,0)} flowers stored`:`${items.length-plans} stored`}${plans&&storageTab!=='plants'?' · '+plans+' '+(plans===1?'plan':'plans'):''}</span></div></div>
      <div class="storage-controls">${storageUndo?`<button type="button" class="text-btn" id="restore-last-storage">${symbol('undo')} Undo</button>`:''}
      <button type="button" class="panel-dismiss" id="close-building-storage" aria-label="Close Building Storage" title="Close storage">${symbol('close')}</button></div></header>
    <div class="storage-tabs" role="group" aria-label="Storage categories">${groups.map(tabButton).join('')}</div>
    ${cards.length?`<div class="storage-items" role="group" aria-label="Stored buildings">${cards.map(entry).join('')}</div>`
      :`<p class="storage-note">${storageTab==='plants'?'No flowers in storage yet.':'No buildings in this category.'}</p>`}
    <p class="storage-note">${storageTab==='plants'?'Select a flower to place it on clear land you own.':plans?'Blueprints are already earned. Choose a clear spot to build one when you’re ready.':'Stored buildings keep their level. Pick one to place it back.'}</p>`;
  const tabs=buildingStoragePanel.querySelector('.storage-tabs');
  tabs.scrollLeft=priorTabs;
  const active=tabs.querySelector('[aria-pressed="true"]');
  if(active){
    const strip=tabs.getBoundingClientRect(), button=active.getBoundingClientRect();
    if(button.left<strip.left)tabs.scrollLeft+=button.left-strip.left-4;
    else if(button.right>strip.right)tabs.scrollLeft+=button.right-strip.right+4;
  }
  const cardList=buildingStoragePanel.querySelector('.storage-items');
  if(cardList)cardList.scrollLeft=priorItems;
  for(const button of tabs.querySelectorAll('[data-storage-tab]'))button.onclick=()=>{
    storageTab=button.dataset.storageTab;drawBuildingStorage();
    buildingStoragePanel.querySelector(`[data-storage-tab="${storageTab}"]`)?.focus({preventScroll:true});
  };
  buildingStoragePanel.querySelectorAll('[data-storage-entry]').forEach(button=>{
    const record=cards[Number(button.dataset.storageEntry)];
    button.onclick=()=>record.plant?startFlowerDraft(record.kind):startStoragePlacement(record);
    if(record.plant)return;
    const placeholder=button.querySelector('.storage-art');
    if(placeholder)void import('./storage-portraits.js').then(({storagePortrait})=>storagePortrait(record)).then(src=>{
      if(!src||!placeholder.isConnected)return;
      const img=document.createElement('img');img.src=src;img.alt='';img.width=55;img.height=57;
      placeholder.replaceWith(img);
    }).catch(()=>{});
  });
  bind('close-building-storage',()=>{storageOpen=false;drawLayout();el('open-building-storage')?.focus();});
  el('restore-last-storage')?.addEventListener('click',()=>{void undoStorage();});
}

function placementAreaLabel(site) {
  const area=buildAreas[site.sector]?.name??'District';
  return site.reserve?`${area} · Reserve ${site.reserve}`:area;
}

function drawLayout() {
  const content=el('layout-content');
  el('districts').disabled=Boolean(draft);
  layoutPanel.hidden=!design||Boolean(draft)||storageOpen;
  editControls.hidden=!design||!draft;
  drawBuildingStorage();
  if(!design)return;
  if(draft){
    const regular=draft.flowerKind?(draft.id&&state.garden?.placed.find(p=>p.id===draft.id)):state.buildings.find(p=>p.id===draft.id);
    const canStash=regular&&!draftFromStore&&!draftFromStorage;
    const blocked=canStash&&!draft.flowerKind?storageBlockReason(state,draft.id):'';
    const selectedName=draft.flowerKind?flowers[draft.flowerKind].name:regular&&buildingName(regular);
    const idx=draftSites.findIndex(p=>p.sector===draft.sector&&p.reserve===draft.reserve);
    const restoring=draftFromStore||draftFromStorage||(draft.flowerKind&&!draft.id);
    editControls.innerHTML=`
      ${draftSites.length>1 ? `<div class="store-plot-choice"><label for="store-placement-plot">Place in</label>
        <select id="store-placement-plot">
        ${draftSites.map((site,i)=>`<option value="${i}"${i===idx?' selected':''}>${placementAreaLabel(site)}</option>`).join('')}
        </select></div>` : ''}
      <div class="layout-adjust">
        <label class="rotation-control"><span aria-hidden="true">${symbol('rotate')}</span><input id="rotation" type="range" aria-label="Rotate building" title="Rotate building" min="-180" max="180" step="1" value="${Math.round(draft.angle*180/Math.PI)}"></label>
        <button id="cancel-placement" class="text-btn" type="button" title="${restoring?'Cancel placement':'Cancel move'}" aria-label="${restoring?'Cancel placement':'Cancel move'}">${symbol('close')}</button>
        <button id="confirm-placement" class="primary-btn" type="button" title="${restoring?(draft.flowerKind?'Place flower':'Place building'):'Confirm move'}" aria-label="${restoring?(draft.flowerKind?'Place flower':'Place building'):'Confirm move'}">${symbol('check')}</button>
      </div>
      <p id="placement-hint" class="placement-hint" role="status"></p>
      ${canStash?`<div class="store-selected"><strong>${selectedName}</strong>
       ${blocked?`<span class="store-block">${blocked}</span>`:`<button id="store-selected-building" class="text-btn" type="button" aria-label="Store ${selectedName}">${symbol('storage')} Store</button>`}</div>`:''}`;
    el('store-placement-plot')?.addEventListener('change',event=>setPlacementDraft(draftSites[Number(event.target.value)]));
    el('rotation').addEventListener('input',event=>adjustDraft({angle:Number(event.target.value)*Math.PI/180}));
    bind('cancel-placement',()=>cancelDraft());
    bind('confirm-placement',commitPlacement);
    el('store-selected-building')?.addEventListener('click',()=>{void stashSelectedBuilding();});
    adjustDraft();
    positionEditControls();
    return;
  }
  editControls.replaceChildren();
  content.innerHTML=`<p class="placement-hint">${flowersUnlocked(state)?'Tap a building or flower to edit it.':'Tap a building to edit it.'}</p>
    <button type="button" id="open-building-storage" class="text-btn storage-open">${symbol('storage')} Storage (${storedCards().length})</button>`;
  bind('open-building-storage',()=>{
    storageOpen=true;drawLayout();
    buildingStoragePanel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  // Retain an optional keyboard-accessible list, rather than requiring it for selection.
  const changing=new Set(state.jobs.map(job=>job.pose.id));
  const items=state.buildings.filter(item=>item.sector===selected&&!changing.has(item.id));
  if(items.length){
    const details=document.createElement('details');
    details.className='layout-picker';
    details.innerHTML='<summary>Building list</summary>';
    const list=document.createElement('div');list.className='layout-list';
    for(const item of items){
      const button=document.createElement('button');
      button.className='text-btn';button.type='button';
      button.innerHTML=`<span>${buildingName(item)}</span>${symbol('arrow')}`;
      button.addEventListener('click',()=>startPlacement(item));
      list.append(button);
    }
    details.append(list);content.append(details);
  }
  if(layoutUndo){
    const undo=document.createElement('button');
    undo.type='button';undo.className='text-btn layout-undo';
    undo.innerHTML=symbol('undo')+' Undo last move';
    undo.addEventListener('click',undoLastMove);content.append(undo);
  }
}

function positionEditControls(){
  if(!draft||editControls.hidden||!view)return;
  const anchor=draft.flowerKind?view.project(draft.x,draft.z,.52):view.previewAnchor(draft);
  if(!anchor)return;
  const bounds=root.getBoundingClientRect();
  const header=root.querySelector('.topbar').getBoundingClientRect();
  const bottom=root.querySelector('.bottom-bar').getBoundingClientRect();
  const camera=root.querySelector('.camera-controls').getBoundingClientRect();
  const {x,y}=fitEditControls(anchor,{width:bounds.width,height:bounds.height},
    {width:editControls.offsetWidth,height:editControls.offsetHeight},
    {left:8,right:Math.max(8,bounds.right-camera.left+7),top:Math.max(8,header.bottom-bounds.top+8),bottom:Math.max(8,bounds.bottom-bottom.top+6)});
  const transform=`translate3d(${x}px,${y}px,0)`;
  if(editControls.style.transform!==transform)editControls.style.transform=transform;
}

function buildableRects() {
  const allOpen=openReserveLots(state.reserveTiers);
  const openFor=sector=>districtReserves[sector]?.slice(0,state.reserveTiers?.[sector]??0).map(r=>r.bounds)??[];
  if(!design)return [];
  if(draft?.flowerKind)return flowerAreas(state);
  if(!draft)return selected&&buildAreas[selected]
    && (!Object.hasOwn(landPlots,selected)||state.ownedPlots.includes(selected))
    ? [buildAreas[selected].buildBounds??buildAreas[selected].bounds,...openFor(selected)].filter(Boolean):[];
  if(Object.hasOwn(goldStore,draft.kind))return [
    ...Object.values(sectors).map(a=>a.buildBounds??a.bounds),
    ...allOpen.map(r=>r.bounds),
    ...state.ownedPlots.flatMap(id=>landPlots[id].mountain&&!landPlots[id].buildBounds?[]:[landPlots[id].buildBounds??landPlots[id].bounds]),
  ];
  const possible=buildAreas[draft.sector];
  const open=openFor(draft.sector);
  if(draftFromStorage&&draft.reserve>(state.reserveTiers?.[draft.sector]??0)
    && draftSites.some(site=>site.sector===draft.sector&&site.reserve===draft.reserve)){
    const offered=districtReserves[draft.sector]?.[draft.reserve-1];
    if(offered)open.push(offered.bounds);
  }
  return [possible?.buildBounds??possible?.bounds,...open].filter(Boolean);
}

function startPlacement(pose, fromStore = false, focus = true) {
  if(pose?.kind==='ridgeAnnex'){notice('The materials lab is anchored to its terrace.');return;}
  if(placementPending)return;
  const gold=Object.hasOwn(goldStore,pose.kind);
  const open=state.reserveTiers?.[pose.sector]??0;
  const moveState=open&&!gold?{...state,buildings:state.buildings.filter(p=>p.id!==pose.id),storedBuildings:[...(state.storedBuildings??[]),pose]}:null;
  draftSites = gold ? storeBuildSites(state,pose.kind)
    : moveState ? storedBuildSites(moveState,pose.id).filter(site=>(site.reserve??0)<=open) : [];
  if (gold && !draftSites.length) {
    notice('Make room in a district or on land you own.');
    return;
  }
  draftFromStorage=null;
  draftFromStore = fromStore;
  if(!fromStore)storageOpen=false;
  const choice=draftSites.find(site=>site.sector===pose.sector&&site.reserve===pose.reserve)??draftSites[0]??pose;
  setPlacementDraft(fromStore?choice:pose,focus);
}

function startFlowerDraft(kind,item=null){
  if(!design||placementPending||!Object.hasOwn(flowers,kind))return;
  const focus=selected&&buildAreas[selected]?.badge;
  const pos=item??findFlowerSpot(state,focus?{x:focus[0],z:focus[1]}:{x:42.5,z:14});
  if(!pos){notice('Find a clear spot on land you own. Your flower is safe in Storage.');return;}
  draftFromStore=false;draftFromStorage=null;draftSites=[];
  draft={...pos,id:item?.id,angle:item?.angle??0,flowerKind:kind};
  view.lookAt(draft.x,draft.z+.60,8);
  drawLayout();
}
function startStoragePlacement(item) {
  if(!item||placementPending||!design)return;
  const candidates=storedBuildSites(state,item.id);
  if(!candidates.length){
    notice(item.blueprint&&state.jobs.some(job=>job.pose.sector===item.sector)
      ? 'The district’s crew is busy. Your blueprint can wait.'
      : item.blueprint?'No clear spot yet. Your blueprint will stay in Storage.'
        :'There’s no clear spot for this building yet. It will stay safely in Storage.');
    return;
  }
  draftFromStore=false;
  draftFromStorage=item.id;
  draftSites=candidates;
  setPlacementDraft(candidates[0]);
}

function setPlacementDraft(pose,focus=true) {
  if (!pose || placementPending) return;
  draft = { ...pose, angle: Math.atan2(Math.sin(pose.angle),Math.cos(pose.angle)) };
  selected = pose.sector;
  view.setSelection(selected,design);
  if(focus)view.lookAt(pose.x,pose.z + 1.9,true);
  drawLayout();
}

function legalDraft(pose) {
  return draftFromStorage||draftFromStore
    ? validateStoredPlacement(state,draftFromStorage??pose.id,pose)
    : editBuildingPose(state,pose);
}

function adjustDraft(changes = {}) {
  if (!draft || placementPending) return;
  Object.assign(draft,changes);
  if(draft.flowerKind){
    const legal=flowerSpot(state,draft);
    draftIssue=legal?'':'Choose clear land you own, away from roads and doors.';
    const hint=el('placement-hint');hint.textContent=draftIssue;hint.hidden=!draftIssue;
    el('confirm-placement').disabled=Boolean(draftIssue);
    view.setBuildableAreas?.(buildableRects());view.flowerPreview(draft,Boolean(legal));
    positionEditControls();return;
  }
  if(Object.hasOwn(goldStore,draft.kind) && changes.x!==undefined && changes.z!==undefined){
    const inArea=([l,r,t,b])=>draft.x>=l&&draft.x<=r&&draft.z>=t&&draft.z<=b;
    const district=Object.keys(sectors).find(id=>inArea(sectors[id].bounds));
    const reserve=openReserveLots(state.reserveTiers).find(lot=>inArea(lot.bounds));
    const paid=state.ownedPlots.find(id=>inArea(landPlots[id].buildBounds??landPlots[id].bounds));
    if(district||reserve||paid){draft.sector=district??reserve?.sector??paid;draft.reserve=reserve?.tier;}
  }
  if(Object.hasOwn(sectors,draft.sector)&&!Object.hasOwn(goldStore,draft.kind))
    draft.reserve=reserveTierAt(draft.sector,draft.x,draft.z)||undefined;
  const legal=legalDraft(draft);
  if(legal){
    if(selected!==legal.sector){selected=legal.sector;view.setSelection(selected,design);}
    Object.assign(draft,{sector:legal.sector,reserve:legal.reserve});
    const picker=el('store-placement-plot');
    const i=draftSites.findIndex(p=>p.sector===draft.sector&&p.reserve===draft.reserve);
    if(picker&&i>=0)picker.value=String(i);
  }
  draftIssue = legal?'':'Choose a clear spot inside a buildable area.';
  const hint = el('placement-hint');
  hint.textContent = draftIssue||(draft.reserve>(state.reserveTiers?.[draft.sector]??0)?'Placing here opens this district reserve.':'');
  hint.hidden=!hint.textContent;
  hint.classList.toggle('invalid',Boolean(draftIssue));
  el('confirm-placement').disabled = Boolean(draftIssue);
  view.setBuildableAreas?.(buildableRects());
  view.setPreview(draft,!draftIssue);
  positionEditControls();
}

function cancelDraft(redraw = true) {
  if(placementPending)return;
  editControls.hidden=true;
  draft = null;
  draftFromStore = false;
  draftFromStorage = null;
  draftSites = [];
  el('districts').disabled = false;
  if (!view) return;
  view.setPreview(null);
  view.flowerPreview(null);
  view.setBuildableAreas?.(buildableRects());
  if (redraw){
    drawLayout();
    if(storageOpen&&!buildingStoragePanel.hidden)
      buildingStoragePanel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
}

async function layoutChange(change, errorMessage) {
  if(placementPending)return null;
  placementPending=true;
  const controls=[el('design'),...editControls.querySelectorAll('button,select,input'),...buildingStoragePanel.querySelectorAll('button')];
  const enabled=controls.filter(c=>c&&!c.disabled);
  enabled.forEach(c=>c.disabled=true);
  try {
    return await storage.transact(village.snapshot,change);
  } catch {
    notice(errorMessage);
    return null;
  } finally {
    placementPending=false;
    enabled.forEach(c=>c.disabled=false);
  }
}

async function stashSelectedBuilding() {
  if(!design||!draft||draftFromStorage||draftFromStore||placementPending)return;
  const id=draft.id;
  if(draft.flowerKind){
    const ok=await layoutChange(()=>storeFlower(state,id),'Could not store the flower.');
    if(ok){storageOpen=true;storageTab='plants';cancelDraft();}return;
  }
  const stored=await layoutChange(()=>storeBuilding(state,id),'The building couldn’t be stored. Try again.');
  if(!stored){const why=storageBlockReason(state,id);if(why)notice(why);return;}
  storageUndo={...stored};
  layoutUndo=null;
  storageTab=Object.hasOwn(goldStore,stored.kind)?'landmarks':stored.sector;
  storageOpen=true;
  village.rebuild(id);
  cancelDraft();
  buildingStoragePanel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  updateStats();
}

async function undoStorage() {
  if(!design||!storageUndo||placementPending)return;
  const old=storageUndo;
  const restore=await layoutChange(()=>restoreStoredBuilding(state,old.id,old),'The building couldn’t be restored.');
  if(!restore){notice('The old spot isn’t clear. Pick a new spot from Storage.');return;}
  storageUndo=null;
  village.rebuild(restore.id);
  drawLayout();
  notice('Building restored.');
  updateStats();
}

function commitPlacement() {
  if (!draft || draftIssue || placementPending) return;
  void finishPlacement();
}

async function finishPlacement() {
  const pending=draft;
  if(pending.flowerKind){
    const result=await layoutChange(()=>placeFlower(state,pending.flowerKind,pending,pending.id),'Could not save the flower placement.');
    if(result){cancelDraft();updateStats();}else if(draft===pending)adjustDraft();
    return;
  }
  const storedId=draftFromStorage;
  const blueprint=storedId&&state.landmarkBlueprints?.some(plan=>plan.id===storedId);
  const fromStore=draftFromStore;
  const previous=state.buildings.find(p=>p.id===pending.id);
  const original=previous&&{...previous};
  const placement=await layoutChange(()=>{
    if(draft!==pending)return null;
    if(storedId)return restoreStoredBuilding(state,storedId,pending);
    if(fromStore)return placeStoreItem(state,pending.kind,pending);
    const legal=editBuildingPose(state,pending);
    const item=state.buildings.find(p=>p.id===pending.id);
    if(!legal||!item)return null;
    Object.assign(item,{x:legal.x,z:legal.z,angle:legal.angle,sector:legal.sector,reserve:legal.reserve});
    clearTownTreesAt(state,item);
    return item;
  },'The placement could not be saved.');
  if(!placement){if(draft===pending)adjustDraft();return;}
  if(storedId||fromStore){
    if(storageUndo?.id===placement.id)storageUndo=null;
    village.rebuild(placement.id);
    if(blueprint)notice('A crew will start work when you resume Play.');
    else {
      view.reveal(placement);
      chime([440,588,659]);
      notice(`${buildingName(placement)} is ready!`);
    }
  }else if(original){
    const same=['x','z','angle','sector','reserve'].every(key=>original[key]===placement[key]);
    if(!same){
      layoutUndo=original;
      village.rebuild(placement.id);
      chime([440,588]);
    }
  }
  cancelDraft();
  updateStats();
}

async function undoLastMove() {
  if (!design || !layoutUndo || placementPending) return;
  const previous=layoutUndo;
  const moved=await layoutChange(()=>{
    const legal=editBuildingPose(state,previous);
    const item=state.buildings.find(p=>p.id===previous.id);
    if(!legal||!item)return null;
    Object.assign(item,{x:legal.x,z:legal.z,angle:legal.angle,sector:legal.sector,reserve:legal.reserve});
    clearTownTreesAt(state,item);
    return item;
  },'The move could not be undone.');
  if(!moved){notice('That spot is no longer clear. Move the building in Design mode.');return;}
  layoutUndo=null;
  village.rebuild(moved.id);
  view.lookAt(moved.x,moved.z + 1.9,true);
  chooseDistrict(moved.sector);
}

function setDialog(html, embedded = false) {
  stopFiddlerTune();
  el('dialog-content').innerHTML = html;
  dialog.classList.toggle('quiz-frame',embedded);
  syncSoundtrack();
  if (!dialog.open) {
    worldSounds.stop();
    wasDesign = design;
    dialog.showModal();
    updateFirstPlay();
  }
}

const wardrobeSections = {headwear:'Hats',outfit:'Tops',bottom:'Bottoms',accessory:'Capes & packs',handheld:'Handhelds',emblem:'Badges'};
let wardrobeSlot='headwear', landmarkFilter='all';
const avatarPictures = Object.fromEntries(Object.entries(import.meta.glob('../assets/settlement/citizen-wardrobe/*.webp',
  {eager:true,query:'?url',import:'default'})).map(([path,url])=>[path.split('/').at(-1).replace('.webp',''),url]));
function goldTabs(tab) {
  return `<nav class="gold-tabs" aria-label="Gold Store sections">
    <button type="button" data-gold-tab="landmarks" aria-pressed="${tab==='landmarks'}">${symbol('home')} Landmarks</button>
    <button type="button" data-gold-tab="avatar" aria-pressed="${tab==='avatar'}">${symbol('family')} My citizen</button>
    ${flowersUnlocked(state)?`<button type="button" data-gold-tab="seeds" aria-pressed="${tab==='seeds'}">${symbol('leaf')} Seeds</button>`:''}
  </nav>`;
}
function bindGoldTabs() {
  for(const button of dialog.querySelectorAll('[data-gold-tab]')){
    button.addEventListener('click',()=>{
      if(avatarPurchasePending||button.getAttribute('aria-pressed')==='true')return;
      const tab=button.dataset.goldTab;
      openGoldStore(tab);
      dialog.querySelector(`[data-gold-tab="${tab}"]`)?.focus();
    });
  }
}
function openGoldStore(tab='landmarks') {
  if (draft||placementPending) return;
  if(tab==='avatar'){openAvatarStore();return;}
  if(tab==='seeds'){openSeedShelf();return;}
  const owned = new Set(state.buildings.map(pose=>pose.kind));
  const pending = new Set(state.unplacedLandmarks);
  const card=([kind,{price,effect}])=>`
    <button class="store-card" type="button" data-store-item="${kind}">
      <img src="${storePictures[kind]}" alt="" width="384" height="288" loading="lazy">
      <strong>${buildings[kind].name}</strong>
      <small>${owned.has(kind) ? 'Placed' : pending.has(kind) ? 'In storage' : `${count(price)} Gold`}</small>
      <span class="store-card-effect">${effect}</span>
    </button>`;
  setDialog(`
    <h2 id="dialog-title">Gold Store</h2>
    ${goldTabs('landmarks')}
    <div class="store-balance">${symbol('coin')} ${count(state.gold)} Gold</div>
    <p class="store-perk-note">Perks begin when placed. Extra perks of the same type add a smaller boost.</p>
    <div class="landmark-filters" role="group" aria-label="Landmark categories">
      ${[{id:'all',label:'All'},...landmarkCategories].map(({id,label})=>`
        <button class="landmark-filter" type="button" data-landmark-filter="${id}" aria-pressed="${id===landmarkFilter}">${label}</button>`).join('')}
    </div>
    ${groupedLandmarks().map(({id,label,icon,items})=>`
      <section class="landmark-group" data-landmark-group="${id}" aria-labelledby="landmark-title-${id}"${landmarkFilter==='all'||id===landmarkFilter?'':' hidden'}>
        <h3 class="landmark-group-title" id="landmark-title-${id}">${symbol(icon)} ${label}</h3>
        <div class="store-list">${items.map(card).join('')}</div>
      </section>`).join('')}`);
  bindGoldTabs();
  const filters=dialog.querySelectorAll('[data-landmark-filter]');
  const groups=dialog.querySelectorAll('[data-landmark-group]');
  for (const button of filters) button.addEventListener('click',()=>{
    landmarkFilter=button.dataset.landmarkFilter;
    for(const filter of filters) filter.setAttribute('aria-pressed',filter===button);
    for(const group of groups) group.hidden=landmarkFilter!=='all'&&group.dataset.landmarkGroup!==landmarkFilter;
  });
  for (const button of dialog.querySelectorAll('[data-store-item]')) {
    button.addEventListener('click',() => openStoreDetail(button.dataset.storeItem,dialog.scrollTop));
  }
}

const flowerRemaining=ms=>ms<=0?'Ready to pluck':ms>3600000?`${Math.ceil(ms/3600000)} h left`:`${Math.max(1,Math.ceil(ms/60000))} min left`;
function openSeedShelf(){
  if(!flowersUnlocked(state))return;
  const g=state.garden,n=g?.seeds.mystery??1,beds=g?.beds??[],now=Date.now();
  setDialog(`
    <h2 id="dialog-title">Gold Store</h2>${goldTabs('seeds')}
    <div class="store-balance">${symbol('coin')} ${count(state.gold)} Gold</div>
    <article class="flower-seed mystery-seed">
      <div class="mystery-heading"><span aria-hidden="true">${symbol('leaf')}</span>
        <div><h3>Mystery Seed</h3><small>${n} owned · A surprise bloom in 24h</small></div></div>
      <div class="mystery-actions">
        <button class="text-btn" type="button" id="buy-mystery-seed" ${state.gold<mysterySeedPrice?'disabled':''}>Buy · ${mysterySeedPrice} Gold</button>
        <button class="primary-btn" type="button" id="plant-mystery-seed" ${n&&beds.length<3&&!design?'':'disabled'}>Plant</button>
      </div>
    </article>
    ${beds.length?`<ul class="flower-beds">${beds.map(b=>{
      const ripe=flowerRipe(b,now),status=ripe?'Ready to pluck':b.x===null?'Needs space':b.plantedAt===null?'Waiting for Fern':flowerRemaining(b.plantedAt+flowerDay-now);
      return `<li><span>${status}</span>
        ${ripe?`<button class="primary-btn" type="button" data-pluck-flower="${b.id}">Pluck</button>`:
        b.x!==null?`<button class="text-btn" type="button" data-find-bed="${b.id}">Watch</button>`:''}</li>`;}).join('')}</ul>`:''}`);
  bindGoldTabs();
  bind('buy-mystery-seed',async()=>{
    if(placementPending)return;
    const button=el('buy-mystery-seed');
    const result=await layoutChange(()=>buyFlowerSeed(state),'Could not save the seed purchase.');
    if(result&&button.isConnected){openSeedShelf();updateStats();}
  });
  for(const b of dialog.querySelectorAll('[data-find-bed]'))b.onclick=()=>{
    const bed=state.garden?.beds.find(p=>p.id===b.dataset.findBed);if(!bed||bed.x===null)return;
    dialog.close();watchFernBed(bed);
  };
  bind('plant-mystery-seed',async()=>{
    if(placementPending||design)return;
    const point=findFernBed(state,p=>village.canReachFernBed(p));
    if(!point){notice('Fern needs a clear spot near the nursery. Your seed is safe.');return;}
    const result=await layoutChange(()=>sowFlower(state,point),'Could not save the planting.');
    if(result){dialog.close();watchFernBed(result);if(!fernFollowing)notice('Seed set aside for Fern.');}
  });
  for(const b of dialog.querySelectorAll('[data-pluck-flower]'))b.onclick=()=>void collectFlower(b.dataset.pluckFlower,true);
}
async function collectFlower(id,redraw=false){
  if(design||placementPending)return;
  const result=await layoutChange(()=>pluckFlower(state,id),'Could not save the flower.');
  if(!result){notice('This bloom cannot be plucked yet, or plant storage is full.');return;}
  notice(result.gold?`Duplicate ${flowers[result.kind].name} sold for ${result.gold} Gold.`:`${flowers[result.kind].name} is in Building Storage → Plants.`);
  if(redraw&&dialog.open)openSeedShelf();
  view.invalidate();updateStats();
}

function openAvatarStore() {
  const profile=restoreAvatar(state.avatar);
  const equipped=profile.equipped;
  const rows=(slot)=>Object.entries(avatarGoods).filter(([,item])=>item.slot===slot).sort(([,a],[,b])=>a.price-b.price).map(([id,item])=>{
    const wearing=equipped[slot]===id,owned=profile.owned.includes(id),affordable=state.gold>=item.price;
    const action=wearing?'Wearing':owned?'Wear':`Buy · ${count(item.price)} Gold`;
    return `<article class="avatar-choice${wearing?' wearing':''}">
      <img class="avatar-item-picture" src="${avatarPictures[id]}" alt="" width="224" height="224" loading="lazy">
      <div><strong>${item.name}</strong><small>${item.effect}</small></div>
      <button class="text-btn avatar-choice-action" type="button" data-avatar-good="${id}"
        aria-label="${wearing?'Wearing':owned?'Wear':'Buy'} ${item.name}${owned || wearing?'':', '+count(item.price)+' Gold'}"${wearing||(!owned&&!affordable)?' disabled':''}>${action}</button>
    </article>`;
  }).join('');
  setDialog(`
    <h2 id="dialog-title">Gold Store</h2>
    ${goldTabs('avatar')}
    <div class="avatar-store-top">
      <span class="store-balance">${symbol('coin')} ${count(state.gold)} Gold</span>
      <button class="text-btn" id="locate-avatar" type="button">${symbol('family')} Find my chieftain</button>
    </div>
    <div class="avatar-name-row"><strong id="avatar-display-name" dir="auto"></strong>
      <button class="text-btn" id="rename-avatar" type="button">Rename</button></div>
    <p class="store-perk-note">Dress your chieftain. They’ll wear your choices when visiting a friend, too.</p>
    <nav class="wardrobe-parts" aria-label="Wardrobe categories">${Object.entries(wardrobeSections).map(([slot,name])=>
      `<button type="button" data-wardrobe-part="${slot}" aria-pressed="${slot===wardrobeSlot}">${name}</button>`).join('')}</nav>
    <section class="avatar-wardrobe" aria-label="${wardrobeSections[wardrobeSlot]}"><div>${rows(wardrobeSlot)}</div></section>`);
  for(const button of dialog.querySelectorAll('[data-wardrobe-part]')){
    button.addEventListener('click',()=>{
      if(avatarPurchasePending||button.dataset.wardrobePart===wardrobeSlot)return;
      wardrobeSlot=button.dataset.wardrobePart;
      openAvatarStore();
      dialog.querySelector(`[data-wardrobe-part="${wardrobeSlot}"]`)?.focus({preventScroll:true});
    });
  }
  bindGoldTabs();
  el('avatar-display-name').textContent=profile.name||'Your chieftain';
  bind('rename-avatar',()=>{if(!avatarPurchasePending)openAvatarRename(profile.name);});
  bind('locate-avatar',()=>{
    if(avatarPurchasePending)return;
    dialog.close();const person=view.playerAvatar();if(person)chooseCitizen(person);
  });
  for(const button of dialog.querySelectorAll('[data-avatar-good]')){
    button.addEventListener('click',()=>{void wearAvatarItem(button);});
  }
}

function openAvatarRename(current,{intro=false}={}){
  setDialog(`
    ${intro ? '' : '<button class="text-btn store-back" id="rename-back" type="button">Back to My citizen</button>'}
    <h2 id="dialog-title">${intro?'Meet your chieftain':'Rename your chieftain'}</h2>
    ${intro ? '<p>Oh, you found me! Can you give me a name?</p>' : ''}
    <form id="avatar-rename-form" class="avatar-rename-form">
      <label for="avatar-name-input">${intro?'My name':'Chieftain name'}</label>
      <input id="avatar-name-input" maxlength="48" dir="auto" autocomplete="off" placeholder="Your chieftain" aria-describedby="avatar-name-help"${intro?' required':''}>
      <small id="avatar-name-help">${intro?'Up to 24 characters. You can change it later in My citizen.':'Up to 24 characters. Leave it blank to use the default name.'}</small>
      <button class="primary-btn" type="submit">Save name</button>
      ${intro ? '<button class="text-btn" id="chief-name-later" type="button">Name me later</button>' : ''}
    </form>`);
  const form=el('avatar-rename-form'),input=el('avatar-name-input');
  const back=()=>{if(intro){dialog.close();return;}openAvatarStore();el('rename-avatar').focus();};
  if(intro)bind('chief-name-later',()=>{if(!avatarPurchasePending)back();});
  else bind('rename-back',()=>{if(!avatarPurchasePending)back();});
  input.value=current;
  if(!intro)input.focus();
  input.addEventListener('input',()=>input.setCustomValidity(''));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(avatarPurchasePending)return;
    const name=normalizeAvatarName(input.value);
    if(name===null || (intro && !name)){
      input.setCustomValidity('Use up to 24 characters: letters, numbers, spaces, apostrophes or hyphens.');
      input.reportValidity();
      return;
    }
    if(name===(state.avatar.name||'')){back();return;}
    avatarPurchasePending=true;
    const submit=form.querySelector('button[type="submit"]');
    submit.disabled=true;
    try {
      await storage.transact(village.snapshot,()=>renameAvatar(state,name));
      if(citizen?.avatarKind==='player')el('citizen-name').textContent=name||citizen.name;
      notice(intro?'Your chieftain has a name!':'Chieftain name saved.');
      if(dialog.open&&form.isConnected)back();
    } catch {
      notice('That name couldn’t be saved.');
    } finally {
      avatarPurchasePending=false;
      submit.disabled=false;
    }
  });
}

async function wearAvatarItem(button){
  if(avatarPurchasePending||button.disabled)return;
  avatarPurchasePending=true;
  const id=button.dataset.avatarGood;
  const controls=[...dialog.querySelectorAll('[data-avatar-good]:not(:disabled)')];
  controls.forEach(control=>{control.disabled=true;});
  try{
    const result=await storage.transact(village.snapshot,()=>chooseAvatarGood(state,id));
    if(!result){notice('Not enough Gold for that item.');return;}
    view.invalidate();updateStats();
    notice(result.purchased?`${avatarGoods[id].name} is ready to wear!`:`Now wearing ${avatarGoods[id].name}.`);
  }catch{
    notice('That outfit change couldn’t be saved.');
  }finally{
    avatarPurchasePending=false;
    if(dialog.open&&button.isConnected){
      const top=dialog.scrollTop, inner=el('dialog-content').scrollTop;
      openAvatarStore();
      dialog.scrollTop=top;el('dialog-content').scrollTop=inner;
      dialog.querySelector('[data-avatar-good]:not(:disabled)')?.focus({preventScroll:true});
    }
  }
}

function openStoreDetail(kind, catalogScroll = 0) {
  const item = goldStore[kind], name = buildings[kind].name;
  const placed = state.buildings.find(pose=>pose.kind === kind);
  const purchased = state.unplacedLandmarks.includes(kind);
  const hasRoom = !placed && storeBuildSites(state,kind,{limit:1}).length > 0;
  const reason = placed ? `Placed in ${buildAreas[placed.sector].name}.`
    : !hasRoom ? 'Make room in a district or on land you own.'
    : purchased ? 'In Building Storage. Place it in a district or on land you own.'
    : state.gold < item.price ? `You have ${count(state.gold)} Gold.` : '';
  setDialog(`
    <button class="text-btn store-back" id="store-back" type="button">Back to store</button>
    <h2 id="dialog-title">${name}</h2>
    <img class="store-detail-picture" src="${storePictures[kind]}" alt="" width="384" height="288">
    <p>${item.effect}</p>
    ${reason ? `<p class="store-status">${reason}</p>` : ''}
    ${placed ? '' : `
      <button class="primary-btn" id="store-action" type="button"${hasRoom && (purchased || state.gold >= item.price) ? '' : ' disabled'}>
        ${symbol(purchased ? 'design' : 'coin')} ${purchased ? 'Place building' : `Buy · ${count(item.price)} Gold`}
      </button>`}`);
  bind('store-back',() => {
    openGoldStore();
    dialog.querySelector(`[data-store-item="${kind}"]`)?.focus({preventScroll:true});
    dialog.scrollTop=catalogScroll;
  });
  el('store-back').focus();
  el('store-action')?.addEventListener('click',() => { void startStoreOrder(kind,purchased,catalogScroll); });
}

async function startStoreOrder(kind,purchased,catalogScroll) {
  const action = el('store-action');
  action.disabled = true;
  try {
    const owned = purchased || await storage.transact(village.snapshot,() => buyStoreItem(state,kind));
    if (el('store-action') !== action || !dialog.open) return;
    const site = owned && storeBuildSites(state,kind,{limit:1})[0];
    if (site) {
      dialog.close();
      setDesign(true);
      startPlacement(site,true);
      return;
    }
  } catch {
    notice('The purchase could not be saved.');
  }
  if (el('store-action') === action && dialog.open) openStoreDetail(kind,catalogScroll);
}

function openDistricts() {
  if (draft||placementPending) return;
  const plots = Object.entries(landPlots).filter(([id])=>state.ownedPlots.includes(id) || canReachPlot(state,id));
  setDialog(`
    <h2 id="dialog-title">Alderbrook districts</h2>
    <div class="district-directory">${Object.entries(sectors).map(([id,spec]) => `
      <button class="district-entry" type="button" data-district="${id}" style="--district:${spec.color}">
        <span class="pin-icon">${symbol(spec.icon)}</span>
        <span><strong>${spec.name}</strong><small>${spec.short}</small></span>
        ${symbol('arrow')}
      </button>`).join('')}</div>
    <h3 class="land-directory-title">Land plots</h3>
    <div class="district-directory" id="land-plot-directory">${plots.map(([id,plot]) => `
      <button class="district-entry" type="button" data-district="${id}" style="--district:${plot.color}">
        <span class="pin-icon">${symbol(state.ownedPlots.includes(id) ? plot.icon : 'plus')}</span>
        <span><strong>${plot.name}</strong><small>${state.ownedPlots.includes(id) ? 'Owned'
          : `${count(plotPrice(state,id))} Gold`}</small></span>
        ${symbol('arrow')}
      </button>`).join('')}</div>`);
  for (const item of dialog.querySelectorAll('[data-district]')) item.addEventListener('click', () => {
    const id = item.dataset.district;
    dialog.close();
    jumpToDistrict(id);
  });
}

function openGuide() {
  state.hasSeenGuide = true;
  void save();
  setDialog(`
    <h2 id="dialog-title">Rowan’s village guide</h2>
    <button id="background-music" class="text-btn guide-music" type="button" aria-pressed="${soundtrack.enabled}" aria-label="Background music">
      ${symbol('music')} <span>Music: ${soundtrack.enabled ? 'On' : 'Off'}</span>
    </button>
    <div class="guide-steps">
      <div>${symbol('bolt')} <span>Tap the ground to wake a district. Tap its icon for resources and challenges.</span></div>
      <div>${symbol('eye')} <span>Tap a citizen to wake them if resting, see what they’re doing and follow them up close.</span></div>
      <div>${symbol('care')} <span>Busy workshops can wear people out. Look for the heart above a citizen who needs rest, and grow Willowrest to help people stay well.</span></div>
      <div>${symbol('shop')} <span>When Coppercross fills its storage, a freight wagon comes automatically if the market is active. Industrial Coppercross uses a train. Tap the crate badge to call a shipment. Gold arrives when the load leaves town.</span></div>
      <div>${symbol('spark')} <span>When a district is ready, take a MiniSTEP challenge and watch the builders reveal a surprise.</span></div>
      <div>${symbol('design')} <span>Open Design mode, tap a building, drag or rotate it, then tap the check mark. Tap Play to resume.</span></div>
      <div>${symbol('arrow')} <span>Visit a friend through the eastern wagon road. Share a private invitation code and explore together.</span></div>
      <div>${symbol('compass')} <span>Drag to pan and pinch to zoom. Open Districts to jump to any part of the village. On desktop, scroll to zoom or right-drag to orbit.</span></div>
    </div>
    <div class="guide-footer"><label>Rowan’s language
      <select id="advisor-language">${Object.entries(languages).map(([id,name]) => `<option value="${id}" ${id === state.language ? 'selected' : ''}>${name}</option>`).join('')}</select>
    </label></div>`);
  bind('background-music',()=>{
    const button = el('background-music');
    soundtrack.setEnabled(!soundtrack.enabled);
    button.setAttribute('aria-pressed', String(soundtrack.enabled));
    button.lastElementChild.textContent = 'Music: ' + (soundtrack.enabled ? 'On' : 'Off');
  });
  el('advisor-language').addEventListener('change', event => {
    state.language = event.target.value;
    void save();
  });
}

function openMilestones() {
  const goals = list => `<ul class="milestone-goals">${list.map(({label,current,target})=>`
      <li><span>${label}</span><strong>${count(Math.min(current,target))} / ${count(target)}</strong>${current >= target ? symbol('check') : ''}</li>`).join('')}</ul>`;
  const industrial=Object.keys(sectors).map(id=>[id,districtIndustrialProgress(state,id)])
    .filter(([,district])=>district.converted>0);
  const districtGoals=industrial.map(([id,{sites,converted}])=>`
    <li><span>${sectors[id].name}</span><strong>${converted} / ${sites.length} rebuilt</strong>${converted===sites.length ? symbol('check') : ''}</li>`).join('');
  const modern = Object.keys(sectors).map(id=>[id,districtModernProgress(state,id)])
    .filter(([,district])=>district.converted>0);
  const toSpace=modern.length ? townSpaceProgress(state) : null;
  const space=toSpace ? Object.keys(sectors).map(id=>[id,districtSpaceProgress(state,id,toSpace)])
    .filter(([,district])=>district.converted>0) : [];
  const spaceGoals=toSpace ? `<h3 class="milestone-next">Space Era</h3>
    ${space.length ? `<ul class="milestone-goals">${space.map(([id,d])=>
      `<li><span>${sectors[id].name}</span><strong>${d.converted} / ${d.sites.length} rebuilt</strong></li>`).join('')}</ul>`
      : goals(toSpace.goals)}` : '';
  const spaceLandmarkGoals=space.length ? `<h3 class="milestone-next">Space discoveries</h3>
    <p>Keep building and learning to uncover two optional landmarks in each district. They aren’t needed to advance.</p>
    ${goals([{label:'Rare Space landmarks built',current:state.buildings.filter(p=>Object.hasOwn(spaceLandmarks,p.kind)).length,target:spaceLandmarkKinds.length}])}` : '';
  const civicProjects=Object.keys(modernDiscoveries);
  const civicCount=state.buildings.filter(pose=>Object.hasOwn(modernDiscoveries,pose.kind)).length;
  const civicGoals=state.buildings.some(pose=>isModernOrLater(pose.era)) ? `
    <h3 class="milestone-next">Civic discoveries</h3>
    <p>As more districts modernise, their usual challenges can uncover special projects. A mature town can discover them without a lucky roll if there’s room to build.</p>
    ${goals([{label:'Special projects built',current:civicCount,target:civicProjects.length}])}`:'';
  const modernGoals = modern.length ? `<h3 class="milestone-next">Modern districts</h3>
    <ul class="milestone-goals">${modern.map(([id,district])=>`
      <li><span>${sectors[id].name}</span><strong>${district.converted
        ? `${district.converted} / ${district.sites.length} rebuilt` : 'Ready'}${district.converted===district.sites.length
        ? symbol('check') : ''}</strong></li>`).join('')}</ul>` : '';
  setDialog(`
    <h2 id="dialog-title">Village milestones</h2>
    <div class="milestone-current">
      <span data-symbol="leaf"></span>
      <div><small>${state.buildings.some(pose=>isModernOrLater(pose.era))?'Modern work underway':'Village growth'}</small><strong>${progress.stage.title}</strong></div>
    </div>
    ${progress.ready ? `
      ${districtGoals ? '<h3 class="milestone-next">Industrial districts</h3><ul class="milestone-goals">'+districtGoals+'</ul>' : ''}
      ${modernGoals}
      ${civicGoals}
      ${spaceGoals}
      ${spaceLandmarkGoals}
      ` : `<h3 class="milestone-next">${progress.next.title}</h3>${goals(progress.goals)}`}`);
  fillSymbols(el('dialog-content'));
}

function openAdvisor() {
  const topic = activeTopic ?? 'welcome';
  advisorPrevious = advise(topic,state.language,advisorPrevious);
  const path=rowanPath(state,selected);
  const chapter=rowanChapterLine(state,selected,advisorPrevious.language);
  const tip=chapter || (path&&rowanPathLine(path,advisorPrevious.language));
  const pathMarkup=tip ? `<p lang="${advisorPrevious.language}" id="rowan-era-hint">${tip}</p>` : '';
  const gardenLink=flowersUnlocked(state)?'<button id="rowan-flowers" type="button" class="text-btn">Fernbank’s Pollinator Walk</button>':'';
  const observed=state.garden?.observed??[];
  const fieldNotes=fernbankSpace(state)?`<details><summary>Pollinator field notes · ${observed.length}</summary>
    ${observed.length?`<ul class="flower-notes">${observed.map(id=>`<li>Pollinator seen at ${flowers[id].name}</li>`).join('')}</ul>`:'<p>Place a flower for the observation station to watch.</p>'}</details>`:'';
  setDialog(`<h2 id="dialog-title">Rowan</h2><p lang="${advisorPrevious.language}">${advisorPrevious.message}</p>${pathMarkup}${gardenLink}${fieldNotes}${topic === 'welcome'
    ? '<button id="rowan-action" class="primary-btn" type="button">Village guide</button>'
    : `<button id="rowan-action" class="primary-btn" type="button">Visit ${sectors[topic].name}</button>`}`);
  el('rowan-flowers')?.addEventListener('click',openSeedShelf);
  bind('rowan-action',() => {
    if (topic === 'welcome') { openGuide(); return; }
    dialog.close();
    jumpToDistrict(topic);
  });
}

function openLesson(sector, firstPlay = false) {
  if (!canUpgrade(state,sector) || design) return;
  const name = sectors[sector].name;
  setDialog(`<h2 id="dialog-title">A challenge for ${name}</h2>
    <p>Pick a subject. MiniSTEP will choose the questions. Choose your language and difficulty when offered.</p>
    <div class="lesson-options">
      <button id="words-lesson" type="button" class="primary-btn">${symbol('guide')} Word games</button>
      <button id="pictures-lesson" type="button" class="primary-btn">${symbol('leaf')} Picture Pal</button>
      <button id="arithmetic-lesson" type="button" class="primary-btn">${symbol('plus')} Arithmetic</button>
    </div>`);
  bind('words-lesson',() => showLesson(sector,'words',firstPlay));
  bind('pictures-lesson',() => showLesson(sector,'pictures',firstPlay));
  bind('arithmetic-lesson',() => showLesson(sector,'arithmetic',firstPlay));
}

function showLesson(sector, category, firstPlay) {
  const activity = chooseLesson(category,state.lessons);
  const { title, url } = launchLesson(activity);
  const frame = document.createElement('iframe');
  frame.title = `MiniSTEP ${title}`;
  frame.allow = 'fullscreen';
  session = { id: crypto.randomUUID(), sector, activity, frame, settling: false, firstPlay };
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
        if(job.type==='blueprint'){
          notice('A new blueprint is safe in Building Storage. Build it when there’s room.',6200);
        } else if (job.type === 'recruitment') {
          progress = forestProgress(state);
          const newcomer = village.people.find(person => person.id === `recruit-${job.sector}`);
          if (newcomer) view.lookAt(newcomer.x,newcomer.z,true);
          notice('Someone new has arrived. Watch the village!',4800);
        } else if (job.type === 'animals') {
          progress = forestProgress(state);
          const animal = animalRewards.find(reward => reward.id === job.discovery);
          const [x,z] = animal.homes[0];
          view.lookAt(x,z,true);
          notice(animal.label,4800);
        } else if (job.type === 'crop') {
          progress=forestProgress(state);
          const field=state.buildings.find(pose=>pose.id===job.field);
          if(field) view.lookAt(field.x,field.z,true);
          notice('New seeds have arrived. Watch the farmers!',4800);
        } else if(job.type==='fishing'){
          progress=forestProgress(state);
          if(village.fishPlan)view.lookAt(village.fishPlan.bank.x,village.fishPlan.bank.z,true);
          notice('New equipment has arrived by the river. Watch the farmers!',4800);
        } else if(job.type==='equipment'){
          progress=forestProgress(state);
          const place=state.buildings.find(p=>p.kind==='joinery');
          if(place)view.lookAt(place.x,place.z,true);
          notice('New equipment has arrived. Watch the joiner!',4800);
        } else if(job.type==='transport'){
          progress=forestProgress(state);
          view.lookAt(44.5,-1.15,true);
          notice('Something new is coming to Coppercross. Watch the next shipment!',4800);
        } else {
          if (request.firstPlay && job.pose) {
            clearCitizen(false);
            clearDistrict();
            view.lookAt(job.pose.x,job.pose.z,true);
          }
          notice('A crew is on the way. Watch what takes shape!', 4800);
        }
      } else el('quiz-status').textContent = 'The district is busy. Your resources are ready for a future challenge.';
    } catch {
      el('quiz-status').textContent = 'Alderbrook could not settle this challenge. Try again when the village is ready.';
    }
  }
}

function coachPoint({ x,z }) {
  const p = view.project(x,z,2.05);
  return p.visible && p.y > 85 && p.y < world.clientHeight - 65 ? p : null;
}

function updateFirstPlay() {
  const stage = firstPlayStage(state);
  const quiet = !design && !dialog.open && !leavingForFamily && !visits?.visiting;
  coachDistrict = quiet && stage === 'quiz'
    ? firstReadyDistrict(Object.keys(sectors),id => canUpgrade(state,id),watchedDistrict) : null;
  coachCart = quiet ? firstShipmentCart(state, coachDistrict) : null;
  if (quiet && stage === 'worker' && !citizen && !selected) {
    const workers = village.people.filter(person => isGuideWorker(person) && person.careSlot == null
      && !village.visual(person).hidden);
    if (!workers.includes(coachWorker) || !coachPoint(coachWorker)) {
      const visible = workers.filter(coachPoint);
      coachWorker = visible.find(person => ['work','till','plant','water','harvest'].includes(person.phase))
        ?? visible[0] ?? workers[0];
    }
  } else coachWorker = null;
  const label = coachDistrict ? 'Try a quiz' : coachCart ? 'Watch the first shipment'
    : coachWorker ? `Follow ${coachWorker.name}` : '';
  if (coachLabel.textContent !== label) coachLabel.textContent = label;
  const icon = coachCart ? 'storage' : 'spark';
  if (coachIcon.dataset.symbol !== icon) {
    coachIcon.dataset.symbol = coachBeacon.dataset.symbol = icon;
    coachIcon.innerHTML = coachBeacon.innerHTML = symbol(icon);
  }
  coach.hidden = !label;
  if (coach.hidden) coachBeacon.hidden = true;
}

function updateStats() {
  updateCitizen();
  const epochLabel = document.querySelector('.epoch-name');
  const epoch = state.buildings.some(pose=>pose.era===spaceEra) ? 'Space Era'
    : state.buildings.some(pose=>isModernOrLater(pose.era)) ? 'Industrial & Modern'
    : state.buildings.some(pose=>isIndustrialOrLater(pose.era) && pose.sector!=='industry') ? 'Industrial Epoch'
    : state.buildings.some(pose=>isIndustrialOrLater(pose.era)) ? 'Industrial Timberworks'
    : state.buildings.some(pose=>pose.era===medievalEra) ? 'Forest & Medieval' : 'Forest Epoch';
  if (epochLabel.textContent!==epoch) epochLabel.textContent=epoch;
  const gold = el('gold'), total = count(state.gold);
  gold.textContent = narrowHud.matches && state.gold >= 10_000 ? compactGold.format(state.gold) : total;
  gold.parentElement.setAttribute('aria-label',`Open village store, ${total} Gold`);
  gold.parentElement.title = `Village store · ${total} Gold`;
  el('day').textContent = `Day ${Math.floor(state.time / tuning.dayLength) + 1}`;
  const night = state.time % tuning.dayLength > tuning.dayLength * .59;
  const dayIcon = el('day-icon'), daySymbol = night ? 'moon' : 'sun';
  if (dayIcon.dataset.symbol !== daySymbol) { dayIcon.dataset.symbol = daySymbol; dayIcon.innerHTML = symbol(daySymbol); }
  el('milestone').textContent = progress.stage.title;
  for (const { id,button,challenge,storageFull } of areaMarkers) {
    if (!challenge) {
      const plot = landPlots[id], owned = state.ownedPlots.includes(id);
      const icon = owned ? plot.icon : 'plus';
      button.hidden = !owned && !canReachPlot(state,id);
      if (button.dataset.symbol !== icon) {
        button.dataset.symbol = icon;
        button.firstElementChild.innerHTML = symbol(icon);
        button.title = owned ? plot.name : `${plot.name} · Land for sale`;
        button.setAttribute('aria-label',button.title);
      }
      continue;
    }
    const eligible = canUpgrade(state,id);
    button.classList.toggle('eligible',eligible);
    challenge.hidden = !eligible || design;
    button.classList.toggle('working',state.jobs.some(job => job.pose.sector === id));
    if (storageFull) {
      const label=railServiceOpen(state)?'Call freight train':'Call cart';
      if (storageFull.title!==label) {
        storageFull.title=label;
        storageFull.setAttribute('aria-label',`${label} to collect goods`);
      }
      storageFull.hidden = design || !collectionReady(state);
    }
  }
  const patients = village.people.filter(person => person.careSlot != null).length;
  if (!design || activeTopic === undefined) activeTopic = adviceTopic(state,patients);
  updateFirstPlay();
  el('advisor').hidden = design || !coach.hidden || !(activeTopic || state.hasSeenGuide || sawTap);
  if (design || !selected || districtInfo.hidden) return;
  if (Object.hasOwn(landPlots,selected)) {
    const action = el('plot-action');
    if (action && !action.dataset.pending) action.disabled = state.gold < Number(action.dataset.price);
    return;
  }
  const district = state.districts[selected], spec = sectors[selected];
  const cost = upgradeCost(state,selected);
  const project = state.jobs.find(job => job.pose.sector === selected);
  const eligible = canUpgrade(state,selected);
  el('district-resource').textContent = count(district.resource);
  if (selected === 'healthcare') {
    el('district-health').textContent = patients === 0 ? 'Everyone is feeling well.' :
      patients === 1 ? 'One neighbour is getting care.' : `${patients} neighbours are getting care.`;
  }
  if (selected === 'commerce') {
    const { stock,cart } = state.trade;
    const rail=railServiceOpen(state);
    const transport=cart?.rail?'freight train':'wagon';
    el('freight-terminal').hidden=!rail;
    const status = !state.trade.staffed ? 'Trade paused while Saffron recovers.'
      : !marketOpen(state) ? 'Trade paused. Tap the market badge to wake Coppercross.'
      : cart?.phase === 'inbound' ? `A ${transport} is on its way.`
      : cart?.phase === 'loading' ? `Loading the ${transport}.`
      : cart?.phase === 'outbound' ? 'The shipment is on its way out.'
      : rail ? 'Collecting goods for the next train.' : 'Collecting goods for the next shipment.';
    el('district-trade').textContent = `${stock.length} of ${marketCapacity(state)} loads stored. ${status}`;
  }
  const activity = Math.floor(district.activity);
  el('activity-bar').setAttribute('aria-valuenow',activity);
  el('activity-bar').firstElementChild.style.width = `${activity}%`;
  el('district-progress').textContent = project ? 'The crew is working on a surprise.' : eligible ? 'This district is ready to grow.'
    : `Next challenge needs ${cost.gold} Gold and ${cost.resource} ${spec.currency}.`;
  el('district-lesson').hidden = !eligible;
}

function updateIncident() {
  const incident = activeTownIncident(state);
  incidentCard.hidden = !incident || design || dialog.open || leavingForFamily || Boolean(visits?.visiting);
  if (incidentCard.hidden) return;
  const {active,spec,recovering} = incident;
  const key = `${active.startedAt}-${recovering}`;
  if (incidentCard.dataset.stage === key) return;
  incidentCard.dataset.stage = key;
  el('incident-title').textContent = spec.title;
  el('incident-message').textContent = recovering ? spec.recovery : spec.message;
  const expense = el('incident-cost');
  const amounts = [];
  if (active.cost.gold > 0) amounts.push(`${count(active.cost.gold)} Gold`);
  if (active.cost.resource > 0) amounts.push(`${count(active.cost.resource)} ${sectors[spec.sector].currency}`);
  expense.hidden = amounts.length === 0;
  expense.textContent = amounts.length ? `Recovery used ${amounts.join(' and ')}` : '';
  el('incident-icon').innerHTML = symbol(spec.icon);
}

async function claimSanta(){
  const visit=activeSantaVisit(state);
  if(santaPending||!visit||visit.claimedAt!=null||design||dialog.open||visits?.visiting||document.hidden||leavingForFamily)return;
  santaPending=true;
  try{
    const result=await storage.transact(village.snapshot,()=>acceptSantaGift(state,visit.startedAt));
    if(result?.full){notice('Your treasury is already full.');return;}
    if(!result?.gold)return;
    view.santaGiftVisual();
    updateStats();
    notice(`Santa left a pouch. +${count(result.gold)} Gold!`);
    if(!worldSounds.play('gift'))chime([523,659,784]);
  }catch{
    notice('That gift could not be saved.');
  }finally{santaPending=false;}
}

let settlingVisit=null;
async function settleVisit(kind,choice=null){
  const visit=activeTownVisit(state);
  if(settlingVisit||!visit||visit.kind!==kind||visit.settledAt!=null)return;
  if(design||dialog.open||visits?.visiting||document.hidden||leavingForFamily)return;
  settlingVisit=visit.startedAt;
  try{
    const result=await storage.transact(village.snapshot,()=>settleTownVisit(state,kind,visit.startedAt,choice));
    if(!result){return;}
    if(result.nothing){notice('The pedlar has nothing worth carrying today.');return;}
    const parts=[];
    if(result.gold>0)parts.push(`${count(result.gold)} Gold`);
    if(result.resource>0)parts.push(`${count(result.resource)} ${sectors[result.district].currency}`);
    if(kind==='dog'){notice('The dog trots along with the crew. The next project here will go quicker.');chime([587,740]);}
    else if(parts.length){notice(`A visit brought ${parts.join(' and ')}!`);chime([523,659,784]);}
    updateStats();
  }catch{
    notice('That visit could not be saved.');
  }finally{settlingVisit=null;}
}
function currentVisitor(){
  if(design||dialog.open||visits?.visiting||leavingForFamily||document.hidden)return null;
  const visit=activeTownVisit(state);
  if(visit&&visit.settledAt==null)return {...visit,lift:1.35};
  const santa=activeSantaVisit(state)?.claimedAt===null?view.santaVisitor():null;
  if(santa)return {kind:'santa',x:santa.x,z:santa.z,lift:2.13};
  const duck=activeDucklingVisit(state)?.helpedAt===null?view.lostDuckling():null;
  return duck?{kind:'duckling',x:duck.x,z:duck.z,lift:1.25}:null;
}

function positionTownVisit(){
  const visitor=currentVisitor();
  townVisitControls.update(visitor?.kind,visitor&&view.project(visitor.x,visitor.z,visitor.lift));
}

function locateTownVisitor(){
  const visitor=currentVisitor();
  if(!visitor)return;
  const moveFocus=document.activeElement===el('locate-town-visitor');
  clearCitizen(false);
  if(selected)clearDistrict();
  view.lookAt(visitor.x,visitor.z,12,1);
  view.render(0);
  positionTownVisit();
  // Moving keyboard focus to an actionable button isn't the same as claiming it.
  if(moveFocus){
    const next=townVisitControls.firstAction(visitor.kind);
    (next&&!next.hidden?next:world).focus({preventScroll:true});
  }
}

let watchingDuckling=null;
function guideDuckling(){
  const visit=activeDucklingVisit(state),person=view.lostDuckling();
  if(!visit||!person||design||dialog.open||visits?.visiting||document.hidden||leavingForFamily)return;
  if(!helpDuckling(state,visit.startedAt))return;
  watchingDuckling=visit.startedAt;
  clearCitizen(false);
  if(selected)clearDistrict();
  view.followCitizen(person);
  const button=el('help-duckling');
  if(document.activeElement===button)world.focus({preventScroll:true});
  button.hidden=true;
  void save();
}

function checkDucklingReunion(){
  const visit=activeDucklingVisit(state),person=view.lostDuckling();
  if(watchingDuckling!=null&&visit?.startedAt!==watchingDuckling)watchingDuckling=null;
  if(watchingDuckling!=null&&person?.reunited){
    watchingDuckling=null;
    notice('The duckling found its family!');
    chime([587,740,880]);
  }
}

let playedFiddlerAt=null;
function actOnTownMoment(kind){
  if(design||dialog.open||visits?.visiting||document.hidden||leavingForFamily)return;
  const event=activeTownMoment(state);
  const actor=kind==='fiddler'?view.travellingFiddler():null;
  if(event?.kind!==kind||(kind==='fiddler'&&!actor))return;
  if(kind==='star'&&!inviteTownMoment(state,kind,event.startedAt))return;
  clearCitizen(false);
  if(selected)clearDistrict();
  const button=el(kind==='fiddler'?'invite-fiddler':'watch-star');
  if(document.activeElement===button)world.focus({preventScroll:true});
  button.hidden=true;
  if(actor){view.followCitizen(actor);return;}
  const index=Math.floor(event.ordinal/2);
  const language=state.language==='mixed'?['en','ms','zh'][(index+Math.floor(index/3))%3]:state.language;
  const fact=shootingStarFact(index,language);
  view.lookToOwlcrest();
  el('owlcrest-fact-title').textContent=fact.title;
  el('owlcrest-fact-copy').textContent=fact.text;
  for(const id of ['owlcrest-fact-title','owlcrest-fact-copy'])el(id).lang=language==='zh'?'zh-Hans':language;
  el('owlcrest-fact').hidden=false;
  void save();
}

function closeSkyNote(focus=false){
  const panel=el('owlcrest-fact');
  if(focus&&panel.contains(document.activeElement))world.focus({preventScroll:true});
  panel.hidden=true;
}

function positionTownMoments(){
  const event=activeTownMoment(state),available=!design&&!dialog.open&&!visits?.visiting&&!leavingForFamily;
  const fiddler=el('invite-fiddler'),star=el('watch-star');
  const actor=event?.kind==='fiddler'?view.travellingFiddler():null;
  const fiddlePoint=actor?view.project(actor.x,actor.z,2.2):null;
  if(available&&fiddlePoint?.visible&&event.invitedAt!=null&&event.startedAt!==playedFiddlerAt
    &&state.time-event.invitedAt<8&&!muted&&audio?.state==='running'){
    playedFiddlerAt=event.startedAt;
    playFiddlerTune();
  }
  fiddler.hidden=!(available&&actor&&!view.fiddlerInFocus());
  star.hidden=!(available&&event?.kind==='star'&&event.invitedAt==null);
  const place=(button,point)=>{
    if(!point?.visible||point.y<143||point.y>world.clientHeight-140||point.x<24||point.x>world.clientWidth-52){
      // An off-screen visitor stays discoverable, but only while here.
      button.style.transform='translate3d(12px, 112px, 0)';
    }else button.style.transform=`translate3d(${Math.round(point.x+9)}px,${Math.round(point.y-39)}px,0)`;
  };
  if(!fiddler.hidden)place(fiddler,fiddlePoint);
  if(!star.hidden)place(star,view.project(owlcrestSky.x,owlcrestSky.z,5));
}

// A short original tune; honor the town's sound setting and use no audio fetches.
let fiddleVoices=[];
function stopFiddlerTune(){
  for(const tone of fiddleVoices){try{tone.stop();}catch{}}
  fiddleVoices=[];
  if (fiddlerPlaying) {
    fiddlerPlaying = false;
    syncSoundtrack();
  }
}
function playFiddlerTune(){
  if(muted||!audio||audio.state!=='running')return;
  stopFiddlerTune();
  fiddlerPlaying = true;
  syncSoundtrack();
  const notes=[392,494,587,659,587,494,440,392,440,494,587,494,440,392,330,392];
  const filter=audio.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=1350;
  filter.connect(audio.destination);
  const start=audio.currentTime+.04;
  notes.forEach((frequency,i)=>{
    const voice=audio.createOscillator(),gain=audio.createGain(),t=start+i*.36;
    voice.type='triangle';voice.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(i%4===0?.079:.056,t+.052);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
    voice.connect(gain).connect(filter);voice.start(t);voice.stop(t+.34);
    fiddleVoices.push(voice);
    if(i===notes.length-1)voice.onended=()=>{
      filter.disconnect();
      if(fiddleVoices.at(-1)!==voice)return;
      fiddleVoices=[];
      fiddlerPlaying = false;
      syncSoundtrack();
    };
  });
}

function viewLabels() {
  visits?.labels();
  checkDucklingReunion();
  positionTownMoments();
  positionTownVisit();
  positionFernLeaf();
  positionEditControls();
  let hint;
  if (!coach.hidden && !design && !dialog.open) {
    if (coachCart && coachCart === firstShipmentCart(state, coachDistrict)) {
      const { x,z } = cartPosition(coachCart);
      hint = coachPoint({ x,z });
    } else if (coachWorker && !citizen && !village.visual(coachWorker).hidden) {
      hint = coachPoint(coachWorker);
    }
  }
  coachBeacon.hidden = !hint;
  if (hint) coachBeacon.style.transform = `translate3d(${Math.round(hint.x)}px,${Math.round(hint.y)}px,0)`;
  for (const { id,holder,button } of areaMarkers) {
    if (button.hidden || (design && (draft || !Object.hasOwn(landPlots,id) || state.ownedPlots.includes(id)))) {
      holder.hidden = true;
      continue;
    }
    const [x,z] = buildAreas[id].badge;
    const p = view.project(x,z,3.25);
    holder.hidden = !p.visible;
    if (!holder.hidden) holder.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0)`;
  }
  village.people.forEach((person,i) => {
    const { sleeping, unwell } = village.visual(person);
    if (!sleeping && !unwell) {
      if (citizenTags[i]) citizenTags[i].hidden = true;
      return;
    }
    const tag = citizenTag(i);
    const kind = unwell ? 'care' : 'sleep';
    if (tag.dataset.kind !== kind) {
      tag.dataset.kind = kind;
      tag.innerHTML = unwell ? symbol('care') : 'Zzz';
    }
    const lift = unwell && person.phase === 'careTravel' ? 2.05 : 1.45;
    const p = view.project(person.x,person.z,lift + Math.sin(state.time * 1.7 + i) * .12);
    tag.hidden = !p.visible;
    if (!tag.hidden) tag.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0)`;
  });
}

function nearFlowerScreen(p,x,y,radius){
  const rect=world.getBoundingClientRect();
  const point=view.project(p.x,p.z,.58);
  return point.visible&&Math.hypot(x-rect.left-point.x,y-rect.top-point.y)<radius;
}
function moveDraftTo(x,y,offset = { x: 0, z: 0 }) {
  if (!draft) return;
  const point = view.groundPoint(x,y);
  adjustDraft({ x: point.x + offset.x, z: point.z + offset.z });
}

async function start() {
  view = await createSettlementView(world,state,village,{onWorldSound:worldSounds.play,onWorldSoundTrack:worldSounds.track});
  view.render(0);
  bind('locate-town-visitor',locateTownVisitor);
  bind('santa-gift',()=>{void claimSanta();});
  bind('help-duckling',guideDuckling);
  bind('invite-fiddler',()=>actOnTownMoment('fiddler'));
  bind('watch-star',()=>actOnTownMoment('star'));
  bind('trade-pedlar',()=>{void settleVisit('pedlar');});
  bind('call-dog',()=>{void settleVisit('dog');});
  bind('open-letter',()=>{void settleVisit('letter');});
  bind('welcome-trader',()=>{void settleVisit('travellers','trader');});
  bind('welcome-gardener',()=>{void settleVisit('travellers','gardener');});
  bind('close-owlcrest-fact',()=>closeSkyNote(true));
  visits=bindVisits({root,view,state,village,dialog,setDialog,notice,getAvatar:()=>avatarLook(state.avatar),
    canAct:()=>!design&&!dialog.open&&!leavingForFamily&&!visits?.visiting&&!document.hidden,
    wakeSector:sector=>{if(energize(state,sector))village.wakeDistrict(sector);},
    wakeCitizen:person=>village.tapCitizen(person),
    onVisit:active=>{syncSoundtrack();if(active){clearCitizen(false);clearDistrict();closeSkyNote();stopFiddlerTune();void syncProfile();}else{view.invalidate();updateStats();}}
  });
  updateStats();
  viewLabels();
  let dragOffset;
  const input = bindWorldInput(world,view,{
    markerLayer,
    manualCamera:stopFernFocus,
    dragDraft(x,y,type) {
      if (!draft || placementPending || !(draft.flowerKind?nearFlowerScreen(draft,x,y,28):view.touchesPreview(x,y))) return false;
      const point = view.groundPoint(x,y);
      dragOffset = { x: draft.x - point.x, z: draft.z - point.z };
      return true;
    },
    placeDraft: (x,y) => moveDraftTo(x,y,dragOffset),
    pan(dx,dy,single) {
      if (citizen && !single) return;
      clearCitizen(false);
      view.cancelEventCamera(false);
      view.pan(dx,dy);
    },
    tap(x,y,type) {
      if(design){
        if(placementPending)return;
        if(draft?.flowerKind){if(!nearFlowerScreen(draft,x,y,16))moveDraftTo(x,y);return;}
        if(draft && view.touchesPreview(x,y))return;
        const flower=!draft&&state.garden?.placed.find(p=>nearFlowerScreen(p,x,y,type==='mouse'?13:18));
        if(flower){startFlowerDraft(flower.kind,flower);return;}
        const hit=view.buildingAt(x,y);
        if(hit && !draftFromStore && !draftFromStorage){
          if(state.jobs.some(job=>job.pose.id===hit.id)){
            notice('This building is still being worked on.');return;
          }
          if(draft?.id===hit.id)return;
          if(draft){cancelDraft(false);notice('Previous unconfirmed move cancelled.');}
          startPlacement(hit,false,false);return;
        }
        if(draft)return moveDraftTo(x,y);
      }
      const bed=!design&&state.garden?.beds.find(p=>p.x!==null&&nearFlowerScreen(p,x,y,type==='mouse'?13:18));
      if(bed){openSeedShelf();return;}
      const person = !design && view.citizenAt(x,y,type !== 'mouse');
      if (person) {
        if(person.avatarKind==='santa'){void claimSanta();return;}
        if(person.avatarKind==='duckling'){guideDuckling();return;}
        if(person.avatarKind==='fiddler'){actOnTownMoment('fiddler');return;}
        chooseCitizen(person);
        if(person.avatarKind==='player' && meetChieftain(state)){
          openAvatarRename('',{intro:true});
          void save();
        }
        return;
      }
      const point = view.groundPoint(x,y);
      const district = sectorAt(point.x,point.z) ?? openReserveLots(state.reserveTiers).find(({bounds:[l,r,t,b]})=>point.x>=l&&point.x<=r&&point.z>=t&&point.z<=b)?.sector;
      if (!district) {
        if (design) {
          const plot = state.ownedPlots.find(id=> {
            const [left,right,top,bottom] = landPlots[id].bounds;
            return point.x >= left && point.x <= right && point.z >= top && point.z <= bottom;
          });
          if (plot) chooseDistrict(plot);
        }
        return;
      }
      if (design) chooseDistrict(district);
      else wakeDistrict(district);
    },
  });

  bind('design',() => setDesign(!design));
  bind('gold-store',openGoldStore);
  bind('village-progress',openMilestones);
  bind('guide',openGuide);
  bind('districts',openDistricts);
  bind('advisor',openAdvisor);
  bind('first-play-action',event => {
    if (coachDistrict) openLesson(coachDistrict,true);
    else if (coachCart && coachCart === firstShipmentCart(state, coachDistrict)) {
      const { x,z } = cartPosition(coachCart);
      clearCitizen(false);
      if (selected) clearDistrict();
      view.lookAt(x,z,true);
    } else if (coachWorker && !village.visual(coachWorker).hidden) {
      chooseCitizen(coachWorker);
      if (event.detail === 0) el('close-citizen').focus();
    }
  });
  bind('first-play-dismiss',() => {
    state.firstPlayGuide = 'done';
    if (state.firstShipmentGuide === true) state.firstShipmentGuide = false;
    updateStats();
    el('guide').focus();
    void save();
  });
  bind('incident-focus',() => {
    const incident = activeTownIncident(state);
    if (!incident || incidentCard.hidden) return;
    clearCitizen(false);
    clearDistrict();
    view.lookAt(incident.site.x,incident.site.z,true);
  });
  bind('close-dialog',() => dialog.close());
  bind('zoom-in',() => {stopFernFocus();view.zoom(.81);});
  bind('zoom-out',() => {stopFernFocus();view.zoom(1.24);});
  bind('close-citizen',() => clearCitizen());
  bind('center-camera',() => {
    clearCitizen(false);
    view.resetCamera();
  });
  bind('hide-hud',() => {
    stopFernFocus();
    root.classList.add('hud-hidden');
    el('show-hud').hidden = false;
    el('show-hud').focus();
  });
  bind('show-hud',() => {
    root.classList.remove('hud-hidden');
    el('show-hud').hidden = true;
    el('hide-hud').focus();
  });
  if (storage.flush) {
    bind('family-link',async event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (leavingForFamily) return;
      leavingForFamily = true;
      syncSoundtrack();
      if (!await syncProfile() && !allowUnsyncedExit) {
        leavingForFamily = false;
        syncSoundtrack();
        allowUnsyncedExit = true;
        notice('This child’s cloud save could not sync. Select Family lodge again to leave.',8500);
        return;
      }
      location.assign('./family.html');
    });
    window.addEventListener('online',() => { void syncProfile(); });
    window.addEventListener('offline',() => renderSaveStatus('offline',lastCloudSavedAt));
  }
  bind('sound',() => {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    muted = !muted;
    if(muted){stopFiddlerTune();worldSounds.stop();}
    if (!muted) void audio.resume().then(() => chime([392,523]));
    el('sound').setAttribute('aria-pressed',String(!muted));
    el('sound').innerHTML = symbol(muted ? 'mute' : 'speaker');
  });
  dialog.addEventListener('close',() => {
    if (session) clearTimeout(session.connection);
    session = null;
    el('dialog-content').replaceChildren();
    dialog.classList.remove('quiz-frame');
    syncSoundtrack();
    if (wasDesign) el('guide').focus();
  });
  window.addEventListener('message',event => { void completeLesson(event); });
  const unlockMusic = event => { if (event.isTrusted && !event.repeat && !event.target?.closest?.('#background-music')) soundtrack.gesture(); };
  document.addEventListener('click', unlockMusic, true);
  document.addEventListener('keydown', unlockMusic);
  document.addEventListener('visibilitychange',() => {
    syncSoundtrack();
    if (document.hidden) {stopFiddlerTune();void syncProfile();}
  });
  window.addEventListener('pagehide',() => { soundtrack.suspend(true); void syncProfile(); });
  window.addEventListener('pageshow',() => { leavingForFamily = allowUnsyncedExit = false; syncSoundtrack(); });
  syncSoundtrack();
  window.addEventListener('keydown',event => {
    if (dialog.open || event.key !== 'Escape') return;
    if(!el('owlcrest-fact').hidden){closeSkyNote(true);return;}
    if(visits?.visiting){visits.stop();return;}
    if (draft) cancelDraft();
    else if (design && storageOpen){storageOpen=false;drawLayout();el('open-building-storage')?.focus();}
    else if (design) setDesign(false);
    else if(fernFocus)stopFernFocus();
    else if (citizen) clearCitizen();
    else {view.cancelEventCamera();clearDistrict();}
  });

  let previous = performance.now(), latestStats = 0, lastSave = state.time, lastGarden=state.time-2;
  function frame(now) {
    const dt = Math.min(.24,Math.max(0,(now - previous) / 1000));
    previous = now;
    if (!document.hidden) {
      const moving = !design && !dialog.open && !leavingForFamily && !visits?.visiting;
      if (moving) {
        const beforeTask = citizen?.phase;
        const plantingBefore=state.garden?.beds.filter(p=>p.plantedAt!==null).length??0;
        village.step(dt);
        if((state.garden?.beds.filter(p=>p.plantedAt!==null).length??0)>plantingBefore){
          notice('Fern watered a new bed. It will bloom in 24 hours.');
          void save();
        }
        if(state.garden&&state.time-lastGarden>1.35){
          lastGarden=state.time;
          if(maintainGarden(state)){view.invalidate();void save();}
        }
        if (firstPlayStage(state) === 'worker' && !root.classList.contains('hud-hidden')
          && watchTask(citizen,beforeTask,dt) && coachPoint(citizen)) {
          state.firstPlayGuide = 'quiz';
          watchedDistrict = citizen.sector;
          void save();
        }
        const goldBefore = state.gold;
        const incidentsBefore = state.incidents;
        const activeBefore = incidentsBefore?.active;
        const nextIncidentBefore = incidentsBefore?.nextAt;
        const cartBefore = state.trade.cart;
        const ridgeBefore=highlandStage(state);
        const completed = stepSettlement(state,dt);
        const ridgeAfter=highlandStage(state);
        if(ridgeBefore!==ridgeAfter){
          if(selected===stonewatch)drawPlotDetails(stonewatch);
          if(ridgeAfter==='grading')notice('Stonewatch crews have started terracing the summit.');
          void save();
        }
        if (finishFirstShipmentGuide(state, cartBefore)) updateFirstPlay();
        const activeAfter = state.incidents?.active;
        const recoveryGold = activeAfter && activeAfter !== activeBefore ? activeAfter.cost.gold : 0;
        const goldEarned = state.gold - goldBefore + recoveryGold;
        if (completed.length) {
          const previous = progress;
          progress = forestProgress(state);
          village.rebuild();
          for (const job of completed) view.reveal(job.pose);
          const [first] = completed;
          const name = buildingName(first.pose);
          let message = completed.length > 1 ? 'The crews have finished their projects!'
            : first.upgrade ? `${name} has been improved!` : `${name} is ready!`;
          if (completed.length===1 && Object.hasOwn(spaceLandmarks,first.pose.kind)){
            message=`Rare discovery: ${name}!`;
          }
          if (completed.some(job=>job.pose.id==='coppercross-market' && job.pose.era===industrialEra)) {
            message='Coppercross rail freight is ready for the next shipment.';
          }
          if (progress.ready && !previous.ready) message = 'Alderbrook has met its Forest milestones.';
          else if (progress.stageIndex > previous.stageIndex) message += ` Alderbrook is now a ${progress.stage.title.toLowerCase()}.`;
          notice(message,4800);
          if (!design && Object.hasOwn(landPlots,selected)) drawPlotDetails(selected);
          chime([440,554,659,880]);
          void save();
        }
        if (goldEarned > 0) {
          if (!completed.length) notice(`Coppercross shipped its goods. +${count(goldEarned)} Gold.`);
          chime([493,659]);
          void save();
        }
        if (activeAfter !== activeBefore || state.incidents?.nextAt !== nextIncidentBefore || state.time - lastSave >= 5) {
          lastSave = state.time;
          void save();
        }
      }
      if(!visits?.visiting){
        input.flush();
        updateFernFocus();
        view.render(moving ? dt : 0,input.active());
        viewLabels();
      }
      if (now - latestStats > 200) {
        latestStats = now;
        updateStats();
        updateIncident();
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  el('loading').hidden = true;
}

if (!storage.unavailable) start().catch(error => {
  console.error(error);
  showMapLoadError('Alderbrook could not load. Check that WebGL is available and reload to try again.', 'load-retry');
});
