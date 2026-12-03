import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {elevation} from './landscape.js';
import {waterHeight} from './fishing.js';

// Original low-poly art. Share the same two geometries throughout the family.
export function createDucklingVisual(scene){
  const parent=new THREE.Group();
  parent.name='lost-duckling-family';
  scene.add(parent);
  const round=new THREE.SphereGeometry(1,12,8);
  const wake=new THREE.RingGeometry(.87,1,24,1,Math.PI*.14,Math.PI*.72).rotateX(-Math.PI/2);
  const tint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82});
  const rippleMat=new THREE.MeshBasicMaterial({color:'#bde6dc',transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide});
  const batches=new Set();
  const piece=(part,paint,x,y,z,sx,sy,sz,rx=0,rz=0)=>{
    const shape=round.clone();
    shape.scale(sx,sy,sz).rotateX(rx).rotateZ(rz).translate(x,y,z);
    const color=new THREE.Color(paint), count=shape.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    shape.setAttribute('color',new THREE.BufferAttribute(colors,3));
    (part.userData.shapes??=[]).push(shape);
  };
  function batch(part,shadow){
    const geometry=mergeGeometries(part.userData.shapes);
    part.userData.shapes.forEach(shape=>shape.dispose());
    delete part.userData.shapes;
    batches.add(geometry);
    const mesh=new THREE.Mesh(geometry,tint);
    mesh.castShadow=shadow;
    part.add(mesh);
  }
  function model(adult=false,scale=1){
    const group=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group();
    const coat=adult?'#f4e2b2':'#ffce56';
    const belly=adult?'#fff1c7':'#ffe796';
    const wing=adult?'#c99161':'#e8a53d';
    const orange='#e3863d', bill='#f4a749';
    const dark='#362d29',shine='#fff5d4';
    const wingTip=adult?'#578e8c':belly;
    parent.add(group);group.add(body);body.add(head);head.position.set(0,.67,.26);
    piece(body,coat,0,.43,-.09,.43,.34,.55,-.04);
    piece(body,belly,0,.43,.22,.36,.31,.30,-.23);
    piece(body,coat,0,.54,-.52,.19,.13,.30,.35);
    piece(body,belly,.036,.56,-.619,.14,.078,.235,.48);
    piece(head,coat,0,.081,.02,.337,.319,.316);
    piece(head,belly,0,-.065,.107,.285,.211,.251);
    piece(head,bill,0,.015,.317,.183,.067,.204,.13);
    piece(head,orange,0,-.04,.322,.145,.037,.155);
    piece(head,coat,-.063,.36,-.085,.071,.195,.073,.62,.24);
    piece(head,belly,.075,.363,-.11,.061,.135,.075,.84,-.33);
    const wings=[],feet=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.322,.467,.025);body.add(arm);
      piece(arm,wing,side*.043,-.061,-.169,.132,.193,.338,-.31,side*.06);
      piece(arm,wingTip,side*.081,-.077,-.214,.1,.111,.266,-.27,side*.06);
      wings.push(arm);
      const ankle=new THREE.Group();ankle.position.set(side*.153,.19,-.055);group.add(ankle);
      piece(ankle,orange,0,-.04,0,.057,.145,.061,.19);
      piece(ankle,bill,0,-.145,.098,.119,.053,.184,.06,side*.16);
      feet.push(ankle);
      piece(head,dark,side*.224,.112,.229,.064,.084,.054,0,side*.13);
      piece(head,shine,side*.245,.139,.264,.022,.028,.021);
      piece(head,orange,side*.259,-.016,.151,.048,.022,.043,0,side*.26);
      piece(head,adult?coat:belly,side*.182,.224,.197,.093,.032,.04,0,side*.20);
    }
    for(const part of [body,head,...wings,...feet])batch(part,part===body||part===head);
    group.scale.setScalar(scale);
    const ripple=new THREE.Mesh(wake,rippleMat);
    ripple.scale.set(.60*scale,1,.72*scale);parent.add(ripple);
    function draw(p,time,reduced,joy){
      group.visible=Boolean(p);ripple.visible=Boolean(p?.swim>.84&&p.moving);
      if(!p)return;
      const swim=p.swim??0, t=time*9, motion=!reduced&&p.moving, bob=reduced?0:Math.sin(t)*.016*(1+swim);
      const ground=elevation(p.x,p.z), surface=waterHeight-.19*scale;
      group.position.set(p.x,THREE.MathUtils.lerp(ground,surface,swim),p.z);
      group.rotation.y=p.facing;
      const stride=motion?Math.sin(t):0;
      body.position.y=bob+(joy&&!reduced?.1*Math.max(0,Math.sin(t*.8)):0);
      body.rotation.z=stride*.10*(1-swim);
      head.rotation.x=motion?Math.sin(t*.9)*.066:0;
      head.rotation.y=reduced?0:!p.moving?Math.sin(time*2.1)*.28:stride*.087;
      feet.forEach((foot,i)=>{foot.visible=swim<.57;foot.rotation.x=stride*.73*(i?1:-1);});
      wings.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(joy&&!reduced ? (.46+Math.sin(t*2)*.37) : Math.abs(stride)*.09));
      if(ripple.visible){
        ripple.position.set(p.x-.16*Math.sin(p.facing),waterHeight+.022,p.z-.16*Math.cos(p.facing));
        ripple.rotation.y=p.facing+Math.PI;
        const expand=reduced?1:1+.15*Math.sin(time*7);
        ripple.scale.set(.56*scale*expand,1,.67*scale*expand);
      }
    }
    return {group,draw};
  }
  const child=model(false,1.07), family=[model(true,1.20),model(false,.70),model(false,.65)];
  return {
    group:child.group,
    draw(pose,time,reduced,joy){
      child.draw(pose.child,time,reduced,joy);
      family.forEach((duck,i)=>duck.draw(pose.family?.[i],time+i*.21,reduced,joy&&i===0));
    },
    dispose(){parent.removeFromParent();round.dispose();wake.dispose();rippleMat.dispose();tint.dispose();batches.forEach(g=>g.dispose());},
  };
}
