import * as THREE from 'three';
import { assetObject } from '../view/models.js';
import { clamp, freightRail, tuning } from './definitions.js';
import { elevation } from './landscape.js';
import { trainPosition } from './trade.js';

export const railAssets = ['industrial/steam-engine','industrial/freight-flatbed','industrial/freight-track','industrial/depot'];
const { start,dock,exit,z,scale,carSpacing,platform,stock } = freightRail;
const railTop = .15*scale;
const pieceCount = Math.ceil((exit+2-start)/scale);
const lerp = THREE.MathUtils.lerp;

function height(x) {
  return (elevation(x-.6,z)+elevation(x+.6,z))*.5+.11;
}

function grade(x) {
  return Math.atan2(height(x+.6)-height(x-.6),1.2);
}

function addTracks(group,asset) {
  const origin = new THREE.Matrix4().makeTranslation(-asset.center.x,-asset.bounds.min.y,-asset.center.z);
  const dummy = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  dummy.rotation.order='ZYX';
  dummy.scale.setScalar(scale);
  asset.scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const track=new THREE.InstancedMesh(mesh.geometry,mesh.material,pieceCount);
    track.receiveShadow=true;
    for(let i=0;i<pieceCount;i++){
      const x=start+(i+.5)*scale;
      dummy.position.set(x,height(x),z);
      dummy.rotation.set(0,Math.PI/2,grade(x),'ZYX');
      dummy.updateMatrix();
      matrix.copy(dummy.matrix).multiply(origin).multiply(mesh.matrixWorld);
      track.setMatrixAt(i,matrix);
    }
    group.add(track);
  });
  const positions=[],indices=[];
  for(let i=0;i<=pieceCount;i++){
    const x=start+i*scale, y=height(x)-.025;
    positions.push(x,y,z-.72*scale,x,y,z+.72*scale);
    if(i>0){
      const p=i*2;
      indices.push(p-2,p-1,p,p-1,p+1,p);
    }
  }
  const bed=new THREE.BufferGeometry();
  bed.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  bed.setIndex(indices);
  bed.computeVertexNormals();
  const ballast=new THREE.Mesh(bed,new THREE.MeshStandardMaterial({color:'#827c62',roughness:.98}));
  ballast.receiveShadow=true;
  group.add(ballast);
}

function addPlatform(group,asset,object) {
  const y=height(platform.x);
  const slab=new THREE.MeshStandardMaterial({color:'#a28362',roughness:.96});
  const trim=new THREE.MeshStandardMaterial({color:'#e6c695',roughness:.88});
  const iron=new THREE.MeshStandardMaterial({color:'#465850',roughness:.78});
  function box(w,h,d,x,py,depth,material){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,py,depth);
    mesh.receiveShadow=mesh.castShadow=true;
    group.add(mesh);
  }
  box(8.3,.24,1.74,platform.x,y+.085,platform.z,slab);
  box(8.32,.055,.10,platform.x,y+.218,platform.z-.85,trim);
  const bufferY=height(start)+railTop;
  for(const side of [-.37,.37])box(.22,.48,.15,start,bufferY+.22,z+side,iron);
  box(.17,.14,1.06,start,bufferY+.46,z,slab);
  for(const x of [54.2,56.1,58.0,59.9,61.9])box(.055,.021,1.65,x,y+.214,platform.z,trim);
  box(4.1,.055,1.02,58.25,y-.02,-7.65,slab);
  for(const x of [53.8,62.08]){
    box(.083,.76,.085,x,y+.46,platform.z+.65,iron);
    box(.22,.18,.22,x,y+.92,platform.z+.65,trim);
  }
  const depot=assetObject(asset,3.8);
  depot.position.set(57.4,elevation(57.4,-13.55),-13.55);
  group.add(depot);
  object('bench',1.2,group,54.98,-8.42,y+.20,Math.PI);
  object('barrel',.59,group,61.2,-8.66,y+.20);
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=80;
  const context=canvas.getContext('2d');
  context.fillStyle='#334c40';context.fillRect(0,0,384,80);
  context.strokeStyle='#ccaa70';context.lineWidth=4;context.strokeRect(5,5,374,70);
  context.fillStyle='#ffe8b1';context.font='bold 37px serif';context.textAlign='center';context.textBaseline='middle';
  context.fillText('COPPERCROSS',192,41);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.29,.48),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  sign.position.set(57.4,elevation(57.4,-13.55)+2.47,-11.98);
  group.add(sign);
  return y+.21;
}

