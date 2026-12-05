// Event coaches reuse our CC0 Quaternius kit. The three motor vehicles are
// original lightweight Lumvee designs built in local +Z forward coordinates.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';

const materials=new Map();
function mat(color,metalness=0,emissive=false){
  const key=[color,metalness,emissive].join(':');
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({
    color,metalness,roughness:metalness?.43:.76,emissive:emissive?color:0,emissiveIntensity:.52,
  }));
  return materials.get(key);
}
const ink=mat(0x263139),ruber=mat(0x293039),gold=mat(0xd8a352,.28),ivory=mat(0xffe7b5);
const glass=mat(0x568d9e,.32),deepGlass=mat(0x2c4a61,.31),lamp=mat(0xffdf91,.05,true);
const redLight=mat(0xdd5c46,0,true),mint=mat(0x56ece4,.23,true);
function mesh(group,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;
  group.add(o);return o;
}
function box(group,m,x,y,z,w,h,d,r=.035){
  return mesh(group,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.48,h*.48,d*.48)),m,x,y,z);
}
function round(group,m,x,y,z,r,depth,axis='z',sides=14){
  const o=mesh(group,new T.CylinderGeometry(r,r,depth,sides),m,x,y,z);
  if(axis==='x')o.rotation.z=Math.PI/2;
  if(axis==='z')o.rotation.x=Math.PI/2;
  return o;
}
function beam(group,m,a,b,width){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start),p=start.addScaledVector(d,.5);
  const o=box(group,m,p.x,p.y,p.z,width,d.length(),width,width*.21);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  return o;
}
// An eight-sided plan keeps each vehicle silhouette distinct and catches the
// same light as the surrounding low-poly buildings.
function loft(parent,m,sections){
  const vertices=[],indices=[],s=[[-.64,1],[.64,1],[1,.64],[1,-.64],[.64,-1],[-.64,-1],[-1,-.64],[-1,.64]];
  for(const [y,w,d,z=0] of sections)for(const [x,pz] of s)vertices.push(x*w/2,y,z+pz*d/2);
  for(let layer=0;layer<sections.length-1;layer++)for(let i=0;i<8;i++){
    const a=layer*8+i,b=layer*8+(i+1)%8;indices.push(a,b,b+8,a,b+8,a+8);
  }
  const top=(sections.length-1)*8;
  for(let i=1;i<7;i++)indices.push(0,i+1,i,top,top+i,top+i+1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
  const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();
  return mesh(parent,flat,m);
}
function bake(group){
  // Bake only our direct static parts. Imported kit/rigs and pivoting wheels
  // stay intact. Materials are pooled; each colour becomes one draw call.
  const buckets=new Map();
  for(const part of [...group.children])if(part.isMesh){
    part.updateMatrix();const g=(part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()).applyMatrix4(part.matrix);
    for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name);
    if(!buckets.has(part.material))buckets.set(part.material,[]);
    buckets.get(part.material).push(g);group.remove(part);part.geometry.dispose();
  }
  for(const [m,parts] of buckets){mesh(group,mergeGeometries(parts),m);parts.forEach(g=>g.dispose());}
}
function wheel(root,x,z,r,classic){
  const pivot=new T.Group();root.add(pivot);pivot.position.set(x,r,z);
  round(pivot,ruber,0,0,0,r,.19,'x',16);
  const side=Math.sign(x);
  round(pivot,classic?ink:ivory,side*.099,0,0,r*.76,.019,'x');
  if(classic) for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    beam(pivot,gold,[side*.113,0,0],[side*.113,r*.72*Math.cos(a),r*.72*Math.sin(a)],.047);
  }else for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5;
    round(pivot,ink,side*.114,r*.44*Math.cos(a),r*.44*Math.sin(a),.034,.019,'x',8);
  }
  round(pivot,classic?gold:glass,side*.121,0,0,r*.23,.043,'x',12);
  bake(pivot);
  return {pivot,r};
}
function industrial(root){
  const wine=mat(0x8c3d32),wood=mat(0x825135),tan=mat(0xe2b877),roof=mat(0x4b4d4b);
  box(root,ink,0,.40,0,1.01,.18,2.72,.07);
  box(root,wine,0,.61,-.39,.98,.41,1.61,.11);
  box(root,wine,0,.78,.79,.76,.61,1.16,.095);
  box(root,gold,0,.77,1.378,.69,.55,.075,.065);
  box(root,ink,0,.77,1.427,.55,.43,.033,.046);
  for(let i=-3;i<=3;i++)box(root,gold,i*.071,.77,1.45,.016,.35,.022,.006);
  loft(root,deepGlass,[[.79,.94,1.10,-.49],[1.45,.76,.89,-.54]]);
  const corners=[[-.43,.87,-.96],[.43,.87,-.96],[-.43,.87,.04],[.43,.87,.04]];
  for(const [x,y,z] of corners)beam(root,wine,[x,y,z],[x*.87,1.48,z*.87-.07],.066);
  box(root,roof,0,1.50,-.54,.99,.17,1.18,.075);
  box(root,tan,0,1.51,-.54,.73,.061,1.02,.028);
  box(root,gold,0,.39,1.49,1.04,.105,.092);
  box(root,wood,0,.59,-1.29,.91,.29,.26,.049);
  const wheels=[];
  for(const s of [-1,1]){
    round(root,gold,.49*s,.96,1.14,.157,.17);
    round(root,lamp,.49*s,.96,1.24,.113,.049);
    box(root,roof,.64*s,.43,-.12,.25,.09,.99);
    round(root,redLight,.35*s,.66,-1.43,.068,.055);
    for(const z of [-.91,.94]){
      const fender=box(root,ink,.60*s,.68,z,.24,.09,.77,.041);
      fender.rotation.x=z>0?.1:-.1;
      wheels.push(wheel(root,.57*s,z,.34,true));
    }
  }
  return wheels;
}
function modern(root){
  const blue=mat(0x258aa8,.19),aqua=mat(0x49acc3,.20),pale=mat(0xd6f0ed,.1);
  loft(root,ink,[[.27,.96,2.79],[.38,1.25,2.94],[.45,1.29,2.86]]);
  loft(root,blue,[[.34,1.16,2.94],[.49,1.42,3.17],[.73,1.39,3.04],[.81,1.15,2.69]]);
  loft(root,glass,[[.73,1.12,1.98,-.20],[1.10,.89,1.13,-.29],[1.17,.76,.95,-.31]]);
  loft(root,aqua,[[1.08,.92,1.15,-.29],[1.18,.78,1.03,-.31],[1.20,.59,.88,-.31]]);
  box(root,ink,0,.50,1.56,.67,.11,.065);
  box(root,pale,0,.44,1.59,.29,.072,.025,.018);
  box(root,pale,0,.56,-1.55,.30,.104,.025,.018);
  const wheels=[];
  for(const s of [-1,1]){
    box(root,blue,s*.69,.83,.49,.20,.10,.17);
    box(root,ink,s*.698,.70,-.08,.035,.035,.21,.015);
    beam(root,ink,[s*.558,.78,-.21],[s*.447,1.10,-.23],.048);
    box(root,pale,s*.45,.675,1.48,.29,.10,.09,.033).rotation.y=s*.23;
    box(root,redLight,s*.46,.69,-1.45,.31,.084,.075,.035).rotation.y=-s*.19;
    for(const z of [-.96,1.01])wheels.push(wheel(root,.64*s,z,.273,false));
  }
  return wheels;
}
function hover(root){
  const shell=mat(0xffa75e,.2),bright=mat(0xffcb78,.15),purple=mat(0x52637e,.27);
  loft(root,purple,[[.02,.63,2.35],[.17,1.26,3.12],[.33,1.43,3.00]]);
  loft(root,shell,[[.20,1.25,3.06],[.44,1.48,3.20],[.64,1.18,2.61],[.67,1.01,2.25]]);
  loft(root,deepGlass,[[.59,1.03,1.79,-.24],[.91,.78,1.30,-.26],[1.01,.51,.84,-.25]]);
  box(root,bright,0,1.005,-.25,.39,.061,.81,.029);
  box(root,mint,0,.32,1.573,.61,.086,.075,.039);
  const turbines=[];
  for(const s of [-1,1]){
    loft(root,bright,[[.12,.24,.89,-.82],[.28,.36,1.03,-.82],[.43,.22,.93,-.83]]).position.x=s*.70;
    box(root,purple,s*.65,.31,-.94,.30,.15,.80,.052);
    box(root,mint,s*.68,.292,-1.35,.20,.083,.053,.027);
    for(const z of [-.88,.77]){
      round(root,purple,s*.48,.075,z,.215,.16,'y');
      round(root,mint,s*.48,.018,z,.151,.066,'y');
      const rotor=new T.Group();root.add(rotor);rotor.position.set(s*.48,-.023,z);
      const hub=mat(0xccfff5,.18,true);
      for(let k=0;k<3;k++){
        const a=k*Math.PI*2/3;
        box(rotor,hub,.086*Math.sin(a),0,.086*Math.cos(a),.036,.014,.102,.006).rotation.y=a;
      }
      bake(rotor);turbines.push(rotor);
    }
  }
  return turbines;
}

