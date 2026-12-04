// Optional civic discoveries use the normal lesson and construction loop.
// They never appear in an earlier-era pool or gate an era on a lucky roll.
export const modernDiscoveries = {
  solarWorkshop: {sector:'industry', name:'Sunbeam Maker Lab', width:4.2, depth:3.8, size:4.2, style:'work'},
  waterLab: {sector:'environment', name:'Rainloop Water Lab', width:4, depth:3.6, size:3.9, style:'frame'},
  storySculpture: {sector:'education', name:'The Story in the Wind', width:3.6, depth:3.4, size:3.5, style:'fair'},
  kineticGarden: {sector:'entertainment', name:'Spinning Seasons Garden', width:4, depth:3.8, size:4, style:'fair'},
};

export const modernDiscoveryKind = Object.fromEntries(
  Object.entries(modernDiscoveries).map(([kind,{sector}])=>[sector,kind]),
);

const chanceByDifficulty = {
  easy:[.04,.09], medium:[.07,.15], hard:[.11,.23],
};

export function modernDiscoveryChance({score,difficulty}) {
  const [low,high] = chanceByDifficulty[difficulty] ?? [0,0];
  return low + (high-low)*Math.min(1,Math.max(0,score/100));
}
