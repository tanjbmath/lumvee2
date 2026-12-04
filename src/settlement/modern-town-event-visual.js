import * as THREE from 'three';
import {bakeModernArt} from './modern-art/batch.js';
import {modernEventDuration} from './modern-town-events.js';

const wood='#9f6c48', gold='#f5c862', cream='#fff0ca', teal='#447f81', mint='#89c8a2', plum='#666795';
const {smoothstep}=THREE.MathUtils;
const unitY=new THREE.Vector3(0,1,0);

function author(group){
  const materials=new Map();
  const put=(geo,color,x,y,z)=>{
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.88,side:THREE.DoubleSide}));
    const mesh=new THREE.Mesh(geo,materials.get(color));
    mesh.position.set(x,y,z);group.add(mesh);
    return mesh;
  };
  const box=(c,x,y,z,w,h,d)=>put(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  const tube=(c,x,y,z,a,b,h,n=8)=>put(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z);
  const ball=(c,x,y,z,sx,sy,sz)=>{
    const m=put(new THREE.SphereGeometry(1,9,6),c,x,y,z);m.scale.set(sx,sy,sz);return m;
  };
  const face=(c,...pts)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,0,0],2));
    geo.computeVertexNormals();
    put(geo,c,0,0,0);
  };
  const line=(c,a,b,r)=>{
    const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const m=tube(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,v.length(),7);
    m.quaternion.setFromUnitVectors(unitY,v.normalize());
    return m;
  };
  return {box,tube,ball,face,line};
}

function bake(parent,build){
  const source=new THREE.Group();build(author(source));bakeModernArt(source,parent);
}
const moveGroup=(root,n)=>{
  const group=new THREE.Group();group.name=n;root.add(group);return group;
};

function kiteTroupe(root){
  const colors=[['#f27664',gold],['#7fc6cc','#4282b5'],['#b18dd2','#f8b7ba']];
  const flights=[];
  bake(root,({box,tube,line,ball})=>{
    const mat=box('#f0d391',0,.038,0,1.42,.08,1.25);
    mat.rotation.y=-.26;
    for(const [i,x] of [-.47,0,.48].entries()){
      box(colors[i][0],x,.078,.40,.25,.014,.12).rotation.y=-.26;
      const spool=tube(colors[i][1],x,.20,.04,.115,.115,.17);
      spool.rotation.z=Math.PI/2;
      tube(wood,x,.20,.04,.06,.06,.23).rotation.z=Math.PI/2;
      tube(cream,x,.20,.04,.105,.105,.10).rotation.z=Math.PI/2;
    }
    line(wood,[-.68,.06,-.39],[-.68,1.12,-.39],.055);
    ball(gold,-.68,1.15,-.39,.078,.075,.078);
    box(cream,-.68,.80,-.39,.50,.26,.08);
    box(teal,-.68,.80,-.335,.36,.08,.03);
  });
  for(const [i,[primary,secondary]] of colors.entries()){
    const kite=moveGroup(root,'stitched wind kite');
    const factor=[.98,.72,.82][i];
    bake(kite,({face,line,ball})=>{
      const top=[0,.61,0], bottom=[0,-.57,0], center=[0,.055,.13],left=[-.53,.07,0],right=[.53,.07,0];
      face(primary,top,left,center);face(secondary,top,center,right);
      face(secondary,left,bottom,center);face(primary,center,bottom,right);
      line(cream,top,bottom,.028);line(wood,left,right,.023);
      for(let j=0;j<3;j++){
        const y=-.73-j*.26,x=(j%2?-.1:.1);
        line(cream,[j===0?0:-x,y+.18,0],[x,y-.10,0],.014);
        face(j%2?cream:secondary,[x,y,.035],[x-.13,y-.07,.013],[x-.105,y+.07,.013]);
        face(j%2?secondary:cream,[x,y,.035],[x+.13,y-.06,.013],[x+.105,y+.07,.013]);
      }
      ball(cream,0,.055,.147,.08,.08,.035);
    });
    kite.scale.setScalar(factor);
    const points=new THREE.BufferGeometry();
    const xyz=new THREE.BufferAttribute(new Float32Array(27),3).setUsage(THREE.DynamicDrawUsage);
    points.setAttribute('position',xyz);
    const string=new THREE.Line(points,new THREE.LineBasicMaterial({color:'#fff1cd',transparent:true,opacity:.92}));
    root.add(string);string.frustumCulled=false;
    flights.push({kite,xyz});
  }
  return (age,steady)=>{
    const t=steady?6:age;
    const rise=steady?1:smoothstep(age,0,3.2)*(1-smoothstep(age,22,25));
    for(const [i,{kite,xyz}] of flights.entries()){
      const p=t*.84+i*1.86, x=(i-1)*.79+Math.sin(p)*.27,
        y=.72+rise*(2.8+i*.50+Math.cos(p*.77)*.23),
        z=-.58 + Math.cos(p)*.30;
      kite.position.set(x,y,z);
      // Angle the fabric skyward as well as forward, readable in an orbit view.
      kite.rotation.set(-.58+Math.sin(p)*.11,-.23+i*.20,Math.sin(p)*.20);
      for(let j=0;j<9;j++){
        const f=j/8;
        const curve=Math.sin(f*Math.PI);
        xyz.setXYZ(j,(-.47+i*.475)*(1-f)+x*f+curve*.13, .28*(1-f)+y*f-curve*.27, .04*(1-f)+z*f+curve*.19);
      }
      xyz.needsUpdate=true;
    }
  };
}

