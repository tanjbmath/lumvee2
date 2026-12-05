// Original low-poly structures for Alderbrook, with vertex-painted materials.
// From repo root: node scripts/landmark-expansion/farming.mjs
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkdir, writeFile } from 'node:fs/promises';

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }); }
};
const P={
  walnut:'#533a31', beam:'#805136', edge:'#a97248', fresh:'#ce9660', sign:'#f4d5a1',
  stone:'#827b70', pale:'#b6a990', grey:'#a49886', dark:'#60594e', cream:'#e9ce9e',
  dirt:'#775343', rich:'#493b35', moss:'#749451', leaf:'#648149', light:'#8ca85a', deep:'#3d684b',
  teal:'#469384', glass:'#85b6a5', copper:'#bf7145', metal:'#454f4c', rust:'#aa573b',
  ochre:'#d1a445', gold:'#efb953', honey:'#f6cd6d', white:'#fff0d0', lilac:'#9f70ad',
  grape:'#625485', berry:'#bb7887', pink:'#d67e88', red:'#ae4f4a', blue:'#6c92a9',
};
const V=(x,y,z)=>new T.Vector3(x,y,z);
let parts=[];
function paint(g,color,x=0,y=0,z=0,ry=0,rz=0,rx=0){
  g.deleteAttribute('uv');
  g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
  const c=new T.Color(P[color]??color);
  const a=new Uint8Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3){a[i]=Math.round(c.r*255);a[i+1]=Math.round(c.g*255);a[i+2]=Math.round(c.b*255);}
  g.setAttribute('color',new T.BufferAttribute(a,3,true));
  parts.push(g);
}
function box(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){paint(new T.BoxGeometry(w,h,d),c,x,y,z,ry,rz,rx);}
function cyl(x,y,z,r1,r2,h,c,n=10,ry=0,rz=0,rx=0){paint(new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,ry,rz,rx);}
function lathe(x,y,z,profile,c,n=12,ry=0){paint(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),c,x,y,z,ry);}
function ico(x,y,z,r,c,sx=1,sy=1,sz=1,sub=0,ry=0){paint(new T.IcosahedronGeometry(r,sub).scale(sx,sy,sz),c,x,y,z,ry);}
function beam(a,b,w,d,c){
  const start=V(...a),end=V(...b),axis=end.clone().sub(start);
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.clone().normalize());
  const g=new T.BoxGeometry(w,axis.length(),d).applyQuaternion(q);
  paint(g,c,...start.lerp(end,.5).toArray());
}
function panel(profile,depth,x,y,z,c,rotation=0){
  const s=new T.Shape();profile.forEach(([px,py],i)=>s[i?'lineTo':'moveTo'](px,py));s.closePath();
  paint(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}).translate(0,0,-depth/2),c,x,y,z,rotation);
}
function disk(x,y,z,r,h,c){cyl(x,y,z,r,r,h,c,13,Math.PI/13);}
function pot(x,y,z,k=1,c='rust'){
  lathe(x,y,z,[[0,0],[.21*k,0],[.28*k,.31*k],[.30*k,.33*k],[.30*k,.39*k],[.25*k,.39*k],[.22*k,.31*k],[0,.31*k]],c,9);
  disk(x,y+.32*k,z,.235*k,.025*k,'rich');
}
function barrel(x,y,z,k=1,c='edge'){
  lathe(x,y,z,[[0,0],[.3*k,0],[.37*k,.15*k],[.39*k,.47*k],[.35*k,.68*k],[.29*k,.72*k],[0,.72*k]],c,10);
  for(const h of [.17,.53])cyl(x,y+h*k,z,.387*k,.387*k,.055*k,'metal');
  disk(x,y+.723*k,z,.27*k,.018*k,'fresh');
  box(x,y+.737*k,z,.06*k,.017*k,.44*k,'walnut',.18);
}
function crate(x,y,z,k=1,c='fresh'){
  box(x,y+.04*k,z,.76*k,.08*k,.60*k,'walnut');
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      box(x+s*.37*k,y+(.12+j*.14)*k,z,.055*k,.113*k,.61*k,c);
      box(x,y+(.12+j*.14)*k,z+s*.306*k,.71*k,.113*k,.055*k,c);
    }
    for(const u of [-1,1])box(x+s*.357*k,y+.16*k,z+u*.292*k,.081*k,.32*k,.081*k,'beam');
  }
}
function flag(x,y,z,k,c='teal'){
  cyl(x,y+.65*k,z,.032*k,.039*k,1.3*k,'beam',7);
  ico(x,y+1.33*k,z,.065*k,'gold');
  panel([[0,0],[.58*k,-.05*k],[.38*k,-.25*k],[.52*k,-.46*k],[0,-.37*k]],.018,x,y+1.17*k,z,c,.21);
}
function flower(x,y,z,k=1,p='white'){
  const h=.3*k;
  cyl(x,y+h/2,z,.018*k,.028*k,h,'deep',5);
  ico(x+.10*k,y+.13*k,z,.11*k,'leaf',1.44,.38,.57);
  ico(x-.09*k,y+.17*k,z+.04*k,.095*k,'light',1.08,.48,.82);
  ico(x,y+h,z,.106*k,p,1,.58,1,1);
  ico(x,y+h+.039*k,z,.045*k,'gold',1,.78,1);
}
function greens(x,y,z,k,c='leaf',n=5){
  for(let i=0;i<n;i++){
    const a=i*2.39996,d=.105*k*(1+(i%2));
    ico(x+d*Math.sin(a),y+(.17+(i%3)*.065)*k,z+d*Math.cos(a),.24*k,i%3===0?'light':c,.71,1.30+(i%2)*.49,.49,0,a);
  }
}
function stones(x,z,w,d,step=.33){
  for(let i=0;i<Math.round(w/step);i++){
    const j=i%3,px=x-w/2+step/2+i*step;
    box(px,.07,z+(j-1)*.05,step*.91,.14,d*(.84+.05*j),j===0?'pale':j===1?'grey':'stone',(j-1)*.08);
  }
}
function gableRoof(x,y,z,w,d,h,main,ridge=main){
  panel([[-w/2,0],[0,h],[w/2,0],[w/2-.13,-.09],[0,h-.14],[-w/2+.13,-.09]],d,x,y,z,main);
  for(const s of [-1,1])for(const q of [-1,1])beam([x,y+h,z+q*(d/2+.04)],[x+s*w/2,y-.04,z+q*(d/2+.04)],.12,.14,ridge);
  box(x,y+h+.012,z,.13,.10,d+.17,ridge);
  for(let i=1;i<4;i++)for(const s of [-1,1]){
    const f=i/4;
    box(x+s*(w/2*f),y+h*(1-f)+.021,z,.033,.038,d+.015,ridge,0,s>0?-Math.atan2(h,w/2):Math.atan2(h,w/2));
  }
}
function plaque(x,y,z,w,c='sign'){
  box(x,y,z,w,.27,.065,'walnut');
  box(x,y,z+.048,w-.085,.19,.045,c);
  for(const s of [-1,1])ico(x+s*(w*.39),y,z+.08,.025,'metal');
}
function honeycombHollows(){
  // Rack of three stacked box hives with oversized hexagonal emblems.
  const H=[[-1.58,.15,.87,'ochre','.'],[.02,1.02,1.00,'honey','.'],[1.60,.04,.80,'gold','.']];
  for(const [x,z,k,hue] of H){
    for(const s of [-1,1]){
      box(x+s*.35*k,.11,z,.17*k,.22,.72*k,'stone');
      box(x+s*.36*k,.35,z,.1*k,.43,.63*k,'beam');
    }
    box(x,.55,z,1.06*k,.13,.94*k,'edge');
    for(let i=0;i<4;i++){
      const w=(1.06-i*.047)*k,d=(.86-i*.039)*k,y=.66+i*.20*k;
      box(x,y,z,w,.206*k,d,i%2?hue:'honey');
      box(x,y+.093*k,z,w+.034*k,.039*k,d+.031*k,i%2?'edge':'ochre');
      if(i<3){
        box(x,y-.014*k,z+d/2+.022,.42*k,.051*k,.055,'walnut');
        box(x,y-.06*k,z+d/2+.089,.62*k,.045*k,.185,'edge');
      }
    }
    gableRoof(x,.74+.60*k,z,1.12*k,.99*k,.29*k,x>1?'teal':'rust',x>1?'deep':'walnut');
    cyl(x,.913+.38*k,z+(.47*k),.155*k,.155*k,.041,'honey',6,0,0,Math.PI/2);
  }
  // Low pollinator borders, extract frames, and removable plant pots.
  for(const z of [-.66,.0,.58])for(const s of [-1,1])box(s*2.28,.34,z-.50,.12,.67,.12,'beam');
  for(const s of [-1,1]){
    box(s*2.28,.49,-.52,.07,.10,1.55,'edge');
    box(s*2.28,.27,-.52,.08,.09,1.55,'edge');
  }
  crate(-.91,0,1.73,.64);
  for(let i=0;i<3;i++)box(-1.08+i*.12,.21,1.73,.075,.29,.26,i===1?'honey':'ochre',0, -.09+i*.04);
  barrel(1.67,0,1.47,.69);
  for(let i=0;i<12;i++){
    const s=i<6?-1:1, j=i%6;
    flower(s*(2.01+j%3*.17),.0,.78+j*.19,.76+(j%3)*.14,['white','lilac','gold'][j%3]);
  }
  plaque(-.31,.69,1.77,.60,'honey'); box(-.31,.35,1.74,.079,.70,.078,'beam');
}
function vintnerArch(){
  // Pergola, hanging grapes, and a vertical screw that visibly bears on the press.
  for(const x of [-1.9,1.14])for(const z of [-1.20,.64]){
    box(x,.11,z,.42,.22,.43,'stone');
    box(x,1.25,z,.17,2.30,.18,'beam',.008);
    box(x,2.43,z,.27,.13,.28,'edge');
    for(const s of [-1,1])beam([x,1.79,z],[x,2.45,z+s*.47],.11,.12,'edge');
  }
  for(const x of [-2.0,-1.71,1.08,1.34])box(x,2.50,-.32,.13,.17,2.45,'edge');
  for(let j=0;j<7;j++){
    const z=-1.54+j*.41;
    beam([-2.14,2.57,z],[-.35,2.99,z],.12,.12,'beam');
    beam([-.35,2.99,z],[1.55,2.57,z],.12,.12,'beam');
  }
  for(let j=0;j<19;j++){
    const x=-1.96+(j%7)*.53,z=-1.40+(j/7|0)*.84+.07*(j%3);
    ico(x,2.69+.26*(1-Math.abs(x+.30)*.48),z,.34,j%3===0?'leaf':j%3===1?'light':'deep',1.17,.49,.85,0,j*.43);
    if(j%3!==0||j===0)for(let k=0;k<5;k++){
      const a=k*2.4;
      ico(x+Math.cos(a)*.11,2.43+.20*(1-Math.abs(x+.3)*.5)-k*.064,z+.12+Math.sin(a)*.087,.104-.006*k,k%3===0?'lilac':'grape',1,1,1,1);
    }
  }
  beam([-1.97,.25,.62],[-1.81,1.96,.69],.10,.11,'moss');
  for(let i=0;i<7;i++)ico(-1.84+Math.sin(i*1.24)*.16,.36+i*.23,.76,.20,'leaf',.8,.67,.54,0,i);
  box(.12,.29,.18,1.62,.23,1.25,'walnut');
  for(const s of [-1,1])box(.12+s*.69,.87,.21,.17,1.31,.30,'beam');
  box(.12,1.56,.22,1.55,.18,.32,'edge');
  barrel(.12,.39,.23,.93);
  cyl(.12,1.49,.22,.079,.082,1.02,'walnut',8);
  for(let i=0;i<7;i++){
    const y=1.04+i*.107;
    cyl(.12,y,.22,.116,.116,.032,'fresh',8,Math.PI/8, .18);
  }
  beam([-.39,1.94,.20],[.65,1.94,.25],.073,.073,'fresh');
  ico(-.39,1.94,.20,.067,'metal'); ico(.65,1.94,.25,.067,'metal');
  crate(-1.40,0,1.25,.83);
  for(let k=0;k<13;k++)ico(-1.64+(k%4)*.15,.24+.079*(k%3),1.06+(k/4|0)*.13,.088,k%4===0?'lilac':'grape',1,1,1,1);
  barrel(1.84,0,.72,1.04);barrel(1.67,0,-.24,.72);
  plaque(-1.21,1.75,1.00,.82,'grape');beam([-1.64,2.50,1.01],[-1.55,1.76,1.01],.035,.035,'walnut');
}
function mushroom(x,y,z,k,c='pink'){
  cyl(x,y+.24*k,z,.105*k,.139*k,.48*k,'cream',8);
  lathe(x,y+.39*k,z,[[0,-.04*k],[.22*k,-.035*k],[.34*k,.04*k],[.38*k,.10*k],[.33*k,.20*k],[.23*k,.29*k],[.07*k,.33*k],[0,.33*k]],c,11);
  for(let i=0;i<4;i++){
    const a=2.4*i;
    ico(x+Math.cos(a)*.19*k,y+(.628+(i%2)*.032)*k,z+Math.sin(a)*.19*k,.050*k,'white',1,.37,1);
  }
}
function mooncapCellar(){
  // Half-sunk stone entrance with masonry voussoirs and mushroom cultivation trays.
  const mound=(x,z,w,d,h,c,ry)=>{
    const profile=[[0,0],[.95,0],[1,.22],[.82,.63],[.51,.91],[.19,1],[0,1]];
    const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y*h)),10).scale(w,1,d);
    paint(g,c,x,0,z,ry);
  };
  mound(0,-.21,2.13,1.67,1.53,'moss',.18);
  mound(-1.18,-.43,1.08,1.00,.87,'leaf',.16);
  mound(1.23,-.47,1.06,1.15,.84,'moss',.41);
  const shape=[[-.76,0],[.76,0],[.76,.83],[.63,1.20],[.34,1.47],[0,1.54],[-.34,1.47],[-.63,1.20],[-.76,.83]];
  panel(shape,.22,0,.04,1.41,'walnut');
  const top=x=>.81+Math.sqrt(.73*.73-x*x);
  for(let i=-3;i<=3;i++){
    const x=i*.192, h=top(x)-.06;
    box(x,.04+h/2,1.57,.182,h,.09,i%2===0?'beam':'edge');
  }
  for(const x of [-.53,.53])for(const y of [.40,.83])box(x,y,1.63,.27,.06,.10,'metal');
  beam([-.56,.44,1.64],[.56,.94,1.64],.12,.08,'walnut');
  cyl(.43,.64,1.66,.081,.081,.041,'gold',10,0,0,Math.PI/2);
  for(const s of [-1,1])for(let i=0;i<3;i++)
    box(s*.80,.14+i*.256,1.58,.31,.229,.48,['grey','stone','pale'][(i+(s+1)/2)%3],(i-1)*.04);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/7,x=.79*Math.cos(a),y=.82+.78*Math.sin(a);
    box(x,y,1.59,.29,.31,.47,i%3===0?'pale':i%3===1?'stone':'grey',0,a-Math.PI/2);
  }
  for(let i=0;i<4;i++)box(-1.15-i*.24,.14,1.24-.18*i,.35,.28,.33,i%2===0?'dark':'grey',.38);
  for(let i=0;i<4;i++)box(1.15+i*.24,.14,1.24-.18*i,.35,.28,.33,i%2===0?'dark':'grey',-.38);
  stones(0,1.85,1.73,.44);stones(0,2.25,1.46,.31);
  for(const sign of [-1,1]) {
    crate(sign*1.51,0,1.67,.91);
    for(let i=0;i<3;i++)mushroom(sign*1.51+(i-1)*.2,.16,1.69+.08*(i%2),.48+(i%3)*.13,sign<0?'pink':'copper');
  }
  mushroom(-1.95,.11,-.01,.83,'pink');
  mushroom(-2.01,.09,.41,.57,'red');
  mushroom(1.83,.14,-.19,.94,'ochre');
  mushroom(2.19,.10,.17,.52,'copper');
  mushroom(.34,1.49,-.13,.75,'red');
  mushroom(-.21,1.51,-.30,.50,'pink');
  for(let i=0;i<6;i++)flower(-1.88+i*.74,.02,1.91+.25*(i%2),.48,i%2?'white':'lilac');
}
function saffronSpire(){
  // Stave-built grain bin lifted on timber legs, copper-banded hopper and sacks.
  const n=12;
  for(const x of [-.94,.94])for(const z of [-.87,.87]){
    box(x,.105,z,.42,.21,.43,'stone');
    box(x,.73,z,.20,1.30,.20,'beam');
    beam([x,.23,z],[x*.51,1.32,z],.12,.15,'edge');
  }
  cyl(0,1.23,0,1.04,.29,.70,'beam',n,Math.PI/12);
  cyl(0,2.19,0,1.18,1.06,1.31,'fresh',n,Math.PI/12);
  for(let i=0;i<n*2;i++){
    const a=i*Math.PI*2/(n*2)+.026;
    beam([Math.sin(a)*1.015,1.55,Math.cos(a)*1.015],[Math.sin(a)*1.127,2.83,Math.cos(a)*1.127],.038,.041,i%3===0?'walnut':'edge');
  }
  for(const [y,r] of [[1.61,1.08],[2.15,1.125],[2.7,1.175]]){
    cyl(0,y,0,r,r,.115,'walnut',n,Math.PI/12);
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n;ico(Math.sin(a)*r,y,Math.cos(a)*r,.039,'copper');}
  }
  lathe(0,0,0,[[0,2.82],[1.38,2.82],[1.37,2.96],[1.27,2.97],[1.07,3.24],[.72,3.58],[.35,3.94],[.10,4.18],[0,4.19]],'ochre',n,Math.PI/12);
  for(const [y,r] of [[2.96,1.337],[3.22,1.105],[3.55,.76],[3.89,.41]])cyl(0,y,0,r-.031,r,.058,'gold',n,Math.PI/12);
  cyl(0,4.24,0,.048,.055,.37,'metal',8);
  panel([[0,0],[.50,.025],[.55,.23],[.23,.15],[.055,.30]],.027,0,4.25,0,'teal',.22);
  beam([-.24,.90,.24],[-.24,.33,1.31],.11,.13,'beam');
  beam([.24,.90,.24],[.24,.33,1.31],.11,.13,'beam');
  beam([0,.91,.23],[0,.31,1.36],.37,.071,'fresh');
  crate(0,0,1.45,.91);
  for(let i=0;i<7;i++)ico((i%3-1)*.15,.28,1.31+(i/3|0)*.13,.075,'gold',1,.8,1);
  for(let i=0;i<4;i++){
    const x=-1.23+i*.82,z=i%2?1.37:1.60,k=.61+.09*(i%3);
    if(i===1)continue;
    ico(x,.55*k,z,.43*k,'cream',.77,1.32,.83,1,.25*i);
    cyl(x,1.08*k,z,.072*k,.12*k,.12*k,'beam',8);
  }
  barrel(1.37,0,-.46,.83);barrel(-1.31,0,-.49,.75);
  plaque(0,2.27,1.187,.53,'sign');
  for(let i=0;i<3;i++)box((i-1)*.08,2.28,1.245,.037,.15,.017,'gold',0,(i-1)*.32);
}
function herbSpiral(){
  // A continuous, visibly climbing green spiral in terraced hand-laid masonry.
  const rings=[[2.07,.24],[1.53,.49],[.99,.75],[.46,1.00]];
  for(let i=0;i<rings.length;i++){
    const [r,h]=rings[i], start=.84-i*.69,end=start+Math.PI*1.81;
    if(i>0)disk(0,h-.035,0,r-.15,.07,'rich');
    for(let j=0;j<2;j++){
      const length=(end-start)*r, n=Math.ceil(length/.32), ah=h-j*.114;
      if(ah<=0) continue;
      for(let k=0;k<n;k++){
        const a=start+(end-start)*(k+.5+.20*j)/n;
        const py=Math.max(.13,i*.264+ .14*(1-k/n));
        box(Math.cos(a)*r,Math.max(.061,py-j*.124),Math.sin(a)*r,.19,.117,length/n*.95,['grey','pale','stone'][(k+j)%3],-a,(k%3-1)*.026);
      }
    }
  }
  disk(0,.09,0,1.99,.18,'dirt');disk(0,.29,0,1.43,.22,'dirt');disk(0,.55,0,.91,.27,'dirt');
  for(let j=0;j<30;j++){
    const a=.30+j*.64,r=.30+j*.053,h=r<.48?1.02:r<.96?.76:r<1.46?.50:.21;
    if(j%5===4){
      for(let m=0;m<4;m++)flower(Math.cos(a)*r+Math.cos(2*m)*.10,h,Math.sin(a)*r+Math.sin(2*m)*.14,.52+.12*m,['lilac','pink','white'][j%3]);
    }else{
      greens(Math.cos(a)*r,h,Math.sin(a)*r,.53+.20*(j%3),j%2?'leaf':'deep',3);
    }
  }
  flag(.04,1.02,-.10,.78,'teal');
  // Three offset pavers lead into the open end of the spiral.
  for(let i=0;i<4;i++)box(.55+.16*i,.06,2.07+.14*i,.36,.12,.30,'pale',.11*i);
  for(const [x,z,k,c] of [[-1.69,1.51,.69,'rust'],[-1.91,1.38,.51,'ochre'],[1.69,1.50,.58,'rust']]){
    pot(x,0,z,k,c);greens(x,k*.32,z,k*.79,'moss',3);
  }
}
function rainPatch(){
  // Seed trays beneath an angled fabric collection roof with a visible gutter and spigot.
  const x1=-1.72,x2=1.17,z1=-1.0,z2=1.35;
  for(const x of [x1,x2])for(const z of [z1,z2]){
    const h=x===x1?2.23:1.78;
    box(x,.10,z,.34,.20,.33,'stone');
    box(x,h*.5+.06,z,.14,h,.15,'beam');
    beam([x,h-.56,z],[x+(x===x1?.55:-.55),h+.04,z],.10,.10,'edge');
  }
  // Roof plane pitched into a shallow metal channel, not a solid building.
  for(let i=0;i<6;i++){
    const z=z1-.21+(i+.5)*(z2-z1+.42)/6;
    const c=i%2?'glass':'teal';
    box(-.28,2.08,z,3.30,.085,(z2-z1+.42)/6-.018,c,0,-.157);
    beam([x1-.20,2.34,z],[x2+.17,1.84,z],.059,.053,'fresh');
  }
  for(const z of [z1-.24,z2+.24])beam([x1-.25,2.34,z],[x2+.19,1.80,z],.12,.14,'edge');
  box(1.38,1.78,.19,.25,.09,2.86,'metal',0,.03,.031);
  box(1.49,1.85,.19,.074,.081,2.88,'copper',0,.05,.031);
  beam([1.45,1.70,1.58],[1.95,1.13,1.44],.087,.095,'copper');
  beam([1.95,1.13,1.44],[1.95,1.02,1.44],.087,.095,'metal');
  barrel(1.91,0,1.39,1.43);
  disk(1.91,1.045,1.39,.41,.042,'deep');
  cyl(1.93,.35,1.94,.068,.07,.20,'metal',8,0,0,Math.PI/2);
  cyl(1.93,.31,2.01,.057,.064,.12,'copper',8);
  // Long workbench keeps three distinct raised crops readable from the camera.
  for(let i=0;i<2;i++){
    const z=-.65+i*1.47;
    for(const x of [-1.15,.52])box(x,.24,z,.144,.48,.13,'beam');
    box(-.34,.48,z,2.22,.13,.76,'edge');
    box(-.32,.55,z,2.08,.079,.63,'rich');
    for(const s of [-1,1])box(-.34,.63,z+s*.338,2.27,.15,.076,'fresh');
    for(const s of [-1,1])box(-.34+s*1.11,.63,z,.068,.15,.63,'beam');
    for(let j=0;j<7;j++){
      const x=-1.22+j*.30;
      if(i===0)greens(x,.61,z,.55,'deep',3);
      else flower(x,.61,z,.83,['pink','white','lilac'][j%3]);
    }
  }
  for(const [x,z,k,c] of [[-1.71,1.82,.59,'rust'],[-1.30,1.93,.66,'rust'],[-.90,2.01,.52,'teal']]){
    pot(x,0,z,k,c);greens(x,k*.32,z,k*.91,'deep',4);
  }
  plaque(.30,1.53,1.56,.69,'glass');box(.30,1.74,1.54,.039,.35,.046,'walnut');
  // A leaf symbol on the nursery sign, not a texture.
  ico(.28,1.54,1.627,.075,'leaf',1.22,.70,.19,0,.0);
  ico(.36,1.58,1.63,.065,'deep',1.10,.57,.21);
}

