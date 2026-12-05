import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createUpgradeAssetLoader} from '../../src/settlement/upgrade-assets.js';
import {assetObject} from '../../src/view/models.js';

// A small asset booth uses the same normalizer, sun and tone mapping as Alderbrook.
export function createBooth(world){
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  world.append(renderer.domElement);
  const load = createUpgradeAssetLoader(new GLTFLoader());
  const sky = new THREE.HemisphereLight('#fff4cf','#668157',2.16);
  const sun = new THREE.DirectionalLight('#ffe0a0',2.15);
  sun.position.set(-7,13,7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1536);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.3,far:24});
  sun.shadow.bias = -.00026;
  sun.shadow.normalBias = .022;
  scene.add(sky,sun);
  scene.background = new THREE.Color('#b2bf7c');
  const tile=new THREE.PlaneGeometry(160,160,68,68).rotateX(-Math.PI/2).toNonIndexed();
  const colors=[];
  const leafTones=['#92ab65','#8da960','#98ae62','#9cb16a','#90a861'].map(c=>new THREE.Color(c));
  for(let i=0;i<tile.attributes.position.count;i+=3){
    const c=leafTones[Math.abs((i*97 ^ i>>>4) % leafTones.length)];
    for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b);
  }
  tile.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const ground=new THREE.Mesh(tile,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  ground.receiveShadow=true;ground.position.y=-.024;scene.add(ground);
  let model;
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,70);
  return async spec=>{
    const asset=await load(spec.model);
    if(model)scene.remove(model);
    model=assetObject(asset,spec.size);scene.add(model);model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());
    // Fit the projected silhouette rather than adding padding to the model itself.
    const aim = new THREE.Vector3(0,center.y,0);
    camera.position.copy(aim).add(new THREE.Vector3(9,8.6,12).normalize().multiplyScalar(20));
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
    const extents=new THREE.Box2();
    for(const x of [bounds.min.x,bounds.max.x])
      for(const y of [bounds.min.y,bounds.max.y])
        for(const z of [bounds.min.z,bounds.max.z]){
          const point=new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
          extents.expandByPoint(new THREE.Vector2(point.x,point.y));
        }
    const aspect=innerWidth/innerHeight;
    const halfH=Math.max((extents.max.y-extents.min.y)*.56,(extents.max.x-extents.min.x)*.55/aspect);
    const midY=(extents.min.y+extents.max.y)*.5,midX=(extents.min.x+extents.max.x)*.5;
    camera.left=midX-halfH*aspect;camera.right=midX+halfH*aspect;
    camera.top=midY+halfH;camera.bottom=midY-halfH;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    return [asset.animations.map(clip=>clip.name),bounds.min.toArray(),bounds.max.toArray()];
  };
}
