import * as THREE from 'three';
const C={cream:'#f0dfb9',paper:'#f8f0cb',teal:'#4d8b7d',navy:'#355460',coal:'#294651',dark:'#294651',orange:'#d8894d',marigold:'#eabd61',wood:'#9d7047',warm:'#aa9370',mint:'#a3c694',cyan:'#83bcb4',rail:'#778a87',brick:'#925945',glass:'#78aeb7',panel:'#355460',water:'#83bcb4'};
function kit(group){
 const mats=new Map();
 const mat=c=>{
  if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:C[c]??c,roughness:.82,flatShading:true,
   transparent:c==='glass',opacity:c==='glass'?.33:1,depthWrite:c!=='glass',side:c==='glass'?THREE.DoubleSide:THREE.FrontSide}));
  return mats.get(c);
 };
 const add=(c,g,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
   m.castShadow=c!=='glass';m.receiveShadow=true;group.add(m);return m;};
 const box=(c,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>add(c,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
 const cyl=(c,rt,rb,h,x,y,z,n=10)=>add(c,new THREE.CylinderGeometry(rt,rb,h,n),x,y,z);
 const rod=(c,a,b,r)=>{const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),d=w.clone().sub(v),p=v.lerp(w,.5);
  const m=cyl(c,r,r,d.length(),...p,7);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;};
 const wedge=(c,shape,deep,x,y,z)=>{
  const p=new THREE.Shape();shape.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();
  return add(c,new THREE.ExtrudeGeometry(p,{depth:deep,steps:1,bevelEnabled:false}),x,y,z);
 };
 return {add,box,cyl,rod,wedge};
}

export function workyard(kind,parent,width,depth){
 if(!['workshop','tradeStall'].includes(kind))return false;
 const group=new THREE.Group();group.scale.set(width/4.7,1,depth/4.25);parent.add(group);
 const {add,box,cyl,rod,wedge}=kit(group);
 const factory=kind==='workshop';
 box('warm',4.58,.17,4.13,0,.086,0);
 box('cream',4.3,1.14,2.84,0,.76,-.55);
 box(factory?'orange':'teal',4.36,.24,3.0,0,.30,-.55);
 const colors=factory?['orange','marigold']:['teal','cyan'];
 for(const [i,x] of [-1.08,1.08].entries()){
  wedge(colors[i],[[0,0],[2.11,0],[2.11,.86],[0,.16]],2.59,x-1.055,1.28,-1.85);
  for(const z of [-1.72,-.93,-.14,.59]){
   box('paper',2.17,.06,.071,x,1.796,z,0,0,.318);
  }
  box('navy',1.81,.345,.06,x,1.021,.896);
  for(const k of [-1,0,1])box('cyan',.42,.216,.067,x+k*.51,1.033,.937);
 }
 if(factory){
  for(const x of [-1.55,1.52]){
   box('teal',.175,1.53,.165,x,.933,1.62);
   box('navy',.205,.15,.205,x,.239,1.62);
  }
  box('marigold',3.37,.16,1.08,0,1.75,1.285,-.13);
  box('teal',3.43,.168,.11,0,1.66,1.82);
  box('dark',1.49,.97,.055,-.65,.696,.934);
  for(const y of [.37,.50,.63,.76,.89,1.02])box('rail',1.40,.068,.075,-.65,y,1.025);
  box('navy',1.77,.61,.58,-.77,.532,1.40);
  box('wood',1.87,.13,.68,-.77,.891,1.40);
  box('marigold',.69,.07,.35,-.96,.99,1.42,0,.11);
  box('teal',.30,.186,.34,-.17,1.02,1.35);
  rod('rail',[.38,.89,1.41],[.96,1.18,1.41],.054);
  box('orange',.41,.14,.29,.95,1.20,1.41,0,0,.20);
  for(const i of [0,1,2]) box('wood',.54,.16,.44,1.20+i*.05,.286+i*.16,1.17-i*.045,0,.12*i);
  for(const i of [0,1,2]) box('navy',.07,.11,.21,1.25,.33+i*.16,1.37-i*.045);
  cyl('cream',.235,.235,.055,1.35,1.72,1.884).rotation.x=Math.PI/2;
  add('teal',new THREE.TorusGeometry(.136,.029,6,15,Math.PI*1.72),1.35,1.72,1.918);
  add('teal',new THREE.ConeGeometry(.057,.09,3),1.44,1.627,1.923,0,0,-1.13);
 }else{
  for(const [i,x] of [-1.12,1.12].entries()){
   let tone=colors[i];
   box('navy',1.91,.82,.054,x,.599,.921);
   box('warm',1.96,.121,.91,x,.244,1.35);
   box(tone,1.97,.106,.79,x,1.208,1.278,.13);
   for(let j=-2;j<=2;j++)box(j%2===0?'paper':tone,.365,.132,.72,x+j*.38,1.226,1.297,.13);
   box(tone,1.98,.10,.083,x,1.119,1.66);
   for(const q of [-1,0,1]){
    box(i?'orange':'teal',.43,.32,.47,x+q*.53,.434,1.36,0,.043*q);
    box('paper',.325,.052,.025,x+q*.53,.468,1.607);
   }
  }
  box('navy',.57,.42,.07,0,1.428,1.011);
  for(const z of [1.061]){box('marigold',.30,.055,.031,0,1.43,z);
   for(const x of [-.117,.114])rod('marigold',[x*.49,1.535,z],[x,1.43,z],.023);}
  box('rail',.40,.39,.50,0,.417,1.40);
  box('paper',.35,.06,.36,0,.642,1.37);
 }
 return true;
}

