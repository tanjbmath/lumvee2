// Ordinary Space Era rebuilds. Each treatment shares the flagship kit's
// material and detail language but has a distinct physical layout.
export const supportSites=Object.freeze({
  forge:['industry','Ceramic Kiln Lab','Fired heat tiles for hot equipment.'],
  brassForge:['industry','Solar Foundry','An array of collectors warms the casting bay.'],
  mine:['industry','Core Survey Station','Classify rock samples from the town’s survey.'],
  sawmill:['industry','Panel Fabrication Shed','Fit recovered timber into repair panels.'],
  joinery:['industry','Modular Assembly Hall','Assemble repeatable frames on a factory line.'],
  smithYard:['industry','Open Repair Gantry','Use the outdoor lift to repair tools and small vehicles.'],
  cottageRed:['residential','Loopwater Homes','Close-knit homes share a rooftop water tank.'],
  cottageBlue:['residential','Sunshade Suites','Deep shades protect homes in the warmest hours.'],
  roseCottage:['residential','Blossom Terrace','Stepped gardens give different floors outdoor space.'],
  guestHouse:['residential','Skybridge Residences','A sheltered bridge joins two elevated residential towers.'],
  well:['residential','Common Water Kiosk','A neighbourhood refill point uses the existing well site.'],
  lanternPost:['residential','Neighbourhood Solar Beacon','A tiny collector lights the walkway after dark.'],
  pasture:['agriculture','Green Canopy Pasture','Cows keep an open paddock with weather cover.'],
  granary:['agriculture','Seed Vault','Preserve seed varieties in cool raised storage.'],
  secondField:['agriculture','Water-Smart Test Beds','Keep the crop rows visible under retractable covers.'],
  cloverMill:['agriculture','Triple-Rotor Mill','Compare how small wind rotors share the work.'],
  mill:['agriculture','Sun Grain Mill','Solar collectors supplement the existing mill.'],
  farmWell:['agriculture','Irrigation Control Deck','Direct stored water toward the working fields.'],
  lodge:['entertainment','Orbit Viewing Lounge','A low observatory-style lounge for public gatherings.'],
  hearthHall:['entertainment','Lightwave Theatre','A stepped outdoor sound stage with curved wings.'],
  storyPavilion:['entertainment','Story Projection Court','Public stories play across a curved screen.'],
  market:['entertainment','Solar Play Kiosk','A shaded games booth with panels and a rounded counter.'],
  festivalTent:['entertainment','Comet Festival Canopy','Colourful tall sails cover an open festival floor.'],
  studyTower:['education','Atmosphere Survey Tower','Compare winds and clouds at different heights.'],
  readingRoom:['education','Horizon Reading Lab','Quiet glass reading wings surround a low reading court.'],
  owlArchive:['education','Knowledge Vault','Store specimens in insulated, archive-like pods.'],
  mapmakersTower:['education','Planet Mapping Spire','A high instrument platform charts the sky and the landscape.'],
  tradersHall:['commerce','Skyline Exchange Hall','Twin high-rise trading halls joined by an open transfer deck.'],
  weighHouse:['commerce','Cargo Balance Works','Compare loads on two platforms before dispatch.'],
  greenMarket:['commerce','Fresh Loop Market','A rounded produce hall with shaded outdoor stalls.'],
  exchange:['commerce','Courier Sorting Yard','Small marked bays keep parcel routes organised.'],
  orchard:['environment','Climate-Trail Orchard','Open growing plots stay navigable between monitoring rails.'],
  rangersLodge:['environment','Habitat Survey Post','A raised lookout keeps sightlines over the trees.'],
  gardenGate:['environment','Seed Trail Gateway','A slim gateway connects footpaths without blocking them.'],
  greenWell:['environment','Rain Capture Station','A shallow collector feeds twin storage tanks.'],
  recoveryLodge:['healthcare','Renewal Garden Lodge','Green terraces and quiet seating surround recovery rooms.'],
  birchInfirmary:['healthcare','Daylight Health Hub','Three radial treatment wings face a shared courtyard.'],
  restGarden:['healthcare','Quiet Orbit Garden','A winding planted rest area with a shaded bench.'],
  apothecary:['healthcare','Remedy Research Lab','Prepare and store care supplies in separate pods.'],
  careSpring:['healthcare','Warmwater Pavilion','An accessible rest deck surrounds a warm-water basin.'],
});

