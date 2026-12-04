// Local lanes hug plot edges, outside every woodland building clearing.
// Conditional links never open a road through an unpurchased plot.
const lanes = [
  ['bridgewood',['bridgewood'], 'agriculture',[[-31.95,-.55],[-33.15,-.7],[-33.15,-5.85],[-44.85,-5.85]]],
  ['heronWood',['heronWood'], 'agriculture',[[-33.15,-8.15],[-33.15,-19.85],[-44.85,-19.85],[-44.85,-8.15]]],
  ['birchHollow',['birchHollow'], 'agriculture',[[-47.15,-5.85],[-58.85,-5.85],[-58.85,5.85]]],
  ['mossGrove',['mossGrove'], 'agriculture',[[-47.15,-8.15],[-47.15,-19.85],[-58.85,-19.85],[-58.85,-8.15]]],
  ['eastgate',['eastgate'], 'commerce',[[57.15,-1.8],[57.15,5.85],[68.85,5.85]]],
  ['hazelGrove',['hazelGrove'], 'commerce',[[71.15,5.85],[82.85,5.85],[82.85,-1.65]]],
  ['fernGlade',['fernGlade'], 'environment',[[57.15,8.15],[57.15,19.85],[68.85,19.85],[68.85,8.15]]],
  ['pineRidge',['pineRidge'], 'environment',[[71.15,8.15],[71.15,19.85],[82.85,19.85]]],
  ['beach',['beach'], 'healthcare',[[1.35,43.25],[-.2,42.28],[-3.8,42.28],[-13.5,42.28]]],
  ['wood-north',['bridgewood','heronWood'], 'agriculture',[[-33.15,-5.85],[-33.15,-8.15]]],
  ['wood-west',['bridgewood','birchHollow'], 'agriculture',[[-44.85,-5.85],[-47.15,-5.85]]],
  ['wood-northwest',['birchHollow','mossGrove'], 'agriculture',[[-47.15,-5.85],[-47.15,-8.15]]],
  ['wood-upper',['heronWood','mossGrove'], 'agriculture',[[-44.85,-19.85],[-47.15,-19.85]]],
  ['east-south',['eastgate','fernGlade'], 'environment',[[57.15,5.85],[57.15,8.15]]],
  ['east-east',['eastgate','hazelGrove'], 'commerce',[[68.85,5.85],[71.15,5.85]]],
  ['east-southeast',['hazelGrove','pineRidge'], 'environment',[[71.15,5.85],[71.15,8.15]]],
  ['east-lower',['fernGlade','pineRidge'], 'environment',[[68.85,8.15],[71.15,8.15]]],
];
export function plotRoads(ownedPlots=[]) {
  const owned=new Set(ownedPlots);
  return lanes.filter(([,plots])=>plots.every(plot=>owned.has(plot)));
}

const reducibleScenery=new Set(['pine','treeLarge','treeSmall','bush','rock','grass','flowers']);
export function plotRoadScenery({name,x,z,size}) {
  if(!reducibleScenery.has(name))return [];
  const tree=['pine','treeLarge','treeSmall'].includes(name);
  return lanes.filter(([id,,,points])=>points.slice(1).some(([bx,bz],i)=>{
    const [ax,az]=points[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-ax-dx*t,z-az-dz*t)<(id==='beach'?.32:.60)+(tree?size*.28:size*.20);
  })).map(road=>road[0]);
}
