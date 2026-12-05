import {createRoadDraper} from './road-drape.js';
import {highlandHeight,summits} from './highlands.js';
import * as THREE from 'three';
import { branchRoadPaths, fixedBranchIndices, roadDistance, roadPaths } from './layout.js';
import { freightRail, landPlots, riverAt as river, riverHalfWidth as riverWidth, sectorAt, shoreline, workSites } from './definitions.js';

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

const waterDistance = (x, z) => Math.abs(x - river(z)) - riverWidth(z);
const southEdge = x => 25 + 22
  * THREE.MathUtils.smoothstep(x,-4,2) * (1 - THREE.MathUtils.smoothstep(x,26,33));
const sandLine = x => shoreline(x) - (10.5 + 3.3 * (1 - THREE.MathUtils.smoothstep(x,-2,8)));
const forestPlots = Object.values(landPlots).filter(plot=>plot.buildBounds);
const inClearing = (x,z,margin) => forestPlots.some(({ buildBounds:[left,right,top,bottom] })=>
  x >= left-margin && x <= right+margin && z >= top-margin && z <= bottom+margin);

export function elevation(x, z) {
  const bank = waterDistance(x, z);
  const coast = shoreline(x);
  const shoreHeight = -.30 + THREE.MathUtils.clamp((coast - z) * .16,-2,.36);
  if (bank < 0.9) {
    const channel = THREE.MathUtils.lerp(-1.25,0.08,THREE.MathUtils.smoothstep(bank,-1.35,0.85));
    return THREE.MathUtils.lerp(channel,Math.min(channel,shoreHeight),THREE.MathUtils.smoothstep(z,coast - 2.1,coast + .5));
  }
  const clearings = 1 - THREE.MathUtils.smoothstep(Math.abs(z),21,33);
  const rim = Math.max(-x - 23 - 39 * clearings,x - 55 - 30 * clearings,-z - 46,z - southEdge(x));
  const outer = THREE.MathUtils.smoothstep(rim,0,19);
  const meadow = 0.075 * (Math.sin(x * 0.32 + z * 0.2) + Math.cos(z * 0.4 - x * 0.19));
  const land = meadow + outer * (1.3 + Math.cos(x / 6 + z / 8) * 0.82 + Math.sin(z / 9 - x / 6) * 0.88);
  return THREE.MathUtils.lerp(land,shoreHeight,THREE.MathUtils.smoothstep(z,43,51))+highlandHeight(x,z);
}

const groundColors = {
  grass: new THREE.Color('#80a343'),
  woodland: new THREE.Color('#426f43'),
  bank: new THREE.Color('#cdb97a'),
  riverbed: new THREE.Color('#849779'),
  sand: new THREE.Color('#e4c78b'),
  wetSand: new THREE.Color('#b79666'),
};

