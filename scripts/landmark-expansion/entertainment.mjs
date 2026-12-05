// Original Gold Store recreation landmarks. Regenerate with:
// node scripts/landmark-expansion/entertainment.mjs [metadata output]
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(buf=>{this.result=buf;this.onloadend?.();});}
};
const V=(x,y,z)=>new T.Vector3(x,y,z);
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
const P={wood:'#80472f',dark:'#512d28',beam:'#a76640',grain:'#c48650',edge:'#e1a365',
  cream:'#f6dfae',stone:'#777d76',sand:'#c1a277',gold:'#f5b345',yellow:'#ffd06a',
  berry:'#a74756',pink:'#e3809a',indigo:'#40528c',sky:'#73c8d0',teal:'#317779',
  coral:'#d36546',mint:'#80bc9e',leaf:'#66975b',paper:'#ffe893',ink:'#392e47'};
let parts=[],moving=[],clipSpec=null;
const merged=parts=>mergeVertices(mergeGeometries(parts),1e-5);
const axisY=V(0,1,0);
const TAU=2*Math.PI;
function piece(name,pivot,draw){
  const staticParts=parts;parts=[];
  draw();
  const mesh=new T.Mesh(merged(parts).translate(...pivot.map(v=>-v)),material);
  mesh.name=name;
  mesh.position.set(...pivot);
  moving.push(mesh);
  parts=staticParts;
  return mesh;
}
function sampled(duration,steps,fn){
  const time=[],values=[];
  for(let i=0;i<=steps;i++){
    time.push(duration*i/steps);
    values.push(...fn(i/steps));
  }
  return [time,values];
}
const quatY=angle=>new T.Quaternion().setFromAxisAngle(axisY,angle).toArray();
const loop=(name,duration,tracks)=>{clipSpec=new T.AnimationClip(name,duration,tracks);};
function put(g,color,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed();
  for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);
  if(!g.hasAttribute('normal'))g.computeVertexNormals();
  const rgba=new T.Color(color);
  const colors=new Uint8Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)colors.set([rgba.r,rgba.g,rgba.b].map(v=>Math.round(v*255)),i);
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.setPosition(x,y,z);g.applyMatrix4(m);parts.push(g);
}
const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
const cyl=(x,y,z,rt,rb,h,c,n=10,rx=0,ry=0,rz=0)=>put(new T.CylinderGeometry(rt,rb,h,n),c,x,y,z,rx,ry,rz);
const egg=(x,y,z,w,h,d,c,n=8)=>put(new T.SphereGeometry(1,n,5).scale(w,h,d),c,x,y,z);
function link(a,b,w,c,d=w){
  a=V(...a);b=V(...b);const v=b.clone().sub(a);
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());
  const e=new T.Euler().setFromQuaternion(q);const mid=a.add(b).multiplyScalar(.5);
  box(mid.x,mid.y,mid.z,w,v.length(),d,c,e.x,e.y,e.z);
}
function pipe(a,b,r,color,n=9){
  a=V(...a);b=V(...b);const v=b.clone().sub(a);
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());
  const e=new T.Euler().setFromQuaternion(q);const mid=a.add(b).multiplyScalar(.5);
  cyl(mid.x,mid.y,mid.z,r,r,v.length(),color,n,e.x,e.y,e.z);
}
function sheet(vertices,indices,color){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));g.setIndex(indices);
  const flat=g.toNonIndexed();flat.computeVertexNormals();put(flat,color,0,0,0);
}
function quad(a,b,c,d,color){sheet([a,b,c,d],[0,1,2,0,2,3,2,1,0,3,2,0],color);}
function shape(points,depth,color,x,y,z,rx=0,ry=0,rz=0){
  const s=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
  put(new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:false}),color,x,y,z,rx,ry,rz);
}
function poles(x,z,h,color=P.beam){
  box(x,.15,z,.38,.3,.38,P.stone);
  box(x,h*.5+.07,z,.22,h,.22,color);
  box(x,h+.08,z,.34,.15,.34,P.edge);
}
function lantern(x,y,z){
  box(x,y,z,.23,.3,.23,P.gold);box(x,y+.2,z,.31,.10,.31,P.dark);
  box(x,y-.2,z,.28,.09,.28,P.dark);
  for(const a of [-1,1])for(const b of [-1,1])box(x+a*.12,y,z+b*.12,.04,.36,.04,P.beam);
}
function stairs(cx,y,z,w,n=3,rise=.13,tread=.25){
  for(let i=0;i<n;i++)box(cx,y+rise*(i+1)/2,z-tread*i,w,rise*(i+1),tread+.025,i%2?P.beam:P.grain);
}
function bunting(a,b,palette=[P.gold,P.berry,P.sky],n=5){
  const p=t=>a.map((x,i)=>x+(b[i]-x)*t-(i===1?.27*Math.sin(t*Math.PI):0));
  let prev=p(0);
  for(let i=1;i<=n;i++){
    const next=p(i/n), q=p((i-.5)/n);
    pipe(prev,next,.018,P.dark,5);
    const l=p((i-.85)/n),r=p((i-.14)/n),tip=[q[0]+.04,q[1]-.31,q[2]+.075];
    sheet([l,r,tip],[0,1,2,2,1,0],palette[(i-1)%palette.length]);prev=next;
  }
}
function boardFloor(x,z,w,d,h=.18){
  const n=Math.ceil(w/.39);
  for(let k=0;k<n;k++)box(x-w/2+(k+.5)*w/n,h*.5,z,w/n-.017,h,d,k%3===0?P.edge:k%3===1?P.grain:P.beam);
  box(x,h-.02,z+d/2-.02,w,.10,.10,P.dark);
}
function archWindow(x,y,z,w,color=P.ink){
  const t=w*.5;
  shape([[-t,0],[t,0],[t,w*.75],[t*.72,w],[0,w*1.13],[-t*.72,w],[-t,w*.75]],.035,color,x,y,z);
}
function ridgeRoof(cx,cy,cz,w,d,h,p,ac){
  const x=w*.5,L=w*.565;
  for(const side of [-1,1]){
    const a=[cx,cy+h,cz-d*.5],b=[cx,cy+h,cz+d*.5];
    const aa=[cx+side*L,cy,cz-d*.5],bb=[cx+side*L,cy,cz+d*.5];
    quad(a,aa,bb,b,p);link(aa,bb,.18,ac,.17);
    for(let k=0;k<5;k++){
      const t=(k+1)/6;
      link([cx+side*x*t,cy+h*(1-t),cz-d*.50],[cx+side*x*t,cy+h*(1-t),cz+d*.50],.065,k%2?ac:p,.06);
    }
    link(a,aa,.17,ac,.15);link(b,bb,.17,ac,.15);
  }
  link([cx,cy+h+.035,cz-d*.54],[cx,cy+h+.035,cz+d*.54],.19,ac,.18);
}

