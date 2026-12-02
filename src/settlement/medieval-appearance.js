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

export function createClothDyer() {
  const atlases = new Map();
  return (original,dye) => {
    if (!atlases.has(original)) atlases.set(original,new Map());
    const colors = atlases.get(original);
    if (colors.has(dye)) return colors.get(dye);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(original.image,0,0,256,256);
    const image = ctx.getImageData(0,0,256,256);
    const color = new THREE.Color(dye).getRGB(new THREE.Color(),THREE.SRGBColorSpace);
    for (let i=0; i<image.data.length; i+=4) {
      const light = .64 + (.2126*image.data[i] + .7152*image.data[i+1] + .0722*image.data[i+2])/375;
      image.data[i] = color.r * 255 * light;
      image.data[i+1] = color.g * 255 * light;
      image.data[i+2] = color.b * 255 * light;
    }
    ctx.putImageData(image,0,0);
    const texture = original.clone();
    texture.source = new THREE.Source(canvas);
    texture.needsUpdate = true;
    colors.set(dye,texture);
    return texture;
  };
}