let terrainPlanar,roadDraper;
function terrainGeometry() {
  if(terrainPlanar)return terrainPlanar;
  const planar = new THREE.PlaneGeometry(218, 218, 140, 140).rotateX(-Math.PI / 2);
  const points = planar.getAttribute('position');
  const random = randomSource(405);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) + 13 + (random() - 0.5) * 0.43;
    const z = points.getZ(i) - 9 + (random() - 0.5) * 0.43;
    points.setXYZ(i, x, elevation(x,z), z);
  }
  terrainPlanar=planar;
  return planar;
}
export function terrainRoadDraper(){
  if(!roadDraper){
    const ground=terrainGeometry();
    roadDraper=createRoadDraper(ground.attributes.position,ground.index,elevation);
  }
  return roadDraper;
}
function groundMesh() {
  const planar=terrainGeometry(),random=randomSource(405);
  // Preserve the original colour stream after the two coordinate jitters per vertex.
  for(let i=0;i<planar.attributes.position.count*2;i++)random();
  const clearing = {
    education: new THREE.Color('#93a964'), commerce: new THREE.Color('#a4a051'),
    environment: new THREE.Color('#648d52'), healthcare: new THREE.Color('#a6ad69'),
  };
  const surface = planar.toNonIndexed();
  const vertices = surface.getAttribute('position');
  const colors = new Float32Array(vertices.count * 3);
  for (let i = 0; i < vertices.count; i += 3) {
    const x = (vertices.getX(i) + vertices.getX(i + 1) + vertices.getX(i + 2)) / 3;
    const z = (vertices.getZ(i) + vertices.getZ(i + 1) + vertices.getZ(i + 2)) / 3;
    const bank = waterDistance(x, z);
    const outer = THREE.MathUtils.smoothstep(Math.max(-x-22,x-54,-z-45,z-southEdge(x)+2),0,18);
    const grass = groundColors.grass.clone().lerp(groundColors.woodland, outer * 0.72);
    const tint = clearing[sectorAt(x,z)];
    if (tint) grass.lerp(tint,.53);
    if (bank < 1.8) grass.lerp(bank < -0.4 ? groundColors.riverbed : groundColors.bank, (1 - THREE.MathUtils.smoothstep(bank,-0.1,1.8)) * 0.89);
    const sand = THREE.MathUtils.smoothstep(z,sandLine(x)-2,sandLine(x)+4);
    grass.lerp(groundColors.sand,sand);
    grass.lerp(groundColors.wetSand,sand * THREE.MathUtils.smoothstep(z,shoreline(x)-2,shoreline(x)+1) * .77);
    const ridge=highlandHeight(x,z);
    if(ridge>1.05)grass.lerp(ridge>5.45?groundColors.grass:groundColors.woodland,ridge>5.45?.19:.27);
    grass.multiplyScalar(0.92 + random() * 0.14 + Math.sin(x * 0.23 + z * 0.39) * 0.055);
    for (let corner = 0; corner < 3; corner++) grass.toArray(colors, (i + corner) * 3);
  }
  surface.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  surface.computeVertexNormals();
  const ground = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true;
  return ground;
}

export const dirtRoadColor = '#bd9863', fixedBranchColor = dirtRoadColor;

function pathMesh(points, width, color, lift=.085) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const vertices = [], indices = [];
  for (let i = 0; i <= 45; i++) {
    const t = i / 45, p = curve.getPoint(t), turn = curve.getTangent(t);
    for (const sign of [-1, 1]) {
      const w = width * (0.89 + 0.11 * Math.sin(i * 0.52)) * sign;
      const x = p.x + turn.z * w, z = p.z - turn.x * w;
      vertices.push([x,z,lift]);
    }
    if (i) indices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const geo = new THREE.BufferGeometry();
  const draper=terrainRoadDraper(), out=[];
  for(let i=0;i<indices.length;i+=3)draper.triangle(
    [vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]]],
    (x,y,z)=>out.push(x,y,z));
  geo.setAttribute('position',new THREE.Float32BufferAttribute(out,3));
  geo.computeVertexNormals();
  const path = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 1 }));
  path.receiveShadow = true;
  return path;
}

function addRiver(scene) {
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i <= 203; i++) {
    const z = -117 + i * 1.05, middle = river(z);
    if (z > shoreline(middle) + 1.05) break;
    for (let j = 0; j <= 4; j++) {
      vertices.push(middle + (j / 2 - 1) * riverWidth(z), -0.30, z);
      uv.push(j / 4, z);
      const v = i * 5 + j;
      if (i && j) indices.push(v - 6, v - 1, v - 5, v - 5, v - 1, v);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, light: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);}',
    fragmentShader: `varying vec2 vUv; uniform float time, light;
      void main() {
        float bank = 1.0 - smoothstep(.03,.39,min(vUv.x,1.0-vUv.x));
        float ripple = sin(vUv.y*4.1 + 1.6*sin(vUv.x*24.0+vUv.y*.61) - time*1.6);
        float streak = smoothstep(.91,1.0,ripple) * (.3 + .7*sin(vUv.x*19. + vUv.y*.53)*sin(vUv.x*19. + vUv.y*.53));
        float foam = .3 * bank * smoothstep(.86,1.0,sin(vUv.y*.93 - time*.8)) + streak*.18;
        vec3 color = mix(vec3(.17,.50,.51),vec3(.39,.68,.57),bank) + foam*vec3(.39,.58,.49);
        gl_FragColor = vec4(color*light,1.0);
      }`,
  });
  scene.add(new THREE.Mesh(geometry, material));
  return material.uniforms;
}

