import {landmarkExpansion} from './store-expansion.js';
import { storeEffectText } from './store-effects.js';

// Permanently styled Gold Store landmarks. The props use the same units as
// building footprints; quantities are [asset, size, x, z, height, rotation].
export const storeLandmarks = {
  giantsTea: {
    name:'The Giant’s Tea Break', price:4900, effect:storeEffectText('giantsTea'),
    model:'mug', size:2.55, width:3.7, depth:3.3,
    props:[['bench',1.22,-1.1,.75],['flowers',.72,1.05,.86],['barrel',.59,-1.05,-.66]],
  },
  dancingHen: {
    name:'Clockwork Hen', price:8800, effect:storeEffectText('dancingHen'),
    model:'chicken', size:2.36, width:3.8, depth:3.65, lazy:true,
    props:[['projectBase',2.23,0,0],['sack',.55,1.2,.8],['flagYellow',1.7,-1.13,-1.03]],
  },
  hayThrone: {
    name:'The Haystack Throne', price:5900, effect:storeEffectText('hayThrone'),
    model:'hayBale', size:2.45, width:3.7, depth:3.5,
    props:[['bench',1.36,0,.8],['flagYellow',1.85,-1.15,-.55],['flagRed',1.75,1.16,-.42],['flowers',.66,-1.24,1.0]],
  },
  greatBell: {
    name:'The Very Big Doorbell', price:7900, effect:storeEffectText('greatBell'),
    model:'villageBell', size:2.45, width:3.7, depth:3.45, lazy:true,
    props:[['projectBase',2.16,0,0],['flagBlue',1.76,-1.2,-.65],['flowers',.68,1.08,.91]],
  },
  runawayBarrow: {
    name:'Runaway Barrow', price:5400, effect:storeEffectText('runawayBarrow'),
    model:'wheelbarrow', size:2.8, width:4.05, depth:3.6,
    props:[['flowers',.85,-.45,-.16,.56],['flowers',.77,.33,.15,.56],['bucket',.63,-1.3,.76]],
  },
  stargazingGazebo: {
    name:'Stargazer’s Gazebo', price:12800, effect:storeEffectText('stargazingGazebo'),
    model:'gardenGazebo', size:4.1, width:4.9, depth:4.6,
    props:[['bench',1.4,-1.37,1.4],['flowers',.88,1.41,1.5],['mug',.46,-1.31,1.45,.49]],
  },
  giantJournal: {
    name:'The Big Book of Small Things', price:6900, effect:storeEffectText('giantJournal'),
    model:'openJournal', size:2.74, width:4, depth:3.65,
    props:[['projectBase',2.26,0,0],['bench',1.37,-1.22,1.12],['flowers',.69,1.2,1.12]],
  },
  prizeCarrot: {
    name:'Sunmeadow’s Prize Carrot', price:6400, effect:storeEffectText('prizeCarrot'),
    model:'carrotHarvest', size:2.8, width:3.75, depth:3.35, lazy:true,
    props:[['projectBase',2.24,0,0],['flagGreen',1.77,1.12,-.65],['sack',.68,-1.02,.88]],
  },
  jesterCorner: {
    name:'Merriweather’s Corner', price:17500, effect:storeEffectText('jesterCorner'),
    model:'projectBase', size:3.35, width:4.6, depth:4.2,
    props:[['flagRed',2.4,-1.46,-.91],['flagBlue',2.4,1.46,-.91],['bench',1.45,-1.34,1.22],['flowers',.78,1.24,1.35]],
  },
  enchantedCauldron: {
    name:'The Kettle of Questionable Soup', price:24000, effect:storeEffectText('enchantedCauldron'),
    model:'medieval/Cauldron', size:2.9, width:4.1, depth:3.8, lazy:true, glow:'#91e875',
    props:[['mug',.57,-1.24,.9],['wood',.97,1.18,.71],['flowers',.84,-1.2,-.82]],
  },
  festivalBeacon: {
    name:'The Always-Lit Festival Beacon', price:33000, effect:storeEffectText('festivalBeacon'),
    model:'medieval/Bonfire_Lit', size:3.15, width:4.8, depth:4.3, lazy:true, glow:'#ff974f',
    props:[['flagRed',2.3,-1.63,-1.04],['flagYellow',2.3,1.63,-1.04],['wood',1.06,1.4,1.05]],
  },
  paradePony: {
    name:'The Brass Parade Pony', price:64000, effect:storeEffectText('paradePony'),
    model:'horse', size:2.75, width:4.4, depth:3.95, lazy:true,
    props:[['projectBase',3.3,0,0],['flagYellow',1.8,-1.55,-.8],['flagRed',1.8,1.55,-.8]],
  },
  silverStag: {
    name:'Moonstag Shrine', price:46000, effect:storeEffectText('silverStag'),
    model:'deer', size:2.85, width:4.15, depth:3.9, lazy:true, glow:'#a5c6ff',
    props:[['projectBase',2.8,0,0],['flowers',.99,-1.28,.97],['flowers',.83,1.21,.74],['flagBlue',1.95,1.21,-.95]],
  },
  appleFortress: {
    name:'The Apple Fortress', price:27000, effect:storeEffectText('appleFortress'),
    model:'appleCrate', size:2.75, width:4.25, depth:3.7, lazy:true,
    props:[['crate',1.24,-1.33,.72],['crate',.77,-1.36,.68,.65],['crate',.91,1.18,.71],['flagGreen',1.88,1.18,-1.03]],
  },
  skyFish: {
    name:'The Fish That Forgot the River', price:72000, effect:storeEffectText('skyFish'),
    model:'riverFish', size:2.56, width:4.5, depth:4.1, lazy:true, glow:'#83d8ff',
    props:[['projectBase',3.05,0,0],['flagBlue',1.78,-1.41,-.72],['flagBlue',1.78,1.41,-.72],['bucket',.71,1.16,.98]],
  },
  squirrelCastle: {
    name:'Castle for Squirrels', price:56000, effect:storeEffectText('squirrelCastle'),
    model:'medieval/SmallSquareTower', size:3.75, width:4.1, depth:3.8, lazy:true,
    props:[['flagRed',1.95,-1.36,.53],['flowers',.76,1.14,1.05],['berryBasket',.77,-1.07,1.04]],
  },
  scarecrowCouncil: {
    name:'The Scarecrow Council', price:20500, effect:storeEffectText('scarecrowCouncil'),
    model:'scarecrow', size:2.5, width:4.2, depth:3.8, lazy:true,
    extraProps:[['scarecrow',1.83,-1.34,.57,0,.38],['scarecrow',1.83,1.34,.57,0,-.38]],
    props:[['sack',.79,.46,1.04],['barrel',.72,-.4,1.08]],
  },
  ...Object.fromEntries(Object.entries(landmarkExpansion).map(([kind, spec]) => [kind,{...spec,effect:storeEffectText(kind)}])),
};

export const storeLandmark = kind => Object.hasOwn(storeLandmarks,kind) ? storeLandmarks[kind] : undefined;
