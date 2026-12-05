import { plannedReserveRoadPoints, reserveBounds } from './district-reserves.js';
import {ridgeApron,ridgeGrade,stonewatch} from './highlands.js';
import { plotRoads } from './plot-roads.js';
import { spaceLandmarks } from './space-landmarks.js';
import { bridgeLane, buildings, buildAreas, distance, goldStore, landPlots, riverAt, riverHalfWidth, settlementBounds, tradeRoad, workSites } from './definitions.js';

const clearance = 0.46;
const roads = [
  [[-24, 1], [-15, -0.35], [-7, 0.6], [0, 0], [7, -0.6], [15, 0.15], [24, -0.9], [34, -.2], ...tradeRoad],
  [[1, -53], [0.4, -40], [0.18, -29], [0.45, -22], [0.6, -13], [-0.2, -7], [0, 0], [0.35, 8], [-0.4, 16], [0.1, 25], [1.2, 31], [1.4, 40], [1.25, 47]],
  [[28.8, -26.5], [28.5, -13], [28.9, -.55], [28.7, 12], [28.85, 26]],
  [[.28, -24.8], [8.6, -24.75], [17, -24.6], [24.15, -25.05], [28.8, -26.5]],
];
export const roadPaths = roads;
export const branchRoadPaths = [
    [[-10, 0],[-11,-2],[-11,-5.3]], [[8,0],[7,-2.9],[7,-4.8]],
    [[13,-0.05],[12.5,-2.2],[12,-5]], [[-7,0.5],[-7,2.8],[-8,5.1],[-10.5,5.8]],
    [[11,0.05],[12,1.7],[12,3.2],[11.4,5.4]], [[-23,0.84],[-27,0.6],[-30,0.3],[-31.95,-.55]],
    [[17,-24.6],[15.3,-27.4],[13.8,-30.3]],
    [[39.7,.1],[39.5,-2.8],[39.95,-5.77]],
    [[38.2,.1],[39,3.7],[39.5,7.1]],
    [[38,2.1],[34.9,5.9],[34.0,11.2],[35.2,13.1]],
    [[1.4,40],[4.6,40.2],[8.6,40.6],[12.8,40.6]],
    [[1.3,45],[-.9,44.5],[-3.2,45.1]],
];
// Freight, bridge and purchased-plot approaches are never doorway spurs.
export const fixedBranchIndices = Object.freeze([5,7,11]);
const roadSegments = roads.flatMap(path => path.slice(1).map((end,i) => [path[i],end]));

