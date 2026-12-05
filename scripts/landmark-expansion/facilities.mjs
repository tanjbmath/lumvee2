/**
 * Original low-poly Alderbrook civic landmark models. No third-party geometry or textures.
 * npm ci; node scripts/landmark-expansion/facilities.mjs
 * Box/roof/cylinder shells are deliberately faceted with linear vertex colours, one draw call
 * for each static shell. Clock hands and water droplets are independent animated nodes.
 */
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mkdir,writeFile} from 'node:fs/promises';

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob){void blob.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();});}
};
const V=(x,y,z)=>new T.Vector3(x,y,z);
const P={
 stone:'#a7aaaa',lightStone:'#d3c9ad',darkStone:'#747c75',mortar:'#909a91',plaster:'#f0d398',cream:'#f4e3b6',
 oak:'#a9683e',lightOak:'#cf8c53',darkOak:'#664532',woodEdge:'#855234',floor:'#be995d',clay:'#a85a43',
 bronze:'#a26a42',copper:'#cd7b53',copperLit:'#df9a6d',brass:'#e5b658',iron:'#424c4d',shadow:'#4b4541',
 teal:'#4a887e',tealLight:'#71a795',tealDark:'#33675f',aqua:'#65c5ae',sea:'#427f83',
 red:'#b6534b',salmon:'#d5785f',blue:'#536a86',blueLit:'#7389a8',amber:'#ffd87f',
 glass:'#779b9e',paper:'#f6e5bc',ink:'#484440',leaf:'#72915d',leafDark:'#53744f',grain:'#e8c576',
};
const power=(i)=>[1,.89,1.035,.965,1.075,.93,1.015][i%7];
let parts=[], moving=[], tracks=[], clipName='';
const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.87});
function mergedGeometry(items){
  const merged=mergeGeometries(items,false);
  const optimized=mergeVertices(merged);
  merged.dispose();
  for(const geo of items)geo.dispose();
  return optimized;
}
function movingMesh(name,draw){
  const shell=parts;
  parts=[];
  try {
    draw();
    const mesh=new T.Mesh(mergedGeometry(parts),material);
    mesh.name=name;moving.push(mesh);return mesh;
  } finally {parts=shell;}
}
function g(mesh,c,tx=[0,0,0],ry=0,tone=1){
  if(mesh.index){const old=mesh;mesh=old.toNonIndexed();old.dispose();}
  mesh.deleteAttribute('uv');mesh.deleteAttribute('uv1');
  if(!mesh.getAttribute('normal'))mesh.computeVertexNormals();
  mesh.rotateY(ry);mesh.translate(...tx);
  const col=new T.Color(P[c]??c).multiplyScalar(tone);
  const data=new Float32Array(mesh.getAttribute('position').count*3);
  for(let i=0;i<data.length;i+=3){data[i]=col.r;data[i+1]=col.g;data[i+2]=col.b;}
  mesh.setAttribute('color',new T.BufferAttribute(data,3));
  parts.push(mesh);
}
function box(x,y,z,w,h,d,c,r=0,tone=1){g(new T.BoxGeometry(w,h,d),c,[x,y,z],r,tone);}
function bevel(x,y,z,w,h,d,c,r=0,round=.075,tone=1){
 const b=Math.min(round,w*.23,h*.23,d*.23),X=w/2-b,Y=h/2-b;
 const s=new T.Shape();s.moveTo(-X,-Y);s.lineTo(X,-Y);s.lineTo(X,Y);s.lineTo(-X,Y);s.closePath();
 const q=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1,steps:1});
 q.translate(0,0,-(d-2*b)/2);g(q,c,[x,y,z],r,tone);
}
function cyl(x,y,z,rTop,rBot,h,c,s=10,dir='y',ry=0,tone=1){
  const q=new T.CylinderGeometry(rTop,rBot,h,s,1,false);
  if(dir==='z')q.rotateX(Math.PI/2);
  if(dir==='x')q.rotateZ(Math.PI/2);
  g(q,c,[x,y,z],ry,tone);
}
function ball(x,y,z,r,c,sx=1,sy=1,sz=1){
 const q=new T.IcosahedronGeometry(r,1).scale(sx,sy,sz);g(q,c,[x,y,z]);
}
function rod(A,B,w,d,c,t=1){
  A=V(...A);B=V(...B);const diff=B.clone().sub(A);
  const q=new T.BoxGeometry(w,diff.length(),d);
  q.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),diff.normalize()));
  g(q,c,A.add(B).multiplyScalar(.5).toArray(),0,t);
}
function pin(A,B,r,c,n=6){
  A=V(...A);B=V(...B);const diff=B.clone().sub(A);
  const q=new T.CylinderGeometry(r,r,diff.length(),n);
  q.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),diff.normalize()));
  g(q,c,A.add(B).multiplyScalar(.5).toArray());
}
function shape(points,z,d,c,x=0,y=0,r=0){
  const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();
  g(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,steps:1,curveSegments:3}),c,[x,y,z],r);
}
function arch(x,y,z,w,h,arcDepth,wood,inside='shadow'){
 const R=w*.5,H=h-R,N=12;
 const thumb=(r)=>Array.from({length:N+1},(_,i)=>[Math.cos(i*Math.PI/N)*r,H+Math.sin(i*Math.PI/N)*r]);
 const points=[[-R,0],[R,0],...thumb(R)];
 shape(points,z,arcDepth,inside,x,y);
 const trim=Math.min(.16,w*.16);
 for(const s of [-1,1])bevel(x+s*(R+trim*.53),y+(H*.5),z+arcDepth*.5,trim,H+.04,arcDepth+.11,wood,0,.018);
 for(let i=0;i<N;i++){
   const a=i*Math.PI/N,b=(i+1)*Math.PI/N;
   const verts=[[R*Math.cos(a),H+R*Math.sin(a)],[(R+trim)*Math.cos(a),H+(R+trim)*Math.sin(a)],
      [(R+trim)*Math.cos(b),H+(R+trim)*Math.sin(b)],[R*Math.cos(b),H+R*Math.sin(b)]];
   shape(verts,z-.038,arcDepth+.12,wood,x,y);
 }
}
function steps(x,y,z,w,d,n,c){
 for(let i=0;i<n;i++){
   const run=d/n, rise=y/n;
   bevel(x,(n-i-.5)*rise,z+(i+.5)*run,w+.18*i,rise,run+.05,c,0,.04,power(i));
 }
}
function roof(x,y,z,w,d,rise,c){
 const X=w/2,D=d/2;
 shape([[-X,0],[0,rise],[X,0]],z-D,d,'darkOak',x,y);
 const parts=6, strips=Math.ceil(d/.48);
 for(const s of [-1,1]){
   for(let j=0;j<parts;j++){
     const mix=(j+.54)/parts,dx=s*X*mix,dy=y+rise*(1-mix);
     const length=Math.hypot(X,rise)/parts+.055,angle=s*-Math.atan2(rise,X);
     for(let k=0;k<strips;k++){
       const zz=z-D+(k+.5+(.1*(j%2)))*d/strips;
       const q=new T.BoxGeometry(length,.105,d/strips+.034);
       q.rotateZ(angle);g(q,c,[x+dx,dy+.054,zz],0,power(2*j+3*k+(s+1)));
     }
   }
   for(const zz of [-D,D])
     rod([x+s*X,y+.03,z+zz],[x,y+rise+.025,z+zz],.14,.18,'lightOak');
 }
 pin([x,y+rise+.085,z-D-.09],[x,y+rise+.085,z+D+.09],.095,'lightOak');
}
function braces(x,y,z,w,h){
  const l=x-w/2,r=x+w/2;
  for(const u of [l,r])bevel(u,y+h/2,z,.14,h,.15,'darkOak',0,.022);
  bevel(x,y+h,z,w+.2,.16,.17,'oak',0,.027);
  rod([l+.05,y+.16,z],[l+.6,y+.68,z],.108,.15,'oak');
  rod([r-.05,y+.16,z],[r-.6,y+.68,z],.108,.15,'oak');
}
function brickCourse(x,y,z,w,sz,c='stone',front=true){
 let n=Math.ceil(w/sz);for(let i=0;i<n;i++)
   bevel(x-w/2+(i+.5)*w/n,y,z,w/n-.032,.215,.15,c,0,.035,power(i+Math.round(y*6)));
}
function ledge(x,y,z,w,d){bevel(x,y,z,w,.16,d,'darkStone');bevel(x,y+.092,z,w+.08,.095,d+.09,'lightStone');}
function windowFront(x,y,z,w,h){
  arch(x,y,z,w,h,.047,'darkOak','glass');
  const M=h-.14,L=h*.50;
  box(x,y+L,z+.063,w-.07,.058,.06,'lightOak');
  box(x,y+M*.5,z+.065,.055,M,.06,'lightOak');
  bevel(x,y-.025,z+.09,w+.34,.094,.23,'lightOak',0,.02);
}
function lantern(x,y,z,c='amber'){
 box(x,y+.08,z-.13,.07,.07,.32,'iron');
 cyl(x,y,z,.04,.11,.12,'iron',6);
 bevel(x,y-.15,z,.165,.18,.158,c,0,.022);
 bevel(x,y-.27,z,.205,.065,.17,'iron',0,.018);
 for(const u of [-1,1]) for(const v of [-1,1])box(x+u*.071,y-.17,z+v*.067,.02,.18,.02,'iron');
}
function flag(x,y,z,r,c){
 box(x,y+.27,z,.047,.76,.047,'darkOak');
 const s=new T.Shape();s.moveTo(0,.62);s.lineTo(.53,.57);s.lineTo(.41,.42);s.lineTo(.58,.28);s.lineTo(0,.31);s.closePath();
 g(new T.ExtrudeGeometry(s,{depth:.032,bevelEnabled:false}),c,[x,y,z],r);
 ball(x,y+.68,z,.055,'brass');
}
function barrel(x,z,scale=1, lid='oak'){
 cyl(x,.155*scale,z,.177*scale,.155*scale,.29*scale,'oak');
 cyl(x,.338*scale,z,.154*scale,.183*scale,.095*scale,'oak');
 cyl(x,.389*scale,z,.143*scale,.143*scale,.018*scale,lid);
 for(const y of [.1,.29])cyl(x,y*scale,z,.183*scale,.183*scale,.036*scale,'iron');
}
function tilePath(cx,z,w,d,n=4){
 for(let row=0;row<n;row++){
   const t=d/n,cols=3;
   for(let k=0;k<cols;k++) bevel(cx+(k-1)*w/cols+(row%2?-.05:.05),.05,z+(row+.5)*t,w/cols-.03,.1,t-.023,
    'lightStone',(k===1?.024:-.015)*(row%2?1:-1),.022,power(row*3+k));
 }
}
function clock(cx,cy,cz,r,angle){
  const side=(a,b,z)=>[cx+Math.cos(angle)*a+Math.sin(angle)*z,cy+b,cz-Math.sin(angle)*a+Math.cos(angle)*z];
  for(const [radius,depth,c,zz] of [[r+.12,.10,'darkOak',0],[r+.06,.11,'brass',.048],[r,.09,'paper',.076]])
    cyl(...side(0,0,zz),radius,radius,depth,c,24,'z',angle);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,v=i%3===0?.142:.086;
    pin(side(Math.cos(a)*(r-.10),Math.sin(a)*(r-.10),.137),side(Math.cos(a)*(r-.10-v),Math.sin(a)*(r-.10-v),.137),i%3===0?.038:.026,'ink',5);
  }
  // Both faces show the same time. Hold the watchmaker's familiar 10:10 pose
  // without a mixer. On Play the hands turn at a true 12:1 ratio; a complete
  // compressed 12-hour period makes the loop seam invisible on both faces.
  clipName='BrasshourLoop';
  const face=angle===0?'Front':'Side', cycle=192;
  const turnAxis=V(0,0,1), mounting=new T.Quaternion().setFromAxisAngle(V(0,1,0),angle);
  function hand(label,t,length,width,color,rate,depth){
    const name=face+label+'Hand';
    const mesh=movingMesh(name,()=>shape([
      [-width*.48,-.07],[width*.48,-.07],[width*.36,length*.79],[width*.62,length*.79],
      [0,length],[-width*.62,length*.79],[-width*.36,length*.79],
    ],-.017,.034,color));
    mesh.position.set(...side(0,0,depth));
    const spin=offset=>mounting.clone().multiply(new T.Quaternion().setFromAxisAngle(turnAxis,t-offset));
    mesh.quaternion.copy(spin(0));
    const divisions=rate*4;
    const samples=Array.from({length:divisions+1},(_,i)=>cycle*i/divisions);
    tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',samples,
      samples.flatMap((_,i)=>spin(i*Math.PI*.5).toArray())));
  }
  hand('Hour',Math.PI/3,r*.57,.082,'tealDark',1,.162);
  hand('Minute',-Math.PI/3,r*.70,.054,'ink',12,.189);
  ball(...side(0,0,.222),.058,'copper');
}
function brasshourTower(){
 const w=2.32,d=2.42;
 for(let i=0;i<3;i++){const s=.18*i;bevel(0,.15+i*.25,0,w+.70-s,.27,d+.68-s,'darkStone');}
 bevel(0,1.16,0,w+.1,1.58,d+.11,'stone');
 for(const z of [-1.276,1.276])for(const x of [-1.05,1.05])
  for(let k=0;k<5;k++)bevel(x+(k%2?.017:-.017),.77+k*.235,z,k%2?.34:.40,.205,.10,'lightStone',0,.033,power(k));
 steps(0,.51,1.16,1.32,.77,3,'lightStone');
 arch(0,.51,1.269,.81,1.19,.062,'lightOak','darkOak');
 pin([.23,.82,1.363],[.23,.82,1.445],.05,'brass');
 ledge(0,1.98,0,w+.34,d+.35);
 bevel(0,2.89,0,w-.25,1.75,d-.32,'plaster');
 braces(0,2.03,1.059,w-.32,1.56);
 braces(0,2.03,-1.059,w-.32,1.56);
 for(const x of [-.94,.94]){
  for(const z of [-1.10,1.1])bevel(x,2.87,z,.19,1.73,.19,'darkOak',0,.034);
  rod([x,2.15,-1.07],[x,3.51,1.07],.105,.105,'oak');
  box(x,2.34,0,.12,.15,2.18,'oak');
 }
 ledge(0,3.77,0,w+.34,d+.37);
 bevel(0,4.47,0,2.52,1.42,2.58,'plaster');
 for(const x of [-1.22,1.22])for(const z of [-1.21,1.21])bevel(x,4.45,z,.16,1.38,.16,'darkOak',0,.025);
 clock(0,4.43,1.29,.575,0);
 clock(1.27,4.43,0,.575,Math.PI/2);
 ledge(0,5.20,0,2.83,2.9);
 for(let i=0;i<5;i++){
   const R=[2.06,1.77,1.45,1.16,.87,.15],Y=[5.23,5.50,5.86,6.30,6.69,7.18];
   cyl(0,(Y[i]+Y[i+1])/2,0,R[i+1],R[i],Y[i+1]-Y[i],i%2?'teal':'tealLight',4,'y',Math.PI/4);
 }
 ball(0,7.23,0,.145,'brass');
 flag(0,7.42,0,-.25,'salmon');
 lantern(-.76,1.57,1.44);lantern(.76,1.57,1.44);
}
function envelope(x,y,z,w='.68',r=0){
 w=Number(w); const h=w*.70;
 bevel(x,y,z,w,h,.065,'paper',r,.025);
 const F=(u,v)=>[x+Math.cos(r)*u,y+v,z-Math.sin(r)*u+.041*Math.cos(r)];
 rod(F(-w*.43,h*.30),F(0,-h*.033),.025,.025,'woodEdge');
 rod(F(w*.43,h*.30),F(0,-h*.033),.025,.025,'woodEdge');
 cyl(x,y-h*.04,z+.051,.071,.071,.023,'salmon',9,'z',r);
}
function swallowPost(){
 const X=-.9;
 bevel(X,.16,-.22,3.4,.33,3.35,'darkStone');
 bevel(X,1.35,-.22,3.26,2.42,3.20,'plaster');
 braces(X,.35,1.414,3.08,1.90);
 for(const x of [X-1.63,X+1.63])for(const z of [-1.8,1.39])
  bevel(x,1.45,z,.156,2.22,.17,'darkOak',0,.022);
 // Front letter hatch, set into the plaster face; the returned cubbies stand beside it.
 bevel(-1.23,1.52,1.427,2.21,1.16,.17,'darkOak',0,.056);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){
  const x=-1.93+.71*i,y=1.27+.50*j;
  bevel(x,y,1.528,.62,.397,.11,'shadow',0,.03);
  if((i+j)%3!==1)envelope(x-.03,y-.04,1.60,.41);
 }
 bevel(-1.225,.926,1.72,2.37,.16,.57,'lightOak');
 for(const x of [-2.2,-.28])rod([x,.37,1.50],[x,.91,1.97],.13,.15,'darkOak');
 for(const x of [X-1.69,X+1.69]) {
   for(const z of [-1.3,.2,.92])bevel(x,1.53,z,.14,.93,.52,'tealDark',0,.03);
 }
 roof(X,2.58,-.20,3.68,3.72,1.17,'teal');
 // Swift house above the yard: staggered narrow roosts and a dark circular opening.
 bevel(1.52,.22,-.67,1.62,.44,1.85,'lightStone');
 for(const x of [1.00,2.11])for(const z of [-1.33,.06]){
  bevel(x,1.55,z,.22,2.45,.24,'darkOak',0,.04);
  bevel(x,.38,z,.32,.21,.31,'darkStone');
 }
 for(const z of [-1.33,.08])rod([.99,.51,z],[2.08,1.73,z],.10,.14,'oak');
 bevel(1.55,2.78,-.64,1.44,1.11,1.56,'salmon');
 for(const x of [1.20,1.89]){
   cyl(x,2.93,.18,.173,.173,.09,'lightOak',9,'z');
   cyl(x,2.93,.239,.104,.104,.032,'shadow',9,'z');
   pin([x,2.74,.21],[x,2.74,.585],.043,'lightOak');
 }
 roof(1.55,3.34,-.64,1.80,1.87,.66,'tealDark');
 // Sign projects above the loading corner, large enough to read from overhead.
 rod([2.13,2.13,.05],[2.14,2.13,1.65],.125,.15,'darkOak');
 pin([1.84,2.13,1.27],[1.84,1.84,1.27],.027,'iron');
 pin([2.42,2.13,1.27],[2.42,1.84,1.27],.027,'iron');
 bevel(2.13,1.66,1.27,.85,.49,.15,'tealDark');
 envelope(2.13,1.66,1.37,.66);
 tilePath(-1.22,1.51,2.4,.80,3);
 for(const [x,z,s] of [[1.52,.54,1.1],[1.92,.81,.89]])barrel(x,z,s,'paper');
 lantern(-2.35,2.16,1.60);
}
function book(cx,cy,cz,w,r=0){
  const F=(x,y,z)=>[cx+Math.cos(r)*x+Math.sin(r)*z,cy+y,cz-Math.sin(r)*x+Math.cos(r)*z];
  const page=(side,c,extra)=>{
     const q=new T.BoxGeometry(w*.49,w*.64,.07);q.rotateY(-side*.23);q.rotateY(r);
     g(q,c,F(side*w*.246,0,extra+side*side*.027));
  };
  for(const side of [-1,1]){
    page(side,'blue',-.036);
    page(side,'paper',.022);
    for(let i=0;i<4;i++){
      const t=w*.13*(i-1.5),off=side*.25*w;
      rod(F(off-.16*w,t,.112),F(off+.16*w-(i===3?.11*w:0),t,.112),.021,.017,'oak');
    }
  }
  pin(F(0,-w*.34,.076),F(0,w*.34,.076),.034,'brass',5);
}
function storyvaultLibrary(){
 bevel(0,.21,-.28,4.65,.42,3.64,'darkStone');
 bevel(0,1.38,-.27,4.46,2.27,3.48,'cream');
 // One large vaulted daylight window, two flanking stone buttresses.
 shape([[-2.24,0],[0,2.03],[2.24,0]],-2.02,3.50,'cream',0,2.47);
 const X=2.37,Y=2.48,H=2.14;
 // Two pitched laps of deep blue shingles; the broad front vault reads from the town camera.
 roof(0,Y,-.28,X*2,3.91,H,'blue');
 for(const s of [-1,1]){
   const xx=s*1.92;
   bevel(xx,1.38,1.57,.57,2.43,.38,'lightStone',0,.09);
   for(let i=0;i<4;i++)bevel(xx+(i%2===0?.06*s:0),.48+i*.50,1.76,.49,.095,.13,'stone',0,.02);
   bevel(xx,2.68,1.52,.68,.15,.5,'lightStone');
 }
 arch(0,1.49,1.705,1.65,2.27,.11,'lightStone','tealDark');
 for(const [x,h] of [[-.52,1.16],[0,1.44],[.52,1.16]])windowFront(x,2.01,1.835,.36,h);
 bevel(0,1.47,1.79,2.1,.14,.32,'lightStone');
 arch(0,.35,1.51,1.18,1.10,.12,'lightStone','darkOak');
 for(const x of [-.34,-.17,0,.17,.34])box(x,.75,1.653,.024,.75,.013,'woodEdge');
 ball(.36,.78,1.691,.052,'brass');
 steps(0,.38,1.55,1.50,.61,3,'lightStone');
 // Reading alcoves, each with shelves behind a long wooden seat/pile of folios.
 for(const s of [-1,1]){
   bevel(s*1.34,.93,1.55,.62,.91,.12,'darkOak');
   for(let j=0;j<2;j++){
    bevel(s*1.34,.62+j*.28,1.67,.64,.065,.21,'lightOak');
    for(let i=0;i<5;i++)box(s*1.55-.10*i,.726+j*.28,1.68,.075,.14+(i%2)*.047,.15,['red','teal','paper','blue','oak'][(i+j)%5],.03*(i-2));
   }
   lantern(s*1.54,1.70,1.69);
 }
 bevel(0,3.91,1.76,.71,.54,.12,'blue');
 book(0,3.91,1.87,.68,.0);
 flag(0,4.71,.77,-.38,'tealLight');
}
function roundBasin(x,y,z,r,c='sea',height=.43){
  cyl(x,y+height*.32,z,r+.055,r-.052,height*.65,'stone',12);
  cyl(x,y+height*.62,z,r-.136,r-.136,.055,c,12);
  for(let k=0;k<12;k++){
    const a=k*Math.PI/6,b=(k+1)*Math.PI/6;
    let A=[x+Math.cos(a)*r,y+height*.73,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,y+height*.73,z+Math.sin(b)*r];
    rod(A,B,.145,.20,k%2?'lightStone':'stone',power(k));
  }
}
function copperdropBaths(){
 const ox=.38,oz=-.75;
 cyl(ox,.19,oz,1.94,2.10,.38,'darkStone',10);
 cyl(ox,1.19,oz,1.79,1.94,1.79,'lightStone',10);
 for(const s of [-1,1]){
   const x=ox+s*1.23;
   for(let i=0;i<5;i++)bevel(x,.52+i*.30,oz+1.53,.40+(i%2)*.1,.155,.21,'stone',s*.40,.037,power(i+3));
 }
 cyl(ox,2.18,oz,1.98,1.96,.22,'darkStone',10);
 cyl(ox,2.35,oz,1.98,1.98,.17,'copperLit',10);
 const ys=[2.42,2.67,3.01,3.31,3.57,3.78], rs=[1.88,1.83,1.65,1.34,.86,.095];
 for(let i=0;i<5;i++){
   const y=(ys[i]+ys[i+1])/2;
   cyl(ox,y,oz,rs[i+1],rs[i],ys[i+1]-ys[i],i%2?'copper':'copperLit',10);
   for(let k=0;k<10;k++){
     const a=(k+.5)*Math.PI*.2, s=.972;
     pin([ox+Math.sin(a)*rs[i]*s,ys[i]-.015,oz+Math.cos(a)*rs[i]*s],
         [ox+Math.sin(a)*rs[i+1]*s,ys[i+1]+.002,oz+Math.cos(a)*rs[i+1]*s],.033,'bronze',5);
   }
 }
 cyl(ox,3.87,oz,.19,.252,.179,'bronze',8);ball(ox,4.05,oz,.15,'brass');
 arch(ox,.31,oz+1.82,1.05,1.58,.15,'lightStone','darkOak');
 for(const u of [-.31,-.14,.02,.19,.36])box(ox+u,.94,oz+2.00,.022,.96,.032,'woodEdge');
 steps(ox,.36,oz+1.93,1.21,.52,3,'lightStone');
 for(const s of [-1,1]){
  const x=ox+s*.98;windowFront(x,.95,oz+1.61,.46,.84);
  lantern(x,1.89,oz+1.71,'aqua');
 }
 // Outdoor plunge pool with shimmering green mosaic and retaining seats; no transparent shader.
 roundBasin(-1.32,0,1.76,1.16,'aqua',.68);
 for(const [x,z] of [[-1.41,1.87],[-1.78,1.58],[-1.25,1.37],[-1.62,2.03],[-.95,1.46]]){
   box(x,.462,z,.29,.01,.045,'tealLight',.08);
 }
 for(const s of [-1,1]){
   const x=1.52+s*.67,z=1.66;
   bevel(x,.11,z,.42,.22,.42,'darkStone');
   cyl(x,.95,z,.106,.135,1.6,'lightStone',8);
   cyl(x,1.78,z,.21,.145,.20,'lightStone',8);
 }
 rod([.82,1.91,1.65],[2.20,1.91,1.65],.12,.15,'darkOak');
 shape([[-.77,1.84],[-.77,2.01],[.77,2.01],[.77,1.84]],1.37,.51,'teal',1.50,0);
 flag(2.18,1.91,1.65,.28,'aqua');
}
function raincatchCistern(){
 const Cx=-.48,Cz=-.38;
 for (const x of [-1.64,.68]) for(const z of [-1.34,.58]){
   bevel(x,.14,z,.66,.27,.69,'stone');
   bevel(x,1.20,z,.34,2.15,.31,'darkOak');
   bevel(x,.45,z,.49,.19,.44,'darkStone');
 }
 for(const x of [-1.64,.68]){
   rod([x,.32,-1.30],[x,1.49,.55],.18,.19,'lightOak');
   rod([x,.32,.55],[x,1.49,-1.30],.14,.19,'oak');
 }
 for(const z of [-1.34,.58])rod([-1.62,1.59,z],[.69,1.59,z],.244,.235,'oak');
 bevel(Cx,1.67,Cz,3.18,.285,2.52,'darkOak');
 // Dodecagon of pronounced vertical staves and an open lip, with actual inset water.
 const N=14,R=1.43,H=1.37,Y=1.80;
 cyl(Cx,Y+.09,Cz,R-.03,R-.16,.19,'oak',N);
 for(let i=0;i<N;i++){
  const a=(i+.5)*Math.PI*2/N;
  const pos=[Cx+R*Math.sin(a),Y+H/2,Cz+R*.85*Math.cos(a)];
  bevel(...pos,2*R*Math.sin(Math.PI/N)*1.015,H,.15,'lightOak',Math.atan2(.85*Math.sin(a),Math.cos(a)),.023,power(i));
 }
 const rail=(y,r,w,c)=>{
  for(let i=0;i<N;i++){
   const pt=k=>{const a=k*2*Math.PI/N;return [Cx+Math.sin(a)*r,y,Cz+Math.cos(a)*r*.85];};
   rod(pt(i),pt(i+1),w,.082,c,power(i));
  }
 };
 rail(Y+.18,R+.074,.17,'iron');rail(Y+H-.27,R+.074,.12,'iron');rail(Y+H,R+.072,.19,'lightOak');
 const face=new T.CylinderGeometry(R-.083,R-.083,.045,N).scale(1,1,.835);
 g(face,'sea',[Cx,2.938,Cz]);
 for(const [x,z] of [[-.92,-.72],[-.48,-.50],[.17,-.71],[-.27,.10],[-.83,.3]])box(x,2.965,z,.36,.01,.05,'aqua',.14);
 // Collector: a curved terracotta rain scoop tapering to a copper spout into the tank.
 const xx=.83,w=1.66,zz=-1.38;
 for(const i of [-1,1]){
   bevel(xx+i*.80,2.72,zz,.16,2.40,.18,'darkOak');
   rod([xx+i*.81,2.86,zz],[xx+i*.81,3.64,-2.24],.11,.11,'oak');
 }
 const scoop=(z,y,width)=>[[-width/2,y+.41],[-width*.33,y+.10],[0,y],[width*.33,y+.10],[width/2,y+.41]].map(([x,y])=>[x+xx,y,z]);
 const a=scoop(-2.17,3.68,w),b=scoop(-.88,3.40,1.34);
 for(let i=0;i<4;i++){
  const A=V(...a[i]),B=V(...a[i+1]),C=V(...b[i+1]),D=V(...b[i]);
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([...A.toArray(),...C.toArray(),...B.toArray(),...A.toArray(),...D.toArray(),...C.toArray()],3));
  q.computeVertexNormals();g(q,'copper',undefined,0,power(i));
  const back=q.clone().translate(0,-.048,0);
  const ps=back.getAttribute('position');
  for(let j=0;j<ps.count;j+=3){const v=[ps.getX(j+2),ps.getY(j+2),ps.getZ(j+2)];ps.setXYZ(j+2,ps.getX(j+1),ps.getY(j+1),ps.getZ(j+1));ps.setXYZ(j+1,...v);}
  back.computeVertexNormals();g(back,'bronze');
  pin(a[i],b[i],.044,'bronze');
 }
 pin(a.at(-1),b.at(-1),.044,'bronze');
 pin([.82,3.45,-.86],[.82,3.34,-.44],.096,'copperLit');
 pin([.82,3.34,-.44],[.82,3.117,-.46],.086,'aqua');
 // Down-feed pipe, hand pump and actual collection trough.
 for(const [A,B] of [[[.77,2.24,.52],[1.27,2.24,.52]],[[1.27,2.24,.52],[1.27,.98,.52]],[[1.27,.98,.52],[1.27,.98,1.52]]])pin(A,B,.112,'copper',8);
 for(const [x,y,z,dir] of [[1.27,2.25,.52,'x'],[1.27,.98,.53,'y'],[1.27,.98,1.43,'z']])cyl(x,y,z,.145,.145,.13,'copperLit',8,dir);
 pin([1.27,1.20,1.24],[1.27,1.20,1.66],.047,'iron');
 cyl(1.27,1.2,1.66,.15,.15,.05,'salmon',8,'z');
 bevel(1.27,.24,1.57,1.11,.39,1.18,'stone');
 bevel(1.27,.449,1.57,.89,.063,.94,'sea');
 for(const s of [-1,1]){
   bevel(1.27+s*.50,.49,1.57,.16,.17,1.22,'lightStone');
   bevel(1.27,.49,1.57+s*.553,1.04,.17,.17,'lightStone');
 }
 // Small water stream from the pipe mouth into its trough, with droplets
 // moving down the jet and returning invisibly at the mouth and the surface.
 clipName='CisternFlow';
 const start=[1.27,.969,1.571], end=[1.27,.485,1.741], secs=.72;
 pin(start,end,.031,'glass',7);
 pin([1.275,.949,1.584],[1.275,.492,1.746],.018,'sea',6);
 for(let i=0;i<3;i++){
  const name='CisternDrop'+(i+1);
  const drop=movingMesh(name,()=>ball(0,0,0,.039,i===0?'aqua':'#a5e9db',.76,1.36,.76));
  const phase=i/3, position=u=>[start[0],start[1]+(end[1]-start[1])*u,start[2]+(end[2]-start[2])*u];
  // Duplicate equivalent invisible boundary poses around each staggered drop.
  const t=[0,1].concat([0,.06,.32,.62,.92,.99,1].map(u=>(u-phase+1)%1));
  const times=[...new Set(t.map(u=>Math.round(u*1e6)/1e6))].sort((a,b)=>a-b);
  const positions=[], scales=[];
  for(const u of times){
    const p=(u+phase)%1, n=p<1e-5||1-p<1e-5?0:p;
    const k=Math.min(1,n/.06,(1-n)/.015), d=n===0?0:n*n;
    positions.push(...position(d));
    scales.push(k,k,k);
  }
  drop.position.set(...position(phase*phase));
  drop.scale.setScalar(i===0?0:1);
  tracks.push(new T.VectorKeyframeTrack(name+'.position',times.map(t=>t*secs),positions));
  tracks.push(new T.VectorKeyframeTrack(name+'.scale',times.map(t=>t*secs),scales));
 }
 tilePath(.77,1.91,1.89,.59,2);
 barrel(-1.54,1.17,1.38);barrel(-2,.70,.82);
}
function emberhearthKitchen(){
 // Open half-timber bakehouse under a barrel-shaped red shed roof next to a round masonry oven.
 const X=.78,Z=-.50;
 bevel(X,.16,Z,3.22,.31,2.62,'stone');
 bevel(X,1.19,-1.58,3.15,1.75,.33,'cream');
 for(const x of [X-1.47,X+1.47]){
   for(const z of [-1.62,.72]){
    bevel(x,1.17,z,.20,1.87,.22,'darkOak');
    bevel(x,.35,z,.30,.25,.31,'darkStone');
   }
   for(const z of [-1.64,.71])rod([x,1.70,z],[x,2.07,z+Math.sign(-z)*.51],.125,.12,'oak');
 }
 bevel(X,2.09,.73,3.15,.20,.21,'lightOak');
 bevel(X,2.09,-1.60,3.13,.20,.23,'lightOak');
 const xs=[-1.65,-1.42,-.90,0,.90,1.42,1.65],ys=[0,.27,.50,.61,.50,.27,0];
 for(let i=0;i<xs.length-1;i++){
   const a=xs[i],b=xs[i+1],ya=ys[i],yb=ys[i+1],ang=Math.atan2(yb-ya,b-a);
   for(let j=0;j<5;j++){
     const q=new T.BoxGeometry(Math.hypot(b-a,yb-ya)+.07,.145,.593);
     q.rotateZ(ang);g(q,i%2?'salmon':'clay',[X+(a+b)/2,2.25+(ya+yb)/2,-1.71+.57*j],0,power(i+2*j));
   }
   rod([X+a,2.27+ya,.86],[X+b,2.27+yb,.86],.13,.158,'lightOak');
 }
 // Rounded brick oven is outside front-left and visible in both close and town views.
 const Ox=-1.43,Oz=.24,rr=1.23;
 cyl(Ox,.22,Oz,rr+.07,rr+.16,.44,'darkStone',10);
 cyl(Ox,.63,Oz,rr,rr+.04,.52,'stone',10);
 for(let k=0;k<3;k++){
   const y=.95+k*.233,r=rr-.075*k, rNext=r-(k===2?.50:.075);
   cyl(Ox,y,Oz,rNext,r,.26,k===1?'salmon':'clay',10);
   for(let a=0;a<10;a++){
     const t=(a+(k%2)*.50)*Math.PI/5; const xx=Ox+r*Math.sin(t),zz=Oz+r*Math.cos(t);
     bevel(xx,y+.06,zz,.42,.105,.075,'copper',t,.022,power(a+k));
   }
 }
 cyl(Ox,1.61,Oz,.46,.61,.18,'clay',10);
 const ovenFront=Oz+rr+.045;
 arch(Ox,.55,ovenFront,.81,.78,.076,'copperLit','shadow');
 shape([[-.31,.005],[.33,.005],[.25,.155],[-.25,.16]],ovenFront+.081,.015,'salmon',Ox,.62);
 for(const [xx,yy] of [[-.2,.72],[0,.72],[.19,.72]])ball(Ox+xx,yy,ovenFront+.098,.12,'amber',.64,1,.26);
 bevel(Ox,1.92,Oz-.23,.47,.77,.44,'clay');
 bevel(Ox,2.25,Oz-.23,.64,.16,.58,'darkStone');
 bevel(Ox,2.43,Oz-.23,.61,.133,.56,'copperLit');
 // Kitchen counter and loaves (faceted, not lanterns), with woodpile behind the kiln.
 bevel(1.55,.73,.49,1.73,.18,.8,'lightOak');
 for(const dx of [-.63,.63])for(const dz of [-.22,.22])bevel(1.55+dx,.41,.50+dz,.125,.57,.13,'oak');
 for(const [x,z,size] of [[1.05,.59,.25],[1.48,.49,.23],[1.85,.61,.27],[1.70,.26,.21],[2.06,.34,.19]]){
    ball(x,.85,z,size,'grain',1,.57,.68);
    for(const a of [-.09,.082])rod([x+a-.041,.978,z-.071],[x+a+.042,.978,z+.061],.025,.028,'woodEdge');
 }
 for(let j=0;j<2;j++){const s=j===0?1:-1;rod([1.05,.42,-1.42],[1.62,.42+s*.16,-1.42],.058,.12,'woodEdge');}
 for(let j=0;j<4;j++)pin([-.52+.18*j,.25+.04*(j%2),.66],[-.55+.18*j,.25+.02*(j%2),1.38],.084,'oak',7);
 for(const x of [.08,1.36,2.11])lantern(x,2.06,.86);
 tilePath(.26,1.03,2.77,1.13,4);
 barrel(2.0,-.65,1.16,'grain');
}
const facilities=[
 ['brasshourTower','Brasshour Clocktower',brasshourTower,{walking:9,construction:16}],
 ['swallowPost','Swallow Post Office',swallowPost,{walking:12,stress:14}],
 ['storyvaultLibrary','Storyvault Library',storyvaultLibrary,{stress:18,construction:10}],
 ['copperdropBaths','Copperdrop Bathhouse',copperdropBaths,{clinicRest:22,stress:12}],
 ['raincatchCistern','Raincatch Cistern',raincatchCistern,{crops:17,illness:13}],
 ['emberhearthKitchen','Emberhearth Kitchen',emberhearthKitchen,{clinicRest:16,stress:14}],
];
const target=new URL('../../src/assets/settlement/store-expansion/',import.meta.url);
await mkdir(target,{recursive:true});
const results=[];
for(const [kind,name,build,suggestedPerks] of facilities){
  parts=[];moving=[];tracks=[];clipName='';build();
  const geometry=mergedGeometry(parts);
  geometry.computeBoundingBox();
  const b=geometry.boundingBox, c=b.getCenter(V(0,0,0)), s=b.getSize(V(0,0,0));
  geometry.translate(-c.x,-b.min.y,-c.z);
  const asset=new T.Mesh(geometry,material);asset.name=name;
  const scene=new T.Scene();scene.add(asset);
  for(const part of moving){
    part.position.sub(V(c.x,b.min.y,c.z));
    const positionTrack=tracks.find(track=>track.name===part.name+'.position');
    if(positionTrack)for(let i=0;i<positionTrack.values.length;i+=3){
      positionTrack.values[i]-=c.x;
      positionTrack.values[i+1]-=b.min.y;
      positionTrack.values[i+2]-=c.z;
    }
    scene.add(part);
  }
  const animations=clipName?[new T.AnimationClip(clipName,-1,tracks)]:[];
  const buffer=await new GLTFExporter().parseAsync(scene,{binary:true,animations});
  await writeFile(new URL(kind+'.glb',target),new Uint8Array(buffer));
  const round=(v)=>Math.ceil(v*10)/10;
  results.push({kind,name,size:round(Math.max(s.x,s.y,s.z)),width:round(s.x+.36),depth:round(s.z+.40),suggestedPerks});
  console.log(`${kind}: ${geometry.index.count/3} triangles, ${1+moving.length} meshes, ${buffer.byteLength} bytes; ${[s.x,s.y,s.z].map(x=>x.toFixed(2)).join('×')}`);
  geometry.dispose();
  for(const part of moving)part.geometry.dispose();
}
material.dispose();
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(results,null,2)+'\n');
