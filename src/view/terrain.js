import { territorySite } from '../game/territory.js';
import * as THREE from 'three';
import { bounds, bridges, clearings, distanceToPaths, groundHeight, paths, river, riverDistance, snowCover } from '../forest/map.js';

export function addTerrain(scene) {
  const ground = new THREE.PlaneGeometry(124, 164, 170, 219).rotateX(-Math.PI / 2).translate(0, 0, -29);
  const positions = ground.attributes.position;
  const green = new THREE.Color('#658c43');
  const bright = new THREE.Color('#95ab54');
  const dark = new THREE.Color('#365e41');
  const trails = new THREE.Color('#bca36a');
  const bank = new THREE.Color('#ad9a68');
  const quarry = new THREE.Color('#b6ae82');
  const frost = new THREE.Color('#a8b7a7');
  const snow = new THREE.Color('#e1eef2');
  const snowTrail = new THREE.Color('#abbab4');
  const color = new THREE.Color();
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const flecks = (Math.sin(x * 12.97 + z * 23.52) * 0.5 + 0.5) * 0.06;
    const grain = 0.5 + Math.sin(x * 0.17 + z * 0.12) * 0.16 + Math.cos(z * 0.23 - x * 0.32) * 0.14 + flecks;
    color.copy(green).lerp(bright, grain);
    color.lerp(dark, (z < -16 ? 0.20 : 0) + Math.max(0, Math.abs(x) - 35) / 83);
    const shore = riverDistance(x, z);
    const path = distanceToPaths(x, z) + Math.sin(x * 1.6 - z * 0.8) * 0.25;
    const quarryWeight = Math.max(0, 1 - Math.hypot((x - 35) / 15, (z - 3) / 10));
    color.lerp(quarry, quarryWeight * 0.66);
    if (shore < 1.1) color.lerp(bank, Math.max(0, Math.min(1, (1.1 - shore) * 0.67)));
    const cover = snowCover(x, z);
    if (path < 0.7 && shore > 0) color.lerp(trails, Math.max(0, Math.min(1, (0.7 - path) * 1.2)) * (0.85 + flecks));
    if (cover > 0) {
      color.lerp(frost, Math.min(1, cover * 2.25)).lerp(snow, cover ** 1.20 * (0.91 + flecks));
      if (path < 0.55) color.lerp(snowTrail, Math.min(1, (0.55 - path) * 1.2) * cover * 0.42);
    }
    color.multiplyScalar(0.94 + flecks);
    colors.push(color.r, color.g, color.b);
    positions.setY(i, groundHeight(x, z));
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const groundMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.99 }));
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  const water = new THREE.PlaneGeometry(124, 20).rotateX(-Math.PI / 2).translate(0, -0.28, -9);
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: { elapsed: { value: 0 } },
    vertexShader: `varying vec2 vMap;
      void main() { vMap = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vMap;
      uniform float elapsed;
      void main() {
        float center = -9.0 + 2.8 * sin(vMap.x * 0.085) + 1.1 * sin(vMap.x * 0.19);
        float radius = 3.5 + 0.65 * cos(vMap.x * 0.18);
        float shore = abs(vMap.y - center) / radius;
        float wave = sin(vMap.y * 6.6 + sin(vMap.x * 0.5 - elapsed * 0.66) * 2.0 + elapsed * 0.8);
        float glint = smoothstep(.85, .99, wave) * smoothstep(.83, .99, sin(vMap.x * .83 + vMap.y * 2.5 - elapsed * 0.72));
        vec3 color = mix(vec3(.13,.45,.46), vec3(.34,.63,.51), smoothstep(.4,1.0,shore));
        color += vec3(.18,.21,.15) * glint + wave * .019;
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(water, waterMaterial));
  return waterMaterial.uniforms.elapsed;
}

export function drawTrailMap(canvas, game) {
  const ctx = canvas.getContext('2d');
  const point = convertMapPoint(canvas);
  const drawLine = (points, width, color) => {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    points.forEach(([x, z], i) => i ? ctx.lineTo(...point(x, z)) : ctx.moveTo(...point(x, z)));
    ctx.stroke();
  };
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#879ca1');
  gradient.addColorStop(0.17, '#748c85');
  gradient.addColorStop(0.29, '#496d5c');
  gradient.addColorStop(0.43, '#345641');
  gradient.addColorStop(1, '#345641');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const [x, z, w, h] of clearings) {
    ctx.beginPath();
    ctx.ellipse(...point(x, z), w * canvas.width / 108, h * canvas.height / (bounds.maxZ - bounds.minZ + 9), 0, 0, Math.PI * 2);
    ctx.fillStyle = snowCover(x, z) > 0.6 ? '#a7b4ab' : '#587443';
    ctx.fill();
  }
  drawLine(Array.from({ length: 55 }, (_, i) => [i * 2 - 54, river.center(i * 2 - 54)]), 15, '#538a83');
  for (const path of trailLines) drawLine(path, 2, '#af9c62');
  for (const bridge of bridges) {
    if (game.stage < bridge.stage) continue;
    const span = river.halfWidth(bridge.x) + 1.5;
    drawLine([[bridge.x, bridge.z - span], [bridge.x, bridge.z + span]], 4, '#dfb17d');
  }
  if (game.stage >= 2) {
    const [hx, hy] = point(territorySite.x, territorySite.z);
    ctx.fillStyle = '#93d8a3';
    ctx.fillRect(hx - 3, hy - 3, 6, 6);
    ctx.strokeStyle = '#19382d'; ctx.lineWidth = 1; ctx.strokeRect(hx - 3, hy - 3, 6, 6);
  }
  for (const item of game.objective()) {
    const [x, y] = point(item.x, item.z);
    ctx.fillStyle = '#ffd685';
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.fill();
  }
  const { x, z, facing } = game.player;
  ctx.save();
  ctx.translate(...point(x, z));
  ctx.rotate(Math.PI - facing);
  ctx.fillStyle = '#fff7df';
  ctx.strokeStyle = '#19382d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 4);
  ctx.lineTo(0, 2);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function convertMapPoint(canvas) {
  return (x, z) => [(x + 54) / 108 * canvas.width, (z - bounds.minZ + 5) / (bounds.maxZ - bounds.minZ + 9) * canvas.height];
}

const trailLines = paths.flatMap(({ points }) => {
  const lines = [];
  let segment = [];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const [endX, endZ] = points[i];
    const steps = Math.ceil(Math.hypot(endX - x, endZ - z));
    for (let sample = 0; sample <= steps; sample++) {
      const nextX = x + (endX - x) * sample / steps;
      const nextZ = z + (endZ - z) * sample / steps;
      if (riverDistance(nextX, nextZ) >= 0) segment.push([nextX, nextZ]);
      else if (segment.length) { lines.push(segment); segment = []; }
    }
  }
  if (segment.length) lines.push(segment);
  return lines;
});
