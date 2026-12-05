// Original Timberloop model for Lumvee: Epochs. No third-party mesh, font or texture.
// Run from the repository root: node scripts/landmark-expansion/coaster.mjs
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import fs from 'node:fs';

if(!globalThis.FileReader) globalThis.FileReader=class {
  readAsArrayBuffer(blob){ blob.arrayBuffer().then(a=>{this.result=a;this.onloadend?.();}); }
};
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const UP=v(0,1,0), FORWARD=v(0,0,1), identity=new THREE.Quaternion();
const scene=new THREE.Scene();
const cartAmber=new THREE.Group(),cartCrimson=new THREE.Group();
cartAmber.name='Cart_Amber';cartCrimson.name='Cart_Crimson';
const palette={
 cedar:'#a36037', mahogany:'#673d2b', oak:'#d49a57', beamLit:'#c28349',
 paleWood:'#f2c487', rail:'#4b3f45', metal:'#74818a', peg:'#804b37',
 stone:'#b2a082', darkStone:'#8e826d', vine:'#67854d', brightVine:'#91a855',
 cream:'#f7dda4', ivory:'#fff2c2', wine:'#9d413b', scarlet:'#d66047',
 teal:'#3a8178', sky:'#62b8ac', amber:'#e8a747', orange:'#f7c371',
 shadow:'#57332d', moss:'#a7a14e', paleStone:'#d0bd9d',
};
const colorCache=new Map();
const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87,name:'Hand-painted fairground'});
const geoPool=new Map();
function paint(geo,name,container=scene,matrix=new THREE.Matrix4()){
 const color=colorCache.get(name)??new THREE.Color(palette[name]??name);
 colorCache.set(name,color);
 const flat=(geo.index?geo.toNonIndexed():geo).applyMatrix4(matrix);
 flat.deleteAttribute('uv');
 flat.deleteAttribute('normal'); // GLTFLoader uses flat face shading with no normal stream.
 const vertexColors=new Float32Array(flat.getAttribute('position').count*3);
 for(let i=0;i<vertexColors.length;i+=3)color.toArray(vertexColors,i);
 flat.setAttribute('color',new THREE.BufferAttribute(vertexColors,3));
 if(!geoPool.has(container))geoPool.set(container,[]);
 geoPool.get(container).push(flat);
}
const scale=v(1,1,1);
const xf=(p,q=identity)=>new THREE.Matrix4().compose(p,q,scale);
const euler=(x=0,y=0,z=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
function box(x,y,z,w,h,d,col,rot=0,c=scene){
 paint(new THREE.BoxGeometry(w,h,d),col,c,xf(v(x,y,z),euler(0,rot)));
}
function beam(a,b,w,d,col,c=scene){
 const q=new THREE.Quaternion().setFromUnitVectors(UP,b.clone().sub(a).normalize());
 paint(new THREE.BoxGeometry(w,a.distanceTo(b),d),col,c,xf(a.clone().lerp(b,.5),q));
}
function cylinder(x,y,z,r,rb,h,col,segments=8,q=identity,c=scene){
 paint(new THREE.CylinderGeometry(r,rb,h,segments),col,c,xf(v(x,y,z),q));
}
function facets(points, indices, col, c=scene){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(indices.flatMap(i=>points[i]),3));
 g.computeVertexNormals();paint(g,col,c);
}
const qWheel=euler(0,0,Math.PI/2);
const wheelRadius=.117;
const railTop=.033+.113/2;
const cartLift=.004;
const axles=new Map();

