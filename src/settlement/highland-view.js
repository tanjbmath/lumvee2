import * as THREE from 'three';
import {bakeModernArt} from './modern-art/batch.js';
import {highlandStage,ridgeDigs,stonewatch,summits,terraceSeconds} from './highlands.js';
import {elevation} from './landscape.js';
const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.86,flatShading:true});
function block(root,c,x,y,z,w,h,d){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));mesh.position.set(x,y,z);root.add(mesh);return mesh;
}
function cylinder(root,c,x,y,z,top,bottom,h,n=8){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,n),mat(c));mesh.position.set(x,y,z);root.add(mesh);return mesh;
}
const build=(root,fn)=>{const source=new THREE.Group();fn(source);bakeModernArt(source,root);};
export function ridgeBuilding(pose,mesh,object){
  if(pose.kind==='ridgeStation'){
    build(mesh,g=>{
      block(g,'#8d7860',0,.115,0,3.75,.23,2.2);
      block(g,'#c2a789',0,.055,1.32,1.30,.11,.54);
      for(const x of [-1.56,1.56])for(const z of [-.76,.64])block(g,'#78513a',x,.86,z,.19,1.65,.19);
      for(const x of [-.39,.39]){
        const roof=block(g,'#b96f4e',0,1.85,x,3.76,.18,.88);roof.rotation.x=x>0?.51:-.51;
      }
      block(g,'#e3b771',0,1.23,-.68,2.92,.74,.18);
      for(let i=0;i<8;i++)block(g,i%2?'#d0b086':'#c3a787',-1.49+i*.42,.4,-.85,.37,.38,.29);
      block(g,'#bfa582',0,.68,.27,1.85,.13,.54);
      for(const x of [-.64,.64])block(g,'#694c39',x,.40,.26,.12,.55,.12);
    });
    object('sack',.54,mesh,1.18,.46);object('bucket',.50,mesh,-1.18,.55);object('flint',.42,mesh,0,.29,.77);
  }else{
    build(mesh,g=>{
      block(g,'#b1a793',0,.11,0,3.62,.22,3.66);
      block(g,'#f2dba7',0,.86,-.15,3.31,1.65,2.88);
      block(g,'#7bb4ae',0,1.20,1.31,2.94,.68,.07);
      block(g,'#566b69',0,.68,1.37,.64,1.26,.082);
      for(const x of [-1.2,1.2])block(g,'#fff1c6',x,1.19,1.35,.074,.74,.078);
      block(g,'#547d7d',0,1.76,-.16,3.47,.23,3.01);
      const wing=block(g,'#b6cde1',.68,1.94,-.46,1.25,.14,1.62);wing.rotation.z=-.15;
      for(const z of [-.91,-.47,-.03]){
        const panel=block(g,'#567b9b',.68,2.03,z,1.13,.10,.32);panel.rotation.z=-.15;
      }
      block(g,'#e8b36c',-.95,2.02,-.35,.81,.38,.76);
      cylinder(g,'#e8c993',-.95,2.23,-.35,.27,.32,.12);
      cylinder(g,'#768c94',-.95,2.52,-.35,.065,.078,.54);
      const dish=cylinder(g,'#dcebdc',-.95,2.76,-.35,.43,.23,.14);
      dish.rotation.z=.46;
      for(const x of [-1.04,1.04])block(g,'#d8bc83',x,.13,1.54,.57,.11,.91);
    });
    object('crate',.52,mesh,-1.06,1.52);
  }
}
export function createHighlandView(scene,actorFactory,emitDust){
  const field=new THREE.Group(),ledge=new THREE.Group(), rim=new THREE.Group();
  scene.add(field,ledge,rim);
  const rocks=ridgeDigs.map(({x,z,h,r},i)=>{
    const group=new THREE.Group();field.add(group);group.position.set(x,elevation(x,z)-.04,z);
    const palette=['#7f8570','#8e8b72','#a19c7e','#909278'];
    build(group,source=>{
      for(let k=0;k<4;k++){
        const f=k/4, layer=cylinder(source,palette[(i+k)%4],Math.sin(i+k)*.19,h*(f+.13),Math.max(.23,r*(.92-f*.89)),r*(1-f*.79),h*.34,5+i%3);
        layer.rotation.y=i*.59+k*.46;layer.scale.z=.81+(i%3)*.055;
      }
    });
    return group;
  });
  build(ledge,g=>{
    for(let i=0;i<3;i++)for(let j=0;j<13;j++){
      const x=-19.3+j*.89+(i%2)*.075,z=-41.77+.07*Math.sin(j*.9);
      block(g,i===2?'#c3ae88':j%2?'#a38b69':'#ae976f',x,elevation(x,z)-.10+i*.19,z,.85,.22,.38);
    }
    for(let i=0;i<11;i++){
      const x=-18.8+i*.98,z=-36.06+Math.cos(i*.77)*.15;
      block(g,i%2?'#baa882':'#d3ba8d',x,elevation(x,z)+.025,z,.92,.08,.91);
    }
    for(const x of [-19.3,-8.45]){
      block(g,'#dbc99c',x,elevation(x,-36.0)+.33,-36.0,.24,.66,.25);
      block(g,'#779190',x,elevation(x,-36.0)+.69,-36.0,.34,.13,.34);
    }
  });
  // Stone contours soften the flanks without changing the walkable mesh.
  build(rim,g=>{
    for(const [k,m] of Object.values(summits).entries())for(let i=0;i<18;i++){
      const angle=i*Math.PI*2/18+.23*k, r=1.0+Math.sin(i*8.21)*.28,
        x=m.x+(m.flatX+4.2)*r*Math.cos(angle),z=m.z+(m.flatZ+4.05)*r*Math.sin(angle);
      const y=elevation(x,z), b=.85+Math.abs(Math.sin(i*3.61))*1.17;
      const mesh=cylinder(g,i%2?'#868e7d':'#a49b7d',x,y-.20,z,b*.47,b,b*.70,5+i%3);
      mesh.rotation.y=angle;
    }
  });
  const spoil=new THREE.Group();scene.add(spoil);
  build(spoil,g=>{
    for(let i=0;i<7;i++)cylinder(g,i%2?'#a39679':'#867b66',.15*(i-3),.16+.025*i,.11*Math.sin(i*2.4),.10,.18,.22,5);
  });
  let team=[], lastCut=-1, previousStage;
  return (state,dt,reduced,onScreen)=>{
    const stage=highlandStage(state), works=state.highlandWorks;
    const progress=works?Math.min(1,(state.time-works.startedAt)/terraceSeconds):0;
    const cutting=stage==='grading', cleared=stage==='building'||stage==='complete';
    field.visible=!cleared;ledge.visible=cleared;
    const cut=Math.min(4,Math.floor(progress*5));
    rocks.forEach((rock,i)=>{
      const t=THREE.MathUtils.clamp(progress*5-i,0,1);
      rock.visible=!cleared&&t<1;
      rock.scale.y=reduced?1:1-t*.94;
    });
    const station=state.buildings.find(p=>p.kind==='ridgeStation'&&p.sector===stonewatch);
    const active=onScreen&&(cutting||station)&&!reduced;
    const cutSite=ridgeDigs[cut];
    const workX=Math.max(-11.78,cutSite.x+.76),workZ=Math.max(-35.15,cutSite.z+1.57);
    spoil.visible=cutting;
    if(cutting)spoil.position.set(workX,elevation(workX,workZ),workZ);
    if(active&&!team.length)team=[actorFactory(0),actorFactory(1)];
    for(const [i,actor] of team.entries()){
      const {group,mixer,tools,clips}=actor;
      group.visible=Boolean(active&&(cutting||i===0));
      if(!group.visible)continue;
      const target=cutting?ridgeDigs[cut]:station;
      const cycle=(state.time*.42+i*.38)%1;
      const hauling=i===1&&cycle>.32&&cycle<.88;
      const x=cutting?workX+(i?1.39:-.42)+(hauling?Math.sin((cycle-.32)/.56*Math.PI)*1.44:0):station.x+.17;
      const z=cutting?workZ+(i?1.39:.67)+(hauling?.61:0):station.z+1.43;
      group.position.set(x,elevation(x,z),z);
      group.rotation.y=Math.atan2((cutting?workX:target.x)-x,(cutting?workZ:target.z)-z);
      const name=cutting?(hauling?'walk':i?'pick':'mine'):'hammer';
      for(const item of tools.values())item.visible=false;
      tools.get(hauling?'flint':cutting?'pickaxe':'mallet').visible=true;
      const action=clips[name];
      if(actor.active!==action){actor.active?.stop();action.reset().play();actor.active=action;}
      if(name==='pick')action.paused=false;
      mixer.setTime((name==='pick'?cycle:state.time+i*.17)*.88);
      if(hauling)actor.lockCarry();
    }
    if(active&&cutting&&cut!==lastCut&&dt){emitDust({x:workX,z:workZ});lastCut=cut;}
    if(stage!==previousStage){previousStage=stage;return true;}
    return false;
  };
}