function dance(){
  // An open-front, open-sided timber dance barn: the checkerboard and musicians stay visible.
  const cx=0,cz=-.74;
  boardFloor(cx,.09,4.6,4.3,.30);
  stairs(0,0,2.70,2,3,.10,.24);
  for(let j=0;j<4;j++)for(let i=0;i<5;i++)box((i-2)*.61,.32,.42+j*.38,.60,.045,.37,(i+j)%2===0?'#e5a654':'#9d5747');
  for(const x of [-2.12,2.12])for(const z of [-2.03,-.47,.90])poles(x,z,2.37,P.wood);
  for(const x of [-1.96,0,1.96])box(x,1.18,-2.03,x===0?4.1:.18,1.73,.15,P.cream);
  for(const x of [-1.55,1.55]){archWindow(x,1.06,-1.93,.64,P.teal);box(x,1.39,-1.88,.07,.55,.05,P.edge);}
  for(const x of [-2.10,2.10]){
    for(const z of [-1.73,-.66,.5]){
      link([x,1.74,z-.29],[x,2.35,z+.30],.10,P.beam);
      link([x,2.35,z-.29],[x,1.74,z+.30],.10,P.beam);
    }
  }
  ridgeRoof(cx,2.57,-.91,4.13,2.65,1.34,P.berry,'#773745');
  link([-1.94,2.47,.5],[1.94,2.47,.5],.22,P.edge);
  bunting([-2.07,2.51,.94],[2.07,2.51,.94],[P.gold,P.teal,P.pink],7);
  for(const x of [-1.64,0,1.64]){link([x,2.51,.58],[x,2.20,.58],.045,P.dark);lantern(x,2.01,.58);}
  for(const x of [-1.80,1.80]){box(x,.56,.45,.44,.18,1.96,P.grain);box(x,.76,-.38,.46,.22,.16,P.dark);}
  // Three round fiddle-platform drums at the rear.
  for(const [x,y,size] of [[-.82,.53,.29],[0,.69,.39],[.81,.53,.29]]){
    cyl(x,y,-1.49,size,size*.9,.46,P.berry,9);
    cyl(x,y+.255,-1.49,size*1.06,size*1.06,.06,P.cream,9);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;link([x+size*Math.cos(a),y-.18,-1.49+size*Math.sin(a)],[x+size*1.06*Math.cos(a+.23),y+.22,-1.49+size*1.06*Math.sin(a+.23)],.035,P.gold);}
  }
}
function carousel(){
  cyl(0,.13,0,2.0,2.02,.26,P.beam,16);
  stairs(0,0,2.36,.92,2,.13,.24);
  // Keep the foundations and boarding step fixed; the platform and canopy share a spindle.
  const rotor=piece('AcornRotor',[0,0,0],()=>{
  cyl(0,.28,0,1.95,1.95,.10,P.grain,16);
  cyl(0,1.36,0,.18,.32,2.25,P.dark,10);
  const n=12;
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;
    const ring=(r,y,A)=>[r*Math.cos(A),y,r*Math.sin(A)];
    const c=i%2===0?P.sky:P.coral;
    quad(ring(.07,3.17,a),ring(.95,2.88,a),ring(.95,2.88,b),ring(.07,3.17,b),c);
    quad(ring(.95,2.88,a),ring(2.04,2.44,a),ring(2.04,2.44,b),ring(.95,2.88,b),c);
    quad(ring(1.98,2.44,a),ring(2.04,2.18,(a+b)/2),ring(1.98,2.44,b),ring(1.33,2.57,(a+b)/2),i%2===0?P.teal:P.berry);
    link(ring(1.99,2.43,a),ring(1.99,2.43,b),.07,P.gold);
  }
  // Acorn atop a finial and four ride-on acorn pods with leaf handles.
  egg(0,3.42,0,.31,.39,.31,P.grain);cyl(0,3.62,0,.26,.34,.18,P.dark,9);cyl(0,3.78,0,.075,.10,.20,P.beam,8);
  for(const [i,a] of [0,1,2,3].map(i=>[i,i*Math.PI/2+Math.PI/4])){
    const x=1.26*Math.cos(a),z=1.26*Math.sin(a),y=i%2?1.04:.79;
    cyl(x,1.35,z,.064,.064,1.94,P.yellow,8);
    egg(x,y,z,.42,.34,.42,i%2?P.grain:P.coral);
    cyl(x,y+.16,z,.44,.39,.15,P.dark,10);
    box(x,y+.23,z,.42,.07,.41,P.beam);
    link([x,y+.21,z],[x+Math.cos(a)*.32,y+.54,z+Math.sin(a)*.32],.07,P.leaf);
    lantern(1.67*Math.cos(a+.34),2.12,1.67*Math.sin(a+.34));
  }
  });
  const slowTurn=sampled(14,28,t=>quatY(TAU*t));
  loop('AcornCarouselLoop',14,[new T.QuaternionKeyframeTrack(rotor.name+'.quaternion',...slowTurn)]);
}
function organ(){
  // Exposed harmonium pipes under paired bellows; distinctive silhouette of rounded brass pipes.
  boardFloor(0,-.15,4.4,3.06,.24);stairs(0,0,1.78,1.3,2,.12,.22);
  const pipes=[1.30,1.80,2.50,2.82,3.07,2.82,2.50,1.80,1.30];
  box(0,.62,-.68,3.57,.79,.90,P.berry);box(0,1.01,-.57,3.67,.19,1.15,P.gold);
  for(let i=0;i<pipes.length;i++){
    const x=(i-4)*.36,h=pipes[i]-.47;
    cyl(x,.98+h*.5,-.86,.13,.14,h,i%2?P.gold:P.yellow,10);
    cyl(x,.98+h,-.86,.161,.144,.15,P.grain,10);
    cyl(x,1.063+h,-.86,.10,.10,.02,P.ink,10);
    box(x,1.12+h*.52,-.712,.13,.14,.012,P.dark);
  }
  box(0,.90,.25,1.62,.26,.6,P.wood);box(0,1.05,.32,1.64,.035,.54,P.ink);
  for(let i=0;i<13;i++){
    box((i-6)*.115,1.081,.40,.098,.044,.40,P.cream);
    if(i%3!==1)box((i-6)*.115+.048,1.117,.29,.056,.038,.22,P.dark);
  }
  const tracks=[];
  const duration=4;
  const beats=[0,.30,.58,.86,1.10,1.32,1.51,1.75,2.02,2.30,2.62,2.93,3.21,3.52,3.77,4];
  const compression=[1,1,1.01,1.012,1.009,.97,.83,.57,.66,.76,.86,.94,.982,1,1,1];
  for(const s of [-1,1]){
    const x=s*1.61;
    poles(s*2.02,-1.40,1.83);poles(s*2.02,.69,1.83);
    const bellows=piece('OrganBellows'+(s===1?'Right':'Left'),[x,.36,.15],()=>{
      for(let i=0;i<5;i++)box(x,.46+.15*i,.15,.65-.04*i,.12,.85-.1*i,i%2?P.berry:P.dark,0,0,s*.12);
    });
    tracks.push(new T.VectorKeyframeTrack(bellows.name+'.scale',beats,compression.flatMap(r=>[1+.045*(1-r),r,1])));
    const lever=piece('OrganLever'+(s===1?'Right':'Left'),[x+s*.29,1.63,.69],()=>{
      link([x,1.16,.2],[x+s*.29,1.63,.69],.115,P.grain);
    });
    tracks.push(new T.QuaternionKeyframeTrack(lever.name+'.quaternion',beats,compression.flatMap(r=>
      new T.Quaternion().setFromEuler(new T.Euler((1-r)*.61,0,-s*(1-r)*.40)).toArray())));
    box(s*1.89,2.10,-.48,.77,.10,2.54,P.teal,0,0,s*.27);
    box(s*2.21,2.04,.74,.11,.24,.11,P.edge);
    lantern(s*1.96,1.53,.74);
  }
  box(0,.48,.92,1.3,.16,.39,P.grain);
  for(const x of [-.55,.55])box(x,.29,.91,.14,.34,.14,P.wood);
  loop('BellowsLoop',duration,tracks);
}
function moth(){
  // A portable shadow-play theatre: white stage canopy and a readable projected moth silhouette.
  boardFloor(0,-.16,4.56,2.76,.35);
  stairs(0,0,1.69,1.68,3,.115,.22);
  box(0,1.30,-.90,3.19,1.91,.16,P.cream);
  box(0,1.40,-.79,2.77,1.66,.05,'#fceabd');
  const pts=[[0,.70],[.18,.53],[.61,.75],[.95,.54],[.82,.28],[.51,.19],[.56,-.12],[.28,-.26],[.10,-.12],[0,-.51],[-.10,-.12],[-.28,-.26],[-.56,-.12],[-.51,.19],[-.82,.28],[-.95,.54],[-.61,.75],[-.18,.53]];
  shape(pts,.018,P.indigo,0,1.39,-.75,0,0,-.12);
  for(const x of [-1.61,1.61]){
    poles(x,-.83,2.73,P.indigo);
    const s=Math.sign(x);shape([[0,0],[s*.39,0],[s*.52,1.80],[s*.30,2.02],[0,2.02]],.08,P.berry,x,.48,-.65);
    link([x,1.58,-.56],[x+s*.38,1.27,-.56],.065,P.gold);
    lantern(x,1.11,.60);
  }
  for(const x of [-2.12,2.12])poles(x,.67,2.36,P.indigo);
  for(let i=0;i<8;i++){
    const x=-2.24+i*.56,c=i%2?P.indigo:P.sky;
    quad([x,2.91,-1.61],[x,2.47,.91],[x+.56,2.47,.91],[x+.56,2.91,-1.61],c);
    quad([x,2.47,.91],[x,2.22,.93],[x+.56,2.22,.93],[x+.56,2.47,.91],c);
  }
  for(const x of [-2.02,2.02]){
    box(x,.36,1.14,.33,.13,.52,P.grain);
    box(x,.60,1.32,.34,.39,.12,P.berry);
  }
  cyl(0,3.07,-.73,.30,.32,.13,P.gold,5,Math.PI/2,0,.4);
}
function duck(){
  // Low splash-game basin, prize stall, wonky floating toy ducks and a fishing rail.
  cyl(0,.13,.44,1.70,1.68,.26,P.stone,12);
  cyl(0,.29,.44,1.56,1.56,.09,P.teal,12);
  cyl(0,.343,.44,1.45,1.45,.035,P.sky,12);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    link([Math.cos(a)*1.58,.40,.44+Math.sin(a)*1.58],[Math.cos(b)*1.58,.40,.44+Math.sin(b)*1.58],.17,P.grain,.18);
  }
  const tracks=[];
  const duration=11;
  for(let i=0;i<5;i++){
    const x=0,z=.44,phase=i/5*TAU+.33;
    const wake=piece('DuckWake'+i,[x,.375,z],()=>{
      cyl(x,.373,z-.095,.30,.29,.018,'#78b5c1',12);
    });
    const duck=piece('PaddlingDuck'+i,[x,.375,z],()=>{
      egg(x,.49,z,.23,.14,.25,P.yellow,7);
      egg(x+.04,.65,z+.12,.126,.127,.128,P.paper,7);
      box(x+.04,.626,z+.246,.15,.063,.13,P.coral);
      for(const side of [-1,1])egg(x+.04+side*.11,.681,z+.161,.02,.025,.023,P.ink,6);
    });
    const position=(t,withBob)=>{
      const a=phase+t*TAU,w=TAU*(7*t+i*.22);
      return [.83*Math.cos(a),.375+(withBob?.025*Math.sin(w):0),.44+.78*Math.sin(a)];
    };
    const heading=t=>-phase-t*TAU-.080*Math.sin(TAU*(7*t+i*.22));
    for(const obj of [wake,duck]){
      const bob=obj===duck;
      const loc=sampled(duration,70,t=>position(t,bob));
      const rot=sampled(duration,70,t=>new T.Quaternion().setFromEuler(
        new T.Euler(bob?.065*Math.sin(TAU*(7*t+i*.22)):0,heading(t),0,'YXZ')).toArray());
      obj.position.set(...loc[1].slice(0,3));obj.quaternion.set(...rot[1].slice(0,4));
      tracks.push(new T.VectorKeyframeTrack(obj.name+'.position',...loc));
      tracks.push(new T.QuaternionKeyframeTrack(obj.name+'.quaternion',...rot));
    }
  }
  for(const x of [-1.89,1.89])poles(x,-1.39,1.85);
  for(const x of [-1.76,0,1.76])box(x,.69,-1.51,x===0?3.44:.15,.51,.36,P.teal);
  box(0,1.01,-1.47,3.64,.14,.76,P.edge);
  for(let i=0;i<7;i++){
    const x=-1.98+i*.57,c=i%2?P.gold:P.coral;
    quad([x,2.16,-1.91],[x,1.91,-.97],[x+.57,1.91,-.97],[x+.57,2.16,-1.91],c);
    quad([x,1.91,-.97],[x,1.71,-.94],[x+.57,1.71,-.94],[x+.57,1.91,-.97],c);
  }
  for(const [i,x] of [-1.47,-1.16,-.87,.92,1.22,1.46].entries())egg(x,1.23,-1.41,.122,.17,.13,[P.berry,P.sky,P.gold][i%3],7);
  for(const x of [-1.95,1.95]){
    link([x,.44,.78],[x,.86,.78],.12,P.wood);
    link([x,.44,1.49],[x,.86,1.49],.12,P.wood);
    link([x,.78,.77],[x,.78,1.5],.13,P.grain);
  }
  link([-1.93,.49,1.30],[-1.24,1.44,1.09],.055,P.wood);
  pipe([-1.24,1.44,1.09],[-.90,.60,1.10],.017,P.cream,5);
  loop('DuckPondLoop',duration,tracks);
}
function ninepins(){
  // Deliberately crooked but recognizably bowling lanes, with wooden return chutes and striped pins.
  for(const x of [-.93,.93]){
    box(x,.085,-.07,1.53,.17,4.73,P.dark);
    for(let j=0;j<6;j++)box(x+(j-2.5)*.238,.19,-.07,.224,.052,4.60,j%2?P.edge:P.grain);
    box(x,.225,.91,1.41,.025,.057,P.berry);
    for(const s of [-1,1]){
      box(x+s*.74,.23,-.07,.11,.16,4.67,P.wood);
      box(x+s*.70,.20,-.07,.07,.075,4.52,P.stone);
    }
    for(const [j,z] of [[1,-1.16],[2,-1.46],[3,-1.76]]){
      for(let i=0;i<j;i++){
        const a=x+(i-(j-1)*.5)*.35;
        egg(a,.455,z,.133,.24,.133,P.cream,8);
        cyl(a,.61,z,.085,.091,.085,P.berry,8);egg(a,.705,z,.091,.104,.091,P.cream,8);
      }
    }
    egg(x,.36,1.21,.175,.175,.175,x<0?P.berry:P.teal);
    for(const j of [-1,1])egg(x+.045*j,.517,1.249,.032,.025,.03,P.dark,6);
  }
  for(const x of [-1.85,1.85])poles(x,-2.02,1.58,P.dark);
  link([-1.89,1.61,-2.03],[1.89,1.61,-2.03],.19,P.grain);
  bunting([-1.87,1.54,-1.89],[1.87,1.54,-1.89],[P.indigo,P.gold,P.coral],6);
  box(0,.32,2.22,.9,.29,.45,P.wood);
  for(const x of [-.24,0,.24])egg(x,.51,2.22,.128,.121,.128,x===0?P.coral:P.teal);
  for(const x of [-1.96,1.96]){
    box(x,.36,1.04,.25,.16,1.48,P.teal);
    box(x,.21,1.62,.20,.23,.17,P.dark);box(x,.21,.45,.20,.23,.17,P.dark);
  }
}
function kites(){
  // A kite-launch court, recognizable from above through the tethered bright pennant sails.
  const tracks=[],duration=7;
  const kite=(x,y,z,w,h,tilt,color,b)=>{
    const a=[x-w,y+.07,z],top=[x+tilt,y+h*.66,z+.15],r=[x+w,y+.08,z],tail=[x-tilt*.45,y-h*.67,z+.4];
    const c=[x,y+.07,z+.27];
    const id=tracks.length;
    // Rotate around the bridle point so the visible tether stays attached to the kite.
    const sail=piece('KiteSail'+id,c,()=>{
    for(const [k,l,m,cx] of [[top,a,c,color],[top,c,r,b],[tail,c,a,b],[tail,r,c,color]])sheet([k,l,m],[0,1,2,2,1,0],cx);
    link(top,tail,.045,P.dark);link(a,r,.043,P.beam);
    let p=tail;
    for(let i=1;i<=4;i++){const q=[tail[0]+i*.10,tail[1]-i*.15,tail[2]+Math.sin(i*.82)*.15];pipe(p,q,.021,P.grain,5);
      sheet([[q[0]-.13,q[1]+.08,q[2]],[q[0]+.14,q[1]+.05,q[2]+.03],[q[0],q[1]-.1,q[2]]],[0,1,2,2,1,0],i%2?color:b);p=q;}
    });
    pipe([x*.73,.80,.79],c,.015,P.cream,5);
    const flap=sampled(duration,42,t=>{
      const phase=TAU*t,idPhase=id*1.73;
      const d=(frequency,amount)=>amount*(Math.sin(phase*frequency+idPhase)-Math.sin(idPhase));
      return new T.Quaternion().setFromEuler(new T.Euler(d(2,.11),d(3,.085),d(2,.13))).toArray();
    });
    tracks.push(new T.QuaternionKeyframeTrack(sail.name+'.quaternion',...flap));
  };
  // A low timber launch deck and separate colorful winding spools.
  boardFloor(0,.36,3.99,2.30,.19);
  stairs(0,0,1.73,1.32,2,.095,.21);
  for(const s of [-1,1])for(const z of [-1.24,.87])poles(s*1.98,z,.77);
  for(const s of [-1,1])link([s*1.98,.68,-1.24],[s*1.98,.68,.87],.13,P.beam);
  for(const [i,x] of [-1.28,0,1.28].entries()){
    cyl(x,.40,.79,.28,.34,.38,P.beam,9);
    cyl(x,.62,.79,.23,.24,.16,[P.berry,P.cream,P.teal][i],9);
    cyl(x,.73,.79,.31,.31,.08,P.grain,9);
    link([x,.76,.79],[x+.17,.85,.79],.08,P.wood);
  }
  // Signal pennants face the player on the upwind rail.
  poles(-1.81,-1.69,1.53);poles(1.81,-1.69,1.53);
  bunting([-1.80,1.55,-1.62],[1.80,1.55,-1.62],[P.coral,P.gold,P.sky],6);
  kite(-1.11,2.87,-.50,.81,.99,-.16,P.sky,P.indigo);
  kite(.79,3.15,-1.26,.79,1.17,.22,P.gold,P.coral);
  kite(1.41,1.75,.05,.49,.73,-.09,P.mint,P.teal);
  loop('KitewindLoop',duration,tracks);
}

