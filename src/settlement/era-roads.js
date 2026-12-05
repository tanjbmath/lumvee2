import {roadMeshData} from './road-drape.js';
import * as THREE from 'three';
import { medievalEra, industrialEra, modernEra, spaceEra } from './building-eras.js';
import { fixedBranchIndices, roadPaths } from './layout.js';
import { plotRoadFeeder, plotRoads } from './plot-roads.js';
import { branchRoadPaths, dirtRoadColor, elevation, fixedBranchColor, terrainRoadDraper } from './landscape.js';

const stages = [null, medievalEra, industrialEra, modernEra, spaceEra];
const rank = era => Math.max(0, stages.indexOf(era));
const main = i => i;
const branch = i => roadPaths.length + i;

// [Existing route, axis to clip, start, end, character]. Layout and pathfinding
// continue to use the original roads; these are surface treatments only.
const stretches = {
  industry: [[main(1),'z',-22,-1.35,'street'], [branch(0),'z',-5.2,-1,'lane'], [main(1),'z',-25.06,-21.94,'street']],
  residential: [[main(0),'x',1.35,15,'street'], [branch(1),'z',-4.7,-1.4,'lane'], [branch(2),'z',-4.9,-1.3,'lane']],
  agriculture: [[main(0),'x',-20.5,-1.35,'farm'], [branch(3),'z',1.6,5.65,'farm'], [branch(5),'x',-32.10,-29.12,'farm']],
  entertainment: [[main(0),'x',15,25.6,'street'], [branch(4),'z',1.25,5.25,'lane']],
  education: [[main(3),'x',5,29,'street'], [branch(6),'z',-30.1,-25.6,'lane'], [main(2),'z',-26.6,-23.67,'lane']],
  commerce: [[main(0),'x',34.5,58,'freight'], [branch(7),'z',-5.65,-1.05,'freight']],
  environment: [[main(2),'z',3.7,24.5,'farm'], [branch(8),'z',1.55,6.95,'farm'], [branch(9),'z',3.9,12.9,'farm']],
  healthcare: [[main(1),'z',27,43.1,'street'], [branch(10),'x',2.4,12.65,'lane'],[main(1),'z',43.08,43.92,'street']],
};
const districtIds = Object.keys(stretches);
// The most developed finished site determines the shared frontage. A delivered
// upgrade can prep one patch without re-styling the district prematurely.
export function roadStages(state) {
  const status = Object.fromEntries(districtIds.map(id=>[id,{finished:0,delivered:0}]));
  for (const pose of [...(state.buildings??[]),...(state.storedBuildings??[])]) {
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
const dressings = Object.fromEntries(Object.entries(stretches).map(([id,list])=>[id,list.filter(([route])=>route<roadPaths.length||fixedBranchIndices.includes(route-roadPaths.length)).map(prepareStretch)]));

// Join finished Medieval stone roads and Modern/Space approaches without
// repaving a connection whose next district is still in Forest.
const roadLinks=[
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
  prep:'#a77e52', prepEdge:'#d5a872',
  space:'#4a606d', spaceLight:'#586e79', spaceEdge:'#88b5b1',
  spacePark:'#9aa08b', spaceParkLight:'#aab7a2', spaceParkEdge:'#628f83',
  spaceStripe:'#c7e8dd', spaceGate:'#748d85', spaceGateLight:'#89a298', spaceApron:'#5e7c84',
}).map(([id,hex])=>[id,color(hex)]));

const stonePaving={color:colors.stone,mortar:colors.mortar,
  stones:[colors.stone,colors.stoneLight,colors.stone]};

