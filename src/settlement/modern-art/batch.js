import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Model authors work with inexpensive primitives in each yard's local space.
// Bake them to a single vertex-colour draw per surface finish, rather than draw
// hundreds of separate primitives. Each pane stays sortable by the renderer.
export function bakeModernArt(source, parent) {
  source.updateMatrixWorld(true);
  const batches = new Map();
  const geometry = new Set(), materials = new Set();
  source.traverse(node => {
    if (!node.isMesh) return;
    const { material } = node;
    geometry.add(node.geometry);
    materials.add(material);
    const piece = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    piece.applyMatrix4(node.matrixWorld);
    if (material.transparent) {
      // Centre each pane in its own local space so depth sorting is meaningful.
      piece.computeBoundingBox();
      const center = piece.boundingBox.getCenter(new THREE.Vector3());
      piece.translate(-center.x, -center.y, -center.z);
      const mesh = new THREE.Mesh(piece, material.clone());
      mesh.position.copy(center);
      mesh.receiveShadow = true;
      ownMaterials(mesh);
      parent.add(mesh);
      return;
    }

    const key = [material.roughness, material.flatShading].join(':');
    if (!batches.has(key)) batches.set(key, { material, pieces: [] });
    const color = new Float32Array(piece.attributes.position.count * 3);
    for (let i = 0; i < color.length; i += 3) material.color.toArray(color, i);
    piece.setAttribute('color', new THREE.BufferAttribute(color, 3));
    batches.get(key).pieces.push(piece);
  });
  for (const { material, pieces } of batches.values()) {
    const m = material.clone();
    m.color.setHex(0xffffff);
    m.vertexColors = true;
    const mesh = new THREE.Mesh(mergeGeometries(pieces), m);
    mesh.castShadow = mesh.receiveShadow = true;
    ownMaterials(mesh);
    parent.add(mesh);
    for (const piece of pieces) piece.dispose();
  }
  geometry.forEach(value => value.dispose());
  materials.forEach(value => value.dispose());
}

export function ownMaterials(mesh) {
  mesh.userData.ownsGeometry = true;
  mesh.userData.ownsMaterial = true;
  return mesh;
}
