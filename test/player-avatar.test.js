import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {avatarDefaults,avatarGoods,avatarLook,chooseAvatarGood,meetChieftain,readAvatarLook,renameAvatar,restoreAvatar} from '../src/settlement/avatar-profile.js';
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

test('paid cosmetics start at 2,000 Gold, with starter gear still free',()=>{
 const paid=Object.values(avatarGoods).map(item=>item.price).filter(price=>price>0);
 assert.equal(Math.min(...paid),2000);
 for(const id of Object.values(avatarDefaults)) assert.equal(avatarGoods[id].price,0);
});

test('every wardrobe item ships with its own lightweight WebP model render',()=>{
 for(const id of Object.keys(avatarGoods)){
  const file=readFileSync(new URL(`../src/assets/settlement/citizen-wardrobe/${id}.webp`,import.meta.url));
  assert.equal(file.toString('ascii',8,12),'WEBP',id);
  assert.ok(file.byteLength<20_000,`${id} render exceeds 20 kB`);
 }
});

test('Gold buys a cosmetic once; equipping a different owned item and reload are free',()=>{
 const state=newSettlement(),price=avatarGoods['orchard-green'].price;
 assert.equal(chooseAvatarGood(state,'orchard-green'),null);
 state.gold=price-1;
 assert.equal(chooseAvatarGood(state,'orchard-green'),null);
 assert.equal(state.gold,price-1);
 state.gold=price+50;
 assert.equal(chooseAvatarGood(state,'orchard-green').price,price);
 assert.equal(state.gold,50);
 assert.equal(avatarLook(state.avatar).outfit,'orchard-green');
 chooseAvatarGood(state,'trail-blue');
 assert.equal(chooseAvatarGood(state,'orchard-green').price,0);
 const restored=decodeSettlement(JSON.stringify(state));
 assert.deepEqual(restored.avatar,state.avatar);
 assert.equal(restored.gold,50);
 matchCosmeticsOnly(restored.avatar);
});
function matchCosmeticsOnly(avatar){
 assert.deepEqual(Object.keys(avatarLook(avatar)),Object.keys(avatarDefaults));
 assert.deepEqual(readAvatarLook(avatarLook(avatar)),avatarLook(avatar));
 assert.equal(readAvatarLook({...avatarLook(avatar),name:'Should not travel'}),null);
 assert.equal(readAvatarLook({...avatarLook(avatar),outfit:'unknown'}),null);
}
test('wardrobe parts equip independently and an older look keeps unlocked items',()=>{
 const legacy={outfit:'orchard-green',accessory:'wayfinder-cape',emblem:'oak-leaf'};
 const state=newSettlement();state.gold=40_000;
 state.avatar=restoreAvatar({name:'Fern',owned:Object.values(legacy),equipped:legacy});
 const start={...avatarDefaults,...legacy};
 assert.deepEqual(avatarLook(state.avatar),start);
 assert.deepEqual(readAvatarLook(legacy),start);
 const newParts={headwear:'orchard-hat',bottom:'river-trousers',handheld:'story-journal'};
 for(const id of Object.values(newParts))assert.equal(chooseAvatarGood(state,id).price,avatarGoods[id].price);
 const complete={...start,...newParts};
 assert.deepEqual(avatarLook(decodeSettlement(JSON.stringify(state)).avatar),complete);
 assert.equal(readAvatarLook({...complete,handheld:'orchard-hat'}),null);
 assert.equal(chooseAvatarGood(state,'no-cape').price,0);
 assert.deepEqual(avatarLook(state.avatar),{...complete,accessory:'no-cape'});
 assert.equal(state.avatar.name,'Fern');
});

test('renaming is free, saved, survives purchases, and is not shared with visitors',()=>{
 const state=newSettlement();
 state.gold=3000;
 assert.equal(renameAvatar(state,'  小狐狸  Fern  '),true);
 assert.equal(state.avatar.name,'小狐狸 Fern');
 assert.equal(state.gold,3000);
 assert.equal(renameAvatar(state,'<img src=x>'),false);
 assert.equal(renameAvatar(state,'A'.repeat(25)),false);
 assert.equal(chooseAvatarGood(state,'oak-leaf').price,2000);
 const restored=decodeSettlement(JSON.stringify(state));
 assert.equal(restored.avatar.name,'小狐狸 Fern');
 matchCosmeticsOnly(restored.avatar);
 assert.equal(renameAvatar(restored,' '),true);
 assert.equal(restored.avatar.name,'');
});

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


test('the chieftain introduction is private, only happens once, and leaves naming optional',()=>{
 const s=newSettlement();
 const before=s.gold;
 assert.equal(meetChieftain(s),true);
 assert.equal(s.avatar.name,'');
 assert.equal(meetChieftain(s),false);
 const reloaded=decodeSettlement(JSON.stringify(s));
 assert.equal(meetChieftain(reloaded),false);
 assert.equal(renameAvatar(reloaded,'Potluck'),true);
 assert.equal(reloaded.gold,before);
 assert.equal(reloaded.avatar.name,'Potluck');
 assert.equal(Object.hasOwn(avatarLook(reloaded.avatar),'introSeen'),false);
 assert.equal(readAvatarLook({...avatarLook(reloaded.avatar),introSeen:true}),null);
});

test('untouched old starter clothes get the free chieftain look, chosen gear and names survive',()=>{
 const old={...avatarDefaults,headwear:'canvas-cap',accessory:'envoy-satchel'};
 const restored=restoreAvatar({name:'Fern',owned:[...Object.values(old),'duck-cap'],equipped:old});
 assert.deepEqual(restored.equipped,avatarDefaults);
 assert.ok(restored.owned.includes('duck-cap'));
 assert.ok(restored.owned.includes('canvas-cap'));
 assert.equal(restored.name,'Fern');
 assert.equal(meetChieftain({avatar:restored}),false);
 const tailored={...old,headwear:'duck-cap',accessory:'no-cape'};
 const chosen=restoreAvatar({owned:Object.values(tailored),equipped:tailored});
 assert.deepEqual(chosen.equipped,tailored);
 assert.ok(chosen.owned.includes('soup-crown') && chosen.owned.includes('chief-cape'));
});