// Two wind-free bumblebee flights out in front of the hive entrances. The little
// pollinators are inside the original occupied bounds, not extra build space.
function honeybees(scene){
  parts=[];
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88});
  ico(0,0,-.050,.108,'gold',.97,.86,1.41,1);
  // Two dark abdominal rings, a honey-brown head, curved antennae and cream wings.
  cyl(0,0,-.077,.117,.112,.023,'walnut',10,0,0,Math.PI/2);
  cyl(0,0,-.125,.100,.089,.022,'walnut',10,0,0,Math.PI/2);
  ico(0,.011,.104,.081,'walnut',1.05,.96,.98,1);
  for(const s of [-1,1]){
    ico(s*.122,.063,-.023,.118,'white',1.02,.18,.53,1,s*-.36);
    ico(s*.066,.032,.151,.026,'metal',.78,1,1);
    beam([s*.044,.058,.151],[s*.073,.099,.183],.016,.016,'walnut');
    beam([s*.073,.099,.183],[s*.085,.108,.197],.014,.014,'walnut');
  }
  const geometry=mergeVertices(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)));
  const tracks=[],duration=8;
  for(const index of [0,1]){
    const bee=new T.Mesh(geometry,material);
    bee.name='ApiaryHoneybee'+index;
    scene.add(bee);
    const step=64,times=[],positions=[],rotations=[];
    const q=new T.Quaternion(),last=new T.Quaternion();
    function flight(t){
      const a=t*Math.PI*2+index*2.75;
      return V((index?1.52:-1.43)+(.48+index*.05)*Math.cos(a)+.11*Math.sin(a*3),
        1.03+index*.09+.17*Math.sin(a*2+.35)+.035*Math.sin(a*4),
        1.200+(.115+index*.011)*Math.sin(a)+.022*Math.sin(a*3));
    }
    for(let i=0;i<=step;i++){
      const phase=i===step?0:i/step;
      const p=flight(phase),v=flight(phase+.002).sub(flight(phase-.002));
      const yaw=Math.atan2(v.x,v.z),pitch=T.MathUtils.clamp(Math.atan2(-v.y,Math.hypot(v.x,v.z)),-.40,.40);
      q.setFromEuler(new T.Euler(pitch,yaw,.20*Math.sin(phase*Math.PI*4+index*.8),'YXZ'));
      if(i&&q.dot(last)<0)q.set(-q.x,-q.y,-q.z,-q.w);
      last.copy(q);times.push(i*duration/step);positions.push(...p.toArray());rotations.push(...q.toArray());
      if(i===0){bee.position.copy(p);bee.quaternion.copy(q);}
    }
    tracks.push(new T.VectorKeyframeTrack(bee.name+'.position',times,positions),new T.QuaternionKeyframeTrack(bee.name+'.quaternion',times,rotations));
  }
  return new T.AnimationClip('HoneybeeLoop',duration,tracks);
}

