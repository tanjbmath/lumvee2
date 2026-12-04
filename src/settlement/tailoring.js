import * as THREE from 'three';

// All garment coordinates are in the shared KayKit rig's bind pose.
// Outer cloth panels move with their chest/arm/leg bones, not the scene.
function tailoring(name){
  const group=new THREE.Group(), mats=new Map();group.name=name;
  function mesh(geo,colour,x,y,z){
    if(!mats.has(colour))mats.set(colour,new THREE.MeshStandardMaterial({color:colour,roughness:.91}));
    const m=new THREE.Mesh(geo,mats.get(colour));m.position.set(x,y,z);m.castShadow=true;
    m.userData.avatarGeometry=m.userData.avatarMaterial=true;group.add(m);
    return m;
  }
  function stitch(colour,x,y,z,w,h,d,turn=0){
    // Domed pads and stitching with deliberately coarse segments for mobile.
    const m=mesh(new THREE.SphereGeometry(1,10,6),colour,x,y,z);
    m.scale.set(w,h,d);m.rotation.z=turn;return m;
  }
  function panel(colour,points,z,bevel=.018){
    const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    return mesh(new THREE.ExtrudeGeometry(shape,{depth:.010,steps:1,bevelSize:bevel*.72,bevelThickness:.007,bevelSegments:1}),colour,0,0,z);
  }
  function band(colour,x,y,z,rx,rz,h,w=rx){
    const m=mesh(new THREE.CylinderGeometry(w/rx,1,h,12),colour,x,y,z);m.scale.set(rx,1,rz);return m;
  }
  return {group,stitch,panel,band};
}

function drapeMoonPoncho(group) {
  const n=40, rows=12, pos=[], colors=[], triangles=[];
  const fabric=new THREE.Color('#765f92'), edge=new THREE.Color('#aa91b5');
  // Continuous cloth across the shoulders: lobes flow into a pointed woven
  // hem rather than meeting along the raised edge of a chestplate.
  const fabricPoint=(a,v)=>{
    const fold=Math.cos(a*6+.28)*.014*v+Math.sin(a*3-.6)*.013*v;
    const span=.225+.25*Math.sin(Math.min(1,v/.88)*Math.PI*.66);
    const front=.25+.176*Math.sin(Math.min(1,v/.9)*Math.PI*.62);
    const side=Math.abs(Math.sin(a));
    const hem=.704+.233*side-.082*Math.pow(Math.max(0,Math.cos(a)),5);
    const y=1.258-(1.258-hem)*v + .022*Math.sin(a*7)*v**3;
    return new THREE.Vector3(Math.sin(a)*(span+fold),y,Math.cos(a)*(front+fold));
  };
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1});
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      pos.push(...fabricPoint(a,v));
      const color=fabric.clone().lerp(edge,v>.90?.64:v>.80?.29:0).multiplyScalar(.96+.083*Math.cos(6*a+.28)*v);
      colors.push(color.r,color.g,color.b);
      if(j<rows){const k=j*n+i,next=j*n+(i+1)%n;triangles.push(k,next,k+n,next,next+n,k+n);}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setIndex(triangles);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const cloth=new THREE.Mesh(geo,material);cloth.name='Woven poncho shell';
  cloth.userData.avatarGeometry=cloth.userData.avatarMaterial=true;cloth.castShadow=true;
  group.add(cloth);
  // A small outlined star embroidered just off the centerline, fitted to the
  // same curved surface. Thin cotton thread, no backing plate.
  const thread=[];
  for(let i=0;i<10;i++) {
    const t=i*Math.PI/5, r=i%2?.43:1;
    const point=fabricPoint(-.13+.225*Math.sin(t)*r,.60-.155*Math.cos(t)*r);
    point.z+=.010;thread.push(point);
  }
  function threadMesh(points,color,width,sides) {
    const path=new THREE.CatmullRomCurve3(points,true,'centripetal');
    const material=new THREE.MeshStandardMaterial({color,roughness:1});
    const seam=new THREE.Mesh(new THREE.TubeGeometry(path,points.length*2,width,sides,true),material);
    seam.userData.avatarGeometry=seam.userData.avatarMaterial=true;group.add(seam);
  }
  threadMesh(thread,'#e6c88f',.009,4);
}
const topShapes=new Set(['courier-jacket','moon-poncho','festival-vest']);
const bottomShapes=new Set(['puddle-waders','patch-shorts','trail-pads']);
export const isTailoredTop=shape=>topShapes.has(shape);
export const isTailoredBottom=shape=>bottomShapes.has(shape);

function colourLeg(shape,y,x,z,side,colour=new THREE.Color()){
  const top=y>.30,boot=y<.16;
  const base=shape==='puddle-waders'?(y>.35?'#426b62':y<.082?'#514637':'#d8a948'):
    shape==='patch-shorts'?(top?'#476787':boot?'#704837':'#c89e6a'):
    (boot?'#573b2d':top?'#775247':'#9f7361');
  return colour.set(base).multiplyScalar(.92+.11*Math.min(1,Math.abs(y)*2)+.08*Math.max(-.5,z)+.025*side*x);
}

