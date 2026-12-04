import * as THREE from 'three';
import { bakeModernArt } from './batch.js';

const C={sand:'#e5bf8a',soil:'#c18f65',stone:'#9fac98',cream:'#fff0ce',terra:'#d8714f',
  ochre:'#e59a56',gold:'#f6c85e',navy:'#343f59',blue:'#436588',sky:'#7aaab8',pale:'#b7e2df',
  teal:'#498d86',green:'#79a95d',leaf:'#a6cb6e',plum:'#6d598b',lilac:'#9c86b6',rose:'#df9296',
  water:'#62bdca',wood:'#a7704a',ink:'#9e7884'};

function craft(){
  const group=new THREE.Group(), palette=new Map();
  const mesh=(geometry,color,x,y,z,into=group)=>{
    if(!palette.has(color))palette.set(color,new THREE.MeshStandardMaterial({color,roughness:.84,flatShading:true}));
    const m=new THREE.Mesh(geometry,palette.get(color));m.position.set(x,y,z);into.add(m);return m;
  };
  const box=(w,h,d,color,x,y,z,g)=>mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z,g);
  const cyl=(r1,r2,h,color,x,y,z,n=10,g)=>mesh(new THREE.CylinderGeometry(r1,r2,h,n),color,x,y,z,g);
  const gem=(sx,sy,sz,color,x,y,z,g)=>{
    const m=mesh(new THREE.IcosahedronGeometry(1),color,x,y,z,g);
    m.scale.set(sx,sy,sz);return m;
  };
  const rod=(from,to,r,color,g)=>{
    const a=new THREE.Vector3(...from),v=new THREE.Vector3(...to).sub(a);
    a.addScaledVector(v,.5);
    const m=cyl(r,r,v.length(),color,a.x,a.y,a.z,7,g);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
    return m;
  };
  const slab=(outline,depth,color,x,y,z,g,bevel=0)=>{
    const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
    return mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,
      bevelThickness:bevel,bevelSegments:1,curveSegments:1,steps:1}),color,x,y,z,g);
  };
  const plinth=(x,y,z,w,d,h,color)=>{
    const m=cyl(.98,1,h,color,x,y+h*.5,z,8);m.rotation.y=Math.PI/8;m.scale.set(w/2,1,d/2);
    return m;
  };
  const planter=(x,z,flower)=>{
    cyl(.19,.14,.25,C.terra,x,.21,z,8);
    cyl(.171,.171,.024,C.soil,x,.342,z,8);
    gem(.24,.16,.21,C.green,x,.46,z);
    gem(.13,.15,.15,C.leaf,x-.09,.52,z-.02);
    gem(.07,.08,.07,flower,x+.075,.565,z+.056);
  };
  const bench=(x,z,color,angle=0)=>{
    const g=new THREE.Group();g.position.set(x,.095,z);g.rotation.y=angle;group.add(g);
    for(const u of [-.28,.28]){
      box(.085,.265,.33,C.stone,u,.129,0,g);
      rod([u,.20,-.14],[u,.48,-.15],.038,C.navy,g);
    }
    box(.78,.088,.31,C.wood,0,.28,0,g);
    box(.79,.145,.058,color,0,.459,-.157,g);
  };
  return {group,box,cyl,gem,rod,slab,plinth,planter,bench};
}