function addRollingStock(group,asset){
  const length=Math.max(asset.size.x,asset.size.y,asset.size.z);
  const vehicle=assetObject(asset,length*scale);
  group.add(vehicle);
  return vehicle;
}

function addSteam(group){
  const geometry=new THREE.IcosahedronGeometry(1,1);
  return Array.from({length:8},()=>{
    const puff=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#f2e8d7',transparent:true,depthWrite:false}));
    group.add(puff);
    return puff;
  });
}

export function createFreightRail(scene, assets, object, cargoModel) {
  const root=new THREE.Group();
  scene.add(root);
  addTracks(root,assets.get('industrial/freight-track'));
  const platformY=addPlatform(root,assets.get('industrial/depot'),object);
  const consist=new THREE.Group();
  root.add(consist);
  const engine=addRollingStock(consist,assets.get('industrial/steam-engine'));
  const engineWheels=[];
  engine.traverse(node=>{if(/^wheel(?:_\d+)?$/.test(node.name))engineWheels.push(node);});
  const cars=Array.from({length:2},()=>{
    const carriage=addRollingStock(consist,assets.get('industrial/freight-flatbed'));
    const goods=new THREE.Group();
    carriage.add(goods);
    return {carriage,goods};
  });
  const puffs=addSteam(root);
  let previousCargo = '';

  function vehicleAt(vehicle,x) {
    vehicle.position.set(x,height(x)+railTop,z);
    vehicle.rotation.set(0,Math.PI/2,grade(x),'ZYX');
  }
  function storeCargo(cargo) {
    const key=cargo.join(',');
    if (key===previousCargo) return;
    previousCargo=key;
    cars.forEach(({goods},index)=>{
      goods.clear();
      cargo.filter((_,i)=>i%cars.length===index).forEach((kind,i)=>{
        const column=i%2, row=Math.floor(i/2);
        object(cargoModel[kind],.59,goods,(column-.5)*.49,(row-2.5)*.4,.465,.13*(column?1:-1));
      });
    });
  }

  return {
    root,
    render(cart,worldTime,operating) {
      const active=Boolean(cart?.rail);
      consist.visible=active;
      for (const puff of puffs) puff.visible=active;
      if (!active) return null;
      const pose=trainPosition(cart);
      vehicleAt(engine,pose.x);
      cars.forEach(({carriage},i)=>vehicleAt(carriage,pose.x-(i+1)*carSpacing));
      for(const wheel of engineWheels) wheel.rotation.x=(pose.x-dock)/(.27*scale);
      storeCargo(cart.cargo);
      puffs.forEach((puff,i)=>{
        const age=(worldTime*.67+i/puffs.length)%1;
        puff.position.set(pose.x+.73-age*(cart.phase==='outbound'?3.2:1.4),height(pose.x)+railTop+2.06+age*1.33,z-age*.38);
        puff.scale.setScalar(.085+age*.36);
        puff.material.opacity=(1-age)*(operating ? .57 : .35);
      });
      const loading=cart.phase==='loading';
      const phase=clamp(cart.elapsed/tuning.trade.loadTime,0,1);
      const target=dock-(1+cart.cargo.length%cars.length)*carSpacing;
      const reach=loading?Math.max(0,1-Math.abs(phase-.40)*2.4):0;
      const x=loading?lerp(target,stock.x,reach):platform.x;
      const loaderZ=loading?lerp(platform.z,stock.z-.46,reach):platform.z+.35;
      return {x,z:loaderZ,y:platformY,angle:loading && phase<.52 ? Math.atan2(stock.x-target,.30) : Math.PI};
    },
  };
}
