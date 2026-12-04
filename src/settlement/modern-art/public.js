import * as THREE from 'three';

// Original landmarks. The +Z paths remain open.
export function publicSites(kind, group, width, depth) {
  if (!['camp', 'nursery'].includes(kind)) return false;
  const site = new THREE.Group();
  site.name = kind === 'camp' ? 'Lantern Green – Community Stage' : 'Fernbank – Reuse and Rain Garden';
  site.scale.set(width / 4.15, 1, depth / 4.15);
  group.add(site);

  const cream = '#f2e4bb', dark = '#334b4b', teal = '#418e82', sand = '#dabc88';
  const orange = '#db8353', gold = '#f4bb5b', leaf = '#7d9d50';
  const palette = new Map();
  function paint(color) {
    if (!palette.has(color)) palette.set(color, new THREE.MeshStandardMaterial({ color, roughness: .82, flatShading: true }));
    return palette.get(color);
  }
  function mesh(geometry, color, x, y, z, target = site) {
    const object = new THREE.Mesh(geometry, paint(color));
    object.position.set(x, y, z);
    object.castShadow = object.receiveShadow = true;
    target.add(object);
    return object;
  }
  function box(w, h, d, color, x, y, z, target) {
    return mesh(new THREE.BoxGeometry(w,h,d), color, x,y,z,target);
  }
  function cyl(r1, r2, h, color, x, y, z, sides = 10, target) {
    return mesh(new THREE.CylinderGeometry(r1,r2,h,sides),color,x,y,z,target);
  }
  function stick(a, b, radius, color, target) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), difference = B.clone().sub(A);
    const middle = A.lerp(B,.5);
    const object = cyl(radius, radius, difference.length(), color, middle.x,middle.y,middle.z,6,target);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), difference.normalize());
    return object;
  }
  function edge(points, depthOfExtrusion, color, z) {
    const outline = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    return mesh(new THREE.ExtrudeGeometry(outline,{depth:depthOfExtrusion,bevelEnabled:false}),color,0,0,z);
  }
  function plinth(w,d,h,x,z,color) {
    const body = cyl(1,1.04,h,color,x,h/2,z,8);
    body.rotation.y = Math.PI/8;
    body.scale.set(w/2,1,d/2);
  }

  if (kind === 'camp') {
    // Pavilion: asymmetric folded sail with two bold ceramic colours.
    plinth(3.85,3.22,.18,0,-.12,'#ac8867');
    plinth(3.64,2.98,.31,0,-.22,cream);
    plinth(3.55,2.92,.37,0,-.22,'#c19466');
    const ramp = edge([[-.61,.024],[.61,.024],[.61,.122],[-.61,.122]],.79,'#e2c09a',1.06);
    ramp.rotation.x = .30;
    box(1.22,.10,.21,cream,0,.08,1.79);
    box(1.28,.09,.20,gold,0,.17,1.55);
    box(1.35,.09,.21,cream,0,.26,1.34);
    for (const x of [-1.40,1.40]) {
      for (const z of [-1.31,.63]) {
        box(.18,1.75,.18,teal,x,1.13,z);
        cyl(.15,.17,.10,cream,x,.40,z,8);
      }
    }
    box(2.88,1.28,.11,teal,0,1.02,-1.31);
    for(let i=0;i<15;i++) {
      box(.05,1.16,.062,i%3===0?'#639e81':'#326d67',-1.31+i*.189,1.06,-1.23);
    }
    // Roof ridges read clearly from the overhead game camera.
    edge([[-1.91,2.13],[-.53,2.86],[.21,2.42],[.21,2.26],[-.55,2.69],[-1.91,1.99]],2.51,orange,-1.74);
    edge([[.21,2.42],[1.92,2.65],[1.92,2.49],[.21,2.26]],2.51,cream,-1.74);
    for (const z of [-1.73,.78]) {
      stick([-1.91,2.12,z],[-.54,2.85,z],.044,'#f2aa76');
      stick([-.54,2.85,z],[.21,2.41,z],.050,cream);
      stick([.21,2.41,z],[1.92,2.64,z],.055,teal);
    }
    for (const x of [-.92,0,.92]) {
      const spot = cyl(.070,.093,.105,gold,x,2.16,.62,8);
      spot.rotation.x = Math.PI*.35;
    }
    for (const x of [-1.25,1.25]) {
      box(.35,.58,.30,dark,x,.68,.68);
      for (const [y,r] of [[.59,.115],[.81,.074]]) {
        const frame = cyl(r,r,.045,'#657070',x,y,.84);
        frame.rotation.x = Math.PI/2;
        const cone = cyl(r*.60,r*.63,.046,'#26383a',x,y,.862);
        cone.rotation.x = Math.PI/2;
      }
    }
    // Working space: sound desk, stools and a small drum kit.
    const mixer = box(.52,.095,.35,cream,-.62,.84,-.61);
    mixer.rotation.x = -.14;
    for(const x of [-.81,-.44]) box(.055,.44,.048,dark,x,.59,-.61);
    for(let i=0;i<4;i++) box(.039,.032,.063,i%2?gold:teal,-.79+i*.104,.905,-.58);
    cyl(.24,.25,.43,orange,.47,.58,-.64);
    cyl(.235,.235,.045,cream,.47,.815,-.64);
    for(const x of [.39,.74]) {
      stick([x,.40,-.48],[x,1.00,-.48],.023,dark);
      cyl(.129,.14,.028,gold,x,.994,-.48,10);
    }
    // A wavy front stripe echoes event signage without needing any text.
    for(let i=0;i<9;i++) box(.28,.072,.035,i%3===0?orange:teal,-1.42+i*.35,.29,1.06);
  } else {
    // Fernbank: small roofed sorting bay and adjacent planted water basin.
    plinth(3.96,3.84,.10,.0,-.04,'#b8a477');
    plinth(3.85,3.71,.13,0,-.04,'#d1c18d');
    box(.75,.029,1.28,sand,0,.154,1.22);
    const bins = [
      {x:-1.40,z:-.80,h:.59,c:'#77a354',mark:'leaf'},
      {x:-.76,z:-1.01,h:.72,c:'#67a9aa',mark:'drop'},
      {x:-.12,z:-1.22,h:.88,c:'#e5a551',mark:'loop'},
    ];
    for (const {x,z,h,c,mark} of bins) {
      const body = cyl(.398,.329,h,c,x,.13+h*.5,z,4);
      body.rotation.y = Math.PI/4;
      box(.595,.083,.595,c,x,.13+h,z);
      box(.44,.036,.125,dark,x,.187+h,z+.074);
      box(.36,.32,.036,cream,x,.22+h*.51,z+.283);
      if (mark==='leaf') {
        const sign = mesh(new THREE.IcosahedronGeometry(.089,0),leaf,x,.22+h*.51,z+.313);
        sign.scale.set(.78,1.30,.32);
        sign.rotation.z = -.42;
        stick([x-.052,.16+h*.51,z+.32],[x+.052,.27+h*.51,z+.32],.009,dark);
      } else if (mark==='drop') {
        const sign = mesh(new THREE.IcosahedronGeometry(.094,0),teal,x,.23+h*.51,z+.315);
        sign.scale.set(.94,1.23,.32);
      } else {
        mesh(new THREE.TorusGeometry(.076,.022,5,10),orange,x,.22+h*.51,z+.315);
      }
    }
    for (const [x,z] of [[-1.78,-1.55],[.23,-1.65],[-1.77,.01],[.21,-.16]]) {
      stick([x,.13,z],[x,1.50,z],.062,teal);
    }
    edge([[-1.90,1.51],[-1.90,1.66],[-1.13,1.81],[.36,1.60],[.36,1.48],[-1.13,1.67]],1.60,cream,-1.78);
    // Sedum tiles and a copper downspout give the rain route a visible start.
    for(let i=0;i<6;i++)for(let j=0;j<4;j++) {
      const x=-1.70+i*.32, z=-1.61+j*.35;
      const slope=x< -1.13 ? .19 : -.13;
      const tile=box(.304,.07,.322,['#8fa858','#a4b762','#718d4b'][(i+2*j)%3],x,1.825+slope*(x+1.13),z);
      tile.rotation.z = slope;
    }
    stick([.33,1.54,-.24],[.45,1.54,-.24],.044,orange);
    stick([.45,1.54,-.24],[.45,.41,-.24],.045,orange);
    stick([.45,.41,-.24],[.72,.33,.04],.040,orange);
    // Unlit teal water and polygon stone rim, low enough to see from above.
    plinth(1.98,1.90,.245,.95,.56,'#9c9677');
    plinth(1.80,1.72,.262,.95,.56,cream);
    const water = cyl(1,1,.032,'#71b6ac',.95,.271,.56,9);
    water.scale.set(.75,1,.73);
    const ripples=[.06,.13].map(r=>{
      const t=mesh(new THREE.TorusGeometry(r,.012,5,12),'#c0d8bb',.69,.293,.28);
      t.rotation.x=-Math.PI/2;
      return t;
    });
    for(const [i,[x,z]] of [[1.35,.15],[1.52,.66],[1.17,1.11],[.55,1.07]].entries()) {
      const planted = cyl(.19,.23,.08,'#8b7951',x,.302,z,7);
      planted.scale.z=.87;
      for(let j=0;j<4;j++){
        const a=j*1.61+i*.43, ht=.14+((j+i)%3)*.066;
        const X=x+Math.cos(a)*.18,Z=z+Math.sin(a)*.16;
        stick([x,.345,z],[X,.35+ht,Z],.016,dark);
        const petal=mesh(new THREE.OctahedronGeometry(1,0),j%2?leaf:'#a7b85b',X,.39+ht,Z);
        petal.scale.set(.061,.105,.044);
        petal.rotation.set(.25*Math.cos(a),a,.41*Math.sin(a));
      }
    }
    // Low bench and a batch waiting for sorting.
    box(.64,.074,.27,cream,-1.18,.37,.82);
    for(const x of [-1.38,-.99]) box(.067,.23,.066,teal,x,.245,.83);
    box(.34,.24,.30,'#b98c61',-.76,.24,1.04);
    for(const x of [-.86,-.66]) box(.026,.245,.032,cream,x,.24,1.20);
  }
  return true;
}