/** One free-standing, banked timber circuit. xz offsets follow the tangent. */
const curve=new THREE.CatmullRomCurve3([
 v(-.75,.70,2.20),v(-2.10,.73,2.05),v(-3.33,1.28,1.45),
 v(-3.84,2.15,.30),v(-3.57,2.76,-1.11),v(-2.45,3.14,-2.42),
 v(-.75,3.18,-2.72),v(.65,2.91,-2.59),v(2.13,1.62,-2.31),
 v(3.44,.76,-1.51),v(3.91,1.03,-.39),v(3.53,1.60,.72),v(2.54,1.35,1.70),
 v(1.21,.76,2.13),v(.19,.70,2.24),
],true,'catmullrom',.40);
curve.arcLengthDivisions=540;curve.updateArcLengths();
const length=curve.getLength(), sides=[-.285,.285];
function frame(u){
 const t=((u%1)+1)%1;
 const p=curve.getPointAt(t),forward=curve.getTangentAt(t).normalize();
 const lateral=UP.clone().cross(forward).normalize();
 const next=curve.getTangentAt((t+.008)%1),last=curve.getTangentAt(((t-.008)%1+1)%1);
 const turn=next.sub(last).dot(lateral);
 const bank=THREE.MathUtils.clamp(turn*.52,-.21,.21);
 lateral.applyAxisAngle(forward,-bank);
 const up=forward.clone().cross(lateral);
 const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lateral,up,forward));
 return {p,forward,lateral,up,q};
}
function local(f,x,y,z=0){return f.p.clone().addScaledVector(f.lateral,x).addScaledVector(f.up,y).addScaledVector(f.forward,z);}
function ribbon(offset,y,wide,tall,col){
 const points=[], faces=[], n=112;
 for(let i=0;i<=n;i++){
  const f=frame(i/n);
  for(const [x,e] of [[-1,-1],[1,-1],[1,1],[-1,1]])
   points.push(local(f,offset+x*wide/2,y+e*tall/2).toArray());
  if(!i)continue;
  for(let x=0;x<4;x++){
   const a=(i-1)*4+x,b=(i-1)*4+(x+1)%4,c=i*4+(x+1)%4,d=i*4+x;
   faces.push(a,b,c,a,c,d);
  }
 }
 facets(points,faces,col);
}
for(let i=0;i<2;i++){
 const o=sides[i];
 ribbon(o,-.125,.126,.195,'mahogany');
 ribbon(o,.033,.075,.113,'rail');
}
const ties=Math.ceil(length/.28);
for(let i=0;i<ties;i++){
 const f=frame(i/ties);
 paint(new THREE.BoxGeometry(.89,.094,.12),i%3===0?'paleWood':'beamLit',scene,xf(local(f,0,-.005),f.q));
}
const trestles=Math.ceil(length/.83);
for(let i=0;i<trestles;i++){
 const f=frame((i+.22)/trestles);
 const pair=[];
 for(const s of [-1,1]){
  const top=local(f,s*.41,-.20);
  const foot=local(f,s*(.53+Math.max(0,top.y)*.062),0);
  foot.y=.15;
  pair.push([foot,top]);
  const x=foot.x,z=foot.z;
  box(x,.089,z,.29,.178,.29,i%3?'stone':'darkStone',Math.atan2(f.forward.x,f.forward.z));
  box(x,.172,z,.22,.07,.22,'paleStone',Math.atan2(f.forward.x,f.forward.z));
  beam(foot,top,.19,.19,i%3?'cedar':'beamLit');
  if(top.y>1.1){
   const prev=frame((i*.999+.20)/trestles-.019);
   const inner=local(prev,s*.53,-.40);
   inner.y=Math.max(.23,top.y-.78);
   beam(inner,top,.086,.103,'oak');
  }
 }
 beam(local(f,-.60,-.17),local(f,.60,-.17),.14,.20,'oak');
 const [[a,b],[c,d]]=pair;
 if(Math.min(b.y,d.y)>.65){
  beam(a.clone().lerp(b,.23),c.clone().lerp(d,.77),.10,.155,'beamLit');
  if(f.p.y>1.3)beam(c.clone().lerp(d,.23),a.clone().lerp(b,.77),.10,.15,'cedar');
 }
 if(f.p.y>2.15){
  const back=frame((i-.78)/trestles);
  const p=local(back,-.41,-.22),q=local(f,-.41,-.21);
  q.y=Math.max(.28,q.y-.98);
  beam(p,q,.108,.13,'oak');
 }
 for(const s of [-1,1])beam(local(f,s*.51,-.18),local(f,s*.51,.31),.072,.081,'cedar');
}
for(const s of [-1,1])ribbon(s*.51,.29,.061,.067,'oak');

