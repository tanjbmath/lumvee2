import './style.css';
import { createCitizens } from '../../src/settlement/citizens.js';
import { bindWorldInput } from '../../src/settlement/input.js';
import { hasMedievalModel, industrialEra, medievalEra } from '../../src/settlement/building-eras.js';
import { freightRail, sectors } from '../../src/settlement/definitions.js';
import { sawReward } from '../../src/settlement/carpentry.js';
import { barrowReward } from '../../src/settlement/logistics.js';
import { districtIndustrialProgress } from '../../src/settlement/progression.js';
import { newSettlement, settleLesson, stepSettlement } from '../../src/settlement/simulation.js';
import { advanceTrade, marketCapacity, requestCollection, stockMarket } from '../../src/settlement/trade.js';
import { createSettlementView } from '../../src/settlement/view.js';

const el = id=>document.getElementById(id);
const world = el('world');
const loading = el('loading');
const state = newSettlement();
const examples = [
  ['industry','joinery',-6,-12],['industry','forge',-17.4,-13.4],
  ['residential','well',17.3,-6.3],['residential','guestHouse',14.6,-12.8],
  ['agriculture','mill',-5.6,12.5],['agriculture','farmWell',-16.6,12.9],
  ['entertainment','hearthHall',15.5,12.3],['entertainment','storyPavilion',5.6,11],
  ['education','readingRoom',7,-39.8],['education','mapmakersTower',19.5,-35.8],
  ['commerce','weighHouse',46.3,-16.3],['commerce','exchange',46.2,-8.5],
  ['environment','greenWell',38,17.3],['environment','gardenGate',46,9.3],
  ['healthcare','apothecary',7.7,37.7],['healthcare','recoveryLodge',19.7,39.1],
];

for(const [i,[sector,kind,x,z]] of examples.entries()) {
  state.buildings.push({id:`building-${101+i}`,sector,kind,x,z,angle:0,level:2});
}
for(const pose of state.buildings) if(hasMedievalModel(pose.kind)) pose.era=medievalEra;
for(const district of Object.values(state.districts)) district.level=6;
state.time=23;
state.discoveries.push(sawReward,barrowReward);
const medievalPoses=structuredClone(state.buildings);
for(const sector of Object.keys(sectors)){
  const {sites}=districtIndustrialProgress(state,sector);
  for(let i=0;i<sites.length;i++){
    state.gold=10000;
    state.districts[sector].resource=10000;
    const job=settleLesson(state,{id:`preview-${sector}-${i}`,sector,activity:'arithmetic-practice'},
      {score:100,difficulty:'hard'},()=>.999);
    if(job?.pose.era!==industrialEra) throw Error('The sample district could not move to the Industrial era');
    job.elapsed=job.duration;
    stepSettlement(state,0);
  }
}
const industrialPoses=structuredClone(state.buildings);
const village=createCitizens(state,()=>.5);
const district=el('district');
const era=el('era');
const primary = {industry:'wren',residential:'briar',agriculture:'poppy',entertainment:'lark',
  education:'clover',commerce:'saffron',environment:'fern',healthcare:'sage'};
const freightActivity={inbound:'Freight train approaching',loading:'Loading the freight cars',outbound:'Freight train departing'};

async function showPreview() {
  const view=await createSettlementView(world,state,village);
  const input=bindWorldInput(world,view,{
    markerLayer:el('world-markers'),dragDraft:()=>false,placeDraft:()=>{},pan:view.pan,tap:()=>{},
  });
  const pause=el('pause'), stage=el('stage'), terminal=el('terminal');
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let watchingFreight=false;
  let previous=performance.now(), shownStage;
  function setPause(){
    pause.textContent=paused?'Play':'Pause';
    pause.setAttribute('aria-pressed',String(paused));
  }
  function focus(){
    watchingFreight=false;
    terminal.hidden=district.value!=='commerce'||era.value!==industrialEra;
    const sites=state.buildings.filter(pose=>pose.sector===district.value);
    const middle=axis=>sites.reduce((sum,pose)=>sum+pose[axis],0)/sites.length;
    view.lookAt(middle('x'),middle('z')+1.6,true);
    view.zoom(.76);
  }
  const changeEra=()=>{
    const layouts=era.value===industrialEra?industrialPoses:medievalPoses;
    for(const [i,pose] of state.buildings.entries()){
      pose.era=layouts[i].era;
      pose.level=layouts[i].level;
    }
    state.trade.cart=null;
    state.trade.stock.length=0;
    for(const person of village.people){
      person.phase='idle';
      person.elapsed=0;
      person.duration=.25;
      person.row=null;
      person.careSlot=null;
      person.moving=false;
    }
    village.rebuild();
    focus();
    view.invalidate();
  };
  for(const [id,spec] of Object.entries(sectors)) district.add(new Option(spec.name,id));
  district.addEventListener('change',focus);
  era.addEventListener('change',changeEra);
  pause.addEventListener('click',()=>{paused=!paused;setPause();});
  terminal.addEventListener('click',()=>{
    watchingFreight=true;
    if(!state.trade.cart){
      const goods=['timber','stone','produce'];
      while(state.trade.stock.length<marketCapacity(state)){
        stockMarket(state,goods[state.trade.stock.length%goods.length]);
      }
      state.districts.commerce.activity=100;
      requestCollection(state);
    }
    view.lookAt(freightRail.platform.x+2,freightRail.platform.z,true);
    view.zoom(.76);
  });
  setPause();
  focus();
  const frame=now=>{
    const dt=paused||document.hidden?0:Math.min(.18,Math.max(0,(now-previous)/1000));
    previous=now;
    if(dt){state.time+=dt;village.step(dt);if(state.trade.cart)advanceTrade(state,dt);}
    input.flush();
    view.render(dt,input.active());
    const person=village.people.find(person=>person.id===primary[district.value]);
    const current=watchingFreight ? freightActivity[state.trade.cart?.phase]??'Shipment delivered'
      : person && village.details(person).activity;
    if(current!==shownStage){
      stage.textContent=current??'';
      shownStage=current;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());
  loading.hidden=true;
  document.querySelector('.controls').hidden=false;
}

showPreview().catch(error=>{
  console.error(error);
  loading.textContent='The preview could not load. Check that WebGL is available and reload.';
});