function pollinatorPicnic(root){
  bake(root,({box,tube,ball,line})=>{
    const positions=[[-.64,-.48],[.70,-.30],[-.28,.58]];
    for(const [i,[x,z]] of positions.entries()){
      tube(wood,x,.19,z,.47,.37,.35,9);
      tube(cream,x,.371,z,.47,.45,.07,9);
      tube('#876944',x,.42,z,.42,.42,.05,9);
      for(let j=0;j<5;j++){
        const a=j*Math.PI*2/5+i*.6, xx=x+Math.sin(a)*.26, zz=z+Math.cos(a)*.27;
        const y=.74+(j%3)*.12;
        line('#658c56',[xx,.45,zz],[xx,y,zz],.035);
        ball(mint,xx-.07,y-.15,zz,.11,.042,.07);
        const color=['#ed8999','#f5ca56','#a58fd4'][(i+j)%3];
        for(let k=0;k<5;k++){
          const f=k*Math.PI*2/5;
          ball(color,xx+Math.cos(f)*.125,y,zz+Math.sin(f)*.125,.10,.066,.096);
        }
        ball(gold,xx,y+.042,zz,.090,.068,.090);
      }
    }
    const sign=box(teal,.68,.37,.60,.39,.35,.045);sign.rotation.y=.19;
    tube(wood,.68,.18,.60,.045,.045,.33);
    ball(gold,.68,.41,.63,.09,.082,.035);
    ball(cream,.594,.45,.634,.051,.036,.022);
    ball(cream,.76,.46,.628,.051,.037,.025);
  });
  const bodyGeometry=new THREE.CapsuleGeometry(.056,.18,3,6);
  const leftGeometry=butterflyWing(-1),rightGeometry=butterflyWing(1);
  const wingMaterial=new THREE.MeshStandardMaterial({vertexColors:false,roughness:.81,side:THREE.DoubleSide});
  const bodyMaterial=new THREE.MeshStandardMaterial({color:'#473a4b',roughness:.86});
  const glints=new THREE.MeshStandardMaterial({color:'#fff3bb',roughness:.82});
  const wingDot=new THREE.SphereGeometry(.085,7,4);
  const bulbs=[];
  for(const color of ['#f7b34d','#88c7d6','#df91a8','#caa7eb','#ffc871']){
    const u=moveGroup(root,'pollinator');
    const tint=wingMaterial.clone();tint.color.set(color);
    const left=new THREE.Mesh(leftGeometry,tint),right=new THREE.Mesh(rightGeometry,tint);
    for(const [sign,wing] of [[-1,left],[1,right]]){
      const spot=new THREE.Mesh(wingDot,glints);
      spot.position.set(sign*.22,.022,-.059);spot.scale.set(.88,.22,1.24);wing.add(spot);
    }
    const body=new THREE.Mesh(bodyGeometry,bodyMaterial);body.rotation.x=Math.PI/2;
    u.add(left,right,body);
    bulbs.push({u,left,right});
  }
  wingMaterial.dispose();
  return (age,steady)=>{
    for(const [i,{u,left,right}] of bulbs.entries()){
      const t=(steady?6:age),p=t*(.78+i*.025)+i*2.40;
      const ease=steady?1:smoothstep(age,0,3.2)*(1-smoothstep(age,22,25));
      u.position.set((.69+i%2*.23)*Math.sin(p),.91+ease*(.41+Math.sin(p*1.2)*.25+i*.18),(.86+i%2*.21)*Math.cos(p));
      u.rotation.y=Math.atan2(Math.cos(p),-Math.sin(p));
      u.rotation.z=steady?-.11:Math.sin(p)*.13;
      const flap=steady?.28:Math.sin(t*14+i*.72)*.68;
      left.rotation.z=-flap;right.rotation.z=flap;
      u.scale.setScalar(.83+ease*.27);
    }
  };
}