// Wooden loading porch above three stone stairs. Ticket tower stays clear
// of the rails; the entrance and heraldic sign face +Z.
const stationZ=3.05,stationX=-.38;
for(let i=0;i<13;i++){
 const x=stationX+(i-6)*.215;
 box(x,.595,stationZ,.205,.14,1.14,i%3===0?'paleWood':'oak');
}
for(const x of [-1.52,.78]){
 for(const z of [2.65,3.55]){
  box(x,.12,z,.32,.24,.32,'darkStone',.03);
  box(x,.40,z,.20,.5,.20,'cedar');
  box(x,.75,z,.19,.43,.19,'mahogany');
  box(x,1.07,z,.23,.14,.23,'oak');
 }
 beam(v(x,.955,2.62),v(x,.955,3.59),.07,.11,'oak');
}
for(let i=0;i<4;i++){
 const y=.065+(3-i)*.14,z=3.52+i*.205;
 box(-.33,y/2,z,1.18+.04*i,y,.40,'darkStone',0);
 box(-.33,y,z,1.22+.04*i,.085,.34,i%2?'paleStone':'stone');
}
for(const s of [-1,1]){
 const x=-.32+s*.68;
 beam(v(x,.82,3.47),v(x,.43,4.30),.08,.08,'mahogany');
}
for(const x of [-1.34,1.0])box(x,.78,3.56,.18,.19,.18,'oak');

const hut={x:-1.39,z:3.23,w:1.03,d:1.06};
for(const x of [hut.x-.55,hut.x+.55])for(const z of [2.65,3.82]){
 box(x,1.31,z,.115,1.35,.115,'mahogany');
 box(x,1.83,z,.17,.15,.17,'oak');
}
box(hut.x,1.10,3.70,1.08,.78,.21,'cedar');
for(let i=0;i<6;i++)box(hut.x-.48+i*.192,1.10,3.829,.027,.68,.015,'beamLit');
box(hut.x,1.51,3.70,1.19,.125,.34,'oak');
box(hut.x-.518,1.41,3.20,.14,1.05,.87,'cream');
box(hut.x+.52,.94,3.02,.13,.55,.77,'cedar');
const roof={
  left:hut.x-.71,right:hut.x+.71,front:3.99,back:2.49,mid:3.24,y:1.89,peak:2.47,
};
for(let i=0;i<9;i++){
 const a=roof.left+(roof.right-roof.left)*i/9,b=roof.left+(roof.right-roof.left)*(i+1)/9+.011;
 const col=i%2?'ivory':'teal', upper=roof.peak+.027*Math.sin(i*Math.PI/8);
 for(const z of [roof.front,roof.back]){
  const verts=[[a,upper,roof.mid],[b,upper,roof.mid],[b,roof.y,z],[a,roof.y,z]];
  facets(verts,[0,2,1,0,3,2,0,1,2,0,2,3],col);
  const tip=roof.y-(i%2?.18:.23);
  facets([[a,roof.y,z],[b,roof.y,z],[(a+b)/2,tip,z]],[0,1,2,0,2,1],col);
 }
}
beam(v(roof.left-.04,roof.peak,roof.mid),v(roof.right+.04,roof.peak,roof.mid),.12,.13,'oak');
box(hut.x,1.72,3.891,.80,.29,.095,'mahogany');
box(hut.x,1.72,3.949,.72,.215,.035,'teal');
beam(v(hut.x-.27,1.68,3.97),v(hut.x-.13,1.79,3.97),.027,.025,'amber');
beam(v(hut.x-.13,1.79,3.97),v(hut.x+.03,1.682,3.97),.027,.024,'amber');
beam(v(hut.x+.03,1.682,3.97),v(hut.x+.23,1.76,3.97),.027,.024,'amber');
for(const x of [hut.x-.25,hut.x+.24])cylinder(x,1.659,3.951,.037,.037,.03,'cream',7,euler(Math.PI/2));

