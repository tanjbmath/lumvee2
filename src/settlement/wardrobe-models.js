import * as THREE from 'three';
import {prepareAsset} from '../view/models.js';

// Original low-poly wardrobe pieces assembled on the existing citizen rig.
// Keep one local material per color and mark owned meshes for disposal.
function kit(name) {
  const group=new THREE.Group(), materials=new Map();
  group.name=name;
  function place(geometry,color,x,y,z) {
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({
      color,roughness:.8,metalness:.03,side:THREE.DoubleSide,
    }));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.position.set(x,y,z);
    mesh.userData.avatarGeometry=mesh.userData.avatarMaterial=true;
    mesh.castShadow=true;
    group.add(mesh);
    return mesh;
  }
  function ball(color,x,y,z,sx,sy,sz) {
    const mesh=place(new THREE.SphereGeometry(1,16,10),color,x,y,z);
    mesh.scale.set(sx,sy,sz);
    return mesh;
  }
  const ring=(color,x,y,z,r,h,top=r)=>place(new THREE.CylinderGeometry(top,r,h,24),color,x,y,z);
  const box=(color,x,y,z,w,h,d)=>place(new THREE.BoxGeometry(w,h,d),color,x,y,z);
  const donut=(color,x,y,z,r,t)=>place(new THREE.TorusGeometry(r,t,8,22),color,x,y,z);
  const lathe=(color,pts,x=0,y=0,z=0)=>place(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),24),color,x,y,z);
  return {group,place,ball,ring,box,donut,lathe};
}

export function makeNovelHat(shape){
  if(!['mushroom','ducky','teacup','soup'].includes(shape))return null;
  const {group,ball,ring,donut,lathe}=kit('custom-wardrobe-hat');
  if(shape==='soup'){
    const copper='#b96336', bronze='#873f2a', brass='#eab66b', enamel='#24565d';
    // An upside-down cookpot with a rolled brim, enamel stripe and a wooden
    // spoon that reads clearly as the chief walks past a tiny camera.
    lathe(copper,[[0,.14],[.59,.14],[.67,.18],[.68,.30],[.64,.59],[.57,.66],[.36,.70],[0,.70]]);
    lathe(bronze,[[.60,.14],[.73,.14],[.76,.18],[.75,.25],[.67,.28],[.60,.23]]);
    lathe(enamel,[[.641,.28],[.683,.29],[.676,.38],[.636,.38]]);
    lathe(brass,[[.634,.58],[.644,.60],[.610,.657],[.585,.665]]);
    for(const x of [-.685,.685]){
      const handle=donut(bronze,x,.44,.015,.17,.045);
      handle.rotation.y=Math.PI/2;
      handle.scale.y=.79;
      ball(brass,x,.43,.147,.075,.073,.057);
    }
    const spoon=ring('#905636',.275,.63,.31,.042,.82,.046);
    spoon.rotation.z=-.50;
    const bowl=ball('#d9a267',.49,1.02,.31,.155,.225,.075);bowl.rotation.z=-.50;
    const inner=ball('#e7b879',.491,1.023,.364,.110,.164,.035);inner.rotation.z=-.50;
    for(const a of [-.52,0,.52]){
      ball(brass,Math.sin(a)*.674,.338,Math.cos(a)*.674,.040,.041,.030);
    }
    group.rotation.z=-.12;
  }else if(shape==='mushroom'){
    ring('#d9b893',0,.01,0,.58,.27,.54);
    const cap='#af435b', edge='#78324e';
    lathe(edge,[[0,.12],[.51,.12],[.77,.16],[.87,.25],[.83,.34],[0,.34]]);
    lathe(cap,[[0,.27],[.84,.27],[.84,.39],[.74,.55],[.52,.69],[.26,.75],[0,.76]]);
    const contour=[[0,.76],[.26,.75],[.52,.69],[.74,.55],[.84,.39]];
    for(const [angle,r,size] of [[-.72,.66,.107],[.64,.65,.13],[.02,.37,.11],[2.0,.50,.10],[-2.17,.64,.13],[3.2,.67,.112],[1.72,.76,.09]]){
      const j=contour.findIndex(([edge])=>edge>=r);
      const [[min,lo],[max,hi]]=[contour[j-1],contour[j]];
      const slope=(hi-lo)/(max-min);
      const x=Math.sin(angle),z=Math.cos(angle);
      const y=lo+(r-min)*slope;
      const normal=new THREE.Vector3(-slope*x,1,-slope*z).normalize();
      const spot=ball('#f8e7b9',r*x+normal.x*.023,y+normal.y*.023,r*z+normal.z*.023,size,.031,size*.88);
      spot.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
    }
  }else if(shape==='ducky'){
    ball('#e88728',0,.13,0,.72,.22,.61);
    ball('#ffd254',0,.31,.01,.64,.38,.58);
    ball('#ffde75',0,.48,.38,.32,.34,.31);
    const bill=ball('#eb822a',0,.37,.67,.30,.11,.27);bill.rotation.x=.1;
    ball('#a75525',0,.325,.76,.21,.019,.15);
    for(const x of [-.18,.18]){
      ball('#624032',x,.54,.586,.053,.065,.033);
      ball('#fff6d2',x-.015,.563,.612,.018,.020,.010);
      const wing=ball('#f5a733',x>0?.52:-.52,.27,-.05,.125,.13,.32);
      wing.rotation.y=x>0?.19:-.19;
    }
    const tail=ball('#f4aa35',0,.36,-.46,.24,.16,.27);tail.rotation.x=-.4;
  }else{
    ring('#408e87',0,.04,0,.69,.18,.74);
    ring('#f3ce7d',0,.13,0,.70,.035,.71);
    lathe('#f2e4bd',[[0,.15],[.37,.15],[.43,.26],[.54,.49],[.59,.71],[.58,.76],[.51,.76],[.49,.63],[.44,.46],[.33,.25],[0,.25]]);
    ring('#935934',0,.60,0,.485,.024,.49);
    donut('#4b8d87',0,.713,0,.555,.024).rotation.x=Math.PI/2;
    donut('#f1dfb8',.61,.45,0,.235,.066).scale.y=1.08;
    const teaBag=boxTeaTag();
    teaBag.rotation.z=-.14;
    function boxTeaTag(){
      const tag=ball('#dd9e43',.28,.41,.514,.09,.125,.024);
      ball('#6b8b56',.28,.42,.539,.043,.057,.013);
      ball('#edcb88',.255,.60,.552,.012,.13,.012).rotation.z=.12;
      return tag;
    }
  }
  return group;
}

