import * as THREE from 'three';
import { buildings } from './definitions.js';

// Select the nearest visible model, not the building whose ground center is closest.
// Construction and scenery can occlude a building but cannot themselves be selected.
export function pickBuilding(raycaster, candidates, blockers=[]){
  const meshes=[], owners=new Map();
  for(const {id,mesh} of candidates){
    mesh.updateWorldMatrix(true,true);
    mesh.traverseVisible(node=>{
      if(node.isMesh){meshes.push(node);owners.set(node,id);}
    });
  }
  for(const mesh of blockers){
    mesh.updateWorldMatrix(true,true);
    mesh.traverseVisible(node=>{if(node.isMesh)meshes.push(node);});
  }
  const hit=raycaster.intersectObjects(meshes,false)[0];
  return hit ? {id:owners.get(hit.object)??null,blocked:!owners.has(hit.object)} : null;
}

export function insideFootprint(point,pose){
  const spec=buildings[pose.kind];
  if(!spec)return false;
  const dx=point.x-pose.x,dz=point.z-pose.z,c=Math.cos(pose.angle),s=Math.sin(pose.angle);
  return Math.abs(dx*c-dz*s)<=spec.width/2 && Math.abs(dx*s+dz*c)<=spec.depth/2;
}

// Screen-space lower edge of a rotated ground footprint, independent of orbit,
// zoom, and the height of the building. Project all four corners.
export function footprintAnchor(pose,project){
  const {width,depth}=buildings[pose.kind];
  const c=Math.cos(pose.angle),s=Math.sin(pose.angle);
  const points=[-width/2,width/2].flatMap(x=>[-depth/2,depth/2].map(z=>project(
    pose.x+x*c+z*s,pose.z-x*s+z*c,.16)));
  const center=project(pose.x,pose.z,.16);
  return {x:center.x,y:Math.max(...points.map(p=>p.y))+9};
}

export function fitEditControls(anchor,viewport,controls,insets){
  const {width,height}=viewport,w=controls.width,h=controls.height;
  const left=insets.left,right=Math.max(left,width-insets.right-w);
  const top=insets.top,bottom=Math.max(top,height-insets.bottom-h);
  return {x:Math.round(Math.min(right,Math.max(left,anchor.x-w/2))),
    y:Math.round(Math.min(bottom,Math.max(top,anchor.y)))};
}
