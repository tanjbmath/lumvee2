import {chapterRebuildGoal,chapterShowGoal,landmarkPlanSpec} from './chapter-rewards.js';
import { sectors } from './definitions.js';
import { eraPath, districtEras, districtEnteredEra, districtIndustrialProgress, districtMedievalProgress, districtModernProgress, districtSpaceProgress, eraEntry } from './progression.js';

const order=Object.keys(eraPath);
const progress=[districtMedievalProgress,districtIndustrialProgress,districtModernProgress,districtSpaceProgress];

// The selected district can ask about its own next era. When nothing is
// selected, suggest an actionable first rebuild in the oldest unfinished era.
export function rowanPath(state, focus) {
  const ids=Object.hasOwn(sectors,focus)?[focus]:order;
  for (const [i,era] of districtEras.entries()) {
    const candidates=ids.filter(id=>!districtEnteredEra(state,id,era));
    for (const sector of candidates) {
      if(!progress[i](state,sector).localReady)continue;
      const entry=eraEntry(state,sector,era);
      if(entry.allowed)return {sector,era,missing:[]};
      if(ids.length===1)return {sector,era,missing:entry.missing};
    }
  }
  return null;
}

const eraNames={
  en:{medieval:'Medieval',industrial:'Industrial',modern:'Modern',space:'Space Era'},
  ms:{medieval:'Zaman Pertengahan',industrial:'Zaman Perindustrian',modern:'Zaman Moden',space:'Zaman Angkasa'},
  zh:{medieval:'中世纪',industrial:'工业时代',modern:'现代',space:'太空时代'},
};
const roles={
  en:{education:'Education',residential:'Housing',environment:'Environment',industry:'Industry',agriculture:'Farming',commerce:'Trade',healthcare:'Healthcare',entertainment:'Recreation'},
  ms:{education:'Pendidikan',residential:'Perumahan',environment:'Alam sekitar',industry:'Industri',agriculture:'Pertanian',commerce:'Perdagangan',healthcare:'Penjagaan kesihatan',entertainment:'Rekreasi'},
  zh:{education:'教育',residential:'住宅',environment:'环境',industry:'工业',agriculture:'农业',commerce:'贸易',healthcare:'医疗',entertainment:'休闲'},
};
export function rowanPathLine({sector,era,missing},lang){
  const language=Object.hasOwn(eraNames,lang)?lang:'en';
  const label=eraNames[language][era];
  const districtLabel=id=>language==='zh'
    ? `${sectors[id].name}（${roles[language][id]}）`
    : `${sectors[id].name} (${roles[language][id]})`;
  const place=districtLabel(sector);
  const joins={en:[' and ',' or '],ms:[' dan ',' atau '],zh:['和','或']}[language];
  const places=missing.map(group=>group.map(districtLabel).join(joins[0])).join(joins[1]);
  if(language==='ms')return places
    ? `Untuk membawa ${place} ke ${label}, siapkan binaan pertama era itu di ${places} dahulu.`
    : `${place} sedia untuk ${label}. Cuba cabaran biasa di sana!`;
  if(language==='zh')return places
    ? `要让 ${place} 进入${label}，先在 ${places} 完成这个时代的第一项改建。`
    : `${place} 已准备好进入${label}。去完成那里的挑战吧！`;
  return places
    ? `Before ${place} can go ${label}, finish a ${label} rebuild in ${places}.`
    : `${place} is ready for its first ${label} rebuild. Try its usual challenge!`;
}

// A single next step inside Rowan, never a badge or a preview of the reward.
export function rowanChapterLine(state,focus,lang){
  const language=Object.hasOwn(roles,lang)?lang:'en';
  const districtLabel=id=>language==='zh'
    ? `${sectors[id].name}（${roles[language][id]}）`
    : `${sectors[id].name} (${roles[language][id]})`;
  const ids=Object.hasOwn(sectors,focus)?[focus]:order;
  for(const id of ids){
    if(!state.landmarkBlueprints?.some(plan=>landmarkPlanSpec(plan.kind)?.sector===id))continue;
    const label=districtLabel(id);
    return {en:`A blueprint for ${label} is safe in Building Storage. Build it when you have room.`,
      ms:`Pelan binaan untuk ${label} ada dalam Simpanan Bangunan. Bina apabila ada ruang.`,
      zh:`${label}的蓝图已存入建筑仓库。腾出空间后就能建造。`}[language];
  }
  // Do not divert a global hint from an actionable era entry just to promote
  // a milestone. Show this only when a child asks about a particular district.
  if(!Object.hasOwn(sectors,focus))return '';
  for(const era of ['space','modern']){
    const goal=chapterRebuildGoal(state,focus,era);
    if(!goal?.older||goal.current!==chapterShowGoal-1||goal.status)continue;
    const label=districtLabel(focus);
    return {en:`One more rebuild in ${label} will give the neighbours something to show you.`,
      ms:`Siapkan satu lagi pembinaan semula di ${label}. Penduduk ada kejutan untuk kamu.`,
      zh:`在${label}再完成一项改建，居民就会给你带来惊喜。`}[language];
  }
  return '';
}