function addSea(scene, uniforms) {
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i <= 126; i++) {
    const x = -116 + i * 2.05;
    const edge = shoreline(x) - .42;
    vertices.push(x,-.294,edge,x,-.294,156);
    uv.push(x,-.42,x,156-shoreline(x));
    if (i) indices.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: 'varying vec2 coast; void main(){coast = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);}',
    fragmentShader: `varying vec2 coast; uniform float time, light;
      void main() {
        float distance = coast.y;
        float shimmer = sin(coast.x * 1.8 + distance * 2.2 - time * 1.4)
          * sin(coast.x * .47 - distance * 2.7 + time * .85);
        float tide = .75 + .32 * sin(time * 1.3 - coast.x * .23);
        float foam = (1.0 - smoothstep(.06,.31,abs(distance - tide))) * (.58 + .36 * sin(coast.x * .95 + time * .5));
        float wave = (1.0 - smoothstep(.04,.19,abs(distance - tide - 2.0))) * .26;
        vec3 sea = mix(vec3(.21,.61,.64),vec3(.12,.38,.50),smoothstep(1.0,25.0,distance));
        sea += foam * vec3(.45,.37,.31) + wave * vec3(.37,.34,.31) + max(shimmer,0.0) * .043;
        sea = mix(sea,vec3(.43,.62,.64),smoothstep(35.0,98.0,distance));
        gl_FragColor = vec4(sea * light,1.0);
      }`,
  });
  scene.add(new THREE.Mesh(geometry,material));
}

export { branchRoadPaths } from './layout.js';

export function addLandscape(scene) {
  scene.add(groundMesh());
  for (const path of roadPaths) scene.add(pathMesh(path, 1.23, dirtRoadColor));
  for (const index of fixedBranchIndices) scene.add(pathMesh(branchRoadPaths[index], 0.63, fixedBranchColor,.078));
  const water = addRiver(scene);
  addSea(scene,water);

  const patches = new THREE.Group();
  const ring = new THREE.CircleGeometry(2.05, 38).rotateX(-Math.PI / 2);
  const plaza = new THREE.Mesh(ring, new THREE.MeshStandardMaterial({color:'#c0a06e'}));
  plaza.position.y = elevation(0,0) + 0.093;
  plaza.receiveShadow = true;
  patches.add(plaza);
  scene.add(patches);
  return water;
}

