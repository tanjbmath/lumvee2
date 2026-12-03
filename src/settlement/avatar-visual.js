import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {elevation} from './landscape.js';
import {bridgeLane,settlementBounds} from './definitions.js';
import {avatarGoods,readAvatarLook} from './avatar-profile.js';

const height=1.84;
const matte=color=>new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.09});
function circlePoints(count,fn){return Array.from({length:count},(_,i)=>fn(2*Math.PI*i/count,i));}
function badgeShape(kind){
  const points=kind==='moon'?[
    ...Array.from({length:20},(_,i)=>{const t=.47+Math.PI*1.67*i/19;return [.075*Math.cos(t),.075*Math.sin(t)];}),
    ...Array.from({length:15},(_,i)=>{const t=5.61-5.05*i/14;return [.031+.052*Math.cos(t),.052*Math.sin(t)];}),
  ]:kind==='oak-leaf' ? circlePoints(12,(a,i)=>{ const f=i%2 ? .75 : 1;return [.048*f*Math.cos(a),.082*f*Math.sin(a)];}) :
    circlePoints(kind==='sunburst'?16:10,(a,i)=>{const r=i%2 ? .035 : .081;return [r*Math.sin(a),r*Math.cos(a)];});
  const path=new THREE.Shape();
  for(const [[x,y],i] of points.map((p,i)=>[p,i]))i===0?path.moveTo(x,y):path.lineTo(x,y);
  path.closePath();return new THREE.ShapeGeometry(path);
}

function plate(parent,x,y,z,color,emblem,flipped=false){
  const crest=new THREE.Group();
  crest.name=flipped?'avatar-crest-back':'avatar-crest-front';parent.add(crest);
  crest.position.set(x,y,z);
  crest.rotation.y=flipped?Math.PI:0;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.112,.108,.036,18),matte('#bd8643'));
  base.rotation.x=Math.PI/2;
  const disk=new THREE.Mesh(new THREE.CircleGeometry(.087,18),matte('#324f49'));
  disk.position.z=.019;
  const mark=new THREE.Mesh(badgeShape(emblem),matte(color));mark.position.z=.024;
  for(const mesh of [base,disk,mark]){
    mesh.userData.avatarGeometry=true;
    mesh.userData.avatarMaterial=true;
    crest.add(mesh);
  }
}

// A short, tapered cloth ribbon identifies the envoy from the back as well.
function ribbon(group,outfit){
  const shoulder=new THREE.Group();shoulder.position.set(-.30,1.36,-.18);group.add(shoulder);
  const geometry=new THREE.PlaneGeometry(.16,.52,3,6);
  const verts=geometry.attributes.position;
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),t=(.26-verts.getY(i))/.52;
    verts.setXYZ(i,x*(1-.36*t)-.065*t,-t*.50,-.13*t-.045*Math.sin(t*3));
  }
  geometry.computeVertexNormals();
  const material=matte(outfit.accent);material.side=THREE.DoubleSide;
  const cloth=new THREE.Mesh(geometry,material);
  cloth.userData.avatarGeometry=true;cloth.userData.avatarMaterial=true;
  shoulder.add(cloth);
  return shoulder;
}

