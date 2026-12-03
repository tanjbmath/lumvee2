import * as THREE from 'three';
import { elevation, randomSource } from './landscape.js';
import { activeTownIncident } from './town-incidents.js';
import { incidentWorkerPose, planIncidentWorkers } from './town-incident-workers.js';

const effects = {
  fire: { color:'#5d544b', count:24, spread:1.25, height:4.8, drift:2.15, cycle:3.5 },
  drought: { color:'#debc78', count:24, spread:4.5, height:.69, drift:4, cycle:3 },
  storm: { color:'#b4e3ff', count:42, spread:6.8, height:6.5, drift:1.5, cycle:1.11 },
};
const watering = { color:'#b4e3ff', count:12, spread:2.4, height:.65, drift:.5, cycle:1.2 };
const props = {
  outbreak: [['crate',.66,0,0,0],['mug',.22,.75,.1,0],['crate',.55,1,.5,.2]],
  drought: [['bucket',.66,0,0,0],['bucket',.51,.75,.16,0]],
  fire: [['bucket',.64,-.7,.36,0],['bucket',.56,.85,-.18,.16]],
  accident: [['crate',.8,0,0,.9],['crate',.66,-.96,.35,-.66],
    ['crate',.65,.83,.26,.48],['sack',.65,.47,-.77,.56]],
};

