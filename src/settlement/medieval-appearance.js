import * as THREE from 'three';

export const medievalDyes = {
  industry: ['#c66a46','#c68b55'],
  residential: ['#aa5148','#d27855','#b26679'],
  agriculture: ['#597e51','#b4913d'],
  entertainment: ['#855994','#b9647b','#655f9f'],
  education: ['#467aa1','#5d689d'],
  commerce: ['#347f79','#b68039'],
  environment: ['#4f895a','#6a9661'],
  healthcare: ['#518a89','#6899b2'],
};

export function medievalDye(pose) {
  const dyes = medievalDyes[pose.sector];
  return dyes[(pose.finish ?? pose.kind.length) % dyes.length];
}

export function styleMedievalModel(group, dye) {
  const windows = [];
  const styled = new Map();
  group.traverse(node => {
    if (!node.isMesh) return;
    const style = original => {
      if (styled.has(original)) return styled.get(original);
      const material = original.clone();
      if (/^(RoofTiles|Celing)/.test(material.name)) material.color.set(dye);
      else if (/^(Beige|Plaster)$/.test(material.name)) material.color.lerp(new THREE.Color('#f5dbab'),.33);
      else if (/Rock/.test(material.name)) material.color.lerp(new THREE.Color('#ac926d'),.46);
      else if (/^Stone/.test(material.name)) material.color.lerp(new THREE.Color('#b6a997'),.23);
      else if (/^(DarkWood|Wood)/.test(material.name)) material.color.lerp(new THREE.Color('#ad7047'),.15);
      if (material.name === 'Windows' && material.emissive) {
        material.emissive.set('#ffb969');
        material.emissiveIntensity = 0;
        windows.push(material);
      }
      styled.set(original,material);
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(style) : style(node.material);
    node.userData.ownsMaterial = true;
  });
  return windows;
}
