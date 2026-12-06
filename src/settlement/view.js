import {createFlowerWorld} from './flower-world.js';
import {createPassingTraffic,trafficPose} from './passing-traffic.js';
import {makePassingVehicle} from './passing-traffic-art.js';
import {footprint} from './layout.js';
import {treeGrowthSeconds,treeModel} from './town-trees.js';
import { openReserveLots, reserveRoads, reserveScenery } from './district-reserves.js';
import {createLandmarkPerformance,landmarkSoundMix} from './landmark-sounds.js';
import {installLocalLaneVisual} from './local-lane-view.js';
import {createHighlandView,ridgeBuilding} from './highland-view.js';
import {activeTownShow,showGroundClear} from './town-shows.js';
import {createTownShowVisual} from './town-show-art.js';
import {createMomentCue,screenSound} from './world-sounds.js';
import {installModernDistrict,installDistrictStation} from './modern-district-view.js';
import {plotRoads,plotRoadScenery} from './plot-roads.js';
import {installEraRoads,pavingScene} from './era-roads.js';
import {meteorFlights} from './town-event-cycle.js';
import {activeModernTownEvent,modernEventGroundClear} from './modern-town-events.js';
import {createModernTownEventVisual} from './modern-town-event-visual.js';
import { constructionMaterial, constructionReleaseTime } from './construction-material.js';
import { activeSantaVisit, santaGiftSeconds } from './santa-visit.js';
import { createSantaVisual } from './santa-visual.js';
import { activeDucklingVisit, ducklingRoute, ducklingPose } from './duckling-visit.js';
import { createDucklingVisual } from './duckling-visual.js';
import {activeTownMoment, fiddlerClearing, fiddlerPose, owlcrestSky} from './town-moments.js';
import {createFiddlerVisual} from './fiddler-visual.js';
import {createShootingStarVisual} from './shooting-star-visual.js';
import {installMedievalSunmeadow,medievalSunmeadowKind,sunmeadowHasMedievalDressing} from './medieval-sunmeadow.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { animalPose, animalRewards, animalRoutes } from './roaming-animals.js';
import { storeLandmark, storeLandmarks } from './store-landmarks.js';
import { occupied } from './simulation.js';
import { createMedievalWardrobe } from './medieval-citizens.js';
import { createTownIncidentScene } from './town-incident-scene.js';
import { medievalDye, styleMedievalModel } from './medieval-appearance.js';
import { eraModel, industrialEra, industrialOpenSite, medievalEra, modernEra, modernSite, spaceSite, spaceLandmark } from './building-eras.js';
import { industrialAssets, installIndustrialSite } from './industrial-view.js';
import { coveredSites, installIndustrialDistrict } from './industrial-district-view.js';
import { createFreightRail, railAssets } from './freight-rail-view.js';
import { assetObject, prepareAsset } from '../view/models.js';
import { createUpgradeAssetLoader } from './upgrade-assets.js';
import { carrotModels, cowWorld, cropStage, pastureOf } from './husbandry.js';
import { smithYard } from './smithing.js';
import { barrowAttached, barrowMoving, barrowLoaded, barrowPose, barrowScale } from './logistics.js';
import { splitBarrowGeometry, gripArm } from './wheelbarrow-rig.js';
import { sawReward, sawAssets, sawStation, sawStroke, sawCutProgress } from './carpentry.js';
import { fishingReward, fishingAssets, fishingWithRod, fishingMotion, waterHeight } from './fishing.js';
import { animations } from './citizens.js';
import { fieldSpots } from './layout.js';
import { pickBuilding, insideFootprint, footprintAnchor } from './design-controls.js';
import { bridgeLane, buildings, buildingFinishes, buildAreas, clamp, freightRail, isPlotShelter, landPlots, orchardTrees, riverAt,
  settlementBounds, tuning, workSites } from './definitions.js';
import { addInstances, addLandscape, elevation, landscapeDecor, onFreightRightOfWay, randomSource } from './landscape.js';
import { cartPosition, trainPosition, freightYard, marketOpen, horseMotion, horsePosition, railServiceOpen } from './trade.js';

import {createPlayerWalker} from './avatar-walker.js';
import {makeAvatarVisual, visitorPose} from './avatar-visual.js';

const modelFiles = import.meta.glob(['../assets/forest/*.glb', '../assets/forest/pickaxe.gltf', '../assets/settlement/*.glb',
  '../assets/upgrades/gardenGazebo.glb', '../assets/upgrades/{openJournal,hayBale,berryBasket}.gltf'],
  { eager: true, query: '?url', import: 'default' });
const URLs = Object.fromEntries(Object.entries(modelFiles).map(([file, url]) => [file.split('/').at(-1).replace(/\.(glb|gltf)$/, ''), url]));
const compactMedia = matchMedia('(max-width: 740px), (pointer: coarse)');
const compact = () => compactMedia.matches;
const walkingHeight = (x,z) => bridgeLane(x,z) ? Math.max(.03,elevation(x,z)) : elevation(x,z);
const districtDressing = {
  industry: { props: ['wood','barrel','flint'], upgrade: 'crate', flag: 'flagYellow' },
  residential: { props: ['flowers','bench','bucket'], upgrade: 'flowers', flag: 'flagRed' },
  agriculture: { props: ['hayBale','sack','bucket'], upgrade: 'sack', flag: 'flagYellow' },
  entertainment: { props: ['mug','bench','flowers'], upgrade: 'mug', flag: 'banner' },
  education: { props: ['bench','openJournal','flowers'], upgrade: 'openJournal', flag: 'flagBlue' },
  commerce: { props: ['crate','barrel','sack'], upgrade: 'crate', flag: 'flagYellow' },
  environment: { props: ['flowers','bucket','berryBasket'], upgrade: 'berryBasket', flag: 'flagGreen' },
  healthcare: { props: ['bench','flowers','berryBasket'], upgrade: 'flowers', flag: 'flagBlue' },
};
const tentPalettes = {
  camp: ['#ffe4cc','#fff0d0','#f3cca9'],
  market: ['#b6ddee','#9ddce5','#abd8f4'],
  festivalTent: ['#f5acb4','#f8c5a1','#f9df9b'],
  storyPavilion: ['#c9a9ed','#d8bbee','#c7bee9'],
  nursery: ['#bfdc99','#b4dca9','#d1e5ad'],
};

