import * as THREE from 'three';
import { assetObject } from '../view/models.js';
import { eraModel } from './building-eras.js';
import { millStations } from './industrial-work.js';

const lerp = THREE.MathUtils.lerp;
const limit = THREE.MathUtils.clamp;

function fittings(group,leverX) {
  const iron = new THREE.MeshStandardMaterial({color:'#43565a',metalness:.2,roughness:.65});
  const brass = new THREE.MeshStandardMaterial({color:'#b78145',metalness:.26,roughness:.58});
  const add = (parent,geometry,material,x,y,z) => {
    const piece = new THREE.Mesh(geometry,material);
    piece.position.set(x,y,z);
    piece.castShadow = true;
    piece.receiveShadow = true;
    piece.userData.ownsGeometry = true;
    piece.userData.ownsMaterial = true;
    parent.add(piece);
    return piece;
  };
  const wheel = new THREE.Group();
  wheel.position.set(1.86,.98,1.80);
  group.add(wheel);
  add(wheel,new THREE.TorusGeometry(.44,.063,6,22),iron,0,0,0);
  add(wheel,new THREE.CylinderGeometry(.12,.12,.16,10),brass,0,0,0).rotation.x=Math.PI/2;
  for (let i=0;i<6;i++) {
    const arm = new THREE.Group();
    arm.rotation.z = i*Math.PI/3;
    wheel.add(arm);
    add(arm,new THREE.BoxGeometry(.052,.39,.065),brass,0,.21,0);
  }
  add(group,new THREE.BoxGeometry(.43,.89,.36),iron,1.86,.46,1.68);
  add(group,new THREE.BoxGeometry(.27,.57,.26),iron,leverX,.29,3.76);
  const lever = new THREE.Group();
  lever.position.set(leverX,.58,3.76);
  add(lever,new THREE.CylinderGeometry(.032,.034,.36,8),iron,0,.15,0);
  add(lever,new THREE.IcosahedronGeometry(.088,1),brass,0,.35,0);
  group.add(lever);
  const pipe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.93,.91,.2),new THREE.Vector3(2.93,1.49,.2),
    new THREE.Vector3(2.54,1.57,.23),new THREE.Vector3(1.48,1.57,.27),
  ]);
  add(group,new THREE.TubeGeometry(pipe,18,.073,8),brass,0,0,0);
  return { wheel,lever };
}

function chimneyPuffs(group) {
  const geometry = new THREE.IcosahedronGeometry(1,1);
  const puffs = Array.from({length:8},(_,i)=>{
    const material = new THREE.MeshBasicMaterial({color:i%2?'#f0e6cc':'#d6cec0',transparent:true,depthWrite:false});
    const puff = new THREE.Mesh(geometry,material);
    puff.userData.ownsGeometry = i===0;
    puff.userData.ownsMaterial = true;
    group.add(puff);
    return puff;
  });
  return (t,working) => puffs.forEach((puff,i)=>{
    const age = (t/(working?3.6:5.2)+i/puffs.length)%1;
    puff.position.set(lerp(.69,2.15,age)+(i%2)*.32,3.36+age*2.15,-.75+age*.4);
    puff.scale.setScalar(.13+age*.36);
    puff.material.opacity = (1-age)*.48;
  });
}

export function industrialAssets(pose) {
  const model = eraModel(pose);
  if (model==='industrial/open') return [];
  return pose.kind === 'joinery'
    ? [model,'industrial/boiler','industrial/roller','woodPlankStack']
    : [model];
}

export function installIndustrialSite(pose, group, { extras, object, workerAtMill, frontOpen, dust, modern = false }) {
  const yard = new THREE.Group();
  group.add(yard);
  const add = (key,size,x,z,y=0,angle=0,parent=yard) => {
    const prop = assetObject(extras.get(key),size);
    prop.position.set(x,y,z);
    prop.rotation.y = angle;
    parent.add(prop);
    return prop;
  };
  const {feed,output,intake,outlet} = millStations;
  const mill = modern ? null : add('industrial/mill',4.25,0,0,0,0,group);
  if (!modern) add('industrial/boiler',1.12,1.91,.18,.04,0,group);
  for (const x of [feed,output]) for (const z of [2.35,3.40]) add('industrial/roller',1.06,x,z,.02);
  object('wood',1.14,yard,-2.19,2.87,.02,.85);
  object('barrel',.82,yard,2.61,1.42,.02);
  object('bucket',.40,yard,2.38,1.95,.02);
  object('crate',.6,yard,2.37,2.63,.02,.18);
  const {wheel,lever} = fittings(yard,feed-.28);
  const smoke = modern ? () => {} : chimneyPuffs(group);
  const log = object('wood',.9,yard,feed,intake,.48,Math.PI/2);
  const planks = add('woodPlankStack',.78,output,outlet,.47,Math.PI/2);
  let rotation = 0, lastBeat = -1;
  const chipPoint = new THREE.Vector3(output,.67,2.13);
  return {
    structure:mill,
    animate(dt,time) {
      yard.visible = frontOpen(pose);
      const worker = workerAtMill(pose.id);
      const {phase,elapsed=0,duration=1} = worker ?? {};
      const working = phase==='millCut';
      const progress = limit(elapsed/Math.max(.01,duration),0,1);
      rotation -= dt*(working?2.65:.24);
      wheel.rotation.z = rotation;
      lever.rotation.x = working ? -.31+Math.sin(elapsed*5)*.33 : -.31;
      smoke(time,working);
      log.visible = phase==='millFeed' && progress>=.52 || working && progress<.68;
      log.position.z = working ? lerp(intake,1.72,limit(progress/.68,0,1)) : intake;
      planks.visible = working && progress>=.61 || phase==='millCollect' || phase==='millPick' && progress<.62;
      planks.position.z = working ? lerp(outlet,3.64,limit((progress-.61)/.39,0,1)) : 3.64;
      const beat = Math.floor(elapsed/.42);
      if (working && dt && beat!==lastBeat && progress>.21 && progress<.91) {
        dust(group.localToWorld(chipPoint.clone()));
        lastBeat = beat;
      }
      if (!working) lastBeat = -1;
    },
  };
}