export function drawSpaceSupport(kind,k,helpers){
  const {c,plinth,solar,planter,windows}=helpers;
  const X=c.cream,D=c.ink,B=c.blue,T=c.sea,A=c.amber,R=c.rim,G=c.leaf,F=c.coral;
  const floor=(color='#91a9a2')=>plinth(k,color);
  const body=(x,z,w,d,h,p=X,roof=T)=>{k.bevel(x,.26+h*.5,z,w,h,d,p,.22);k.bevel(x,.30+h,z,w+.12,.15,d+.10,roof,.26);};
  const door=(x,z,y=.64)=>k.bevel(x,y,z,.55,.70,.08,D,.12);
  const tanks=(x,z,r,h,color=T)=>{k.round(x,.26+h/2,z,r,h,X);k.dome(x,.26+h,z,r,.34,color);k.round(x,.25+h*.65,z,r+.03,.08,R);};
  const ring=(x,y,z,r,color=T)=>k.horizontal(x,y,z,r,.075,color);
  const rail=(a,b,color=R)=>k.bar(a,b,.067,color);
  const deck=(x,z,w,d,col=R)=>k.bevel(x,.32,z,w,.15,d,col,.18);
  const bench=(x,z)=>{k.bevel(x,.43,z,1.03,.14,.38,A,.12);k.round(x-.27,.34,z,.055,.14,R);k.round(x+.27,.34,z,.055,.14,R);};
  const railBox=(x,z,h=.55)=>{rail([x-.48,h,z-.4],[x+.48,h,z-.4]);rail([x-.48,h,z+.4],[x+.48,h,z+.4]);};
  const sign=(x,y,z,color=T)=>{k.bevel(x,y,z,.34,.10,.04,color,.027);k.bevel(x,y,z,.10,.34,.04,color,.027);};
  const dots=(cx,z,color=A)=>{for(let i=0;i<4;i++)k.bevel(cx+(i-1.5)*.36,.394,z,.22,.022,.11,color,.025);};
  switch(kind){
  case 'forge':
    floor();body(-.72,-.57,2.54,2.63,1.35,X,F);door(-.78,.79);tanks(1.25,-.38,.67,1.15,F);
    rail([.2,1.10,-.42],[.76,1.10,-.42],A);k.bevel(.53,.55,1.47,2.04,.47,.88,D);dots(.58,2.14);break;
  case 'brassForge':
    floor();body(0,-.28,3.62,2.7,1.0,X,D);k.dome(0,1.35,-.38,1.05,.83,A);door(0,1.10);
    for(const x of [-1.73,1.68]){solar(k,x,1.78,-.77,1.05);k.bevel(x,.55,1.40,.74,.30,.84,F);}break;
  case 'mine':
    floor();deck(0,.45,3.67,3.05);for(const x of [-1.24,1.24])k.round(x,1.00,-.75,.14,1.60,D);
    k.bevel(0,1.85,-.75,3.1,.22,.79,A);k.round(0,1.26,-.75,.21,1.10,R);
    k.round(0,.53,-.75,.56,.29,B);body(1.66,1.20,1.05,.97,.57,X,T);dots(0,2.0);break;
  case 'sawmill':
    floor();body(-.55,-.22,2.22,3.34,1.19,X,T);door(-.58,1.49);solar(k,-.60,1.70,-.45,1.55);
    for(let i=0;i<5;i++)k.bevel(1.14,.39+i*.07,-.83+i*.46,1.16,.07,.95,i%2?A:'#b18f63');
    k.bevel(1.44,.65,1.81,.91,.56,.78,B);break;
  case 'joinery':
    floor();for(const x of [-1.05,1.05]){body(x,-.70,1.70,2.58,1.10,X,x<0?T:B);door(x,.62);}
    k.bevel(0,.42,1.18,3.42,.15,1.03,D);
    for(let i=0;i<6;i++)k.round(-1.44+i*.57,.54,1.18,.065,.81,R).rotation.x=Math.PI/2;
    solar(k,0,1.61,-1.09,1.15);break;
  case 'smithYard':
    floor();deck(0,.05,3.81,3.18);for(const x of [-1.53,1.53])k.round(x,1.24,-.87,.13,1.88,D);
    k.bevel(0,2.23,-.87,3.49,.19,.40,F);rail([.35,2.12,-.85],[.35,1.31,-.85],R);
    k.bevel(.37,1.27,-.85,.60,.13,.41,A);for(const x of [-1.18,1.18])k.bevel(x,.57,1.06,.80,.34,.64,T);break;
  case 'cottageRed':
    floor('#a8b99b');for(const x of [-1,1]){body(x,-.35,1.43,1.86,1.35,X,F);windows(k,x,.64,1.1,2,.53);door(x,.64);}
    tanks(0,-1.44,.49,1.90,T);planter(k,0,1.40);bench(1.42,1.83);break;
  case 'cottageBlue':
    floor('#a5b6a5');body(0,-.28,3.28,2.41,1.20,X,B);windows(k,0,.98,1.02,5,.54);
    k.bevel(0,1.37,1.23,3.42,.18,1.03,B);for(const x of [-1.4,1.4])rail([x,.28,1.55],[x,1.36,1.55]);
    door(0,1.02);bench(0,2.01);break;
  case 'roseCottage':
    floor('#a6b79e');for(const [x,z,w,h] of [[0,-.65,3.67,1.04],[0,-1.03,2.61,.94],[.37,-1.30,1.52,.80]]){
      const base=.26+(w===3.67?0:w===2.61?1.06:2.01);
      k.bevel(x,base+h/2,z,w,h,1.67,X,.21);k.bevel(x,base+h,z,w+.08,.13,1.77,G,.23);
      windows(k,x,z+.85,base+.50,w>2?4:2,.45,F);
    }door(0,.24);planter(k,-1.55,1.20);planter(k,1.53,1.20);break;
  case 'guestHouse':
    floor();for(const [x,h] of [[-1.07,3.76],[1.09,3.04]]){
      body(x,-.53,1.42,2.16,h,X,B);
      for(let y=.79;y<h;y+=.51){k.bevel(x,y+.19,-.53,1.49,.045,2.24,T);windows(k,x,.58,y,2,.45);}
    }
    k.bevel(0,2.44,-.34,2.75,.63,1.29,T,.21);windows(k,0,.33,2.46,4,.48);
    for(const x of [-1.7,1.7])planter(k,x,1.76);break;
  case 'well':
    floor('#a1bca9');k.round(0,.53,-.02,1.34,.51,X);k.round(0,.82,-.02,1.20,.08,T);
    for(const x of [-.99,.97])rail([x,.38,0],[x,1.54,0]);k.bevel(0,1.58,0,2.65,.20,1.91,B,.50);
    k.round(0,1.79,-.37,.72,.23,X);k.dome(0,1.90,-.37,.71,.54,T);dots(0,1.4);break;
  case 'lanternPost':
    floor('#a6b299');k.round(0,1.16,0,.14,1.75,B);k.round(0,2.07,0,.64,.16,X);
    solar(k,0,2.34,-.02,1.42);ring(0,1.90,0,.42,A);bench(0,1.2);break;
  case 'pasture':
    // Leave the actual pasture open; structural accents sit at its margins.
    for(const x of [-2.53,2.53]){deck(x,0,.24,4.63);for(const z of [-1.93,1.95])rail([x,.28,z],[x,.94,z]);rail([x,.73,-2],[x,.73,2]);}
    k.bevel(0,.48,-1.90,1.21,.37,.86,X);k.bevel(0,.685,-1.90,1.00,.07,.67,T);
    for(const x of [-1.58,1.58])rail([x,.25,-1.95],[x,1.63,-1.95]);k.bevel(0,1.62,-1.85,3.78,.14,1.05,T,.23);break;
  case 'granary':
    floor();for(const [x,h] of [[-1.44,1.68],[0,2.47],[1.43,1.95]])tanks(x,-.35,.60,h,B);
    k.bevel(0,1.05,-.62,4.05,.17,.6,A);body(0,1.36,1.67,1.18,.65,X,G);door(0,1.99);break;
  case 'secondField':
    for(const x of [-2.28,2.28]){deck(x,0,.45,5.21);for(const z of [-1.85,-.58,.71,1.93])rail([x,.27,z],[x,.77,z],T);
      k.bevel(x,.84,0,.70,.10,4.88,B,.18).rotation.z=x<0?.29:-.29;}
    k.bevel(0,.38,-2.37,2.58,.24,.43,X);dots(0,2.39);break;
  case 'cloverMill':
    floor();for(const [x,z,h] of [[-1.44,.22,2.05],[.06,-.93,2.70],[1.42,.31,1.76]]){
      k.round(x,.26+h/2,z,.25,h,X,.17);k.round(x,.27+h,z,.36,.31,T);
      for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rail([x,.28+h,z+.20],[x+.77*Math.sin(a),.28+h+.77*Math.cos(a),z+.22],B);}
    }break;
  case 'mill':
    floor();body(-.40,-.33,2.82,2.41,1.13,X,T);door(-.4,.91);tanks(1.29,-.71,.51,1.45,A);
    solar(k,-.93,1.92,-.42,1.62);solar(k,.63,1.92,-.46,1.08);deck(0,1.43,2.88,.81,A);break;
  case 'farmWell':
    floor();tanks(-1.01,-.57,.79,1.48,T);deck(.97,.35,1.75,2.53,B);
    for(const z of [-.36,.30,.98]){k.round(1.03,.53,z,.24,.26,A);rail([1.03,.42,z],[1.03,.43,1.85],T);}
    k.bevel(1.03,.52,1.78,1.27,.31,.59,X);dots(1.03,2.19);break;
  case 'lodge':
    floor();k.round(0,.72,-.62,1.63,.94,X);k.dome(0,1.22,-.62,1.63,1.28,B);
    for(let i=-2;i<=2;i++){const a=i*.37;k.round(Math.sin(a)*1.52,.90,-.62+Math.cos(a)*1.49,.18,.46,T);}
    door(0,1.01);for(const x of [-1.65,1.65])bench(x,1.58);break;
  case 'hearthHall':
    floor();for(let z=1.84,y=.32;z>-.60;z-=.54,y+=.16)k.bevel(0,y,z,3.74,.20,.58,y>.75?T:R,.19);
    for(const x of [-1.80,1.80]){const a=k.arc(x,1.07,-.94,1.05,.14,B,Math.PI);a.rotation.y=x<0?-.51:.51;}
    deck(0,-1.55,3.86,1.10,A);break;
  case 'storyPavilion':
    floor();for(const x of [-1.54,1.54])rail([x,.34,-1.18],[x,2.08,-1.18]);
    k.bevel(0,1.49,-1.13,3.30,1.24,.21,B,.31);
    k.bevel(0,1.53,-.996,2.84,.93,.045,'#a7c5be',.16);
    for(const z of [.40,1.49])bench(0,z);
    k.bevel(0,.53,-.20,.49,.29,.68,D);break;
  case 'market':
    floor();body(0,-.30,2.66,1.75,.86,X,F);k.bevel(0,1.0,.65,2.29,.42,.08,B);
    k.bevel(0,.77,1.02,2.91,.18,.46,A,.21);solar(k,0,1.33,-.52,1.64);deck(0,1.66,2.96,.69,T);break;
  case 'festivalTent':
    floor();for(const [x,z,h,p] of [[-1.11,-.51,2.16,F],[1.18,-.39,2.61,A],[.02,.94,1.61,T]]){
      rail([x,.28,z],[x,h,z],D);
      const sail=k.dome(x,h-.48,z,1.07,.57,p);sail.scale.z=.73;
    }deck(0,1.60,3.51,.62,R);break;
  case 'studyTower':
    floor();k.round(0,1.47,0,1.06,2.44,B,.59,10);ring(0,.82,0,1.02);ring(0,1.64,0,.84);
    k.round(0,2.72,0,.88,.20,X);k.round(0,3.08,0,.49,.67,T);
    rail([0,3.26,0],[0,3.90,0],D);for(const a of [0,2.09,4.19])rail([0,3.67,0],[Math.cos(a)*.62,3.67,Math.sin(a)*.62],A);
    door(0,1.04);break;
  case 'readingRoom':
    floor();for(const x of [-1.18,1.18]){body(x,-.28,1.42,2.50,.84,X,T);windows(k,x,1.01,.74,2,.49);}
    deck(0,-.44,1.04,2.54,A);bench(0,1.48);planter(k,0,-1.30);break;
  case 'owlArchive':
    floor();for(const [x,z,r] of [[0,-.88,.97],[-1.21,.18,.78],[1.20,.22,.79]]){tanks(x,z,r,.72,B);ring(x,1.10,z,r*.9,A);}
    door(0,.13);deck(0,1.50,3.44,.66,T);break;
  case 'mapmakersTower':
    floor();for(const x of [-.62,.62])k.round(x,1.76,-.44,.45,3.0,X,.28,8);
    k.bevel(0,2.84,-.44,2.17,.29,1.36,B,.14);k.round(0,3.15,-.44,.79,.40,T);
    ring(0,3.44,-.44,.86,A);k.dome(0,3.39,-.44,.61,.59,B);
    deck(0,1.45,2.78,1.04,A);break;
  case 'tradersHall':
    floor();for(const [x,z,h] of [[-1.04,-.60,3.88],[1.05,-.42,3.16]]){
      body(x,z,1.43,1.82,h,X,B);
      for(let y=.84;y<h;y+=.55){windows(k,x,z+.94,y,2,.51,T);k.bevel(x,y+.22,z,1.48,.045,1.89,B);}
    }
    k.bevel(0,1.96,-.37,3.38,.44,.96,A,.15);deck(0,1.23,3.48,1.16,T);break;
  case 'weighHouse':
    floor();body(0,-1.12,2.66,1.49,.81,X,B);windows(k,0,-.35,.76,4,.52);
    for(const [x,p] of [[-1.15,A],[1.15,T]]){deck(x,.82,1.76,1.52,p);railBox(x,.9);k.bevel(x,.52,.71,.45,.22,.42,D);}
    rail([0,.3,1.73],[0,1.14,1.73]);break;
  case 'greenMarket':
    floor('#9fba9e');k.round(0,.72,-.51,1.69,.94,X);k.dome(0,1.21,-.51,1.70,.87,G);
    door(0,1.14);for(const [x,p] of [[-1.47,A],[1.48,T]]){deck(x,1.53,.95,.84,p);planter(k,x,1.61);}
    solar(k,0,2.05,-.57,1.21);break;
  case 'exchange':
    floor();for(const [x,p] of [[-1.43,T],[0,A],[1.43,F]]){
      body(x,-.73,1.07,1.76,.75,X,p);deck(x,.71,1.07,.96,p);railBox(x,.88);
    }k.bevel(0,.37,1.69,4.18,.17,.60,B);dots(0,1.74);break;
  case 'orchard':
    for(const x of [-2.28,2.28]){deck(x,0,.28,4.72);rail([x,.52,-2.11],[x,.52,2.11],T);}
    for(const x of [-1.42,1.43])for(const z of [-1.48,0,1.53]){
      k.round(x,.42,z,.11,.59,R);k.ball(x,.88,z,.38,G);k.ball(x+.23,.83,z+.091,.17,A);
    }
    k.bevel(0,.38,-2.27,.94,.35,.31,X);break;
  case 'rangersLodge':
    floor('#a6bba1');for(const x of [-.87,.87])for(const z of [-1.09,.49])rail([x,.29,z],[x,1.30,z]);
    body(0,-.31,2.61,2.06,1.3,X,G);k.bevel(0,1.38,-.33,2.72,.30,2.10,T);
    windows(k,0,.77,1.22,4,.48);for(let i=0;i<4;i++)k.bevel(0,.35+i*.20,1.88-i*.21,.95,.15,.27,A);
    solar(k,0,1.88,-.62,1.47);break;
  case 'gardenGate':
    for(const x of [-1.74,1.74]){body(x,-.11,.51,1.18,1.46,X,G);planter(k,x,.83);}
    const a=k.arc(0,.95,0,1.72,.13,G,Math.PI);a.scale.y=.52;
    k.bevel(0,1.97,0,1.06,.17,.58,A,.25);break;
  case 'greenWell':
    floor();for(const x of [-1.44,1.44])tanks(x,-.36,.63,1.12,T);
    k.round(0,.81,-.13,1.05,.18,B,1.30);k.round(0,1.01,-.13,1.24,.21,T,1.36);ring(0,1.13,-.13,1.34,X);
    rail([-1.09,.68,-.32],[1.11,.68,-.32],T);deck(0,1.5,2.11,.66,X);break;
  case 'recoveryLodge':
    floor('#a0b5a2');body(0,-.61,3.34,2.32,1.30,X,G);
    k.bevel(0,1.83,-.68,2.19,.52,1.44,X,.29);k.bevel(0,2.14,-.67,2.30,.11,1.49,G,.30);
    windows(k,0,.585,1.07,5,.54);for(const x of [-1.55,1.55]){planter(k,x,1.28);bench(x,1.92);}door(0,.59);break;
  case 'birchInfirmary':
    floor();for(const a of [-.79,0,.80]){
      const x=Math.sin(a)*1.45,z=-.41+Math.cos(a)*.13;
      const wing=k.bevel(x,.93,z,1.36,1.28,2.60,X,.32);wing.rotation.y=a;
      const roof=k.bevel(x,1.60,z,1.44,.17,2.67,T,.33);roof.rotation.y=a;
    }
    k.round(0,1.80,-.43,.59,.24,X);sign(0,1.10,1.07);door(0,1.12);break;
  case 'restGarden':
    floor('#a6b69c');for(const [x,z] of [[-1.54,-1.39],[1.39,-.83],[-.87,1.35],[1.49,1.58]])planter(k,x,z);
    ring(0,.33,0,1.42,T);bench(0,-1.57);
    for(const x of [-.94,.94])rail([x,.32,-1.62],[x,1.36,-1.62]);
    k.bevel(0,1.43,-1.59,2.39,.12,.82,T,.21);break;
  case 'apothecary':
    floor();tanks(-1.23,-.40,.84,.81,T);tanks(1.26,-.41,.89,.77,B);body(0,.86,1.51,1.54,.82,X,A);
    door(0,1.65);sign(0,1.04,1.66);for(const x of [-1.38,1.38])deck(x,1.32,.59,.58,T);break;
  case 'careSpring':
    floor();k.round(0,.45,.08,1.73,.35,X);k.round(0,.644,.08,1.49,.04,T);
    ring(0,.66,.08,1.55,B);for(const x of [-1.56,1.56])rail([x,.30,-1.34],[x,1.65,-1.34]);
    k.bevel(0,1.69,-1.34,3.76,.15,1.36,T,.30);for(const x of [-1.59,1.59])bench(x,1.39);break;
  default:return false;
  }
  return true;
}
