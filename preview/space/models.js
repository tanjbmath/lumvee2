import * as THREE from 'three';
import { buildings } from '../../src/settlement/definitions.js';
import { supportSites, drawSpaceSupport } from './support.js';
import { bakeModernArt } from '../../src/settlement/modern-art/batch.js';

export const flagships=Object.freeze({
  school:{sector:'education',name:'Owlcrest Sky Observatory',purpose:'Track the Moon, shadows and changing night skies.'},
  cabin:{sector:'residential',name:'Hearthside Habitat Court',purpose:'Build homes that reuse heat and water.'},
  nursery:{sector:'environment',name:'Fernbank Water Loop',purpose:'Collect, clean and reuse the town’s water.'},
  workshop:{sector:'industry',name:'Timberworks Rover Workshop',purpose:'Assemble and test a little survey rover.'},
  field:{sector:'agriculture',name:'Sunmeadow Grow Arches',purpose:'Compare water use as crops grow under cover.'},
  tradeStall:{sector:'commerce',name:'Coppercross Cargo Port',purpose:'Sort cargo and balance loads before dispatch.'},
  clinic:{sector:'healthcare',name:'Willowrest Care Pavilion',purpose:'Prototype comfortable care spaces and adaptive equipment.'},
  camp:{sector:'entertainment',name:'Lantern Green Star Garden',purpose:'Make patterns with light and discover constellations.'},
});
const c={cream:'#f0e9cf',pearl:'#e6e9de',ink:'#324857',rim:'#738c8a',blue:'#426d8d',
  sea:'#72b5ac',green:'#85b18f',amber:'#f2b776',coral:'#d87e60',yellow:'#f0cf80',leaf:'#6d9f77'};

export const spaceSites=Object.freeze({...flagships,...Object.fromEntries(Object.entries(supportSites).map(([kind,[sector,name,purpose]])=>[kind,{sector,name,purpose}]))});

function kit(parent){
  const mats=new Map();
  function m(g,color,x,y,z){
    if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.76}));
    const item=new THREE.Mesh(g,mats.get(color));item.position.set(x,y,z);parent.add(item);return item;
  }
  function bevel(x,y,z,w,h,d,color,r=.13){
    r=Math.min(w/4,d/4,r);
    const l=-w/2,b=-d/2,R=w/2,t=d/2;
    const s=new THREE.Shape();
    s.moveTo(l+r,b);s.lineTo(R-r,b);s.quadraticCurveTo(R,b,R,b+r);s.lineTo(R,t-r);s.quadraticCurveTo(R,t,R-r,t);
    s.lineTo(l+r,t);s.quadraticCurveTo(l,t,l,t-r);s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);
    const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:3});
    g.rotateX(-Math.PI/2);g.translate(0,-h/2,0);
    return m(g,color,x,y,z);
  }
  const box=(x,y,z,w,h,d,color)=>m(new THREE.BoxGeometry(w,h,d),color,x,y,z);
  const round=(x,y,z,r,h,color,top=r,sides=20)=>m(new THREE.CylinderGeometry(top,r,h,sides),color,x,y,z);
  const dome=(x,y,z,r,h,color)=>{const g=new THREE.SphereGeometry(r,22,10,0,Math.PI*2,0,Math.PI/2);g.scale(1,h/r,1);return m(g,color,x,y,z);};
  const ball=(x,y,z,r,color)=>m(new THREE.SphereGeometry(r,12,9),color,x,y,z);
  const arc=(x,y,z,r,t,color,portion=Math.PI*2)=>m(new THREE.TorusGeometry(r,t,6,26,portion),color,x,y,z);
  const horizontal=(...args)=>{const a=arc(...args);a.rotation.x=Math.PI/2;return a;};
  function bar(a,b,r,color){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),axis=B.clone().sub(A),p=A.clone().add(B).multiplyScalar(.5);
    const beam=round(p.x,p.y,p.z,r,axis.length(),color,r,9);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());return beam;
  }
  return {m,bevel,box,round,dome,ball,arc,horizontal,bar};
}

