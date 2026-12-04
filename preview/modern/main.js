import {createCitizens} from '../../src/settlement/citizens.js';
import {decodeSettlement,newSettlement,settleLesson,stepSettlement} from '../../src/settlement/simulation.js';
import {industrialEra,medievalEra,modernEra,hasMedievalModel} from '../../src/settlement/building-eras.js';
import {districtModernProgress} from '../../src/settlement/progression.js';
import {sectors} from '../../src/settlement/definitions.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {bindWorldInput} from '../../src/settlement/input.js';
import {newCow} from '../../src/settlement/husbandry.js';
import {placementProblem} from '../../src/settlement/layout.js';
import {marketCapacity,requestCollection,stockMarket} from '../../src/settlement/trade.js';

const titles={industry:'Repair Workshop',residential:'Roof Garden Homes',agriculture:'Modern Sunmeadow',
  entertainment:'Community Stage',education:'Owlcrest Lens Lab',commerce:'Dispatch Market',
  environment:'Rain & Reuse Yard',healthcare:'Willowrest Health Centre'};
const labelPositions={industry:[-16,-17],residential:[19,-14],agriculture:[-17,24],entertainment:[19,24],
  education:[23,-43],commerce:[50,-17],environment:[52,23],healthcare:[21,43]};
const framePoints={industry:['workshop',0,.9,.69],residential:['cabin',0,.75,.70],agriculture:['field',.9,2.7,1.12],
  entertainment:['camp',0,1,.70],education:['school',0,.75,.70],commerce:['tradeStall',1.4,.85,.81],
  environment:['nursery',0,.75,.73],healthcare:['clinic',0,.75,.72]};

function town() {
  const state=newSettlement();
  const farms=[['secondField',-6.2,15.8],['pasture',-16.2,18.55],['farmWell',-5,7.2],['mill',-18.3,6]];
  for(const [kind,x,z] of farms)state.buildings.push({id:'demo-'+kind,kind,x,z,sector:'agriculture',angle:0,level:3,finish:3});
  const lists={industry:['joinery','forge','mine'],residential:['guestHouse','cottageBlue','well'],entertainment:['festivalTent','hearthHall'],
    education:['mapmakersTower','readingRoom','studyTower'],commerce:['exchange','weighHouse','tradersHall'],
    environment:['orchard','rangersLodge','gardenGate'],healthcare:['restGarden','recoveryLodge','apothecary']};
  for(const [sector,list] of Object.entries(lists)){
    const info=sectors[sector],[l,r,t,b]=info.bounds, grid=[];
    for(let z=t+1;z<b;z++)for(let x=l+1;x<r;x++)grid.push([x,z]);
    const choices=[...info.plots,...info.extraPlots,...grid];
    for(const kind of list){
      let fit=null;
      for(const [x,z] of choices){
        for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI]){
          const p={id:'demo-'+kind,kind,x,z,sector,angle,level:3,finish:state.buildings.length%6};
          if(!placementProblem(p,state.buildings)){fit=p;break;}
        }
        if(fit)break;
      }
      if(fit)state.buildings.push(fit);
    }
  }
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
function snapshot(mode) {
  const state=town();
  if(mode==='paving'){
    const job=contract(state,'agriculture');
    job.supplied=true;job.elapsed=job.duration*.60;
  }else if(mode==='modern'){
    for(const sector of Object.keys(sectors)){
      for(let i=0;i<5;i++){
        if(!districtModernProgress(state,sector).first)break;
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
const params=new URLSearchParams(location.search), capture=params.has('capture');
const stage=['forest','medieval','industrial','modern','paving'].includes(params.get('era'))?params.get('era'):'modern';
const district=params.get('district'),focus=district==='roads'||Object.hasOwn(sectors,district)?district:'town';
const world=document.querySelector('#world'), state=snapshot(stage),
  village=createCitizens(state,()=>.27), view=await createSettlementView(world,state,village);
let frameTime=performance.now(),paused=capture;
const label=(x,z,title)=>{
  const p=view.project(x,z,.2);
  const tag=document.createElement('span');tag.className='pin';tag.textContent=title;
  tag.style.left=p.x+'px';tag.style.top=p.y+'px';document.querySelector('#markers').append(tag);
};
function choose(id){
  const markers=document.querySelector('#markers');markers.replaceChildren();
  document.querySelector('#caption h1').textContent=stage==='paving'?'Sunmeadow road works':id==='town'?
    `${stage[0].toUpperCase()+stage.slice(1)} Alderbrook`
    :id==='roads'?`Sunmeadow crossroads · ${stage}`:stage==='modern'?titles[id]:`${sectors[id].name} · ${stage}`;
  document.querySelector('#caption div').textContent=stage==='paving'?'A supplied project opens a paving work patch':
    stage==='modern'?'District conversions, citizen work and upgraded streets':'Same routes, different street surfaces';
  view.resetCamera();
  if(id==='town'){
    view.lookAt(14,-1.7,false);view.zoom(1.82);
  }else if(id==='roads'){
    view.lookAt(-7.6,2.4,true);view.zoom(.82);
  }else{
    const [kind,dx,dz,zoom]=framePoints[id],p=state.buildings.find(p=>p.kind===kind);
    view.lookAt(p.x+dx,p.z+dz,true);view.zoom(zoom);
  }
  view.render(.14);
  if(id==='town')for(const [sector,[x,z]] of Object.entries(labelPositions))label(x,z,sectors[sector].name);
}
let time=0;
const selector=document.querySelector('#focus');
selector.add(new Option('Whole town','town'));selector.add(new Option('Sunmeadow crossroads','roads'));
for(const [id,zone] of Object.entries(sectors))selector.add(new Option(zone.name,id));
selector.value=focus;
const eras=document.querySelector('#stage');eras.value=stage;
eras.addEventListener('change',()=>{
  const url=new URL(location.href);url.searchParams.set('era',eras.value);url.searchParams.set('district',selector.value);location.href=url;
});
selector.addEventListener('change',()=>choose(selector.value));
document.querySelector('#pause').addEventListener('click',event=>{
  paused=!paused;event.target.textContent=paused?'Play':'Pause';
});
if(capture)document.documentElement.dataset.capture='';
const input=bindWorldInput(world,view,{markerLayer:document.querySelector('#markers'),dragDraft:()=>false,placeDraft:()=>{},pan(dx,dy){
  document.querySelector('#markers').replaceChildren();view.pan(dx,dy);
},tap:()=>{}});
if(capture){
  // Sample real citizen scripts at an active moment without changing the
  // chosen construction stage or paying a fabricated shipment.
  for(let i=0;i<130;i++)village.step(.2);
}
choose(focus);
await new Promise(r=>setTimeout(r,550));
for(let i=0;i<8;i++){view.invalidate();view.render(.12);await new Promise(r=>setTimeout(r,110));}
window.modernReview={focus:choose,models:state.buildings.filter(p=>p.era===modernEra).length,
  paving:state.jobs.some(j=>j.supplied),districts:new Set(state.buildings.map(p=>p.sector)).size,mode:stage};
if(!capture){
 requestAnimationFrame(function frame(now){
  const dt=paused||document.hidden?0:Math.min(.15,Math.max(0,(now-frameTime)/1000));
  frameTime=now;
  if(dt){time+=dt;state.time=28.5+(time%18)*.18;village.step(dt);}
  input.flush();view.render(dt,input.active());
  requestAnimationFrame(frame);
 });
}
