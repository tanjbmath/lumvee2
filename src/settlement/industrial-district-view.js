import * as THREE from 'three';
import { buildings } from './definitions.js';
import { industrialOpenSite } from './building-eras.js';
import { industrialService } from './industrial-services.js';

export const coveredSites = new Set(['bandstand','booth','market','glasshouse','gate','garden','lamp']);
const colors = {
  iron:'#3e5b54', slate:'#507476', brass:'#b5844b', cream:'#dbc197',
  wood:'#9e6747', brick:'#a46850', concrete:'#aaab8d', ground:'#7d9664',
  glass:'#a4d1b6', water:'#6cb2ae', darkWater:'#577d73',
};

function material(color, options) {
  return new THREE.MeshStandardMaterial({color,roughness:.83,...options});
}

export function installIndustrialDistrict(pose, group, object, people, structure) {
  const type = industrialOpenSite(pose);
  const {width,depth} = buildings[pose.kind];
  const palette = new Map();
  const motions = [];
  const get = color => {
    if (!palette.has(color)) palette.set(color,material(colors[color] ?? color));
    return palette.get(color);
  };
  function add(geometry,color,x,y,z,parent=group) {
    const piece = new THREE.Mesh(geometry,typeof color==='string'?get(color):color);
    piece.position.set(x,y,z);
    piece.castShadow=true;
    piece.receiveShadow=true;
    piece.userData.ownsMaterial=true;
    piece.userData.ownsGeometry=true;
    parent.add(piece);
    return piece;
  }
  const box=(color,w,h,d,x,y,z,parent)=>add(new THREE.BoxGeometry(w,h,d),color,x,y,z,parent);
  const post=(x,z,height=1.9)=> {
    add(new THREE.CylinderGeometry(.065,.086,height,8),'iron',x,height/2,z);
    add(new THREE.CylinderGeometry(.135,.135,.13,8),'cream',x,.09,z);
    add(new THREE.SphereGeometry(.092,8,6),'brass',x,height,z);
  };
  function rail(x,z,length,angle=0) {
    const panel = new THREE.Group();
    panel.position.set(x,.01,z);
    panel.rotation.y=angle;
    group.add(panel);
    box('iron',length,.047,.065,0,.58,0,panel);
    box('iron',length,.04,.065,0,.19,0,panel);
    const bars=Math.ceil(length/.34);
    for(let i=0;i<=bars;i++) box('iron',.036,.53,.036,length*(i/bars-.5),.35,0,panel);
  }
  function trimPath(w,d,x=0,z=0) {
    box('brick',w,.085,d,x,.042,z);
    box('cream',w*.92,.035,d*.87,x,.098,z);
  }

  if (type==='bandstand') {
    const radius=Math.min(width,depth)*.41;
    const roofColor=pose.kind==='festivalTent'?'#94654e':pose.kind==='storyPavilion'?'#697b63':'slate';
    add(new THREE.CylinderGeometry(radius,radius*1.05,.26,8),'brick',0,.13,0);
    add(new THREE.CylinderGeometry(radius*.97,radius*.97,.075,8),'cream',0,.295,0);
    add(new THREE.CylinderGeometry(radius*.20,radius*1.14,.68,8),roofColor,0,2.60,0);
    add(new THREE.CylinderGeometry(radius*.16,radius*1.12,.075,8),'iron',0,2.25,0);
    add(new THREE.CylinderGeometry(.16,.30,.21,8),'cream',0,2.99,0);
    add(new THREE.SphereGeometry(.126,9,6),'brass',0,3.16,0);
    for (const x of [-1,1]) for (const z of [-1,1]) post(x*radius*.63,z*radius*.65,2.24);
    rail(0,-radius*.71,radius*1.22);
    object('bench',.99,group,-radius*.53,-.52,.34);
    if (pose.kind==='festivalTent') {
      object('flagRed',2.0,group,radius+.19,-.35);
      object('flagYellow',1.8,group,-radius-.19,-.25);
    }
  }
  if (type==='market' || type==='booth' || type==='glasshouse') {
    const canopyW=width*.85, canopyD=depth*.75;
    const glass=type==='glasshouse';
    const roofColor=pose.kind==='greenMarket'?'#857d53':pose.kind==='exchange'?'#526775':type==='booth'?'#ac7755':'slate';
    trimPath(canopyW,canopyD);
    const roof = new THREE.Shape();
    roof.moveTo(-canopyW/2,0);
    roof.quadraticCurveTo(0,glass?1.34:.98,canopyW/2,0);
    roof.lineTo(canopyW/2,-.09);
    roof.quadraticCurveTo(0,glass?1.20:.84,-canopyW/2,-.09);
    roof.closePath();
    add(new THREE.ExtrudeGeometry(roof,{depth:canopyD,bevelEnabled:false,curveSegments:10}),
      glass ? material(colors.glass,{transparent:true,opacity:.70,depthWrite:false}) : roofColor,0,2.32,-canopyD/2);
    for (const x of [-1,1]) for (const z of [-1,1]) post(x*canopyW*.45,z*canopyD*.43,2.27);
    for (const z of [-canopyD*.49,0,canopyD*.49]) {
      const arc=new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-canopyW*.51,2.29,z),new THREE.Vector3(0,glass?3.65:3.30,z),new THREE.Vector3(canopyW*.51,2.29,z));
      add(new THREE.TubeGeometry(arc,12,.045,6,false),'iron',0,0,0);
    }
    if (glass) {
      for(const x of [-.72,.72]) {
        box('brick',.64,.32,canopyD*.50,x,.22,-.46);
        box('ground',.54,.055,canopyD*.46,x,.41,-.46);
        object('flowers',.53,group,x,-.36,.42);
        object('flowers',.42,group,x,-.83,.42,.45);
      }
    } else {
      box('cream',canopyW*.98,.09,.06,0,2.28,canopyD*.50);
      box('wood',canopyW*.72,.56,.52,0,.38,-canopyD*.31);
      box('cream',canopyW*.80,.075,.68,0,.69,-canopyD*.31);
      for (const x of [-.74,.75]) object(type==='booth'?'mug':'sack',.45,group,x,-canopyD*.31,.72,.15);
      object('crate',.69,group,-canopyW*.40,canopyD*.19,.12,.2);
    }
  }
  if (type==='gate' || type==='garden') {
    trimPath(width*.72,depth*.67);
    for(const x of [-width*.37,width*.37]) {
      post(x,-depth*.15,1.8);
      object('flowers',.59,group,x,.68,.10);
    }
    if (type==='gate') {
      rail(-width*.33,.0,width*.24);
      rail(width*.33,.0,width*.24);
      const arch=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-width*.37,1.7,-depth*.15),
        new THREE.Vector3(0,3.20,-depth*.15),new THREE.Vector3(width*.37,1.7,-depth*.15));
      add(new THREE.TubeGeometry(arch,15,.075,8,false),'iron',0,0,0);
    } else {
      rail(0,-depth*.32,width*.64);
      object('bench',1.40,group,0,-depth*.19,.12);
    }
  }
  if (type==='lamp') {
    const foot = add(new THREE.CylinderGeometry(.22,.26,.19,10),'brick',0,.10,0);
    post(0,0,2.05);
    add(new THREE.BoxGeometry(.38,.46,.37),material('#ffc877',{emissive:'#ffb64f',emissiveIntensity:.36}),0,2.19,0);
    add(new THREE.ConeGeometry(.32,.29,4),'iron',0,2.54,0).rotation.y=Math.PI/4;
    foot.receiveShadow = true;
  }
  if (type==='pasture') {
    rail(0,-depth/2,width);
    for (const side of [-1,1]) {
      rail(side*width/2,0,depth,Math.PI/2);
      rail(side*width*.33,depth/2,width*.32);
    }
    object('bucket',.63,group,-width*.29,depth*.32,.03);
  }
  if (type==='field' || type==='orchard') {
    const channels = type==='field'? [-.27,.27] : [0];
    for (const offset of channels) {
      const x=width*offset;
      box('darkWater',.19,.026,depth*.91,x,.052,0);
      box('brick',.06,.089,depth*.91,x-.13,.048,0);
      box('brick',.06,.089,depth*.91,x+.13,.048,0);
      const water=box('water',.12,.031,depth*.27,x,.070,0);
      box('iron',.24,.29,.28,x,.16,depth*.37);
      motions.push((_,time,worker)=>{
        const flowing=worker?.phase==='water'||worker?.phase==='tend';
        water.visible=flowing;
        if (flowing) water.position.z=(.34-(time*1.45%1)*.68)*depth;
      });
    }
  }
  if (type==='smith') {
    box('brick',.78,.32,.61,-width*.27,.16,-depth*.20);
    add(new THREE.CylinderGeometry(.18,.21,1.26,10),'iron',-width*.27,.89,-depth*.20);
    add(new THREE.CylinderGeometry(.24,.25,.10,12),'brass',-width*.27,1.54,-depth*.20);
  }

  if (structure && ['education','healthcare'].includes(pose.sector)) {
    const {min,max}=new THREE.Box3().setFromObject(structure);
    const facadeX=(min.x+max.x)*.5, front=max.z+.065;
    const height=max.y-min.y;
    const y=height*.66;
    const clinic=pose.sector==='healthcare';
    const awning=box(clinic?'slate':'cream',Math.min(1.55,(max.x-min.x)*.57),.125,.46,facadeX,height*.37,front+.10);
    awning.rotation.x=-.13;
    box('cream',1.05,.145,.43,facadeX,.075,front+.19);
    if (clinic) {
      box('cream',.54,.54,.085,facadeX,y,front);
      box('slate',.09,.32,.06,facadeX,y,front+.055);
      box('slate',.32,.09,.06,facadeX,y,front+.058);
    } else {
      add(new THREE.CylinderGeometry(.30,.30,.09,16),'brass',facadeX,y,front).rotation.x=Math.PI/2;
      add(new THREE.CylinderGeometry(.25,.25,.08,16),'cream',facadeX,y,front+.05).rotation.x=Math.PI/2;
      box('iron',.042,.17,.035,facadeX,y+.062,front+.10);
      const hand=box('iron',.13,.036,.035,facadeX+.051,y-.021,front+.105);
      hand.rotation.z=-.38;
    }
  }

  const station = industrialService(pose);
  if (station) {
    const {side,reach,spec} = station;
    const x=side,z=reach-.25;
    if (spec.type==='pump') {
      add(new THREE.CylinderGeometry(.17,.20,.65,10),'iron',x,.39,z);
      add(new THREE.CylinderGeometry(.20,.20,.10,10),'brass',x,.75,z);
      const arm=box('iron',.065,.068,.52,x,.66,z+.17);
      object('bucket',.37,group,x+.29,z+.22,.03);
      motions.push((_,time,worker)=>{arm.rotation.x=worker?.phase==='industrialService'? .32*Math.sin(time*7):-.12;});
    } else {
      box('iron',.65,.53,.43,x,.28,z);
      box('cream',.80,.085,.52,x,.57,z);
      if (spec.type==='drafting') object('openJournal',.48,group,x,z,.62,-.2);
      if (spec.type==='supplies') {
        object('crate',.39,group,x-.19,z,.63);
        object('mug',.26,group,x+.19,z,.63);
      }
      if (spec.type==='maintenance') object('mallet',.38,group,x,z,.64,.75);
      if (spec.type==='weighing') {
        const tray=box('brass',.57,.056,.39,x,.64,z);
        const freight=object('crate',.38,group,x,z,.673,.1);
        motions.push((_,time,worker)=>{
          freight.visible=worker?.phase==='industrialService'&&worker.elapsed>.6;
          tray.position.y=.64-(freight.visible ? .028 : 0);
        });
      }
    }
  }
  if (!motions.length) return null;
  return (dt,time)=>{
    const active=people.find(person=>person.placeId===pose.id && ['industrialService','water','tend'].includes(person.phase));
    for (const move of motions) move(dt,time,active);
  };
}