const defs=[
  ['lanternDanceHall','Lanternlight Dance Hall',dance,6.4,{stress:31,clinicRest:13}],
  ['acornCarousel','Acorn Merry-Go-Round',carousel,5.65,{stress:34,walking:12}],
  ['bellowsOrgan','Bellows & Bells Music Pavilion',organ,5.7,{stress:31,clinicRest:16}],
  ['shadowPlayhouse','Moon-Moth Shadow Theatre',moth,5.45,{stress:30,clinicRest:15}],
  ['duckPondGame','Duck-Dip Prize Pond',duck,5.35,{stress:27,clinicRest:13}],
  ['crookedNinepins','Crooked Ninepins Alley',ninepins,5.8,{stress:29,walking:12}],
  ['paperKiteSchool','Kitewind Flying Court',kites,5.45,{stress:30,walking:14}],
];
const out=[];
await mkdir(new URL('../../src/assets/settlement/store-expansion/',import.meta.url),{recursive:true});
for(const [kind,name,build,size,suggestedPerks] of defs){
  parts=[];moving=[];clipSpec=null;build();
  const geo=merged(parts);
  const mesh=new T.Mesh(geo,material);mesh.name=kind;
  const group=new T.Scene();group.add(mesh,...moving);
  const bbox=new T.Box3().setFromObject(group),dim=bbox.getSize(V(0,0,0));
  const factor=size/Math.max(dim.x,dim.y,dim.z);
  const round=(a)=>Math.ceil(a*20)/20;
  const width=round(dim.x*factor+.31),depth=round(dim.z*factor+.42);
  const meshes=[mesh,...moving];
  const vertices=meshes.reduce((n,{geometry:g})=>n+g.attributes.position.count,0);
  const triangles=meshes.reduce((n,{geometry:g})=>n+g.index.count/3,0);
  if(bbox.min.y<-.09||width>8||depth>7.3||vertices>17000||meshes.length>12)
    throw Error('Footprint or mesh budget '+kind+': '+JSON.stringify({width,depth,vertices,meshes:meshes.length,bbox}));
  const b=await new GLTFExporter().parseAsync(group,{binary:true,...clipSpec?{animations:[clipSpec]}:{}});
  const fname=fileURLToPath(new URL(`../../src/assets/settlement/store-expansion/${kind}.glb`,import.meta.url));
  await writeFile(fname,Buffer.from(b));
  out.push({kind,name,size,width,depth,suggestedPerks});
  process.stdout.write(`${kind} footprint ${width}×${depth} ${triangles} triangles ${Math.round(b.byteLength/1024)} KiB\n`);
}
await writeFile(process.argv[2]??'/tmp/gold-entertainment.json',JSON.stringify(out,null,2)+'\n');
