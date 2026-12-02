import * as THREE from 'three';

const workerModel = 'medieval/citizens/village-worker';
const beardModel = 'medieval/citizens/bearded-head';

const looks = {
  farmer: { dye:'#78964f', hat:'straw', apron:'#a78352' },
  blacksmith: { dye:'#806055', beard:true, apron:'#634437', leather:true },
  merchant: { dye:'#ad6245', hat:'beret', mantle:'#dfb26c' },
  builder: { dye:'#ad9564', beard:true, hat:'cap' },
  scholar: { dye:'#527d9c', body:'keeper', hat:'scholar', mantle:'#d0bd89' },
  villager: { dye:'#986a88', body:'keeper', mantle:'#c8ab81' },
};

export function medievalCitizenLook(person) {
  if (person.source === 'goldStore') return null;
  if (person.role === 'farm') return 'farmer';
  if (person.role === 'staff' && person.sector === 'industry') return 'blacksmith';
  if (person.role === 'trade' || (person.role === 'staff' && person.sector === 'commerce')) return 'merchant';
  if (['builder','joiner','chop','mine'].includes(person.role)) return 'builder';
  if (person.role === 'study' || (person.role === 'staff' && person.sector === 'education')) return 'scholar';
  return 'villager';
}

function clothAtlas(original, color, mage) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d',{willReadFrequently:true});
  context.imageSmoothingEnabled = false;
  context.drawImage(original.image,0,0,512,512);
  const image = context.getImageData(0,0,512,512);
  const dye = new THREE.Color(color).getRGB(new THREE.Color(),THREE.SRGBColorSpace).multiplyScalar(255);
  const values = dye.toArray();
  const {data} = image;
  for (let i=0; i<data.length; i+=4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    const fabric = mage ? b > g*1.16 && r > g*1.01 && b > r*1.025 : g > r*1.2 && g > b*1.06;
    if (!fabric) continue;
    const shade = .58 + Math.max(r,g,b)/340;
    for (let channel=0; channel<3; channel++) data[i+channel] = values[channel] * shade;
  }
  context.putImageData(image,0,0);
  const map = original.clone();
  map.source = new THREE.TextureSource(canvas);
  map.needsUpdate = true;
  return map;
}

function mesh(geometry,color) {
  const node = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.88}));
  node.castShadow = true;
  node.userData.ownsMaterial = true;
  node.userData.ownsGeometry = true;
  return node;
}

function hatOn(rig, kind, headTop, x, z) {
  const hat = new THREE.Group();
  const add = (geometry,color,y,dx=0) => {
    const part = mesh(geometry,color);
    part.position.set(dx,y,0);
    hat.add(part);
    return part;
  };
  const cylinder = (top,bottom,height,color,y) => add(new THREE.CylinderGeometry(top,bottom,height,14),color,y);
  if (kind === 'straw') {
    cylinder(.495,.522,.062,'#d7ad56',-.108);
    cylinder(.237,.316,.209,'#e5c16d',.009);
    cylinder(.313,.327,.035,'#8c5438',-.078);
  } else if (kind === 'beret') {
    const cap = add(new THREE.SphereGeometry(.409,14,9),'#b57146',-.074,-.052);
    cap.scale.y = .38;
    cap.rotation.z = -.12;
    cylinder(.326,.312,.063,'#8e563b',-.132);
  } else if (kind === 'cap') {
    cylinder(.338,.378,.065,'#8c6948',-.074);
    const crown = add(new THREE.SphereGeometry(.369,14,8),'#ba9a6b',-.023);
    crown.scale.y = .39;
  } else {
    cylinder(.349,.354,.053,'#c0a168',-.056);
    cylinder(.372,.351,.138,'#3d5371',.026);
  }
  hat.position.set(x,headTop,z);
  const head = rig.bones.findIndex(bone=>bone.name === 'head');
  // The inverse bind matrix converts the authored model coordinates to the
  // existing head joint. The hat then follows every live animation.
  hat.applyMatrix4(rig.boneInverses[head]);
  rig.bones[head].add(hat);
  return hat;
}

function fabricPanel(rig, parent, points, color, depth, upperOnly=false) {
  const outline = new THREE.Shape();
  points.forEach(([x,y],i)=>i ? outline.lineTo(x,y) : outline.moveTo(x,y));
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline,{depth:.018,bevelEnabled:true,bevelSize:.014,bevelThickness:.01,bevelSegments:2});
  const positions = geometry.getAttribute('position');
  const indices = [], weights = [];
  const hip = rig.bones.findIndex(bone=>bone.name === 'hips');
  const chest = rig.bones.findIndex(bone=>bone.name === 'chest');
  for (let i=0; i<positions.count; i++) {
    const x=positions.getX(i), y=positions.getY(i);
    positions.setZ(i,positions.getZ(i)+depth - Math.abs(x)*.17);
    const upper = upperOnly ? 1 : THREE.MathUtils.clamp((y-.52)/.52,0,1);
    indices.push(hip,chest,0,0);
    weights.push(1-upper,upper,0,0);
  }
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.computeVertexNormals();
  const panel = new THREE.SkinnedMesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.96}));
  panel.frustumCulled = false;
  panel.castShadow = true;
  panel.userData.ownsMaterial = true;
  panel.userData.ownsGeometry = true;
  parent.add(panel);
  panel.bind(rig,new THREE.Matrix4());
  return panel;
}