export async function createSettlementView(container, state, village, {showPlayerAvatar=true,onWorldSound,onWorldSoundTrack,showReview=false,trafficPreview=null}={}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.domElement.setAttribute('aria-label', '3D view of Alderbrook');
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const sky = new THREE.Color('#b7cfaa');
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 53, 155);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0.1,200);
  const target = new THREE.Vector3(0,0,0.25);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = .18, pitch = .77, span = 38;
  let followed = null, followSpan = null, returnView = null;
  let dirty = true, shadowDirty = true;
  let width = 1, height = 1, pixelRatio = 0;
  const defaultSpan = () => compact() ? 39 : 41;
  function projectViewport() {
    dirty = true;
    const ratio = width / height;
    const size = Math.max(span, (compact() ? 41 : 38) / ratio * span / defaultSpan());
    camera.left = -size * ratio / 2;
    camera.right = -camera.left;
    camera.top = size / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  function resize() {
    const nextWidth = container.clientWidth, nextHeight = container.clientHeight;
    const nextRatio = Math.min(devicePixelRatio,compact() ? 1.12 : 1.5);
    if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height && pixelRatio === nextRatio)) return;
    width = nextWidth;
    height = nextHeight;
    if (pixelRatio !== nextRatio) renderer.setPixelRatio(nextRatio);
    pixelRatio = nextRatio;
    renderer.setSize(width,height,false);
    projectViewport();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  compactMedia.addEventListener('change',() => { resize(); projectViewport(); });
  span = defaultSpan();
  resize();

  const hemi = new THREE.HemisphereLight('#fff4cf','#668157',2.16);
  const sun = new THREE.DirectionalLight('#ffe0a0',2.15);
  sun.target.position.set(14,0,-10);
  sun.position.set(-18,61,18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact() ? 768 : 1536);
  Object.assign(sun.shadow.camera, { left: -82, right: 82, top: 60, bottom: -61, near: 0.5, far: 150 });
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = .055;
  scene.add(sun,sun.target,hemi);
  const water = addLandscape(scene);
  const roads=installEraRoads(scene);
  const decor = landscapeDecor();
  const doorstepLanes=installLocalLaneVisual(scene,decor,elevation,roads);

  const names = new Set([
    ...Object.entries(buildings).filter(([kind,{model}])=>!storeLandmark(kind)?.lazy && !['lanternPost','anvil'].includes(model))
      .map(([,item])=>item.model),
    ...Object.values(storeLandmarks).flatMap(({props})=>props.map(([name])=>name)),
    ...buildingFinishes.flatMap(({flag,accent})=>[flag,accent]),
    ...Object.values(districtDressing).flatMap(({props,upgrade,flag})=>[...props,upgrade,flag]),
    ...decor.map(item => item.name), 'treeSmall','treeLarge','pine','hero','keeper','guardian','workAnimations','tool','pickaxe','shovel',
    'mallet','flint','stump','farmSoil','farmCrop','projectBase','projectFrame','projectWall','scaffold',
    'bucket','mug','flame','rockTall','bridge','tradeWagon','waystone',
  ]);
  const loader = new GLTFLoader();
  const loadUpgradeAsset = createUpgradeAssetLoader(loader);
  const flowersView=createFlowerWorld(scene,state,loader,elevation,()=>{dirty=true;shadowDirty=true;});
  const assets = Object.fromEntries(await Promise.all([...names].map(async name =>
    [name, prepareAsset(await loader.loadAsync(URLs[name]))])));
  const laneScenery=new Map(), staticScenery=[], treeBatches=[];
  function recordSceneryTrees(mesh,objects){
    treeBatches.push({mesh,objects,hidden:new Map()});
  }
  for(const item of decor){
    if(onFreightRightOfWay(item))continue;
    const lanes=plotRoadScenery(item), reserve=reserveScenery(item);
    if(!lanes.length&&!reserve.lots.length&&!reserve.roads.length){staticScenery.push(item);continue;}
    const key=JSON.stringify([lanes,reserve.lots,reserve.roads]);
    if(!laneScenery.has(key))laneScenery.set(key,{lanes,reserve,decor:[],group:new THREE.Group()});
    laneScenery.get(key).decor.push(item);
  }
  addInstances(scene,staticScenery,assets,recordSceneryTrees);
  for(const {group,decor:items} of laneScenery.values()) {
    addInstances(group,items,assets,recordSceneryTrees);scene.add(group);
  }
  let sceneryPlots=null, preparedReserves=null;
  function syncLaneScenery(paused){
    if(!paused||preparedReserves===null)preparedReserves={...state.reserveTiers};
    const key=JSON.stringify([state.ownedPlots,preparedReserves]);
    if(key===sceneryPlots)return false;
    sceneryPlots=key;
    const lanes=new Set(plotRoads(state.ownedPlots).map(([id])=>id));
    const opened=new Set(openReserveLots(preparedReserves).map(lot=>lot.id));
    const routes=new Set(reserveRoads(preparedReserves).map(road=>road.id));
    for(const item of laneScenery.values())item.group.visible=!item.lanes.some(id=>lanes.has(id))
      &&!item.reserve.lots.some(id=>opened.has(id))&&!item.reserve.roads.some(id=>routes.has(id));
    return true;
  }
  const railScenery=new THREE.Group();
  addInstances(railScenery,decor.filter(onFreightRightOfWay),assets);
  scene.add(railScenery);
  const sceneryOccluders = scene.children.filter(item => item.isInstancedMesh && item.castShadow);

  function object(name, size, group, x = 0, z = 0, y = 0, angle = 0) {
    const mesh = assetObject(assets[name],size);
    mesh.position.set(x,y,z);
    mesh.rotation.y = angle;
    group.add(mesh);
    return mesh;
  }
  let treeCoverStamp=-1;
  const zeroTree=new THREE.Matrix4().makeScale(0,0,0);
  const grownTrees=new Map();
  const plantingSoilMaterial=new THREE.MeshStandardMaterial({color:'#86623e',roughness:1,polygonOffset:true,polygonOffsetFactor:-2});
  const plantingSoil=new THREE.Mesh(new THREE.CircleGeometry(.44,12).rotateX(-Math.PI/2),plantingSoilMaterial);
  plantingSoil.receiveShadow=true;plantingSoil.visible=false;scene.add(plantingSoil);
  function renderTownTrees(dt){
    if(treeCoverStamp!==incidentLayout){
      treeCoverStamp=incidentLayout;
      const physical=[...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
      const areas=physical.map(p=>footprint(p,.26));
      for(const {mesh,objects,hidden} of treeBatches){
        let changed=false;
        objects.forEach((item,i)=>{
          const covered=areas.some(box=>Math.abs(box.x-item.x)<8&&Math.abs(box.z-item.z)<8
            && box.axes.every(([x,z],axis)=>Math.abs((item.x-box.x)*x+(item.z-box.z)*z)<=box.half[axis]));
          if(covered&&!hidden.has(i)){
            const original=new THREE.Matrix4();mesh.getMatrixAt(i,original);hidden.set(i,original);mesh.setMatrixAt(i,zeroTree);
            changed=true;
          }else if(!covered&&hidden.has(i)){
            mesh.setMatrixAt(i,hidden.get(i));hidden.delete(i);changed=true;
          }
        });
        if(changed){mesh.instanceMatrix.needsUpdate=true;shadowDirty=true;}
      }
    }
    const keys=new Set();
    for(const tree of state.townTrees??[]){
      const key=tree.x+','+tree.z+','+tree.at;keys.add(key);
      let item=grownTrees.get(key);
      if(!item){item=object(treeModel(tree.shape),2.65,scene,tree.x,tree.z,elevation(tree.x,tree.z),tree.x*1.18);
        grownTrees.set(key,item);item.userData.baseScale=item.scale.x;shadowDirty=true;}
      const fraction=reduceMotion.matches?1:clamp((state.time-tree.at)/treeGrowthSeconds,0,1);
      const scale=item.userData.baseScale*(.29+.71*fraction);
      if(Math.abs(item.scale.x-scale)>.001){item.scale.setScalar(scale);if(dt)shadowDirty=true;}
    }
    for(const [key,item] of grownTrees)if(!keys.has(key)){scene.remove(item);grownTrees.delete(key);shadowDirty=true;}
    const fern=village.people.find(p=>p.id==='fern');
    const spot=fern?.treeSite?.point;
    plantingSoil.visible=Boolean(spot&&['treeDig','treeSet','treeWater'].includes(fern.phase));
    if(plantingSoil.visible){
      const spread=fern.phase==='treeDig'?clamp(fern.elapsed/1.2,.22,1):1;
      plantingSoil.scale.set(spread,1,spread);
      plantingSoil.position.set(spot.x,elevation(spot.x,spot.z)+.032,spot.z);
    }
  }
  const bridge = object('bridge',1,scene);
  const bridgeDeck = new THREE.Group();
  scene.add(bridgeDeck);
  bridgeDeck.add(bridge);
  bridge.rotation.y = Math.PI / 3;
  bridge.scale.setScalar(1);
  const bridgeBounds = new THREE.Box3().setFromObject(bridge,true).getSize(new THREE.Vector3());
  bridgeDeck.scale.set(7.8 / bridgeBounds.x, .94, 2.92 / bridgeBounds.z);
  bridgeDeck.position.set(-25.16,-.94,.72);
  const setPosition = (mesh, pose) => {
    mesh.position.set(pose.x,elevation(pose.x,pose.z),pose.z);
    mesh.rotation.y = pose.angle ?? 0;
  };
  const marketGoods = new THREE.Group();
  const cartGroup = new THREE.Group();
  const cartGoods = new THREE.Group();
  const wagon = object('tradeWagon',3.55,cartGroup);
  scene.add(marketGoods,cartGroup);
  cartGroup.add(cartGoods);
  const wheels = [['WagonWheelLeft',-.872],['WagonWheelRight',.863]].map(([name,x]) => {
    const wheel = wagon.getObjectByName(name);
    const pivot = new THREE.Group();
    pivot.position.set(x,.555,-2.361);
    wheel.parent.add(pivot);
    pivot.add(wheel);
    wheel.position.copy(pivot.position).negate();
    return pivot;
  });
  const carter = makeActor(scene,{ id:'carter',role:'trade',sector:'commerce',model:'keeper',tint:'#f9d6a7',facing:0 },assets);
  const cargoModel = { timber:'wood', stone:'flint', produce:'sack' };
  let railway;

  function syncCargo(group, cargo, aboard, horse = false) {
    const yard = aboard ? null : freightYard(state);
    if (group.userData.horse===horse && group.userData.yard===yard
      && group.children.length === cargo.length && group.children.every((mesh,i)=>mesh.userData.cargo === cargo[i])) return;
    group.userData.horse=horse;
    group.userData.yard=yard;
    group.clear();
    cargo.forEach((item,i) => {
      const column = i % (aboard ? 3 : 6);
      const row = Math.floor(i / (aboard ? 3 : 6));
      const x = aboard ? (column - 1) * .32 : yard.x + (column - 2.5) * .75;
      const z = aboard ? (horse?-.05:.3) - row * .43 : yard.z - .52 - (row % 2) * .57;
      const y = aboard ? .43 + row * .065 : elevation(x,z) + Math.floor(row / 2) * .31
        + (yard===freightRail.stock ? .29 : 0);
      const mesh = object(cargoModel[item],aboard ? .48 : .68,group,x,z,y,aboard ? .14 : i * .61);
      mesh.userData.cargo = item;
    });
    shadowDirty = true;
  }

  const freightCue=createMomentCue();
  function renderTrade(dt) {
    const { stock,cart } = state.trade;
    const railOpen = railServiceOpen(state) || Boolean(cart?.rail);
    const operating = marketOpen(state);
    if (railOpen && !railway) {
      railAssets.forEach(wantExtra);
      if (railAssets.every(name=>extras.has(name))) {
        railway=createFreightRail(scene,extras,object,cargoModel);
        shadowDirty=true;
      }
    }
    if (railway) railway.root.visible=railOpen;
    const showScenery = !railway || !railOpen;
    if (railScenery.visible!==showScenery) {
      railScenery.visible=showScenery;
      shadowDirty=true;
    }
    const crew = railway?.render(cart,state.time,operating);
    syncCargo(marketGoods,stock,false);
    if(dt&&operating&&cart?.phase==='loading'&&!cart.cargo.length){
      const point=cart.rail?trainPosition(cart):cartPosition(cart);
      freightCue(cart,cart.elapsed,.74,()=>worldSound(cart.rail?'train':'wagon',point.x,point.z));
    }
    cartGroup.visible = Boolean(cart && !cart.rail);
    carter.group.visible = cartGroup.visible || Boolean(crew);
    if(state.trade.horseUnlocked && (!railOpen || cart?.horse)) wantExtra('horse');
    if (!cartGroup.visible && horseActor) horseActor.group.visible=false;
    if (!carter.group.visible) return;
    const pose = !cart.rail && cartPosition(cart);
    let horse=false;
    if (pose) {
      setPosition(cartGroup,pose);
      for (const wheel of wheels) wheel.rotation.x = pose.distance / (.55 * wagon.scale.x);
      horse=renderHorse(cart,pose,dt);
      syncCargo(cartGoods,cart.cargo.slice(-12),true,horse);
    }

    const loading = cart.phase === 'loading';
    const beat = cart.elapsed / tuning.trade.loadTime;
    const atStock = loading && beat >= .24 && beat < .68;
    const hasGoods = loading && beat >= .68;
    const offset = loading ? Math.max(0,1 - Math.abs(beat - .45) * 2.22) : 0;
    const lead = horse ? .65 : 1.99;
    const x = crew ? crew.x : loading ? pose.x - .98 - offset * .38 : pose.x + Math.sin(pose.angle) * lead;
    const z = crew ? crew.z : loading ? pose.z - .85 - offset * .88 : pose.z + Math.cos(pose.angle) * lead;
    const angle = crew ? crew.angle : loading ? (hasGoods ? .35 : -2.77) : pose.angle;
    setPosition(carter.group,{x,z,angle});
    if(crew) carter.group.position.y=crew.y;
    else if(horse&&!loading) carter.group.position.y=cartGroup.position.y+.70;
    const motion = horse&&!loading ? 'sit' : !operating || (crew && !loading) ? 'idle' : atStock ? 'pick' : 'walk';
    const action = carter.clips[motion];
    if (action !== carter.running) {
      carter.running?.fadeOut(.1);
      action.reset().fadeIn(.1).play();
      carter.running = action;
    }
    if (atStock) action.setDuration(tuning.trade.loadTime * .44);
    if (motion === 'walk') action.timeScale = loading ? 1 : 1.65;
    const tool = operating && hasGoods ? cargoModel[stock[0]] : null;
    for (const [kind,mesh] of carter.tools) mesh.visible = kind === tool;
    carter.mixer.update(dt);
    if (tool) carter.lockCarry();
  }
  const tree = object('treeLarge',6.75,scene);
  const treeScale = tree.scale.x;
  setPosition(tree, { ...workSites.chop, angle: -.34 });
  const stump = object('stump',1.08,scene);
  setPosition(stump, workSites.chop);
  const ore = object('rockTall',2.35,scene);
  setPosition(ore, { ...workSites.mine, angle: .42 });
  const timber = object('wood',.82,scene);
  const stone = object('flint',.69,scene);
  for (const [x,z,size] of [[-.65,.52,1.1],[.37,-.39,1.38],[-.53,-.64,1.58]]) {
    const { saplings } = workSites;
    const seedling = object('treeSmall',size,scene);
    setPosition(seedling,{ x: saplings.x + x, z: saplings.z + z, angle: x });
  }
  const fire = object('flame',1.55,scene);
  setPosition(fire, workSites.fire);
  const fireGlow = new THREE.PointLight('#ffb54e',11,8,1.7);
  fireGlow.position.set(workSites.fire.x,0.7,workSites.fire.z);
  scene.add(fireGlow);

  const particles = makeParticles(scene);
  let incidentLayout = 0;
  const incidentPlacements = () => occupied(state);
  const houses = new Map(), projects = new Map();
  const extras = new Map(), loadingExtras = new Set(), retryExtras = new Map();
  function wantExtra(name) {
    if (extras.has(name) || loadingExtras.has(name) || (retryExtras.get(name)??0)>performance.now()) return;
    loadingExtras.add(name);
    loadUpgradeAsset(name).then(asset=>{extras.set(name,asset);dirty=true;shadowDirty=true;})
      .catch(error=>{retryExtras.set(name,performance.now()+15000);console.warn('District model unavailable:',name,error);})
      .finally(()=>loadingExtras.delete(name));
  }
  const passingTraffic=showPlayerAvatar ? (trafficPreview??createPassingTraffic()) : null;
  let passingVehicle=null, passingEra=null;
  function syncPassingTraffic(dt,activeDt){
    if(!passingTraffic)return;
    const allow=!reduceMotion.matches;
    const event=passingTraffic.advance(activeDt,state,allow,incidentLayout);
    if(!allow||!event){
      if(passingVehicle?.root.visible){passingVehicle.root.visible=false;shadowDirty=true;}
      return;
    }
    const {era,route,distance,backwards}=event;
    if((era==='forest'||era==='medieval')&&!extras.has('horse')){
      wantExtra('horse');return;
    }
    if(passingEra!==era){
      passingVehicle?.dispose();
      passingVehicle=makePassingVehicle(era,assets,extras.get('horse'));
      passingEra=era;scene.add(passingVehicle.root);shadowDirty=true;
    }
    const {root}=passingVehicle;
    const pose=trafficPose(route,distance,backwards);
    root.visible=true;
    const surface=era==='forest'?.09:era==='medieval'?.14:.155;
    const ground=walkingHeight(pose.x,pose.z);
    root.position.set(pose.x,ground+surface+(era==='space'?.55+Math.sin(distance*1.4)*.055:0),pose.z);
    if(passingVehicle.horse){
      const ahead=trafficPose(route,distance+1.30,backwards);
      const dx=ahead.x-pose.x,dz=ahead.z-pose.z;
      const sin=Math.sin(pose.angle),cos=Math.cos(pose.angle);
      passingVehicle.horse.position.set(dx*cos-dz*sin,
        walkingHeight(ahead.x,ahead.z)-ground,dx*sin+dz*cos);
      passingVehicle.horse.rotation.y=ahead.angle-pose.angle;
    }
    root.rotation.y=pose.angle;
    passingVehicle.fade(pose.envelope);
    passingVehicle.update(distance,Math.min(dt,.12),!allow);
  }
  let spaceArt, loadingSpaceArt, spaceRetry=0;
  function wantSpaceArt(){
    if(spaceArt || loadingSpaceArt || performance.now()<spaceRetry)return;
    loadingSpaceArt=import('./space-art/models.js')
      .then(module=>{spaceArt=module;dirty=true;shadowDirty=true;})
      .catch(error=>{spaceRetry=performance.now()+15000;console.warn('Space district models unavailable:',error);})
      .finally(()=>{loadingSpaceArt=null;});
  }
  if(state.buildings.some(p=>spaceSite(p)||spaceLandmark(p))){
    wantSpaceArt();
    await loadingSpaceArt;
  }
  const dressMedieval = createMedievalWardrobe(assets,extras,wantExtra);
  const renderIncident = createTownIncidentScene(scene,object,index=>makeActor(scene,{
    id:`incident-worker-${index}`, role:index ? 'home' : 'builder', model:index ? 'hero' : 'keeper',
    tint:index ? '#f0c47d' : '#c4dfc4', facing:0,
  },assets),dressMedieval,reduceMotion);
  const carrotsReady=()=>carrotModels.every(name=>extras.has(name));
  function extraObject(name,size,group,x=0,z=0,y=0) {
    const model=assetObject(extras.get(name),size);
    model.position.set(x,y,z);group.add(model);return model;
  }
  function updateCarpentry(){
    if(!state.discoveries.includes(sawReward))return null;
    for(const name of sawAssets)wantExtra(name);
    if(!sawAssets.every(name=>extras.has(name)))return null;
    const joinery=state.buildings.find(p=>p.kind==='joinery');
    const entry=joinery&&houses.get(joinery.id);
    if(!entry)return null;
    if(!entry.carpentry){
      const group=new THREE.Group();
      group.position.set(sawStation.x,sawStation.top,sawStation.z);
      entry.mesh.add(group);
      const rough=extraObject('woodPlank',sawStation.plankSize,group);
      rough.rotation.y=Math.PI/2;
      const cut=extraObject('woodPlankStack',.76,group);
      const stack=extraObject('woodPlankStack',.92,entry.mesh,-1.32,1.48);
      const saw=extraObject('handSaw',sawStation.sawSize,group);
      const asset=extras.get('handSaw');
      const handle=new THREE.Object3D();
      // The original saw handle is at the positive-X end. The blade points
      // toward the bench, across the plank rather than toward the worker.
      handle.position.set(asset.bounds.max.x-asset.center.x-.09,
        asset.size.y*.57,0);
      saw.add(handle);
      const support=new THREE.Object3D();
      support.position.set(-.32,.12,.06);group.add(support);
      saw.rotation.y=-Math.PI/2;
      entry.carpentry={group,rough,cut,saw,handle,support,stack};
    }
    const station=entry.carpentry, worker=village.people.find(p=>p.id==='wren');
    const cutting=worker?.phase==='saw', picking=worker?.phase==='sawPick';
    station.rough.visible=cutting;
    station.cut.visible=picking&&worker.elapsed<.62;
    station.saw.visible=cutting;
    if(cutting){
      const depth=sawCutProgress(worker.elapsed,worker.duration);
      station.saw.position.set(0,.06-depth*.035,.16+sawStroke(worker.elapsed));
    }
    station.group.updateWorldMatrix(true,true);
    return station;
  }
  let fishing=null;
  const fishTip=new THREE.Vector3(), floatPoint=new THREE.Vector3(), handlePoint=new THREE.Vector3();
  function renderFishing(actor,dt,effects){
    const person=actor.person,plan=village.fishPlan;
    if(!fishing || !plan)return;
    const {rig,rod,tip,grip,support,reel,line,float,fish,mixer,barrel}=fishing;
    const active=fishingWithRod.includes(person.phase),packing=person.phase==='fishPack';
    rig.visible=active;line.visible=active;float.visible=active;
    fish.visible=person.phase==='fishReel'||(packing&&person.elapsed<.62);
    barrel.visible=packing&&person.elapsed<.62;
    if(!active&&!packing)return;
    const motion=fishingMotion(person.phase,person.elapsed,person.duration);
    const angle=person.facing, s=Math.sin(angle), c=Math.cos(angle);
    rig.position.set(person.x+s*.42+c*.14,walkingHeight(person.x,person.z)+.87,person.z+c*.42-s*.14);
    rig.rotation.set(0,angle,0);
    rod.rotation.x=motion.pitch;
    reel.rotation.x=motion.reel;
    rig.updateWorldMatrix(true,true);
    tip.getWorldPosition(fishTip);
    floatPoint.set(plan.bank.x+(plan.water.x-plan.bank.x)*motion.reach,
      waterHeight+motion.height,plan.bank.z+(plan.water.z-plan.bank.z)*motion.reach);
    if(active){
      float.position.copy(floatPoint);float.position.y-=.065;
      const coords=line.geometry.getAttribute('position');
      coords.setXYZ(0,fishTip.x,fishTip.y,fishTip.z);
      coords.setXYZ(1,(fishTip.x+floatPoint.x)/2,(fishTip.y+floatPoint.y)/2-.10,(fishTip.z+floatPoint.z)/2);
      coords.setXYZ(2,floatPoint.x,floatPoint.y,floatPoint.z);
      coords.needsUpdate=true;
      grip.getWorldPosition(handlePoint);gripArm(actor.grips[0].slot,actor.grips[0].joints,handlePoint);
      support.getWorldPosition(handlePoint);gripArm(actor.grips[1].slot,actor.grips[1].joints,handlePoint);
    }
    if(fish.visible){
      if(packing){
        fish.position.set(person.x+s*.55,walkingHeight(person.x,person.z)+.35,person.z+c*.55);
      }else fish.position.copy(floatPoint);
      fish.rotation.set(0,angle,Math.sin(person.elapsed*13)*.28);
      mixer.update(dt);
    }
    if(barrel.visible){
      barrel.position.set(person.x+s*.55-c*.28,walkingHeight(person.x,person.z),person.z+c*.55+s*.28);
      barrel.rotation.y=angle;
    }
    const key=`${person.id}-fish-${person.round}-${person.phase}`;
    if(person.phase==='fishReel'){
      effects.add(key);
      if(dt&&!lastEffect.has(key))particles.emit(new THREE.Vector3(plan.water.x,waterHeight+.04,plan.water.z),'#b6efff',9);
    }
  }
  function prepareFishing(){
    if(!state.discoveries.includes(fishingReward))return;
    for(const name of fishingAssets)wantExtra(name);
    if(fishing||!fishingAssets.every(name=>extras.has(name)))return;
    const rig=new THREE.Group();scene.add(rig);
    // Preserve the original rod and reel, replacing only its static hanging
    // line with a dynamic line attached to the authored rod tip.
    const rod=extras.get('fishingRod').scene.clone(true);rod.scale.setScalar(.66);rig.add(rod);
    rod.getObjectByName('fishing_rod_line').visible=false;
    const reel=rod.getObjectByName('fishing_rod_reelhandle');
    const tip=new THREE.Object3D(),grip=new THREE.Object3D(),support=new THREE.Object3D();
    tip.position.set(0,2.1714325,.96443367);
    grip.position.set(0,.08,0);support.position.set(0,.39,.12);
    rod.add(tip,grip,support);
    const line=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),
      new THREE.LineBasicMaterial({color:'#e5dcc0',transparent:true,opacity:.83}));
    line.frustumCulled=false;scene.add(line);
    const float=extraObject('fishingFloat',.19,scene);
    const fish=extraObject('riverFish',.58,scene);
    const mixer=new THREE.AnimationMixer(fish);
    mixer.clipAction(extras.get('riverFish').animations.find(c=>c.name==='Armature|Swim')).play();
    const barrel=extraObject('fishBarrel',.62,scene);
    fishing={rig,rod,tip,grip,support,reel,line,float,fish,mixer,barrel};
  }
  function hideFishing(){
    if(fishing)for(const name of ['rig','line','float','fish','barrel'])fishing[name].visible=false;
  }
  let barrow=null;
  const gripTarget=new THREE.Vector3();
  function renderBarrow(dt){
    const plan=village.barrowPlan;
    if(!plan){if(barrow)barrow.group.visible=false;return;}
    const actor=people.find(a=>a.person.id==='wren');
    if(!actor)return;
    if(!barrow){
      const group=object('wheelbarrow',barrowScale,scene);
      const original=group.getObjectByName('wheelbarrow');
      const {body,rotating,center,radius}=splitBarrowGeometry(original.geometry);
      original.geometry=body;
      const wheel=new THREE.Mesh(rotating,original.material);
      wheel.position.copy(center);wheel.castShadow=true;wheel.receiveShadow=true;
      original.add(wheel);
      // Tilt the whole loaded chassis around the original wheel axle, rather
      // than raising the wheel off the ground when the worker lifts the handles.
      const chassis=new THREE.Group(), holder=original.parent;
      chassis.position.copy(center);
      holder.add(chassis);chassis.add(original);original.position.sub(center);
      const cargo=object('wood',.58/group.scale.x,original,0,-.025,.135,Math.PI/2);
      const handles=[-.079,.079].map(x=>{
        const handle=new THREE.Object3D();
        handle.position.set(x,.154,-.202);original.add(handle);return handle;
      });
      barrow={group,wheel,chassis,cargo,handles,radius:radius*group.scale.x,last:null};
    }
    const person=actor.person, attached=barrowAttached.includes(person.phase);
    const angle=attached?person.facing:plan.start.angle;
    const pose=barrowPose(attached?person:plan.start,angle);
    const {group,wheel,chassis,cargo}=barrow;
    const industrial = state.buildings.some(pose=>pose.id===plan.joineryId && pose.era===industrialEra);
    if (industrial) {
      wantExtra('woodPlankStack');
      if (!barrow.planks && extras.has('woodPlankStack')) {
        barrow.planks = assetObject(extras.get('woodPlankStack'),.65/group.scale.x);
        barrow.planks.position.copy(cargo.position);
        barrow.planks.rotation.copy(cargo.rotation);
        cargo.parent.add(barrow.planks);
      }
    }
    group.visible=true;
    if(barrow.last&&attached&&barrowMoving.includes(person.phase)&&dt){
      const d=Math.hypot(pose.x-barrow.last.x,pose.z-barrow.last.z);
      if(d<1)wheel.rotation.x+=d/barrow.radius;
    }
    const tilt=barrowMoving.includes(person.phase)? .23:0;
    chassis.rotation.x += (tilt-chassis.rotation.x)*(dt?Math.min(1,dt*10):1);
    barrow.last=pose;setPosition(group,pose);
    const loaded=barrowLoaded(person.phase,person.elapsed);
    cargo.visible=loaded && !(industrial && barrow.planks);
    if (barrow.planks) barrow.planks.visible=loaded && industrial;
    group.updateMatrixWorld(true);
  }
  let horseActor=null;
  function renderHorse(cart,pose,dt){
    if(!cart.horse||!extras.has('horse')){
      if(horseActor)horseActor.group.visible=false;
      return false;
    }
    if(!horseActor){
      const asset=extras.get('horse'), group=extraObject('horse',2.55,scene);
      const mixer=new THREE.AnimationMixer(group);
      const actions=Object.fromEntries(['Idle','Walk','Gallop'].map(clip=>
        [clip,mixer.clipAction(asset.animations.find(animation=>animation.name===`AnimalArmature|${clip}`))]));
      horseActor={group,mixer,actions,active:null};
    }
    const {group,mixer,actions}=horseActor;
    group.visible=true;
    setPosition(group,horsePosition(pose));
    const action=actions[horseMotion(cart,marketOpen(state))];
    if(action!==horseActor.active){horseActor.active?.fadeOut(.15);action.reset().fadeIn(.15).play();horseActor.active=action;}
    mixer.update(dt);
    return true;
  }
  let cowActor=null;
  function renderCow(dt) {
    const pasture=pastureOf(state), cow=state.cow;
    if(!pasture||!cow)return;
    wantExtra('cow');wantExtra('hayBale');
    if(!extras.has('cow'))return;
    if(!cowActor){
      const asset=extras.get('cow');
      const group=extraObject('cow',2.25,scene);
      const mixer=new THREE.AnimationMixer(group);
      const actions=Object.fromEntries(Object.entries({idle:'Idle',walk:'Walk',eat:'Eating'}).map(([key,clip])=>
        [key,mixer.clipAction(asset.animations.find(animation=>animation.name===`AnimalArmature|${clip}`))]));
      cowActor={group,mixer,actions,active:null};
    }
    const {group,mixer,actions}=cowActor;
    const pose=cowWorld(pasture,cow);
    setPosition(group,pose);
    const action=actions[cow.phase];
    if(action!==cowActor.active){cowActor.active?.fadeOut(.18);action.reset().fadeIn(.18).play();cowActor.active=action;}
    mixer.update(dt);
    const entry=houses.get(pasture.id);
    if(entry && !entry.hay && extras.has('hayBale')) entry.hay=extraObject('hayBale',.75,entry.mesh,1.65,1.75,.03);
  }
  const roaming = new Map();
  let animalLayout;
  function renderRoamingAnimals(dt) {
    const unlocked = animalRewards.filter(reward => state.discoveries.includes(reward.id));
    if (!unlocked.length && !roaming.size) return;
    const layout = occupied(state);
    const layoutKey = JSON.stringify([layout.map(({id,kind,x,z,angle})=>[id,kind,x,z,angle]),state.ownedPlots]);
    const changed = layoutKey !== animalLayout;
    animalLayout = layoutKey;
    for (const [id,habitat] of roaming) {
      if (unlocked.some(reward => reward.id === id)) continue;
      for (const {group,mixer} of habitat.actors) {
        mixer.stopAllAction();
        scene.remove(group);
      }
      roaming.delete(id);
      shadowDirty = true;
    }
    for (const reward of unlocked) {
      wantExtra(reward.model);
      const asset = extras.get(reward.model);
      if (!asset) continue;
      let habitat = roaming.get(reward.id);
      if (!habitat || changed) {
        habitat = { routes:animalRoutes(reward,layout,state.ownedPlots), actors:habitat?.actors ?? [] };
        roaming.set(reward.id,habitat);
      }
      for (let i=0; i<habitat.routes.length; i++) {
        if (habitat.actors[i]) continue;
        const group = extraObject(reward.model,reward.size,scene);
        const mixer = new THREE.AnimationMixer(group);
        const actions = new Map(asset.animations.filter(clip => ['Idle','Walk',reward.browse].includes(clip.name.split('|').at(-1)))
          .map(clip => [clip.name.split('|').at(-1),mixer.clipAction(clip)]));
        habitat.actors[i] = {group,mixer,actions,active:null};
      }
      habitat.actors.forEach((actor,index) => {
        const route = habitat.routes[index];
        actor.group.visible = Boolean(route);
        if (!route) return;
        const pose = animalPose(reward,route,state.time,index);
        setPosition(actor.group,pose);
        const action = actor.actions.get(pose.clip);
        if (actor.active !== action) {
          actor.active?.fadeOut(.2);
          action.reset().fadeIn(.2).play();
          actor.active = action;
        }
        actor.mixer.update(dt);
      });
    }
  }

  function removeOwned(group) {
    scene.remove(group);
    const materials = new Set();
    group.traverse(node => {
      if (node.userData.ownsGeometry) {
        if(node.isInstancedMesh)node.dispose();
        node.geometry.dispose();
      }
      if (node.userData.ownsMaterial) {
        for (const material of [node.material].flat()) materials.add(material);
      }
    });
    for (const material of materials) material.dispose();
  }

  const soilMaterial = new THREE.MeshStandardMaterial({color:'#9e7044', roughness: .96});
  function addField(group, pose, withCrops = true) {
    const { width, depth } = buildings[pose.kind];
    const w = width * .455, d = depth * .435;
    const bed = new THREE.Shape();
    for (const [i,[x,z]] of [[-w,-d+.3],[-w+.4,-d],[w-.35,-d],[w,-d+.33],[w-.09,d-.28],[w-.47,d],
      [-w+.43,d],[-w,d-.35]].entries()) {
      if (i) bed.lineTo(x,z);
      else bed.moveTo(x,z);
    }
    const patch = new THREE.Mesh(new THREE.ShapeGeometry(bed).rotateX(-Math.PI / 2),soilMaterial);
    patch.position.y = .032;
    patch.receiveShadow = true;
    patch.userData.ownsGeometry = true;
    group.add(patch);
    return fieldSpots(pose).map(({ plant: pos }) => {
      const { size } = buildings[pose.kind];
      const dx = pos.x - pose.x, dz = pos.z - pose.z;
      const x = dx * Math.cos(pose.angle) - dz * Math.sin(pose.angle);
      const z = dx * Math.sin(pose.angle) + dz * Math.cos(pose.angle);
      object('farmSoil', size, group, x, z, .024);
      const mesh = withCrops ? object('farmCrop', size, group, x, z, .04) : null;
      if (mesh) mesh.scale.y *= 1.28;
      return { mesh, scale: mesh?.scale.y ?? 1, x, z, size };
    });
  }
  function plantOrchard(group,growth) {
    orchardTrees.forEach(([x,z],i) => {
      object('farmSoil',1.52,group,x,z,.014);
      if (growth > 0) object('treeSmall',growth * (2.16 + i % 3 * .27),group,x,z,.035,i * 1.72);
    });
  }

  function tintTent(group,color) {
    const tint = new THREE.Color(color);
    group.traverse(node => {
      if (!node.isMesh || !/tent/.test(node.name)) return;
      if (!node.userData.ownsMaterial) node.material = node.material.clone();
      node.material.color.multiply(tint);
      node.userData.ownsMaterial = true;
    });
  }

  function storeMesh(pose, display, group) {
    const mesh = new THREE.Group();
    group.add(mesh);
    const { model,size,lazy,props,extraProps = [],glow,clip } = display;
    if (lazy) wantExtra(model);
    const waiting = lazy && !extras.has(model) ? [model] : [];
    const structure = waiting.length ? null : lazy ? extraObject(model,size,mesh) : object(model,size,mesh);
    for (const [name,maximum,x,z,y,angle] of props) object(name,maximum,mesh,x,z,y,angle);
    for (const [name,maximum,x,z,y,angle] of extraProps) {
      if (extras.has(name)) extraObject(name,maximum,mesh,x,z,y).rotation.y = angle;
    }
    let animate;
    const movingClip = structure && clip && extras.get(model)?.animations.find(animation=>animation.name===clip);
    if (movingClip) {
      const mixer = new THREE.AnimationMixer(structure);
      const action = mixer.clipAction(movingClip);
      const isOrgan=pose.kind==='bellowsOrgan';
      const pump=isOrgan ? landmarkPerformance(mesh,pose.id,'organPuff',28,()=>{
        if(!reduceMotion.matches)action.reset().play();
      }) : null;
      if(isOrgan)action.setLoop(THREE.LoopOnce,1);
      animate = dt => {
        pump?.(dt);
        if (reduceMotion.matches) {
          if (action.isRunning()) action.stop();
          return;
        }
        if (dt > 0) {
          if (!isOrgan&&!action.isRunning()) action.play();
          if (action.isRunning()) mixer.update(dt);
        }
      };
    }
    if (structure && pose.kind === 'dancingHen') {
      structure.position.y = .29;
      const mixer = new THREE.AnimationMixer(structure);
      const actions = ['Dance','Idle'].map(name =>
        mixer.clipAction(extras.get(model).animations.find(clip=>clip.name.endsWith(`|${name}`))));
      let active;
      animate = (dt,time) => {
        const action = actions[time % 13 < 5 ? 0 : 1];
        if (action !== active) {
          active?.fadeOut(.2);
          active = action.reset().fadeIn(.2).play();
        }
        mixer.update(dt);
      };
    }
    if (structure && pose.kind === 'greatBell') {
      // Hang the bell from its crown, not from the floor of its display base.
      const height=extras.get(model).size.y*structure.scale.y;
      const crown=.40+height*.90;
      const pivot=new THREE.Group();
      pivot.position.y=crown;
      mesh.add(pivot);pivot.add(structure);
      structure.position.y=.40-crown;
      const oak=new THREE.MeshStandardMaterial({color:'#725140',roughness:.85});
      const cap=oak.clone();cap.color.set('#b68552');
      for(const [x,y,w,h,d,mat] of [
        [-1.50,crown*.51,.17,crown+.16,.19,oak],[1.50,crown*.51,.17,crown+.16,.19,oak],
        [0,crown+.09,3.25,.20,.24,cap],
      ]){
        const member=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat.clone());
        member.position.set(x,y,-.06); member.castShadow=member.receiveShadow=true;
        member.userData.ownsGeometry=true;member.userData.ownsMaterial=true;
        mesh.add(member);
      }
      oak.dispose();cap.dispose();
      let ringing=Infinity;
      const ring=landmarkPerformance(mesh,pose.id,'doorbellKnock',34,()=>{ringing=0;});
      animate = dt => {
        ring(dt);
        ringing+=dt;
        pivot.rotation.z=reduceMotion.matches||ringing>=2 ? 0 :
          .24*Math.sin(ringing*8.8)*Math.exp(-ringing*2);
      };
    }
    if (structure && pose.kind === 'giantJournal') structure.position.y = .36;
    if (structure && pose.kind === 'prizeCarrot') {
      structure.position.y = .28;
      structure.rotation.set(.18,.46,.3);
    }
    if (structure && pose.kind === 'runawayBarrow') {
      structure.rotation.y = -.38;
      structure.rotation.z = -.16;
    }
    if (structure && ['paradePony','silverStag'].includes(pose.kind)) {
      const brass = pose.kind === 'paradePony';
      structure.position.y = .74;
      const paint = new THREE.MeshStandardMaterial({color:brass?'#f4b34c':'#b1c8df',metalness:.48,roughness:.38});
      structure.traverse(node => {
        if (!node.isMesh) return;
        node.material = paint;
        node.userData.ownsMaterial = true;
      });
      if (brass) animate = (_dt,time) => { structure.rotation.y = time * .37; };
    }
    if (structure && pose.kind === 'skyFish') {
      const mixer = new THREE.AnimationMixer(structure);
      const swim = extras.get(model).animations.find(clip=>/swim/i.test(clip.name));
      if (swim) mixer.clipAction(swim).play();
      animate = (dt,time) => {
        structure.position.set(.48*Math.sin(time*.85),1.83+.21*Math.sin(time*1.75),0);
        structure.rotation.y = Math.PI/2 + .37*Math.cos(time*.85);
        mixer.update(dt);
      };
    }
    if (structure && ['festivalBeacon','enchantedCauldron'].includes(pose.kind)) {
      const isFire = pose.kind === 'festivalBeacon';
      const color = isFire ? '#ff9a47' : '#90bb44';
      const glowMaterial = new THREE.MeshStandardMaterial({color,emissive:color,roughness:.82});
      structure.traverse(node => {
        if (!node.isMesh) return;
        const name = isFire ? 'Fire' : 'Soup';
        const replace = material => material.name === name ? glowMaterial : material;
        const materials = [node.material].flat();
        if (!materials.some(material=>material.name === name)) return;
        // The other slots in a multi-material mesh are shared by lazy assets.
        node.material = Array.isArray(node.material)
          ? materials.map(material => material.name === name ? glowMaterial : material.clone())
          : replace(node.material);
        node.userData.ownsMaterial = true;
      });
      animate = (_dt,time) => { glowMaterial.emissiveIntensity = isFire ? .44 + .15*Math.sin(time*8.2) : .18; };
    }
    let light;
    if (structure && pose.kind === 'stargazingGazebo') styleMedievalModel(structure,'#7867b3');
    const glowColor = glow ?? (pose.kind === 'stargazingGazebo' ? '#ffc686' : null);
    if (structure && glowColor) {
      light = new THREE.PointLight(glowColor,0,5.5,2);
      light.position.set(0,1.28,0);
      mesh.add(light);
    }
    if (pose.kind === 'jesterCorner') {
      const performer = makeActor(mesh,{id:'merriweather',model:'keeper',role:'performer',
        source:'goldStore',tint:'#f5aadc',facing:.12},assets);
      performer.group.position.set(0,.80,-.14);
      let active;
      animate = (dt,time) => {
        const action = time % 15 < 5 ? performer.clips.cheer : performer.clips.idle;
        if (action !== active) {
          active?.fadeOut(.2);
          active = action.reset().fadeIn(.2).play();
        }
        performer.mixer.update(dt);
      };
    }
    setPosition(mesh,pose);
    return { mesh,structure,level:pose.level,era:pose.era,windows:[],waiting,light,animate };
  }

  let sunmeadowMedieval=sunmeadowHasMedievalDressing(state.buildings);
  function buildingMesh(pose, group = scene) {
    const display = storeLandmark(pose.kind);
    if (display) return storeMesh(pose,display,group);
    const { model, size, style, width, depth } = buildings[pose.kind];
    const mesh = new THREE.Group();
    group.add(mesh);
    if(style==='ridgeStation'||style==='ridgeAnnex'){
      ridgeBuilding(pose,mesh,object);setPosition(mesh,pose);
      return {mesh,structure:mesh,crops:null,level:pose.level,era:pose.era,windows:[],waiting:[]};
    }
    const crops = style === 'field' ? addField(mesh, pose) : null;
    const isSpace=spaceSite(pose)||spaceLandmark(pose);
    if(isSpace && spaceArt){
      const work=installDistrictStation(pose,mesh,village.people,village.visual,true);
      const modelMotion=spaceArt.installSpaceBuilding(pose,mesh);
      if (pose.kind==='orchard') plantOrchard(mesh,1);
      let light=null, ore=null;
      if (pose.kind==='lanternPost') {
        light=new THREE.PointLight('#ffe2a3',0,6,2);
        light.position.set(0,1.69,0);
        mesh.add(light);
      }
      if(pose.kind==='smithYard')ore=object('flint',.28,mesh,0,0,.32);
      setPosition(mesh,pose);
      return {mesh,crops,animate:dt=>{modelMotion(reduceMotion.matches?0:dt);work(dt);},light,ore,level:pose.level,era:pose.era,windows:[],waiting:[]};
    }
    const pendingSpace=!!isSpace;
    if(pendingSpace)wantSpaceArt();
    if(modernSite(pose) || pendingSpace){
      let animate=installModernDistrict(pose,mesh,object,village.people,village.visual);
      const waiting=pose.kind==='joinery'
        ? ['industrial/roller','woodPlankStack'].filter(asset=>!extras.has(asset)) : [];
      waiting.forEach(wantExtra);
      if (pose.kind==='joinery' && !waiting.length) {
        const machinery=installIndustrialSite(pose,mesh,{
          extras,object,modern:true,
          workerAtMill:id=>village.people.find(person=>person.id==='wren' && person.placeId===id),
          frontOpen:village.millFrontOpen,dust:point=>particles.emit(point,'#e8bb76',4),
        });
        animate=machinery.animate;
      }
      if (pose.kind==='orchard') plantOrchard(mesh,1);
      let light=null, ore=null;
      if (pose.kind==='lanternPost') {
        light=new THREE.PointLight('#ffe2a3',0,6,2);
        light.position.set(0,1.77,.38);
        mesh.add(light);
      }
      if (pose.kind==='smithYard') ore=object('flint',.28,mesh,0,0,.51);
      setPosition(mesh,pose);
      return {mesh,crops,animate,light,ore,level:pose.level,era:pose.era,windows:[],waiting,pendingSpace};
    }
    const orchard = style === 'orchard';
    const pasture=pose.kind==='pasture';
    const farmDressing=medievalSunmeadowKind(pose,sunmeadowMedieval);
    const lamp=pose.kind==='lanternPost';
    const smith=pose.kind==='smithYard';
    let light=null, ore=null;
    const industrial = pose.era === industrialEra;
    const openIndustrial = industrialOpenSite(pose);
    const replacesStructure = coveredSites.has(openIndustrial);
    const required = industrial ? industrialAssets(pose) : [];
    required.forEach(wantExtra);
    const industryWaiting = required.filter(asset=>!extras.has(asset));
    if (industrial && pose.kind==='joinery' && !industryWaiting.length) {
      const mill = installIndustrialSite(pose,mesh,{
        extras,object,workerAtMill:id=>village.people.find(person=>person.id==='wren' && person.placeId===id),
        frontOpen:village.millFrontOpen,
        dust:point=>particles.emit(point,'#e8bb76',4),
      });
      setPosition(mesh,pose);
      return {mesh,...mill,level:pose.level,era:pose.era,windows:[],waiting:[]};
    }
    const eraAsset = openIndustrial ? null
      : industryWaiting.length ? eraModel({...pose,era:medievalEra}) : eraModel(pose);
    const pendingAsset = eraAsset ?? (lamp && !industrial ? 'lanternPost' : smith ? 'anvil' : null);
    if(pendingAsset)wantExtra(pendingAsset);
    const eraStructure = eraAsset && eraAsset !== 'stonePath' && extras.get(eraAsset);
    const entranceAsset = eraAsset && pose.kind === 'studyTower' && (!industrial || industryWaiting.length) ? 'medieval/Door' : null;
    if (entranceAsset) wantExtra(entranceAsset);
    let structure = null, windows = [];
    if (eraStructure) {
      const scale = Math.min(width * .97 / eraStructure.size.x, depth * .97 / eraStructure.size.z);
      const fittedSize = scale * Math.max(eraStructure.size.x,eraStructure.size.y,eraStructure.size.z);
      structure = extraObject(eraAsset,Math.min(size,fittedSize),mesh);
      if (!industrial || industryWaiting.length) windows = styleMedievalModel(structure,medievalDye(pose));
      if (entranceAsset && extras.has(entranceAsset)) {
        const front = eraStructure.size.z * structure.scale.x * .44;
        extraObject(entranceAsset,1.22,mesh,0,front,.04);
      }
    } else if (!replacesStructure && !crops && !orchard && !pasture && !lamp && !smith) {
      structure = object(model,size,mesh);
    }
    if (eraAsset) {
      wantExtra('stonePath');
      if (extras.has('stonePath')) extraObject('stonePath',Math.min(1.85,width * .42),mesh,0,depth * .38,.025);
      const districtFrontage = {
        industry:['wood','barrel'], residential:['flowers','flowers'], agriculture:['hayBale','sack'],
        entertainment:['mug','flowers'], education:['openJournal','crate'], commerce:['crate','sack'],
        environment:['berryBasket','bucket'], healthcare:['flowers','bucket'],
      }[pose.sector];
      const frontage = industrial ? ({
        mine:['flint','crate'], forge:['flint','bucket'], brassForge:['barrel','bucket'],
        workshop:['crate','bucket'], sawmill:['wood','crate'],
      }[pose.kind] ?? districtFrontage) : districtFrontage;
      object(frontage[0],.82,mesh,-width*.39,depth*.35,.04);
      object(frontage[1],.72,mesh,width*.39,depth*.35,.04);
      object(districtDressing[pose.sector].flag,2.1,mesh,width*.4,-depth*.27,.02,.2);
    }
    if(smith && extras.has('anvil')){
      const anvil=extraObject('anvil',size,mesh);
      anvil.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(anvil);
      const top=box.max.y;
      ore=object('flint',.28,mesh,0,0,top-.025);
      object('crate',.6,mesh,-1.12,-.65);
      object('wood',.58,mesh,1.05,-.65);
      object('flagYellow',1.48,mesh,-1.2,-1.1);
    }
    if(lamp && !industrial && extras.has('lanternPost')){
      const post=extraObject('lanternPost',size,mesh);
      mesh.updateMatrixWorld(true);
      const shade=post.getObjectByName('post_lantern_lantern');
      const center=new THREE.Box3().setFromObject(shade??post).getCenter(new THREE.Vector3());
      light=new THREE.PointLight('#ffc878',0,6,2);
      light.position.copy(mesh.worldToLocal(center));
      mesh.add(light);
    }
    if(pasture && !industrial && !farmDressing){
      object('fence',width,mesh,0,-depth/2,0);
      object('fence',depth,mesh,-width/2,0,0,Math.PI/2);
      object('fence',depth,mesh,width/2,0,0,Math.PI/2);
      // A broad gap at the front leaves a visible approach for the caretaker.
      object('fence',width*.33,mesh,-width*.33,depth/2,0);
      object('fence',width*.33,mesh,width*.33,depth/2,0);
    }
    if(farmDressing)installMedievalSunmeadow(pose,mesh,farmDressing,object);
    if (orchard) plantOrchard(mesh,1);
    if (pose.id === 'green' && !industrial) {
      object('crate', .7, mesh, 1.7,1.1);
      object('flowers', .9, mesh, -1.7,1.1);
      addBunting(mesh);
    }
    if (!industrial && ['festivalTent','market','tradeStall','greenMarket','storyPavilion','exchange'].includes(pose.kind)) addBunting(mesh);
    if (pose.kind === 'market' && !industrial) {
      if (!eraStructure) {
        structure.scale.y *= .79;
        structure.scale.z *= .78;
      }
      object('bench',1.65,mesh,0,-.65);
      object('fence',2.55,mesh,0,-1.56);
      object('mug',.31,mesh,-.38,-.64,.48);
      object('mug',.28,mesh,.38,-.64,.48);
      object('sack',.45,mesh,1.28,.96);
    }
    if (pose.kind === 'readingRoom') {
      object('bench',1.2,mesh,-1.52,1.7);
      object('openJournal',.62,mesh,-1.52,1.7,.42);
    }
    if (pose.kind === 'nursery') {
      object('bucket',.6,mesh,-1.6,1.2);
      object('flowers',.82,mesh,1.4,1.5);
    }
    if (pose.kind === 'sawmill') {
      object('wood',1.42,mesh,-1.56,1.45,0,.35);
      object('wood',1.18,mesh,1.64,1.12,0,-.26);
    }
    if (pose.kind === 'joinery') {
      object('bench',1.48,mesh,1.34,2.03);
      object('wood',.97,mesh,-1.43,1.75);
    }
    if (pose.kind === 'granary') {
      object('sack',.82,mesh,-1.57,2.01);
      object('barrel',.91,mesh,-2.03,1.61);
    }
    if (pose.kind === 'storyPavilion' && !industrial) {
      object('flowers',.94,mesh,1.8,1.3);
      object('bench',1.52,mesh,-1.62,1.25);
      object('flagBlue',2.1,mesh,1.8,-1.12);
    }
    if (pose.kind === 'exchange') object('crate',.83,mesh,1.7,1.24);
    if (pose.kind === 'clinic') {
      object('flagBlue',2.2,mesh,2.08,1.55,.02,-.2);
      object('flowers',1.06,mesh,-1.95,1.65);
      object('bench',1.32,mesh,1.56,1.82);
    }
    if (pose.kind === 'apothecary') {
      object('barrel',.62,mesh,1.7,1.18);
      object('flowers',.96,mesh,-1.78,1.43);
    }
    if (pose.kind === 'restGarden') {
      object('bench',1.3,mesh,-1.48,1.65);
      object('flowers',.92,mesh,1.45,1.63);
      object('flowers',.76,mesh,1.45,-1.6);
    }
    if (isPlotShelter(pose)) {
      tintTent(structure,pose.kind === 'beachPavilion' ? '#72efff' : '#d7e6a9');
      addBunting(mesh);
      object('bench',1.45,mesh,-1.62,1.55);
      object('barrel',.72,mesh,1.45,1.45);
    }
    if (pose.kind === 'trailStone') {
      tintTent(structure,'#a9d8b9');
      object('waystone',2.48,mesh,-1.3,1.27);
      object('bench',1.32,mesh,1.18,1.4);
    }
    if (pose.kind === 'moonbellHall') {
      object('flowers',.95,mesh,-width*.36,depth*.29);
      object('bench',1.43,mesh,width*.32,depth*.21);
    }
    if (pose.kind === 'irrigationWheel') {
      object('bucket',.76,mesh,-width*.35,depth*.28);
      object('sack',.81,mesh,width*.32,depth*.31);
    }
    const finish = buildingFinishes[pose.finish];
    const palette = tentPalettes[pose.kind];
    if (palette && structure && !industrial) tintTent(structure,palette[(pose.finish ?? 0) % palette.length]);
    if (finish && !pasture && !lamp && !smith && !industrial) {
      const side = pose.finish % 2 ? -1 : 1;
      const district = districtDressing[pose.sector];
      const accent = district?.props[pose.finish % 3] ?? finish.accent;
      object(district?.flag ?? finish.flag,1.88 + Math.min(.46,size * .065),mesh,width*.38*side,depth*.34,.025,-.22);
      object(accent,accent === 'bench' ? 1.16 : .78,mesh,-width*.35*side,depth*.37,0,.18);
      if (district && pose.level > 1) {
        object(district.upgrade,.75,mesh,-width*.34*side,-depth*.35,0,-.3);
        if (pose.level > 2) object(district.props[(pose.finish + 1) % 3],.68,mesh,width*.34*side,-depth*.35,0,.36);
      }
      if (model === 'tent' && !palette) tintTent(structure,finish.tint);
    } else if (pose.level > 1 && !pasture && !lamp && !smith) object('flowers', .66, mesh, -1.52,1.75);
    const animate = industrial && !industryWaiting.length ? installIndustrialDistrict(pose,mesh,object,village.people,structure) : null;
    setPosition(mesh, pose);
    const wheel = structure?.getObjectByName('building_watermill_wheel_blue');
    const fan = style === 'mill' ? structure?.getObjectByName(eraStructure ? 'Mill_Blades'
      : `building_windmill_top_fan_${model === 'cloverMill' ? 'green' : 'yellow'}`) : null;
    const waiting = [pendingAsset,eraAsset && 'stonePath',entranceAsset,...industryWaiting].filter(asset=>asset && !extras.has(asset));
    return { mesh, structure, crops, level: pose.level, era:pose.era, farmDressing, wheel, fan, light, ore, windows, waiting, animate };
  }
  function syncBuildings() {
    const placedIds=new Set(state.buildings.map(pose=>pose.id));
    for(const [id,entry] of houses)if(!placedIds.has(id)){
      removeOwned(entry.mesh);houses.delete(id);shadowDirty=true;incidentLayout++;
    }
    sunmeadowMedieval=sunmeadowHasMedievalDressing(state.buildings);
    for (const pose of state.buildings) {
      let entry = houses.get(pose.id);
      if (!entry||entry.era!==pose.era) incidentLayout++;
      entry?.waiting.forEach(wantExtra);
      if(entry?.pendingSpace)wantSpaceArt();
      if (!entry || entry.level !== pose.level || entry.era !== pose.era || (entry.pendingSpace && spaceArt) || entry.farmDressing !== medievalSunmeadowKind(pose,sunmeadowMedieval) || entry.waiting.some(asset=>extras.has(asset))) {
        if (entry) removeOwned(entry.mesh);
        entry = buildingMesh(pose);
        houses.set(pose.id,entry);
        shadowDirty = true;
      }
      entry.mesh.visible = previewPose?.id !== pose.id;
      if (entry.mesh.position.x !== pose.x || entry.mesh.position.z !== pose.z || entry.mesh.rotation.y !== pose.angle) {
        setPosition(entry.mesh,pose);
        shadowDirty = true;
        incidentLayout++;
      }
    }
    preview?.waiting.forEach(wantExtra);
    if (previewPose && (preview?.pendingSpace && spaceArt || preview?.waiting.some(asset=>extras.has(asset)))) {
      removeOwned(preview.mesh);
      preview = { ...buildingMesh(previewPose), id:previewPose.id };
      preview.animate?.(0,baseTime);
    }
    for (const [id, entry] of projects) {
      if (state.jobs.some(job => job.id === id)) continue;
      removeOwned(entry.mesh);
      projects.delete(id);
      incidentLayout++;
    }
    for (const job of state.jobs) {
      if (!projects.has(job.id)) {
        projects.set(job.id,projectMesh(job));
        incidentLayout++;
      }
    }
  }
  function projectMesh(job) {
    const pose = job.pose, { style, size } = buildings[pose.kind];
    const mesh = new THREE.Group();
    setPosition(mesh, pose);
    scene.add(mesh);
    const eraAsset = eraModel(pose);
    const isSpace=spaceSite(pose)||spaceLandmark(pose);
    if (eraAsset && eraAsset!=='industrial/open' && pose.era!==modernEra && !isSpace) wantExtra(eraAsset);
    if(isSpace)wantSpaceArt();
    if (pose.era===industrialEra) industrialAssets(pose).forEach(wantExtra);
    if(pose.kind==='lanternPost')wantExtra('lanternPost');
    if(pose.kind==='smithYard')wantExtra('anvil');
    const stages = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    mesh.add(...stages);
    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      if (eraAsset) {
        const {width,depth} = buildings[pose.kind];
        object('rock',.9,stage,-width*.35,depth*.31);
        object('wood',1.06,stage,width*.33,-depth*.17);
        if (i > 0) object('scaffold',Math.min(width*.7,3.15),stage,width*.16,depth*.28);
        if (i === 2 && isSpace) {
          object('crate',.85,stage,-width*.29,depth*.22);
          object('projectFrame',Math.min(width*.54,2.65),stage,-width*.12,-depth*.15);
        } else if (i === 2 && pose.era===industrialEra && pose.kind==='joinery' && extras.has('industrial/boiler')) {
          extraObject('industrial/boiler',1.16,stage,-width*.34,depth*.12,.02);
        } else if (i === 2) object(districtDressing[pose.sector].flag,2.2,stage,-width*.31,-depth*.30);
        continue;
      }
      if(pose.kind==='smithYard'){
        object('wood',.85,stage,-.65,.15);
        if(i>0)object('projectBase',1.65,stage);
        if(i===2){object('crate',.64,stage,-1,.45);object('scaffold',1.3,stage);}
        continue;
      }
      if(pose.kind==='lanternPost'){
        object('wood',.72,stage,-.45,.15);
        if(i>0)object('projectBase',1.25,stage);
        if(i===2)object('scaffold',1.55,stage);
        continue;
      }
      if (job.upgrade) {
        object('wheelbarrow', 1.28, stage, -1.37, 1.5,0,.6);
        if (i > 0) object(style === 'field' ? 'sack' : 'scaffold', style === 'field' ? .96 : 2.5, stage,1.12,1.4);
        if (i === 2) object('flowers',.69,stage,-1.5,1.72);
      } else if (style === 'orchard') {
        plantOrchard(stage,[0,.28,.58][i]);
      } else if (style === 'field') {
        addField(stage, pose, false);
        if (i > 0) {
          const crop = object('farmCrop', size, stage, -.75,-.82,.1);
          crop.scale.y *= 0.6;
          if (i === 2) object('farmCrop', size, stage, 1.25,.85,.07);
        }
      } else if (style === 'mill') {
        if (i === 0) object('projectBase',4,stage);
        if (i > 0) {
          const body = object('mill',size,stage);
          body.traverse(node => {
            if (/fan/.test(node.name) || (i === 1 && /windmill_top/.test(node.name))) node.visible = false;
          });
          object('scaffold',i === 1 ? 3.1 : 4.2,stage,-1.35);
        }
      } else if (style === 'fair') {
        object('wheelbarrow',1.55,stage,-1.45,1.4,0,.43);
        if (i > 0) object('fence', Math.min(4.1,size),stage,0,-1.25);
        if (i === 2) {
          object('flagBlue',2.45,stage,-1.7,-1.0);
          object('flagYellow',2.45,stage,1.7,-1.0);
          object('sack',1,stage,1.45,-.25);
        }
      } else if (style === 'work') {
        object('wood',1.65,stage,-1.6,.55);
        object('flint',1.45,stage,1.4,-.35);
        if (i > 0) object(i === 1 ? 'projectBase' : 'scaffold',size * .85,stage);
        if (i === 2) object('bench',1.75,stage,1.1,1.4);
      } else {
        object(['projectBase','projectFrame','projectWall'][i], Math.min(size,4.4),stage);
      }
    }
    // One payload per project. It replaces the dressing crate rather than
    // accumulating a prop on every delivery. The builder stops at +0.78 and
    // deposits it beside the entrance, readable from the default camera
    // without obscuring the worker's hands or blocking the actual route.
    const material=constructionMaterial(job),x=.62,z=buildings[pose.kind].depth/2+.25;
    const delivered=object(material.asset,material.size,mesh,x,z,0,material.angle);
    const c=Math.cos(pose.angle),s=Math.sin(pose.angle);
    delivered.position.y=elevation(pose.x+x*c+z*s,pose.z-x*s+z*c)-mesh.position.y;
    delivered.visible=job.supplied===true;
    return { mesh, stages, delivered };
  }

  const highlights = Object.fromEntries(Object.entries(buildAreas).map(([id, sector]) => {
    const outline = districtOutline(sector);
    scene.add(outline);
    return [id,outline];
  }));
  const buildableBorderMaterial=new THREE.MeshBasicMaterial({color:'#81ea68',
    transparent:true,opacity:.99,side:THREE.DoubleSide,depthWrite:false});
  const buildableBorder=new THREE.Mesh(new THREE.BufferGeometry(),buildableBorderMaterial);
  buildableBorder.name='Design buildable area border';
  buildableBorder.visible=false;
  scene.add(buildableBorder);
  let buildableKey='', selectedHighlight=null, selectedDesign=false;
  function setBuildableAreas(rects=[]){
    const regions=Array.isArray(rects)?rects.filter(rect=>Array.isArray(rect)&&rect.length===4&&rect.every(Number.isFinite)&&rect[0]<rect[1]&&rect[2]<rect[3]):[];
    const key=JSON.stringify(regions);
    if(key===buildableKey)return;
    buildableKey=key;
    const vertices=[];
    function edge(ax,az,bx,bz){
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(len/.34));
      const sx=-dz/len*.092,sz=dx/len*.092;
      const put=(x,z)=>vertices.push(x,elevation(x,z)+.19,z);
      for(let i=0;i<steps;i++){
        const t=i/steps,u=(i+1)/steps,x=ax+t*dx,z=az+t*dz,nx=ax+u*dx,nz=az+u*dz;
        put(x+sx,z+sz);put(x-sx,z-sz);put(nx+sx,nz+sz);
        put(x-sx,z-sz);put(nx-sx,nz-sz);put(nx+sx,nz+sz);
      }
    }
    for(const [l,r,t,b] of regions){
      edge(l,t,r,t);edge(r,t,r,b);edge(r,b,l,b);edge(l,b,l,t);
    }
    buildableBorder.geometry.dispose();
    buildableBorder.geometry=new THREE.BufferGeometry();
    buildableBorder.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    buildableBorder.visible=regions.length>0;
    setSelection(selectedHighlight,selectedDesign);
  }
  let preview = null, previewPose=null;
  const footprintMat = new THREE.MeshBasicMaterial({ color: '#8af087', transparent: true, opacity: .47, depthWrite: false });
  const previewFoot = new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), footprintMat);
  previewFoot.visible = false;
  scene.add(previewFoot);

  function setSelection(id, design) {
    selectedHighlight=id; selectedDesign=design;
    dirty = true;
    const inspectingLand = Object.hasOwn(landPlots,id);
    for (const [key, outline] of Object.entries(highlights)) {
      outline.visible = !buildableBorder.visible && (key === id || (inspectingLand && Object.hasOwn(landPlots,key)));
      outline.material.opacity = key !== id ? .22 : design ? .92 : inspectingLand ? .77 : .3;
    }
  }
  function setPreview(pose, valid) {
    previewPose=pose;
    dirty = true;
    if (preview && (!pose || preview.id !== pose.id)) {
      removeOwned(preview.mesh);
      preview = null;
    }
    if(preview?.waiting.some(asset=>extras.has(asset))){removeOwned(preview.mesh);preview=null;}
    if (pose && !preview) preview = { ...buildingMesh(pose), id: pose.id };
    shadowDirty = true;
    previewFoot.visible = Boolean(pose);
    for (const [id, entry] of houses) entry.mesh.visible = id !== pose?.id;
    if (!pose) return;
    preview.animate?.(0,baseTime);
    setPosition(preview.mesh, pose);
    const spec = buildings[pose.kind];
    previewFoot.position.set(pose.x,elevation(pose.x,pose.z) + .16,pose.z);
    previewFoot.rotation.y = pose.angle;
    previewFoot.scale.set(spec.width + .32,1,spec.depth + .32);
    footprintMat.color.set(valid ? '#8af087' : '#fc6548');
  }

  const people = village.people.map(person => makeActor(scene, person, assets));
  const playerWalk=showPlayerAvatar?createPlayerWalker(state):null;
  const guest={id:'visiting-envoy',name:'Visiting chieftain',avatarKind:'visitor',x:0,z:0,facing:0,moving:false};
  let playerActor=null,playerStyle='',guestActor=null,guestStyle='';
  const styleKey=look=>[look.outfit,look.accessory,look.emblem].join(':');
  function setVisitorAvatar(raw){
    const pose=visitorPose(raw);
    if(!pose){
      if(followed===guest)stopFollowing(false);
      guestActor?.dispose();guestActor=null;guestStyle='';dirty=true;return;
    }
    const {cosmetics,...motion}=pose;
    Object.assign(guest,motion);
    const key=styleKey(cosmetics);
    if(key!==guestStyle){
      guestStyle=key;guestActor?.dispose();guestActor=makeAvatarVisual(scene,assets,guest,cosmetics);
    }
    dirty=true;
  }
  function syncPlayerAvatar(){
    if(!playerWalk)return;
    const look=playerWalk.look(),key=styleKey(look);
    if(key===playerStyle)return;
    playerStyle=key;playerActor?.dispose();
    playerActor=makeAvatarVisual(scene,assets,playerWalk.person,look);
  }
  let santaWalk=null,santaActor=null,santaStarted=null;
  const santaPlan=[
    ['entertainment','Visiting Lantern Green'],['agriculture','Exploring the fields'],
    ['industry','Passing the workshops'],['residential','Visiting Hearthside'],
    ['commerce','Walking through the market'],['environment','Visiting Fernbank'],
    ['healthcare','Visiting Willowrest'],['education','Passing the school'],
  ];
  function syncSanta(dt){
    if(!showPlayerAvatar)return;
    const visit=activeSantaVisit(state);
    if(!visit || santaStarted!==visit.startedAt){
      santaActor?.dispose();santaActor=null;santaWalk=null;santaStarted=visit?.startedAt??null;
      if(visit){
        santaWalk=createPlayerWalker(state,{beforeWalk:1.3,routePlan:santaPlan,
          profile:{id:'santa-visitor',name:'Santa',avatarKind:'santa',x:1.6,z:1.1,facing:.26}});
        santaActor=createSantaVisual(scene,assets,santaWalk.person);
      }
      shadowDirty=true;
    }
    if(!santaActor)return;
    const person=santaWalk.person;
    if(visit.claimedAt==null || state.time-visit.claimedAt>=santaGiftSeconds)santaWalk.step(dt);
    else person.moving=false;
    projection.set(person.x,walkingHeight(person.x,person.z)+.95,person.z).project(camera);
    santaActor.draw(dt,Math.abs(projection.x)<1.24&&Math.abs(projection.y)<1.25,state.time,reduceMotion.matches);
  }
  function santaGiftVisual(){
    if(!santaActor)return;
    const drop=santaActor.giftAt(state.time);
    if(!reduceMotion.matches)particles.emit(new THREE.Vector3(drop.x,walkingHeight(drop.x,drop.z)+.35,drop.z),'#ffd678',10,true);
    dirty=true;shadowDirty=true;
  }

  function drawAvatar(actor,dt){
    if(!actor)return;
    const p=actor.person;
    projection.set(p.x,walkingHeight(p.x,p.z)+.9,p.z).project(camera);
    actor.draw(dt,Math.abs(projection.x)<1.24&&Math.abs(projection.y)<1.25);
  }

  let duckActor=null, duckRoute=null, duckStarted=null, duckLayout='', duckReunitedAt=null, nextDuckLayout=0;
  const duck={id:'lost-duckling',avatarKind:'duckling',x:0,z:0,moving:false,reunited:false};
  const duckCue=createMomentCue();
  function syncDuckling(dt){
    if(!showPlayerAvatar)return;
    const visit=activeDucklingVisit(state), id=visit?.startedAt??null;
    if(id===null||duckStarted!==id){
      if(followed===duck)stopFollowing(true);
      duckActor?.dispose();duckActor=null;duckRoute=null;duckLayout='';duckStarted=id;duckReunitedAt=null;nextDuckLayout=0;
    }
    if(!visit)return;
    // Recompute only when the layout changes. Save no meshes, transforms or routes.
    if(state.time>=nextDuckLayout){
      nextDuckLayout=state.time+.5;
      const signature=JSON.stringify([state.ownedPlots,state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle]),
        state.jobs.filter(j=>!j.upgrade).map(j=>[j.id,j.pose.kind,j.pose.x,j.pose.z,j.pose.angle])]);
      if(signature!==duckLayout){duckLayout=signature;duckRoute=ducklingRoute(state);}
    }
    const pose=ducklingPose(duckRoute,visit,state.time);
    if(!pose){
      if(followed===duck)stopFollowing(true);
      duckActor?.dispose();duckActor=null;
      return;
    }
    duckActor??={...createDucklingVisual(scene),person:duck,height:1.13};
    Object.assign(duck,pose.child,{reunited:pose.reunited});
    if(dt&&!pose.reunited&&visit.helpedAt==null)
      duckCue(id,state.time-id,7,()=>worldSound('duck',duck.x,duck.z));
    if(pose.reunited&&duckReunitedAt==null)duckReunitedAt=state.time;
    duckActor.draw(pose,state.time,reduceMotion.matches,duckReunitedAt!=null&&state.time-duckReunitedAt<1.1);
  }

  let fiddleActor=null,starVisual=null,momentId=null,fiddlePath=null,nextFiddleLayout=0,fiddleLayout='';
  const fiddler={id:'travelling-fiddler',avatarKind:'fiddler',x:0,z:0,moving:false,facing:0};
  function syncTownMoment(dt){
    if(!showPlayerAvatar)return;
    const event=activeTownMoment(state), id=event?.startedAt??null;
    if(id!==momentId){
      if(followed===fiddler)stopFollowing(true);
      fiddleActor?.dispose();fiddleActor=null;starVisual?.dispose();starVisual=null;
      fiddlePath=null;nextFiddleLayout=0;fiddleLayout='';momentId=id;
    }
    if(!event)return;
    const age=event.invitedAt==null?null:state.time-event.invitedAt;
    if(event.kind==='star'){
      const elapsed=state.time-event.startedAt;
      const flight=meteorFlights.find(t=>elapsed>=t&&elapsed<t+3.6);
      if(flight!=null)starVisual??=createShootingStarVisual(scene,owlcrestSky);
      starVisual?.draw(flight==null?-1:elapsed-flight,reduceMotion.matches);
      return;
    }
    if(state.time>=nextFiddleLayout){
      nextFiddleLayout=state.time+.5;
      const signature=JSON.stringify([state.ownedPlots,state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle]),
        state.jobs.filter(j=>!j.upgrade).map(j=>[j.id,j.pose.kind,j.pose.x,j.pose.z,j.pose.angle])]);
      if(signature!==fiddleLayout){fiddleLayout=signature;fiddlePath=fiddlerClearing(state);}
    }
    const pose=fiddlerPose(fiddlePath,event,state.time);
    if(!pose){
      if(followed===fiddler)stopFollowing(true);
      fiddleActor?.dispose();fiddleActor=null;
      return;
    }
    Object.assign(fiddler,pose);
    fiddleActor??=createFiddlerVisual(scene,assets,fiddler);
    projection.set(fiddler.x,walkingHeight(fiddler.x,fiddler.z)+1,fiddler.z).project(camera);
    fiddleActor.draw(dt,Math.abs(projection.x)<1.3&&Math.abs(projection.y)<1.3,state.time,reduceMotion.matches,age);
  }

  let modernEventVisual=null,modernEventKey=null,modernEventLayout=-1;
  const modernCue=createMomentCue();
  const modernCueKind={kites:'kite',pollinators:'pollinator',prisms:'prism'};
  function syncModernEvent(dt){
    if(!showPlayerAvatar)return;
    const event=activeModernTownEvent(state);
    const nextKey=event?event.kind+':'+event.startedAt:null;
    if(nextKey!==modernEventKey||modernEventLayout!==incidentLayout){
      const clear=event&&modernEventGroundClear(state,event);
      if(!clear||nextKey!==modernEventKey){modernEventVisual?.dispose();modernEventVisual=null;}
      if(clear&&!modernEventVisual)modernEventVisual=createModernTownEventVisual(scene,event,elevation);
      modernEventKey=nextKey;modernEventLayout=incidentLayout;
    }
    if(event&&modernEventVisual){
      const age=state.time-event.startedAt;
      modernEventVisual.draw(age,reduceMotion.matches);
      if(dt)modernCue(nextKey,age-1,7,()=>worldSound(modernCueKind[event.kind],event.x,event.z));
    }
  }

  let showVisual=null, showKey=null, showLayout=-1;
  function showPerformer(index,spec){
    const {group,mixer,clips}=makeActor(scene,{
      id:'town-show-'+index,role:'play',model:index?'keeper':'hero',
      tint:index?'#fff0dc':'#d9f4e2',facing:0,
    },assets);
    group.scale.multiplyScalar(.85);
    group.traverse(m=>{if(m.isMesh)m.castShadow=false;});
    const activity=spec.scene==='parade'?clips.walk:spec.scene==='play'?clips.play:
      spec.scene==='stage'?clips.cheer:spec.scene==='quiet'||spec.scene==='picnic'?clips.sit:clips.talk;
    let playing;
    return {
      visible(value){group.visible=value;},
      draw(x,y,z,angle,age,steady,revealed){
        group.visible=revealed;
        if(!revealed)return;
        group.position.set(x,y,z);
        group.rotation.y=angle;
        const active=steady||index===1&&spec.scene!=='parade'&&spec.scene!=='quiet'
          ||(spec.scene==='play'&&age%4>1.65)?clips.idle:activity;
        if(active!==playing){playing?.stop();active.play();playing=active;}
        const speed=active===clips.walk?1.24:1;
        mixer.setTime(steady?.45:age*speed+index*.37);
      },
      dispose(){mixer.stopAllAction();mixer.uncacheRoot(group);group.removeFromParent();
        group.traverse(m=>{if(m.userData.ownsMaterial)m.material.dispose();});},
    };
  }
  function syncTownShow(){
    if(!showPlayerAvatar)return;
    const event=activeTownShow(state), key=event?event.id+':'+event.startedAt:null;
    if(key!==showKey||showLayout!==incidentLayout){
      const clear=event&&showGroundClear(state,event);
      if(!clear||key!==showKey){showVisual?.dispose();showVisual=null;}
      if(clear&&!showVisual)showVisual=createTownShowVisual(scene,event,elevation,showPerformer,!showReview);
      showKey=key;showLayout=incidentLayout;
    }
    if(showVisual&&event){
      projection.set(event.x,elevation(event.x,event.z)+1,event.z).project(camera);
      showVisual.draw(state.time-event.startedAt,reduceMotion.matches,
        Math.abs(projection.x)<1.55&&Math.abs(projection.y)<1.55);
    }
  }

  const followMarker = new THREE.Mesh(new THREE.RingGeometry(.49,.58,32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color:'#ffe092', side:THREE.DoubleSide }));
  followMarker.visible = false;
  scene.add(followMarker);
  let estuaryFlock=null;
  function syncEstuary(){
    const t=state.time, still=reduceMotion.matches;
    const phase=(t%85)/85, z=33+(still?.35:phase)*19;
    projection.set(riverAt(z),0,z).project(camera);
    const visible=Math.abs(projection.x)<1.18&&Math.abs(projection.y)<1.18&&(still||phase>.07&&phase<.94);
    if(!visible){estuaryFlock?.draw({},t,true,false);return;}
    estuaryFlock??=createDucklingVisual(scene);
    estuaryFlock.draw({family:[0,1,2].map((_,i)=>{
      const zz=z-i*.98;
      return {x:riverAt(zz)+.42*Math.sin(t*.55-i*.64),z:zz,facing:.17,swim:1,moving:!still};
    })},t,still,false);
  }
  const smoke = makeSmoke(scene);
  const drawHighland=createHighlandView(scene,i=>makeActor(scene,{
    id:'highland-crew-'+i,model:i?'keeper':'guardian',role:'builder',facing:0,tint:i?'#f0c48c':'#d8e0b6',
  },assets),p=>particles.emit(new THREE.Vector3(p.x,elevation(p.x,p.z)+.56,p.z),'#d0a572',12));
  const random = randomSource(26);
  const sunDay = new THREE.Color('#ffe0a0'), sunNight = new THREE.Color('#c9d9fe');
  const skyDay = new THREE.Color('#b8cfae'), skyNight = new THREE.Color('#4d6385');
  const cameraOffset = new THREE.Vector3();
  const projection = new THREE.Vector3();
  const cursor = new THREE.Vector2();
  const raycast = new THREE.Raycaster();
  let lastEffect = new Set();
  let baseTime = 0, shadowsAt = -1;

  function setCrop(entry,id,row,growth) {
    const crop=entry.crops[row];
    if(id===state.cropField && carrotsReady()){
      if(!crop.carrots){
        crop.carrots=carrotModels.map(name=>{
          const stage=new THREE.Group();entry.mesh.add(stage);
          stage.position.set(crop.x,.04,crop.z);
          for(const x of [-.38,.38])extraObject(name,crop.size*.63,stage,x,0);
          return stage;
        });
      }
      crop.mesh.visible=false;
      const stage=cropStage(growth);
      crop.carrots.forEach((model,i)=>model.visible=i===stage);
    }else{
      crop.mesh.scale.y=crop.scale*growth;
      crop.mesh.visible=growth>.06;
    }
  }

  // Unstaffed scenery never changes routes, saves or citizen assignments.
  let roadCrew=null,roadCrewId=null,roadProps=null,roadTask=null;
  function makeRoadProps(){
    const set=new THREE.Group();
    const wood=new THREE.MeshStandardMaterial({color:'#795039',roughness:1});
    const gold=new THREE.MeshStandardMaterial({color:'#ebae52',roughness:.9});
    const paint=new THREE.MeshStandardMaterial({color:'#f4ddac',roughness:.9});
    const box=(material,w,h,d,x,y,z)=>{
      const item=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
      item.position.set(x,y,z);set.add(item);
    };
    for(const z of [-.46,.46])box(wood,.11,.61,.11,0,.30,z);
    box(gold,.13,.22,1.13,0,.43,0);
    for(const z of [-.32,0,.32])box(paint,.14,.228,.105,0,.43,z);
    box(wood,.40,.08,.37,.05,.05,.66);
    box(gold,.35,.085,.30,.03,.13,.66);
    box(wood,.29,.085,.28,.07,.21,.63);
    scene.add(set);
    return set;
  }
  const soundPoint = new THREE.Vector3();
  function worldSound(kind,x,z){
    if(!onWorldSound)return false;
    soundPoint.set(x,elevation(x,z)+.7,z).project(camera);
    if(soundPoint.z<-1||soundPoint.z>1)return false;
    const mix=screenSound(soundPoint.x,soundPoint.y,span);
    return Boolean(mix&&onWorldSound(kind,mix));
  }
  function landmarkPerformance(mesh,tag,kind,interval,start){
    const perform=createLandmarkPerformance(interval);
    let mix=null;
    const callbacks={start,play:()=>Boolean(mix&&onWorldSound?.(kind,{...mix,tag}))};
    return dt=>{
      const {x,y,z}=mesh.position;
      soundPoint.set(x,y+.75,z).project(camera);
      mix=mesh.visible&&soundPoint.z>=-1&&soundPoint.z<=1 ? landmarkSoundMix(soundPoint.x,soundPoint.y,span) : null;
      onWorldSoundTrack?.(tag,mix);
      perform(dt,Boolean(mix?.volume>.12),callbacks);
    };
  }
  const doorstepCrew=[null,null];
  let doorstepDust=null;
  function syncDoorstepCrew(dt){
    const tasks=doorstepLanes.step(dt,reduceMotion.matches,camera);
    for(const [i,task] of tasks.entries()){
      if(!task){if(doorstepCrew[i])doorstepCrew[i].group.visible=false;continue;}
      const actor=doorstepCrew[i]??=makeActor(scene,{id:'doorstep-crew-'+i,
        model:i?'keeper':'guardian',role:'builder',facing:task.facing,tint:i?'#f9dbad':'#f3c88e'},assets);
      const {group,clips,tools,mixer}=actor,action=task.remove?clips.mine:clips.hammer;
      group.visible=true;group.position.set(task.x,elevation(task.x,task.z),task.z);group.rotation.y=task.facing;
      if(actor.running!==action){
        actor.running?.stop();action.reset().play();action.setDuration(task.remove?.88:.92);actor.running=action;
        tools.get('pickaxe').visible=task.remove;tools.get('mallet').visible=!task.remove;
      }
      const before=action.time,strike=.55*action.getClip().duration;
      mixer.update(dt);
      if(dt&&before<strike&&action.time>=strike){
        const {impactX:x,impactZ:z}=task;
        (doorstepDust??=makeParticles(scene)).emit(new THREE.Vector3(x,elevation(x,z)+.25,z),task.remove?'#c49762':'#debf8b',task.remove?6:4);
        worldSound(task.remove?'mine':'paving',x,z);
      }
    }
    if(doorstepDust?.busy())doorstepDust.update(dt);
  }
  function syncRoadCrew(dt){
    const task=roads.step(dt,reduceMotion.matches)??roadTask;
    if(!task||reduceMotion.matches){
      if(roadCrew)roadCrew.group.visible=false;
      if(roadProps)roadProps.visible=false;
      roadCrewId=null;
      return;
    }
    roadCrew??=makeActor(scene,{id:'road-paver',model:'guardian',role:'builder',facing:task.facing,tint:'#ffe6b8'},assets);
    const {group,clips,tools,mixer}=roadCrew;
    const floor=elevation(task.x,task.z);
    projection.set(task.x,floor+.8,task.z).project(camera);
    group.visible=Math.abs(projection.x)<1.18&&Math.abs(projection.y)<1.18;
    if(roadProps)roadProps.visible=false;
    if(!group.visible)return;
    group.position.set(task.x,floor,task.z);
    group.rotation.y=task.facing;
    if(task.kind){
      roadProps??=makeRoadProps();
      const {x,z}=task.materials;
      roadProps.position.set(x,elevation(x,z),z);
      roadProps.rotation.y=task.materials.facing;
      roadProps.visible=task.time<6.8;
    }
    const action=task.walk?clips.walk:clips.hammer;
    if(roadCrewId!==task.jobId||roadCrew.running!==action){
      roadCrew.running?.stop();action.reset().play();action.setDuration(task.walk?.58:.94);
      roadCrew.running=action;roadCrewId=task.jobId;
    }
    tools.get('mallet').visible=!task.walk;
    const before=action.time, strike=action.getClip().duration*.53;
    mixer.update(dt);
    if(dt&&!task.walk&&before<strike&&action.time>=strike)worldSound('paving',task.x,task.z);
  }

  function render(dt, interacting = false, animationDt = dt) {
    if (playerWalk && dt) playerWalk.step(dt);
    if (followed && dt) updateFollow(dt);
    if (!dt && !dirty) return;
    const activeDt=dt;
    dt=animationDt;
    updateCamera();
    dirty = false;
    baseTime = state.time;
    syncBuildings();
    renderTownTrees(dt);
    flowersView.sync(dt,reduceMotion.matches);
    if(syncLaneScenery(!dt))shadowDirty=true;
    if(roads.sync(state,!reduceMotion.matches)){shadowDirty=true;roadTask=pavingScene(state);}
    syncRoadCrew(dt);
    if(doorstepLanes.sync(state,!reduceMotion.matches,incidentLayout+":"+state.ownedPlots.join(",")+":"+JSON.stringify(state.reserveTiers??{}),!dt))shadowDirty=true;
    if(dt)syncDoorstepCrew(dt);
    syncPlayerAvatar();
    syncSanta(dt);
    syncDuckling(dt);
    syncTownMoment(dt);
    syncModernEvent(dt);
    syncTownShow();
    syncPassingTraffic(dt,activeDt);
    syncEstuary();
    projection.set(-13.4,elevation(-13.4,-37)+1,-37).project(camera);
    if(drawHighland(state,dt,reduceMotion.matches,Math.abs(projection.x)<1.4&&Math.abs(projection.y)<1.4))shadowDirty=true;
    drawAvatar(playerActor,dt);
    drawAvatar(guestActor,dt);
    while (people.length < village.people.length) {
      people.push(makeActor(scene,village.people[people.length],assets));
    }
    const day = Math.cos((baseTime / tuning.dayLength - .19) * Math.PI * 2);
    const daylight = THREE.MathUtils.smoothstep(day,-.68,.2);
    sky.copy(skyNight).lerp(skyDay, daylight);
    scene.fog.color.copy(sky);
    sun.color.copy(sunNight).lerp(sunDay,daylight);
    sun.intensity = .66 + daylight * 1.48;
    hemi.intensity = 1.52 + daylight * .66;
    water.time.value = baseTime;
    water.light.value = .64 + daylight * .36;
    const medievalDistricts = new Set(state.buildings.filter(eraModel).map(pose=>pose.sector));
    if (state.trade.cart) dressMedieval(carter,medievalDistricts);
    renderTrade(dt);
    renderCow(dt);
    renderRoamingAnimals(dt);
    renderIncident(state,incidentPlacements,incidentLayout,medievalDistricts,dt);
    renderBarrow(dt);
    if(state.cropField) for(const name of [...carrotModels,'carrotHarvest']) wantExtra(name);
    const flutter = Math.sin(baseTime * 12) * .062 + Math.sin(baseTime * 6) * .085;
    fire.scale.y = fire.scale.x * (1 + flutter);
    fireGlow.intensity = (7 + flutter * 10) * (1.26 - daylight * .65);
    for (const job of state.jobs) {
      const entry = projects.get(job.id), progress = job.elapsed / job.duration;
      const stage = Math.min(2, Math.floor(progress * 3));
      entry.stages.forEach((mesh, i) => { mesh.visible = i === stage; });
      const supplied=job.supplied===true;
      if(entry.delivered.visible!==supplied){
        entry.delivered.visible=supplied;
        shadowDirty=true;
      }
    }

    for (const [id, entry] of houses) {
      if(entry.light)entry.light.intensity=16*(1-daylight)**2;
      entry.animate?.(dt,baseTime);
      entry.crops?.forEach((_, row) => {
        const harvested = state.crops[id]?.[row];
        const recovery = harvested == null ? 1 : clamp(((baseTime - harvested) * village.bonuses.crops - 9) / 11,0,1);
        setCrop(entry,id,row,recovery);
      });
      for (const window of entry.windows) window.emissiveIntensity = .58 * (1-daylight)**2;
      if (entry.fan) entry.fan.rotation.z = baseTime * .87;
      // KayKit's waterwheel lies in local XY; its fixed axle is local Z.
      if (entry.wheel) entry.wheel.rotation.z = reduceMotion.matches ? 0 : baseTime * .72;
    }
    const smith=smithYard(state);
    const smithEntry=smith&&houses.get(smith.id);
    const artisan=village.people.find(person=>person.id==='recruit-industry');
    if(smithEntry?.ore){smithEntry.ore.visible=artisan?.phase==='smithStrike'||(artisan?.phase==='smithPick'&&artisan.elapsed<.62);}
    const carpentry=updateCarpentry();
    prepareFishing();hideFishing();
    const effects = new Set();
    const indoors = new Map();
    for (const actor of people) {
      const { person } = actor;
      const { motion, tool, hidden, carry } = village.visual(person);
      actor.group.visible = false;
      if (hidden) {
        if (person.phase === 'standby'||person.phase==='homeRest') continue;
        indoors.set(person.placeId, (indoors.get(person.placeId) ?? 0) + 1);
        continue;
      }
      const floor = walkingHeight(person.x,person.z);
      projection.set(person.x,floor + .8,person.z).project(camera);
      if (Math.abs(projection.x) > 1.24 || Math.abs(projection.y) > 1.25) continue;
      actor.group.visible = true;
      dressMedieval(actor,medievalDistricts);
      const entering = ['enter','returnInside','homeEnter'].includes(person.phase);
      const exiting = ['exit','dispatch','homeExit','homeLeaveWork'].includes(person.phase);
      const stepHeight = (entering || exiting) ? clamp(entering ? person.elapsed : 1.4 - person.elapsed,0,1.15) * .30 : 0;
      actor.group.position.set(person.x,floor + stepHeight,person.z);
      actor.group.rotation.y += Math.atan2(Math.sin(person.facing - actor.group.rotation.y), Math.cos(person.facing - actor.group.rotation.y)) * (dt ? Math.min(1, dt * 16) : 0);
      if(person.role==='farm' && extras.has('carrotHarvest') && !actor.tools.has('carrotHarvest')){
        const mesh=assetObject(extras.get('carrotHarvest'),.55/actor.group.scale.x);
        mesh.position.y-=.18/actor.group.scale.x;mesh.rotation.x=Math.PI/2;
        actor.hand.add(mesh);actor.tools.set('carrotHarvest',mesh);
      }
      if(person.id==='recruit-agriculture'&&extras.has('fishBarrel')&&!actor.tools.has('fishBarrel')){
        const mesh=assetObject(extras.get('fishBarrel'),.62/actor.group.scale.x);
        mesh.position.y-=.18/actor.group.scale.x;mesh.rotation.x=Math.PI/2;
        actor.hand.add(mesh);actor.tools.set('fishBarrel',mesh);
      }
      if (tool==='woodPlankStack' && !actor.tools.has(tool) && extras.has(tool)) {
        const plank = assetObject(extras.get(tool),.62/actor.group.scale.x);
        plank.position.y -= .18/actor.group.scale.x;
        plank.rotation.x = Math.PI/2;
        actor.hand.add(plank);
        actor.tools.set(tool,plank);
      }
      const shownTool=tool==='sack' && person.role==='farm' && person.placeId===state.cropField
        && actor.tools.has('carrotHarvest')?'carrotHarvest':tool==='woodPlankStack'&&!actor.tools.has(tool)?'wood':tool;
      for (const [kind, item] of actor.tools) item.visible = shownTool === kind;
      const entry = actor.clips[motion] ?? actor.clips.idle;
      if (entry !== actor.running) {
        actor.running?.fadeOut(.15);
        entry.reset().fadeIn(.15).play();
        actor.running = entry;
      }
      // Loop repeated tool use in sync with environmental contact.
      if (['chop','mine','hammer','till'].includes(motion)) entry.setDuration(1.35);
      if (['pick','plant','drop','harvest','water','sitDown','lieDown','wake','rise','pour'].includes(motion)) entry.setDuration(person.duration);
      if (motion === 'walk' || motion === 'run') {
        entry.timeScale = barrowMoving.includes(person.phase) ? .76 : person.phase === 'careTravel' ? tuning.healthcare.walkSpeed : village.bonuses.walking;
      }
      actor.mixer.update(dt);
      if (carry) actor.lockCarry();
      if(person.id==='recruit-agriculture')renderFishing(actor,dt,effects);
      if(person.phase==='saw' && carpentry?.saw.visible){
        for(const [i,anchor] of [carpentry.handle,carpentry.support].entries()){
          anchor.getWorldPosition(gripTarget);
          gripArm(actor.grips[i].slot,actor.grips[i].joints,gripTarget);
        }
        const beat=Math.floor(person.elapsed/.36),key=`${person.id}-saw-${person.round}-${beat}`;
        effects.add(key);
        if(dt&&beat>0&&!lastEffect.has(key)){
          const tip=carpentry.group.getWorldPosition(new THREE.Vector3());tip.y+=.11;
          particles.emit(tip,'#e2b97e',4);
          worldSound('saw',tip.x,tip.z);
        }
      }
      if(barrow?.group.visible && person.id==='wren' && barrowMoving.includes(person.phase)){
        for(let i=0;i<2;i++){
          barrow.handles[i].getWorldPosition(gripTarget);
          gripArm(actor.grips[i].slot,actor.grips[i].joints,gripTarget);
        }
      }
      if((person.phase==='drop'||person.phase==='exportDrop')&&person.elapsed>=constructionReleaseTime){
        const key=`${person.id}-delivery-${person.phase}-${person.round}`;
        effects.add(key);
        if(dt&&!lastEffect.has(key)&&person.elapsed<constructionReleaseTime+.25)worldSound('crate',person.x,person.z);
      }
      if (['chop','mine','hammer','till','water'].includes(motion)) {
        const impact = Math.floor((person.elapsed + .64) / 1.35);
        const active = motion === 'water' ? person.elapsed > .35 : impact > 0;
        if (active) {
          const key = `${person.id}-${motion}-${person.round}-${impact}`;
          effects.add(key);
          if (!lastEffect.has(key) && dt) {
            const poi = workSites[motion];
            const hand = actor.hand;
            const tip = new THREE.Vector3(person.x + Math.sin(person.facing) * .9,.36,person.z + Math.cos(person.facing) * .9);
            if (hand && motion === 'water') hand.getWorldPosition(tip);
            if(person.treeSite&&['treeDig','treeWater'].includes(person.phase)){const at=person.treeSite.point;tip.set(at.x,elevation(at.x,at.z)+.23,at.z);}
            if (motion === 'chop' || motion === 'mine') {
              tip.x = poi.x; tip.z = poi.z; tip.y = elevation(tip.x,tip.z) + (motion === 'chop' ? .83 : .49);
            }
            if(person.phase==='smithStrike'&&smithEntry?.ore){smithEntry.ore.getWorldPosition(tip);tip.y+=.15;}
            if(motion!=='water'||person.elapsed<.99)worldSound(person.phase==='smithStrike'?'mine':motion,tip.x,tip.z);
            particles.emit(tip, { chop: '#edc381', mine: '#ced0ba', hammer: '#f5d097', till: '#be9260', water: '#89edff' }[motion], 5);
          }
        }
      }
      if (person.role === 'farm' && person.row !== null && person.row !== undefined) {
        const crop = houses.get(person.placeId)?.crops?.[person.row];
        if (crop && ['till','plant','water','grow','harvest'].includes(person.phase)) {
          const growth = person.phase === 'grow' ? clamp(person.elapsed / person.duration, .06, 1) : Number(person.phase === 'harvest');
          setCrop(houses.get(person.placeId),person.placeId,person.row,person.phase==='harvest'&&person.elapsed>.62?0:growth);
        }
      }
    }
    followMarker.visible = followed != null && followed !== duck && followed !== fiddler && (followed.avatarKind || !village.visual(followed).hidden);
    if (followMarker.visible) {
      followMarker.position.set(followed.x,elevation(followed.x,followed.z) + .07,followed.z);
    }
    lastEffect = effects;
    const cutter = village.people[0], miner = village.people[1];
    const regrowth = state.felledAt == null ? 1 : clamp((baseTime - state.felledAt - 5) / 5,.06,1);
    tree.visible = regrowth > .1;
    tree.scale.setScalar(treeScale * regrowth);
    stump.visible = regrowth < .36;
    const strike = cutter.phase === 'work' && cutter.elapsed % 1.35;
    tree.rotation.z = strike ? Math.exp(-Math.abs(strike - .71) * 13) * Math.sin(strike * 33) * .1 : 0;
    const tap = miner.phase === 'work' && miner.elapsed % 1.35;
    ore.rotation.z = tap ? Math.exp(-Math.abs(tap - .71) * 14) * Math.sin(tap * 37) * .16 : 0;
    for (const [worker, drop, site] of [[cutter,timber,workSites.chop],[miner,stone,workSites.mine]]) {
      drop.visible = worker.phase === 'pick' && worker.elapsed < .62;
      setPosition(drop,{ x: site.x + (site.reach ?? 0) - .53, z: site.z + .25 });
    }
    if (dt) {
      for (const pose of state.buildings) {
        if (!indoors.has(pose.id) || baseTime % 1.3 >= dt) continue;
        const spec = buildings[pose.kind];
        smoke.emit(new THREE.Vector3(pose.x - .27,elevation(pose.x,pose.z) + spec.size * .67,pose.z + .18), random);
      }
    }
    smoke.update(dt);
    particles.update(dt);
    if (shadowDirty || ((!compact() || !interacting) && baseTime - shadowsAt > (compact() ? .28 : .15))) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
      shadowsAt = baseTime;
    }
    renderer.render(scene,camera);
  }
  function updateCamera() {
    if (!dirty) return;
    const tilt = Math.cos(pitch);
    cameraOffset.set(Math.sin(yaw) * tilt,Math.sin(pitch),Math.cos(yaw) * tilt).multiplyScalar(68);
    camera.position.copy(target).add(cameraOffset);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function project(x,z,lift = 0) {
    projection.set(x,elevation(x,z) + lift,z).project(camera);
    return { x: (projection.x + 1) * width / 2, y: (1 - projection.y) * height / 2,
      visible: Math.abs(projection.x) < .95 && Math.abs(projection.y) < .94 };
  }
  function setRay(x,y) {
    cursor.set(x / width * 2 - 1, 1 - y / height * 2);
    raycast.setFromCamera(cursor,camera);
  }
  function groundPoint(clientX,clientY) {
    updateCamera();
    const bounds = container.getBoundingClientRect();
    setRay(clientX - bounds.left,clientY - bounds.top);
    const ray = raycast.ray;
    const hit = new THREE.Vector3();
    const flat=ray.at(-ray.origin.y/ray.direction.y,new THREE.Vector3());
    // Find the nearest terrain crossing when tapping high ground. The
    // lowland four-step shortcut can land behind a steep ridge at low tilt.
    if(flat.z < -19){
      const start=Math.max(0,(14-ray.origin.y)/ray.direction.y);
      const end=(-3-ray.origin.y)/ray.direction.y;
      let prev=start;
      for(let i=1;i<=19;i++){
        let b=start+(end-start)*i/19;
        ray.at(b,hit);
        if(hit.y>elevation(hit.x,hit.z)){prev=b;continue;}
        let a=prev;
        for(let j=0;j<9;j++){
          const mid=(a+b)*.5;ray.at(mid,hit);
          if(hit.y>elevation(hit.x,hit.z))a=mid;else b=mid;
        }
        return ray.at((a+b)*.5,hit);
      }
    }
    let y = 0;
    for (let i = 0; i < 4; i++) {
      ray.at((y - ray.origin.y) / ray.direction.y,hit);
      y = elevation(hit.x,hit.z);
    }
    return hit;
  }
  function citizenAt(clientX,clientY,touch) {
    const { left,top } = container.getBoundingClientRect();
    const x = clientX - left, y = clientY - top;
    const scale = height / (camera.top - camera.bottom);
    const candidates = [];
    for (const actor of [...people,playerActor,guestActor,santaActor,duckActor,fiddleActor]) {
      if (!actor?.group.visible) continue;
      const center = actor.group.position.clone();
      center.y += actor.height * (actor.person.resume === 'rise' && actor.person.phase === 'sleep' ? .28 : .55);
      projection.copy(center).project(camera);
      const px = (projection.x + 1) * width / 2, py = (1 - projection.y) * height / 2;
      const gap = Math.hypot(x - px,y - py);
      if (gap <= Math.max(touch ? 16 : 7,actor.height * scale * .82)) candidates.push({ actor, center, px, py, gap });
    }
    if (!candidates.length) return null;

    const occluders = [...sceneryOccluders];
    for (const group of [railScenery,tree,stump,ore,bridgeDeck,...Array.from(houses.values(),entry=>entry.mesh),
      ...Array.from(projects.values(),entry=>entry.mesh)]) {
      group.traverseVisible(item => { if (item.isMesh) occluders.push(item); });
    }
    const nearest = meshes => raycast.intersectObjects(meshes,false)[0]?.distance ?? Infinity;
    setRay(x,y);
    const blockedAt = nearest(occluders);
    let picked = null, nearestBody = blockedAt;
    for (const { actor } of candidates) {
      const body = [];
      actor.group.traverseVisible(item => { if (item.isMesh) body.push(item); });
      const distance = nearest(body);
      if (distance >= nearestBody) continue;
      nearestBody = distance;
      picked = actor.person;
    }
    if (picked || !touch) return picked;

    // Allow a small touch margin around tiny characters, with a clear line of sight to their torso.
    for (const { actor, center, px, py, gap } of candidates.sort((a,b)=>a.gap-b.gap)) {
      if (gap > 16) break;
      setRay(px,py);
      const depth = center.sub(raycast.ray.origin).dot(raycast.ray.direction);
      if (blockedAt >= depth - .25 && nearest(occluders) >= depth - .25) return actor.person;
    }
    return null;
  }
  function constrain() {
    const { left,right,top,bottom } = settlementBounds;
    target.x = clamp(target.x,left - 12,right + 8);
    target.z = clamp(target.z,top - 8,bottom + 7);
    dirty = true;
  }
  function pan(dx,dy) {
    const factor = (camera.top - camera.bottom) / height;
    const depth = dy / Math.sin(pitch);
    target.x -= factor * (dx * Math.cos(yaw) + depth * Math.sin(yaw));
    target.z += factor * (dx * Math.sin(yaw) - depth * Math.cos(yaw));
    constrain();
  }
  function orbit(dx,dy) {
    dirty = true;
    yaw -= dx * .006;
    pitch = clamp(pitch + dy * .0045,.49,1.36);
  }
  function zoom(factor,anchor) {
    if (followed) {
      followSpan = clamp(followSpan * factor,6,79);
      return;
    }
    const next = clamp(span * factor,Math.min(span,13),79);
    if (next === span) return;
    const before = anchor && groundPoint(anchor.x,anchor.y);
    span = next;
    projectViewport();
    if (before) {
      const after = groundPoint(anchor.x,anchor.y);
      target.x += before.x - after.x;
      target.z += before.z - after.z;
      constrain();
    }
  }
  function lookAt(x,z,detail) {
    if(followed===duck||followed===fiddler)stopFollowing(false);
    target.set(x,0,z);
    if (Number.isFinite(detail)) span = clamp(detail,5,79);
    else if (detail) span = compact() ? 23 : 26;
    projectViewport();
  }
  function lookToOwlcrest(){
    // An establishing shot without changing the user's zoom/orbit defaults.
    yaw=.18;pitch=.77;
    lookAt(owlcrestSky.x,owlcrestSky.z,true);
  }
  function resetCamera() {
    yaw = .18;
    pitch = .77;
    span = defaultSpan();
    lookAt(0,.25,false);
  }
  function followCitizen(person) {
    if (followed === person) return;
    returnView ??= { target:target.clone(),span,pitch };
    followed = person;
    if(person===fiddler){pitch=.66;dirty=true;}
    followSpan = person===duck ? (compact() ? 6.8 : 8.5) : person===fiddler ? (compact() ? 6.65 : 9.3) : compact() ? 8.8 : 11;
    updateFollow(0);
  }
  function updateFollow(dt) {
    const point = followed.avatarKind ? followed : village.followPoint(followed);
    const stage=followed===fiddler ? .85 : 0;
    const y = walkingHeight(point.x,point.z) + .95;
    const weight = reduceMotion.matches ? 1 : 1 - Math.exp(-dt * 8.5);
    target.x = THREE.MathUtils.lerp(target.x,point.x,weight);
    target.y = THREE.MathUtils.lerp(target.y,y,weight);
    target.z = THREE.MathUtils.lerp(target.z,point.z+stage,weight);
    const next = Math.abs(span - followSpan) < .01 ? followSpan : THREE.MathUtils.lerp(span,followSpan,weight);
    if (next !== span) {
      span = next;
      projectViewport();
    } else dirty = true;
  }
  function stopFollowing(restore) {
    if (!followed) return;
    followed = null;
    if (restore) {
      target.copy(returnView.target);
      span = returnView.span;
      pitch = returnView.pitch;
      projectViewport();
    } else dirty = true;
    returnView = null;
  }
  function buildingAt(clientX,clientY){
    updateCamera();
    const bounds=container.getBoundingClientRect();
    setRay(clientX-bounds.left,clientY-bounds.top);
    const candidates=[...houses].filter(([,entry])=>entry.mesh.visible).map(([id,entry])=>({id,mesh:entry.mesh}));
    const blockers=[...sceneryOccluders,railScenery,tree,stump,ore,bridgeDeck,...Array.from(projects.values(),entry=>entry.mesh)];
    const hit=pickBuilding(raycast,candidates,blockers);
    if(hit)return hit.id?state.buildings.find(pose=>pose.id===hit.id):null;
    // Fields, yards and late-loaded models have selectable open ground inside
    // their actual rotated footprint, even between their individual props.
    const point=groundPoint(clientX,clientY);
    return state.buildings.find(pose=>houses.get(pose.id)?.mesh.visible&&insideFootprint(point,pose))??null;
  }
  function touchesPreview(clientX,clientY){
    if(!preview)return false;
    updateCamera();
    const bounds=container.getBoundingClientRect();
    setRay(clientX-bounds.left,clientY-bounds.top);
    if(pickBuilding(raycast,[{id:preview.id,mesh:preview.mesh}])?.id)return true;
    const pose={...state.buildings.find(p=>p.id===preview.id),...previewPose};
    return insideFootprint(groundPoint(clientX,clientY),pose);
  }
  function previewAnchor(pose){
    if(!preview)return null;
    updateCamera();
    return footprintAnchor(pose,project);
  }
  function reveal(pose) {
    particles.emit(new THREE.Vector3(pose.x,1.4,pose.z),'#ffe392',21,true);
  }
  return { flowerPreview:flowersView.preview, loadUpgradeAsset, render, invalidate:()=>{dirty=true;}, project, citizenAt, followCitizen, stopFollowing, groundPoint, pan, orbit, zoom, lookAt,
    resetCamera, lookToOwlcrest, setSelection, setBuildableAreas, setPreview, touchesPreview, buildingAt, previewAnchor, reveal,
    playerAvatar:()=>playerWalk?.person, setVisitorAvatar, santaVisitor:()=>santaWalk?.person, santaGiftVisual,
    lostDuckling:()=>duckActor?duck:null, travellingFiddler:()=>fiddleActor?fiddler:null, fiddlerInFocus:()=>followed===fiddler,
    cancelEventCamera:(restore=true)=>{if(followed===duck||followed===fiddler)stopFollowing(restore);} };
}

