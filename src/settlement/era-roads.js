import * as THREE from 'three';
import { medievalEra, industrialEra, modernEra } from './building-eras.js';
import { roadPaths } from './layout.js';
import { branchRoadPaths, elevation } from './landscape.js';

const stages = [null, medievalEra, industrialEra, modernEra];
const rank = era => Math.max(0, stages.indexOf(era));
const main = i => i;
const branch = i => roadPaths.length + i;

// [Existing route, axis to clip, start, end, character]. Layout and pathfinding
// continue to use the original roads; these are surface treatments only.
const stretches = {
  industry: [[main(1),'z',-22,-1.35,'street'], [branch(0),'z',-5.2,-1,'lane']],
  residential: [[main(0),'x',1.35,15,'street'], [branch(1),'z',-4.7,-1.4,'lane'], [branch(2),'z',-4.9,-1.3,'lane']],
  agriculture: [[main(0),'x',-20.5,-1.35,'farm'], [branch(3),'z',1.6,5.65,'farm']],
  entertainment: [[main(0),'x',15,25.6,'street'], [branch(4),'z',1.25,5.25,'lane']],
  education: [[main(3),'x',5,26,'street'], [branch(6),'z',-30.1,-25.6,'lane']],
  commerce: [[main(0),'x',34.5,58,'freight'], [branch(7),'z',-5.65,-1.05,'freight']],
  environment: [[main(2),'z',3.7,24.5,'farm'], [branch(8),'z',1.55,6.95,'farm'], [branch(9),'z',3.9,12.9,'farm']],
  healthcare: [[main(1),'z',27,43.1,'street'], [branch(10),'x',2.4,12.65,'lane']],
};
const districtIds = Object.keys(stretches);
// The most developed finished site determines the shared frontage. A delivered
// upgrade can prep one patch without re-styling the district prematurely.
export function roadStages(state) {
  const status = Object.fromEntries(districtIds.map(id=>[id,{finished:0,delivered:0}]));
  for (const pose of state.buildings ?? []) {
    if (Object.hasOwn(status,pose.sector)) {
      const entry=status[pose.sector];
      entry.finished=Math.max(entry.finished,rank(pose.era));
    }
  }
  for (const job of state.jobs ?? []) {
    if (job.supplied===true && job.upgrade && Object.hasOwn(status,job.pose?.sector)) {
      const entry=status[job.pose.sector];
      entry.delivered=Math.max(entry.delivered,rank(job.pose.era));
    }
  }
  for (const entry of Object.values(status)) if (entry.delivered<=entry.finished) entry.delivered=0;
  return status;
}

const curves = [...roadPaths,...branchRoadPaths].map(points=>
  new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z))));
function prepareStretch([route,axis,start,end,type]) {
  const curve=curves[route];
  const length=curve.getLength();
  // Clip in world space; sample the exact curves used by the base landscape.
  const steps=Math.ceil(length/.11);
  const active=[];
  for(let i=0;i<=steps;i++) {
    const p=curve.getPointAt(i/steps);
    if(p[axis]>=start&&p[axis]<=end) active.push(i/steps);
  }
  return {curve,length,from:active[0],to:active.at(-1),type,branch:route>=roadPaths.length};
}
const dressings = Object.fromEntries(Object.entries(stretches).map(([id,list])=>[id,list.map(prepareStretch)]));

// Join up two completed Modern approaches, but leave the old road in place
// where the next district is not ready. These still sample the original paths.
const modernLinks=[
  ['agriculture','residential',[main(0),'x',-1.40,1.40,'farm']],
  ['industry','education',[main(1),'z',-25.5,-21.95,'street']],
  ['education','industry',[main(3),'x',.26,5.04,'street']],
  ['healthcare','entertainment',[main(1),'z',1.15,27.05,'farm']],
  ['commerce','entertainment',[main(0),'x',25.55,34.55,'street']],
  ['environment','commerce',[main(2),'z',.04,3.75,'farm']],
].map(([owner,neighbor,config])=>({owner,neighbor,road:prepareStretch(config)}));

const patchStart = (id,road) => (id==='agriculture' ? road.to*road.length-2.6 : road.from*road.length+1.15);

