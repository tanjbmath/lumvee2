// Player fashion is personal and cosmetic. Only these IDs cross a visit link.
export const avatarDefaults = Object.freeze({
  headwear:'soup-crown', outfit:'trail-blue', bottom:'field-trousers',
  accessory:'chief-cape', handheld:'empty-hands', emblem:'trail-star',
});

export const avatarGoods = Object.freeze({
  'soup-crown': {slot:'headwear',name:'Soup-Crown',price:0,shape:'soup',effect:'A copper soup pot with a wooden spoon, held at a very official angle.'},
  'canvas-cap': {slot:'headwear',name:'Canvas Cap',price:0,color:'#98734b',scale:[.86,.79,.86],lift:.12,effect:'A canvas cap with a compact brim.'},
  'orchard-hat': {slot:'headwear',name:'Orchard Hat',price:2800,color:'#718750',scale:[1,.72,1],lift:.08,effect:'A wide green brim for sunny walks.'},
  'moonpoint-hat': {slot:'headwear',name:'Moonpoint Hat',price:7800,color:'#674598',scale:[.89,1.02,.89],lift:.04,effect:'A tall plum-colored hat for stargazing.'},
  'ember-brim': {slot:'headwear',name:'Ember Brim',price:4200,color:'#a33636',scale:[.96,.92,.96],lift:.08,effect:'A red felt hat with a broad brim.'},
  'glacier-cap': {slot:'headwear',name:'Glacier Cap',price:6800,color:'#74b9c5',scale:[.91,.88,.91],lift:.11,effect:'An ice-blue cap for crisp mornings.'},
  'mushroom-bonnet': {slot:'headwear',name:'Toadstool Bonnet',price:5200,shape:'mushroom',effect:'A berry-red mushroom cap with biscuit-colored spots.'},
  'duck-cap': {slot:'headwear',name:'Duck on Duty',price:7600,shape:'ducky',effect:'A tiny yellow duck that goes wherever you do.'},
  'teacup-topper': {slot:'headwear',name:'Teacup Topper',price:9800,shape:'teacup',effect:'A cup and saucer balanced on your head.'},
  'trail-blue': {slot:'outfit',name:'Alderbrook Blue Tunic',price:0, color:'#397a9b', accent:'#aecce2',effect:'A blue traveling tunic.'},
  'orchard-green': {slot:'outfit',name:'Orchard Green Tunic',price:3200, color:'#657d42',accent:'#d6d28a',effect:'An orchard-green tunic.'},
  sunfire: {slot:'outfit',name:'Sunfire Tunic',price:6500,color:'#b2583d',accent:'#f6b66c',effect:'A warm copper-colored tunic.'},
  twilight: {slot:'outfit',name:'Twilight Tunic',price:11000,color:'#7053a0',accent:'#d8c0f3',effect:'A violet traveling tunic.'},
  'honey-tunic': {slot:'outfit',name:'Honeycomb Tunic',price:4800,color:'#c99835',accent:'#ffdb88',effect:'A honey-gold tunic with a yellow ribbon.'},
  'storm-tunic': {slot:'outfit',name:'Stormcloud Tunic',price:9200,color:'#66689f',accent:'#dbddf6',effect:'A slate-violet tunic with a pale ribbon.'},
  'field-apron': {slot:'outfit',name:'Workshop Apron',price:5900,color:'#556f6b',accent:'#efc68f',shape:'apron',effect:'A leather work apron with a separate pocket, straps and brass rivets.'},
  'parcel-post-jacket': {slot:'outfit',name:'Parcel Post Jacket',price:4800,color:'#457b79',accent:'#ddb877',shape:'courier-jacket',effect:'A padded mail jacket with a turned collar and two big post pockets.'},
  'moonwatch-poncho': {slot:'outfit',name:'Moonwatch Poncho',price:6200,color:'#645789',accent:'#c0b4db',shape:'moon-poncho',effect:'A wide, star-stitched poncho with a pointed hem.'},
  'parade-waistcoat': {slot:'outfit',name:'Parade Waistcoat',price:7600,color:'#be8c58',accent:'#eab27a',shape:'festival-vest',effect:'A tailored waistcoat with a cheeky bow tie and brass buttons.'},
  'field-trousers': {slot:'bottom',name:'Field Trousers',price:0,color:'#675239',effect:'Simple brown trousers and walking boots.'},
  'river-trousers': {slot:'bottom',name:'River Trousers',price:2400,color:'#365979',effect:'Slate blue trousers and matching boots.'},
  'heather-trousers': {slot:'bottom',name:'Heather Trousers',price:5600,color:'#805075',effect:'Heather-purple trousers and matching boots.'},
  'moss-trousers': {slot:'bottom',name:'Moss Trousers',price:3600,color:'#657f38',effect:'Moss-green trousers and hiking boots.'},
  'cranberry-trousers': {slot:'bottom',name:'Cranberry Trousers',price:6800,color:'#9b3e41',effect:'Berry-red trousers and matching boots.'},
  'chief-cape': {slot:'accessory',name:'Chieftain’s Cape',price:0,cape:true,color:'#a53f4c',effect:'A berry-red cape for making the rounds.'},
  'puddle-waders': {slot:'bottom',name:'Puddle Waders',price:3800,color:'#d8a948',shape:'puddle-waders',effect:'Tall yellow rain boots with thick folded cuffs.'},
  'patch-pocket-shorts': {slot:'bottom',name:'Patch-Pocket Shorts',price:5100,color:'#476787',shape:'patch-shorts',effect:'Wide rolled shorts with little mismatched patch pockets.'},
  'trail-guard-trousers': {slot:'bottom',name:'Trail-Guard Trousers',price:6800,color:'#775247',shape:'trail-pads',effect:'Rugged cargo trousers with round knee pads.'},
  'no-cape': {slot:'accessory',name:'No Cape or Pack',price:0,effect:'Keep your shoulders clear.'},
  'envoy-satchel': {slot:'accessory',name:'Messenger Satchel',price:0,color:'#a96d3d',effect:'A small messenger pouch at your back.'},
  'wayfinder-cape': {slot:'accessory',name:'Wayfinder Cape',cape:true,price:2600,color:'#306f72',effect:'A short teal cape that moves as you walk.'},
  'lodge-pack': {slot:'accessory',name:'Lodge Pack',price:4800,color:'#81603f',effect:'A larger leather pack with brass trim.'},
  'festival-cape': {slot:'accessory',name:'Festival Cape',cape:true,price:8500,color:'#ad5247',effect:'A festival-red cape that moves as you walk.'},
  'harvest-cape': {slot:'accessory',name:'Harvest Cape',cape:true,price:6100,color:'#b67728',effect:'A warm ochre cape for festival days.'},
  'starfall-cape': {slot:'accessory',name:'Starfall Cape',cape:true,price:9900,color:'#46448a',effect:'A deep indigo cape for evening walks.'},
  'petal-mantle': {slot:'accessory',name:'Petal Mantle',cape:true,color:'#854f73',price:7200,shape:'petal',effect:'A short scalloped shoulder cape with a contrasting hem.'},
  'empty-hands': {slot:'handheld',name:'Empty Hands',price:0,effect:'Carry nothing on your rounds.'},
  'trail-mug': {slot:'handheld',name:'Trail Mug',price:2200,model:'mug',size:.51,effect:'A little tankard to carry through town.'},
  'story-journal': {slot:'handheld',name:'Story Journal',price:6300,model:'openJournal',size:.70,effect:'An open book for your next discovery.'},
  'copper-waylamp': {slot:'handheld',name:'Copper Waylamp',price:7100,model:'wardrobeLantern',size:.62,effect:'Carry a little amber lantern by its handle.'},
  'trail-star': {slot:'emblem',name:'Trail Star',price:0,color:'#f4d48a',symbol:'spark',effect:'A gold star on your travel badge.'},
  'oak-leaf': {slot:'emblem',name:'Oak Leaf',price:2000,color:'#bdce85',symbol:'leaf',effect:'A green leaf on your travel badge.'},
  moon: {slot:'emblem',name:'Silver Moon',price:3800,color:'#c9c6ef',symbol:'moon',effect:'A silver crescent on your travel badge.'},
  sunburst: {slot:'emblem',name:'Sunburst',price:5800,color:'#ffbe68',symbol:'sun',effect:'A copper sun on your travel badge.'},
});