function solar(){
  const a=craft(), {box,cyl,gem,slab,plinth,planter,rod,group}=a;
  plinth(0,0,0,3.76,3.46,.10,C.sand);
  box(3.18,.17,1.90,C.soil,0,.165,-.38);
  box(3.08,1.06,1.77,C.cream,0,.746,-.42);
  // Folded orange roof and clean sawtooth monitor windows preserve the workshop silhouette.
  slab([[-1.70,1.25],[-1.26,1.62],[.39,1.88],[1.67,1.61],[1.69,1.43],[-1.24,1.45]],
    1.97,C.terra,0,0,-1.43,group,.025);
  slab([[-1.26,1.58],[.39,1.84],[.39,1.58]],.06,C.pale,0,0,.565);
  slab([[.39,1.84],[1.57,1.60],[.39,1.58]],.06,C.sky,0,0,.566);
  box(.041,.25,.07,C.cream,.39,1.716,.602);
  for(const x of [-1.44,1.44])box(.16,1.05,.065,C.terra,x,.77,.499);
  box(.78,.91,.12,C.navy,0,.669,.502);
  box(.65,.44,.055,C.sky,0,.863,.575);
  box(.05,.94,.06,C.ochre,.038,.662,.576);
  box(.93,.10,.39,C.stone,0,.166,.715);
  for (const x of [-.91,.90]){
    box(.51,.49,.098,C.terra,x,.823,.5);
    box(.41,.35,.037,C.sky,x,.832,.559);
    box(.023,.388,.021,C.cream,x,.825,.58);
  }
  const panel=craft(),p=panel.group;
  for(const x of [-.68,.68]){
    panel.box(1.18,.098,1.04,C.navy,x,0,0,p);
    for(let u=0;u<3;u++)for(let v=0;v<3;v++){
      const px=x+(u-1)*.36,pz=(v-1)*.32;
      panel.box(.337,.027,.297,(u+v)%3===0?C.sky:C.blue,px,.057,pz,p);
      panel.box(.319,.013,.024,C.pale,px,.074,pz-.102,p);
    }
  }
  for (const x of [-.65,.65]){
    rod([x,1.67,-.57],[x,2.20,-.57],.055,C.navy);
    rod([x-.21,1.82,-.22],[x,2.18,-.57],.029,C.stone);
  }
  box(.36,.69,.33,C.teal,-1.17,.483,.96);
  box(.223,.18,.026,C.navy,-1.17,.657,1.135);
  for(let q=0;q<3;q++)box(.104,.025,.021,q?C.leaf:C.gold,-1.17,.621+q*.027,1.151);
  rod([-1.17,.82,.90],[-1.17,1.29,.66],.036,C.ochre);
  planter(1.185,1.077,C.gold);
  gem(.08,.12,.062,C.gold,1.38,1.13,.551);
  return {a,moving:panel,origin:[0,2.18,-.54],animate:(part,t)=>part.rotation.set(-.18+Math.sin(t*.29)*.09,Math.sin(t*.23)*.15,0)};
}

