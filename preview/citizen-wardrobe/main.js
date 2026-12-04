import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { prepareAsset } from '../../src/view/models.js';
import { avatarDefaults, avatarGoods } from '../../src/settlement/avatar-profile.js';
import { makeAvatarVisual } from '../../src/settlement/avatar-visual.js';
import keeper from '../../src/assets/forest/keeper.glb?url';
import sack from '../../src/assets/settlement/sack.glb?url';
import mug from '../../src/assets/settlement/mug.glb?url';
import openJournal from '../../src/assets/upgrades/openJournal.gltf?url';
import workAnimations from '../../src/assets/settlement/workAnimations.glb?url';

const loader = new GLTFLoader();
const inputs = { keeper, sack, mug, openJournal, workAnimations };
const assets = Object.fromEntries(await Promise.all(Object.entries(inputs).map(async ([key,url])=>
  [key,prepareAsset(await loader.loadAsync(url))])));
const params = new URLSearchParams(location.search);
const id = params.get('item');
const product = Object.hasOwn(avatarGoods,id) ? avatarGoods[id] : null;
const audit = params.has('fit');
const size = audit ? 448 : product ? 224 : 704;
const walk = params.get('pose')==='walk';
const time = Math.min(2,Math.max(0,Number(params.get('time'))||.08));
const back = params.has('view') ? params.get('view')==='back' : product?.slot==='accessory';
const tops=['parcel-post-jacket','moonwatch-poncho','parade-waistcoat'];
const bottoms=['puddle-waders','patch-pocket-shorts','trail-guard-trousers'];
const pair=Number(params.get('pair'))-1;
const look=Number.isInteger(pair)&&tops[pair]?{...avatarDefaults,outfit:tops[pair],bottom:bottoms[pair],accessory:'no-cape',headwear:'canvas-cap'}:product ? {...avatarDefaults, ...(['outfit','bottom'].includes(product.slot)?{accessory:'no-cape',headwear:'canvas-cap'}:{}),[product.slot]:id} : params.get('look')==='harvest' ? {
  ...avatarDefaults,headwear:'ember-brim',outfit:'honey-tunic',bottom:'moss-trousers',
  accessory:'harvest-cape',handheld:'trail-mug',emblem:'oak-leaf',
} : params.get('look')==='chief' ? avatarDefaults : {
  ...avatarDefaults,headwear:'glacier-cap',outfit:'storm-tunic',bottom:'cranberry-trousers',
  accessory:'starfall-cape',handheld:'story-journal',emblem:'moon',
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(product?.slot==='emblem'?'#ebe0b7':back?'#eadab7':'#f2e5c7');
scene.add(new THREE.HemisphereLight('#fff6e1','#969979',2.2));
const key = new THREE.DirectionalLight('#ffe4b0',2.6);
key.position.set(-3,5,4); scene.add(key);
const fill = new THREE.DirectionalLight('#d2e4ff',.95);
fill.position.set(2,3,-4); scene.add(fill);

const actor = makeAvatarVisual(scene,assets,{x:0,z:0,facing:0,moving:walk},look);
for(let t=0;t<time;t+=1/60)actor.draw(Math.min(1/60,time-t),true);
actor.group.position.set(0,0,0);
let subject = actor.group;
const partName = product?.slot==='emblem' ? 'avatar-crest-front' :
  product?.slot==='handheld' && product.model ? 'avatar-handheld' :
  product?.slot==='accessory' && product.color && !product.cape ? 'avatar-pack' : null;
if(partName&&!audit){
  const part=actor.group.getObjectByName(partName);
  scene.attach(part);
  actor.group.visible=false;
  subject=part;
}
const bounds = new THREE.Box3();
subject.updateMatrixWorld(true);
subject.traverseVisible(mesh=>{
  if(mesh.isMesh) bounds.union(new THREE.Box3().setFromObject(mesh,true));
});
const center = bounds.getCenter(new THREE.Vector3());
const extent = bounds.getSize(new THREE.Vector3());
const crop = audit ? (params.has('close') ? [.39,.37] : null) :
  product?.slot==='headwear' ? [.78,.40] : product?.slot==='outfit' ? [.50,.43] :
  product?.slot==='bottom' ? [.26,.39] : null;
if(crop)center.y=bounds.min.y+extent.y*crop[0];
const half = Math.max(extent.y,extent.x,extent.z)*(crop?.[1]??.64);
if(params.has('close'))center.x-=.20;
if(subject===actor.group&&!crop){
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(.86,.92,.085,48),
    new THREE.MeshStandardMaterial({color:'#9c995f',roughness:.95}));
  pad.position.y=bounds.min.y-.046;
  scene.add(pad);
}
const camera = new THREE.OrthographicCamera(-half,half,half,-half,.01,50);
camera.position.copy(center).add(new THREE.Vector3(back?1.45:-1.45,crop?.[0]===.26 ? .25 : subject===actor.group ? 1.05 : .58,back?-4:4));
camera.lookAt(center);
const renderer = new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);
renderer.setSize(size,size);
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;
document.body.append(renderer.domElement);
renderer.render(scene,camera);
document.documentElement.dataset.ready='true';