// A decorative worker can face the active patch from the reserved dirt
// shoulder. It never becomes a navigation obstacle or another game job.
export function pavingScene(state) {
  const status=roadStages(state);
  for(const id of districtIds) {
    if(!status[id].delivered) continue;
    const job=state.jobs.find(job=>job.supplied===true && job.upgrade &&
      job.pose?.sector===id && rank(job.pose.era)===status[id].delivered);
    const [road]=dressings[id];
    const u=(patchStart(id,road)+1.26)/road.length;
    const p=road.curve.getPointAt(u), t=road.curve.getTangentAt(u);
    return {x:p.x+t.z*.85,z:p.z-t.x*.85,facing:Math.atan2(-t.z,t.x),jobId:job.id};
  }
  return null;
}

const color = hex=>new THREE.Color(hex);
const colors = Object.fromEntries(Object.entries({
  stone:'#90866e', stoneLight:'#ad9f83', mortar:'#756c5f',
  gravel:'#8f8272', gravelLight:'#a0917d', brick:'#a35d48', brickDark:'#8b5043',
  road:'#454f59', roadLight:'#4d5964', curb:'#c6bb9e', stripe:'#f8e9c8',
  ochre:'#edbc59', park:'#a89d79', parkLight:'#bdb58f', edging:'#738068',
  farmGate:'#797d6d', farmGateLight:'#8b907c', freightApron:'#687581',
  prep:'#8b6a4d', prepEdge:'#c59c63',
}).map(([id,hex])=>[id,color(hex)]));

