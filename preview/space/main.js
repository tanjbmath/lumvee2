import { snapshot } from '../modern/fixture.js';
import { createSettlementView } from '../../src/settlement/view.js';
import { createCitizens } from '../../src/settlement/citizens.js';
import { sectors } from '../../src/settlement/definitions.js';
import { bindWorldInput } from '../../src/settlement/input.js';
import { flagships, spaceSites } from './models.js';
import { spaceEra } from '../../src/settlement/building-eras.js';
import { districtSpaceProgress, eraPath } from '../../src/settlement/progression.js';
import { decodeSettlement, settleLesson, stepSettlement } from '../../src/settlement/simulation.js';

const params=new URLSearchParams(location.search), capture=params.has('capture'), modern=params.get('mode')==='modern';
if(capture)document.documentElement.dataset.capture='';
const starterOnly=params.get('mode')==='flagships', construction=params.get('mode')==='construction';
const world=document.querySelector('#world'), pins=document.querySelector('#pins');
const state=snapshot('modern');
function start(sector){
  state.gold=30_000;
  state.districts[sector].resource=2_500;
  const job=settleLesson(state,{id:'space-preview-'+state.lessons.length,sector,activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>.56);
  if(job?.pose.era!==spaceEra)throw Error(sector+' did not follow the normal Space upgrade path');
  job.supplied=true;
  job.elapsed=job.duration*(construction ? .62 : 1);
  stepSettlement(state,0);
}
if(!modern){
  for(const district of Object.keys(eraPath)){
    while(districtSpaceProgress(state,district).first){
      start(district);
      if(starterOnly||construction)break;
    }
    if(construction)break;
  }
}
decodeSettlement(JSON.stringify(state)); // The real save reader accepts every fixture.
const village=createCitizens(state,()=>.27);
const view=await createSettlementView(world,state,village,{showPlayerAvatar:!capture});
const selector=document.querySelector('#district');
selector.add(new Option('Whole town','town'));
for(const [id,sector] of Object.entries(sectors))selector.add(new Option(sector.name+' · all sites','district:'+id));
for(const [id,{sector,name}] of Object.entries(spaceSites))selector.add(new Option(`${sectors[sector].name} · ${name}`,id));
const validFocus=v=>typeof v==='string'&&(Object.hasOwn(spaceSites,v)||(v.startsWith('district:')&&Object.hasOwn(sectors,v.slice(9))));
let focus=validFocus(params.get('site'))?params.get('site'):'town',paused=capture;
selector.value=focus;
const pinPositions={workshop:[-15.4,-11],cabin:[16,-10],field:[-14,15],camp:[16,15],
  school:[14,-41],tradeStall:[45,-14],nursery:[44,16],clinic:[17,39]};
function show(id){
  focus=id;view.resetCamera();pins.replaceChildren();
  const district=id.startsWith('district:')?sectors[id.slice(9)]:null;
  const p=state.buildings.find(p=>p.kind===id);
  document.querySelector('h1').textContent=construction?'Owlcrest · Mystery rebuild':p?(modern?sectors[p.sector].name+' · Modern':spaceSites[id].name)
    :district?district.name+' · '+(modern?'Modern':'Space Era'):modern?'Modern Alderbrook':'Space Era · Alderbrook';
  document.querySelector('#caption p').textContent=construction?'Crews are assembling the first Space Era project.':p?(modern?'The existing town, before the conversion':spaceSites[id].purpose)
    :modern?'Existing Modern town for comparison':district?'Upgrades on the existing '+district.name+' plots':starterOnly?'Eight flagships in the same town':'48 futuristic rebuilds across eight districts';
  if(p){view.lookAt(p.x,p.z-.15,true);view.orbit(-33,-22);view.zoom(.49);}
  else if(district){const poses=state.buildings.filter(b=>b.sector===id.slice(9)), xs=poses.map(p=>p.x),zs=poses.map(p=>p.z);view.lookAt((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,true);view.zoom(.83);}
  else{view.lookAt(14,-1.7,false);view.zoom(1.81);}
  view.render(.13);
  if(!p&&!modern&&!district)for(const [kind,[x,z]] of Object.entries(pinPositions)){
    const q=view.project(x,z,.55),tag=document.createElement('span');tag.className='pin';tag.textContent=sectors[flagships[kind].sector].name;
    tag.style.left=q.x+'px';tag.style.top=q.y+'px';pins.append(tag);
  }
}
document.querySelector('#compare').textContent=modern?'See Space Era':'Compare Modern';
document.querySelector('#compare').addEventListener('click',()=>{
  const u=new URL(location.href);u.searchParams.set('mode',modern?'space':'modern');u.searchParams.set('site',focus);location.href=u;
});
selector.addEventListener('change',()=>show(selector.value));
document.querySelector('#pause').addEventListener('click',event=>{paused=!paused;event.target.textContent=paused?'Play':'Pause';});
const input=bindWorldInput(world,view,{markerLayer:pins,dragDraft:()=>false,placeDraft:()=>{},pan(dx,dy){pins.replaceChildren();view.pan(dx,dy);},tap:()=>{}});
if(capture)for(let i=0;i<90;i++)village.step(.18);
show(focus);
await new Promise(r=>setTimeout(r,550));
for(let i=0;i<6;i++){view.invalidate();view.render(.13);await new Promise(r=>setTimeout(r,85));}
window.spacePreview={sites:state.buildings.filter(p=>p.era===spaceEra).map(p=>p.kind),mode:modern?'modern':'space',mapDistricts:new Set(state.buildings.map(p=>p.sector)).size};
if(!capture){
 let last=performance.now();
 requestAnimationFrame(function loop(ts){
   const dt=paused||document.hidden?0:Math.min(.12,Math.max(0,(ts-last)/1000));last=ts;
   if(dt){state.time+=dt;village.step(dt);}
   input.flush();view.render(dt,input.active());requestAnimationFrame(loop);
 });
}
