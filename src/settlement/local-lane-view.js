import {roadMeshData} from './road-drape.js';
import {terrainRoadDraper} from './landscape.js';
import { reserveRoadCoat } from './era-roads.js';
import * as THREE from 'three';
import {laneChanges,laneLayoutStamp,laneOpenGround,localLaneHalfWidth,localLaneNetwork} from './local-lanes.js';

const duration=7;
const inside=(camera,x,z,y)=>{
  if(!camera)return true;
  const v=new THREE.Vector3(x,y,z).project(camera);
  return Math.abs(v.x)<1.17&&Math.abs(v.y)<1.17;
};
function buildBatch(parent,pieces,surfaceAt){
  if(!pieces.length)return null;
  const data=roadMeshData(),steps=[],coats=new Map();
  let root,coat,tint,tileLift;
  const draper=terrainRoadDraper();
  const point=(x,z)=>{
    const radius=Math.hypot(x-root.x,z-root.z);
    // Bury the cap under the through-road and ease out of it. A paved
    // junction cuts cleanly across the thin curb without painting the center.
    const rise=THREE.MathUtils.smoothstep(radius,coat.paved?.33:.52,coat.paved?1.05:1.50);
    const lift=THREE.MathUtils.lerp(coat.lift-.017,Math.max(.128,coat.lift+(coat.paved?.031:.018)),rise);
    return [x,z,lift+tileLift];
  };
  const triangle=(a,b,c)=>draper.triangle([a,b,c],(x,y,z)=>data.add(x,y,z,tint));
  function band(a,b,w,round=true){
    const x=b.x-a.x,z=b.z-a.z,len=Math.hypot(x,z);
    if(len<.035)return;
    const dx=z*w/len,dz=-x*w/len;
    // Sample the junction's tapered lip; the terrain clipper handles slopes.
    const segments=Math.ceil(len/.48);
    for(let j=0;j<segments;j++){
      const s=j/segments,t=(j+1)/segments;
      const ax=a.x+x*s,az=a.z+z*s,bx=a.x+x*t,bz=a.z+z*t;
      const corners=[[ax-dx,az-dz],[ax+dx,az+dz],[bx-dx,bz-dz],[bx+dx,bz+dz]];
      const [p,q,r,u]=corners.map(c=>point(...c));
      triangle(p,r,q);triangle(r,u,q);
    }
    // Rounded intersections keep the grid used for routing from showing.
    if(round)for(const p of [a,b])for(let i=0;i<7;i++){
      const edge=j=>{
        const q=j*Math.PI*2/7;
        return point(p.x+Math.cos(q)*w,p.z+Math.sin(q)*w);
      };
      triangle(point(p.x,p.z),edge(i+1),edge(i));
    }
  }
  for(const {a,b,origin,along,reserveTrunk} of pieces){
    root=origin;
    if(!coats.has(root))coats.set(root,root.reservePaint?reserveRoadCoat(root.reservePaint):surfaceAt(root));
    coat=coats.get(root);
    tint=coat.mortar??coat.color;
    tileLift=0;
    const halfWidth=reserveTrunk?.51:localLaneHalfWidth;
    band(a,b,halfWidth);
    if(coat.stones){
      const span=.59,gap=.054,len=Math.hypot(b.x-a.x,b.z-a.z),from=along-len;
      const sample=d=>({x:a.x+(b.x-a.x)*(d-from)/len,z:a.z+(b.z-a.z)*(d-from)/len});
      tileLift=.016;
      for(let k=Math.floor((from+.00001)/span);k*span<along;k++){
        const start=Math.max(from,k*span+gap/2),end=Math.min(along,(k+1)*span-gap/2);
        if(end-start<.036)continue;
        tint=coat.stones[k%coat.stones.length]??coat.color;
        band(sample(start),sample(end),halfWidth-.042,false);
      }
    }
    steps.push(data.indices.length);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));
  g.setIndex(data.indices);g.computeVertexNormals();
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
export function installLocalLaneVisual(scene,scenery,elevation,roads){
  const parent=new THREE.Group();parent.name='Alderbrook doorstep lanes';scene.add(parent);
  const cache=new Map();
  let stamp=null,network=null,roadRevision=-1;
  const baked=new Map(),active=new Map(),restyle=new Set();
  function clear(id){
    for(const item of baked.get(id)??[])item.dispose();
    baked.delete(id);active.delete(id);restyle.delete(id);
  }
  function batch(id,pieces){
    const item=buildBatch(parent,pieces,roads.surfaceAt);
    if(item){
      if(!baked.has(id))baked.set(id,new Set());
      baked.get(id).add(item);
    }
    return item;
  }
  return {
    busy(){return active.size>0;},
    sync(state,animate,revision,paused=false){
      // Keep the last playing layout and crew positions until Play resumes.
      if(paused&&network)return false;
      const nextStamp=revision??laneLayoutStamp(state);
      const newCoats=roadRevision!==roads.revision;
      if(nextStamp===stamp&&!newCoats)return false;
      roadRevision=roads.revision;
      const next=localLaneNetwork(state,scenery,cache), prior=network;network=next;stamp=nextStamp;
      if(!prior){
        for(const [id,{edges}] of Object.entries(network.zones))batch(id,[...edges.values()]);
        return true;
      }
      const open=laneOpenGround(state);
      for(const step of laneChanges(prior,next)){
        const {id,added,shared}=step;
        if(!step.removed.length&&!added.length){
          if(!newCoats&&step.stage===step.previousStage)continue;
          if(active.has(id)){restyle.add(id);continue;}
        }
        clear(id);
        if(!animate){batch(id,[...shared,...added]);continue;}
        const removed=step.removed.filter(open);
        batch(id,shared);
        const lost=batch(id,removed), made=batch(id,added);
        if(lost||made){made?.show(0,0);active.set(id,{added,removed,lost,made,time:0});}
      }
      return true;
    },
    step(dt,reduced,camera){
      const tasks=[null,null];
      if(dt<=0)return tasks;
      for(const [id,s] of active){
        s.time+=reduced?duration:Math.max(0,dt);
        if(s.time>=duration){
          if(s.lost){s.lost.dispose();baked.get(id)?.delete(s.lost);}
          s.made?.show(0,s.added.length);active.delete(id);
          if(restyle.has(id)){
            clear(id);
            const edges=network.zones[id]?.edges;
            if(edges)batch(id,[...edges.values()]);
          }
          continue;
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