function addBunting(group) {
  const points = [];
  const geometry = new THREE.BufferGeometry();
  const positions = [], colors = [];
  const palette = ['#dd6e54','#f9c966','#79b0a5','#e69bb4'];
  const rise = x => 2.25 + .17 * x * x;
  for (let i = 0; i <= 14; i++) {
    const x = -1.65 + i * 3.3 / 14;
    points.push(new THREE.Vector3(x,rise(x),1.6));
    if (i % 2 || i === 14) continue;
    positions.push(x,rise(x),1.602,x + .31,rise(x + .31),1.602,x + .19,rise(x)-.29,1.615);
    const rgb = new THREE.Color(palette[i / 2 % palette.length]).toArray();
    colors.push(...rgb,...rgb,...rgb);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({ color:'#76563d' }));
  const flags = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true }));
  for (const object of [line,flags]) {
    object.userData.ownsGeometry = true;
    object.userData.ownsMaterial = true;
    group.add(object);
  }
}

function districtOutline(sector) {
  const [left,right,top,bottom] = sector.bounds;
  const corners = [[left,top],[right,top],[right,bottom],[left,bottom]];
  const points = corners.flatMap(([x,z], i) => {
    const [nx,nz] = corners[(i + 1) % 4];
    return Array.from({length:32},(_,j) => {
      const f = j / 32, a = THREE.MathUtils.lerp(x,nx,f), b = THREE.MathUtils.lerp(z,nz,f);
      return new THREE.Vector3(a,elevation(a,b) + .115,b);
    });
  });
  const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineDashedMaterial({ color: sector.color, transparent: true, dashSize: .45, gapSize: .22 }));
  outline.computeLineDistances();
  outline.visible = false;
  return outline;
}