// The KayKit materials use a colored atlas. Multiplying by a tint would leave
// the green rogue hoods green; remap the cloth's hue while retaining its shading.
function wardrobeDye(original,color) {
  const material=original.clone();
  const dye=new THREE.Color(color);
  material.onBeforeCompile=shader=>{
    shader.uniforms.wardrobeDye={value:dye};
    shader.fragmentShader='uniform vec3 wardrobeDye;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      #include <map_fragment>
      vec3 garment = diffuseColor.rgb;
      float shade = dot(garment,vec3(.2126,.7152,.0722));
      float cloth = .74;
      diffuseColor.rgb = mix(garment,wardrobeDye*(.54+shade*1.18),cloth);
    `);
  };
  material.customProgramCacheKey=()=> 'wardrobe-cloth';
  return material;
}

export function makeAvatarVisual(scene,assets,person,cosmetics) {
  const top=avatarGoods[cosmetics.outfit],back=avatarGoods[cosmetics.accessory],emblem=avatarGoods[cosmetics.emblem];
  const hat=avatarGoods[cosmetics.headwear],bottom=avatarGoods[cosmetics.bottom],prop=avatarGoods[cosmetics.handheld];
  const cape=cosmetics.accessory.endsWith('-cape');
  const asset=assets.keeper;
  const group=new THREE.Group();
  const body=assetObject(asset,height*Math.max(...asset.size)/asset.size.y);
  group.add(body);scene.add(group);
  body.traverse(node=>{
    if(/^(Knife|1H_Wand|2H_Staff|Spellbook|1H_Sword|2H_Sword|.*Shield)(?:_.*)?$/i.test(node.name))node.visible=false;
    if(!node.isMesh)return;
    node.frustumCulled=false;
    if(/_Cape/i.test(node.name)){
      node.visible=cape;
      node.material=matte(back.color);
      node.userData.avatarMaterial=true;
    } else if(/_(Body|Arm|Hat|Leg)/i.test(node.name)){
      const piece=/_Hat/i.test(node.name)?hat:/_Leg/i.test(node.name)?bottom:top;
      if(piece===hat)node.scale.fromArray(hat.scale);
      node.material=wardrobeDye(node.material,piece.color);
      node.userData.avatarMaterial=true;
    }
  });
  if(!cape&&back.color) {
    const pack=assetObject(assets.sack,cosmetics.accessory==='lodge-pack' ? .47 : .36);
    pack.name='avatar-pack';
    pack.position.set(.13,height*.45,-.29);
    pack.rotation.set(.06,.23,.15);
    pack.traverse(node=>{
      if(!node.isMesh)return;
      node.material=node.material.clone();
      node.material.color.lerp(new THREE.Color(back.color),.35);
      node.userData.avatarMaterial=true;
    });
    group.add(pack);
  }
  const scarf=ribbon(group,top);
  // The crest remains distinct on phone screens without a floating name tag.
  plate(group,.14,height*.325,.29,emblem.color,cosmetics.emblem);
  const socket=body.getObjectByName('handslotr')??body.getObjectByName('handslot.r');
  const held=socket&&prop.model&&assets[prop.model]?assetObject(assets[prop.model],prop.size):null;
  const socketSpin=new THREE.Quaternion(),rootSpin=new THREE.Quaternion();
  if(held){
    held.name='avatar-handheld';
    socket.add(held);
  }
  const mixer=new THREE.AnimationMixer(body);
  const action=name=>{
    const clip=[...asset.animations,...assets.workAnimations.animations].find(a=>a.name===name);
    return clip?mixer.clipAction(clip):null;
  };
  const idle=action('Idle'),walk=action('Walking_A')||idle;
  let active=idle,animationTime=0;
  active?.play();
  group.rotation.y=person.facing??0;
  function draw(dt,visible) {
    group.visible=visible;
    group.position.set(person.x,bridgeLane(person.x,person.z)?Math.max(.03,elevation(person.x,person.z)):elevation(person.x,person.z),person.z);
    const delta=Math.atan2(Math.sin(person.facing-group.rotation.y),Math.cos(person.facing-group.rotation.y));
    group.rotation.y+=delta*(dt?Math.min(1,dt*15):1);
    if(!visible)return;
    const next=person.moving?walk:idle;
    if(next && next!==active){active?.fadeOut(.16);next.reset().fadeIn(.16).play();active=next;}
    animationTime+=dt;
    scarf.rotation.x=(person.moving?-.20:-.04)+Math.sin(animationTime*8)*.085;
    mixer.update(dt);
    if(held){
      // Follow the animated grip, but keep a mug/book upright rather than tumbling.
      socket.getWorldQuaternion(socketSpin);
      group.getWorldQuaternion(rootSpin);
      held.quaternion.copy(socketSpin).invert().multiply(rootSpin);
      held.position.set(0,-.11,.035).applyQuaternion(held.quaternion);
    }
  }
  function dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(body);group.removeFromParent();
    group.traverse(node=>{
      if(node.userData.avatarMaterial)node.material?.dispose();
      if(node.userData.avatarGeometry)node.geometry?.dispose();
    });
  }
  return {person,group,height,draw,dispose};
}

export function visitorPose(value){
  if(!value || ![value.x,value.z,value.facing].every(Number.isFinite))return null;
  const {left,right,top,bottom}=settlementBounds;
  if(value.x<left || value.x>right || value.z<top || value.z>bottom)return null;
  const cosmetics=readAvatarLook(value.cosmetics);
  return cosmetics ? {x:value.x,z:value.z,facing:value.facing,moving:value.moving===true,cosmetics}:null;
}
