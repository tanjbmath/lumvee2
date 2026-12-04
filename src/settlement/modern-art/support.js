import * as THREE from 'three';
import { modernSupport } from '../modern-catalog.js';

const cream='#f2e1bd', stone='#cec2a5', trim='#344e57', glass='#79bfcb',
  reflect='#bce3df', leaf='#78a950', darkLeaf='#548657', wood='#9b674c',
  soil='#846955', gold='#f6ce72', coral='#eb796d';

// Original lightweight architectural kit. Dimensions are local to the
// existing footprint; +Z is front, with the usual clear central approach.
export function supportDistrict(kind, group, w, d) {
  const spec=modernSupport[kind];
  if(!spec)return false;
  const [,shape,accent,roof]=spec, materials=new Map();
  const X=n=>n*w, Z=n=>n*d;
  function part(geometry,color,x,y,z,rx=0,ry=0,rz=0){
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.84}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);group.add(mesh);
    return mesh;
  }
  const box=(c,x,y,z,a,b,e,rz=0,rx=0)=>part(new THREE.BoxGeometry(a,b,e),c,x,y,z,rx,0,rz);
  const cyl=(c,x,y,z,a,b,h,n=12,rx=0,rz=0)=>part(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z,rx,0,rz);
  const orb=(c,x,y,z,a,b,e)=>{
    const m=part(new THREE.SphereGeometry(1,10,6),c,x,y,z);m.scale.set(a,b,e);return m;
  };
  const pipe=(c,a,b,r)=>{
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const m=cyl(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,dir.length(),8);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  };
  function window(x,y,z,a,b,color=accent){
    box(color,x,y,z,a+.085,b+.085,.09);
    box(glass,x,y,z+.052,a,b,.035);
    box(reflect,x-a*.25,y+b*.26,z+.075,a*.3,.032,.016);
    box(trim,x,y,z+.077,.024,b,.02);
  }
  function door(x,z,a=.65){
    box(roof,x,.61,z,a+.16,1.08,.08);
    box(trim,x,.56,z+.06,a,.93,.06);
    box(glass,x,.695,z+.095,a*.72,.49,.034);
    box(gold,x+a*.32,.47,z+.12,.041,.065,.028);
    box(stone,x,.087,z+.19,a+.28,.15,.36);
  }
  const deck=(c=stone)=>box(c,0,.063,0,X(.91),.126,Z(.89));
  function shell(x,z,a,b,h,{body=cream,cap=roof,entry=true,pane=3}={}){
    box(stone,x,.14,z,a*1.02,.16,b*1.02);
    box(body,x,h/2+.17,z,a,h,b);
    box(cap,x,h+.235,z,a*1.07,.17,b*1.06);
    box(accent,x,h+.345,z,a*1.055,.063,b*1.05);
    if(entry)door(x,z+b/2);
    if(pane===1)window(x,entry?1.43:.95,z+b/2,a*.48,.39);
    else for(let i=0;i<pane;i++){
      const u=(((i+.5)/pane)-.5)*a*.85;
      window(x+u,entry&&Math.abs(u)<.47?1.46:h*.56+.29,z+b/2,Math.min(.72,a*.57/pane),.45);
    }
    for(let i=0;i<2;i++){
      window(-z+(i-.5)*b*.46,h*.55+.21,x+a*.5,.57,.43);
      // Rotate the side window pieces just authored around the building centre.
      for(const m of group.children.slice(-4)){const ox=m.position.x;m.position.x=m.position.z;m.position.z=-ox;m.rotation.y=Math.PI/2;}
    }
    return h+.38;
  }
  // Opaque glazing and baked rails keep each full tower in the same
  // static draw as its low-rise neighbours, with details visible when orbiting.
  function towerFloor(x,z,y,a,b,{pods=3,facade=glass,belt=accent,bay=false}={}){
    for(const rotation of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const c=Math.cos(rotation),s=Math.sin(rotation);
      const side=Math.abs(s)>.5, span=side?b:a, edge=(side?a:b)*.5;
      const panel=(color,u,v,n,width,height,thickness)=>{
        part(new THREE.BoxGeometry(width,height,thickness),color,
          x+c*u+s*(edge+n),v,z-s*u+c*(edge+n),0,rotation);
      };
      panel(belt,0,y-.228,.035,span*1.02,.077,.10);
      for(let i=0;i<pods;i++){
        const u=((i+.5)/pods-.5)*span*.88, width=span*.71/pods;
        panel(trim,u,y,.036,width+.062,.35,.070);
        panel(facade,u,y,.08,width,.28,.024);
        panel(reflect,u-width*.22,y+.083,.095,width*.23,.038,.012);
      }
      if(bay&&rotation===0){
        panel(cream,0,y-.27,.12,span*.98,.10,.32);
        panel(belt,0,y-.075,.258,span*.93,.12,.06);
        for(const u of [-.43,0,.43])panel(trim,u*span,y-.14,.25,.035,.24,.034);
      }
    }
  }
  function roofRidge(x,y,z,a,b,pitch=.42,color=roof){
    for(const side of [-1,1]){
      box(color,x+side*a*.24,y+.16,z,a*.56,.13,b,side*-pitch);
      box(accent,x+side*a*.43,y+.078,z,a*.088,.086,b*1.015,side*-pitch);
    }
    box(trim,x,y+.275,z,.11,.08,b*1.013);
  }
  function plant(x,z,y=.13,color=leaf){
    box(wood,x,y+.118,z,.47,.23,.46);
    box(soil,x,y+.245,z,.41,.03,.39);
    orb(color,x,y+.365,z,.18,.15,.16);
    orb(darkLeaf,x-.10,y+.30,z+.05,.106,.083,.107);
    orb(gold,x+.07,y+.44,z+.043,.053,.05,.052);
  }
  function bench(x,z,y=.13){
    for(const dx of [-.35,.35])box(trim,x+dx,y+.14,z,.075,.28,.28);
    box(wood,x,y+.30,z,.9,.08,.33);
    box(accent,x,y+.49,z-.145,.9,.24,.07);
  }
  function solar(x,y,z,a,b){
    box(trim,x,y,z,a,.09,b,0,-.20);
    box('#5985a5',x,y+.056,z,a*.94,.03,b*.92,0,-.20);
    for(let i=1;i<4;i++)box(reflect,x+a*(i/4-.5),y+.072,z,.018,.023,b*.9,0,-.20);
  }
  function sign(x,y,z,icon='bar'){
    box(roof,x,y,z,.78,.41,.085);
    if(icon==='cross'){box(cream,x,y,z+.061,.25,.09,.035);box(cream,x,y,z+.062,.09,.25,.035);}
    else if(icon==='dots')for(const i of [-1,0,1])orb(cream,x+i*.17,y,z+.089,.043,.045,.03);
    else if(icon==='play')cyl(cream,x,y,z+.065,.145,.145,.035,3,Math.PI/2,-Math.PI/2);
    else box(cream,x,y,z+.061,.40,.075,.035);
  }
  function pavilion(z,a,b,h,form='flat'){
    for(const x of [-a*.46,a*.46])for(const zz of [z-b*.43,z+b*.43])
      box(roof,x,h*.5+.12,zz,.114,h,.114);
    if(form==='curved'){
      for(let j=-3;j<=3;j++){
        const p=j/3; box(j%2?accent:roof,p*a*.40,h+.34-p*p*.28,z,a*.161,.125,b,0.37*-p);
      }
    }else if(form==='ridge')roofRidge(0,h+.17,z,a,b,.42);
    else box(accent,0,h+.16,z,a,.15,b);
  }
  function tank(x,z,r,h,color=glass){
    cyl(roof,x,.18,z,r*1.1,r*1.13,.21);
    cyl(color,x,h/2+.26,z,r,r,h);
    cyl(cream,x,h*.30+.26,z,r*1.042,r*1.042,.05);
    cyl(roof,x,h*.73+.26,z,r*1.045,r*1.045,.09);
    cyl(accent,x,h+.35,z,r*.68,r*1.04,.19);
  }
  function crate(x,z,y=.13,color=wood){
    box(color,x,y+.23,z,.5,.44,.47);
    for(const t of [-.165,.165])box(cream,x+t,y+.23,z+.244,.046,.39,.02);
    box(roof,x,y+.463,z,.51,.055,.46);
  }
  function meter(x,y,z){
    box(roof,x,y,z,.36,.30,.15);
    box(trim,x,y+.012,z+.09,.27,.17,.026);
    box(reflect,x-.045,y+.015,z+.107,.11,.032,.015);
    orb(coral,x+.082,y+.022,z+.115,.031,.03,.018);
  }
  function ramps(x,z,a=.8){
    box(stone,x,.12,z,a,.12,.58,0,.13);
    for(const t of [-1,1]){
      pipe(roof,[x+t*a*.49,.27,z-.22],[x+t*a*.49,.20,z+.24],.038);
      box(roof,x+t*a*.49,.16,z-.18,.05,.23,.047);
    }
  }
  const shed=(x,z,a,b,h)=>shell(x,z,a,b,h,{body:accent,pane:2});
  const sun=(x,y,z,a=.88,b=.60)=>solar(x,y,z,a,b);
  const cross=(x,y,z)=>sign(x,y,z,'cross');
  const smallYard=shape==='lamp'||shape==='fountain'||shape==='refill'||shape==='spring';
  if(!['pasture','orchard'].includes(shape)) {
    if(smallYard)cyl(stone,0,.057,0,Math.min(w,d)*.43,Math.min(w,d)*.45,.114,10);
    else deck(shape==='sensory'||shape==='livingArch'?'#bac18c':stone);
  }

  switch(shape){
    case 'saw': {
      const h=shed(0,Z(-.12),X(.78),Z(.60),1.48);
      for(let i=-2;i<=2;i++)box(roof,X(i*.151),h+.08,Z(-.13),.056,.114,Z(.56));
      // Upturned roof dust extractor and a timber feed bed.
      tank(X(-.32),Z(-.23),.25,2.11,roof);
      pipe(cream,[X(-.32),2.47,Z(-.23)],[X(-.12),2.47,Z(-.13)],.12);
      for(let i=0;i<3;i++)cyl(wood,X(-.29)+i*.18,.24,Z(.29),.093,.093,.65,9,Math.PI/2);
      box(trim,X(.22),.22,Z(.30),X(.28),.21,.57);crate(X(.30),Z(.30));break;
    }
    case 'furnace': {
      const h=shell(X(-.10),Z(-.13),X(.68),Z(.62),1.48,{body:accent,pane:2});
      for(const [i,x] of [X(.24),X(.35)].entries()){
        const r=.22+i*.075;
        cyl(roof,x,1.21+i*.15,Z(-.24),r*.84,r,2.18+i*.30);
        cyl(trim,x,2.31+i*.30,Z(-.24),r*1.06,r*1.06,.16);
        cyl(accent,x,2.05+i*.30,Z(-.24),r*.91,r*.93,.10);
      }
      box(trim,X(-.23),.34,Z(.29),1.09,.35,.55);
      for(let i=0;i<4;i++)box(i%2?gold:coral,X(-.23)-.37+i*.24,.53,Z(.29),.145,.043,.43);
      sun(X(-.15),h+.13,Z(-.16),1.16,.68);break;
    }
    case 'lift': {
      shed(X(-.21),Z(-.13),X(.44),Z(.58),1.17);
      for(const x of [X(.04),X(.37)])for(const z of [Z(-.37),Z(.02)]){
        box(roof,x,1.33,z,.14,2.45,.14);
        box(gold,x,.38,z,.18,.18,.18);
      }
      box(accent,X(.20),2.56,Z(-.175),X(.42),.22,Z(.5));
      for(const x of [X(.04),X(.37)])pipe(trim,[x,.34,Z(.02)],[x,2.4,Z(-.37)],.055);
      box(trim,X(.2),.70,Z(-.10),X(.27),.15,Z(.29));crate(X(.2),Z(-.10),.79,'#b4bdac');
      ramps(X(.17),Z(.29),1.08);break;
    }
    case 'precision': {
      shell(0,Z(-.15),X(.81),Z(.53),1.58,{body:'#d6d4b1',pane:4});
      roofRidge(X(-.19),2.12,Z(-.15),X(.41),Z(.56));
      roofRidge(X(.20),2.12,Z(-.15),X(.41),Z(.56));
      box(trim,X(-.27),.32,Z(.24),.92,.34,.57);
      for(let i=0;i<3;i++)cyl(i%2?roof:accent,X(-.27)+i*.2-.2,.53,Z(.24),.075,.102,.20);
      sign(X(.28),1.11,Z(.13),'dots');break;
    }
    case 'joinery': {
      const h=shell(0,Z(-.17),X(.82),Z(.48),1.45,{pane:4});
      for(let i=0;i<3;i++){
        const x=X(-.26+i*.25);
        box(accent,x,h+.13,Z(-.09),X(.21),.18,Z(.40),0,-.26);
        box(glass,x,h+.17,Z(-.09),X(.17),.11,Z(.34),0,-.26);
      }
      pavilion(Z(.24),X(.78),Z(.32),1.12);
      for(const x of [X(-.28),X(.28)])for(let j=0;j<3;j++)box(wood,x,.21+j*.077,Z(.25),.64,.064,.90);
      break;
    }
    case 'anvil':
      pavilion(Z(-.22),X(.88),Z(.39),1.12,'curved');
      box(trim,0,.24,0,.34,.31,.34);
      box(roof,0,.43,0,.54,.16,.29);
      cyl(roof,.309,.448,0,0,.128,.31,6,0,-Math.PI/2);
      crate(X(-.31),Z(-.29));meter(X(.32),.42,Z(-.28));break;
    case 'terrace': {
      const h=shell(0,Z(-.12),X(.85),Z(.57),1.67,{body:'#e1a288',pane:3});
      for(const x of [X(-.28),X(.27)]){
        roofRidge(x,h+.15,Z(-.11),X(.40),Z(.62),.59,'#87535e');
        box(cream,x,.36,Z(.20),.33,.49,.22);
        plant(x,Z(.33));
      }
      break;
    }
    case 'courtyard': {
      const h=shell(0,Z(-.26),X(.80),Z(.34),1.24,{pane:3});
      shell(X(-.28),Z(.08),X(.31),Z(.41),.96,{body:'#c5e0d5',pane:1,entry:false});
      shell(X(.28),Z(.08),X(.31),Z(.41),1.42,{body:accent,pane:1,entry:false});
      sun(X(.26),1.89,Z(.04),.89,.62);
      for(const x of [-.49,.49])plant(x,Z(.25));
      sun(0,h+.11,Z(-.27),.83,.55);break;
    }
    case 'aFrame': {
      const h=shell(0,Z(-.13),X(.73),Z(.55),1.05,{body:'#f2c9be',pane:2});
      for(const t of [-1,1]){
        box(roof,t*X(.208),h+.49,Z(-.13),X(.60),.16,Z(.61),-t*.68);
        box(accent,t*X(.35),h+.06,Z(-.13),X(.12),.13,Z(.63),-t*.68);
      }
      cyl(glass,0,h+.52,Z(.16),.236,.236,.061,3,Math.PI/2);
      for(const x of [X(-.30),X(.30)])plant(x,Z(.27),.13,accent);
      break;
    }
    case 'apartments': {
      // Honeyroof: warm masonry, broad balconies and a planted roof terrace.
      shell(0,Z(-.11),X(.81),Z(.59),1.24,{body:'#e8bc83',pane:2});
      const z=Z(-.14), x=X(-.08), a=X(.57), b=Z(.49);
      box('#f4dfb3',x,2.67,z,a,2.82,b);
      for(let j=0;j<5;j++)towerFloor(x,z,1.52+j*.53,a,b,{bay:true,belt:j%2?roof:accent});
      box(roof,x,4.13,z,a*1.10,.16,b*1.12);
      box(cream,x,4.29,z,a*1.07,.16,b*1.10);
      const xx=x-X(.06), zz=z-Z(.09), aa=X(.38), bb=Z(.26);
      box('#efbf83',xx,4.72,zz,aa,.76,bb);
      towerFloor(xx,zz,4.75,aa,bb,{pods:2,belt:roof});
      box(accent,xx,5.15,zz,aa*1.14,.18,bb*1.19);
      sun(xx,5.33,zz,.93,.51);
      for(const off of [-.20,.08])plant(x+X(off),z+Z(.245),4.37);
      plant(X(.32),Z(.29));bench(X(-.27),Z(.33));
      break;
    }
    case 'fountain':
    case 'refill':
    case 'spring': {
      const r=Math.min(w,d)*.30, x=shape==='refill'?-r*.21:0;
      cyl(roof,x,.22,0,r,r*.85,.27,shape==='spring'?12:8);
      cyl(glass,x,.372,0,r*.83,r*.83,.034,12);
      if(shape==='fountain'){
        cyl(cream,x,.62,0,.18,.23,.56,8);
        cyl(accent,x,.92,0,.32,.18,.11,10);
        orb(reflect,x,1.05,0,.077,.15,.077);
      }else if(shape==='refill'){
        tank(X(.22),Z(-.17),.30,1.37,glass);
        pipe(cream,[X(.22),.91,Z(-.17)],[x,.91,0],.046);
        meter(X(.23),.84,Z(.04));
      }else{
        pavilion(Z(-.02),X(.82),Z(.74),1.30,'curved');
        cyl(cream,x,.51,0,.13,.23,.30);
        orb(glass,x,.67,0,.16,.069,.16);
      }
      break;
    }
    case 'lamp':
      cyl(roof,0,.87,0,.057,.12,1.62,8);
      pipe(roof,[0,1.62,0],[0,1.85,.32],.053);
      box(accent,0,1.856,.37,.36,.12,.44);
      box('#ffe5a0',0,1.782,.38,.29,.048,.33);
      sun(-.23,1.76,-.08,.35,.43);break;
    case 'wind': {
      shed(0,Z(-.14),X(.69),Z(.53),1.02);
      const x=X(-.16), z=Z(-.27);
      cyl(cream,x,1.89,z,.11,.21,3.55);
      cyl(roof,x,3.42,z+.09,.14,.17,.63,10,Math.PI/2);
      for(let i=0;i<3;i++){
        const a=(i*2*Math.PI/3)-.12;
        const lx=Math.cos(a)*.78,ly=Math.sin(a)*.78;
        box(i===0?accent:cream,x+lx,3.42+ly,z+.44,1.52,.175,.074,a);
      }
      cyl(gold,x,3.42,z+.48,.18,.18,.12,12,Math.PI/2);
      crate(X(.29),Z(.21));break;
    }
    case 'roller': {
      shed(X(-.10),Z(-.11),X(.68),Z(.58),1.48);
      const x=X(.29),z=Z(-.14);
      tank(x,z,.37,1.78);
      pipe(cream,[x,1.85,z],[X(-.04),2.06,z],.085);
      for(const off of [-.24,0,.24])box(roof,X(-.19),1.91,Z(-.13)+off,.61,.10,.13);
      cyl(accent,X(-.22),.27,Z(.31),.16,.21,.26);
      crate(X(.30),Z(.31));break;
    }
    case 'silos': {
      for(const [i,x] of [X(-.22),X(.22)].entries()){
        tank(x,Z(-.20),X(.18),2.14+i*.31,i?cream:accent);
        for(let j=0;j<4;j++)box(trim,x,.55+j*.38,Z(-.20)+X(.18)+.09,.32,.045,.04);
      }
      pipe(roof,[X(-.22),2.61,Z(-.21)],[X(.22),2.91,Z(-.21)],.085);
      shed(0,Z(.21),X(.58),Z(.27),.83);
      break;
    }
    case 'pasture': {
      for(const side of [-1,1]){
        for(const y of [.24,.46]){
          box(cream,X(side*.46),y,0,.065,.07,Z(.89));
          box(cream,X(side*.32),y,Z(.43),X(.26),.07,.066);
        }
        for(const z of [-.43,-.14,.14,.43])box(roof,X(side*.46),.29,Z(z),.105,.55,.105);
      }
      for(const y of [.24,.46])box(cream,0,y,Z(-.44),X(.92),.07,.067);
      pavilion(Z(-.29),X(.81),Z(.26),1.18,'curved');
      box(wood,X(-.33),.18,Z(-.18),.71,.22,.42);
      box(glass,X(-.33),.302,Z(-.18),.59,.036,.31);
      break;
    }
    case 'arcade':
      pavilion(Z(-.14),X(.83),Z(.53),1.70,'curved');
      for(let i=-1;i<=1;i++){
        const x=X(i*.25);
        box(i%2?roof:accent,x,.61,Z(-.16),X(.18),1.0,.49);
        box(trim,x,.89,Z(-.16)+.26,X(.14),.32,.045);
        box(i===0?gold:glass,x,.89,Z(-.16)+.287,X(.115),.24,.024);
        orb(coral,x,.57,Z(-.16)+.34,.046,.049,.046);
      }
      sign(0,1.89,Z(.17),'play');break;
    case 'festival': {
      pavilion(Z(-.10),X(.91),Z(.73),1.52,'ridge');
      for(const s of [-1,1]){
        pipe(cream,[X(s*.44),.20,Z(.22)],[X(s*.44),1.58,Z(-.37)],.035);
        for(let j=0;j<4;j++)orb([accent,gold,glass,cream][j],X(s*.44),1.34+j*.06,Z(-.29+j*.13),.057,.057,.057);
        bench(X(s*.25),Z(-.21));
      }
      cyl(roof,0,.19,Z(-.16),.85,.85,.19,10);
      break;
    }
    case 'lodge': {
      const h=shell(0,Z(-.12),X(.77),Z(.56),1.62,{pane:3});
      roofRidge(0,h+.14,Z(-.12),X(.84),Z(.63));
      pavilion(Z(.26),X(.66),Z(.30),1.12);
      for(const x of [X(-.28),X(.28)]){bench(x,Z(.34));orb(gold,x,1.16,Z(.36),.095,.10,.08);}
      break;
    }
    case 'cinema': {
      shell(0,Z(-.16),X(.83),Z(.57),1.92,{body:'#edc3bf',pane:2});
      box(roof,0,1.67,Z(.18),X(.84),.28,.46);
      box(accent,0,1.78,Z(.18)+.24,X(.76),.13,.045);
      for(let i=-4;i<=4;i++)orb(gold,i*X(.08),1.69,Z(.18)+.274,.043,.046,.026);
      sign(0,2.15,Z(.14),'play');break;
    }
    case 'amphitheatre':
      for(let j=0;j<3;j++){
        const z=Z(.17+j*.094), y=.19+j*.078;
        for(const s of [-1,1])box(j%2?accent:cream,X(s*.24),y,z,X(.33),.15,.30,s*.10);
      }
      const stage=cyl(roof,0,.21,Z(-.20),X(.31),X(.34),.22,10);
      stage.scale.z=.76;
      for(const x of [X(-.29),X(.29)])box(accent,x,.81,Z(-.31),.115,1.33,.115);
      box(roof,0,1.47,Z(-.3),X(.69),.15,.43);
      break;
    case 'observatory': {
      const r=X(.30),z=Z(-.16);
      cyl(cream,0,.92,z,r,r*1.07,1.57,12);
      cyl(roof,0,1.74,z,r*1.05,r*1.05,.18,12);
      orb(accent,0,1.83,z,r*.97,r*.64,r*.97);
      box(trim,.11,2.23,z,.23,.085,r*1.86);
      pipe(glass,[.11,2.12,z],[.30,2.95,z+.29],.14);
      door(0,z+r*.98);
      solar(X(.286),.38,Z(.25),.77,.53);break;
    }
    case 'library': {
      const h=shell(0,Z(-.20),X(.83),Z(.46),1.36,{pane:3});
      box(roof,0,h+.064,Z(.04),X(.82),.13,Z(.27));
      for(const x of [X(-.29),X(.30)]){bench(x,Z(.27));plant(x,Z(.36));}
      for(const s of [-1,1])box(s===1?glass:accent,s*.25,h+.14,Z(-.21),.44,.15,.42,s*.19);
      break;
    }
    case 'archive': {
      const h=shell(0,Z(-.17),X(.80),Z(.54),1.62,{body:'#ead4be',pane:4});
      for(let i=-2;i<=2;i++){
        const x=X(i*.145);
        box(i%2?roof:accent,x,h-.39,Z(.13),.11,1.18,.14);
      }
      box(glass,0,h-.33,Z(.21),X(.60),.16,.062);
      box(cream,0,h+.09,Z(-.10),X(.55),.09,Z(.29));
      break;
    }
    case 'survey': {
      // The leanest silhouette: octagonal observation decks and a survey dish.
      shell(0,Z(.02),X(.76),Z(.52),1.14,{pane:2});
      const z=Z(-.16), r=X(.185);
      cyl('#e4e1cb',0,2.81,z,r*.88,r,3.33,8);
      for(let j=0;j<5;j++){
        cyl(j%2?accent:roof,0,1.55+j*.54,z,r*.98,r*.98,.13,8);
        box(glass,0,1.80+j*.54,z+r*.855,r*.59,.23,.045);
      }
      cyl(roof,0,4.49,z,r*1.62,r*.89,.30,10);
      cyl(glass,0,4.88,z,r*1.60,r*1.57,.49,10);
      for(let j=0;j<10;j++){
        const a=2*Math.PI*j/10;
        box(cream,Math.sin(a)*r*1.55,4.88,z+Math.cos(a)*r*1.55,.063,.49,.063);
      }
      cyl(cream,0,5.21,z,r*1.70,r*1.70,.17,10);
      cyl(roof,0,5.36,z,r*1.17,r*1.72,.13,10);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2+.78;
        pipe(accent,[Math.sin(a)*r*.72,3.80,z+Math.cos(a)*r*.72],
          [Math.sin(a)*r*1.37,4.52,z+Math.cos(a)*r*1.37],.049);
      }
      pipe(trim,[0,5.43,z],[.12,5.91,z],.075);
      cyl(accent,.13,5.91,z,r*.67,r*.40,.145,12,.33,.38);
      pipe(roof,[.13,5.95,z],[.005,6.35,z+.14],.034);
      orb(gold,.005,6.35,z+.14,.087,.088,.09);
      sign(0,1.49,Z(.28),'dots');
      break;
    }
    case 'produce':
      pavilion(Z(-.12),X(.90),Z(.63),1.45,'curved');
      for(const x of [X(-.29),X(.28)]){
        box(cream,x,.39,Z(.01),X(.23),.48,.67);
        for(let j=0;j<4;j++)orb(j%2?coral:leaf,x+(j%2-.5)*.27,.71,Z(.01)+(Math.floor(j/2)-.5)*.27,.143,.125,.143);
        crate(x,Z(-.30));
      }
      break;
    case 'transit': {
      // Coppercross: two stepped glass volumes above the old public concourse.
      shell(0,Z(-.19),X(.83),Z(.51),1.36,{body:'#ddd7b8',pane:4});
      pavilion(Z(.19),X(.86),Z(.40),1.23,'flat');
      const z=Z(-.22), x=X(-.14), a=X(.46), b=Z(.42);
      box('#67949e',x,3.03,z,a,3.27,b);
      for(let j=0;j<6;j++)towerFloor(x,z,1.73+j*.49,a,b,{pods:2,belt:j%2?roof:cream,facade:'#87c8ce'});
      box(cream,x,4.72,z,a*1.10,.14,b*1.12);
      box(roof,x,4.85,z,a*.92,.15,b*.93);
      sun(x,5.02,z,1.19,.73);
      const xx=X(.22), zz=Z(-.18), aa=X(.28), bb=Z(.35);
      box('#aacbc5',xx,2.35,zz,aa,1.91,bb);
      for(let j=0;j<4;j++)towerFloor(xx,zz,1.66+j*.46,aa,bb,{pods:2,belt:roof});
      box(accent,xx,3.38,zz,aa*1.12,.14,bb*1.11);
      cyl(roof,0,1.62,Z(.39),.268,.268,.10,12,Math.PI/2);
      cyl(cream,0,1.62,Z(.45),.214,.214,.04,12,Math.PI/2);
      box(trim,-.025,1.65,Z(.455)+.045,.036,.171,.02,-.50);
      box(trim,.054,1.60,Z(.455)+.045,.131,.032,.022,-.34);
      for(const x of [X(-.30),X(.30)])bench(x,Z(.24));
      meter(X(.29),.86,Z(.27));
      break;
    }
    case 'scale':
      shell(X(-.19),Z(-.19),X(.47),Z(.52),1.18,{body:accent,pane:2});
      box(trim,X(.23),.16,Z(.10),X(.36),.17,Z(.54));
      for(let i=0;i<6;i++)box(i%2?gold:accent,X(.23),.257,Z(-.12+i*.085),X(.335),.025,.040);
      meter(X(.37),.82,Z(-.28));ramps(X(.23),Z(.37),1.15);break;
    case 'exchange':
      pavilion(Z(-.15),X(.88),Z(.58),1.68,'flat');
      for(const side of [-1,1]){
        box(roof,X(side*.30),.47,Z(-.19),X(.23),.65,.87);
        box(accent,X(side*.30),.84,Z(-.19),X(.25),.11,.93);
        crate(X(side*.30),Z(.25),.13,side<0?glass:wood);
      }
      for(let j=-2;j<=2;j++)sign(X(j*.15),1.70,Z(.20),'dots');
      break;
    case 'ranger': {
      const h=shell(0,Z(-.14),X(.80),Z(.55),1.28,{body:'#d6dec4',pane:2});
      roofRidge(0,h+.16,Z(-.14),X(.86),Z(.60),.48);
      box(wood,X(-.33),.55,Z(.29),.49,.79,.12);
      box(leaf,X(-.33),.61,Z(.29)+.073,.39,.58,.023);
      for(const x of [X(.27),X(-.14)])plant(x,Z(.32));
      break;
    }
    case 'livingArch':
      for(const side of [-1,1]){
        const x=X(side*.32);
        box(roof,x,.92,0,.15,1.60,.38);
        for(let j=0;j<4;j++)orb(j%2?leaf:darkLeaf,x+side*.06,.44+j*.27,.25,.17,.21,.16);
        plant(X(side*.41),Z(.25));
      }
      for(let j=0;j<7;j++){
        const a=Math.PI*j/6,x=Math.cos(a)*X(.33);
        orb(j%2?accent:leaf,x,1.67+Math.sin(a)*.54,0,.26,.18,.23);
      }
      break;
    case 'orchard':
      for(const x of [X(-.40),X(.40)])for(const z of [Z(-.34),Z(.10),Z(.34)]){
        box(cream,x,.16,z,.56,.12,.53);
        for(const [i,c] of [gold,coral,accent].entries()){
          const dx=(i-1)*.15;
          box(leaf,x+dx,.31,z,.034,.23,.032);
          orb(c,x+dx,.44,z,.087,.074,.08);
        }
      }
      for(const x of [X(-.20),X(.20)])box(stone,x,.088,Z(-.34),.48,.13,.51);
      break;
    case 'pharmacy': {
      const h=shell(0,Z(-.16),X(.79),Z(.51),1.42,{pane:3});
      box(roof,0,1.11,Z(.15),X(.82),.126,.48,0,.17);
      cross(0,h-.30,Z(.16));plant(X(-.32),Z(.32));plant(X(.32),Z(.32));
      break;
    }
    case 'sensory':
      for(const s of [-1,1]){
        const x=X(s*.31);
        bench(x,Z(.12));
        for(const y of [.44,.79])box(roof,x,y,Z(-.19),X(.26),.04,.058);
        for(const z of [Z(-.32),Z(.31)])plant(x,z,.13,z<0?accent:leaf);
      }
      for(let i=0;i<5;i++)cyl(i%2?cream:accent,0,.125,Z(-.30+i*.15),.23,.25,.069,8);
      break;
    case 'urgent':
      shell(0,Z(-.17),X(.78),Z(.57),1.51,{body:'#f0d2bd',pane:3});
      pavilion(Z(.18),X(.67),Z(.39),1.23);
      cross(0,1.40,Z(.38));ramps(0,Z(.31),1.14);
      break;
    case 'rehab': {
      const h=shell(0,Z(-.24),X(.82),Z(.43),1.49,{pane:4});
      shell(X(.25),Z(.037),X(.32),Z(.28),1.16,{body:accent,pane:1,entry:false});
      sun(X(.20),h+.09,Z(-.26),1.1,.62);
      for(const x of [X(-.30),X(.30)]){bench(x,Z(.28));plant(x,Z(.40));}
      for(const x of [-.42,.42]){
        pipe(roof,[x,.44,Z(.06)],[x,.44,Z(.34)],.034);
        for(const z of [Z(.08),Z(.32)])box(roof,x,.25,z,.05,.43,.05);
      }
      break;
    }
  }
  return true;
}