const slots=Object.keys(avatarDefaults);
const legacySlots=['outfit','accessory','emblem'];
const starter=Object.keys(avatarGoods).filter(id=>avatarGoods[id].price===0);
const previousDefaults={...avatarDefaults,headwear:'canvas-cap',accessory:'envoy-satchel'};
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const good = id => typeof id === 'string' && Object.hasOwn(avatarGoods,id) ? avatarGoods[id] : null;

export function readAvatarLook(raw) {
  if(!record(raw))return null;
  // Older visit payloads still equip the original three selections.
  const keys=Object.keys(raw).length===legacySlots.length?legacySlots:slots;
  if(Object.keys(raw).length!==keys.length ||
    !keys.every(slot=>Object.hasOwn(raw,slot) && good(raw[slot])?.slot===slot))return null;
  return {...avatarDefaults,...Object.fromEntries(keys.map(slot=>[slot,raw[slot]]))};
}

export function normalizeAvatarName(value) {
  if(typeof value!=='string'||value.length>120)return null;
  const name=value.normalize('NFC').trim().replace(/ +/g,' ');
  return [...name].length<=24 && /^[\p{L}\p{M}\p{N} ’'-]*$/u.test(name)
    && (!name||/[\p{L}\p{N}]/u.test(name)) ? name : null;
}

export function renameAvatar(state,value){
  const name=normalizeAvatarName(value);
  if(name===null)return false;
  state.avatar={...restoreAvatar(state.avatar),name,introSeen:true};
  return true;
}

export function newAvatar(){
  return {name:'',introSeen:false,owned:[...starter],equipped:{...avatarDefaults}};
}

export function restoreAvatar(raw){
  const base=newAvatar();
  if(!record(raw))return base;
  base.name=normalizeAvatarName(raw.name)??'';
  base.introSeen=raw.introSeen===true || Boolean(base.name);
  // Refresh only untouched old starter outfits, never a chosen or paid outfit.
  const oldStarter=Array.isArray(raw.owned) && !raw.owned.includes('soup-crown')
    && record(raw.equipped) && slots.every(slot=>raw.equipped[slot]===previousDefaults[slot]);
  const owned=new Set(starter);
  if(Array.isArray(raw.owned)) for(const id of raw.owned.slice(0,64)) if(good(id)) owned.add(id);
  base.owned=[...owned];
  if(oldStarter)return base;
  for(const slot of slots){
    const id=record(raw.equipped) && raw.equipped[slot];
    if(good(id)?.slot===slot && owned.has(id))base.equipped[slot]=id;
  }
  return base;
}

export function meetChieftain(state){
  const avatar=restoreAvatar(state.avatar);
  if(avatar.introSeen || avatar.name)return false;
  state.avatar={...avatar,introSeen:true};
  return true;
}

// Never send unlocks, name, account ID or a save with the cosmetic look.
export const avatarLook=raw=>restoreAvatar(raw).equipped;

export function chooseAvatarGood(state,id) {
  const item=good(id);
  if(!item || !Number.isFinite(state.gold) || state.gold<0)return null;
  const avatar=restoreAvatar(state.avatar);
  const owned=avatar.owned.includes(id);
  if(!owned && state.gold<item.price)return null;
  if(!owned){
    state.gold-=item.price;
    avatar.owned.push(id);
  }
  avatar.equipped[item.slot]=id;
  state.avatar=avatar;
  return {id,purchased:!owned,price:owned?0:item.price};
}
