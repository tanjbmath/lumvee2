import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { bridges, caches, groundHeight, resourceNodes, resourceTypes, river, sites, snowCover, walkingHeight } from '../forest/map.js';
import { placedObjects, buildings, footprintRadius, territoryBounds } from '../game/territory.js';
import { classes } from '../game/classes.js';
import { harvestDuration } from '../game/play.js';
import { addTerrain } from './terrain.js';

const models = import.meta.glob(['../assets/forest/*.glb', '../assets/forest/*.gltf'], { eager: true, query: '?url', import: 'default' });
const modelURLs = Object.fromEntries(Object.entries(models).map(([file, url]) => [file.split('/').at(-1).replace(/\.(glb|gltf)$/, ''), url]));
const mobile = () => matchMedia('(pointer: coarse), (max-width: 760px)').matches;
const modelLoader = new GLTFLoader();

function prepareAsset(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  const size = bounds.getSize(new THREE.Vector3());
  return { ...gltf, bounds, size, center: bounds.getCenter(new THREE.Vector3()) };
}

export async function createWorld(container, game, scenery) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9cb488');
  scene.fog = new THREE.Fog('#a5b68b', 42, 87);
  const woodlandFog = new THREE.Color('#a5b68b');
  const mountainFog = new THREE.Color('#bacbd8');
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 125);
  let placement = null;
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    const aspect = width / height;
    const viewHeight = placement ? Math.max(31, 28 / aspect) : aspect < 0.9 ? 31 : aspect < 1.4 ? 33 : 37;
    camera.left = -viewHeight * aspect / 2;
    camera.right = -camera.left;
    camera.top = viewHeight / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.3 : 1.65));
    renderer.setSize(width, height, false);
    if (placement) render(0);
  };
  new ResizeObserver(resize).observe(container);
  resize();

  scene.add(new THREE.HemisphereLight('#fbf1ce', '#608166', 2.03));
  const sun = new THREE.DirectionalLight('#ffdfad', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile() ? 1024 : 1536);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 0.5, far: 95 });
  sun.shadow.bias = -0.0009;
  sun.shadow.normalBias = 0.075;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const timeUniform = addTerrain(scene);
  const names = [...new Set(scenery.map(item => item.model).concat(Object.values(classes).map(item => item.model),
    'sentry', 'warden', 'tool', 'pickaxe', 'treeLarge', 'rockTall', 'enemyBlade', 'enemyAxe', 'wood', 'flint', 'cache', 'bridge', 'barricade', 'flame'))];
  const assets = Object.fromEntries(await Promise.all(names.map(async name => {
    if (!modelURLs[name]) throw new Error(`Missing Forest Epoch model: ${name}`);
    return [name, prepareAsset(await modelLoader.loadAsync(modelURLs[name]))];
  })));
  addScenery(scene, scenery, assets);

  const staticObject = (model, x, z, size, rotation = 0) => {
    const group = assetObject(assets[model], size);
    group.position.set(x, groundHeight(x, z), z);
    group.rotation.y = rotation;
    scene.add(group);
    return group;
  };
  // Stable IDs keep building meshes reusable when their position or rotation changes.
  const homesteadMeshes = new Map();
  let homesteadLayout = '';
  function syncHomestead() {
    const layout = JSON.stringify(game.progress.territory.placed);
    if (layout === homesteadLayout) {
      for (const entry of homesteadMeshes.values()) entry.mesh.visible = placement?.moving !== entry.slot;
      return;
    }
    homesteadLayout = layout;
    const desired = new Map(placedObjects(game.progress.territory).map(item => [item.slot, item]));
    for (const [slot, entry] of homesteadMeshes) {
      if (desired.get(slot)?.kind === entry.kind) continue;
      scene.remove(entry.mesh);
      homesteadMeshes.delete(slot);
    }
    for (const [slot, item] of desired) {
      if (!homesteadMeshes.has(slot)) homesteadMeshes.set(slot, { ...item, mesh: staticObject(item.model, item.x, item.z, item.size, item.turn) });
      const entry = homesteadMeshes.get(slot);
      Object.assign(entry, item);
      entry.mesh.position.set(item.x, groundHeight(item.x, item.z), item.z);
      entry.mesh.rotation.y = item.turn;
      entry.mesh.visible = placement?.moving !== slot;
    }
  }
  // Editor guides are overlays; the preview itself is the actual licensed building model.
  const b = territoryBounds;
  const borderPoints = [];
  for (const [x1,z1,x2,z2] of [[b.minX,b.minZ,b.maxX,b.minZ],[b.maxX,b.minZ,b.maxX,b.maxZ],[b.maxX,b.maxZ,b.minX,b.maxZ],[b.minX,b.maxZ,b.minX,b.minZ]]) {
    for (let i = 0; i < 50; i++) {
      const t = i / 50, x = THREE.MathUtils.lerp(x1,x2,t), z = THREE.MathUtils.lerp(z1,z2,t);
      borderPoints.push(new THREE.Vector3(x, groundHeight(x,z)+0.12, z));
    }
  }
  const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(borderPoints),
    new THREE.LineBasicMaterial({color: '#f9e4a8', depthTest: false, transparent: true, opacity: 0.95}));
  border.renderOrder = 7; border.visible = false; scene.add(border);
  const markerGeometry = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI/2);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: '#49ee86', transparent: true, opacity: 0.48, depthWrite: false });
  const circleVertices = markerGeometry.attributes.position.array.slice();
  const footprint = new THREE.Mesh(markerGeometry, markerMaterial);
  footprint.renderOrder = 6; footprint.visible = false; scene.add(footprint);
  let previewMesh = null;
  function setPlacement(next) {
    const changed = !!placement !== !!next;
    if (previewMesh && (!next || next.kind !== placement?.kind)) {
      scene.remove(previewMesh); previewMesh = null;
    }
    placement = next;
    border.visible = footprint.visible = !!next;
    if (next) {
      const spec = buildings[next.kind], pose = next.pose;
      if (!previewMesh) previewMesh = staticObject(spec.model, pose.x, pose.z, spec.size);
      const y = groundHeight(pose.x,pose.z);
      previewMesh.position.set(pose.x,y,pose.z);
      previewMesh.rotation.y = pose.angle * Math.PI / 180;
      const radius = footprintRadius(next.kind);
      const vertices = markerGeometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const x = pose.x + circleVertices[i*3]*radius, z = pose.z + circleVertices[i*3+2]*radius;
        vertices.setXYZ(i,x,groundHeight(x,z)+0.12,z);
      }
      vertices.needsUpdate = true;
      markerGeometry.computeBoundingSphere();
      markerMaterial.color.set(next.valid ? '#49ee86' : '#ff4249');
    }
    if (changed) resize();
    render(0);
  }
  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  function groundPoint(clientX, clientY) {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    cursor.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(cursor, camera);
    const ray = raycaster.ray;
    if (Math.abs(ray.direction.y) < 0.01) return null;
    let height = 0.5, point;
    for (let i=0; i<5; i++) {
      const t = (height - ray.origin.y) / ray.direction.y;
      if (t < 0) return null;
      point = ray.at(t, new THREE.Vector3());
      height = groundHeight(point.x,point.z);
    }
    return point && { x: point.x, z: point.z };
  }
  const nodes = resourceNodes.map(node => {
    const spec = resourceTypes[node.kind];
    const mesh = staticObject(spec.model, node.x, node.z, spec.size, node.turn);
    const drop = staticObject(node.kind === 'wood' ? 'wood' : 'flint', node.x, node.z, 1.6, node.turn);
    drop.visible = false;
    return { ...node, mesh, drop };
  });
  const chests = caches.map(cache => ({ ...cache, mesh: staticObject('cache', cache.x, cache.z, 1.1, Math.PI / 9) }));
  const crossings = bridges.map(bridge => addBridge(scene, bridge, assets));

  const playerModels = Object.fromEntries(Object.entries(classes).map(([id, stats]) => {
    const rig = actor(assets[stats.model], id === 'guardian' ? 2.29 : 2.17, false, id === 'mage');
    scene.add(rig.group);
    return [id, rig];
  }));
  const tool = equip(playerModels.scout, assets.tool, 0.96);
  const gatherClip = assets.hero.animations.find(clip => clip.name === '1H_Melee_Attack_Slice_Diagonal');
  const gatheringTools = Object.fromEntries(Object.entries(playerModels).map(([id, rig]) => {
    // The KayKit medium rigs share bone names; the mage's bundled clips omit melee.
    const clip = gatherClip.clone();
    const action = rig.mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    rig.clips.gather = action;
    const equipment = [];
    rig.group.traverse(object => {
      if (/^(Knife(?:_Offhand)?|1H_Sword(?:_Offhand)?|2H_Sword|2H_Staff|Badge_Shield|Rectangle_Shield|Round_Shield|Spike_Shield)$/i.test(object.name)) equipment.push({ object, visible: object.visible });
    });
    const axe = equip(rig, assets.tool, 1.15);
    const pickaxe = equip(rig, assets.pickaxe, 1.25);
    if (axe) axe.visible = false;
    if (pickaxe) pickaxe.visible = false;
    return [id, { axe, pickaxe, equipment }];
  }));
  const starterKnife = playerModels.scout.group.getObjectByName('Knife');
  const keeper = actor(assets.keeper, 2.15);
  keeper.group.position.set(sites.rowan.x, groundHeight(sites.rowan.x, sites.rowan.z), sites.rowan.z);
  keeper.group.rotation.y = 0.26;
  tintActor(keeper.group, '#fff0a0');
  scene.add(keeper.group);
  const enemies = game.enemies.map(enemy => {
    const model = actor(assets[enemy.type], enemy.type === 'warden' ? 3.05 : 1.97, true);
    equip(model, enemy.type === 'warden' ? assets.enemyAxe : assets.enemyBlade, enemy.type === 'warden' ? 1.65 : 0.92);
    const alert = attackMarker(enemy.stats.reach);
    scene.add(model.group, alert);
    return { enemy, model, alert };
  });
  const flame = staticObject('flame', sites.beacon.x, sites.beacon.z, 1.32);
  flame.position.y += 3.2;
  const glow = new THREE.PointLight('#ffaf52', 19, 10, 1.85);
  glow.position.copy(flame.position).y += 0.55;
  scene.add(glow);
  const lightMap = glowTexture();
  const beaconFlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightMap, color: '#ffb256',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  beaconFlare.position.copy(flame.position).y += 1.17;
  scene.add(beaconFlare);
  const castLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightMap, color: '#baf3fc',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  castLight.scale.setScalar(1.75);
  scene.add(castLight);
  const coveredPlayer = new THREE.Mesh(new THREE.RingGeometry(0.41, 0.54, 30).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe2a3', depthTest: false, depthWrite: false, transparent: true, opacity: 0.92 }));
  coveredPlayer.renderOrder = 4;
  scene.add(coveredPlayer);
  const tallObjects = scenery.filter(item => item.radius && item.size > 3.7);

  const viewPoint = new THREE.Vector3(game.player.x, 0, game.player.z - 3.2);
  const target = new THREE.Vector3();
  const projection = new THREE.Vector3();
  let elapsed = 0;

  function render(dt) {
    syncHomestead();
    elapsed += dt;
    timeUniform.value = elapsed;
    const { x, z, facing, roll, swing, moving, hurt } = game.player;
    const ground = walkingHeight(x, z, game.stage);
    const player = playerModels[game.classId];
    for (const model of Object.values(playerModels)) model.group.visible = model === player;
    player.group.position.set(x, ground, z);
    player.group.rotation.y = facing;
    coveredPlayer.position.set(x, ground + 0.08, z);
    coveredPlayer.visible = [...tallObjects, ...homesteadMeshes.values()].some(item => item.z - z > 0.65 && item.z - z < item.size * 0.73
      && Math.abs(item.x - x) < item.size * 0.28);
    const harvesting = game.harvest?.node.kind;
    const tools = gatheringTools[game.classId];
    for (const item of tools.equipment) item.object.visible = !harvesting && item.visible;
    if (tool) tool.visible = game.stage >= 2 && !(game.classId === 'scout' && harvesting);
    if (starterKnife) starterKnife.visible = game.stage < 2 && !(game.classId === 'scout' && harvesting);
    if (tools.axe) tools.axe.visible = harvesting === 'wood';
    if (tools.pickaxe) tools.pickaxe.visible = harvesting === 'stone';
    animate(player, harvesting ? 'gather' : roll > 0 ? 'roll' : swing > 0.03 ? 'attack' : hurt > 0.32 ? 'hurt' : moving ? 'run' : 'idle', dt, game.classStats.attackTime);
    const spell = game.player.spell;
    castLight.visible = !!spell;
    if (spell) {
      const t = Math.min(1, 1 - spell.time / 0.3);
      const boltX = THREE.MathUtils.lerp(spell.fromX, spell.x, t);
      const boltZ = THREE.MathUtils.lerp(spell.fromZ, spell.z, t);
      castLight.position.set(boltX, walkingHeight(boltX, boltZ, game.stage) + 1.2 + Math.sin(t * Math.PI) * 0.42, boltZ);
      castLight.material.opacity = 1 - t * 0.55;
    }
    animate(keeper, 'idle', dt);
    for (const { enemy, model, alert } of enemies) {
      model.group.visible = enemy.health > 0;
      const warning = enemy.health > 0 && enemy.phase === 'windup';
      if (warning && !alert.visible) placeWarning(alert, enemy, game.stage);
      alert.visible = warning;
      if (!model.group.visible) continue;
      const elevation = walkingHeight(enemy.x, enemy.z, game.stage);
      model.group.position.set(enemy.x, elevation, enemy.z);
      model.group.rotation.y = enemy.facing;
      alert.material.opacity = 0.30 + 0.38 * (1 - enemy.timer / enemy.stats.windup);
      const animation = enemy.phase === 'windup' || (enemy.phase === 'recover' && enemy.timer > enemy.stats.recovery - 0.22) ? 'attack'
        : enemy.hitFlash > 0.12 ? 'hurt' : ['chase', 'return'].includes(enemy.phase) ? 'run' : 'idle';
      animate(model, animation, dt, enemy.phase === 'windup' ? enemy.stats.windup : undefined);
    }
    for (const node of nodes) {
      node.mesh.visible = game.isResourceAvailable(node);
      const work = game.harvest?.node.id === node.id ? game.harvest : null;
      const impact = work ? Math.max(0, 1 - Math.abs(work.remaining / harvestDuration - 0.43) / 0.15) : 0;
      node.mesh.rotation.z = impact * Math.sin(elapsed * 35) * 0.045;
      node.mesh.rotation.x = impact * Math.cos(elapsed * 29) * 0.035;
      const reward = game.recentHarvest?.node.id === node.id ? game.recentHarvest : null;
      node.drop.visible = !!reward;
      if (reward) node.drop.position.y = groundHeight(node.x, node.z) + Math.sin((1 - reward.remaining / 0.65) * Math.PI) * 0.55;
    }
    for (const chest of chests) chest.mesh.visible = !game.progress.found.includes(chest.id);
    for (const crossing of crossings) crossing.barricade.visible = game.stage < crossing.stage;
    flame.visible = glow.visible = beaconFlare.visible = game.stage >= 6;
    if (flame.visible) {
      const flicker = Math.sin(elapsed * 13) * 0.08 + Math.sin(elapsed * 7) * 0.14;
      glow.intensity = 17 + flicker * 24;
      beaconFlare.scale.setScalar(2.15 + flicker);
      beaconFlare.material.opacity = 0.9 + flicker * 0.42;
    }
    if (placement) {
      target.set((b.minX+b.maxX)/2, 0, (b.minZ+b.maxZ)/2 + 2.5);
      viewPoint.copy(target);
      camera.position.set(viewPoint.x, 45, viewPoint.z + 17);
    } else {
      target.set(x, ground * 0.71, z - (mobile() ? 2.0 : 3.25));
      if (viewPoint.distanceTo(target) > 12 || dt === 0) viewPoint.copy(target);
      else viewPoint.lerp(target, 1 - Math.exp(-dt * 9));
      camera.position.set(viewPoint.x, 27 + viewPoint.y, viewPoint.z + 24);
    }
    camera.lookAt(viewPoint);
    sun.target.position.set(viewPoint.x, viewPoint.y, viewPoint.z);
    sun.position.set(viewPoint.x - 22, viewPoint.y + 38, viewPoint.z + 16);
    scene.fog.color.copy(woodlandFog).lerp(mountainFog, snowCover(x, z));
    scene.background.copy(scene.fog.color);
    renderer.render(scene, camera);
  }

  function project(site, lift) {
    projection.set(site.x, walkingHeight(site.x, site.z, game.stage) + lift, site.z).project(camera);
    return { left: (0.5 + projection.x / 2) * container.clientWidth, top: (0.5 - projection.y / 2) * container.clientHeight,
      visible: Math.abs(projection.x) < 0.91 && Math.abs(projection.y) < 0.86 && projection.z > -1 && projection.z < 1 };
  }

  return { render, project, setPlacement, groundPoint };
}