function solar(k,x,y,z,w=1.65,poleLength=.70){
  k.round(x,y-poleLength/2,z,.12,poleLength,c.rim);k.bevel(x,y,z,w,.12,.87,c.ink,.10);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)k.bevel(x+(i-1.5)*w*.225,y+.075,z+(j-.5)*.38,w*.206,.036,.33,i%2?c.blue:'#5984a1');
}
function planter(k,x,z){
  k.bevel(x,.35,z,.89,.22,.58,c.cream,.17);
  for(let i=0;i<4;i++)k.ball(x+(i-1.5)*.17,.56+(i%2)*.07,z,.16,i%2?c.leaf:c.green);
}
function windows(k,x,z,y,n,spread,color=c.blue){
  for(let i=0;i<n;i++)k.bevel(x+(i-(n-1)/2)*spread,y,z,.36,.34,.08,color,.06);
}

function observatory(k,model,animated){
  k.round(0,.69,-.35,1.72,.89,c.cream);k.round(0,1.23,-.35,1.67,.25,c.ink);
  k.dome(0,1.35,-.35,1.60,1.46,c.blue);
  for(const a of [-.65,.65]){
    const stripe=k.arc(0,1.35,-.35,1.595,.038,c.pearl,Math.PI);
    stripe.rotation.set(0,a,0);
  }
  k.bevel(0,.61,1.42,1.42,.68,.77,c.pearl,.24);k.bevel(0,.57,1.83,.58,.59,.10,c.ink,.14);
  // A low entrance terrace meets the observatory door, not the whole plot.
  k.bevel(0,.31,2.02,1.62,.10,.78,c.rim);
  k.bevel(0,.286,2.46,1.34,.045,.23,c.pearl);
  k.round(.86,2.45,-.85,.21,.30,c.ink);
  const swivel=new THREE.Group();swivel.position.set(.86,2.61,-.85);model.add(swivel);
  const s=kit(swivel);
  s.bar([0,0,0],[0,.43,.11],.10,c.cream);
  const dish=s.dome(0,.46,.11,.55,.24,c.cream);dish.rotation.x=1.09;
  s.bar([0,.48,.14],[0,.77,.62],.04,c.ink);s.ball(0,.77,.62,.09,c.amber);
  solar(k,-1.88,.75,-1.53,1.18,.49);planter(k,-1.66,1.81);planter(k,1.66,1.81);
  animated.push([swivel,.24]);
}
function habitat(k){
  for(const [x,z,h] of [[-.92,-.55,2.95],[.84,-.8,2.30],[.22,.93,1.47]]){
    k.bevel(x,(h+.26)/2,z,1.68,h-.26,1.55,c.pearl,.35);
    for(let y=.69;y<h-.10;y+=.53){k.bevel(x,y+.23,z,1.73,.06,1.60,c.sea,.22);windows(k,x,z+.78,y,3,.43);}
    k.bevel(x,h+.05,z,1.76,.18,1.61,c.ink,.26);k.bevel(x,h+.17,z,1.58,.15,1.42,c.leaf,.26);
    for(const dx of [-.43,.37])k.ball(x+dx,h+.41,z-.18,.26,c.green);
  }
  for(const x of [-1.63,1.69])planter(k,x,1.83);
  k.bevel(.21,.50,1.74,.64,.49,.08,c.blue);
}
function waterLoop(k){
  for(const [x,z,r] of [[-1.03,-.46,.96],[.95,.06,1.04]]){
    k.round(x,.55,z,r,.53,c.pearl);k.round(x,.85,z,r,.11,c.ink);
    k.dome(x,.91,z,r*.94,r*.89,c.sea);
    for(const [a,y] of [[0,1.23],[1.57,1.23]]){
      const hoop=k.arc(x,.92,z,r*.95,.04,c.cream,Math.PI);hoop.rotation.y=a;hoop.scale.y=.93;
    }
    k.horizontal(x,1.03,z,r*.91,.035,c.cream);
  }
  for(const x of [-1.64,0,1.62]){
    k.bevel(x,.43,1.72,1.40,.32,.66,c.pearl,.20);
    k.bevel(x,.613,1.72,1.20,.035,.49,'#67b9b5',.19);
  }
  k.bar([-1.06,.72,.48],[-1.06,.72,1.38],.10,c.blue);
  k.bar([.95,.72,1.07],[.95,.72,1.40],.10,c.blue);
}
function roverWorkshop(k){
  k.bevel(0,1.14,-.68,4.23,1.79,2.91,c.pearl,.36);
  k.bevel(0,2.09,-.72,4.29,.22,3.01,c.coral,.31);
  k.bevel(0,.97,.82,2.28,1.38,.10,c.ink,.19);
  for(let i=0;i<6;i++)k.bevel(0,.43+i*.19,.887,2.15,.035,.045,c.blue);
  for(const x of [-1.57,1.57]){k.bevel(x,.99,.855,.45,.73,.14,c.sea);solar(k,x,2.33,-.71,1.56);}
  k.bevel(0,.30,1.62,2.70,.12,1.25,c.rim);
  k.bevel(.2,.51,1.72,.88,.28,.77,c.amber);
  for(const x of [-.27,.67])for(const z of [1.47,1.98]){const w=k.round(x,.45,z,.155,.12,c.ink);w.rotation.z=Math.PI/2;}
  k.bevel(.2,.73,1.68,.50,.18,.45,c.pearl);k.round(.25,.90,1.7,.042,.24,c.ink);k.ball(.25,1.04,1.7,.07,c.sea);
}
function growArches(k){
  // Keep the actual crop rows and access lane exposed.
  for(const x of [-2.49,2.49])k.bevel(x,.135,0,.39,.27,5.24,c.pearl,.12);
  for(const z of [-1.97,-.67,.73,2.1]){
    const arch=k.arc(0,.40,z,2.42,.103,c.pearl,Math.PI);arch.scale.y=.64;
    for(const x of [-2.42,2.42])k.round(x,.285,z,.12,.43,c.sea);
  }
  for(const x of [-1.94,1.94]){
    k.bar([x,.97,-2],[x,.97,2.11],.066,c.ink);
    for(let i=0;i<5;i++)k.bevel(x,1.08,-1.67+i*.80,.76,.10,.67,i%2?c.sea:c.blue).rotation.z=x>0?.37:-.37;
  }
  k.bevel(0,2.04,0,.32,.09,4.65,c.sea);
  for(const x of [-2.29,2.29])k.bevel(x,.36,2.21,.38,.15,.44,c.amber,.09);
}
function cargoPort(k){
  k.bevel(-.85,.93,-.63,2.76,1.35,2.43,c.pearl,.34);
  k.bevel(-.85,1.67,-.63,2.89,.18,2.47,c.blue,.30);
  windows(k,-.85,.607,1.19,4,.49,c.ink);
  // Keep one raised loading deck under the cargo shelter, with street-side steps.
  k.bevel(.96,.37,1.53,2.84,.24,1.45,c.rim,.13);
  k.bevel(.96,.336,2.32,1.14,.14,.22,c.pearl);
  k.bevel(.96,.294,2.49,1.24,.060,.18,c.pearl);
  for(const x of [.12,1.83])k.round(x,1.01,1.58,.14,1.07,c.ink);
  k.bevel(.97,1.53,1.59,2.82,.21,1.15,c.amber,.20);
  for(const [x,z,a] of [[.48,1.52,c.sea],[1.30,1.56,c.coral],[-1.46,1.58,c.amber]]){
    const lift=x>0?.22:0;
    k.bevel(x,.51+lift,z,.69,.48,.57,a,.09);
    for(const q of [-.24,.24])k.bevel(x+q,.53+lift,z+.29,.045,.49,.038,c.ink);
  }
  k.round(1.5,.92,-1.27,.80,1.35,c.pearl);k.dome(1.5,1.60,-1.27,.81,.55,c.sea);
  k.round(1.5,2.25,-1.27,.06,.25,c.ink);k.ball(1.5,2.43,-1.27,.10,c.amber);
}
function care(k){
  k.bevel(0,1.03,-.47,3.88,1.55,2.96,c.pearl,.43);
  for(const x of [-1.15,1.15])k.dome(x,1.76,-.68,1.08,.52,c.sea);
  k.bevel(0,1.85,-.67,3.77,.12,2.30,c.sea,.40);
  k.bevel(0,1.06,1.19,2.27,1.59,.79,c.cream,.25);k.bevel(0,.68,1.60,.83,.83,.09,c.ink,.18);
  k.bevel(0,1.22,1.65,.54,.15,.065,c.sea);
  k.bevel(0,1.22,1.66,.15,.54,.065,c.sea);
  for(const x of [-1.53,1.53]){windows(k,x,1.02,.95,2,.44);planter(k,x,1.94);}
}
function garden(k,model,animated){
  // The rotating sculpture stands in a basin; the garden is otherwise open ground.
  k.round(0,.39,-.46,1.89,.22,c.pearl);
  k.horizontal(0,.55,-.46,1.49,.065,c.blue);
  k.round(0,.77,-.50,.29,.63,c.ink);
  const star=new THREE.Group();star.position.set(0,1.27,-.48);model.add(star);
  const s=kit(star);
  s.horizontal(0,0,0,.69,.040,c.amber);
  s.arc(0,.20,0,.50,.045,c.cream).rotation.z=.78;
  const shape=new THREE.Shape();for(let j=0;j<10;j++){const a=j*Math.PI/5,r=j%2?.22:.50;const x=Math.sin(a)*r,y=Math.cos(a)*r;j?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();
  s.m(new THREE.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:1}),c.yellow,0,.22,0);
  animated.push([star,.42]);
  for(const x of [-1.75,1.75]){
    planter(k,x,-1.98);
    k.bevel(x,.39,1.31,1.35,.21,.41,c.coral,.16);
    k.round(x,.73,.47,.053,.87,c.ink);k.ball(x,1.22,.47,.16,c.amber);
  }
  k.bevel(0,.37,1.89,1.17,.16,.87,c.blue,.22);
}

