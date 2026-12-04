import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {bridgeLane} from './definitions.js';
import {elevation} from './landscape.js';
import {santaGiftSeconds} from './santa-visit.js';

const red='#cc3f3d', fur='#fff0d2';
const ground=(x,z)=>bridgeLane(x,z)?Math.max(.03,elevation(x,z)):elevation(x,z);
const height=1.89;

export function createSantaVisual(scene,assets,person){
  const group=new THREE.Group(),ownedGeometry=new Set(),ownedMaterial=new Set();
  group.name='santa-visitor';
  const matte=(color)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.79});ownedMaterial.add(m);return m;};
  const cloth=matte(red),cream=matte(fur),belt=matte('#46343b'),gold=matte('#e6b658');
  const source=assets.keeper;
  const model=assetObject(source,height*Math.max(...source.size)/source.size.y);
  group.add(model);scene.add(group);
  let hat;
  model.traverse(node=>{
    if(!node.isMesh)return;
    node.frustumCulled=false;
    if(/_Hat/i.test(node.name)){hat=node;node.visible=false;}
    else if(/_Cape|Staff|Wand|Book/i.test(node.name))node.visible=false;
    else if(/_Body|_Arm/.test(node.name))node.material=cloth;
    else if(/_Leg/.test(node.name))node.material=belt;
  });
  function piece(parent,geometry,material,x,y,z){
    ownedGeometry.add(geometry);
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function ball(parent,material,x,y,z,sx,sy,sz){
    const m=piece(parent,new THREE.SphereGeometry(1,16,10),material,x,y,z);
    m.scale.set(sx,sy,sz);return m;
  }
  const box=(parent,material,x,y,z,w,h,d)=>piece(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  if(hat?.parent){
    const head=hat.parent, cap=new THREE.Group();
    cap.position.copy(hat.position);cap.position.y+=.112;
    cap.rotation.z=-.09;head.add(cap);
    ball(cap,cream,0,.025,0,.666,.176,.634);
    const conical=new THREE.LatheGeometry([[0,.09],[.586,.09],[.57,.23],[.47,.42],[.31,.61],[.17,.75],[0,.80]].map(([r,y])=>new THREE.Vector2(r,y)),24);
    const positions=conical.attributes.position;
    for(let i=0;i<positions.count;i++){
      const y=positions.getY(i);positions.setX(i,positions.getX(i)+.41*y*y);
    }
    conical.computeVertexNormals();
    piece(cap,conical,cloth,0,0,0);
    ball(cap,cream,.27,.79,0,.171,.161,.16);
    // The beard and moustache are attached to the head, not world-space.
    ball(head,cream,0,.10,.392,.414,.23,.176);
    ball(head,cream,0,-.038,.409,.277,.205,.156);
    ball(head,cream,-.129,.220,.491,.16,.068,.072).rotation.z=.14;
    ball(head,cream,.129,.220,.491,.16,.068,.072).rotation.z=-.14;
  }
  box(group,belt,0,.488,.211,.453,.075,.037);
  box(group,gold,0,.493,.237,.106,.079,.021);
  box(group,belt,0,.493,.251,.058,.036,.009);
  const pack=assetObject(assets.sack,.57);pack.position.set(-.03,.48,-.37);pack.rotation.x=1.0;group.add(pack);

  const gift=new THREE.Group(), coin=new THREE.Group();
  gift.add(assetObject(assets.sack,.56),coin);scene.add(gift);gift.visible=false;
  for(const [x,y,z,f] of [[-.09,.195,.10,.15],[0,.225,.12,-.19],[.09,.187,.095,-.02]]){
    const disk=piece(coin,new THREE.CylinderGeometry(.069,.069,.021,16),gold,x,y,z);
    disk.rotation.set(1.14,f,f);
  }
  const mixer=new THREE.AnimationMixer(model);
  function action(name){
    const clip=[...source.animations,...assets.workAnimations.animations].find(item=>item.name===name);
    return clip?mixer.clipAction(clip):null;
  }
  const idle=action('Idle'),walk=action('Walking_A')??idle,cheer=action('Cheer')??idle;
  let active=idle,drop=null;
  active?.play();
  function giftAt(time){
    drop={x:person.x+.65*Math.cos(person.facing)+.33*Math.sin(person.facing),
      z:person.z-.65*Math.sin(person.facing)+.33*Math.cos(person.facing),time};
    return drop;
  }
  function draw(dt,visible,time,reduced){
    group.visible=visible;
    group.position.set(person.x,ground(person.x,person.z),person.z);
    group.rotation.y=person.facing;
    const age=drop ? time-drop.time : Infinity;
    const next=age<1.15&&!reduced ? cheer : person.moving ? walk : idle;
    if(visible){
      if(next!==active){active?.fadeOut(.12);next?.reset().fadeIn(.12).play();active=next;}
      mixer.update(dt);
    }
    gift.visible=Boolean(drop)&&age>=0&&age<santaGiftSeconds;
    if(gift.visible){
      const fall=reduced ? 1 : Math.min(1,age/.43);
      gift.position.set(drop.x,ground(drop.x,drop.z)+(1-fall*fall)*.69,drop.z);
      gift.rotation.y=.38;
      gift.scale.setScalar(Math.min(1,Math.max(.5,(santaGiftSeconds-age)*3)));
    }
  }
  return {person,group,height,draw,giftAt,dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(model);group.removeFromParent();gift.removeFromParent();
    ownedGeometry.forEach(g=>g.dispose());ownedMaterial.forEach(m=>m.dispose());
  }};
}
