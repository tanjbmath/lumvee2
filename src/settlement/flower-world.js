import * as THREE from 'three';
import {flowerDay,flowerRipe,flowers,fernbankSpace,findFernBed} from './flowers.js';

const urls=Object.fromEntries(Object.entries(import.meta.glob('../assets/fernbank/*.glb.gz',
  {eager:true,query:'?url',import:'default'})).map(([path,url])=>[path.split('/').at(-1).replace('.glb.gz',''),url]));
const colors={wood:'#a3704b',soil:'#776143',leaf:'#7fbd65',stem:'#467952',glass:'#87cbba'};
export function createFlowerWorld(scene,state,loader,elevation,invalidate){
  const modelCache=new Map(),nodes=new Map();
  const geo={soil:new THREE.CylinderGeometry(.58,.52,.15,9),bud:new THREE.IcosahedronGeometry(1,0),
    stalk:new THREE.CylinderGeometry(.026,.046,.44,6),wing:new THREE.SphereGeometry(1,6,4)};
  const materials=new Map();
  const mat=color=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.8}));return materials.get(color);};
  const make=(geometry,color,group,x,y,z,sx=1,sy=sx,sz=sx)=>{
    const m=new THREE.Mesh(geometry,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  };
  function getModel(kind){
    if(modelCache.has(kind))return modelCache.get(kind);
    if(!Object.hasOwn(urls,kind))return Promise.resolve(null);
    const promise=(async()=>{
      const r=await fetch(urls[kind]);if(!r.ok||!r.body)throw new Error('Flower asset unavailable');
      const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const {scene:flower}=await loader.parseAsync(data,'');
      flower.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      return flower;
    })().catch(error=>{console.warn('Could not load flower',kind,error);modelCache.delete(kind);return null;});
    modelCache.set(kind,promise);return promise;
  }
  function setBloom(entry,kind){
    if(entry.kind===kind)return;
    entry.kind=kind;
    getModel(kind).then(model=>{
      if(!model||entry.kind!==kind)return;
      entry.mesh=model.clone(true);entry.group.add(entry.mesh);
      if(entry.sprout)entry.sprout.visible=false;
      invalidate();
    });
  }
  function init(rec,bed){
    const group=new THREE.Group();scene.add(group);
    const entry={group,mesh:null,kind:null,sprout:null,butterfly:null};
    if(bed){
      make(geo.soil,colors.wood,group,0,.075,0,1.04,1,1.04);
      make(geo.soil,colors.soil,group,0,.136,0,.91,.58,.91);
      entry.sprout=new THREE.Group();group.add(entry.sprout);
      make(geo.stalk,colors.stem,entry.sprout,0,.29,0);
      make(geo.bud,colors.leaf,entry.sprout,.092,.40,-.030,.117,.041,.065).rotation.z=.38;
      make(geo.bud,colors.leaf,entry.sprout,-.10,.32,.027,.113,.041,.062).rotation.z=-.36;
      make(geo.bud,'#a9cb62',entry.sprout,0,.51,0,.086,.105,.086);
    }else setBloom(entry,rec.kind);
    return entry;
  }
  function flutter(entry,kind){
    if(entry.butterfly)return entry.butterfly;
    const group=new THREE.Group();entry.group.add(group);
    const hue=flowers[kind]?.zodiac?'#e0a56c':'#b3a3df';
    const wings=[-1,1].map(n=>make(geo.wing,hue,group,n*.092,.005,0,.095,.032,.074));
    make(geo.bud,'#524650',group,0,.009,0,.022,.030,.092);
    return entry.butterfly={group,wings};
  }
  const box=new THREE.BoxGeometry(1,1,1);
  let station=null,ghost=null,marker=null,stationSpot=null,stationStamp='';
  function sync(preview,dt,reduced){
    const g=state.garden;
    const want=new Set();
    const now=Date.now();
    function draw(rec,bed){
      if(rec.x===null||!Number.isFinite(rec.x)||!Number.isFinite(rec.z))return;
      want.add(rec.id);
      let entry=nodes.get(rec.id);
      if(!entry){entry=init(rec,bed);nodes.set(rec.id,entry);}
      entry.group.visible=preview?.id!==rec.id;
      entry.group.position.set(rec.x,elevation(rec.x,rec.z)+.02,rec.z);
      entry.group.rotation.y=rec.angle??0;
      if(bed){
        const fernPlant=villageFlowerVisual(state,rec);
        if(entry.sprout)entry.sprout.visible=!entry.mesh&&fernPlant;
        const ratio=rec.plantedAt===null?0:Math.min(1,Math.max(0,(now-rec.plantedAt)/flowerDay));
        entry.sprout?.scale.setScalar(.57+.42*ratio);
        if(flowerRipe(rec,now))setBloom(entry,rec.bloom);
        if(entry.mesh)entry.mesh.position.y=.195;
      }
      if(!bed&&entry.mesh&&(!reduced)){
        const active=(state.time+rec.x*2+rec.z*3)%48<8;
        if(active&&!entry.butterfly)flutter(entry,rec.kind);
        if(entry.butterfly){
          const {group,wings}=entry.butterfly,t=state.time+rec.x;
          group.visible=active;
          if(active){group.position.set(.38*Math.sin(t*1.4),1.25+.23*Math.cos(t*1.7),.37*Math.cos(t*1.4));group.rotation.y=t*1.4;
            wings.forEach((w,i)=>w.rotation.z=(i===0?1:-1)*Math.sin(t*15)*.84);}
        }
      }
    }
    for(const p of g?.beds??[])draw(p,true);
    for(const p of g?.placed??[])draw(p,false);
    for(const [id,entry] of nodes)if(!want.has(id)){scene.remove(entry.group);nodes.delete(id);}
    const space=Boolean(g&&fernbankSpace(state));
    if(space){
      const stamp=state.buildings.filter(p=>p.sector==='environment').map(p=>p.id+':'+p.x+':'+p.z).join('|')+'/'+(state.reserveTiers?.environment??0);
      if(stationStamp!==stamp){stationStamp=stamp;stationSpot=findFernBed(state);}
    }
    const bed=stationSpot;
    const advanced=Boolean(bed&&space);
    if(advanced&&!station){
      station=new THREE.Group();scene.add(station);
      make(box,'#e4dfb6',station,0,.46,0,.47,.49,.27);
      make(box,'#688687',station,0,.73,0,.56,.075,.36);
      make(box,colors.glass,station,0,.51,.14,.30,.14,.028);
      make(geo.stalk,'#627f71',station,.16,.86,.04,.63,.71,.63);
      make(geo.bud,'#f3ce78',station,.16,1.0,.04,.068,.064,.068);
    }
    if(station){station.visible=advanced;if(advanced){const x=bed.x-.22,z=bed.z-.69;station.position.set(x,elevation(x,z),z);}}
  }
  let selection=null;
  function preview(rec,valid){
    selection=rec;
    if(ghost&&(!rec||ghost.kind!==rec.flowerKind)){scene.remove(ghost.group);ghost=null;}
    if(rec){
      if(!ghost){ghost=init({kind:rec.flowerKind},false);}
      ghost.group.position.set(rec.x,elevation(rec.x,rec.z)+.025,rec.z);ghost.group.rotation.y=rec.angle??0;
      if(!marker){marker=new THREE.Mesh(new THREE.CircleGeometry(.52,18).rotateX(-Math.PI/2),
        new THREE.MeshBasicMaterial({color:'#7fff8a',transparent:true,opacity:.60,depthWrite:false}));scene.add(marker);}
      marker.position.copy(ghost.group.position);marker.position.y+=.03;
      marker.material.color.set(valid?'#7fff8a':'#ff744d');
    }
    if(marker)marker.visible=Boolean(rec);
    invalidate();
  }
  return { sync:(dt,reduced)=>sync(selection,dt,reduced),preview };
}
// Soil is visible while Fern works; the seedling emerges after she waters it.
const villageFlowerVisual=(_state,bed)=>bed.plantedAt!==null;
