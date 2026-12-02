// Permanently styled Gold Store landmarks. The props use the same units as
// building footprints; quantities are [asset, size, x, z, height, rotation].
export const storeLandmarks = {
  giantsTea: {
    name:'The Giant’s Tea Break', price:460, effect:'A cup big enough for a giant, with a very small seat for a guest.',
    model:'mug', size:2.55, width:3.7, depth:3.3,
    props:[['bench',1.22,-1.1,.75],['flowers',.72,1.05,.86],['barrel',.59,-1.05,-.66]],
  },
  dancingHen: {
    name:'Clockwork Hen', price:820, effect:'An oversized mechanical hen does a short dance throughout the day.',
    model:'chicken', size:2.36, width:3.8, depth:3.65, lazy:true,
    props:[['projectBase',2.23,0,0],['sack',.55,1.2,.8],['flagYellow',1.7,-1.13,-1.03]],
  },
  hayThrone: {
    name:'The Haystack Throne', price:540, effect:'A farmyard throne for the Sovereign of Straw.',
    model:'hayBale', size:2.45, width:3.7, depth:3.5,
    props:[['bench',1.36,0,.8],['flagYellow',1.85,-1.15,-.55],['flagRed',1.75,1.16,-.42],['flowers',.66,-1.24,1.0]],
  },
  greatBell: {
    name:'The Very Big Doorbell', price:790, effect:'A giant brass bell gently swings throughout the day.',
    model:'villageBell', size:2.45, width:3.7, depth:3.45, lazy:true,
    props:[['projectBase',2.16,0,0],['flagBlue',1.76,-1.2,-.65],['flowers',.68,1.08,.91]],
  },
  runawayBarrow: {
    name:'Runaway Barrow', price:490, effect:'Someone tried to deliver a flower garden. The garden won.',
    model:'wheelbarrow', size:2.8, width:4.05, depth:3.6,
    props:[['flowers',.85,-.45,-.16,.56],['flowers',.77,.33,.15,.56],['bucket',.63,-1.3,.76]],
  },
  stargazingGazebo: {
    name:'Stargazer’s Gazebo', price:1080, effect:'A violet-roofed lookout with a warm glow after sunset.',
    model:'gardenGazebo', size:4.1, width:4.9, depth:4.6,
    props:[['bench',1.4,-1.37,1.4],['flowers',.88,1.41,1.5],['mug',.46,-1.31,1.45,.49]],
  },
  giantJournal: {
    name:'The Big Book of Small Things', price:660, effect:'An oversized illustrated journal with a seat for village readers.',
    model:'openJournal', size:2.74, width:4, depth:3.65,
    props:[['projectBase',2.26,0,0],['bench',1.37,-1.22,1.12],['flowers',.69,1.2,1.12]],
  },
  prizeCarrot: {
    name:'Sunmeadow’s Prize Carrot', price:620, effect:'A record-breaking carrot proudly displayed on a plinth.',
    model:'carrotHarvest', size:2.8, width:3.75, depth:3.35, lazy:true,
    props:[['projectBase',2.24,0,0],['flagGreen',1.77,1.12,-.65],['sack',.68,-1.02,.88]],
  },
  jesterCorner: {
    name:'Merriweather’s Corner', price:1350, effect:'A little stage with Merriweather, a visiting performer who cheers for the village from a little flower-lined stage.',
    model:'projectBase', size:3.35, width:4.6, depth:4.2,
    props:[['flagRed',2.4,-1.46,-.91],['flagBlue',2.4,1.46,-.91],['bench',1.45,-1.34,1.22],['flowers',.78,1.24,1.35]],
  },
};

export const storeLandmark = kind => Object.hasOwn(storeLandmarks,kind) ? storeLandmarks[kind] : undefined;