function makeActor(scene, person, assets) {
  const asset = assets[person.model];
  const height = person.role === 'builder' ? 1.68 : person.id === 'oat' ? 1.51 : 1.66;
  const group = assetObject(asset, height * Math.max(...asset.size) / asset.size.y);
  group.rotation.y = person.facing;
  let hand;
  const originalMeshes = [];
  group.traverse(node => {
    if (/^(Knife|1H_Wand|2H_Staff|Spellbook|1H_Sword|2H_Sword|.*Shield)(?:_.*)?$/i.test(node.name)) node.visible = false;
    if (/^handslot[._]?r$/i.test(node.name)) hand = node;
    if (!node.isMesh) return;
    node.material = node.material.clone();
    node.material.color.multiply(new THREE.Color(person.tint));
    node.userData.ownsMaterial = true;
    if (node.visible) originalMeshes.push(node);
    node.frustumCulled = false;
  });
  if (!hand) throw new Error('KayKit hand slot missing');
  const toolSizes = { tool: .94,pickaxe: .97,shovel: 1.14,mallet: .84,bucket: .61,wood: .68,flint: .57,sack: .55,crate: .64,mug: .43,...(person.id==='fern'?{sapling:.76}:{}) };
  const tools = new Map();
  for (const [name, size] of Object.entries(toolSizes)) {
    const mesh = ['tool','pickaxe','shovel','mallet'].includes(name) ? assets[name].scene.clone(true) : assetObject(assets[name==='sapling'?'treeSmall':name],size / group.scale.x);
    if (['tool','pickaxe','shovel','mallet'].includes(name)) {
      const asset = assets[name];
      mesh.scale.setScalar(size / (Math.max(...asset.size) * group.scale.x));
    } else if(name==='sapling'){
      mesh.position.y -= size * .22 / group.scale.x;
      mesh.position.z += .09 / group.scale.x;
    } else {
      mesh.position.y -= size * .34 / group.scale.x;
      mesh.rotation.x = Math.PI / 2;
    }
    mesh.visible = false;
    hand.add(mesh);
    tools.set(name,mesh);
  }
  const mixer = new THREE.AnimationMixer(group);
  const clips = Object.fromEntries(Object.entries(animations).map(([id,name]) => {
    const clip = [...assets.workAnimations.animations,...asset.animations].find(clip => clip.name === name);
    if (!clip) throw new Error(`KayKit animation missing: ${name}`);
    // Several task phases use the same authored animation with different timing.
    const action = mixer.clipAction(clip.clone());
    if (['pick','plant','drop','harvest','water','sitDown','lieDown','wake','rise','pour'].includes(id)) {
      action.setLoop(THREE.LoopOnce,1);
      action.clampWhenFinished = true;
    }
    return [id,action];
  }));
  // Carrying keeps the right arm closer to the torso while the lower-body walk cycle plays.
  const upper = group.getObjectByName('upperarmr');
  const lower = group.getObjectByName('lowerarmr');
  const lockCarry = () => {
    if (upper && lower) {
      upper.rotateZ(.14);
      lower.rotateX(-.44);
    }
  };
  // The authored idle provides torso motion while the saw's procedural
  // reciprocal stroke drives both arms through their actual hand slots.
  clips.saw=mixer.clipAction(clips.idle.getClip().clone());
  clips.fish=mixer.clipAction(clips.idle.getClip().clone());
  const grips=['r','l'].map(side=>({
    slot:group.getObjectByName('handslot'+side)??group.getObjectByName('handslot.'+side),
    joints:['lowerarm','upperarm'].map(name=>group.getObjectByName(name+side)??group.getObjectByName(name+'.'+side)),
  }));
  scene.add(group);
  return { person, group, height, hand, mixer, clips, tools, lockCarry, grips, originalMeshes };
}

