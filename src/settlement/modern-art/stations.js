import * as THREE from 'three';
import { bakeModernArt } from './batch.js';

const paint = {
  teal: '#559488', dark: '#35565c', brass: '#eab468', cream: '#f0dfb9',
  wood: '#ab774a', orange:'#d98559', leaf:'#84aa61', sky:'#87bdc3',
  red: '#b66d64', blue:'#758fb9',
};

// Their yards set the scene. These smaller props sit just outside the collision
// edge so workers can reach something real without walking through the model.
export function modernStationArt(kind, group, x, z, future = false) {
  const model = new THREE.Group();
  model.position.set(x, 0, z);
  const palette = new Map();
  function add(geometry, tone, px, py, pz) {
    if (!palette.has(tone)) palette.set(tone, new THREE.MeshStandardMaterial({
      color: future ? ({teal:'#71b6ad',cream:'#f2e8cf',brass:'#fec77c',blue:'#416985',dark:'#37495e'}[tone] ?? paint[tone]) : paint[tone], roughness: .83, flatShading: true,
    }));
    const mesh = new THREE.Mesh(geometry, palette.get(tone));
    mesh.position.set(px, py, pz);
    model.add(mesh);
    return mesh;
  }
  const box = (c,w,h,d,a,b,e) => add(new THREE.BoxGeometry(w,h,d),c,a,b,e);
  const cyl = (c,r,s,h,a,b,e,n=8) => add(new THREE.CylinderGeometry(r,s,h,n),c,a,b,e);
  const leaf = (a,b,e,tilt) => {
    const tip = add(new THREE.IcosahedronGeometry(1,0),'leaf',a,b,e);
    tip.scale.set(.080,.131,.055);
    tip.rotation.z=tilt;
  };
  const bench = (tone, high=.47) => {
    for (const k of [-1,1]) {
      box('dark',.055,high-.035,.23,k*.226,(high-.035)/2,0);
      box(tone,.087,.067,.278,k*.226,.04,0);
    }
    box(tone,.59,.081,.31,0,high,0);
  };
  const crate = (a,b,tone) => {
    box(tone,.35,.207,.241,a,b+.106,0);
    for (const k of [-.119,.119]) box('cream',.024,.217,.253,a+k,b+.11,0);
    box('dark',.105,.038,.011,a,b+.146,.124);
  };
  // Removable cargo must be detachable from the rest of the station batch, so
  // the carried crate and the same crate on the platform are never duplicated.
  let y = .6;
  let cargo = null;
  if (kind==='workshop') {
    bench('teal');
    if (future) {
      // Small repair rover. The worker strikes the actual raised chassis.
      box('brass',.32,.10,.24,-.05,.61,0);
      box('cream',.18,.074,.13,-.04,.697,-.02);
      for (const a of [-.17,.07]) for (const e of [-.092,.092]) {
        cyl('dark',.064,.064,.049,a,.575,e,12).rotation.x=Math.PI/2;
      }
    } else crate(-.069,.513,'wood');
    box('brass',.10,.024,.14,.221,.527,.052);
    y=.74;
  } else if (kind==='cabin' && future) {
    box('teal',.46,.29,.31,0,.145,0);
    cyl('cream',.137,.15,.15,0,.365,0,12);
    cyl('sky',.113,.113,.034,0,.445,0,12);
    box('dark',.28,.07,.035,0,.27,.16);
    y=.46;
  } else if (kind==='cabin') {
    box('red',.54,.19,.32,0,.096,0);
    box('cream',.56,.053,.34,0,.201,0);
    box('wood',.48,.013,.26,0,.233,0);
    for (const [a,e] of [[-.17,-.01],[0,.053],[.16,-.036]]) {
      cyl('teal',.022,.025,.108,a,.287,e,5);
      leaf(a-.037,.351,e,.45);
      leaf(a+.047,.342,e,-.57);
    }
    y=.37;
  } else if (kind==='field'||kind==='secondField'||kind==='farmWell') {
    const pump=kind==='farmWell';
    box('dark',.44,.081,.28,0,.042,0);
    box('teal',.12,.39,.11,-.073,.267,0);
    box('cream',.35,.167,.171,0,.514,0,-.034);
    box('dark',.284,.092,.019,0,.531,.086);
    box(pump?'brass':'sky',.130,.056,.013,-.050,.536,.098);
    for (const a of [.07,.105]) cyl('leaf',.012,.012,.016,a,.534,.104,6).rotation.x=Math.PI/2;
    if (pump) cyl('orange',.055,.054,.043,.138,.439,.092).rotation.x=Math.PI/2;
    else box('dark',.028,.132,.030,.111,.647,-.03);
    y=.58;
  } else if (kind==='camp') {
    bench('teal',.46);
    box('dark',.42,.105,.23,0,.549,0).rotation.x=-.15;
    for (const a of [-.135,-.047,.047,.135]) {
      box('cream',.025,.014,.126,a,.607,.007);
      box(a<0?'orange':'sky',.032,.029,.049,a,.624,a*.29);
    }
    y=.68;
  } else if (kind==='school' && future) {
    bench('blue');
    cyl('cream',.20,.23,.085,0,.55,0,16);
    add(new THREE.SphereGeometry(.183,16,8,0,Math.PI*2,0,Math.PI/2),'sky',0,.592,0);
    box('brass',.18,.036,.065,0,.519,.205);
    y=.69;
  } else if (kind==='school') {
    bench('blue');
    box('cream',.178,.036,.143,-.143,.534,.019);
    cyl('blue',.044,.075,.135,-.143,.622,.019);
    cyl('sky',.034,.044,.037,-.143,.701,.019);
    cyl('orange',.028,.039,.114,.11,.571,.034);
    cyl('sky',.053,.068,.092,.219,.562,-.045);
    y=.74;
  } else if (kind==='tradeStall') {
    box('teal',.64,.09,.33,0,.045,0);
    box('cream',.48,.018,.306,0,.099,0);
    box('brass',.427,.021,.036,0,.111,.143);
    cargo = new THREE.Group();
    cargo.position.set(x, 0, z);
    crate(-.047,.111,'wood');
    for (const piece of model.children.slice(-4)) {
      piece.material = piece.material.clone();
      cargo.add(piece);
    }
    y=.345;
  } else if (kind==='nursery') {
    for (const [a,c] of [[-.17,'leaf'],[.17,'teal']]) {
      cyl(c,.166,.143,.39,a,.196,0,4).rotation.y=Math.PI/4;
      box('cream',.21,.034,.235,a,.40,0);
      box('dark',.155,.015,.055,a,.422,.024);
      box(c,.11,.089,.022,a,.281,.121);
    }
    y=.45;
  } else if (kind==='clinic') {
    bench('teal',.43);
    box('cream',.37,.159,.225,-.035,.555,0);
    box('red',.42,.038,.253,-.035,.647,0);
    box('cream',.105,.012,.031,-.035,.672,0);
    box('cream',.032,.013,.101,-.035,.672,0);
    box('sky',.077,.104,.08,.205,.542,.04);
    y=.69;
  }
  bakeModernArt(model, group);
  if (cargo) {
    const cargoRoot = new THREE.Group();
    bakeModernArt(cargo, cargoRoot);
    group.add(cargoRoot);
    cargo = cargoRoot;
  }
  return { anchor:[x,y,z], cargo };
}