function assetObject(asset, maximum) {
  const content = clone(asset.scene);
  content.position.set(-asset.center.x, -asset.bounds.min.y, -asset.center.z);
  content.traverse(child => {
    if (child.isMesh) {
      child.castShadow = maximum > 0.7;
      child.receiveShadow = true;
    }
  });
  const group = new THREE.Group();
  group.scale.setScalar(maximum / Math.max(asset.size.x, asset.size.y, asset.size.z));
  group.add(content);
  return group;
}

function addScenery(scene, scenery, assets) {
  const grouped = new Map();
  for (const item of scenery) {
    if (!grouped.has(item.model)) grouped.set(item.model, []);
    grouped.get(item.model).push(item);
  }
  const pose = new THREE.Object3D();
  const centered = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  const tint = new THREE.Color();
  for (const [name, objects] of grouped) {
    const { scene: source, bounds, size, center } = assets[name];
    const largestDimension = Math.max(size.x, size.y, size.z);
    const tinted = objects.some(item => item.tint);
    centered.makeTranslation(-center.x, -bounds.min.y, -center.z);
    source.traverse(mesh => {
      if (!mesh.isMesh) return;
      const instances = new THREE.InstancedMesh(mesh.geometry, mesh.material, objects.length);
      instances.castShadow = !['grass', 'flowers', 'bush', 'rock'].includes(name);
      instances.receiveShadow = true;
      for (const [index, item] of objects.entries()) {
        pose.position.set(item.x, groundHeight(item.x, item.z) - (item.sink ?? 0.024), item.z);
        pose.rotation.y = item.turn ?? 0;
        pose.scale.setScalar(item.size / largestDimension);
        pose.updateMatrix();
        matrix.copy(pose.matrix).multiply(centered).multiply(mesh.matrixWorld);
        instances.setMatrixAt(index, matrix);
        if (tinted) instances.setColorAt(index, tint.set(item.tint ?? '#ffffff'));
      }
      scene.add(instances);
    });
  }
}

