import * as THREE from 'three';
import {assetObject} from '../view/models.js';
import {bindAvatarGrip} from './avatar-grip.js';
import {dressTailoring,isTailoredBottom,isTailoredTop,tailorMesh} from './tailoring.js';
import {makeNovelHat,makeFieldApron,makeLantern} from './wardrobe-models.js';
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

function plate(parent,x,y,z,color,emblem,flipped=false,scale=1,stitched=false){
  const crest=new THREE.Group();
  crest.name=flipped?'avatar-crest-back':'avatar-crest-front';parent.add(crest);
  crest.position.set(x,y,z);crest.scale.setScalar(scale);
  crest.rotation.y=flipped?Math.PI:0;
  const base=stitched
    ? new THREE.Mesh(new THREE.CircleGeometry(.111,18),matte('#be986c'))
    : new THREE.Mesh(new THREE.CylinderGeometry(.112,.108,.036,18),matte('#bd8643'));
  if(!stitched)base.rotation.x=Math.PI/2;
  const disk=new THREE.Mesh(new THREE.CircleGeometry(.087,18),matte('#324f49'));
  disk.position.z=stitched?.003:.019;
  const mark=new THREE.Mesh(badgeShape(emblem),matte(color));mark.position.z=stitched?.006:.024;
  for(const mesh of [base,disk,mark]){
    if(stitched){mesh.material.roughness=1;mesh.material.metalness=0;}
    mesh.userData.avatarGeometry=true;
    mesh.userData.avatarMaterial=true;
    crest.add(mesh);
  }
  return crest;
}

// A short, tapered cloth ribbon identifies the envoy from the back as well.
function ribbon(group,outfit){
  const shoulder=new THREE.Group();shoulder.position.set(-.196,.80,-.16);group.add(shoulder);
  const geometry=new THREE.PlaneGeometry(.135,.36,3,6);
  const verts=geometry.attributes.position;
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),t=(.18-verts.getY(i))/.36;
    verts.setXYZ(i,x*(1-.36*t)-.038*t,-t*.35,-.08*t-.026*Math.sin(t*3));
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
  const cape=Boolean(back.cape);
  const asset=assets.keeper;
  const group=new THREE.Group();
  const body=assetObject(asset,height*Math.max(...asset.size)/asset.size.y);
  group.add(body);scene.add(group);
  let novelHat;
  body.traverse(node=>{
    if(/^(Knife|1H_Wand|2H_Staff|Spellbook|1H_Sword|2H_Sword|.*Shield)(?:_.*)?$/i.test(node.name))node.visible=false;
    if(!node.isMesh)return;
    node.frustumCulled=false;
    if(/_Cape/i.test(node.name)){
      node.visible=cape;
      if(!cape)return;
      node.material=matte(back.color);
      if(back.shape==='petal'){
        node.scale.set(1.15,.59,1.08);
        node.geometry=node.geometry.clone();
        const pos=node.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),y=pos.getY(i);
          if(y<-.67)pos.setY(i,y+.11*Math.cos(x*17));
        }
        pos.needsUpdate=true;
        node.geometry.computeVertexNormals();
        const tones=new Float32Array(pos.count*3);
        for(let i=0;i<pos.count;i++){
          const tint=pos.getY(i)<-.70 ? new THREE.Color('#e8bd8d') : new THREE.Color(back.color);
          tint.toArray(tones,i*3);
        }
        node.geometry.setAttribute('color',new THREE.BufferAttribute(tones,3));
        node.material.vertexColors=true;
        node.material.color.set('#ffffff');
        node.userData.avatarGeometry=true;
      }
      node.userData.avatarMaterial=true;
    } else if(/_(Body|Arm|Hat|Leg)/i.test(node.name)){
      const piece=/_Hat/i.test(node.name)?hat:/_Leg/i.test(node.name)?bottom:top;
      if(piece===hat){
        if(hat.shape){novelHat=node;node.visible=false;return;}
        node.scale.fromArray(hat.scale);
        node.position.y+=hat.lift;
      }
      if(piece!==bottom || !isTailoredBottom(bottom.shape))node.material=wardrobeDye(node.material,piece.color);
      tailorMesh(node,top.shape,bottom.shape);
      node.userData.avatarMaterial=true;
    }
  });
  dressTailoring(body,top.shape,bottom.shape);
  if(novelHat) {
    const topper=makeNovelHat(hat.shape);
    topper.position.copy(novelHat.position);
    topper.position.y+=.09;
    topper.quaternion.premultiply(novelHat.quaternion);
    novelHat.parent.add(topper);
  }
  if(top.shape==='apron'){
    const apron=makeFieldApron();
    apron.position.set(0,.48,.244);
    group.add(apron);
  }
  if(!cape&&back.color) {
    const pack=assetObject(assets.sack,cosmetics.accessory==='lodge-pack' ? .47 : .36);
    pack.name='avatar-pack';
    pack.position.set(.04,cosmetics.accessory==='lodge-pack' ? .56 : .58,-.365);
    pack.rotation.set(1.12,.23,.12);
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
  const apronWorn=top.shape==='apron';
  const fitted=isTailoredTop(top.shape);
  const poncho=top.shape==='moon-poncho';
  const crest=plate(group,fitted?.165:apronWorn?.14:.10,height*(fitted?.367:.345),
    fitted?(poncho?.290:.251):apronWorn?.306:.266,emblem.color,cosmetics.emblem,false,fitted?.49:1,fitted);
  if(fitted){
    const chest=body.getObjectByName('chest');
    group.updateWorldMatrix(true,true);
    crest.rotation.y=.21;
    chest?.attach(crest);
  }
  const socket=body.getObjectByName('handslotr')??body.getObjectByName('handslot.r');
  const heldAsset=prop.model==='wardrobeLantern' ? makeLantern() : assets[prop.model];
  const grip=bindAvatarGrip(group,socket,heldAsset,prop.model,prop.size);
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
    grip?.update();
  }
  function dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(body);group.removeFromParent();
    const materials=new Set(),geometries=new Set();
    group.traverse(node=>{
      if(node.userData.avatarMaterial && node.material)materials.add(node.material);
      if(node.userData.avatarGeometry && node.geometry)geometries.add(node.geometry);
    });
    materials.forEach(material=>material.dispose());
    geometries.forEach(geometry=>geometry.dispose());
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