function water(){
  const a=craft(), {box,cyl,gem,plinth,planter,rod,slab,group}=a;
  plinth(0,0,-.01,3.68,3.32,.107,C.sand);
  plinth(0,.106,-.55,3.40,1.85,.115,C.teal);
  // Filter tower, color-coded gravel layers, and a clear series of settling basins.
  const upper=[[-.71,-.48,1.44],[-.71,-.48,1.16],[-.71,-.48,.86]];
  for (const [i,[x,z,y]] of upper.entries()){
    cyl(.53,.59,.26,[C.cream,C.blue,C.ochre][i],x,y,z,11);
    cyl(.56,.57,.065,C.teal,x,y+.128,z,11);
  }
  cyl(.54,.56,.34,C.sky,-.71,.565,-.48,11);
  cyl(.595,.598,.065,C.navy,-.71,.364,-.48,11);
  cyl(.53,.53,.046,C.water,-.71,1.595,-.48,11);
  for(let k=0;k<8;k++){
    const theta=k*Math.PI/4;
    cyl(.031,.047,.055,C.cream,-.71+.535*Math.cos(theta),1.623,-.48+.535*Math.sin(theta),6);
  }
  rod([-.71,1.64,-.91],[-.71,2.10,-.91],.071,C.navy);
  rod([-.71,2.10,-.91],[.75,2.10,-.91],.071,C.navy);
  rod([.75,2.10,-.91],[.75,1.51,-.91],.071,C.navy);
  const dial=cyl(.21,.21,.066,C.cream,-.71,1.64,.005,10);
  dial.rotation.x=Math.PI/2;
  box(.116,.028,.039,C.terra,-.69,1.67,.05).rotation.z=.44;
  for(const [i,[x,z,y,w,d]] of [[.75,-.65,1.13,.87,.76],[.66,.07,.71,1.01,.72],[.12,.82,.30,1.22,.67]].entries()){
    plinth(x,Math.max(.039,y-.34),z,w+.16,d+.13,Math.min(.35,y-.039),i===0?C.ochre:C.stone);
    plinth(x,y,z,w,d,.06,C.teal);
    plinth(x,y+.062,z,w-.16,d-.12,.035,C.water);
    for(let j=0;j<3;j++)box(.055,.027,.16,C.pale,x-.16+j*.146,y+.101,z+.05).rotation.y=-.2;
    if (i<2)box(.15,.09,.21,C.teal,x,y-.005,z+d*.50);
  }
  // Safety canopy and service kiosk face the paved approach.
  slab([[.84,1.39],[1.66,1.41],[1.60,1.79],[1.14,1.84],[.84,1.59]],1.04,C.leaf,0,0,-.93,group,.014);
  box(.16,1.23,.16,C.teal,1.44,.792,-.08);
  box(.17,1.25,.14,C.teal,1.45,.832,-.84);
  planter(1.29,.89,C.gold);
  planter(-1.26,.84,C.pale);
  const drops=craft(), moving=drops.group;
  for(const [x,y,z] of [[.74,.93,-.206],[.62,.52,.50],[.69,.85,-.14],[.51,.4,.57]])
    drops.gem(.067,.127,.055,C.water,x,y,z,moving);
  return {a,moving:drops,origin:[0,0,0],animate:(part,t)=>{part.position.y=Math.sin(t*6)*.055;part.scale.x=1+Math.sin(t*4)*.035;}};
}

function story(){
  const a=craft(),{box,cyl,gem,plinth,planter,rod,slab,bench,group}=a;
  plinth(0,0,0,3.40,3.15,.11,C.sand);
  plinth(0,.106,-.14,2.65,1.88,.19,C.plum);
  plinth(0,.273,-.14,2.52,1.73,.07,C.lilac);
  for(const x of [-.85,.85])cyl(.155,.218,.255,C.ochre,x,.45,-.1,9);
  // An open book, each page spread angled up at the centre and curled at the edges.
  const cover=[[-1.35,.57],[-1.42,.73],[-1.20,.81],[-.74,.86],[0,.70],[.74,.86],[1.20,.81],[1.42,.73],[1.35,.57],[.6,.62],[0,.50],[-.6,.62]];
  slab(cover,1.52,C.plum,0,0,-.93,group,.026);
  const pages=[[-1.27,.76],[-1.09,.87],[-.74,.92],[-.40,.88],[0,.72],[.40,.88],[.74,.92],[1.09,.87],[1.27,.76],
    [1.23,.66],[.55,.70],[0,.60],[-.55,.70],[-1.23,.66]];
  slab(pages,1.41,C.cream,0,0,-.88,group,.018);
  for(const z of [-.61,-.37,-.13,.11,.35]){
    rod([-.94,.909,z],[-.60,.918,z],.017,C.ink);
    rod([-.56,.910,z],[-.36,.872,z],.015,C.ink);
    rod([.35,.877,z],[.62,.919,z],.016,C.ink);
    rod([.66,.933,z],[z>.14?.89:.99,.902,z],.015,C.ink);
  }
  // Rising arc reads as a ribbon drawn out of a story.
  const points=[[-.12,.825,-.08],[.21,1.08,-.25],[.62,1.44,-.27],[.63,1.84,-.14],[.38,2.11,-.03],[-.02,2.25,.03],[-.41,2.10,.06]];
  for(let i=1;i<points.length;i++)rod(points[i-1],points[i],.060,i%3?C.terra:C.gold);
  const spark=craft(), g=spark.group;
  function star(r,color,x,y,z,target){
    const shape=Array.from({length:10},(_,i)=>{
      const angle=Math.PI*.5+i*Math.PI/5,len=i%2?r*.43:r;
      return [Math.cos(angle)*len,Math.sin(angle)*len];
    });
    return spark.slab(shape,.08,color,x,y,z,target,.014);
  }
  star(.29,C.gold,-.40,0,0,g);
  star(.16,C.rose,.08,.30,-.08,g);
  star(.126,C.sky,.47,.12,.13,g);
  bench(-1.30,.62,C.plum,Math.PI/2);
  bench(1.30,.62,C.plum,-Math.PI/2);
  planter(-1.37,-.73,C.rose);
  planter(1.36,-.73,C.gold);
  return {a,moving:spark,origin:[0,2.25,.060],animate:(part,t)=>{
    part.rotation.y=Math.sin(t*.8)*.34;part.position.y=2.25+Math.sin(t*1.46)*.075;
  }};
}