export function makeFieldApron(){
  const {group,box,ball,place}=kit('field-apron');
  const cloth=new THREE.Shape();
  cloth.moveTo(-.108,.183);cloth.quadraticCurveTo(0,.161,.108,.183);
  cloth.lineTo(.16,.018);cloth.quadraticCurveTo(.182,-.04,.187,-.218);
  cloth.quadraticCurveTo(.048,-.257,-.187,-.218);
  cloth.quadraticCurveTo(-.182,-.05,-.16,.018);
  cloth.closePath();
  place(new THREE.ExtrudeGeometry(cloth,{depth:.027,steps:1,bevelEnabled:true,
    bevelThickness:.008,bevelSize:.010,bevelSegments:1,curveSegments:5}),'#aa743f',0,0,.013);
  const belt=box('#6f5035',0,.008,.043,.378,.028,.021);
  belt.rotation.z=.018;
  const pocket=box('#cc9657',-.064,-.110,.046,.153,.105,.029);
  pocket.rotation.z=.05;
  box('#e3b47a',-.065,-.058,.064,.16,.019,.013).rotation.z=.05;
  for(const x of [-.082,.082]){
    box('#a56f42',x,.22,-.016,.039,.175,.030).rotation.x=-.31;
    ball('#e8c386',x,.126,.052,.017,.017,.011);
  }
  return group;
}

export function makeLantern(){
  const {group,box,ring,donut}=kit('waylamp');
  ring('#694a38',0,.05,0,.277,.10,.25);
  ring('#dca761',0,.123,0,.253,.045,.253);
  const glass=box('#f2ba50',0,.36,0,.39,.43,.39);glass.material.emissive.set('#cc7730');glass.material.emissiveIntensity=.22;
  for(const x of [-.194,.194])for(const z of [-.194,.194])box('#5b5042',x,.36,z,.051,.48,.051);
  ring('#6a6253',0,.605,0,.31,.11,.22);
  ring('#8d7651',0,.675,0,.216,.095,.113);
  donut('#736453',0,.817,0,.146,.035);
  for(const x of [-.118,.118])box('#655a48',x,.711,0,.041,.102,.06);
  return prepareAsset({scene:group});
}
