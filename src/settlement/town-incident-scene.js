import * as THREE from 'three';
import { elevation, randomSource } from './landscape.js';
import { activeTownIncident } from './town-incidents.js';

const effects = {
  fire: { color:'#635f59', count:14, spread:1.5, height:4, drift:1.6, cycle:3.5 },
  drought: { color:'#ddbd77', count:15, spread:4.2, height:.65, drift:4, cycle:3 },
  storm: { color:'#b4e3ff', count:25, spread:5.6, height:6, drift:1.5, cycle:1.15 },
};
const watering = { color:'#b4e3ff', count:12, spread:2.4, height:.65, drift:.5, cycle:1.2 };
const props = {
  outbreak: [['crate',.66,0,0,0],['mug',.22,.75,.1,0],['crate',.55,1,.5,.2]],
  drought: [['bucket',.66,0,0,0],['bucket',.51,.75,.16,0]],
  fire: [['bucket',.64,-.7,.36,0],['bucket',.56,.85,-.18,.16]],
  accident: [['crate',.8,0,0,.9],['crate',.66,-.96,.35,-.66],
    ['crate',.65,.83,.26,.48],['sack',.65,.47,-.77,.56]],
};

export function createTownIncidentScene(scene, object, reducedMotion) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const placements = {
    outbreak:[.45,3], drought:[.4,3.2], fire:[1.1,2.1], storm:[0,0], accident:[.7,2.65],
  };
  const items = Object.fromEntries(Object.entries(props).map(([kind,placements]) => {
    const holder = new THREE.Group();
    holder.visible = false;
    group.add(holder);
    const models = placements.map(([name,size,x,z,angle]) => object(name,size,holder,x,z,.05,angle));
    return [kind,{holder,models,placements}];
  }));
  const flames = [-.36,.28].map((x,i)=>object('flame',.77-i*.19,group,x,0,.05,i*.7));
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
    new THREE.MeshBasicMaterial({transparent:true,opacity:.42,depthWrite:false}),25);
  pool.count = 0;
  pool.frustumCulled = false;
  pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(pool);
  const random = randomSource(775);
  const seeds = Array.from({length:25},()=>[random(),random(),random()]);
  const dummy = new THREE.Object3D();
  let currentKind, currentEffect;
  return state => {
    const incident = activeTownIncident(state);
    group.visible = Boolean(incident);
    if (!incident) return;
    const {active,site,spec,elapsed,recovering} = incident;
    const {kind} = active;
    const motion = reducedMotion.matches ? .8 : elapsed;
    const [dx,dz] = placements[kind];
    const x = site.x + dx*Math.cos(site.angle) + dz*Math.sin(site.angle);
    const z = site.z - dx*Math.sin(site.angle) + dz*Math.cos(site.angle);
    group.position.set(x,elevation(x,z),z);
    group.rotation.y = site.angle;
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
    for (const [i,flame] of flames.entries()) {
      flame.visible = kind==='fire' && !recovering;
      if (flame.visible) flame.scale.y = flame.scale.x*(.88+.11*Math.sin(motion*5+i));
    }
    const fade = recovering ? Math.max(.08,(1-elapsed/spec.duration)/.35) : 1;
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