const spec=[
  ['honeycombHollows','Honeycomb Hollows Apiary',5.16,{crops:24,stress:9},honeycombHollows],
  ['vintnerArch','Grapevine Press',5.30,{crops:27,construction:11},vintnerArch],
  ['mooncapCellar','Mooncap Mushroom Cellar',5.20,{crops:24,illness:14},mooncapCellar],
  ['saffronSpire','Saffron Seed Silo',5.85,{crops:28,construction:13},saffronSpire],
  ['herbSpiral','Spiral Herb Garden',5.22,{crops:19,clinicRest:16},herbSpiral],
  ['rainPatch','Raincatcher Nursery',5.33,{crops:29,clinicRest:12},rainPatch],
];
const meta=[];
const destination=new URL('../../src/assets/settlement/store-expansion/',import.meta.url);
await mkdir(destination,{recursive:true});
for(const [kind,name,size,suggestedPerks,draw] of spec){
  parts=[];
  draw();
  const geometry=mergeVertices(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)));
  geometry.computeBoundingBox();
  const initial=geometry.boundingBox;
  const mid=initial.getCenter(V(0,0,0));
  geometry.translate(-mid.x,-initial.min.y,-mid.z);
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox.getSize(V(0,0,0));
  const scale=size/Math.max(...bounds.toArray());
  const round=n=>Math.ceil(n*20)/20;
  const row={kind,name,size,width:round(bounds.x*scale+.36),depth:round(bounds.z*scale+.36),suggestedPerks};
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0}));
  mesh.name=kind;
  const scene=new T.Scene();scene.add(mesh);
  const animations=kind==='honeycombHollows'?[honeybees(scene)]:[];
  const data=await new GLTFExporter().parseAsync(scene,{binary:true,animations});
  await writeFile(new URL(kind+'.glb',destination),Buffer.from(data));
  meta.push(row);
  console.log(kind, bounds.toArray().map(v=>v.toFixed(2)).join('x'),geometry.index.count/3,'triangles',data.byteLength+' bytes',JSON.stringify(row));
}
await writeFile('/tmp/gold-farming.json',JSON.stringify(meta,null,2)+'\n');
