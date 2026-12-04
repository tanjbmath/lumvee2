// Optional Space discoveries. They are not one of the 48 typical rebuilds.
const landmark=(sector,name,purpose,width,depth,style,tier=1)=>Object.freeze({
  sector,name,purpose,width,depth,style,tier,size:Math.max(width,depth),model:'projectBase',
});
export const spaceLandmarks=Object.freeze({
  pocketPlanetarium:landmark('education','Pocket Planetarium','A shell opens around a model of a planet, where neighbours can compare its day and night sides.',3.10,2.80,'fair'),
  livingOrrery:landmark('education','Living Orrery','Watch planets orbit at different distances around a miniature Sun.',2.85,2.65,'frame',2),
  solarCommons:landmark('residential','Sunpetal Commons','Four petal-shaped canopies give neighbours shade while collecting sunlight.',2.75,2.70,'fair'),
  skybridgePlayhouse:landmark('residential','Skybridge Playhouses','A bright enclosed bridge links two little community spaces above a garden.',3.05,2.55,'frame',2),
  butterflyDome:landmark('environment','Butterfly Biodome','Native plants give pollinators food and shelter through the seasons.',2.80,2.60,'frame'),
  cloudcatcher:landmark('environment','Cloudcatcher Grove','Watch droplets collect on the fog nets and run down into the trough.',2.85,2.35,'work',2),
  roverTrials:landmark('industry','Rover Trials Yard','A test rover drives a loop so engineers can compare different surfaces.',3.20,2.80,'work'),
  flywheelWorks:landmark('industry','Flywheel Works','A big spinning wheel shows how motion can store energy.',2.75,2.30,'frame',2),
  moonsoilLab:landmark('agriculture','Moonsoil Grow Lab','Compare plants in different soils under three small greenhouse domes.',2.20,1.97,'frame'),
  pollinatorCarousel:landmark('agriculture','Pollinator Carousel','A colourful ring of flowering trays brings different pollinators together.',2.09,2.09,'fair',2),
  orbitPost:landmark('commerce','Orbit Post Exchange','Turntable shelves sort outgoing parcels into different destinations.',2.85,2.55,'work'),
  skyhookCargo:landmark('commerce','Skyhook Cargo Crane','A public loading gantry demonstrates how cranes lift and balance a load.',3.20,2.60,'work',2),
  sunrayBaths:landmark('healthcare','Sunray Recovery Baths','Shallow warm pools make low-impact exercise easier.',3.00,2.75,'fair'),
  gentleSteps:landmark('healthcare','Gentle Steps Studio','Rails, ramps and stepping pads make movement practice accessible.',2.85,2.65,'frame',2),
  auroraShell:landmark('entertainment','Aurora Music Shell','Curved fins reflect sound toward a tiny open-air audience.',2.95,2.65,'fair'),
  cometSculpture:landmark('entertainment','Comet Loop Sculpture','Two colourful comets chase one another around a playful sculpture.',2.95,2.70,'fair',2),
});
export const spaceLandmarkKinds=Object.keys(spaceLandmarks);
export const spaceLandmarksByDistrict=Object.freeze(Object.fromEntries(
  [...new Set(Object.values(spaceLandmarks).map(({sector})=>sector))].map(sector=>[
    sector,Object.freeze(spaceLandmarkKinds.filter(kind=>spaceLandmarks[kind].sector===sector)),
  ]),
));

const baseChances={
  easy:[.035,.085], medium:[.06,.14], hard:[.09,.21],
};
export function spaceLandmarkChance({score,difficulty}, tier) {
  const [min,max]=baseChances[difficulty]??[0,0];
  return (min+(max-min)*Math.min(1,Math.max(0,score/100)))*(tier===2?.63:1);
}
