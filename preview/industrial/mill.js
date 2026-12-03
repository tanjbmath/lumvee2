import * as THREE from 'three';
import { assetObject, prepareAsset } from '../../src/view/models.js';
import { elevation } from '../../src/settlement/landscape.js';
import { barrowPose, barrowScale } from '../../src/settlement/logistics.js';
import { gripArm, splitBarrowGeometry } from '../../src/settlement/wheelbarrow-rig.js';
import millUrl from './assets/mill.glb?url';
import boilerUrl from './assets/boiler.glb?url';
import rollerUrl from './assets/roller.glb?url';

export const millCycle = 20;
export const millStages = ['Hauling logs to the mill','Cutting timber into planks','Loading the handcart','Delivering planks'];

export function millStage(time) {
  const t = time % millCycle;
  return t < 6 ? 0 : t < 11 ? 1 : t < 13 ? 2 : 3;
}
const lerp = THREE.MathUtils.lerp;
const limit = THREE.MathUtils.clamp;
const industry = new Set(['industry']);

function fittings(group) {
  const iron = new THREE.MeshStandardMaterial({color:'#43565a',metalness:.2,roughness:.65});
  const brass = new THREE.MeshStandardMaterial({color:'#b78145',metalness:.26,roughness:.58});
  const add = (parent,geometry,material,x,y,z) => {
    const piece = new THREE.Mesh(geometry,material);
    piece.position.set(x,y,z);
    piece.castShadow = true;
    piece.receiveShadow = true;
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
  add(group,new THREE.BoxGeometry(.27,.57,.26),iron,.05,.29,3.76);
  const lever = new THREE.Group();
  lever.position.set(.05,.58,3.76);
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

function addCart(group, object, plankStack) {
  const cart=object('wheelbarrow',barrowScale,group);
  const rig=cart.getObjectByName('wheelbarrow');
  const {body,rotating,center,radius}=splitBarrowGeometry(rig.geometry);
  rig.geometry=body;
  const wheel = new THREE.Mesh(rotating,rig.material);
  wheel.position.copy(center);
  rig.add(wheel);
  const stack=assetObject(plankStack,.63/cart.scale.x);
  stack.position.set(0,.14,-.025);
  stack.rotation.y=Math.PI/2;
  rig.add(stack);
  const handles=[-.079,.079].map(x=>{
    const handle=new THREE.Object3D();
    handle.position.set(x,.154,-.202);
    rig.add(handle);
    return handle;
  });
  return {cart,wheel,stack,handles,radius:radius*cart.scale.x};
}

function poseWorker(actor,look,point,motion,tool,dt,floor) {
  actor.group.position.set(point.x,floor(point.x,point.z),point.z);
  actor.group.rotation.y=look;
  for (const [name,mesh] of actor.tools) mesh.visible=name===tool;
  const action=actor.clips[motion];
  if (actor.running!==action) {
    action.reset().play();
    if (actor.running) {
      actor.running.fadeOut(.15);
      action.fadeIn(.15);
    }
    if (motion==='pick' || motion==='drop') action.setDuration(1.1);
    actor.running=action;
  }
  actor.mixer.update(dt);
  if (tool && motion==='walk') actor.lockCarry();
}

export async function prepareTimberworks({object,loader,loadUpgradeAsset,createWorker,dressWorker}) {
  const [mill,boiler,roller,plankStack] = await Promise.all([
    ...[millUrl,boilerUrl,rollerUrl].map(url=>loader.loadAsync(url).then(prepareAsset)),
    loadUpgradeAsset('woodPlankStack'),
  ]);
  return {
    mount(pose,group) {
      if (pose.id!=='shop') return null;
      const place = (asset,size,x,z,y=0,angle=0) => {
        const prop=assetObject(asset,size);
        prop.position.set(x,y,z);
        prop.rotation.y=angle;
        group.add(prop);
        return prop;
      };
      const floor = (x,z) => {
        const s=Math.sin(pose.angle),c=Math.cos(pose.angle);
        return elevation(pose.x+x*c+z*s,pose.z+z*c-x*s)-elevation(pose.x,pose.z);
      };
      place(mill,4.55,0,-.25);
      place(boiler,1.65,2.45,.18,.04);
      for (const x of [-.87,.75]) for (const z of [2.35,3.40]) place(roller,1.06,x,z,.02);
      object('wood',1.14,group,-2.56,3.95,floor(-2.56,3.95),.85);
      object('wood',.94,group,-2.45,4.60,floor(-2.45,4.60),1.15);
      object('barrel',.82,group,2.62,1.42,floor(2.62,1.42));
      object('bucket',.40,group,2.38,1.95,floor(2.38,1.95));
      object('crate',.60,group,2.46,3.38,floor(2.46,3.38),.18);
      const {wheel,lever} = fittings(group);
      const smoke = chimneyPuffs(group);
      const log=object('wood',.95,group,-.87,3.35,.48,Math.PI/2);
      const planks=place(plankStack,.78,.75,2.24,.47,Math.PI/2);
      const stock=place(plankStack,1.20,2.45,7.54,floor(2.45,7.54),.12);
      const {cart,wheel:cartWheel,stack,handles,radius} = addCart(group,object,plankStack);
      const workers = [
        {id:'preview-loader',model:'hero',role:'builder',tint:'#c9d2b2'},
        {id:'preview-millwright',model:'guardian',role:'staff',tint:'#e2bc8e'},
        {id:'preview-carter',model:'keeper',role:'trade',tint:'#bddad4'},
      ].map(worker=>createWorker(group,{...worker,sector:'industry',facing:0}));
      const [loaderActor,operator,carter]=workers;
      const gripTarget=new THREE.Vector3();
      return (dt,time) => {
        const t=time%millCycle, stage=millStage(time), working=stage===1;
        for (const actor of workers) dressWorker(actor,industry);
        const carry=limit((t-1.4)/3.8,0,1);
        const goBack=limit((t-7.4)/3.0,0,1);
        poseWorker(loaderActor,t<1.4 ? -1.1 : t<6 ? 2.53 : -.63,
          {x:lerp(lerp(-2.33,-1.47,carry),-2.33,goBack),z:lerp(lerp(5.0,3.91,carry),5,goBack)},
          t<1.1?'pick':t<5.2?'walk':t<6.3?'drop':t>=7.4 && t<10.4?'walk':'idle',
          t>1 && t<5.8?'wood':null,dt,floor);
        poseWorker(operator,Math.PI,{x:.07,z:4.27},working?'talk':'idle',null,dt,floor);
        lever.rotation.x=working ? -.33+.28*Math.sin(t*4) : -.33;

        log.visible=t>=5.7 && t<9;
        log.position.z=lerp(3.64,1.97,limit((t-5.7)/3.3,0,1));
        planks.visible=t>=8.8 && t<12.45;
        planks.position.z=lerp(1.91,3.70,limit((t-8.8)/2.4,0,1));
        wheel.rotation.z=-time*.82-Math.sin(t*Math.PI/10)*.48;
        smoke(time,working);

        const outbound=limit((t-13)/3.2,0,1);
        const inbound=limit((t-17.35)/2.02,0,1);
        const z=lerp(4.73,7.16,outbound)-2.43*inbound;
        const angle=Math.PI*(limit((t-16.56)/.79,0,1)+limit((t-19.37)/.63,0,1));
        const hauling=t>=13 && t<16.2 || t>=17.35 && t<19.37;
        const point={x:1.46,z};
        poseWorker(carter,t>=11 && t<13 ? -1.3 : angle,point,
          t>=11 && t<12.1?'pick':t>=12.1 && t<13?'drop':hauling?'walk':'idle',
          t>=12.05 && t<12.7?'wood':null,dt,floor);
        const location=barrowPose(point,angle);
        cart.position.set(location.x,floor(location.x,location.z),location.z);
        cart.rotation.y=angle;
        cartWheel.rotation.x=-2.43*(outbound+inbound)/radius;
        stack.visible=t>=12.65 && t<17.15;
        stock.visible=t>=17.15 || t<8.8;
        if (hauling) {
          group.updateWorldMatrix(true,true);
          carter.grips.forEach(({slot,joints},i)=>gripArm(slot,joints,handles[i].getWorldPosition(gripTarget)));
        }
      };
    },
  };
}