function createDressing(id,{finished,delivered},links,plot,plotCoat) {
  const vertices=[], tints=[], quads=[], coats=[];
  function stamp({curve,length,from:start,to:end}, d0,d1,l0,l1,tint,lift=0) {
    if(d1-d0<.02)return;
    const base=vertices.length/3;
    for (const d of [d0,d1]) {
      const u=THREE.MathUtils.clamp(d/length,0,1), p=curve.getPointAt(u), t=curve.getTangentAt(u);
      for (const l of [l0,l1]) {
        const x=p.x+t.z*l,z=p.z-t.x*l;
        vertices.push(x,.112+finished*.012+lift,z);
        tints.push(tint.r,tint.g,tint.b);
      }
    }
    const from=start*length, to=end*length;
    quads.push({base,along:THREE.MathUtils.clamp((d1-from)/(to-from),0,1)});
  }
  function strip(road,a,b,l0,l1,tint,step=.6,lift=0,alternate=tint, groundCoat=false) {
    let i=0;
    for(let d=a;d<b;d+=step,i++) {
      const end=Math.min(d+step,b), shade=i%5===2?alternate:tint;
      const base=vertices.length;
      stamp(road,d,end,l0,l1,shade,lift);
      if(groundCoat&&vertices.length>base)coats.push({base,
        ...(groundCoat===true?{color:shade}:groundCoat),
        lift:.112+finished*.012+lift,paved:finished>0,stage:finished});
    }
  }

  function cobbles(road,a,b,half,lift=0,paving=stonePaving){
    strip(road,a,b,-half,half,paving.mortar,.45,lift,paving.mortar,paving);
    const columns=half>.6?3:1, across=half*2/columns;
    for(let d=a,row=0;d<b;d+=.59,row++){
      for(let col=0;col<columns;col++){
        const left=-half+col*across,offset=col%2?.20:0;
        const tone=paving.stones[(row+col)%4===2?1:0];
        const from=Math.max(a,d-offset),to=Math.min(b,d-offset+.59);
        stamp(road,from+.025,to-.025,left+.026,left+across-.026,tone,lift+.014);
        if(col%2&&to<b&&d+.59>=b){
          stamp(road,to+.025,b-.025,left+.026,left+across-.026,paving.color,lift+.014);
        }
      }
    }
  }

  if(plot){
    const {length,half}=plot;
    // A narrower continuation, not a contrasting overlay: no preparation
    // swatches, paint bars or curb lines on a finished purchased-plot lane.
    const lift=finished?-.027:-.020;
    if(plotCoat.stones)cobbles(plot,0,length,half,lift,plotCoat);
    else strip(plot,0,length,-half,half,plotCoat.color,.49,lift,plotCoat.color,true);
  }
  for(const road of dressings[id]??[]) {
    const {type,branch,length}=road, a=road.from*length,b=road.to*length;
    const farm=type==='farm', freight=type==='freight';
    const w=branch?.49:.99;
    if(finished===1) {
      cobbles(road,a,b,w*(farm?.84:.98));
    } else if(finished===2) {
      const inner=farm?w*.68:w*.9;
      strip(road,a,b,-inner,inner,colors.gravel,.57,0,colors.gravelLight,true);
      for(const side of [-1,1]) for(let d=a;d<b;d+=.55) {
        const innerEdge=side*(inner-.02), outerEdge=side*(inner+.08);
        stamp(road,d,Math.min(b,d+.5),Math.min(innerEdge,outerEdge),Math.max(innerEdge,outerEdge),
          Math.round(d/.55)%4===0?colors.brickDark:colors.brick,.015);
      }
      if(freight) for(let d=b-2.3;d<b-.1;d+=.28) {
        stamp(road,d,d+.16,-inner,inner,colors.brickDark,.019);
      }
    } else if(finished>=3) {
      const future=finished===4;
      const inner=farm?w*.68:w*.87;
      strip(road,a,b,-inner,inner,farm?(future?colors.spacePark:colors.park):(future?colors.space:colors.road),.55,0,
        farm?(future?colors.spaceParkLight:colors.parkLight):(future?colors.spaceLight:colors.roadLight),true);
      for(const side of [-1,1]) {
        const innerEdge=side*(inner-.025),outerEdge=side*(inner+(farm?.07:.13));
        strip(road,a,b,Math.min(innerEdge,outerEdge),Math.max(innerEdge,outerEdge),
          farm?(future?colors.spaceParkEdge:colors.edging):(future?colors.spaceEdge:colors.curb),.53,.016);
      }
      if(!farm&&!branch) {
        for(let d=a+1.05;d<b-(freight?3.8:1.1);d+=freight?1.23:1.7) {
          stamp(road,d,d+(freight?.78:.65),-.041,.041,freight?colors.ochre:future?colors.spaceStripe:colors.stripe,.024);
        }
      }
      // Compact raised-looking paint at the district approaches, not a new
      // crossing across the parallel tracks. Farm paint only at the central fork.
      if((!branch&&!farm)||(id==='agriculture'&&!branch)) {
        const farmGate=id==='agriculture';
        const crossing=farmGate?b-.67:id==='commerce'?b-2.6:a+.62;
        if(farmGate) {
          strip(road,b-2.8,b,-w*.86,w*.86,future?colors.spaceGate:colors.farmGate,.38,.011,future?colors.spaceGateLight:colors.farmGateLight,true);
        }
        if(id==='commerce') {
          strip(road,b-3.5,b,-w*.84,w*.84,future?colors.spaceApron:colors.freightApron,.38,.01,future?colors.spaceApron:colors.freightApron,true);
          for(const side of [-1,1]) for(let k=0;k<4;k++) {
            const edge=side*.71;
            stamp(road,b-4+k*.61,b-3.74+k*.61,edge-.1,edge+.1,colors.ochre,.024);
          }
        }
        for(let j=-2;j<=2;j++) {
          const far=inner*.77*j/2;
          stamp(road,crossing-.31,crossing+.31,far-inner*.11,far+inner*.11,
            freight?colors.ochre:future?colors.spaceStripe:colors.stripe,.024);
        }
      }
    }
  }
  for(const {road,stage} of links){
    const future=stage===4;
    const a=road.from*road.length,b=road.to*road.length, farm=road.type==='farm';
    if(stage===1){cobbles(road,a,b,farm?.83:.97,.006);continue;}
    const inner=farm?.69:.855;
    strip(road,a,b,-inner,inner,farm?(future?colors.spacePark:colors.park):(future?colors.space:colors.road),.67,.008,
      farm?(future?colors.spaceParkLight:colors.parkLight):(future?colors.spaceLight:colors.roadLight),true);
    for(const side of [-1,1]){
      const from=side*(inner-.03),to=side*(inner+(farm?.06:.13));
      strip(road,a,b,Math.min(from,to),Math.max(from,to),farm?(future?colors.spaceParkEdge:colors.edging):(future?colors.spaceEdge:colors.curb),.72,.023);
    }
    if(!farm)for(let d=a+.7;d<b-.6;d+=1.65)
      stamp(road,d,d+.54,-.039,.039,future?colors.spaceStripe:colors.stripe,.027);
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
  const geom=new THREE.BufferGeometry(), mesh=roadMeshData(), ends=[];
  const draper=terrainRoadDraper();
  quads.sort((a,b)=>a.along-b.along);
  for(const {base} of quads){
    const points=[0,1,2,3].map(i=>{
      const k=(base+i)*3;
      return [vertices[k],vertices[k+2],vertices[k+1]];
    });
    const coat={r:tints[base*3],g:tints[base*3+1],b:tints[base*3+2]};
    const emit=(x,y,z)=>mesh.add(x,y,z,coat);
    draper.triangle([points[0],points[2],points[1]],emit);
    draper.triangle([points[1],points[2],points[3]],emit);
    ends.push(mesh.indices.length);
  }
  geom.setAttribute('position',new THREE.Float32BufferAttribute(mesh.positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(mesh.colors,3));
  geom.setIndex(mesh.indices);
  geom.userData.segments=quads.map(quad=>quad.along);
  geom.userData.ends=ends;
  geom.userData.coats=coats;
  geom.userData.coatPoints=vertices;
  geom.computeVertexNormals();
  return geom;
}

const plotCurves=new Map();
function plotCurve(id,points){
  if(!plotCurves.has(id)){
    const vertices=points.map(([x,z])=>new THREE.Vector3(x,0,z));
    // Round tight turns without spline overshoot into building clearings.
    const route=new THREE.CurvePath();
    let last=vertices[0];
    for(let i=1;i<vertices.length-1;i++){
      const corner=vertices[i], next=vertices[i+1];
      const inPoint=corner.clone().lerp(last,Math.min(.30/last.distanceTo(corner),.33));
      const outPoint=corner.clone().lerp(next,Math.min(.30/next.distanceTo(corner),.33));
      route.add(new THREE.LineCurve3(last,inPoint));
      route.add(new THREE.QuadraticBezierCurve3(inPoint,corner,outPoint));last=outPoint;
    }
    route.add(new THREE.LineCurve3(last,vertices.at(-1)));
    plotCurves.set(id,{curve:route,length:route.getLength(),from:0,to:1,half:id==='beach'?.22:.38});
  }
  return plotCurves.get(id);
}
// Match the existing narrow coats when a reserve reaches beyond the original
// arterial-road samples. Roofs and decorative flags never affect this choice.
export function reserveRoadCoat({stage,park}){
  if(stage===1)return {...stonePaving,lift:.114,paved:true};
  if(stage===2)return {color:colors.gravel,lift:.125,paved:true};
  if(stage>=3)return {color:park ? (stage===4?colors.spacePark:colors.park) : (stage===4?colors.space:colors.road),lift:.139,paved:true};
  return {color:color(dirtRoadColor),lift:.085,paved:false};
}
const duration=7.2;
const revealCount=(geometry,progress)=>{
  const marks=geometry.userData.segments;
  let low=0,high=marks.length;
  while(low<high){const mid=(low+high)>>>1;if(marks[mid]<=progress)low=mid+1;else high=mid;}
  return geometry.userData.ends[low-1]??0;
};

const bareRoads={
  main:{color:color(dirtRoadColor),lift:.085,paved:false,stage:0},
  branch:{color:color(fixedBranchColor),lift:.078,paved:false,stage:0},
};

// A junction inherits the coat that is actually laid at its tie-in, not
// the district label. Omit paint and curb quads from this lookup.
const coatSides=[[0,3],[3,9],[9,6],[6,0]];
function containsCoat(points,base,x,z,padding){
  let positive=false,negative=false;
  for(const [a,b] of coatSides){
    const dx=points[base+b]-points[base+a],dz=points[base+b+2]-points[base+a+2];
    const side=dx*(z-points[base+a+2])-dz*(x-points[base+a]);
    const inset=padding*Math.hypot(dx,dz);
    positive||=side>inset;negative||=side<-inset;
    if(positive&&negative)return false;
  }
  return true;
}

export function installEraRoads(scene) {
  const group=new THREE.Group();
  group.name='Era road surfaces';
  scene.add(group);
  const material=new THREE.MeshStandardMaterial({roughness:.97,vertexColors:true});
  const meshes=new Map(), signatures=new Map(), changes=new Map();
  let initialized=false, revision=0;
  function dispose(mesh){
    if(!mesh)return;
    group.remove(mesh);mesh.geometry.dispose();
  }
  function put(id,key,stage,geometry,route,kind){
    const previous=signatures.get(id)?.stage??0;
    signatures.set(id,{key,stage});
    const pending=changes.get(id);
    if(pending){dispose(pending.old);changes.delete(id);}
    const old=meshes.get(id);
    if(!geometry){dispose(old);meshes.delete(id);return;}
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=`Era road: ${id}`;mesh.receiveShadow=true;group.add(mesh);meshes.set(id,mesh);
    if(kind && route && geometry.index.count){
      if(old)old.position.y=-.025;
      mesh.geometry.setDrawRange(0,0);
      changes.set(id,{id,mesh,old,route,time:0,kind,stage,previous});
    }else dispose(old);
  }
  function surfaceAt({x,z,baseRoad},includePlots=true){
    let exact=null,near=null;
    for(const [id,{geometry}] of meshes){
      if(!includePlots&&id.startsWith('plot-'))continue;
      const points=geometry.userData.coatPoints;
      for(const coat of geometry.userData.coats){
        if(exact&&coat.lift<exact.lift)continue;
        const {base}=coat;
        if(Math.abs(x-points[base])>3||Math.abs(z-points[base+2])>3)continue;
        if(containsCoat(points,base,x,z,.001))exact=coat;
        else if((!near||coat.lift>=near.lift)&&containsCoat(points,base,x,z,.12))near=coat;
      }
    }
    return exact??near??bareRoads[baseRoad==='branch'?'branch':'main'];
  }
  return {
    get revision(){return revision;},
    surfaceAt,
    sync(state,animate=false) {
      let changed=false;
      const all=roadStages(state);
      for(const [id,status] of Object.entries(all)) {
        const links=roadLinks.filter(link=>{
          if(link.owner!==id)return false;
          const next=all[link.neighbor].finished;
          return (status.finished===1&&next===1)||(status.finished>=3&&next>=3);
        }).map(link=>({...link,stage:Math.min(status.finished,all[link.neighbor].finished)}));
        const key=status.finished||status.delivered
          ? [status.finished,status.delivered,...links.map(link=>link.neighbor+link.stage)].join(':') : 0;
        if((signatures.get(id)?.key??0)===key) continue;
        const previous=signatures.get(id);
        // A newly connected Modern stretch also gets a reveal, without
        // relaying an unchanged district's main road.
        const eraChange=status.finished>(previous?.stage??0);
        const addedLinks=links.filter(link=>!previous?.links?.some(old=>old.neighbor===link.neighbor&&old.stage===link.stage));
        const kind=animate&&initialized&&(eraChange||addedLinks.length)?'upgrade':null;
        if(kind&&!eraChange){
          // Keep the finished district static while its new crossing is paved.
          const old=meshes.get(id);dispose(old);meshes.delete(id);
          put(id,key,status.finished,createDressing(id,status,links.filter(link=>!addedLinks.includes(link))),null,null);
          const linkId=`link-${id}`;
          put(linkId,key,status.finished,createDressing('',{finished:status.finished,delivered:0},addedLinks),addedLinks[0].road,'upgrade');
        }else{
          put(id,key,status.finished,key?createDressing(id,status,links):null,dressings[id][0],kind);
          if(meshes.has(`link-${id}`))put(`link-${id}`,0,0,null,null,null);
        }
        signatures.get(id).links=links;
        changed=true;
      }
      const active=new Set();
      const feederCoats=new Map();
      for(const [id,,,points] of plotRoads(state.ownedPlots)){
        const key=`plot-${id}`,feeder=plotRoadFeeder(id);
        if(!feederCoats.has(feeder))feederCoats.set(feeder,surfaceAt(feeder,false));
        const coat=feederCoats.get(feeder),stage=coat.stage;
        const finishKey=`${stage}:${coat.color.getHexString()}`;
        active.add(key);
        const previous=signatures.get(key);
        if(previous?.key===finishKey)continue;
        const route=plotCurve(id,points);
        put(key,finishKey,stage,createDressing('',{finished:stage,delivered:0},[],route,coat),route,
          animate&&initialized?previous?'upgrade':'new':null);
        changed=true;
      }
      for(const id of meshes.keys())if(id.startsWith('plot-')&&!active.has(id)){
        put(id,0,0,null,null,null);signatures.delete(id);changed=true;
      }
      initialized=true;
      if(changed)revision++;
      return changed;
    },
    step(dt,reduceMotion=false){
      let actor=null;
      for(const entry of changes.values()){
        entry.time+=reduceMotion?duration:Math.max(0,dt);
        const progress=THREE.MathUtils.clamp((entry.time-1.05)/(duration-1.65),0,1);
        entry.mesh.geometry.setDrawRange(0,revealCount(entry.mesh.geometry,progress));
        if(entry.time>=duration){
          entry.mesh.geometry.setDrawRange(0,Infinity);dispose(entry.old);changes.delete(entry.id);
          continue;
        }
        const {route}=entry;
        // The paver works at fixed stations, then walks to the next patch.
        const workTime=THREE.MathUtils.clamp((entry.time-1.05)/1.50,0,3);
        const fraction=workTime%1;
        const walking=fraction>.60&&entry.time<5.55;
        const along=(Math.floor(workTime)+THREE.MathUtils.smoothstep(fraction,.60,1))*.30;
        const u=THREE.MathUtils.lerp(route.from,route.to,.075+along);
        const p=route.curve.getPointAt(u), t=route.curve.getTangentAt(u);
        const start=THREE.MathUtils.lerp(route.from,route.to,.025);
        const base=route.curve.getPointAt(start), direction=route.curve.getTangentAt(start);
        const shoulder=entry.id.startsWith('plot-')?.58:.78;
        if(!actor)actor={x:p.x+t.z*shoulder,z:p.z-t.x*shoulder,
          facing:walking?Math.atan2(t.x,t.z):Math.atan2(-t.z,t.x),walk:walking,
          materials:{x:base.x-direction.z*.78,z:base.z+direction.x*.78,
            facing:Math.atan2(-direction.z,direction.x)},
          jobId:entry.id,progress,stage:entry.stage,kind:entry.kind,time:entry.time};
      }
      return actor;
    },
  };
}
