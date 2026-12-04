import * as THREE from 'three';
import { buildings } from './definitions.js';
import { modernSite } from './building-eras.js';
import { modernWorkStation } from './modern-work.js';
import { modernStationArt } from './modern-art/stations.js';
import { supportDistrict } from './modern-art/support.js';
import { installModernLandmark } from './modern-art/landmarks.js';
import { civic } from './modern-art/civic.js';
import { publicSites } from './modern-art/public.js';
import { sunmeadow, workyard } from './modern-art/workyard.js';
import { bakeModernArt, ownMaterials } from './modern-art/batch.js';

const palettes = {
  workshop: '#ffd58b', tradeStall: '#eac289', field: '#77c9ce',
  secondField: '#80cec3', farmWell: '#82d3e4', camp: '#ffd56d',
  cabin: '#f0bd72', school: '#b8d8fb', nursery: '#95d5c5', clinic: '#f4b68a',
};

// Rendering only. Contact pulses are driven by the citizen work cycle, not a
// separate production timer. The view's owner collects both geometry/material.
function installResponse(group, pose, site, people, visual, {anchor, cargo}, future = false) {
  if (!visual || !people) return () => {};
  const isFlow = ['field', 'secondField', 'farmWell', 'nursery'].includes(site) || (future && site==='cabin');
  const geometry = isFlow
    ? new THREE.TorusGeometry(.054, .009, 4, 12)
    : new THREE.OctahedronGeometry(.051);
  const material = new THREE.MeshBasicMaterial({ color: future ? (isFlow ? '#84e3db' : '#ffd888') : palettes[site] });
  const irrigates = site==='field' || site==='secondField';
  const particles = ownMaterials(new THREE.InstancedMesh(geometry, material, irrigates ? 8 : 5));
  particles.name = 'Modern work response';
  particles.frustumCulled = false;
  particles.visible = false;
  group.add(particles);
  const atom = new THREE.Object3D();
  const life = isFlow ? .86 : .38;
  let remaining = 0, wasContact = false;

  return (dt) => {
    let work;
    let carry=false;
    for (const person of people) {
      // This callback renders a single station; only ask for its assigned worker.
      if (person.placeId !== pose.id || !person.phase?.startsWith('modern')) continue;
      const actor = visual(person);
      if (actor?.modernWork?.id !== pose.id) continue;
      work = actor.modernWork;
      carry = Boolean(actor.carry);
      break;
    }
    if (cargo) cargo.visible = Boolean(work) && !carry;
    const contact = Boolean(work?.contact);
    if (contact && !wasContact) remaining = life;
    wasContact = contact;
    remaining = Math.max(0, remaining-dt);
    particles.visible = remaining > 0;
    if (!particles.visible) return;
    const p = 1-remaining/life;
    for (let i = 0; i < particles.count; i++) {
      const q = isFlow ? Math.max(.02, p-i*.13) : p;
      const theta = i * 2.39996;
      const spread = isFlow ? 0 : .045 + p*.29;
      atom.position.set(anchor[0] + Math.cos(theta)*spread,
        anchor[1] + (isFlow ? i*.004 : p*(1-p)*(.62+i*.13)),
        anchor[2] + Math.sin(theta)*spread);
      // After a moisture check, subtle droplets race along the existing field
      // rows only. Keep the actual crops/harvest state entirely independent.
      if (irrigates && i) {
        const row=i-1, spacing=site==='field' ? .90 : .68;
        const length=site==='field' ? 2.06 : 1.48;
        atom.position.set((row-3)*spacing,.118,length-p*length*1.9);
      }
      atom.rotation.set(isFlow ? -Math.PI/2 : p*2.8, 0, theta);
      atom.scale.setScalar(isFlow ? .04 + q*3.8*(1-q*.62) : Math.max(.01, 1-p));
      atom.updateMatrix();
      particles.setMatrixAt(i, atom.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
  };
}

/**
 * Install approved Modern district geometry into an otherwise-empty building
 * group. Field crops/soil are shared with previous eras and belong to the caller.
 * Returns an animation callback for each supported site, or null otherwise.
 */
export function installModernDistrict(pose, group, _object, people, visual) {
  const site = modernSite(pose);
  if (!site) return null;
  const { width, depth } = buildings[site];
  const landmark = installModernLandmark(site, group, width, depth);
  if (landmark) return landmark;
  const model = new THREE.Group();
  const placed = workyard(site, model, width, depth) || civic(site, model, width, depth)
    || publicSites(site, model, width, depth) || sunmeadow(site, model)
    || supportDistrict(site, model, width, depth);
  if (!placed) return null;
  bakeModernArt(model, group);
  return installDistrictStation(pose, group, people, visual);
}

export function installDistrictStation(pose, group, people, visual, future = false) {
  const station = modernWorkStation(pose);
  if (!station) return () => {};
  // Unrotate the authored station's world position; the building root applies
  // the same rotation after installation. Construction and preview also reuse it.
  const dx = station.facing.x-pose.x, dz = station.facing.z-pose.z;
  const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
  const stationArt = modernStationArt(station.kind, group, c*dx-s*dz, s*dx+c*dz, future);
  return installResponse(group, pose, station.kind, people, visual, stationArt, future);
}