export function sunmeadow(kind,group){
 const {box,rod,cyl}=kit(group);
 if(kind==='field'){
  for(const x of [-3.2,3.2]){
   box('cream',.29,.17,4.47,x,.10,0);
   rod('teal',[x,.19,-2.23],[x,.19,2.23],.045);
   for(const z of [-1.6,0,1.62])cyl('orange',.079,.1,.102,x,.226,z,6);
  }
  for(const z of [-2.24,2.22]){
    rod('teal',[-3.1,.13,z],[3.1,.13,z],.045);
    for(const x of [-2.14,0,2.14])rod('navy',[x,.12,z],[x,.12,z*.48],.029);
  }
  box('marigold',.44,.47,.34,-3.0,.27,1.07);
  box('navy',.32,.12,.041,-3.0,.415,1.254);
 }else if(kind==='secondField'){
  const x=2.52,z=1.77,top=2.36,low=1.6;
  for(const side of [-1,1]){
   box('cream',.16,.20,3.72,side*x,.10,0);
   box('glass',.055,1.34,3.56,side*x,.87,0);
   for(const k of [-1,0,1]){
    rod('teal',[side*x,.15,k*z],[side*x,low,k*z],.061);
    rod('teal',[side*x,low,k*z],[0,top,k*z],.065);
   }
   rod('teal',[side*x,low,-z],[side*x,low,z],.065);
   box('glass',Math.hypot(x,top-low),.055,z*2,side*x*.5,(top+low)/2,0,0,0,-side*.293);
   box('panel',.86,.055,.64,side*.92,2.1,-.65,0,0,-side*.292);
  }
  rod('teal',[0,top,-z],[0,top,z],.087);
  rod('teal',[-x,low,z],[x,low,z],.075);
  box('orange',.92,.22,.13,0,1.482,z+.045);
  for(const x of [-1.55,0,1.55])rod('navy',[x,.085,-1.59],[x,.091,1.53],.027);
 }else if(kind==='farmWell'){
  box('cream',1.73,1.091,1.49,-.29,.636,-.17);
  box('orange',1.84,.205,1.51,-.29,.220,-.17);
  box('teal',1.92,.13,1.61,-.29,1.16,-.19);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)box('panel',.327,.072,.636,-1.005+i*.355,1.282-j*.086,-.54+j*.67,.137);
  box('navy',.50,.81,.05,-.56,.62,.59);
  box('cyan',.43,.23,.057,.104,.764,.59);
  cyl('teal',.335,.38,.73,.801,.52,-.16);
  cyl('cream',.38,.35,.091,.801,.924,-.16);
  cyl('orange',.23,.23,.082,.801,1.001,-.16);
  box('water',.085,.41,.065,.81,.475,.214);
  rod('teal',[.8,.31,.20],[.8,.31,.73],.061);
  rod('teal',[.8,.31,.73],[.46,.10,.73],.061);
 }else return false;
 return true;
}