function addBridge(scene, bridge, assets) {
  const original = assetObject(assets.bridge, 1);
  original.scale.setScalar(1);
  // The source spans a hexagonal tile on a 30-degree diagonal.
  original.rotation.y = -Math.PI / 6;
  original.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(original, true).getSize(new THREE.Vector3());
  const span = (river.halfWidth(bridge.x) + 1.7) * 2;
  const across = bridge.halfWidth * 2;
  const bridgeMesh = new THREE.Group();
  bridgeMesh.add(original);
  bridgeMesh.scale.set(across / size.x, 0.82, span / size.z);
  bridgeMesh.position.set(bridge.x, -0.20, bridge.z);
  const barricade = new THREE.Group();
  for (const side of [-1, 1]) {
    const barrier = assetObject(assets.barricade, across + 0.45);
    const bank = bridge.z + side * (river.halfWidth(bridge.x) + 0.65);
    barrier.position.set(bridge.x, groundHeight(bridge.x, bank), bank);
    barrier.rotation.y = (assets.barricade.size.z > assets.barricade.size.x ? Math.PI / 2 : 0) + (side < 0 ? Math.PI : 0);
    barricade.add(barrier);
  }
  scene.add(bridgeMesh, barricade);
  return { ...bridge, barricade };
}

function equip(model, asset, length) {
  let hand;
  model.group.traverse(object => {
    if (/handslot[._]?r$/i.test(object.name) || /handslot[._]?r$/i.test(object.userData.name ?? '')) hand = object;
  });
  if (!hand) return;
  const tool = clone(asset.scene);
  tool.scale.setScalar(length / (model.group.scale.x * Math.max(asset.size.x, asset.size.y, asset.size.z)));
  hand.add(tool);
  return tool;
}