function kinetic(){
  const a=craft(),{box,cyl,gem,plinth,planter,rod,bench}=a;
  plinth(0,0,-.02,3.72,3.49,.11,C.sand);
  plinth(0,.09,-.13,2.30,2.05,.09,C.stone);
  plinth(0,.17,-.21,1.86,1.60,.105,C.teal);
  for(const [i,x,z] of [[0,-.54,-.5],[1,.55,-.40],[2,.0,.36]]){
    const h=i===2?1.07:1.31;
    rod([x,.26,z],[x*.43,h,z*.52],.065,i===0?C.plum:C.navy);
    gem(.29,.075,.245,i%2?C.sky:C.leaf,x*.84,.337,z*.82);
  }
  cyl(.10,.15,1.21,C.teal,0,.925,-.29,12);
  cyl(.29,.23,.13,C.gold,0,1.51,-.29,10);
  const petals=craft(), p=petals.group;
  // The centre spins about Y; six rigid, sculpted petals never leave the footprint.
  for(let k=0;k<6;k++){
    const angle=k*Math.PI/3, arm=new THREE.Group();arm.rotation.y=angle;p.add(arm);
    petals.rod([0,0,0],[.67,.18,0],.043,C.navy,arm);
    const petal=petals.slab([[.19,-.038],[.44,.116],[.74,.31],[1.05,.31],[1.13,.13],
      [1.01,-.096],[.71,-.199],[.42,-.123]],.043,[C.ochre,C.rose,C.lilac,C.gold,C.teal,C.sky][k],
      0,.185,0,arm,.019);
    petal.rotation.x=-Math.PI*.5+.35;
    petals.rod([.41,.18,.058],[.89,.23,-.016],.021,C.cream,arm);
    petals.gem(.077,.073,.079,C.cream,.98,.27,-.017,arm);
  }
  petals.cyl(.20,.27,.19,C.cream,0,.09,0,10,p);
  petals.gem(.12,.15,.12,C.gold,0,.265,0,p);
  for(const x of [-1.31,1.31]){
    planter(x,.80,x<0?C.rose:C.gold);
    bench(x,-.43,C.teal,x<0?Math.PI/2:-Math.PI/2);
    for(let i=0;i<3;i++)cyl(.09,.108,.13,C.stone,x,.174,-1.1+i*.15,6);
  }
  return {a,moving:petals,origin:[0,1.55,-.29],animate:(part,t)=>{part.rotation.y=t*.40;}};
}