// Entry arch and hand-carved ride pennants.
for(const x of [.48,1.70]){
 box(x,.94,3.96,.18,1.88,.18,'mahogany');
 box(x,.15,3.96,.27,.27,.25,'stone');
 box(x,1.63,3.96,.235,.16,.23,'beamLit');
}
beam(v(.41,1.83,3.96),v(1.08,2.19,3.96),.17,.18,'oak');
beam(v(1.08,2.19,3.96),v(1.76,1.83,3.96),.17,.18,'oak');
box(1.08,1.83,4.010,.71,.25,.12,'wine');
for(const x of [.91,1.08,1.25])box(x,1.83,4.074,.065,.06,.023,'cream',0);
for (const x of [.47,1.72]){
 box(x,1.50,4.102,.18,.25,.165,'mahogany');
 box(x,1.50,4.122,.123,.15,.16,'orange');
 cylinder(x,1.649,4.1,.01,.121,.15,'rail',4);
}
function pennant(x,y,z,h,col,flip=1){
 beam(v(x,y,z),v(x,y+h,z),.06,.06,'mahogany');
 cylinder(x,y+h,z,.062,.055,.08,'amber');
 const f=h*.47;
 facets([[x,y+h*.90,z],[x+.41*flip,y+h*.86,z+.08],[x+.66*flip,y+h*.72,z+.03],[x+.38*flip,y+h*.72,z+.08],[x,y+h*.90-f*.67,z]],
   [0,1,3,1,2,3,0,3,4,3,1,0,3,2,1,4,3,0],col);
}
pennant(-3.28,0,-.72,3.38,'scarlet');
pennant(-2.52,0,-2.16,4.02,'teal');
pennant(3.47,0,1.44,2.38,'wine',-1);
pennant(.61,0,3.95,2.17,'scarlet',1);

// Queue rail across the front (two openings for the porch and its arch).
for(const x of [-3.00,-2.46,2.19,2.92,3.65]){
 box(x,.073,3.69,.205,.146,.195,'stone');
 box(x,.38,3.69,.127,.52,.13,'cedar');
 cylinder(x,.665,3.69,.086,.075,.063,'oak');
}
for(const [a,b] of [[-3,-2.46],[2.19,2.92],[2.92,3.65]]){
 for(const y of [.27,.54])beam(v(a,y,3.69),v(b,y,3.69),.069,.104,'oak');
}
for(const [x,z,r] of [[-2.47,3.19,.155],[2.18,3.21,.16],[2.52,3.31,.11]]){
 cylinder(x,r*.96,z,r*.91,r,r*1.92,'cedar',7);
 for(const y of [r*.5,r*1.6])cylinder(x,y,z,r*1.035,r*1.035,.049,'rail',7);
}
for(const [x,z] of [[3.88,2.97],[-3.32,3.18],[-2.13,3.99],[1.77,3.18],[.73,-1.12]]){
 paint(new THREE.IcosahedronGeometry(.23,0),x>0?'brightVine':'vine',scene,xf(v(x,.145,z)));
 paint(new THREE.IcosahedronGeometry(.135,0),'vine',scene,xf(v(x+.15,.11,z-.09)));
}

function cart(container,tint,trim){
 box(0,.135,0,.55,.073,.70,'mahogany',0,container);
 box(0,.190,0,.522,.06,.62,'oak',0,container);
 for(const s of [-1,1]){
  const x=s*.245;
  box(x,.317,0,.075,.244,.672,tint,0,container);
  box(x,.435,0,.105,.065,.720,trim,0,container);
  box(x,.230,0,.079,.064,.693,'mahogany',0,container);
  for(const z of [-.22,0,.22]){
   box(x+s*.039,.32,z,.022,.187,.038,'oak',0,container);
  }
 }
 for(const s of [-1,1]){
  box(0,.311,s*.312,.508,.243,.083,tint,0,container);
  box(0,.428,s*.312,.526,.063,.101,trim,0,container);
 }
 box(0,.269,-.115,.376,.061,.16,'cream',0,container);
 box(0,.304,.292,.163,.147,.046,trim,0,container);
 box(0,.342,.321,.074,.052,.024,'cream',0,container);
 // Each axle is one child draw call with an actual hub pivot on the rail.
 const cartAxles=[];
 for(const [i,z] of [-.228,.228].entries()){
  const axle=new THREE.Group();
  axle.name=container.name+'_Axle_'+i;
  axle.position.set(0,railTop+wheelRadius-cartLift,z);
  container.add(axle);cartAxles.push(axle);
  for(const side of [-1,1]){
   cylinder(side*.304,0,0,wheelRadius,wheelRadius,.073,'rail',12,qWheel,axle);
   cylinder(side*.345,0,0,.079,.079,.027,'oak',8,qWheel,axle);
   for(let spoke=0;spoke<4;spoke++){
    const a=spoke*Math.PI/2;
    beam(v(side*.362,0,0),v(side*.362,.068*Math.cos(a),.068*Math.sin(a)),.014,.018,'metal',axle);
   }
   cylinder(side*.364,0,0,.035,.035,.026,'metal',7,qWheel,axle);
  }
 }
 axles.set(container,cartAxles);
}
cart(cartAmber,'amber','teal');
cart(cartCrimson,'scarlet','amber');