function createDressing(id,{finished,delivered},links) {
  const vertices=[], tints=[], faces=[];
  function stamp({curve,length}, d0,d1,l0,l1,tint,lift=0) {
    if(d1-d0<.02)return;
    const base=vertices.length/3;
    for (const d of [d0,d1]) {
      const u=THREE.MathUtils.clamp(d/length,0,1), p=curve.getPointAt(u), t=curve.getTangentAt(u);
      for (const l of [l0,l1]) {
        const x=p.x+t.z*l,z=p.z-t.x*l;
        vertices.push(x,elevation(x,z)+.112+lift,z);
        tints.push(tint.r,tint.g,tint.b);
      }
    }
    faces.push(base,base+2,base+1,base+1,base+2,base+3);
  }
  function strip(road,a,b,l0,l1,tint,step=.6,lift=0,alternate=tint) {
    let i=0;
    for(let d=a;d<b;d+=step,i++) stamp(road,d,Math.min(d+step,b),l0,l1,i%5===2?alternate:tint,lift);
  }

  for(const road of dressings[id]) {
    const {type,branch,length}=road, a=road.from*length,b=road.to*length;
    const farm=type==='farm', freight=type==='freight';
    const w=branch?.49:.99;
    // Farms and nature paths keep broad dirt shoulders. Early surfaces are
    // short frontage patches rather than resurfacing every rural lane.
    if(finished===1) {
      const junctionLength=farm?4.4:freight?5.8:6.2;
      const c=id==='agriculture'&&!branch?b-junctionLength*.5:(a+b)*.5;
      const x=Math.max(a,c-junctionLength/2),y=Math.min(b,c+junctionLength/2);
      strip(road,x,y,-w*.82,w*.82,colors.mortar);
      for(let d=x;d<y;d+=.42) {
        const shift=(Math.round(d/.42)%2)*.06;
        for(let side=-1;side<=1;side++) {
          const mid=w*.53*side+shift;
          stamp(road,d+.025,Math.min(y,d+.385),mid-w*.235,mid+w*.235,
            side===0?colors.stoneLight:colors.stone,.015);
        }
      }
    } else if(finished===2) {
      const inner=farm?w*.68:w*.9;
      strip(road,a,b,-inner,inner,colors.gravel,.57,0,colors.gravelLight);
      for(const side of [-1,1]) for(let d=a;d<b;d+=.55) {
        const innerEdge=side*(inner-.02), outerEdge=side*(inner+.08);
        stamp(road,d,Math.min(b,d+.5),Math.min(innerEdge,outerEdge),Math.max(innerEdge,outerEdge),
          Math.round(d/.55)%4===0?colors.brickDark:colors.brick,.015);
      }
      if(freight) for(let d=b-2.3;d<b-.1;d+=.28) {
        stamp(road,d,d+.16,-inner,inner,colors.brickDark,.019);
      }
    } else if(finished===3) {
      const inner=farm?w*.68:w*.87;
      strip(road,a,b,-inner,inner,farm?colors.park:colors.road,.55,0,farm?colors.parkLight:colors.roadLight);
      for(const side of [-1,1]) {
        const innerEdge=side*(inner-.025),outerEdge=side*(inner+(farm?.07:.13));
        strip(road,a,b,Math.min(innerEdge,outerEdge),Math.max(innerEdge,outerEdge),
          farm?colors.edging:colors.curb,.53,.016);
      }
      if(!farm&&!branch) {
        for(let d=a+1.05;d<b-(freight?3.8:1.1);d+=freight?1.23:1.7) {
          stamp(road,d,d+(freight?.78:.65),-.041,.041,freight?colors.ochre:colors.stripe,.024);
        }
      }
      // Compact raised-looking paint at the district approaches, not a new
      // crossing across the parallel tracks. Farm paint only at the central fork.
      if((!branch&&!farm)||(id==='agriculture'&&!branch)) {
        const farmGate=id==='agriculture';
        const crossing=farmGate?b-.67:id==='commerce'?b-2.6:a+.62;
        if(farmGate) {
          strip(road,b-2.8,b,-w*.86,w*.86,colors.farmGate,.38,.011,colors.farmGateLight);
        }
        if(id==='commerce') {
          strip(road,b-3.5,b,-w*.84,w*.84,colors.freightApron,.38,.01);
          for(const side of [-1,1]) for(let k=0;k<4;k++) {
            const edge=side*.71;
            stamp(road,b-4+k*.61,b-3.74+k*.61,edge-.1,edge+.1,colors.ochre,.024);
          }
        }
        for(let j=-2;j<=2;j++) {
          const far=inner*.77*j/2;
          stamp(road,crossing-.31,crossing+.31,far-inner*.11,far+inner*.11,
            freight?colors.ochre:colors.stripe,.024);
        }
      }
    }
  }
  for(const {road} of links){
    const a=road.from*road.length,b=road.to*road.length, farm=road.type==='farm';
    const inner=farm?.69:.855;
    strip(road,a,b,-inner,inner,farm?colors.park:colors.road,.67,.008,farm?colors.parkLight:colors.roadLight);
    for(const side of [-1,1]){
      const from=side*(inner-.03),to=side*(inner+(farm?.06:.13));
      strip(road,a,b,Math.min(from,to),Math.max(from,to),farm?colors.edging:colors.curb,.72,.023);
    }
    if(!farm)for(let d=a+.7;d<b-.6;d+=1.65)
      stamp(road,d,d+.54,-.039,.039,colors.stripe,.027);
  }

  if(delivered>finished) {
    const [first]=dressings[id];
    const d=patchStart(id,first);
    const w=first.branch?.37:.54;
    strip(first,d,d+1.52,-w,w,colors.prep,.31,.036);
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      const r=side*(w+.05);
      stamp(first,d+i*.51,d+i*.51+.44,r-.06,r+.06,colors.prepEdge,.044);
    }
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  geom.setIndex(faces);
  geom.computeVertexNormals();
  return geom;
}

export function installEraRoads(scene) {
  const roadGroup=new THREE.Group();
  roadGroup.name='Era road surfaces';
  scene.add(roadGroup);
  const material=new THREE.MeshStandardMaterial({roughness:.97,vertexColors:true});
  const meshes=new Map(), signatures=new Map();
  return {
    sync(state) {
      let changed=false;
      const all=roadStages(state);
      for(const [id,status] of Object.entries(all)) {
        const links=status.finished===3?modernLinks.filter(link=>link.owner===id&&all[link.neighbor].finished===3):[];
        const key=status.finished*4+status.delivered+links.length*16;
        if((signatures.get(id)??0)===key) continue;
        signatures.set(id,key);
        const old=meshes.get(id);
        if(old) {
          roadGroup.remove(old);
          old.geometry.dispose();
          meshes.delete(id);
        }
        if(key) {
          const mesh=new THREE.Mesh(createDressing(id,status,links),material);
          mesh.name=`Era road: ${id}`;
          mesh.receiveShadow=true;
          roadGroup.add(mesh);
          meshes.set(id,mesh);
        }
        changed=true;
      }
      return changed;
    }
  };
}
