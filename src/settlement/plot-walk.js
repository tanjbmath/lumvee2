import {landPlots} from './definitions.js';
import {plotRoads} from './plot-roads.js';

const localLanes=Object.fromEntries(Object.keys(landPlots).map(id=>[id,plotRoads([id])[0][3]]));
export const plotWalkName=id=>landPlots[id]?.name;
function inPlot({x,z},[left,right,top,bottom]){
  return x>left+.14 && x<right-.14 && z>top+.14 && z<bottom-.14;
}

// Pick two points on the same clear stretch of the actual access lane. A
// moved legacy building may cover a lane; in that case use a safe plot stop.
export function plotWalkStations(nav,id){
  if(!Object.hasOwn(localLanes,id))return null;
  const {bounds,badge}=landPlots[id], points=localLanes[id];
  const segments=points.slice(1).map(([x,z],i)=>{
    const [a,b]=points[i], dx=x-a,dz=z-b;
    return {length:Math.hypot(dx,dz), enter:{x:a+dx*.18,z:b+dz*.18}, view:{x:a+dx*.79,z:b+dz*.79}};
  }).sort((a,b)=>b.length-a.length);
  for(const {enter,view} of segments){
    if(inPlot(enter,bounds)&&inPlot(view,bounds)&&nav.lineClear(enter,view))return {enter,view};
  }
  for(const radius of [0,1,2,3,4]){
    for(let i=0;i<8;i++){
      const view={x:badge[0]+radius*Math.cos(i*Math.PI/4),z:badge[1]+radius*Math.sin(i*Math.PI/4)};
      if(inPlot(view,bounds)&&nav.clear(view))return {enter:null,view};
    }
  }
  return null;
}
