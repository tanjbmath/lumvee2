import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildings} from './definitions.js';
import {isIndustrialOrLater,medievalEra} from './building-eras.js';

// Dress open sites when their district reaches Medieval. This is derived
// from completed sites, not an additional era job or persisted flag.
export function sunmeadowHasMedievalDressing(placements) {
  return placements.some(pose=>pose.sector==='agriculture' &&
    (pose.era===medievalEra || isIndustrialOrLater(pose.era)));
}
export function medievalSunmeadowKind(pose,available) {
  if(!available || pose.sector!=='agriculture' || isIndustrialOrLater(pose.era))return undefined;
  if(pose.kind==='field')return 'stone-edged-field';
  if(pose.kind==='secondField')return 'woven-field';
  if(pose.kind==='pasture')return 'stone-pasture';
}

// All new art is original and remains inside the unchanged site footprint.
// One opaque vertex-colour mesh per site; static dressing needs no frame loop.
export function installMedievalSunmeadow(pose,group,kind,object) {
  const {width,depth}=buildings[pose.kind], parts=[];
  const moss=['#7d8559','#929b64','#adac72'];
  const stone=['#9e9e83','#b8b69a','#a6a58b','#d1c7a1','#969986'];
  const timber=['#8a563a','#aa7345','#c49159','#d5a76b'];
  const thatch=['#b78442','#cc9950','#e1b360','#e8bb70'];
  function add(g,color,x,y,z,rx=0,ry=0,rz=0){
    const mat=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1));
    g.applyMatrix4(mat);
    // All batched pieces share the same attribute layout and non-indexed form.
    const part=g.index?g.toNonIndexed():g;
    if(part!==g)g.dispose();
    const count=part.attributes.position.count, rgb=new THREE.Color(color), tint=new Float32Array(count*3);
    for(let i=0;i<tint.length;i+=3)rgb.toArray(tint,i);
    part.setAttribute('color',new THREE.BufferAttribute(tint,3));
    parts.push(part);
  }
  const box=(c,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  const poly=(c,a,b,d,x,y,z,rot=0)=>{
    const g=new THREE.DodecahedronGeometry(1,0);
    g.scale(a,b,d);add(g,c,x,y,z,0,rot,.04*Math.sin(x*3+z));
  };
  function rod(c,a,b,r,top=r){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const axis=end.clone().sub(start);
    const g=new THREE.CylinderGeometry(top,r,axis.length(),6,1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
    const m=start.lerp(end,.5);
    add(g,c,m.x,m.y,m.z);
  }
  function wall(alongX,fixed,len,tall){
    const count=Math.max(2,Math.ceil(len/.64)),pitch=len/count;
    for(let row=0;row<(tall?3:2);row++){
      for(let i=0;i<count;i++){
        const j=i+row*count,center=(i+.5)*pitch-len/2+Math.sin(j*3.1)*.034;
        const y=.117+row*.145,breadth=(row===2?.175:.207)+.017*Math.sin(j*1.2);
        const length=pitch*(.51+.04*Math.cos(j*4.3));
        poly(stone[(i+row*3)%stone.length],alongX?length:breadth,.132,alongX?breadth:length,
          alongX?center:fixed,y,alongX?fixed:center,j*.19);
        if(row===0&&i%3===1)poly(moss[i%moss.length],.13,.065,.13,
          alongX?center:fixed+(fixed<0?-.15:.15),.058,alongX?fixed-.165:center,j*.3);
      }
    }
  }
  function post(x,z,h){
    rod(timber[0],[x,.025,z],[x+.03,h,z-.02],.101,.076);
    poly(stone[1],.158,.1,.141,x,.073,z,.1);
  }
  function wattle(x,z0,z1){
    const count=6;
    for(let i=0;i<=count;i++)post(x,z0+(z1-z0)*i/count,i%2?.55:.61);
    for(let row=0;row<4;row++){
      const path=[];
      for(let i=0;i<=count*2;i++){
        const ratio=i/(count*2);
        path.push(new THREE.Vector3(x+Math.sin(i*Math.PI/2+row*Math.PI)*.073,.148+row*.100,z0+(z1-z0)*ratio));
      }
      const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),count*3,.048,5,false);
      add(g,timber[1+row%3],0,0,0);
    }
  }
  function tag(x,z){
    post(x,z,.92);
    box('#754c36',.44,.29,.095,x,1.0,z,.03,-.04,.06);
    box('#b48653',.395,.245,.053,x,1.0,z+.055,.03,-.04,.06);
    for(const dx of [-.09,0,.09]){
      rod('#f2c16d',[x+dx,.93,z+.093],[x+dx+.022,1.055,z+.093],.011,.009);
      poly('#e7b46a',.036,.054,.022,x+dx+.022,1.066,z+.091,.4+dx*5);
    }
  }

  if(kind==='stone-edged-field'){
    for(const side of [-1,1])wall(false,side*(width/2-.29),depth*.86,false);
    tag(width/2-.38,depth/2-.43);
  }else if(kind==='woven-field'){
    for(const side of [-1,1])wattle(side*(width/2-.23),-depth*.41,depth*.40);
    tag(-width/2+.31,depth/2-.34);
  }else if(kind==='stone-pasture'){
    const x=width/2-.31,z=depth/2-.34;
    wall(true,-z,width*.9,true);
    for(const side of [-1,1]){
      wall(false,side*x,depth*.87,true);
      // Leave the original broad, centred caretaker entrance unobstructed.
      for(const px of [1.22,x])post(side*px,z,.92);
      for(const y of [.26,.58])rod(timber[1],[side*1.22,y,z],[side*x,y+.045,z],.064,.052);
    }
    // An open, thatched hay shelter sits beyond the cow's walk loop.
    const roofZ=-depth/2+.57;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      rod(timber[0],[sx*.59,.045,roofZ+sz*.27],[sx*.59,1.13,roofZ+sz*.27],.069,.057);
    }
    for(const side of [-1,1]){
      box(thatch[0],.91,.105,.82,side*.397,1.34,roofZ,0,0,-side*.42);
      for(let i=0;i<8;i++){
        const d=-.36+i*.10;
        rod(thatch[(i+1)%thatch.length],[side*.04,1.53,roofZ+d],[side*.81,1.184,roofZ+d],.038,.031);
      }
      rod(timber[1],[side*.782,1.188,roofZ-.42],[side*.782,1.188,roofZ+.42],.055,.048);
    }
    rod(thatch[2],[0,1.535,roofZ-.44],[0,1.535,roofZ+.44],.072,.072);
    object?.('hayBale',.69,group,-.29,roofZ,.03,.10);
    object?.('bucket',.46,group,x-.38,z-.48,.03,.18);
  }
  if(!parts.length)return null;
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87,flatShading:true});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Medieval Sunmeadow · '+kind;
  mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData.ownsMaterial=true;mesh.userData.ownsGeometry=true;
  group.add(mesh);
  return mesh;
}