function kitchen(){
  const a=craft(),{box,cyl,gem,rod,slab,plinth,planter,bench,group}=a;
  plinth(0,0,0,3.68,3.25,.12,C.sand);
  // The curved awning, generous serving hatch and bread-shaped sign are
  // recognisable from the town camera, not just at storefront zoom.
  box(3.08,.15,1.87,C.terra,0,.18,-.48);
  box(2.96,1.23,1.80,C.cream,0,.85,-.49);
  const arch=[[-1.64,1.43],[-1.49,1.74],[-.93,1.98],[0,2.06],[.95,1.96],[1.51,1.73],[1.66,1.41],[1.38,1.38],[-1.39,1.38]];
  slab(arch,1.95,C.ochre,0,0,-1.42,group,.025);
  for(const x of [-1.48,-.81,-.11,.61,1.31]){
    box(.065,.065,1.99,C.terra,x,2.06-.60*(Math.abs(x)/1.56)**2,-.436);
  }
  box(1.62,.69,.075,C.terra,.12,1.00,.434);
  box(1.46,.51,.035,C.navy,.12,1,.481);
  box(.108,.51,.051,C.ochre,.10,1,.515);
  box(1.83,.092,.47,C.wood,.12,.765,.61);
  for(const x of [-.42,-.06,.34,.62]){
    gem(.133,.108,.135,C.gold,x,.886,.67);
    box(.12,.017,.028,C.cream,x,.96,.65).rotation.y=.4;
  }
  box(.53,.95,.086,C.teal,-1.03,.66,.45);
  box(.38,.40,.035,C.pale,-1.03,.883,.503);
  for(let n=0;n<6;n++){
    const x=-.65+n*.31;
    box(.298,.062,.66,n%2?C.cream:C.terra,x,1.525,.744).rotation.x=-.20;
    box(.30,.145,.06,n%2?C.cream:C.terra,x,1.405,1.09);
  }
  const sign=cyl(.32,.32,.084,C.terra,.98,1.84,.63,8);
  sign.rotation.x=Math.PI/2;
  gem(.23,.118,.064,C.gold,.98,1.85,.684);
  box(.146,.025,.04,C.cream,.98,1.901,.722).rotation.z=.3;
  bench(-.62,1.20,C.teal);
  planter(1.24,.95,C.rose);
  cyl(.12,.16,.67,C.teal,-.94,2.10,-.79,8);cyl(.17,.15,.10,C.cream,-.94,2.48,-.79,8);
  const wisps=craft();
  for(const [x,y,z,r] of [[0,.05,0,.091],[.10,.24,-.021,.106],[.06,.43,.022,.083]])
    wisps.gem(r,r*.68,r,C.pale,x,y,z);
  return {a,moving:wisps,origin:[-.94,2.63,-.79],animate:(part,t)=>{
    part.position.x=-.94+Math.sin(t*.9)*.07;part.rotation.y=t*.25;
    part.position.y=2.58+Math.sin(t*1.4)*.073;
  }};
}

function verticalFarm(){
  const a=craft(),{box,cyl,gem,rod,slab,plinth,planter}=a;
  plinth(0,0,0,3.52,3.37,.12,C.sand);
  // Vertical grow racks surround a visible water feed rather than hiding
  // the greenery inside an opaque block. Octagonal layers read from above.
  const z=-.30, r=.89;
  cyl(.96,.97,.22,C.teal,0,.225,z,10);
  cyl(.79,.90,.20,C.cream,0,.403,z,10);
  cyl(.24,.24,3.10,C.sky,0,1.99,z,10);
  for(let row=0;row<4;row++){
    const y=.54+row*.73, radius=r-row*.025;
    cyl(radius,radius*.97,.12,row%2?C.teal:C.cream,0,y,z,10);
    cyl(radius*.94,radius*.92,.08,C.soil,0,y+.091,z,10);
    for(let i=0;i<8;i++){
      const th=i*Math.PI/4,t=.62-row*.022;
      const x=Math.cos(th)*t, zz=z+Math.sin(th)*t;
      gem(.132,.14,.126,(i+row)%3?C.leaf:C.green,x,y+.225,zz);
      gem(.061,.061,.059,(i+row)%3?C.green:C.terra,x+.087,y+.289,zz+.052);
    }
  }
  for(let j=0;j<6;j++){
    const q=j*Math.PI/3+.12;
    rod([Math.cos(q)*.92,.40,z+Math.sin(q)*.92],[Math.cos(q)*.82,3.38,z+Math.sin(q)*.82],.039,C.teal);
  }
  // Shallow, faceted glass-like cap without costly transparent layers.
  cyl(.42,.82,.35,C.pale,0,3.43,z,10);
  cyl(.43,.43,.087,C.teal,0,3.646,z,10);
  cyl(.20,.41,.20,C.cream,0,3.763,z,10);
  gem(.17,.27,.17,C.water,0,4.004,z);
  box(.91,.67,.44,C.teal,.92,.44,.81);
  box(.78,.31,.037,C.pale,.92,.544,1.052);
  for(let j=0;j<3;j++)gem(.1,.067,.08,C.gold,.68+j*.23,1.00,.83);
  for(const x of [-1.05,.13])planter(x,1.055,C.terra);
  rod([1.09,.42,-.68],[1.09,2.94,-.68],.055,C.navy);
  rod([1.09,2.94,-.68],[.77,2.94,-.68],.055,C.navy);
  const drop=craft();
  for(const [x,y,zz] of [[.02,.12,0],[-.06,.31,.07],[.06,.5,-.067]])drop.gem(.055,.110,.055,C.water,x,y,zz);
  return {a,moving:drop,origin:[1.09,.45,-.67],animate:(part,t)=>{part.position.y=.44+(Math.cos(t*1.55)*.5+.5)*2.00;part.rotation.y=t*.9;}};
}

