import {newSettlement,stepSettlement,editBuildingPose} from '../../src/settlement/simulation.js';
import {createCitizens} from '../../src/settlement/citizens.js';
import {clearTownTreesAt} from '../../src/settlement/town-trees.js';
import {createSettlementView} from '../../src/settlement/view.js';
let n=8900;
const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const sim=newSettlement();sim.nextTreeAt=0;
const village=createCitizens(sim,random);
const fern=village.people.find(p=>p.id==='fern');
const frames=new Map();
const wanted={treeCarry:.9,treeDig:.72,treeSet:.72,treeWater:.65};
const clone=()=>({state:structuredClone(sim),people:structuredClone(village.people)});
for(let i=0;i<1750;i++){
 village.step(.05);stepSettlement(sim,.05);
 if(Object.hasOwn(wanted,fern.phase)&&fern.elapsed>=wanted[fern.phase]&&!frames.has(fern.phase))frames.set(fern.phase,clone());
 if(frames.size===4&&fern.phase==='idle')break;
}
if(frames.size!==4||sim.townTrees.length!==1)throw Error('Planting did not complete all four phases');
const tree={...sim.townTrees[0]};
sim.time=tree.at+51;
frames.set('grown',clone());
const nursery=sim.buildings.find(b=>b.kind==='nursery');
const legal=editBuildingPose(sim,{...nursery,x:tree.x,z:tree.z+1.32,angle:0});
if(!legal||clearTownTreesAt(sim,legal)!==1)throw Error('A valid confirmed move did not clear the tree');
Object.assign(nursery,legal);
village.rebuild(nursery.id);
frames.set('clear',clone());
const view=await createSettlementView(document.querySelector('#world'),sim,village);
window.previewTreeFrame=async function(label){
 const frame=frames.get(label);
 Object.assign(sim,structuredClone(frame.state));
 for(const [i,p] of frame.people.entries())Object.assign(village.people[i],structuredClone(p));
 const keepCamera=label==='grown'||label==='clear';
 const tx=keepCamera?tree.x:label==='treeCarry'?fern.x:(tree.x+fern.x)/2;
 const tz=keepCamera?tree.z+.48:label==='treeCarry'?fern.z:(tree.z+fern.z)/2;
 view.resetCamera();view.lookAt(tx,tz,keepCamera?10.4:6.1);
 view.orbit(label==='treeCarry'?-25:-450,keepCamera?5:-24);
 for(let i=0;i<8;i++){view.invalidate();view.render(.11);if(i%4===0)await new Promise(r=>setTimeout(r,65));}
 return {label,trees:sim.townTrees.length,phase:fern.phase,tool:village.visual(fern).tool};
};
window.fernReady=true;