function makeFlames(group) {
  const rings = [[0,.12,0],[.23,.27,-.05],[.52,.18,.07],[.77,.11,-.04],[1,.006,.13]];
  const vertices = [], faces = [];
  for (const [height,radius,bend] of rings) {
    for (let i=0;i<7;i++) {
      const angle = i*Math.PI*2/7;
      vertices.push(Math.cos(angle)*radius+bend,height,Math.sin(angle)*radius);
    }
  }
  for (let ring=0;ring<rings.length-1;ring++) {
    for (let i=0;i<7;i++) {
      const a=7*ring+i, b=7*ring+(i+1)%7;
      faces.push(a,a+7,b,b,a+7,b+7);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const outer = new THREE.MeshBasicMaterial({color:'#ff711e',toneMapped:false});
  const inner = new THREE.MeshBasicMaterial({color:'#ffdc65',toneMapped:false});
  return [[-.44,.06,1.12],[.03,-.18,1.42],[.49,.13,.74]].map(([x,z,height],i)=>{
    const flame = new THREE.Group();
    flame.position.set(x,.07,z);
    flame.rotation.y = i*1.2;
    flame.add(new THREE.Mesh(geometry,outer));
    const core = new THREE.Mesh(geometry,inner);
    core.position.z = .15;
    core.scale.set(.73,.67,.73);
    flame.add(core);
    group.add(flame);
    return {flame,height};
  });
}

function workerAlertMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const context = canvas.getContext('2d');
  context.lineJoin = 'round';
  context.lineWidth = 5;
  context.fillStyle = '#b24b26';
  context.strokeStyle = '#ffe6b2';
  context.beginPath();
  context.moveTo(48,8);
  context.lineTo(86,45);
  context.lineTo(48,87);
  context.lineTo(10,45);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#fff3d0';
  context.beginPath();
  context.roundRect(44,24,8,28,4);
  context.fill();
  context.beginPath();
  context.arc(48,63,4.5,0,Math.PI*2);
  context.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({map,depthWrite:false,toneMapped:false});
}

export function createTownIncidentScene(scene, object, makeWorker, dressWorker, reducedMotion) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const placements = {
    outbreak:[.45,3.15], drought:[.4,3.2], fire:[1.35,2.9], storm:[0,0], accident:[.7,2.65],
  };
  const items = Object.fromEntries(Object.entries(props).map(([kind,placements]) => {
    const holder = new THREE.Group();
    holder.visible = false;
    group.add(holder);
    const models = placements.map(([name,size,x,z,angle]) => object(name,size,holder,x,z,.05,angle));
    return [kind,{holder,models,placements}];
  }));
  const flames = makeFlames(group);
  const fireGlow = new THREE.PointLight('#ff8b29',0,5.4,2);
  fireGlow.position.set(0,.9,0);
  group.add(fireGlow);
  const embers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshBasicMaterial({color:'#ffbc43',toneMapped:false}),15);
  embers.frustumCulled = false;
  embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(embers);
  const stormCloud = new THREE.Group();
  const cloudGeometry = new THREE.IcosahedronGeometry(1,1);
  const cloudMaterial = new THREE.MeshStandardMaterial({color:'#738b9e',roughness:1});
  for (const [x,y,z,size] of [[-1.5,0,.0,1.1],[-.38,.2,-.14,1.35],[.75,.06,.15,1.27],[1.55,-.18,0,.94],[.2,.58,-.25,.93]]) {
    const puff = new THREE.Mesh(cloudGeometry,cloudMaterial);
    puff.position.set(x,y,z);
    puff.scale.set(size,size*.6,size*.82);
    stormCloud.add(puff);
  }
  group.add(stormCloud);
  const puddles = new THREE.Group();
  const puddleGeometry = new THREE.CircleGeometry(1,14);
  const puddleMaterial = new THREE.MeshBasicMaterial({color:'#719dc0',transparent:true,opacity:.45,depthWrite:false});
  for (const [x,z,size] of [[-2.6,2.1,.65],[2.3,2.5,.83],[-2.2,-1.7,.53]]) {
    const puddle = new THREE.Mesh(puddleGeometry,puddleMaterial);
    puddle.rotation.x = -Math.PI/2;
    puddle.position.set(x,.06,z);
    puddle.scale.set(size,size*.63,1);
    puddles.add(puddle);
  }
  group.add(puddles);
  const pool = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.42,depthWrite:false}),42);
  pool.count = 0;
  pool.frustumCulled = false;
  pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(pool);
  const random = randomSource(775);
  const seeds = Array.from({length:42},()=>[random(),random(),random()]);
  const dummy = new THREE.Object3D();
  const waterOrigin = new THREE.Vector3();
  const sprays = new THREE.InstancedMesh(embers.geometry,
    new THREE.MeshBasicMaterial({color:'#98eaff',toneMapped:false}),16);
  sprays.count = 0;
  sprays.frustumCulled = false;
  sprays.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(sprays);
  const crew = [];
  let badgeMaterial, lastPlans, lastIncident, lastLayout;
  let currentKind, currentEffect;

  function updateWorkers(incident, state, getPlacements, layout, medievalDistricts, dt) {
    for (const actor of crew) actor.group.visible = false;
    sprays.count = 0;
    if (!incident) return;
    if (incident.active !== lastIncident || lastLayout !== layout) {
      lastPlans = planIncidentWorkers(incident,getPlacements(),state.ownedPlots);
      lastIncident = incident.active;
      lastLayout = layout;
    }
    for (const plan of lastPlans) {
      const pose = incidentWorkerPose(plan,incident.elapsed,incident.recovering,reducedMotion.matches);
      if (!pose) continue;
      const actor = crew[plan.index] ??= makeWorker(plan.index);
      if (!actor.incidentBadge) {
        badgeMaterial ??= workerAlertMaterial();
        actor.incidentBadge = new THREE.Sprite(badgeMaterial);
        actor.incidentBadge.position.y = 2.16/actor.group.scale.y;
        actor.incidentBadge.scale.setScalar(.7/actor.group.scale.y);
        actor.group.add(actor.incidentBadge);
      }
      actor.person.sector = incident.spec.sector;
      dressWorker(actor,medievalDistricts);
      actor.group.visible = true;
      actor.group.position.set(pose.x,elevation(pose.x,pose.z),pose.z);
      actor.group.rotation.y = pose.facing;
      actor.incidentBadge.visible = Boolean(pose.alert);
      for (const [tool,item] of actor.tools) item.visible = pose.tool === tool;
      const action = actor.clips[pose.motion];
      if (actor.running !== action) {
        actor.running?.fadeOut(.12);
        action.reset().fadeIn(.12).play();
        if (['water','pick','drop','pour'].includes(pose.motion)) action.setDuration(1.6);
        action.time = Math.min(pose.clipTime ?? 0, action.getClip().duration*.9);
        actor.running = action;
      }
      actor.mixer.update(dt);
      if (pose.tool && pose.motion==='walk') actor.lockCarry();
      if (pose.motion==='water' && pose.clipTime > .35) {
        actor.hand.getWorldPosition(waterOrigin);
        const fire = incident.active.kind==='fire';
        const toX = fire ? group.position.x : pose.x+Math.sin(pose.facing)*1.35;
        const toZ = fire ? group.position.z : pose.z+Math.cos(pose.facing)*1.35;
        const toY = elevation(toX,toZ)+.12;
        for (let i=0;i<8;i++) {
          const t = (pose.clipTime*2.7+i/8)%1;
          dummy.position.set(THREE.MathUtils.lerp(waterOrigin.x,toX,t),
            THREE.MathUtils.lerp(waterOrigin.y,toY,t)+Math.sin(t*Math.PI)*.23,
            THREE.MathUtils.lerp(waterOrigin.z,toZ,t)+(seeds[i][1]-.5)*t*.45);
          dummy.scale.setScalar(.045+(1-t)*.033);
          dummy.updateMatrix();
          sprays.setMatrixAt(sprays.count++,dummy.matrix);
        }
      }
    }
    if (sprays.count) sprays.instanceMatrix.needsUpdate = true;
  }

  return (state, getPlacements, layout, medievalDistricts, dt) => {
    const incident = activeTownIncident(state);
    group.visible = Boolean(incident);
    if (!incident) {
      updateWorkers(null,state,getPlacements,layout,medievalDistricts,dt);
      return;
    }
    const {active,site,spec,elapsed,recovering} = incident;
    const {kind} = active;
    const motion = reducedMotion.matches ? .8 : elapsed;
    const [dx,dz] = placements[kind];
    const x = site.x + dx*Math.cos(site.angle) + dz*Math.sin(site.angle);
    const z = site.z - dx*Math.sin(site.angle) + dz*Math.cos(site.angle);
    group.position.set(x,elevation(x,z),z);
    group.rotation.y = site.angle;
    updateWorkers(incident,state,getPlacements,layout,medievalDistricts,dt);
    if (kind !== currentKind) {
      for (const [id,{holder}] of Object.entries(items)) holder.visible = id === kind;
      currentKind = kind;
    }
    if (kind === 'accident') {
      items.accident.models.forEach((model,i) => {
        const [, ,x,z] = items.accident.placements[i];
        model.position.set(recovering ? .6*i-.7 : x,.09,recovering ? .45 : z);
        model.rotation.z = recovering ? 0 : [.72,-.61,.3,-.21][i];
      });
    }
    const burning = kind==='fire' && !recovering;
    for (const [i,{flame,height}] of flames.entries()) {
      flame.visible = burning;
      flame.scale.set(1+.1*Math.sin(motion*4+i),height*(.84+.16*Math.sin(motion*5+i)),1);
    }
    fireGlow.intensity = burning ? 9.5+Math.sin(motion*4)*1.6 : 0;
    embers.count = burning ? 15 : 0;
    for (let i=0;i<embers.count;i++) {
      const [x,z,offset] = seeds[i];
      const life = (motion*.55+offset)%1;
      dummy.position.set((x-.5)*(1+life),.48+life*2.55,(z-.5)*.9);
      dummy.scale.setScalar((.032+x*.04)*(1-life*.72));
      dummy.rotation.z = life*4;
      dummy.updateMatrix();
      embers.setMatrixAt(i,dummy.matrix);
    }
    if (burning) embers.instanceMatrix.needsUpdate = true;
    const fade = recovering ? Math.max(.08,(1-elapsed/spec.duration)/.35) : 1;
    stormCloud.visible = kind==='storm';
    stormCloud.position.set(-.6+Math.sin(motion*.51)*.65,5.25,0);
    stormCloud.scale.setScalar(.72+fade*.28);
    puddles.visible = kind==='storm';
    if (puddles.visible) puddleMaterial.opacity = .45*fade;
    const effect = kind==='drought' && recovering ? watering : effects[kind];
    if (effect !== currentEffect) {
      if (effect) pool.material.color.set(effect.color);
      currentEffect = effect;
    }
    pool.count = effect?.count ?? 0;
    if (!effect) return;
    const falling = kind==='storm' || effect===watering;
    for (let i=0;i<effect.count;i++) {
      const [rx,rz,offset] = seeds[i];
      const t = (motion/effect.cycle+offset)%1;
      dummy.position.set((rx-.5)*effect.spread + t*effect.drift,
        .12 + (falling ? 1-t : t)*effect.height,(rz-.5)*effect.spread);
      const size = (falling ? .065 : .15+t*.34)*fade;
      dummy.scale.set(size,kind==='storm' ? size*6.6 : size*.77,size);
      dummy.rotation.z = falling ? -.22 : 0;
      dummy.updateMatrix();
      pool.setMatrixAt(i,dummy.matrix);
    }
    pool.instanceMatrix.needsUpdate = true;
    pool.material.opacity = .48*fade;
  };
}