function parcelHub(){
  const a=craft(),{box,cyl,gem,rod,slab,plinth,planter,group}=a;
  plinth(0,0,0,3.84,3.44,.115,C.sand);
  // Curved sorting canopy with a front-facing raised conveyor. This depicts
  // routing, not an additional resource producer or altered freight service.
  box(2.70,1.16,1.38,C.teal,0,.74,-.77);
  const arch=[[-1.71,1.42],[-1.62,1.69],[-1.10,1.98],[-.53,2.09],[.58,2.09],[1.18,1.94],[1.61,1.68],
    [1.68,1.41],[1.40,1.41],[1.28,1.61],[.82,1.79],[-.80,1.79],[-1.29,1.63],[-1.43,1.41]];
  slab(arch,1.71,C.plum,0,0,-1.56,group,.018);
  slab(arch,.058,C.rose,0,0,.172,group,.015);
  for(const x of [-1.39,1.39]){
    rod([x,.22,.14],[x,1.48,.14],.085,C.blue);
    box(.28,.25,.35,C.ochre,x,.245,.14);
  }
  box(1.19,.76,.09,C.navy,0,.77,-.037);
  box(.99,.25,.049,C.pale,0,1.01,.017);
  for(const x of [-.96,.96]){
    box(.32,.49,.07,C.ochre,x,.80,-.006);
    box(.21,.115,.027,C.navy,x,.91,.043);
  }
  box(2.82,.19,.65,C.navy,0,.35,.91);
  for(let i=0;i<13;i++){
    const x=-1.29+i*.213;
    const roll=cyl(.050,.049,.56,i%3?C.sky:C.pale,x,.47,.91,8);roll.rotation.x=Math.PI/2;
  }
  for(const x of [-1.14,1.14])box(.22,.27,.52,C.teal,x,.21,.90);
  for(const z of [.605,1.22])box(2.68,.077,.05,C.ochre,0,.53,z);
  box(.83,.29,.06,C.cream,0,1.82,.256);
  for(let i=0;i<3;i++){const x=-.23+i*.23; gem(.068,.069,.033,[C.teal,C.plum,C.terra][i],x,1.82,.303);}
  planter(1.55,-1.04,C.rose);
  const parcel=craft();
  parcel.box(.36,.30,.36,C.soil,0,.15,0);
  parcel.box(.14,.025,.365,C.cream,0,.309,0);
  parcel.box(.153,.14,.02,C.ochre,0,.225,.183);
  parcel.box(.079,.059,.023,C.cream,.082,.095,.183);
  return {a,moving:parcel,origin:[0,.52,.90],animate:(part,t)=>{
    const k=(Math.sin(t*.85)+1)*.5;
    part.position.x=(k-.5)*2.28;part.position.y=.53+Math.sin(t*13)*.009;
  }};
}

