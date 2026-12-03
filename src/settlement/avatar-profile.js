// Player fashion is personal and cosmetic. Only these IDs cross a visit link.
export const avatarDefaults = Object.freeze({
  outfit:'trail-blue', accessory:'envoy-satchel', emblem:'trail-star',
});

export const avatarGoods = Object.freeze({
  'trail-blue': {slot:'outfit',name:'Alderbrook Blue',price:0, color:'#397a9b', accent:'#aecce2',model:'hero',effect:'A blue traveling coat and hood.'},
  'orchard-green': {slot:'outfit',name:'Orchard Green',price:3200, color:'#657d42',accent:'#d6d28a',model:'keeper',effect:'An orchard-green coat and a soft traveler’s hat.'},
  sunfire: {slot:'outfit',name:'Sunfire Keeper',price:6500,color:'#b2583d',accent:'#f6b66c',model:'guardian',effect:'A warm copper coat and sturdy shoulder plates.'},
  twilight: {slot:'outfit',name:'Twilight Guide',price:11000,color:'#7053a0',accent:'#d8c0f3',model:'hero',effect:'A violet traveling coat and hood.'},
  'envoy-satchel': {slot:'accessory',name:'Messenger Satchel',price:0,color:'#a96d3d',effect:'A small messenger pouch at your back.'},
  'wayfinder-cape': {slot:'accessory',name:'Wayfinder Cape',price:2600,color:'#306f72',effect:'A short teal cape that moves as you walk.'},
  'lodge-pack': {slot:'accessory',name:'Lodge Pack',price:4800,color:'#81603f',effect:'A larger leather pack with brass trim.'},
  'festival-cape': {slot:'accessory',name:'Festival Cape',price:8500,color:'#ad5247',effect:'A festival-red cape that moves as you walk.'},
  'trail-star': {slot:'emblem',name:'Trail Star',price:0,color:'#f4d48a',symbol:'spark',effect:'A gold star on your travel badge.'},
  'oak-leaf': {slot:'emblem',name:'Oak Leaf',price:2000,color:'#bdce85',symbol:'leaf',effect:'A green leaf on your travel badge.'},
  moon: {slot:'emblem',name:'Silver Moon',price:3800,color:'#c9c6ef',symbol:'moon',effect:'A silver crescent on your travel badge.'},
  sunburst: {slot:'emblem',name:'Sunburst',price:5800,color:'#ffbe68',symbol:'sun',effect:'A copper sun on your travel badge.'},
});

const slots=Object.keys(avatarDefaults);
const starter=Object.values(avatarDefaults);
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const good = id => typeof id === 'string' && Object.hasOwn(avatarGoods,id) ? avatarGoods[id] : null;

export function readAvatarLook(raw) {
  if(!record(raw) || Object.keys(raw).length!==slots.length ||
    !slots.every(slot=>Object.hasOwn(raw,slot) && good(raw[slot])?.slot===slot))return null;
  return Object.fromEntries(slots.map(slot=>[slot,raw[slot]]));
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
  state.avatar={...restoreAvatar(state.avatar),name};
  return true;
}

export function newAvatar(){
  return {name:'',owned:[...starter],equipped:{...avatarDefaults}};
}

export function restoreAvatar(raw){
  const base=newAvatar();
  if(!record(raw))return base;
  base.name=normalizeAvatarName(raw.name)??'';
  const owned=new Set(starter);
  if(Array.isArray(raw.owned)) for(const id of raw.owned.slice(0,64)) if(good(id)) owned.add(id);
  base.owned=[...owned];
  for(const slot of slots){
    const id=record(raw.equipped) && raw.equipped[slot];
    if(good(id)?.slot===slot && owned.has(id))base.equipped[slot]=id;
  }
  return base;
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
