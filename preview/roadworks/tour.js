import {newSettlement,buyPlot} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {createSettlementView} from '../../src/settlement/view.js';
import {createPlayerWalker} from '../../src/settlement/avatar-walker.js';
import {chooseAvatarGood} from '../../src/settlement/avatar-profile.js';
import {makeNavigation} from '../../src/settlement/layout.js';
import {plotWalkStations} from '../../src/settlement/plot-walk.js';
import {landPlots} from '../../src/settlement/definitions.js';

export async function previewTour(mode,params){
  const avatar=mode==='avatar', capture=params.has('capture'), state=newSettlement();
  state.gold=1e8;state.time=95;
  const id=avatar?'fernGlade':'bridgewood';
  if(avatar)buyPlot(state,'eastgate');
  if(!buyPlot(state,id))throw Error('Preview plot is unavailable');
  const village=createCitizens(state,()=>1);
  const walker=avatar?createPlayerWalker(state):null;
  const person=walker?.person??village.people.find(p=>p.id==='moss');
  if(avatar){
    for(const item of ['moonpoint-hat','river-trousers','wayfinder-cape','story-journal'])chooseAvatarGood(state,item);
  }else{state.districts.industry.activity=70;person.round=1;person.elapsed=person.duration;}
  // Sample the normal schedule without running unnecessary renders, then
  // display the actual avatar model and walk cycle at the sampled location.
  const [a,b,c,d]=landPlots[id].bounds;
  const station=plotWalkStations(makeNavigation(state.buildings,state.ownedPlots),id);
  const mid={x:(station.enter.x+station.view.x)/2,z:(station.enter.z+station.view.z)/2};
  const walkingOnPlot=()=>person.x>a && person.x<b && person.z>c && person.z<d;
  for(let i=0;i<4500;i++){
    if(walker)walker.step(.2);else village.step(.2);
    if((avatar?person.sector===id:person.phase==='strollLane')&&walkingOnPlot()&&person.moving
      &&Math.hypot(person.x-mid.x,person.z-mid.z)<.6){
      break;
    }
  }
  if(!walkingOnPlot()||Math.hypot(person.x-mid.x,person.z-mid.z)>=.6)throw Error('The route did not reach the purchased plot');
  const view=await createSettlementView(document.querySelector('#world'),state,village,{showPlayerAvatar:false});
  const start={x:person.x,z:person.z};
  view.lookAt(start.x,start.z+.25,true);view.orbit(avatar?-140:-49,avatar?14:-42);view.zoom(.34);
  document.querySelector('h1').textContent=avatar?'My Citizen explores Fern Glade':'Moss takes a break in Bridgewood';
  document.querySelector('p').textContent=avatar?'An owned plot on the usual town tour':'A short stroll along the new lane';
  document.querySelector('#replay').href='?scene='+mode;
  if(capture)document.body.classList.add('capture');
  function draw(dt,move){
    if(move){
      if(walker)walker.step(dt);else village.step(dt);
    }
    if(walker)view.setVisitorAvatar({...person,cosmetics:walker.look()});
    view.invalidate();view.render(dt);
  }
  draw(.18,true);
  await new Promise(resolve=>setTimeout(resolve,500));
  for(let i=0;i<4;i++)draw(.12,!capture);
  window.roadworkReady=true;
  if(!capture){
    let previous=performance.now(),total=0;
    requestAnimationFrame(function frame(now){
      const dt=Math.min(.12,(now-previous)/1000);
      previous=now;total+=dt;
      draw(dt,true);
      if(total<6)requestAnimationFrame(frame);
    });
  }
}
