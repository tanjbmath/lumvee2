import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetObject} from '../view/models.js';
import {bridgeLane} from './definitions.js';
import {elevation} from './landscape.js';
import {gripArm} from './wheelbarrow-rig.js';

const height=1.73;
const floor=(x,z)=>bridgeLane(x,z)?Math.max(.03,elevation(x,z)):elevation(x,z);
const unit=new THREE.Vector3(0,1,0);
const clamp01=v=>THREE.MathUtils.clamp(v,0,1);

export function createFiddlerVisual(scene,assets,person){
  const group=new THREE.Group(), troupe=new THREE.Group();
  group.name='travelling-fiddler';
  troupe.name='fiddler-dancers';
  scene.add(group,troupe);
  const geometries=new Set(), materials=new Set();
  const material=color=>{
    const m=new THREE.MeshStandardMaterial({color,roughness:.77});
    materials.add(m);return m;
  };
  function mesh(parent,geometry,paint,x=0,y=0,z=0){
    geometries.add(geometry);
    const node=new THREE.Mesh(geometry,paint);
    node.position.set(x,y,z);
    parent.add(node);return node;
  }
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  function ellipsoid(p,m,x,y,z,sx,sy,sz){
    const node=mesh(p,new THREE.SphereGeometry(1,12,8),m,x,y,z);
    node.scale.set(sx,sy,sz);return node;
  }
  function rod(parent,paint,a,b,radius){
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),delta=q.clone().sub(p);
    const node=mesh(parent,new THREE.CylinderGeometry(radius,radius,delta.length(),6),paint);
    node.position.copy(p).lerp(q,.5);
    node.quaternion.setFromUnitVectors(unit,delta.normalize());
    return node;
  }
  // Batch each static costume/prop part by paint, keeping only animated joints separate.
  function pack(parent){
    const batches=new Map();
    for(const node of [...parent.children]){
      if(!node.isMesh)continue;
      node.updateMatrix();
      const g=(node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone()).applyMatrix4(node.matrix);
      const same=batches.get(node.material)??[];
      same.push(g);batches.set(node.material,same);
      node.removeFromParent();node.geometry.dispose();geometries.delete(node.geometry);
    }
    for(const [paint,parts] of batches){
      mesh(parent,mergeGeometries(parts),paint);
      parts.forEach(g=>g.dispose());
    }
  }
  const cream=material('#ffe2a4'), brass=material('#e2a647'), dark=material('#3c2935');
  const plum=material('#763c66'), seam=material('#ae6675'), green=material('#447b69');
  const bark=material('#773d33'), varnish=material('#bf6635'), maple=material('#eea45b'), blackwood=material('#49302e');
  function character(asset,parent,actorHeight,palette){
    const model=assetObject(asset,actorHeight*Math.max(...asset.size)/asset.size.y);
    parent.add(model);
    model.traverse(node=>{
      if(!node.isMesh)return;
      node.frustumCulled=false;
      node.castShadow=parent===group;
      if(/Knife|Staff|Wand|Sword|Shield|Spellbook|Mage_Hat|Mage_Cape/i.test(node.name)){
        node.visible=false;return;
      }
      const dye=/Body/i.test(node.name)?palette.tunic:/Leg/i.test(node.name)?palette.trousers:null;
      if(dye){
        if(parent===group){node.material=/Body/i.test(node.name)?plum:dark;return;}
        node.material=node.material.clone();
        materials.add(node.material);
        node.material.color.multiply(new THREE.Color(dye));
      }
    });
    const mixer=new THREE.AnimationMixer(model);
    const actions={};
    for(const name of ['Idle','Walking_A','Cheer']){
      const source=[...asset.animations,...assets.workAnimations.animations].find(clip=>clip.name===name);
      if(source)actions[name]=mixer.clipAction(source);
    }
    let active;
    return {model,mixer,actions,animate(name,dt){
      const next=actions[name]??actions.Idle;
      if(next&&next!==active){active?.fadeOut(.14);active=next;active.reset().fadeIn(.14).play();}
      mixer.update(dt);
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);}};
  }
  const lead=character(assets.keeper,group,height,{tunic:'#885e91',trousers:'#4b3b64'});
  const hat=lead.model.getObjectByName('Mage_Hat');
  if(hat?.parent){
    const cap=new THREE.Group(), feather=new THREE.Group();
    cap.position.copy(hat.position);
    cap.position.y+=.025;
    cap.rotation.z=.12;
    hat.parent.add(cap);
    ellipsoid(cap,green,0,.034,.02,.632,.086,.574);
    ellipsoid(cap,green,0,.256,-.018,.552,.334,.51);
    ellipsoid(cap,cream,0,.087,.01,.544,.059,.49);
    ellipsoid(cap,green,.01,.238,-.014,.512,.266,.474);
    ellipsoid(cap,brass,-.40,.098,.16,.072,.088,.048);
    feather.position.set(-.42,.145,.115);
    feather.rotation.set(-.68,.36,.47);
    cap.add(feather);
    ellipsoid(feather,seam,0,.217,0,.098,.236,.043);
    ellipsoid(feather,cream,.046,.217,.014,.044,.194,.03);
    rod(feather,brass,[0,-.035,0],[0,.40,.025],.015);
    pack(cap);pack(feather);
  }
  const trim=new THREE.Group();group.add(trim);
  for(let i=0;i<3;i++){
    const button=ellipsoid(trim,brass,-.034,.555-i*.072,.164,.028,.029,.015);
    button.rotation.z=.16;
  }
  box(trim,dark,0,.370,.144,.374,.087,.048);
  box(trim,brass,.014,.375,.174,.124,.084,.031);
  box(trim,dark,.014,.375,.193,.071,.044,.014);
  pack(trim);

  const fiddle=new THREE.Group(), bow=new THREE.Group();
  fiddle.name='walnut-fiddle';bow.name='fiddle-bow';
  group.add(fiddle,bow);
  // Full silhouette rather than a block: two bouts, nipped waist, scroll,
  // carved sound holes, strings over a raised bridge, and separate bow hair.
  const outline=new THREE.Shape();
  outline.moveTo(0,-.205);
  outline.bezierCurveTo(-.142,-.214,-.153,-.115,-.11,-.068);
  outline.bezierCurveTo(-.079,-.043,-.072,-.01,-.106,.024);
  outline.bezierCurveTo(-.16,.113,-.085,.145,0,.137);
  outline.bezierCurveTo(.085,.145,.16,.113,.106,.024);
  outline.bezierCurveTo(.072,-.01,.079,-.043,.11,-.068);
  outline.bezierCurveTo(.153,-.115,.142,-.214,0,-.205);
  const bodyGeo=new THREE.ExtrudeGeometry(outline,{depth:.052,bevelEnabled:true,bevelThickness:.011,
    bevelSize:.011,bevelSegments:1,curveSegments:7,steps:1});
  mesh(fiddle,bodyGeo,varnish,0,0,-.031);
  mesh(fiddle,new THREE.ShapeGeometry(outline,9),maple,0,0,.034);
  box(fiddle,bark,0,.188,-.003,.055,.174,.051);
  ellipsoid(fiddle,blackwood,0,.295,-.003,.042,.059,.048);
  for(const direction of [-1,1]){
    for(const t of [0,1]){
      rod(fiddle,blackwood,[0,.255+t*.051,-.002],[direction*.059,.255+t*.051,-.002],.009);
      ellipsoid(fiddle,bark,direction*.059,.255+t*.051,-.002,.012,.02,.018);
    }
    const holeX=direction*.067;
    rod(fiddle,blackwood,[holeX,-.077,.035],[holeX+direction*.013,-.015,.035],.006);
    ellipsoid(fiddle,blackwood,holeX,-.077,.035,.015,.013,.005);
  }
  box(fiddle,blackwood,0,.100,.034,.05,.255,.018);
  box(fiddle,cream,0,-.051,.055,.103,.023,.030);
  box(fiddle,bark,0,-.157,.042,.068,.034,.018);
  for(const x of [-.017,-.006,.006,.017]){
    rod(fiddle,cream,[x,-.159,.060],[x,-.050,.075],.003);
    rod(fiddle,cream,[x,-.050,.075],[x,.264,.047],.003);
  }
  ellipsoid(fiddle,blackwood,-.042,-.171,.050,.059,.022,.02);
  rod(bow,cream,[0,-.041,0],[0,.522,0],.008);
  rod(bow,blackwood,[0,-.051,.023],[0,.238,.051],.012);
  rod(bow,bark,[0,.238,.051],[0,.531,.019],.009);
  box(bow,blackwood,0,-.020,.026,.035,.063,.043);
  box(bow,cream,0,.522,.017,.022,.025,.04);
  pack(fiddle);pack(bow);

  const danceColors=[['#f4b078','#9f8e69'],['#90d8d0','#8e84bd']];
  const dancers=danceColors.map(([tunic,trousers],i)=>{
    const pivot=new THREE.Group();troupe.add(pivot);
    return {...character(i?assets.guardian:assets.hero,pivot,i?1.51:1.57,{tunic,trousers}),pivot};
  });
  const notesParent=new THREE.Group();group.add(notesParent);
  const noteColors=[cream,brass,green];
  const notes=noteColors.map((paint,i)=>{
    const holder=new THREE.Group();
    notesParent.add(holder);
    ellipsoid(holder,paint,0,0,0,.065,.042,.027);
    box(holder,paint,.052,.067,0,.019,.143,.030);
    const tip=box(holder,paint,.082,.137,0,.075,.026,.031);tip.rotation.z=-.31;
    pack(holder);return holder;
  });

  const grips=['l','r'].map(side=>({
    slot:lead.model.getObjectByName('handslot'+side)??lead.model.getObjectByName('handslot.'+side),
    joints:['lowerarm','upperarm'].map(name=>lead.model.getObjectByName(name+side)??lead.model.getObjectByName(name+'.'+side)),
  }));
  const playY=new THREE.Vector3(.835,.48,.27).normalize();
  const playX=new THREE.Vector3().crossVectors(playY,new THREE.Vector3(-.140,.77,.56)).normalize();
  const playZ=new THREE.Vector3().crossVectors(playX,playY).normalize();
  const playing=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(playX,playY,playZ));
  const carry=new THREE.Quaternion().setFromEuler(new THREE.Euler(.38,.80,-.18));
  const left=new THREE.Vector3(),right=new THREE.Vector3(),local=new THREE.Vector3(),tip=new THREE.Vector3();
  const strength=new THREE.Vector3(.020,.70,.205);
  const bowX=new THREE.Vector3(),bowY=new THREE.Vector3(),bowZ=new THREE.Vector3();
  const basis=new THREE.Matrix4(),carryingBow=new THREE.Quaternion().setFromEuler(new THREE.Euler(.72,0,-.29));
  const idleBow=new THREE.Vector3(-.248,.355,.166);
  function aim({slot,joints},point,prop){
    if(!slot||joints.some(n=>!n))return;
    gripArm(slot,joints,group.localToWorld(local.copy(point)));
    slot.getWorldPosition(tip);
    // For extreme poses keep grip attached to the hand, never floating.
    prop.position.add(group.worldToLocal(tip).sub(point));
  }

  function draw(dt,visible,time,reduced,performanceAge){
    const playingNow=Number.isFinite(performanceAge)&&performanceAge>=0;
    group.visible=visible;troupe.visible=visible&&playingNow;
    if(!visible)return;
    group.position.set(person.x,floor(person.x,person.z),person.z);
    const delta=Math.atan2(Math.sin(person.facing-group.rotation.y),Math.cos(person.facing-group.rotation.y));
    group.rotation.y+=delta*(dt>0?Math.min(1,dt*16):1);
    lead.animate(person.moving&&!playingNow?'Walking_A':'Idle',dt);
    const beat=!playingNow||reduced?0:Math.sin(performanceAge*6.68);
    notesParent.visible=false;
    const easing=playingNow?(reduced?1:THREE.MathUtils.smoothstep(performanceAge,0,.50)):0;
    fiddle.position.set(.246,.34,.177).lerp(strength,easing);
    fiddle.quaternion.copy(carry).slerp(playing,easing);
    left.set(0,.177,0).applyQuaternion(fiddle.quaternion).add(fiddle.position);
    group.updateMatrixWorld(true);
    aim(grips[0],left,fiddle);

    bowY.copy(playX).addScaledVector(playY,.035*beat).normalize();
    bowZ.copy(playZ);
    bowX.crossVectors(bowY,bowZ).normalize();
    bowZ.crossVectors(bowX,bowY);
    bow.quaternion.setFromRotationMatrix(basis.makeBasis(bowX,bowY,bowZ));
    bow.quaternion.slerp(carryingBow,1-easing);
    // Slide hair across strings; leave the fiddle itself steady against the collar.
    right.set(0,-.017,.067).applyQuaternion(fiddle.quaternion).add(fiddle.position)
      .addScaledVector(bowY,-(.235+.072*beat));
    right.lerp(idleBow,1-easing);
    bow.position.copy(right);
    aim(grips[1],right,bow);
    if(!playingNow)return;
    troupe.position.set(person.x,0,person.z);troupe.rotation.y=group.rotation.y;
    const entrance=THREE.MathUtils.smoothstep(performanceAge,0,1.55);
    const finale=THREE.MathUtils.smoothstep(performanceAge,12.8,14.8);
    const moving=performanceAge<1.6||performanceAge>12.8;
    dancers.forEach((d,i)=>{
      const sign=i?1:-1,t=performanceAge*5.95+i*1.38;
      const swaying=reduced?0:Math.sin(t)*(1-finale)*entrance;
      d.pivot.position.set(sign*(1.18+.37*(1-entrance+finale))+.18*swaying,0,1.20-.34*(1-entrance+finale)+.15*Math.cos(t)*Math.abs(swaying));
      const x=person.x+d.pivot.position.x*Math.cos(troupe.rotation.y)+d.pivot.position.z*Math.sin(troupe.rotation.y);
      const z=person.z-d.pivot.position.x*Math.sin(troupe.rotation.y)+d.pivot.position.z*Math.cos(troupe.rotation.y);
      d.pivot.position.y=floor(x,z);
      d.pivot.rotation.y=sign*(-.69-.72*(1-entrance+finale))+swaying*.60;
      d.pivot.rotation.z=swaying*.095;
      if(!reduced&&!moving)d.pivot.position.y+=Math.abs(Math.sin(t))*.095;
      d.animate(reduced?'Idle':moving?'Walking_A':i?'Cheer':Math.floor(performanceAge/2.4)%2?'Walking_A':'Cheer',dt);
    });
    notesParent.visible=!reduced&&performanceAge>.55&&performanceAge<13.25;
    if(notesParent.visible)notes.forEach((note,i)=>{
      const phase=(performanceAge*.65+i*.333)%1;
      note.position.set(.10+i*.23-(phase*.42),.91+phase*.87,.38-i*.14);
      note.rotation.set(.12,.24+i*.18,Math.sin(time*3+i)*.22);
      note.scale.setScalar(clamp01(Math.sin(Math.PI*phase)*1.4)*.93);
    });
  }

  return {person,group,height,draw,dispose(){
    lead.dispose();dancers.forEach(d=>d.dispose());group.removeFromParent();troupe.removeFromParent();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  }};
}