function warmwater(){
  const a=craft(),{box,cyl,gem,rod,slab,plinth,planter,bench,group}=a;
  plinth(0,0,0,3.7,3.44,.12,C.sand);
  // Accessible pavilion, with a shell canopy, visible shallow pool,
  // handrails and a clear approach. Animation is decorative only.
  plinth(0,.12,.12,2.83,2.24,.18,C.teal);
  plinth(0,.295,.12,2.54,1.94,.055,C.cream);
  plinth(0,.346,.12,2.29,1.67,.027,C.water);
  for(const x of [-1.26,1.26]){
    for(const zz of [-.93,-.17])rod([x,.13,zz],[x,1.69,zz],.057,C.teal);
    planter(x*1.05,1.23,C.rose);
  }
  const outline=[[-1.59,1.64],[-1.55,1.90],[-1.14,2.19],[-.53,2.31],[.21,2.29],[.96,2.15],[1.51,1.82],
    [1.58,1.61],[1.29,1.63],[1.00,1.88],[.25,2.00],[-.56,2.01],[-1.1,1.91],[-1.35,1.63]];
  slab(outline,1.29,C.teal,0,0,-1.35,group,.020);
  slab(outline,.083,C.pale,0,0,-.055,group,.016);
  for(const i of [-1,0,1])box(.22,.061,1.28,i?C.cream:C.gold,i*.62,2.28-Math.abs(i)*.16,-.72);
  for(const [i,z] of [1.14,1.29,1.43].entries())box(.67,.19-i*.047,.16,C.cream,0,.216-i*.024,z);
  for(const x of [-.37,.37]){
    rod([x,.21,1.44],[x,.60,1.44],.034,C.navy);
    rod([x,.60,1.44],[x,.77,.67],.034,C.navy);
    rod([x,.36,.67],[x,.77,.67],.034,C.navy);
  }
  bench(-1.48,-.47,C.teal,Math.PI/2);
  const ripple=craft();
  for(const [x,z,r] of [[-.53,.08,.18],[.39,.43,.22],[.13,-.26,.14]]){
    const ring=ripple.cyl(r,r,.024,C.pale,x,0,z,11);
    ring.scale.z=.54;
    ripple.gem(.064,.064,.061,C.cream,x,.076,z);
  }
  return {a,moving:ripple,origin:[0,.384,.12],animate:(part,t)=>{
    part.position.y=.384+Math.sin(t*2.8)*.016;part.rotation.y=Math.sin(t*.74)*.23;
  }};
}

const designs={solarWorkshop:solar,waterLab:water,storySculpture:story,kineticGarden:kinetic,
  skyKitchen:kitchen,verticalFarm:verticalFarm,parcelLoop:parcelHub,therapyPavilion:warmwater};

// Original procedural 3D art, dedicated to the established local lot sizes.
export function installModernLandmark(kind,group,width,depth){
  if(!Object.hasOwn(designs,kind))return null;
  const {a,moving,origin,animate}=designs[kind]();
  const scale=new THREE.Group();
  group.add(scale);
  scale.scale.set(Math.min(1,width/3.9),1,Math.min(1,depth/3.57));
  bakeModernArt(a.group,scale);
  const motion=new THREE.Group();
  motion.position.set(...origin);scale.add(motion);
  bakeModernArt(moving.group,motion);
  const reduced=typeof globalThis.matchMedia==='function' ? globalThis.matchMedia('(prefers-reduced-motion: reduce)') : null;
  animate(motion,0);
  return (dt,time)=>{
    if (!dt || !Number.isFinite(time)) return;
    // Reduced-motion browsers keep the same world and decorative static art.
    if (reduced?.matches)return;
    animate(motion,time);
  };
}
