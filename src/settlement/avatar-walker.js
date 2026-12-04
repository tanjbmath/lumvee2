import {sectors,distance,buildings} from './definitions.js';
import {entrance,makeNavigation} from './layout.js';
import {plotWalkName,plotWalkStations} from './plot-walk.js';
import {avatarLook} from './avatar-profile.js';

// The town chieftain has a purpose at each district but never occupies a work slot
// or contributes production. This is transient and is not part of a save.
const visits=Object.freeze([
  ['residential','Greeting neighbours'],['entertainment','Stopping by the village green'],
  ['agriculture','Looking in on the harvest'],['industry','Visiting the workshops'],
  ['education','Stopping by the school'],['commerce','Looking around the market'],
  ['environment','Walking among the saplings'],['healthcare','Visiting the clinic garden'],
]);
const finish = (state,id) => state.buildings.find(pose=>pose.sector===id&&buildings[pose.kind]?.indoor);
const layoutSignature=state=>JSON.stringify([state.ownedPlots,state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle]),state.jobs.map(j=>[j.id,j.pose.x,j.pose.z])]);

export function createPlayerWalker(state,{profile={},routePlan=null,beforeWalk=1.4}={}){
  const person={id:'player-envoy',name:'Your chieftain',avatarKind:'player',facing:.28,x:4.2,z:-1.3,moving:false,sector:'residential',activity:'Setting out around the village',...profile};
  let map=null,revision='',refresh=0,route=[],stops=[],stopIndex=0,pause=beforeWalk;
  const layout=()=>{
    const key=layoutSignature(state);
    if(key===revision)return;
    revision=key;
    map=makeNavigation([...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)],state.ownedPlots);
    const safe=map.project(person);
    person.x=safe.x;person.z=safe.z;
    stops=routePlan??[...visits,...state.ownedPlots.map(id=>[id,`Exploring ${plotWalkName(id)}`])];
    route=[];
  };
  layout();
  function seek(){
    for(let misses=0;misses<stops.length;misses++){
      const [id,activity]=stops[stopIndex++%stops.length];
      let path=null;
      if(Object.hasOwn(sectors,id)){
        const def=sectors[id],house=finish(state,id);
        const raw=house?entrance(house,1.8,.55):{x:def.badge[0],z:def.badge[1]};
        path=map.route(person,map.project(raw));
      }else if(!routePlan&&state.ownedPlots.includes(id)){
        const station=plotWalkStations(map,id);
        if(station){
          const first=station.enter&&map.route(person,station.enter);
          path=first?[...first,station.view]:map.route(person,station.view);
        }
      }
      if(!path?.length)continue;
      route=path;person.sector=id;person.activity=activity;return true;
    }
    return false;
  }
  function step(seconds){
    const dt=Math.max(0,Math.min(.25,Number.isFinite(seconds)?seconds:0));
    if(!dt)return;
    refresh+=dt;
    if(refresh>=1){refresh=0;layout();}
    if(pause>0){pause-=dt;person.moving=false;return;}
    if(!route.length&&!seek()){pause=2;person.moving=false;return;}
    let left=dt*2.42;
    person.moving=true;
    while(route.length&&left>0){
      const to=route[0], gap=distance(person,to);
      if(gap>.015)person.facing=Math.atan2(to.x-person.x,to.z-person.z);
      if(gap<=left){person.x=to.x;person.z=to.z;left-=gap;route.shift();}
      else {person.x+=(to.x-person.x)*left/gap;person.z+=(to.z-person.z)*left/gap;left=0;}
    }
    if(!route.length){person.moving=false;pause=1.8;}
  }
  let lastStorage,look;
  return {person,step,look(){
    if(!look || lastStorage!==state.avatar){lastStorage=state.avatar;look=avatarLook(state.avatar);}
    return look;
  }};
}
