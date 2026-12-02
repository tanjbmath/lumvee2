import { buildings, distance, sectors, workSites } from './definitions.js';

const clearance = 0.46;
const roads = [
  [[-24, 1], [-15, -0.35], [-7, 0.6], [0, 0], [7, -0.6], [15, 0.15], [24, -0.9]],
  [[0.45, -22], [0.6, -13], [-0.2, -7], [0, 0], [0.35, 8], [-0.4, 16], [0.1, 25]],
];
export const roadPaths = roads;

function segmentDistance(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function roadDistance(x, z) {
  return Math.min(...roads.flatMap(road => road.slice(1).map((end, i) => segmentDistance(x, z, road[i], end))));
}

function axes(pose) {
  const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  return [[c, -s], [s, c]];
}

export function footprint(pose, padding = 0) {
  const { width, depth } = buildings[pose.kind];
  return { x: pose.x, z: pose.z, axes: axes(pose), half: [width / 2 + padding, depth / 2 + padding] };
}

function project(box, [x, z]) {
  return box.half.reduce((sum, length, i) => sum + length * Math.abs(box.axes[i][0] * x + box.axes[i][1] * z), 0);
}

function overlaps(a, b) {
  return [...a.axes, ...b.axes].every(axis =>
    Math.abs((a.x - b.x) * axis[0] + (a.z - b.z) * axis[1]) < project(a, axis) + project(b, axis));
}

function containsPoint(box, point, radius = 0) {
  return box.axes.every(([x, z], i) => Math.abs((point.x - box.x) * x + (point.z - box.z) * z) < box.half[i] + radius);
}

export function entrance(pose, offset = 0.78) {
  const reach = buildings[pose.kind].depth / 2 + offset;
  return { x: pose.x + Math.sin(pose.angle) * reach, z: pose.z + Math.cos(pose.angle) * reach };
}


const rows = [[-2.15,-1.14],[0,-1.14],[2.15,-1.14],[-2.15,1.14],[0,1.14],[2.15,1.14]];

export function fieldSpots(pose) {
  const scale = pose.kind === 'field' ? 1 : .79;
  const depth = buildings[pose.kind].depth / 2;
  const [a,b] = axes(pose);
  const local = (x,z) => ({ x: pose.x + a[0] * x + b[0] * z, z: pose.z + a[1] * x + b[1] * z });
  return rows.map(([x,z]) => ({
    plant: local(x * scale,z * scale),
    edge: local(x * scale,Math.sign(z) * (depth + .71)),
    work: local(x * scale,Math.sign(z) * (depth - .16)),
  }));
}

function obstacles(placements) {
  return placements.map(item => footprint(item));
}

function clear(point, boxes) {
  return !boxes.some(box => containsPoint(box, point, clearance))
    && !Object.values(workSites).some(site => distance(point, site) < site.radius + clearance);
}

const extent = 21, step = 0.75;
const grid = 2 * extent / step + 1;
const nodes = grid * grid;
const neighborMoves = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const indexAt = (i, j) => j * grid + i;
const coordinate = id => ({ x: id % grid * step - extent, z: Math.floor(id / grid) * step - extent });

export function makeNavigation(placements) {
  const boxes = obstacles(placements);
  const available = Uint8Array.from({ length: nodes }, (_, i) => Number(clear(coordinate(i), boxes)));
  function lineClear(a, b) {
    const samples = Math.max(1, Math.ceil(distance(a, b) / 0.31));
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      if (!clear({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, boxes)) return false;
    }
    return true;
  }
  function nearest(point) {
    const x = Math.round((point.x + extent) / step), z = Math.round((point.z + extent) / step);
    let best = -1, shortest = Infinity;
    for (let j = Math.max(0, z - 2); j <= Math.min(grid - 1, z + 2); j++) {
      for (let i = Math.max(0, x - 2); i <= Math.min(grid - 1, x + 2); i++) {
        const id = indexAt(i, j), candidate = coordinate(id), gap = distance(point, candidate);
        if (available[id] && gap < shortest && lineClear(point, candidate)) {
          best = id;
          shortest = gap;
        }
      }
    }
    return best;
  }
  function route(from, to) {
    if (lineClear(from, to)) return [to];
    const start = nearest(from), end = nearest(to);
    if (start < 0 || end < 0) return null;
    const queue = [start];
    const costs = new Float32Array(nodes).fill(Infinity);
    const back = new Int32Array(nodes).fill(-1);
    const closed = new Uint8Array(nodes);
    costs[start] = 0;
    while (queue.length) {
      let best = 0, bestScore = Infinity;
      for (let i = 0; i < queue.length; i++) {
        const score = costs[queue[i]] + distance(coordinate(queue[i]), to) / step;
        if (score < bestScore) { best = i; bestScore = score; }
      }
      const current = queue.splice(best, 1)[0];
      if (current === end) {
        const path = [to];
        for (let node = end; node >= 0; node = back[node]) path.push(coordinate(node));
        path.reverse();
        const smooth = [];
        let origin = from;
        for (let i = 0; i < path.length;) {
          let next = path.length - 1;
          while (next > i && !lineClear(origin, path[next])) next--;
          origin = path[next];
          smooth.push(origin);
          i = next + 1;
        }
        return smooth;
      }
      closed[current] = 1;
      const x = current % grid, z = Math.floor(current / grid);
      for (const [dx, dz] of neighborMoves) {
        const i = x + dx, j = z + dz, candidate = indexAt(i, j);
        if (i < 0 || j < 0 || i >= grid || j >= grid || !available[candidate] || closed[candidate]) continue;
        if (dx && dz && (!available[indexAt(i, z)] || !available[indexAt(x, j)])) continue;
        const cost = costs[current] + Math.hypot(dx, dz);
        if (cost >= costs[candidate]) continue;
        if (!queue.includes(candidate)) queue.push(candidate);
        costs[candidate] = cost;
        back[candidate] = current;
      }
    }
    return null;
  }
  return { route, clear: point => clear(point, boxes), project: point => {
    if (clear(point, boxes)) return point;
    let closest = null, best = Infinity;
    for (let i = 0; i < nodes; i++) {
      if (!available[i]) continue;
      const candidate = coordinate(i);
      const gap = distance(candidate, point);
      if (gap < best) { best = gap; closest = candidate; }
    }
    return closest ?? { x: 0, z: 0 };
  } };
}

export function placementProblem(pose, placements) {
  const sector = sectors[pose.sector], spec = buildings[pose.kind];
  if (!sector || !spec || ![pose.x, pose.z, pose.angle].every(Number.isFinite)) return 'Choose a spot in this district.';
  const [left, right, top, bottom] = sector.bounds;
  const box = footprint(pose, 0.19);
  const width = project(box, [1, 0]), depth = project(box, [0, 1]);
  if (pose.x - width < left || pose.x + width > right || pose.z - depth < top || pose.z + depth > bottom) {
    return 'Keep the whole building inside its district.';
  }
  const others = placements.filter(item => item.id !== pose.id);
  if (others.some(item => overlaps(box, footprint(item, 0.33)))
    || Object.values(workSites).some(site => containsPoint(box, site, site.radius + 0.65))) {
    return 'Leave room around the buildings and work sites.';
  }
  const all = [...others, pose];
  const nav = makeNavigation(all);
  if (all.some(item => {
    const points = buildings[item.kind].style === 'field' ? fieldSpots(item).map(spot => spot.edge) : [entrance(item)];
    return points.some(point => !nav.clear(point) || !nav.route({ x: 0, z: 0 },point));
  })) return 'Leave a clear path to doors and crop rows.';
  return '';
}
