import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export function prepareAsset(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(gltf.scene);
  return { ...gltf, bounds, size: bounds.getSize(new THREE.Vector3()), center: bounds.getCenter(new THREE.Vector3()) };
}

export function assetObject(asset, maximum) {
  const content = clone(asset.scene);
  content.position.set(-asset.center.x, -asset.bounds.min.y, -asset.center.z);
  content.traverse(child => {
    if (child.isMesh) {
      child.castShadow = maximum > 0.7;
      child.receiveShadow = true;
    }
  });
  const group = new THREE.Group();
  group.scale.setScalar(maximum / Math.max(asset.size.x, asset.size.y, asset.size.z));
  group.add(content);
  return group;
}