function butterflyWing(side){
  const shape=new THREE.Shape();
  shape.moveTo(0,0);shape.lineTo(side*.13,.24);shape.lineTo(side*.33,.29);
  shape.lineTo(side*.44,.15);shape.lineTo(side*.36,.02);shape.lineTo(side*.26,-.03);
  shape.lineTo(side*.32,-.19);shape.lineTo(side*.17,-.20);shape.lineTo(0,-.10);shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
}

function prismFair(root){
  const spectrum=['#f18b81','#ffc678','#f6df71','#8ddbb4','#7bb7e4','#b898dc'];
  bake(root,({box,tube,ball,line,face})=>{
    const desk=box(cream,0,.076,0,2.39,.16,1.48);desk.rotation.y=-.08;
    box(teal,-.06,.55,0,1.71,.17,.69);
    box('#ebcc8c',-.06,.66,0,1.82,.065,.79);
    for(const x of [-.70,.59])for(const z of [-.29,.29])box(wood,x,.31,z,.09,.48,.09);
    const lamp=tube('#edab54',-.67,.91,0,.107,.144,.39,10);
    lamp.rotation.z=-Math.PI/2;
    tube('#fff3bb',-.46,.91,0,.093,.093,.035,12).rotation.z=Math.PI/2;
    box(plum,-.68,.76,0,.28,.16,.29);
    const pts=[[-.18,.78,.27],[.20,.78,.27],[.005,1.11,.27],[-.18,.78,-.27],[.20,.78,-.27],[.005,1.11,-.27]];
    face('#aa8ad3',pts[0],pts[1],pts[2]);face('#819fcf',pts[3],pts[4],pts[5]);
    face('#98d3df',pts[0],pts[3],pts[5]);face('#98d3df',pts[0],pts[5],pts[2]);
    face('#ae9ce4',pts[1],pts[4],pts[5]);face('#ae9ce4',pts[1],pts[5],pts[2]);
    line(cream,pts[2],pts[5],.019);
    box(plum,0,.739,0,.48,.10,.55);
    box(cream,.81,.88,.113,.075,.60,.78);
    box(teal,.85,.90,.113,.033,.67,.84);
    tube(wood,.81,.31,.113,.06,.06,.52,8);
    tube('#678c7d',.82,.09,.113,.26,.26,.16,9);
    box(plum,-.79,.44,.64,.48,.49,.078);
    tube(wood,-.79,.18,.64,.042,.042,.31,8);
    for(const [i,color] of spectrum.entries()){
      const z=.532-i*.132,y=.88+i*.033;
      box(color,.763,y,z,.027,.097,.081);
      ball(color,-1.01+i*.089,.43,.696,.038,.048,.02);
    }
  });
  const beamShape=new THREE.CylinderGeometry(.027,.038,1,5).translate(0,.5,0);
  const lightRoot=moveGroup(root,'split white light');
  function beam(c,a,b){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const mat=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,depthWrite:false});
    const m=new THREE.Mesh(beamShape,mat);
    m.position.set(...a);m.quaternion.setFromUnitVectors(unitY,dir.clone().normalize());
    m.scale.y=dir.length();lightRoot.add(m);
    return mat;
  }
  const white=beam('#fff3bb',[-.455,.91,0],[-.102,.91,0]);
  const rays=spectrum.map((c,i)=>beam(c,[.121,.91,.033],[.751,.88+i*.033,.532-i*.132]));
  return (age,steady)=>{
    const timing=steady?1:smoothstep(age,1.3,2.9)*(1-smoothstep(age,22,24));
    white.opacity=.86*timing;
    for(const [i,mat] of rays.entries())mat.opacity=timing*(steady?.87:.86+Math.sin(age*2.5+i*.3)*.13);
  };
}

const builders={kites:kiteTroupe,pollinators:pollinatorPicnic,prisms:prismFair};

export function createModernTownEventVisual(scene,event,elevation){
  const root=new THREE.Group();
  root.name='Modern town event: '+event.kind;
  root.position.set(event.x,elevation(event.x,event.z)+.018,event.z);
  const update=builders[event.kind](root);
  scene.add(root);
  return {
    draw(age,steady=false){
      const reveal=steady?1:smoothstep(age,0,1)*(1-smoothstep(age,modernEventDuration-.8,modernEventDuration));
      root.scale.setScalar(Math.max(.01,reveal));
      update(age,steady);
    },
    dispose(){
      const geom=new Set(),mat=new Set();root.removeFromParent();
      root.traverse(node=>{if(node.geometry)geom.add(node.geometry);if(node.material)mat.add(node.material);});
      geom.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());
    },
  };
}