const models={school:observatory,cabin:habitat,nursery:waterLoop,workshop:roverWorkshop,field:growArches,tradeStall:cargoPort,clinic:care,camp:garden};

export function installSpaceBuilding(pose,group){
  if(!Object.hasOwn(spaceSites,pose.kind)||spaceSites[pose.kind].sector!==pose.sector)return null;
  const spec=buildings[pose.kind], root=new THREE.Group(), staticModel=new THREE.Group(), animations=[];
  root.name=spaceSites[pose.kind].name;
  // The kit was authored at a .26 floor datum. Lower it into the terrain
  // rather than putting each building on a full-plot pedestal. The open
  // growing arches already use terrain level.
  root.position.y = pose.kind==='field'?0:-.28*Math.min(spec.width,spec.depth)/5.15;
  root.scale.set(spec.width/6,Math.min(spec.width,spec.depth)/5.15,spec.depth/6);
  group.add(root);
  const parts=kit(staticModel);
  if(Object.hasOwn(models,pose.kind))models[pose.kind](parts,staticModel,animations);
  else drawSpaceSupport(pose.kind,parts,{c,solar,planter,windows});
  for(const [pivot] of animations){
    pivot.removeFromParent();
    const baked=new THREE.Group();bakeModernArt(pivot,baked);
    // The batch already bakes the pivot translation; re-center for rotation.
    baked.position.copy(pivot.position).negate();
    const axis=new THREE.Group();axis.position.copy(pivot.position);axis.add(baked);root.add(axis);
    animations.find(row=>row[0]===pivot)[0]=axis;
  }
  bakeModernArt(staticModel,root);
  return dt=>animations.forEach(([axis,speed])=>{axis.rotation.y+=Math.max(0,dt)*speed;});
}

export function installSpaceFlagship(pose,group){
  return Object.hasOwn(flagships,pose.kind)?installSpaceBuilding(pose,group):null;
}
