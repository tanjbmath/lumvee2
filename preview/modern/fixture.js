import {modernDiscoveryKind} from '../../src/settlement/modern-discoveries.js';
import {decodeSettlement,newSettlement,settleLesson,stepSettlement} from '../../src/settlement/simulation.js';
import {industrialEra,medievalEra,modernEra,hasMedievalModel} from '../../src/settlement/building-eras.js';
import {districtModernProgress,eraPath,spaceReadiness} from '../../src/settlement/progression.js';
import {newCow} from '../../src/settlement/husbandry.js';
import {marketCapacity,requestCollection,stockMarket} from '../../src/settlement/trade.js';

// Reproducible full-town fixture. The starting field was moved in this
// fixture only to make room for every agricultural development at once.
const placements=[
  ["forge","industry",-15,-22.9,0.15],
  ["brassForge","industry",-16.6,-15.7,-1.5708],
  ["mine","industry",-8.6,-16.5,1.5708],
  ["sawmill","industry",-8.6,-23.7,1.5708],
  ["joinery","industry",-5.4,-9.3,1.5708],
  ["smithYard","industry",-5.4,-4.5,0.15],
  ["roseCottage","residential",13.8,-19.7,-0.16],
  ["cottageBlue","residential",6.6,-19.7,0],
  ["guestHouse","residential",21.8,-5.3,0],
  ["well","residential",5.8,-13.3,1.5708],
  ["lanternPost","residential",17.3,-6.3,1.5708],
  ["field","agriculture",-11,12.55,0.15],
  ["pasture","agriculture",-17.7,6.3,3.14159],
  ["granary","agriculture",-5.4,5.35,-1.5708],
  ["secondField","agriculture",-16.6,18.95,-0.16],
  ["cloverMill","agriculture",-7.2,18.5,0],
  ["mill","agriculture",-11.8,5.35,3.14159],
  ["farmWell","agriculture",-3.8,13.35,1.5708],
  ["lodge","entertainment",20.2,12.55,0.15],
  ["hearthHall","entertainment",5.8,17.35,1.5708],
  ["storyPavilion","entertainment",20.2,5.35,0],
  ["market","entertainment",5,8.55,0],
  ["festivalTent","entertainment",17.8,19.75,-1.5708],
  ["studyTower","education",21,-35,1.5708],
  ["readingRoom","education",8.2,-42.2,1.5708],
  ["owlArchive","education",17,-40.6,1.5708],
  ["mapmakersTower","education",6.6,-33.4,-1.5708],
  ["tradersHall","commerce",48.3,-14.9,-0.16],
  ["weighHouse","commerce",41.4,-19,0.15],
  ["greenMarket","commerce",50,-6,1.5708],
  ["exchange","commerce",33.9,-15.7,1.5708],
  ["orchard","environment",48.3,6.15,3.14159],
  ["rangersLodge","environment",40.3,18.15,3.14159],
  ["gardenGate","environment",45.9,11.75,3.14159],
  ["greenWell","environment",38.7,4.55,0],
  ["recoveryLodge","healthcare",5.9,37.4,0.15],
  ["birchInfirmary","healthcare",13.1,30.2,0],
  ["restGarden","healthcare",22.9,42.6,0],
  ["apothecary","healthcare",18.7,30.2,0],
  ["careSpring","healthcare",6.7,29.4,0],
];
function town() {
  const state=newSettlement();
  for(const [kind,sector,x,z,angle] of placements){
    if(kind==='field')Object.assign(state.buildings.find(p=>p.id==='barley'),{x,z,angle});
    else state.buildings.push({id:'demo-'+kind,kind,sector,x,z,angle,finish:state.buildings.length%6});
  }
  if(state.buildings.length!==48)throw Error('Preview does not contain the full 48-site set');
  for(const p of state.buildings){p.era=industrialEra;p.level=3;}
  for(const d of Object.values(state.districts)){d.level=9;d.activity=100;}
  state.cow=newCow();
  state.time=28.5;
  state.crops.barley=Array(6).fill(0);
  state.crops['demo-secondField']=Array(6).fill(0);
  state.discoveries.push(...new Set(state.buildings.map(p=>p.kind)),'woodland-deer','pasture-sheep','river-fishing');
  return state;
}
function contract(state,sector){
  const n=state.lessons.length;
  state.gold=30000;
  state.districts[sector].resource=2500;
  const job=settleLesson(state,{id:'modern-demo-'+n,sector,activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>.56);
  if(job?.pose.era!==modernEra)throw Error(sector+' did not use the real Modern upgrade flow');
  return job;
}
export function snapshot(mode) {
  const state=town();
  if(mode==='paving'){
    for(const sector of ['education','environment']){
      const lead=contract(state,sector);
      lead.supplied=true;lead.elapsed=lead.duration;
      stepSettlement(state,0);
    }
    const job=contract(state,'agriculture');
    job.supplied=true;job.elapsed=job.duration*.60;
  }else if(mode==='modern'){
    for(const sector of Object.keys(eraPath)){
      while(districtModernProgress(state,sector).first){
        const job=contract(state,sector);
        job.supplied=true;
        job.elapsed=job.duration;
        stepSettlement(state,0);
      }
    }
  }else if(mode!=='industrial'){
    for(const pose of state.buildings)
      pose.era=mode==='medieval'&&hasMedievalModel(pose.kind)?medievalEra:undefined;
  }
  if(mode!=='paving'){
    const goods=['timber','stone','produce'];
    while(state.trade.stock.length<marketCapacity(state))stockMarket(state,goods[state.trade.stock.length%3]);
    if(mode==='medieval')state.trade.horseUnlocked=true;
    requestCollection(state);
    state.trade.cart.phase='loading';
    state.trade.cart.order=state.trade.stock.length;
    state.trade.cart.elapsed=.5;
  }
  return decodeSettlement(JSON.stringify(state));
}

export function discoverySnapshot(){
  const state=snapshot('modern');
  // Only the isolated test town relocates these plots to exhibit all eight
  // discoveries at once. Real player layouts are never rearranged.
  for (const [kind,x,z,angle] of [
    ["forge",-16.25,-22.4,3.14159],
    ["brassForge",-17.55,-15.25,-1.5708],
    ["mine",-11.05,-16.55,1.5708],
    ["sawmill",-5.2,-6.15,1.5708],
    ["joinery",-9.1,-23.7,0.15],
    ["smithYard",-5.2,-17.85,0],
    ["tradersHall",48.45,-19.45,1.5708],
  ]) Object.assign(state.buildings.find(p=>p.kind===kind),{x,z,angle});
  for(const [sector,kind] of Object.entries(modernDiscoveryKind)){
    state.gold=30000;state.districts[sector].resource=2500;
    // Keep this Modern-only fixture just under Space readiness while the
    // real reward selector chooses each civic project. Its pictured town
    // then returns to a completed Modern baseline.
    const spare=sector==='education'?'environment':'education';
    const unfinished=state.buildings.filter(p=>p.sector===spare&&p.era===modernEra).slice(spaceReadiness.districtTypes-1);
    unfinished.forEach(p=>p.era=industrialEra);
    const job=settleLesson(state,{id:'discovery-demo-'+sector,sector,activity:'arithmetic-practice'},{score:65,difficulty:'easy'},()=>.999);
    unfinished.forEach(p=>p.era=modernEra);
    if(job?.pose.kind!==kind)throw Error('Preview did not build '+kind);
    job.supplied=true;job.elapsed=job.duration;stepSettlement(state,0);
  }
  return decodeSettlement(JSON.stringify(state));
}