function makeParticles(scene) {
  const random = randomSource(188);
  const geometry = new THREE.IcosahedronGeometry(.075,0);
  const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),72);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const active = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  scene.add(mesh);
  return {
    busy(){return active.length>0;},
    emit(origin, tint, amount, large = false) {
      for (let i = 0; i < amount && active.length < 72; i++) {
        const life = (large ? 1.28 : .62) + random() * .3;
        active.push({ pos: origin.clone(), vel: new THREE.Vector3((random() - .5) * 3.8, 1 + random() * 2.9,(random() - .5) * 3.8), life, time: 0, tint });
      }
    },
    update(dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const p = active[i];
        p.time += dt;
        if (p.time >= p.life) { active.splice(i,1); continue; }
        p.vel.y -= dt * 5.8;
        p.pos.addScaledVector(p.vel,dt);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(Math.min(1.45, (p.life - p.time) * 3.5));
        dummy.rotation.set(p.time * 2.7,p.time * 3.4,p.time);
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
        mesh.setColorAt(i,color.set(p.tint));
      }
      mesh.count = active.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

function makeSmoke(scene) {
  const geo = new THREE.IcosahedronGeometry(.28,1);
  const pool = Array.from({length:12}, () => {
    const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#e4dbb8', transparent: true, opacity:.4,depthWrite:false}));
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, time: 0 };
  });
  return {
    emit(origin, random) {
      const p = pool.find(p => p.time <= 0);
      if (!p) return;
      p.mesh.visible = true;
      p.mesh.position.copy(origin);
      p.mesh.position.x += random() * .35;
      p.time = 2.7 + random();
    },
    update(dt) {
      for (const p of pool) {
        if (p.time <= 0) continue;
        p.time -= dt;
        p.mesh.visible = p.time > 0;
        p.mesh.position.x += dt * .21;
        p.mesh.position.y += dt * .47;
        p.mesh.material.opacity = Math.min(.31,p.time / 4);
        p.mesh.scale.setScalar((4 - p.time) * .43);
      }
    },
  };
}