function addWorkwear(rig,parent,look) {
  const clothing = [];
  if (look.apron) {
    const hem = look.leather ? .36 : .49;
    clothing.push(fabricPanel(rig,parent,[[-.265,hem],[-.275,.79],[-.17,.93],[-.15,1.14],
      [.15,1.14],[.17,.93],[.275,.79],[.265,hem]],look.apron,.392));
    if (look.leather) {
      clothing.push(fabricPanel(rig,parent,[[-.208,.57],[-.205,.67],[-.064,.67],[-.064,.57]],'#a07050',.432));
    }
  }
  if (look.mantle) {
    clothing.push(fabricPanel(rig,parent,[[-.23,1.21],[-.265,1.106],[-.204,1.075],[.203,1.162],
      [.23,1.235],[.145,1.244],[0,1.202]],look.mantle,.372,true));
  }
  return clothing;
}

export function createMedievalWardrobe(assets, extras, wantExtra) {
  const atlasCache = new Map();
  return function dress(actor, advancedDistricts) {
    const {person, originalMeshes} = actor;
    const id = advancedDistricts.has(person.sector) && medievalCitizenLook(person);
    if (!id) {
      if (actor.outfit?.active) {
        for (const node of actor.outfit.parts) node.visible = false;
        for (const node of originalMeshes) node.visible = true;
        actor.outfit.active = false;
      }
      return;
    }
    if (actor.outfit?.active) return;
    if (actor.outfit) {
      for (const node of actor.outfit.parts) node.visible = true;
      for (const node of originalMeshes) node.visible = false;
      actor.outfit.active = true;
      return;
    }
    const look = looks[id];
    const mage = look.body === 'keeper';
    if (!mage) wantExtra(workerModel);
    if (look.beard) wantExtra(beardModel);
    const body = mage ? assets.keeper : extras.get(workerModel);
    const beard = look.beard ? extras.get(beardModel) : null;
    if (!body || (look.beard && !beard)) return;

    const target = originalMeshes.find(node=>node.isSkinnedMesh && node.name.endsWith('_Body'));
    const rig = target.skeleton;
    const parent = target.parent;
    const bones = new Map(rig.bones.map(bone=>[bone.name,bone]));
    const parts = [];
    let headBounds;
    for (const asset of beard ? [body,beard] : [body]) {
      const skeletons = new Map();
      asset.scene.traverse(source => {
        const head = source.name.endsWith('_Head');
        if (!source.isSkinnedMesh || /Cape|Hat/.test(source.name) || (beard && asset === body && head)) return;
        const clothing = source.clone(false);
        if (!skeletons.has(source.skeleton)) {
          const joints = source.skeleton.bones.map(bone=>bones.get(bone.name));
          if (joints.some(joint=>!joint)) throw new Error('Medieval outfit uses an incompatible KayKit joint');
          skeletons.set(source.skeleton,new THREE.Skeleton(joints,source.skeleton.boneInverses));
        }
        clothing.material = source.material.clone();
        clothing.material.color.multiply(new THREE.Color(person.tint));
        if (clothing.material.map && /_(Body|Arm|Leg)/.test(clothing.name)) {
          const key = clothing.material.map.uuid + look.dye;
          if (!atlasCache.has(key)) atlasCache.set(key,clothAtlas(clothing.material.map,look.dye,mage));
          clothing.material.map = atlasCache.get(key);
        }
        clothing.frustumCulled = false;
        clothing.castShadow = true;
        clothing.userData.ownsMaterial = true;
        parent.add(clothing);
        clothing.bind(skeletons.get(source.skeleton),source.bindMatrix);
        parts.push(clothing);
        if (head) {
          source.geometry.computeBoundingBox();
          headBounds = source.geometry.boundingBox;
        }
      });
    }
    for (const node of originalMeshes) node.visible = false;
    if (look.hat && headBounds) {
      const center = headBounds.getCenter(new THREE.Vector3());
      parts.push(hatOn(rig,look.hat,headBounds.max.y,center.x,center.z));
    }
    parts.push(...addWorkwear(rig,parent,look));
    actor.outfit = {parts,active:true};
  };
}
