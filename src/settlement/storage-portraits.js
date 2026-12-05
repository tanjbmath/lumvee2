// Draw small storage cards with the same assets as the world. If a device has
// no spare WebGL context, the tray keeps its readable district-icon fallback.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildings } from './definitions.js';
import { eraModel, modernEra, spaceEra } from './building-eras.js';
import { createUpgradeAssetLoader } from './upgrade-assets.js';
import { assetObject, prepareAsset } from '../view/models.js';
import { installModernDistrict } from './modern-district-view.js';

const sources=import.meta.glob(['../assets/forest/*.glb','../assets/settlement/*.glb'],
 {query:'?url',import:'default'});
const byModel=Object.fromEntries(Object.entries(sources).map(([name,load])=>[name.split('/').at(-1).replace('.glb',''),load]));
const loader=new GLTFLoader(), loadUpgrade=createUpgradeAssetLoader(loader);
const cachedAssets=new Map(), thumbs=new Map();
let renderer=null, timer, disabled=false;

function baseAsset(model) {
  if(!cachedAssets.has(model)&&byModel[model])
    cachedAssets.set(model,byModel[model]().then(url=>loader.loadAsync(url)).then(prepareAsset));
  return cachedAssets.get(model);
}

function openRenderer() {
  if(disabled)return null;
  if(!renderer){
    try {
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setSize(128,112,false);
    } catch { disabled=true;return null; }
  }
  clearTimeout(timer);
  timer=setTimeout(()=>{
    renderer?.dispose();renderer?.forceContextLoss();renderer=null;
  },3_000);
  return renderer;
}

async function draw(pose) {
  const stage=new THREE.Scene(), model=new THREE.Group();
  const spec=buildings[pose.kind];
  stage.add(model,new THREE.HemisphereLight('#fff4e1','#839251',2.4));
  const light=new THREE.DirectionalLight('#ffeace',2.25);light.position.set(-3,9,5);stage.add(light);
  let authored=false;
  if(pose.era===modernEra)authored=Boolean(installModernDistrict({...pose,x:0,z:0,angle:0},model));
  if(pose.era===spaceEra){
    const {installSpaceBuilding}=await import('./space-art/models.js');
    authored=Boolean(installSpaceBuilding({...pose,x:0,z:0,angle:0},model));
  }
  if(!authored){
    const era=eraModel(pose);
    let asset;
    if(era&&!era.startsWith('modern/')&&!era.startsWith('space/')&&era!=='industrial/open'&&era!=='stonePath') {
      try{asset=await loadUpgrade(era);}catch{/* some open-air models use the base asset */}
    }
    asset??=await baseAsset(spec.model);
    if(!asset)return null;
    model.add(assetObject(asset,spec.size));
  }
  const bounds=new THREE.Box3().setFromObject(model), center=bounds.getCenter(new THREE.Vector3()), size=bounds.getSize(new THREE.Vector3());
  if(bounds.isEmpty())return null;
  const half=Math.max(size.y,size.x,size.z)*.65;
  const camera=new THREE.OrthographicCamera(-half*1.14,half*1.14,half,-half,.01,90);
  camera.position.copy(center).add(new THREE.Vector3(7,6,9));camera.lookAt(center);
  const active=openRenderer();
  try {
    if(!active)return null;
    active.render(stage,camera);
    return active.domElement.toDataURL('image/png');
  } finally {
    if(authored){
      const geometry=new Set(), materials=new Set();
      model.traverse(node=>{if(node.geometry)geometry.add(node.geometry);for(const m of [node.material].flat().filter(Boolean))materials.add(m);});
      geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    }
  }
}

export function storagePortrait(pose) {
  const key=pose.kind+'@'+(pose.era??'forest');
  if(!thumbs.has(key))thumbs.set(key,draw(pose).catch(()=>null));
  return thumbs.get(key);
}