export function landscapeDecor() {
  const random = randomSource(64);
  const decor = [];
  function add(name, x, z, size, rotation = random() * Math.PI * 2, tint) {
    decor.push({ name, x, z, size, rotation, tint });
  }
  for (let i = 0; i < 755; i++) {
    const x = 14 + (random() - 0.5) * 153, z = -10 + (random() - 0.5) * 145;
    if (waterDistance(x,z) < 0.7 || roadDistance(x,z) < 1.8) continue;
    const ring = Math.max(Math.abs(x * 0.85), Math.abs(z));
    if (sectorAt(x,z,1.55) || ring < 18.1 || (z > 10 && ring < 24 && random() < 0.72)) continue;
    const name = random() < .47 ? 'pine' : random() < .63 ? 'treeLarge' : 'treeSmall';
    if(Object.values(summits).some(m=>Math.abs(x-m.x)<m.flatX+.9&&Math.abs(z-m.z)<m.flatZ+.9))continue;
    if (decor.some(obj => Math.hypot(obj.x - x, obj.z - z) < 2.3)) continue;
    add(name, x, z, 3.2 + random() * (z > 12 ? 3.25 : 6), undefined,
      ['#fff3c6','#c0e4b1','#e0edb0','#fff7da'][i % 4]);
  }
  for (let i = 0; i < 610; i++) {
    const x = 11 + (random() - 0.5) * 132, z = -10 + (random() - 0.5) * 115;
    if (waterDistance(x,z) < 0.43 || roadDistance(x,z) < 1.52) continue;
    // Leave placement areas walkable, concentrating foreground vegetation around the margins.
    if (sectorAt(x,z) && random() < 0.90) continue;
    const name = random() < .23 ? 'flowers' : random() < .49 ? 'grass' : random() < .67 ? 'bush' : 'rock';
    add(name, x, z, name === 'rock' ? 0.45 + random() * 0.42 : 0.52 + random() * 0.55);
  }
  for (const [x,z,size] of [[-74,-55,20],[-40,-56,19],[-62,-72,27],[-44,-87,32],[-13,-66,19],[-9,-90,32],
    [7,-60,17],[21,-69,24],[35,-90,32],[54,-57,23],[66,-31,17],[78,-54,26],[87,-78,36],[94,-19,17],[-85,-17,19]]) {
    add('mountain', x, z, size, random(), ['#9eb0a5','#c0cba6','#90a79c'][Math.floor(random()*3)]);
  }
  // Layer the far riverbanks so the water runs into a wooded notch instead
  // of looking as if it stops at a bare map edge.
  for(const [z,offset,size] of [[-52,8.7,9.0],[-59,10.9,12.4],[-70,13.0,18.2],[-83,17.2,22.0]]){
    for(const side of [-1,1]){
      const x=river(z)+offset*side;
      add('mountain',x,z,size,side*.34,'#9eb0a5');
    }
  }
  // Sparse silhouettes towards the horizon, instanced with the foreground pines.
  for(let grove=0;grove<12;grove++){
    const center=-84+grove*15, deep=-52-random()*26;
    for(let tree=0;tree<11;tree++){
      const x=center+random()*14,z=deep+random()*17;
      if(waterDistance(x,z)>1.05)add('pine',x,z,4.1+random()*4.1,undefined,'#b1cead');
    }
  }
  for (let i = 0; i < 25; i++) {
    const z = -32 + i * 2.15 + random(), x = river(z) + (i % 2 ? 1 : -1) * riverWidth(z) * (0.61 + random() * .25);
    add('lily',x,z,0.5 + random() * 0.8);
  }
  // Keep the river mouth natural without taking any purchasable clearing.
  for(let i=0;i<29;i++){
    const z=30+i*.78,side=i%2?-1:1,x=river(z)+side*(riverWidth(z)+.38+random()*.62);
    if(z<shoreline(x)-1.5)add(i%4?'grass':'bush',x,z,.60+random()*.67,undefined,'#b7bb75');
  }
  const at = (name, points) => points.forEach(([x,z,size,angle]) => add(name,x,z,size,angle));
  at('treeLarge', [[-22.6,-15.5,6.9],[22.4,-46.4,5.1],[55.5,13.2,5.4],[16.4,25,5.7],[-20.4,24.4,4.9],
    [54.6,19.6,5.6],[32.4,24.3,6.7], [3.2,-46.6,4.8]]);
  at('treeSmall', [[20.6,-23.6,3.8],[-22.3,4.7,4.5],[21.8,23.9,4.25],[5,24.5,4.8]]);
  at('rock', [[-22.2,-12,1.55],[-22.1,-4.9,1.12],[17.4,24.6,1.05],[-22,-5,1.2]]);
  at('flagBlue', [[12.7,-27.0,2.4,.44]]);
  at('flagYellow', [[36.9,-2.1,2.55,-.4]]);
  at('banner', [[39.1,2.02,2.55,-.2]]);
  at('crate', [[workSites.tradeCrates.x,workSites.tradeCrates.z,.92,.22]]);
  at('barrel', [[33.65,-4.25,.74,.1],[39.35,-1.52,.73,.4]]);
  at('wheelbarrow', [[40.75,1.42,1.43,.1]]);
  // Keep set dressing on the verge, not in the Owlcrest through-lane.
  at('wood', [[17.7,-22.9,1.13,.2]]);
  at('bench', [[-2.56,2.1,1.62,.5],[2.7,-2.7,1.48,-.37]]);
  at('fence', [[-11.8,23.25,3.5,Math.PI/2],[-15.3,23.25,3.5,Math.PI/2],[-18.7,23.25,3.5,Math.PI/2],
    [27.21,-16.6,3.3,0],[27.21,-13.4,3.3,0],[19.7,23.4,3.2,Math.PI/2],[16.6,23.4,3.2,Math.PI/2],
    [51.65,23.25,3.3,Math.PI/2],[48.35,23.25,3.3,Math.PI/2]]);
  at('crate', [[-12.4,-2.4,.78,.22],[-5.7,2.75,.68,.21],[4,-1.75,.73,.21],[-4.0,-2,.82,-.26]]);
  at('wood', [[-14.7,-9.2,1.2,.86],[-4.8,-1.9,1.1,.13],[-2.8,2.18,.88,.1]]);
  at('sack', [[-5.5,3.25,.72,.14],[-6.2,3.4,.65,.9]]);
  at('flagRed', [[-13.4,-2.3,2.56,.2]]);
  at('flagBlue', [[10.4,3.15,2.7,-.23],[6.5,13.1,2.4,.15]]);
  at('banner', [[3.4,-3.1,2.5,.2]]);
  at('flagYellow', [[-10,3.6,2.3,.2]]);
  at('wheelbarrow', [[-16,3.3,1.7,.84],[-18,-8.2,1.65,.46]]);
  at('rock', [[-3.2,.94,.43],[-3.7,1.27,.48],[2.2,1.06,.39],[1.7,2.5,.45],
    [2.15,-2.27,.48],[-1.4,-2.79,.38],[.9,-2.47,.32],[8.8,1.39,.56],[15.6,1.23,.48]]);
  at('grass', [[-2.8,-5.3,.71],[2.15,-5.6,.68],[2.6,3.9,.57],[-3.15,3.1,.57],[-2.9,10.5,.85],
    [-19.7,.96,.73],[-18,1.25,.71],[16.7,-1.08,.71]]);
  at('flowers', [[-20.45,4.05,1.17],[-20.39,4.72,.87],[3.54,-3.68,.87],[13.25,11.71,.99],[13.74,12.45,1.11]]);
  at('barrel', [[16.4,2.8,1,0],[15.85,3.1,.74,0]]);
  at('flowers', [[8.9,-3.15,1.4],[5.3,-3.1,1.1],[16.5,-3.1,1.3],[4.4,3.3,1.15],[8.4,4.9,.85],[17.7,8.9,1.1],[-17.9,7.8,.97],[-13.4,13.7,1.2]]);
  at('flowers', [[3.1,29.6,1.25],[4.2,29.9,.85],[3.1,41.4,1.1],[5.8,41.6,.94],[9.7,41.65,.9]]);
  at('treeSmall', [[-.85,31,3.2],[-.8,39.5,3.5],[27.2,30.7,4.3],[24.7,46.9,4.1]]);
  at('sack', [[2.3,29.95,.73,.2]]);
  const { fire } = workSites;
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    add('rock', fire.x + Math.cos(a) * .59, fire.z + Math.sin(a) * .59, .35, a);
  }
  add('wood', fire.x, fire.z, .85, .62);
  return decor.filter(({name,x,z})=>z < shoreline(x) - 1.6
    && (!['pine','treeLarge','treeSmall'].includes(name) || (z < sandLine(x)+.5 && !inClearing(x,z,.55))));
}