function actor(asset, height, hostile = false, caster = false) {
  const group = assetObject(asset, height * Math.max(asset.size.x, asset.size.y, asset.size.z) / asset.size.y);
  const mixer = new THREE.AnimationMixer(group);
  const clips = {};
  const actions = hostile ? {
    idle: [/^Idle$/, /idle/i], run: [/^Walking_A$/, /walking/i, /run/i],
    attack: [/1H_Melee_Attack_Slice_Diagonal/i, /melee_attack/i, /attack/i], hurt: [/hit_A/i, /hit/i],
  } : {
    idle: [/^Idle$/, /idle/i], run: [/^Running_A$/, /running/i, /walk/i],
    attack: caster ? [/^Spellcast_Shoot$/] : [/1H_Melee_Attack_Slice_Diagonal/i, /melee_attack/i, /attack/i],
    roll: [/^Dodge_Forward$/, /dodge/i, /roll/i], hurt: [/hit_A/i, /hit/i],
  };
  for (const [name, patterns] of Object.entries(actions)) {
    const clip = patterns.map(pattern => asset.animations.find(candidate => pattern.test(candidate.name))).find(Boolean);
    if (!clip) continue;
    const action = mixer.clipAction(clip);
    if (!['idle', 'run'].includes(name)) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    clips[name] = action;
  }
  if (hostile) tintActor(group, '#d2e5a4');
  return { group, mixer, clips };
}