for(const [container,pieces] of geoPool){
 const merged=mergeVertices(mergeGeometries(pieces,false),.00005);
 const floatColors=merged.getAttribute('color');
 merged.setAttribute('color',new THREE.BufferAttribute(Uint8Array.from(floatColors.array,s=>Math.round(s*255)),3,true));
 const mesh=new THREE.Mesh(merged,material);
 mesh.name=container===scene?'Timberloop_Joinery':container.name+'_Mesh';
 container.add(mesh);
 pieces.forEach(piece=>piece.dispose());
}
scene.add(cartAmber,cartCrimson);

const period=16,start=-.004;
function pose(cart,u){
 const f=frame(u);
 cart.position.copy(local(f,0,cartLift));
 cart.quaternion.copy(f.q);
}
pose(cartAmber,start);pose(cartCrimson,start-.036);
const count=192, times=[], trip=[], timesForArc=[0];
const frames=[...Array(count)].map((_,i)=>frame(start+(i+.5)/count));
for(const f of frames){
 // Slow through the loading station and climbing turns; roll quickest downhill.
 const speed=THREE.MathUtils.clamp(1.12-f.forward.y*1.05,.58,1.95);
 timesForArc.push(timesForArc.at(-1)+(1/speed));
}
for(let i=0;i<=count;i++){times.push(period*timesForArc[i]/timesForArc.at(-1));trip.push(start+i/count);}
const tracks=[];
for(const [c,offset] of [[cartAmber,0],[cartCrimson,-.036]]){
 const rotations=[],translations=[];
 for(const u of trip){
  const f=frame(u+offset),pos=local(f,0,cartLift).toArray(),q=f.q.toArray();
  if(rotations.length&&q.reduce((sum,n,j)=>sum+n*rotations[rotations.length-4+j],0)<0)q.forEach((n,j)=>q[j]=-n);
  translations.push(...pos);rotations.push(...q);
 }
 tracks.push(new THREE.VectorKeyframeTrack(c.name+'.position',times,translations));
 tracks.push(new THREE.QuaternionKeyframeTrack(c.name+'.quaternion',times,rotations));
 // Keep the reset seamless by rounding to the nearest full turn per lap.
 // Sample at the same arc stations as the cart, so slowing uphill also slows the wheels.
 const turns=Math.round(length/(2*Math.PI*wheelRadius));
 const roll=trip.flatMap((_,i)=>euler(i/count*turns*2*Math.PI).toArray());
 for(const axle of axles.get(c))tracks.push(new THREE.QuaternionKeyframeTrack(axle.name+'.quaternion',times,roll));
}
const clip=new THREE.AnimationClip('TimberloopRide',period,tracks);
scene.updateMatrixWorld(true);
const bounds=new THREE.Box3().setFromObject(scene),dims=bounds.getSize(v(0,0,0)), worldMax=8.4, rawMax=Math.max(...dims);
const modelSize=worldMax/rawMax;
const result=await new GLTFExporter().parseAsync(scene,{binary:true,animations:[clip],onlyVisible:true});
fs.writeFileSync(new URL('../../src/assets/settlement/store-expansion/timberloopCoaster.glb',import.meta.url),Buffer.from(result));
console.log(JSON.stringify({dimensions:dims.toArray(), boundsMin:bounds.min.toArray(),boundsMax:bounds.max.toArray(),
 length, triangles:[...geoPool.keys()].reduce((n,c)=>n+c.children.find(child=>child.isMesh).geometry.index.count/3,0),drawCalls:geoPool.size,
 size:worldMax,width:Math.ceil((dims.x*modelSize+.32)*10)/10,depth:Math.ceil((dims.z*modelSize+.32)*10)/10,bytes:result.byteLength}));
