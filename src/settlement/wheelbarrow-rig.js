import * as THREE from 'three';

// Separate the original wheel by welded connected components. Preserve every
// original vertex, UV, normal and material; only the triangle indices change.
export function splitBarrowGeometry(geometry){
  const pos=geometry.getAttribute('position'), index=geometry.index;
  if(!index)throw Error('Wheelbarrow must be indexed');
  const parent=Array.from({length:pos.count},(_,i)=>i), keys=new Map();
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
  const join=(a,b)=>{parent[root(a)]=root(b);};
  for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*1e6)).join(',');
    if(keys.has(key))join(i,keys.get(key));else keys.set(key,i);
  }
  for(let i=0;i<index.count;i+=3){join(index.getX(i),index.getX(i+1));join(index.getX(i),index.getX(i+2));}
  const groups=new Map();
  for(let i=0;i<pos.count;i++){
    const id=root(i),g=groups.get(id)??[];
    g.push(i);groups.set(id,g);
  }
  // The source wheel is the only complete component entirely ahead of z=.15.
  const wheel=[...groups].find(([,ids])=>ids.every(i=>pos.getZ(i)>.15));
  if(!wheel)throw Error('Original wheel component missing');
  const wheelId=wheel[0], box=new THREE.Box3();
  for(const i of wheel[1])box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos,i));
  const center=box.getCenter(new THREE.Vector3()), radius=(box.max.y-box.min.y)/2;
  const bodyIndices=[],wheelIndices=[];
  for(let i=0;i<index.count;i+=3){
    const target=root(index.getX(i))===wheelId?wheelIndices:bodyIndices;
    for(let k=0;k<3;k++)target.push(index.getX(i+k));
  }
  function subset(indices){
    // Remap to only used vertices so bounds reflect the actual subset.
    const map=new Map(),ids=[],remapped=indices.map(i=>{
      if(!map.has(i)){map.set(i,ids.length);ids.push(i);}
      return map.get(i);
    });
    const g=new THREE.BufferGeometry();
    for(const [name,attr] of Object.entries(geometry.attributes)){
      const data=new attr.array.constructor(ids.length*attr.itemSize);
      ids.forEach((i,n)=>{for(let k=0;k<attr.itemSize;k++)data[n*attr.itemSize+k]=attr.array[i*attr.itemSize+k];});
      g.setAttribute(name,new THREE.BufferAttribute(data,attr.itemSize,attr.normalized));
    }
    g.setIndex(remapped);g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
  const body=subset(bodyIndices),rotating=subset(wheelIndices);
  rotating.translate(-center.x,-center.y,-center.z);
  return {body,rotating,center,radius};
}

// Small CCD overlay preserves authored lower-body locomotion while both hand
// slots are aligned to the real handles; all calculations use world space.
export function gripArm(slot,joints,target){
  if(!slot||joints.some(j=>!j))return;
  const pivot=new THREE.Vector3(), tip=new THREE.Vector3(), a=new THREE.Vector3(), b=new THREE.Vector3();
  const rotation=new THREE.Quaternion(), world=new THREE.Quaternion(), parent=new THREE.Quaternion();
  for(let pass=0;pass<6;pass++){
    for(const joint of joints){
      joint.getWorldPosition(pivot);slot.getWorldPosition(tip);
      a.copy(tip).sub(pivot);b.copy(target).sub(pivot);
      if(a.lengthSq()<1e-9||b.lengthSq()<1e-9)continue;
      rotation.setFromUnitVectors(a.normalize(),b.normalize());
      joint.getWorldQuaternion(world);joint.parent.getWorldQuaternion(parent);
      joint.quaternion.copy(parent.invert().multiply(rotation.multiply(world)));
      joint.updateMatrixWorld(true);
    }
  }
}