function tintActor(group, color) {
  const tint = new THREE.Color(color);
  group.traverse(object => {
    if (!object.isMesh) return;
    object.material = object.material.clone();
    object.material.color.multiply(tint);
  });
}

function animate(model, requested, dt, attackDuration) {
  const action = model.clips[requested] ?? model.clips.idle;
  if (action && action !== model.playing) {
    model.playing?.fadeOut(0.13);
    const duration = requested === 'gather' ? harvestDuration : requested === 'attack' ? (attackDuration ?? 0.50) : requested === 'roll' ? 0.28 : null;
    action.reset();
    if (duration) action.setDuration(duration);
    action.fadeIn(0.13).play();
    model.playing = action;
  }
  model.mixer.update(dt);
}

function attackMarker(radius) {
  const geometry = new THREE.RingGeometry(radius * 0.89, radius, 44).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#ff8d52', transparent: true, depthWrite: false }));
  mesh.visible = false;
  return mesh;
}

function placeWarning(mesh, enemy, stage) {
  mesh.position.set(enemy.x, 0, enemy.z);
  const vertices = mesh.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    vertices.setY(i, walkingHeight(enemy.x + vertices.getX(i), enemy.z + vertices.getZ(i), stage) + 0.065);
  }
  vertices.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

function glowTexture() {
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(size / 2, size / 2, 0.8, size / 2, size / 2, size / 2);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.23, '#ffffffc4');
  glow.addColorStop(1, '#ffffff00');
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
