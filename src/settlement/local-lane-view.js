import * as THREE from 'three';
import {laneChanges,laneLayoutStamp,laneOpenGround,localLaneHalfWidth,localLaneNetwork} from './local-lanes.js';

const forest=['#a88c57','#c4aa6d'], medieval=['#82755d','#aaa084'], industrial=['#786b59','#9a8b76'],
  modern=['#b3a787','#677581'], space=['#6c8c90','#5a727a'];
const garden=[forest,medieval,['#82785e','#a29475'],['#7b866f','#b9af8a'],['#647968','#a6aa91']];
const standard=[forest,medieval,industrial,modern,space];
const duration=7;
const inside=(camera,x,z,y)=>{
  if(!camera)return true;
  const v=new THREE.Vector3(x,y,z).project(camera);
  return Math.abs(v.x)<1.17&&Math.abs(v.y)<1.17;
};
function buildBatch(parent,pieces,stage,style,elevation){
  if(!pieces.length)return null;
  const vertices=[],tints=[],steps=[],colors=(style==='garden'?garden:standard)[stage];
  const shoulder=new THREE.Color(colors[0]), surface=new THREE.Color(colors[1]);
  const add=(x,z,lift,color)=>{
    vertices.push(x,elevation(x,z)+lift,z);
    tints.push(color.r,color.g,color.b);
  };
  function band(a,b,w,lift,color){
    const x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z);
    if(len<.035)return;
    const dx=z*w/len,dz=-x*w/len;
    const corners=[[a.x-dx,a.z-dz],[a.x+dx,a.z+dz],[b.x-dx,b.z-dz],[b.x+dx,b.z+dz]];
    for(const k of [0,2,1,2,3,1])add(...corners[k],lift,color);
    // Rounded intersections keep the grid used for routing from showing.
    for(const p of [a,b])for(let i=0;i<7;i++){
      add(p.x,p.z,lift,color);
      for(const j of [i+1,i]){
        const q=j*Math.PI*2/7;
        add(p.x+Math.cos(q)*w,p.z+Math.sin(q)*w,lift,color);
      }
    }
  }
  for(const {a,b} of pieces){
    band(a,b,localLaneHalfWidth,.132,shoulder);
    band(a,b,localLaneHalfWidth-.085,.144,surface);
    steps.push(vertices.length/3);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
  mesh.receiveShadow=true;parent.add(mesh);
  return {mesh,show(start,end){
    const l=start>0?steps[start-1]:0,r=end>0?steps[end-1]:0;
    g.setDrawRange(l,Math.max(0,r-l));
  },dispose(){mesh.removeFromParent();g.dispose();mesh.material.dispose();}};
}
function crewTask(piece,remove,elevation,camera){
  if(!piece)return null;
  const {a,b}=piece,x=(a.x+b.x)/2,z=(a.z+b.z)/2,
    dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),side=remove?-1:1;
  if(length<.07||!inside(camera,x,z,elevation(x,z)+.7))return null;
  return {x:x+side*dz*.55/length,z:z-side*dx*.55/length,
    facing:Math.atan2(-side*dz,side*dx),remove,impactX:x,impactZ:z};
}

// Only the photographed road layer changes. There are two depot workers at
// most, never currency, new citizen assignments or saved road-job state.
export function installLocalLaneVisual(scene,scenery,elevation){
  const parent=new THREE.Group();parent.name='Alderbrook doorstep lanes';scene.add(parent);
  const cache=new Map();
  let stamp=null,network=null,art=[],active=[];
  function clear(){
    for(const item of art)item.dispose();
    active=[];art=[];
  }
  function batch(...args){
    const item=buildBatch(parent,...args,elevation);
    if(item)art.push(item);
    return item;
  }
  return {
    sync(state,animate){
      const nextStamp=laneLayoutStamp(state);
      if(nextStamp===stamp)return false;
      const next=localLaneNetwork(state,scenery,cache), prior=network;network=next;stamp=nextStamp;
      clear();
      if(!prior||!animate){
        for(const {edges,stage,surface} of Object.values(network.zones))batch([...edges.values()],stage,surface);
        return true;
      }
      const open=laneOpenGround(state);
      for(const step of laneChanges(prior,next)){
        const {added,shared,stage,previousStage,surface}=step;
        const removed=step.removed.filter(open);
        batch(shared,stage,surface);
        const lost=batch(removed,previousStage,surface), made=batch(added,stage,surface);
        if(lost||made){
          made?.show(0,0);active.push({added,removed,lost,made,time:0});
        }
      }
      return true;
    },
    step(dt,reduced,camera){
      const tasks=[null,null];
      for(let i=active.length-1;i>=0;i--){
        const s=active[i];s.time+=reduced?duration:Math.max(0,dt);
        if(s.time>=duration){
          s.lost?.dispose();
          if(s.lost)art.splice(art.indexOf(s.lost),1);
          s.made?.show(0,s.added.length);active.splice(i,1);continue;
        }
        const cut=Math.floor(s.removed.length*THREE.MathUtils.clamp((s.time-.5)/(duration-1.1),0,1)),
          laid=Math.floor(s.added.length*THREE.MathUtils.clamp((s.time-.6)/(duration-1.0),0,1));
        s.lost?.show(cut,s.removed.length);s.made?.show(0,laid);
        tasks[0]??=crewTask(s.removed[cut],true,elevation,camera);
        tasks[1]??=crewTask(s.added[laid],false,elevation,camera);
      }
      return tasks;
    },
  };
}