function segmentDistance(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function roadDistance(x, z) {
  let nearest = Infinity;
  for (const [start,end] of roadSegments) nearest = Math.min(nearest,segmentDistance(x,z,start,end));
  return nearest;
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

export function entrance(pose, offset = 0.78, side = 0) {
  const reach = buildings[pose.kind].depth / 2 + offset;
  const s = Math.sin(pose.angle), c = Math.cos(pose.angle);
  return { x: pose.x + s * reach + c * side, z: pose.z + c * reach - s * side };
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

// Rare outdoor commissions reserve the passable street surface as well as
// doors and citizen routes. A small margin accounts for the renderer's curves.
const sampleRoad = path => path.slice(1).flatMap(([bx,bz],i)=>{
  const [ax,az]=path[i], count=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.26));
  return Array.from({length:count+1},(_,j)=>({x:ax+(bx-ax)*j/count,z:az+(bz-az)*j/count}));
});
const mainRoadSamples=roadPaths.flatMap(sampleRoad), branchRoadSamples=branchRoadPaths.flatMap(sampleRoad);
const plotRoadSamples=new Map();
export function landmarkRoadClear(pose,ownedPlots) {
  const box=footprint(pose);
  if(mainRoadSamples.some(point=>containsPoint(box,point,1.48)) ||
     branchRoadSamples.some(point=>containsPoint(box,point,.89)))return false;
  return !plotRoads(ownedPlots).some(([id,,,points])=>{
    if(!plotRoadSamples.has(id))plotRoadSamples.set(id,sampleRoad(points));
    return plotRoadSamples.get(id).some(point=>containsPoint(box,point,.64));
  });
}

function obstacles(placements) {
  return placements.map(item => footprint(item));
}

function clear(point, boxes, padding=clearance) {
  const { x, z } = point;
  const inRiver = Math.abs(x - riverAt(z)) < riverHalfWidth(z) - .15;
  return (!inRiver || bridgeLane(x,z)) && !boxes.some(box => containsPoint(box, point, padding))
    && !Object.values(workSites).some(site => distance(point, site) < site.radius + padding);
}

const { left, right, top, bottom } = settlementBounds;
const step = 0.75;
const columns = Math.ceil((right - left) / step) + 1;
const rowsInGrid = Math.ceil((bottom - top) / step) + 1;
const nodes = columns * rowsInGrid;
const neighborMoves = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const indexAt = (i, j) => j * columns + i;
const coordinate = id => ({ x: left + id % columns * step, z: top + Math.floor(id / columns) * step });
const inBounds = ({x,z}) => x >= left && x <= right && z >= top && z <= bottom;

export function makeNavigation(placements, ownedPlots = [], padding=clearance) {
  const boxes = obstacles(placements);
  const lockedPlots = Object.entries(landPlots).filter(([id])=>!ownedPlots.includes(id)).map(([,plot])=>plot.bounds);
  const walkable = point => ((point.z>-23)||ridgeGrade(point.x,point.z)<1.57) && clear(point,boxes,padding) && !lockedPlots.some(([left,right,top,bottom])=>
    point.x > left && point.x < right && point.z > top && point.z < bottom);
  const available = new Uint8Array(nodes);
  function cellClear(id) {
    if (!available[id]) {
      const point = coordinate(id);
      available[id] = inBounds(point) && walkable(point) ? 2 : 1;
    }
    return available[id] === 2;
  }
  function lineClear(a, b) {
    const samples = Math.max(1, Math.ceil(distance(a, b) / 0.31));
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      if (!walkable({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
    }
    return true;
  }
  function nearest(point) {
    const x = Math.round((point.x - left) / step), z = Math.round((point.z - top) / step);
    let best = -1, shortest = Infinity;
    for (let j = Math.max(0, z - 2); j <= Math.min(rowsInGrid - 1, z + 2); j++) {
      for (let i = Math.max(0, x - 2); i <= Math.min(columns - 1, x + 2); i++) {
        const id = indexAt(i, j), candidate = coordinate(id), gap = distance(point, candidate);
        if (cellClear(id) && gap < shortest && lineClear(point, candidate)) {
          best = id;
          shortest = gap;
        }
      }
    }
    return best;
  }
  function route(from, to) {
    if (!inBounds(from) || !inBounds(to)) return null;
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
      const x = current % columns, z = Math.floor(current / columns);
      for (const [dx, dz] of neighborMoves) {
        const i = x + dx, j = z + dz, candidate = indexAt(i, j);
        if (i < 0 || j < 0 || i >= columns || j >= rowsInGrid || !cellClear(candidate) || closed[candidate]) continue;
        if (dx && dz && (!cellClear(indexAt(i, z)) || !cellClear(indexAt(x, j)))) continue;
        const cost = costs[current] + Math.hypot(dx, dz);
        if (cost >= costs[candidate]) continue;
        if (!queue.includes(candidate)) queue.push(candidate);
        costs[candidate] = cost;
        back[candidate] = current;
      }
    }
    return null;
  }
  return { route, lineClear, clear: point => inBounds(point) && walkable(point), project: point => {
    if (inBounds(point) && walkable(point)) return point;
    let closest = null, best = Infinity;
    for (let i = 0; i < nodes; i++) {
      if (!cellClear(i)) continue;
      const candidate = coordinate(i);
      const gap = distance(candidate, point);
      if (gap < best) { best = gap; closest = candidate; }
    }
    return closest ?? { x: 0, z: 0 };
  } };
}

export function placementProblem(pose, placements, ownedPlots = []) {
  if (Object.hasOwn(goldStore,pose.kind) && Object.hasOwn(landPlots,pose.sector) && !ownedPlots.includes(pose.sector)) return 'Choose a district or a plot you own.';
  const sector = buildAreas[pose.sector], spec = buildings[pose.kind];
  if (!sector || !spec || ![pose.x, pose.z, pose.angle].every(Number.isFinite)) return 'Choose a spot in this district.';
  const summitCommission=pose.kind===ridgeApron.kind&&pose.sector===stonewatch&&pose.id===ridgeApron.id
    &&pose.x===ridgeApron.x&&pose.z===ridgeApron.z&&pose.angle===ridgeApron.angle;
  const summitOpen=pose.sector===stonewatch&&placements.some(p=>p.kind===ridgeApron.kind&&p.sector===stonewatch);
  const summitBounds=[-19.25,-7.7,-41.3,-31.7];
  const reserve=reserveBounds(pose);
  if(pose.reserve!=null&&pose.reserve!==0&&!reserve)return 'Choose a clearing in this district.';
  const [left, right, top, bottom] = reserve ?? (summitCommission||summitOpen?summitBounds:sector.buildBounds ?? sector.bounds);
  const box = footprint(pose, 0.19);
  const width = project(box, [1, 0]), depth = project(box, [0, 1]);
  if (pose.x - width < left || pose.x + width > right || pose.z - depth < top || pose.z + depth > bottom) {
    return Object.hasOwn(landPlots,pose.sector) ? 'Keep the whole building in the plot’s clearing.' : 'Keep the whole building inside its district.';
  }
  if (sector.mountain && (!ownedPlots.includes(pose.sector) || box.axes.some(([ax,az],i)=>
    box.axes.some(([bx,bz],j)=>i!==j&&[-1,1].some(a=>[-1,1].some(b=>
      ridgeGrade(pose.x+ax*box.half[i]*a+bx*box.half[j]*b,pose.z+az*box.half[i]*a+bz*box.half[j]*b)>.22))))))return 'Keep the building on the flat summit.';
  if ((Object.hasOwn(spaceLandmarks,pose.kind)||Object.hasOwn(goldStore,pose.kind)||sector.mountain) && !landmarkRoadClear(pose,ownedPlots)) return 'Keep the landmark clear of the road.';
  if (reserve) {
    // Keep even later-tier public approaches free, so opening a second lot
    // never uproots the player’s first reserve layout.
    if (plannedReserveRoadPoints.some(point=>containsPoint(box,point,.64))) return 'Leave room for the reserve road.';
    if (box.axes.some(([ax,az],i)=>box.axes.some(([bx,bz],j)=>i!==j&&[-1,1].some(a=>[-1,1].some(b=>
      ridgeGrade(pose.x+ax*box.half[i]*a+bx*box.half[j]*b,pose.z+az*box.half[i]*a+bz*box.half[j]*b)>.32)))))
      return 'Choose a flatter part of this clearing.';
  }
  const others = placements.filter(item => item.id !== pose.id);
  const spacingBox = footprint(pose,.26);
  if (others.some(item => overlaps(spacingBox,footprint(item,.26)))
    || Object.values(workSites).some(site => containsPoint(box, site, site.radius + 0.65))) {
    return 'Leave room around the buildings and work sites.';
  }
  const all = [...others, pose];
  const nav = makeNavigation(all,ownedPlots);
  if (all.some(item => {
    const points = buildings[item.kind].style === 'field' ? fieldSpots(item).map(spot => spot.edge) : [entrance(item)];
    return points.some(point => !nav.clear(point) || !nav.route({ x: 0, z: 0 },point));
  })) return 'Leave a clear path to doors and crop rows.';
  return '';
}
