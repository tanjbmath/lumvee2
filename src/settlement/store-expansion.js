// New permanent landmarks. IDs are save keys; display categories reflect the
// structure's purpose, independently of its bounded village-wide effects.
// [category, display name, Gold, perks, [model size, width, depth], clip?]
const specs = {
  swallowPost: ['facilities','Swallow Post Office',4950,{walking:11,construction:4},[5.4,5.8,4.9]],
  paperKiteSchool: ['entertainment','Kitewind Flying Court',3700,{stress:9},[5.45,5.8,5.15],'KitewindLoop'],
  rainPatch: ['farming','Raincatcher Nursery',4200,{crops:10},[5.33,5.7,4.6]],
  crookedNinepins: ['entertainment','Crooked Ninepins Alley',4550,{stress:11},[5.8,5.3,6.25]],
  storyvaultLibrary: ['facilities','Storyvault Library',9200,{construction:19,stress:9},[5.5,5.3,5]],
  vintnerArch: ['farming','Grapevine Press',10400,{crops:21,construction:8},[5.3,5.7,4.25]],
  bellowsOrgan: ['entertainment','Bellows & Bells Music Pavilion',11600,{stress:22,clinicRest:8},[5.7,6.05,5],'BellowsLoop'],
  mooncapCellar: ['farming','Mooncap Mushroom Cellar',13300,{crops:20,illness:12},[5.2,5.6,5.2]],
  shadowPlayhouse: ['entertainment','Moon-Moth Shadow Theatre',14000,{stress:24,clinicRest:9},[5.45,5.8,4.5]],
  raincatchCistern: ['facilities','Raincatch Cistern',14800,{crops:20,illness:14},[4.8,4.4,5.2],'CisternFlow'],
  duckPondGame: ['entertainment','Duck-Dip Prize Pond',15700,{stress:25,walking:10},[5.35,5.7,5.65],'DuckPondLoop'],
  saffronSpire: ['farming','Saffron Seed Silo',16100,{crops:23,construction:13},[5.85,4.55,4.5]],
  copperdropBaths: ['facilities','Copperdrop Bathhouse',16700,{clinicRest:22,illness:15},[5.9,5.7,6.3]],
  emberhearthKitchen: ['facilities','Emberhearth Kitchen',28500,{clinicRest:24,illness:18},[5.3,5.7,4.6]],
  herbSpiral: ['farming','Spiral Herb Garden',35200,{crops:25,illness:19},[5.22,5.05,5.6]],
  acornCarousel: ['entertainment','Acorn Merry-Go-Round',41000,{stress:29,clinicRest:16},[5.65,5.4,6.1],'AcornCarouselLoop'],
  brasshourTower: ['facilities','Brasshour Clocktower',49000,{walking:20,construction:27},[8.2,3.5,4],'BrasshourLoop'],
  honeycombHollows: ['farming','Honeycomb Hollows Apiary',51500,{crops:28,illness:20},[5.16,5.55,3.65],'HoneybeeLoop'],
  lanternDanceHall: ['entertainment','Lanternlight Dance Hall',54300,{stress:28,clinicRest:21},[6.4,6.35,6.85]],
  timberloopCoaster: ['entertainment','Timberloop Trolley Ride',94000,{stress:32,clinicRest:27},[8.4,8.8,7.5],'TimberloopRide'],
};

export const landmarkExpansion = Object.fromEntries(Object.entries(specs).map(
  ([kind,[category,name,price,perks,[size,width,depth],clip]]) => [kind,{
    category,name,price,perks,size,width,depth,clip,model:`settlement/store-expansion/${kind}`,lazy:true,props:[],
  }],
));
