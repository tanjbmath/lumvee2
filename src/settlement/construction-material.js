import { industrialEra, medievalEra, isModernOrLater } from './building-eras.js';
import { buildings } from './definitions.js';

// The same handoff threshold drives the held prop and the site's visible material.
export const constructionReleaseTime = .55;

const materials = {
  timber:{asset:'wood',size:.86,angle:-.30},
  stone:{asset:'flint',size:.92,angle:.36},
  equipment:{asset:'crate',size:.86,angle:-.18},
  planting:{asset:'sack',size:.86,angle:.18},
};

export function constructionMaterial(job) {
  const {pose}=job;
  const {style}=buildings[pose.kind];
  if(isModernOrLater(pose.era))return materials.equipment;
  if(style==='field'||style==='orchard'||pose.kind==='pasture')return materials.planting;
  if(pose.era===industrialEra)return materials.equipment;
  if(pose.era===medievalEra)return materials.stone;
  return materials.timber;
}

export function releaseConstructionMaterial(job, elapsed) {
  if(!job || job.supplied || elapsed<constructionReleaseTime)return false;
  job.supplied=true;
  return true;
}