function coach(root,kind,assets,horseAsset){
  const medieval=kind==='medieval';
  const tan=mat(0xcd9a52),leather=mat(0x78452d),green=mat(0x2e6d59),cloth=mat(0x9d3f45);
  const horse=assetObject(horseAsset,2.24);
  horse.position.z=1.30;
  root.add(horse);
  const mixer=new T.AnimationMixer(horse);
  const walk=horseAsset.animations.find(a=>a.name==='AnimalArmature|Walk');
  const gallop=horseAsset.animations.find(a=>a.name==='AnimalArmature|Gallop');
  if(walk||gallop)mixer.clipAction((medieval?gallop:walk)??gallop??walk).play();

  const wagon=assetObject(assets.tradeWagon,medieval?2.9:2.62);
  root.add(wagon);wagon.position.z=-1.16;
  const wheels=[['WagonWheelLeft',-.872],['WagonWheelRight',.863]].map(([name,x])=>{
    const wheel=wagon.getObjectByName(name);
    const pivot=new T.Group();pivot.position.set(x,.555,-2.361);
    wheel.parent.add(pivot);pivot.add(wheel);wheel.position.copy(pivot.position).negate();
    return {pivot,r:.55*wagon.scale.x};
  });
  for(const s of [-1,1]){
    beam(root,leather,[s*.37,.55,-.70],[s*.34,.83,1.22],.067);
    beam(root,leather,[s*.35,.82,1.18],[s*.29,1.15,1.46],.065);
  }
  const cargo=(key,size,x,y,z)=>{
    const o=assetObject(assets[key],size);o.position.set(x,y,z);root.add(o);return o;
  };
  if(medieval){
    loft(root,green,[[.66,1.06,1.36,-1.80],[.86,1.32,1.62,-1.82],[1.74,1.25,1.55,-1.87]]);
    loft(root,cloth,[[1.73,1.33,1.69,-1.86],[1.84,1.40,1.76,-1.86],[2.12,1.04,1.54,-1.86],[2.17,.69,1.28,-1.86]]);
    box(root,gold,0,1.85,-1.86,1.42,.053,1.74,.018);
    box(root,deepGlass,0,1.36,-1.073,.57,.47,.051,.023);
    box(root,gold,0,1.36,-1.037,.035,.47,.023,.007);
    box(root,green,0,.88,-.90,.88,.25,.50);
    box(root,leather,0,1.02,-.78,.79,.11,.33);
    for(const s of [-1,1]){
      box(root,gold,s*.631,1.32,-1.69,.076,.61,.76,.033);
      box(root,deepGlass,s*.675,1.39,-1.69,.045,.40,.59,.021);
      box(root,gold,s*.700,1.39,-1.69,.035,.40,.033,.009);
      box(root,tan,s*.68,.86,-1.83,.22,.11,.54,.035);
      beam(root,gold,[s*.59,1.59,-1.26],[s*.75,1.46,-1.21],.056);
      box(root,ink,s*.747,1.31,-1.18,.153,.30,.15,.036);
      box(root,lamp,s*.747,1.33,-1.10,.10,.17,.031,.017);
    }
  }else{
    cargo('crate',.60,.10,.67,-1.73).rotation.y=.12;
    cargo('sack',.66,-.23,.64,-1.99).rotation.y=-.33;
    cargo('wood',.64,.13,.68,-2.10).rotation.y=1.53;
    box(root,tan,0,.95,-1.26,.88,.115,.30);
    // Utility canopy and tied cargo rather than a coach body.
    for(const s of [-1,1])beam(root,leather,[s*.48,.67,-2.21],[s*.48,1.28,-2.19],.061);
    box(root,mat(0xd8bd78),0,1.26,-2.12,1.04,.109,.44,.045);
  }
  const driver=assetObject(assets.keeper,1.21);
  driver.position.set(0,medieval?1.015:.92,medieval?-.78:-1.21);
  for(const name of ['upperlegr','upperlegl','upperarmr','upperarml']){
    const joint=driver.getObjectByName(name);
    if(joint)joint.rotation.x+=name.includes('leg')?-1.32:-.52;
  }
  root.add(driver);
  return {wheels,mixer,horse};
}
export function makePassingVehicle(kind,assets,horseAsset){
  const root=new T.Group();root.name='Passing traffic: '+kind;
  let wheels=[],turbines=[],mixer,horse;
  if(kind==='forest'||kind==='medieval')({wheels,mixer,horse}=coach(root,kind,assets,horseAsset));
  else if(kind==='industrial')wheels=industrial(root);
  else if(kind==='modern')wheels=modern(root);
  else turbines=hover(root);
  bake(root);
  const ownedGeometry=[
    ...root.children.filter(child=>child.isMesh),
    ...(horse ? [] : wheels.flatMap(({pivot})=>pivot.children)),
    ...turbines.flatMap(rotor=>rotor.children),
  ].map(child=>child.geometry);
  const fadeMaterials=new Map(), meshes=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    meshes.push([o,o.castShadow]);
    const owned=m=>{
      if(!fadeMaterials.has(m)){
        const clone=m.clone();fadeMaterials.set(m,clone);clone.alphaHash=true;
      }
      return fadeMaterials.get(m);
    };
    o.material=Array.isArray(o.material)?o.material.map(owned):owned(o.material);
  });
  return {root,horse,dispose(){
    ownedGeometry.forEach(g=>g.dispose());
    fadeMaterials.forEach(m=>m.dispose());
    mixer?.uncacheRoot(mixer.getRoot());
    root.removeFromParent();
  }, fade(amount){
    fadeMaterials.forEach(m=>{m.opacity=amount;});
    for(const [mesh,shadow] of meshes)mesh.castShadow=shadow&&amount>.9;
  },update(distance,dt,reduceMotion){
    for(const {pivot,r} of wheels)pivot.rotation.x=distance/r;
    if(mixer&&dt)mixer.update(dt*(kind==='medieval'?.91:1.16));
    for(const [i,rotor] of turbines.entries())rotor.rotation.y=reduceMotion?0:distance*(i%2?-5:5);
  }};
}