export function tailorMesh(node,top,bottom){
  const legs=/_Leg/i.test(node.name), body=/_Body/i.test(node.name), arm=/_Arm/i.test(node.name);
  if(!(legs && isTailoredBottom(bottom) || body && isTailoredBottom(bottom) || (body||arm) && isTailoredTop(top)))return;
  node.geometry=node.geometry.clone();
  node.userData.avatarGeometry=true;
  const pos=node.geometry.getAttribute('position');
  const tone=new THREE.Color();
  const colors=legs?new Float32Array(pos.count*3):null;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(legs){
      const side=/Left/i.test(node.name)?1:-1,center=side*.171;
      const topZone=Math.max(0,1-Math.abs(y-.405)/.145);
      const shins=Math.max(0,1-Math.abs(y-.215)/.22);
      const fit=bottom==='patch-shorts'?1+.34*topZone:
        bottom==='puddle-waders'?1+.25*shins:1+.13*topZone+.10*shins;
      pos.setXYZ(i,center+(x-center)*fit,y,z*(1+(fit-1)*.81));
      colourLeg(bottom,y,x,z,side,tone).toArray(colors,i*3);
    }else if(body){
      const shoulder=Math.max(0,1-Math.abs(y-1.14)/.32),hem=Math.max(0,1-Math.abs(y-.52)/.29);
      const fit=top==='courier-jacket'?1+.14*shoulder+.08*hem:
        top==='moon-poncho'?1+.18*shoulder+.22*hem:top==='festival-vest'?1-.045*shoulder:1;
      // Tuck the old long tunic so the new leg silhouettes and cuffs read.
      const tuck=Math.max(0,.69-y)*(isTailoredBottom(bottom)?.60:.40);
      pos.setXYZ(i,x*fit,y+tuck,z*(1+(fit-1)*.65));
    }else if(top==='courier-jacket'){
      // Sleeve profile expands away from the straight horizontal arm in bind pose.
      const blend=1+.17*Math.max(0,1-Math.abs(Math.abs(x)-.42)/.40);
      pos.setXYZ(i,x,1.107+(y-1.107)*blend,z*blend);
    }
  }
  pos.needsUpdate=true;
  node.geometry.computeVertexNormals();
  if(colors){
    node.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    node.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87});
    node.userData.avatarMaterial=true;
  }
}

function findBone(rig,key){
  const plain=key.replace('.','');
  return rig.getObjectByName(key)??rig.getObjectByName(plain);
}
function attach(rig,bone,unit){
  const target=findBone(rig,bone);
  if(!target)return null;
  rig.add(unit);rig.updateWorldMatrix(true,true);target.attach(unit);
  return unit;
}

export function dressTailoring(body,top,bottom){
  if(!isTailoredTop(top)&&!isTailoredBottom(bottom))return [];
  const rig=body.getObjectByName('Rig');
  if(!rig)return [];
  const fitted=[];
  const add=(bone,part)=>{if(attach(rig,bone,part))fitted.push(part);};
  if(isTailoredTop(top)){
    const {group,panel,stitch}=tailoring(`tailored-${top}`);
    if(top==='courier-jacket'){
      for(const sign of [-1,1]){
        panel('#385c5d',[[sign*.02,1.21],[sign*.19,1.27],[sign*.31,1.14],[sign*.15,.94]],.271);
        panel('#d7a35c',[[sign*.105,.89],[sign*.31,.90],[sign*.28,.71],[sign*.12,.72]],.348,.028);
        stitch('#f5d293',sign*.20,.874,.392,.102,.020,.012);
        stitch('#654639',sign*.20,.802,.394,.032,.033,.015);
      }
      for(const y of [.78,.88,.97])stitch('#f8db91',0,y,.361,.033,.033,.023);
    }else if(top==='moon-poncho'){
      drapeMoonPoncho(group);
    }else{
      for(const sign of [-1,1]){
        panel('#c37b49',[[sign*.10,1.215],[sign*.26,1.22],[sign*.305,1.087],[sign*.27,.788],[sign*.17,.716],[sign*.025,.775]],.304,.018);
        panel('#6c3744',[[sign*.025,.827],[sign*.115,.928],[sign*.263,.952],[sign*.204,.858]],.352,.010);
        panel('#763c4d',[[0,1.12],[sign*.12,1.16],[sign*.146,1.047],[0,1.067]],.342,.012);
        stitch('#f3d49d',sign*.13,.825,.376,.023,.026,.012);
      }
      stitch('#e8a86c',0,1.100,.381,.037,.032,.025);
    }
    add('chest',group);
  }
  if(isTailoredBottom(bottom))for(const side of [-1,1]){
    const label=side>0?'l':'r', x=side*.171;
    const {group,stitch,band,panel}=tailoring(`tailored-${bottom}-${label}`);
    if(bottom==='puddle-waders'){
      band('#e7b94f',x,.269,.027,.157,.166,.060,.164);
      stitch('#876034',x+side*.057,.247,.173,.035,.033,.024);
      panel('#f1ca68',[[x-.075,.200],[x+.075,.20],[x+.053,.11],[x-.050,.11]],.131,.013);
      add('lowerleg.'+label,group);
    }else if(bottom==='patch-shorts'){
      band('#a4c5bc',x,.309,.042,.152,.149,.052);
      stitch(side>0?'#edb85f':'#b66c55',x+side*.085,.386,.155,.083,.059,.037,side*.18);
      stitch('#ece0af',x+side*.085,.415,.181,.063,.012,.012,side*.18);
      add('upperleg.'+label,group);
    }else{
      stitch('#614543',x,.293,.157,.102,.076,.067);
      stitch('#c49168',x,.306,.202,.079,.057,.034);
      for(const dx of [-.052,.052])stitch('#f1c482',x+dx,.307,.222,.015,.016,.010);
      add('lowerleg.'+label,group);
      const sideKit=tailoring('trail-cargo-'+label);
      sideKit.stitch('#685042',x+side*.111,.410,.087,.046,.090,.067,side*.12);
      sideKit.stitch('#e0ad70',x+side*.138,.442,.105,.023,.015,.039);
      add('upperleg.'+label,sideKit.group);
    }
  }
  return fitted;
}