export function onFreightRightOfWay({name,x,z}) {
  const tall = ['pine','treeLarge','treeSmall'].includes(name);
  const terminal = x>=freightRail.start-1 && x<freightRail.dock+.5 && z>-15 && z<-7.4;
  return terminal || (x>=freightRail.start && Math.abs(z-freightRail.z)<(tall?2.3:1.05));
}

export function addInstances(scene, decor, assets, registerTrees) {
  for (const name of new Set(decor.map(item => item.name))) {
    const objects = decor.filter(item => item.name === name);
    const { scene: source, bounds, size, center } = assets[name];
    const largestDimension = Math.max(size.x, size.y, size.z);
    const transform = new THREE.Object3D();
    const centered = new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z);
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();
    source.traverse(mesh => {
      if (!mesh.isMesh) return;
      const instances = new THREE.InstancedMesh(mesh.geometry, mesh.material, objects.length);
      instances.castShadow = !['grass','flowers','bush','lily'].includes(name);
      instances.receiveShadow = name !== 'lily';
      objects.forEach((item, i) => {
        const y = name === 'lily' ? -.29 : elevation(item.x,item.z);
        transform.position.set(item.x, y, item.z);
        transform.rotation.y = item.rotation;
        transform.scale.setScalar(item.size / largestDimension);
        transform.updateMatrix();
        matrix.copy(transform.matrix).multiply(centered).multiply(mesh.matrixWorld);
        instances.setMatrixAt(i, matrix);
        instances.setColorAt(i, tint.set(item.tint ?? '#ffffff'));
      });
      if(registerTrees&&['pine','treeSmall','treeLarge'].includes(name))registerTrees(instances,objects);
      scene.add(instances);
    });
  }
}
