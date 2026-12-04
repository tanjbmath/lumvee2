import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const palette={chalk:'#f5e8cb',tile:'#e6cda8',dark:'#36595c',teal:'#51968a',glass:'#79c5c4',glassLite:'#b4e1cc',cream:'#fff2d0',orange:'#e3a052',soil:'#886044',leaf:'#7caa58',leaf2:'#a8c96d',coral:'#d57b66',maroon:'#a75261',violet:'#8f78b9',purple:'#5d578d',lens:'#7fadd3',mint:'#99c9af',salmon:'#dc8873'};
export function civic(kind,group,width,depth){
  if(!['cabin','school','clinic'].includes(kind))return false;
  const bucket=new Map();
  function add(g,key,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    g.scale(sx,sy,sz).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const geom=g.index?g.toNonIndexed():g;
    if(geom!==g)g.dispose();
    if(!bucket.has(key))bucket.set(key,[]);
    bucket.get(key).push(geom);
  }
  const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  const cyl=(c,x,y,z,a,b,h,n=12,rx=0,ry=0,rz=0)=>add(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z,rx,ry,rz);
  const ball=(c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>add(new THREE.SphereGeometry(1,10,5),c,x,y,z,rx,ry,rz,sx,sy,sz);
  function rod(c,a,b,r){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start);
    const m=start.lerp(end,.5),geometry=new THREE.CylinderGeometry(r,r,v.length(),7);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));
    add(geometry,c,m.x,m.y,m.z);
  }
  function trellis(c,x,z){
    for(const a of [-.12,.12])rod('dark',[x+a,0,z],[x+a,.68,z],.027);
    for(const y of [.22,.39,.56])rod(c,[x-.15,y,z],[x+.15,y,z],.024);
    ball('leaf2',x+.04,.55,z+.041,.15,.17,.10);
    ball('leaf',x-.07,.32,z+.042,.12,.20,.11);
  }
  function window(x,y,z,w,h,trim='teal'){
    box(trim,x,y,z,w+.11,h+.11,.075);
    box('dark',x,y,z+.044,w,h,.045);
    box('glass',x,y,z+.073,w-.06,h-.06,.024);
    box('glassLite',x-w*.24,y+h*.25,z+.092,w*.27,.034,.013);
    box(trim,x,y,z+.087,.038,h,.020);
  }
  function door(x,z,c='teal'){
    box(c,x,.60,z,.59,1.14,.09);
    box('dark',x,.63,z+.059,.43,.99,.06);
    box('glass',x,.792,z+.103,.35,.53,.031);
    box('orange',x+.132,.535,z+.128,.038,.055,.018);
  }
  const w=width,d=depth;
  if(kind==='cabin'){
    // Two staggered homes with a recognisable roof allotment and shared repair nook.
    box('tile',0,.095,0,w*.89,.18,d*.84);
    box('chalk',-w*.205,.80,-d*.115,w*.41,1.43,d*.57);
    box('chalk',w*.185,.71,-d*.03,w*.37,1.23,d*.48);
    box('coral',-w*.205,1.53,-d*.115,w*.44,.13,d*.61);
    box('maroon',-w*.205,1.60,-d*.115,w*.44,.053,d*.61);
    box('teal',w*.185,1.35,-d*.03,w*.41,.14,d*.52);
    box('mint',w*.185,1.425,-d*.03,w*.41,.055,d*.52);
    const z=d*.172;
    door(-w*.26,z);window(-w*.085,.86,z,w*.143,.56,'coral');
    door(w*.22,d*.212,'coral');window(w*.079,.84,d*.212,w*.13,.42,'teal');
    box('orange',-w*.207,.146,d*.31,w*.32,.07,.49);
    box('tile',w*.185,.143,d*.331,w*.40,.063,.54);
    // Parallel, varied beds remain identifiable from the town camera.
    for(const [i,x] of [-w*.31,-w*.10].entries()){
      box('tile',x,1.705,-d*.14,w*.147,.18,d*.38);
      box('soil',x,1.807,-d*.14,w*.124,.025,d*.35);
      for(let j=0;j<5;j++){
        const q=-d*.27+j*d*.064;
        ball((i+j)%2?'leaf2':'leaf',x,1.88,q,.106,.135,.11);
        ball('leaf2',x+.063,1.84,q+.029,.080,.09,.07);
      }
    }
    // Reusable goods and compost crate at the side rather than in the entry lane.
    const bx=w*.40,bz=d*.27;
    box('teal',bx,.25,bz,.47,.25,.30);
    box('chalk',bx,.402,bz,.56,.07,.36);
    box('orange',bx+.06,.48,bz,.18,.075,.20);
    box('soil',bx-.04,.44,bz-.081,.21,.06,.10);
    trellis('mint',-w*.405,d*.245);
  }else if(kind==='school'){
    // A bright lens and its tilted sighting barrel read distinctly from above.
    box('tile',0,.085,-d*.03,w*.91,.17,d*.83);
    const radius=Math.min(w*.35,d*.29),z=-d*.13;
    cyl('chalk',-w*.08,.85,z,radius,radius*1.045,1.53,10);
    cyl('purple',-w*.08,1.64,z,radius*1.05,radius*1.05,.19,10);
    cyl('violet',-w*.08,1.79,z,radius*1.045,radius*1.075,.15,10);
    ball('lens',-w*.08,1.93,z,radius*.88,radius*.46,radius*.88);
    ball('glassLite',-w*.31,2.19,z+.24,.22,.075,.31,0,-.25,-.36);
    for(const [x,offset] of [[-.21,.02],[.15,0],[-.08,.09]]){
      box('purple',w*x,.92,z+radius*.918+offset,.37,.56,.063,0,0,0);
      box('glass',w*x,.93,z+radius*.918+offset+.042,.29,.46,.027,0,0,0);
    }
    box('chalk',w*.281,.652,-d*.051,w*.285,1.135,d*.467);
    box('violet',w*.281,1.258,-d*.051,w*.315,.121,d*.51);
    door(w*.287,d*.19,'purple');
    box('orange',-w*.21,.142,d*.309,w*.35,.048,.55);
    const dx=-w*.235,dz=d*.25;
    cyl('purple',dx,.31,dz,.29,.39,.25,9);
    cyl('teal',dx,.68,dz,.093,.146,.56,9);
    const barrel=new THREE.Group();barrel.position.set(dx,.99,dz);
    barrel.rotation.set(.67,0,-.25);group.add(barrel);
    const housing=new THREE.Mesh(new THREE.CylinderGeometry(.17,.23,.69,10),new THREE.MeshStandardMaterial({color:palette.cream}));housing.rotation.x=Math.PI/2;housing.castShadow=true;
    barrel.add(housing);
    for(const [key,zz,r,h] of [['purple',.345,.205,.105],['lens',.405,.151,.043],['orange',-.30,.242,.082]]){
      const piece=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),new THREE.MeshStandardMaterial({color:palette[key]}));piece.position.z=zz;piece.rotation.x=Math.PI/2;piece.castShadow=true;barrel.add(piece);
    }
    box('teal',w*.38,.25,d*.27,.47,.27,.34);
    box('tile',w*.38,.41,d*.27,.49,.052,.37);
    ball('orange',w*.38,.51,d*.27,.10,.10,.1);
  }else{
    // A crescent canopy, broad level approach, and coral cross distinguish the clinic.
    box('tile',0,.082,-d*.033,w*.90,.15,d*.79);
    box('chalk',0,.756,-d*.116,w*.79,1.37,d*.536);
    box('mint',0,1.48,-d*.116,w*.84,.142,d*.57);
    box('teal',0,1.565,-d*.116,w*.84,.058,d*.57);
    const z=d*.163;
    window(-w*.264,.82,z,w*.189,.67,'teal');
    window(w*.266,.82,z,w*.185,.67,'teal');
    door(0,z);
    box('chalk',0,.122,d*.30,w*.30,.084,d*.258,-.113);
    for(const x of [-w*.166,w*.166]){
      rod('teal',[x,.48,d*.199],[x,.35,d*.428],.032);
      for(const a of [.205,.410])rod('dark',[x,.11,d*a],[x,.45-(a-.205)*.5,d*a],.032);
    }
    const aw=w*.47;
    const chord=d*.164,arch=new THREE.Shape();
    arch.moveTo(-aw/2,0);
    arch.quadraticCurveTo(0,.52,aw/2,0);arch.lineTo(aw/2,-.083);
    arch.quadraticCurveTo(0,.36,-aw/2,-.083);arch.closePath();
    add(new THREE.ExtrudeGeometry(arch,{depth:chord,bevelEnabled:false,curveSegments:12}),'salmon',0,1.18,z+.031);
    for(const x of [-aw*.43,aw*.43])rod('teal',[x,.15,z+chord*.89],[x,1.19,z+chord*.89],.054);
    // Large enamel roof sign doubles as a wayfinding cue at map zoom.
    cyl('cream',0,1.639,-d*.145,.55,.57,.10,12);
    box('maroon',0,1.701,-d*.145,.69,.035,.20);
    box('maroon',0,1.701,-d*.145,.20,.035,.69);
    for(const s of [-1,1]){
      box('mint',s*w*.33,.265,d*.276,.59,.22,.34);
      box('soil',s*w*.33,.389,d*.276,.55,.047,.29);
      for(const n of [-.171,.016,.171])ball('leaf',s*w*.33+n,.492,d*.275,.091,.125,.098);
      box('teal',s*w*.36,.26,d*.014,.43,.33,.41);
    }
  }
  for(const [key,pieces] of bucket){
    const g=mergeGeometries(pieces);
    pieces.forEach(value=>value.dispose());
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:palette[key],roughness:key==='lens'?.48:.83}));
    m.castShadow=true;m.receiveShadow=true;group.add(m);
    m.userData.ownsMaterial=true;m.userData.ownsGeometry=true;
  }
  return true;
}
