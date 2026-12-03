import test from 'node:test';
import assert from 'node:assert/strict';
import {avatarDefaults,avatarGoods,avatarLook,chooseAvatarGood,readAvatarLook,restoreAvatar} from '../src/settlement/avatar-profile.js';
import {createPlayerWalker} from '../src/settlement/avatar-walker.js';
import {decodeSettlement,newSettlement,occupied} from '../src/settlement/simulation.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {sectorAt,sectors} from '../src/settlement/definitions.js';

test('default citizen is free and old saves without fashion stay fully usable',()=>{
 const old=newSettlement();delete old.avatar;
 old.gold=345;old.districts.agriculture.level=2;
 const state=decodeSettlement(JSON.stringify(old));
 assert.deepEqual(avatarLook(state.avatar),avatarDefaults);
 assert.equal(state.gold,345);assert.equal(state.districts.agriculture.level,2);
});

test('Gold buys a cosmetic once; equipping a different owned item and reload are free',()=>{
 const state=newSettlement(),price=avatarGoods['orchard-green'].price;
 assert.equal(chooseAvatarGood(state,'orchard-green'),null);
 state.gold=800;
 assert.equal(chooseAvatarGood(state,'orchard-green').price,price);
 assert.equal(state.gold,800-price);
 assert.equal(avatarLook(state.avatar).outfit,'orchard-green');
 chooseAvatarGood(state,'trail-blue');
 assert.equal(chooseAvatarGood(state,'orchard-green').price,0);
 const restored=decodeSettlement(JSON.stringify(state));
 assert.deepEqual(restored.avatar,state.avatar);
 assert.equal(restored.gold,800-price);
 matchCosmeticsOnly(restored.avatar);
});
function matchCosmeticsOnly(avatar){
 assert.deepEqual(Object.keys(avatarLook(avatar)),['outfit','accessory','emblem']);
 assert.deepEqual(readAvatarLook(avatarLook(avatar)),avatarLook(avatar));
 assert.equal(readAvatarLook({...avatarLook(avatar),name:'Should not travel'}),null);
 assert.equal(readAvatarLook({...avatarLook(avatar),outfit:'unknown'}),null);
}
test('a corrupt cosmetic record does not unlock unknown or unpurchased items',()=>{
 const record=restoreAvatar({owned:['lodge-pack','__proto__'],equipped:{outfit:'sunfire',accessory:'lodge-pack',emblem:'not-valid'}});
 assert.deepEqual(record.equipped,{...avatarDefaults,accessory:'lodge-pack'});
 assert.equal(record.owned.includes('__proto__'),false);
 matchCosmeticsOnly(record);
});

test('the visible envoy walks through all eight districts on collision-safe ground without changing the save',()=>{
 const state=newSettlement(),nav=makeNavigation(occupied(state),state.ownedPlots);
 const previous=JSON.stringify(state),walker=createPlayerWalker(state),seen=new Set();
 for(let i=0;i<1800;i++){
  walker.step(.24);
  const {x,z}=walker.person;
  assert.ok(nav.clear({x,z}),`envoy walked into an obstacle at ${x},${z}`);
  const area=sectorAt(x,z);
  if(Object.hasOwn(sectors,area))seen.add(area);
 }
 assert.deepEqual([...seen].sort(),Object.keys(sectors).sort());
 assert.equal(JSON.stringify(state),previous);
});
