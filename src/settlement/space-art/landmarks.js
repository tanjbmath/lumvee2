import * as THREE from 'three';

// Original low-poly sculpture kit. Only the moving piece is separated from
// the static bake; terrestrial plants, paths and citizens stay unchanged.
export function drawSpaceLandmark(kind,k,model,animations,{kit,c,solar,planter,windows}) {
  const C=c.cream,I=c.ink,T=c.sea,B=c.blue,A=c.amber,F=c.coral,R=c.rim,G=c.leaf,Y=c.yellow;
  const box=(x,y,z,w,h,d,color=C)=>k.bevel(x,y,z,w,h,d,color,.16);
  const footing=(x,z,r,h=.25,colour=R)=>k.round(x,h*.5,z,r,h,colour);
  const beam=(a,b,color=I,r=.065)=>k.bar(a,b,r,color);
  const pad=(x,z,w,d,color=R,h=.07)=>box(x,h*.5,z,w,h,d,color);
  const hoop=(x,y,z,r,col=T,t=.055)=>k.horizontal(x,y,z,r,t,col);
  const pillar=(x,z,h,r=.12,col=C)=>k.round(x,h*.5,z,r,h,col);
  const turn=(x,y,z,speed)=>{
    const pivot=new THREE.Group();pivot.position.set(x,y,z);model.add(pivot);
    animations.push([pivot,speed]);return kit(pivot);
  };
  const signs=(x,z,col=A)=>{pillar(x,z,.48,.07);box(x,.52,z,.47,.26,.08,col);};
  const foliage=(x,z,h=1.04)=>{
    pillar(x,z,h*.84,.062,'#926c53');
    k.ball(x,h,z,.32,G);k.ball(x+.18,h-.04,z,.24,'#94b886');
  };
  const petals=(n,fn)=>{for(let i=0;i<n;i++)fn(i*Math.PI*2/n,i);};
  switch (kind) {
  case 'pocketPlanetarium': {
    // An open shell faces the street so the half-lit planet reads at a glance.
    footing(0,-.16,1.62,.24);k.round(0,.39,-.16,1.53,.34,C);
    const shell=k.dome(0,.72,-.22,1.54,1.41,B);
    shell.rotation.x=-.65;shell.scale.z=.77;
    for(let i=0;i<3;i++){const rib=k.arc(0,.71,-.23,1.44,.043,C,Math.PI);rib.rotation.y=.40+.40*i;}
    const planet=turn(0,1.19,1.02,.56);
    planet.ball(0,0,0,.46,T);planet.horizontal(0,0,0,.74,.046,A).rotation.z=-.28;
    planet.ball(-.61,.18,0,.12,F);
    pad(0,1.83,1.56,.76,A,.14);signs(1.54,1.58);break;
  }
  case 'livingOrrery': {
    footing(0,0,.91,.19);pillar(0,0,1.43,.24,I);k.ball(0,1.61,0,.40,Y);
    for(const [radius,y,speed,tone] of [[.82,1.55,1.14,T],[1.26,1.36,.51,B],[1.83,1.17,-.27,F]]){
      const o=turn(0,y,0,speed);
      o.horizontal(0,0,0,radius,.055,tone);
      o.bar([0,0,0],[radius,0,0],.036,C);
      o.ball(radius,0,0,.19+(radius-.82)*.066,tone);
    }
    for(const x of [-1.76,1.76])pad(x,1.30,.64,.64,A,.12);signs(0,1.69);break;
  }
  case 'solarCommons': {
    // Four tilted, blue panel petals over seating instead of a raised foundation.
    footing(0,0,.39,.14,A);pillar(0,0,1.71,.18,C);
    petals(4,(theta,i)=>{
      const x=Math.cos(theta),z=Math.sin(theta);
      beam([0,1.49,0],[1.33*x,1.94,1.33*z],C,.103);
      const shell=box(1.33*x,2.02,1.33*z,1.55,.17,1.20,i%2?T:B);shell.rotation.y=-theta;
      for(const s of [-.30,.10,.50]){
        const cell=box((1.29+s)*x,2.132,(1.29+s)*z,.30,.041,1.02,i%2?B:I);cell.rotation.y=-theta;
      }
      pad(x*1.61,z*1.61,.53,.53,F,.29);
    });
    const weathervane=turn(0,2.27,0,.7);weathervane.ball(.28,.17,0,.13,Y);weathervane.bar([-.26,.18,0],[.31,.18,0],.05,C);
    break;
  }
  case 'skybridgePlayhouse': {
    for(const [x,h,col] of [[-1.21,1.83,F],[1.21,2.42,T]]){
      box(x,h/2,-.33,1.43,h,1.56,C);
      box(x,h,-.33,1.54,.23,1.69,col);
      k.dome(x,h+.14,-.33,.68,.30,col);
      windows(k,x,.49,h*.65,2,.44,B);
      box(x,.36,.48,.45,.71,.061,I);
    }
    box(0,1.4,.13,2.65,.41,.65,T);for(const x of [-.63,-.21,.21,.63])box(x,1.42,.477,.31,.23,.03,B);
    pad(0,1.44,1.23,.8,R);planter(k,0,-1.38);
    const toys=turn(0,.88,1.42,.6);toys.bar([0,-.5,0],[0,0,0],.062,I);toys.ball(.29,0,0,.13,A);toys.ball(-.29,0,0,.13,F);
    break;
  }
  case 'butterflyDome': {
    k.round(0,.19,-.21,1.73,.38,C);k.dome(0,.42,-.21,1.70,1.46,'#91cabc');
    for(let i=0;i<4;i++){
      const rib=k.arc(0,.40,-.21,1.69,.037,C,Math.PI);
      rib.rotation.y=i*Math.PI/4;rib.scale.y=.86;
    }
    box(0,.43,1.52,1.04,.84,.57,B);box(0,.60,1.83,.65,.54,.034,T);
    for(const x of [-1.57,1.57]){planter(k,x,1.41);k.ball(x+.11,.50,1.47,.15,F);}
    const o=turn(0,1.40,-.13,.81);
    for(const a of [0,Math.PI]){
      const x=Math.cos(a)*1.38;
      o.ball(x,.58,.08,.11,I);
      o.ball(x-.128,.61,.10,.17,Y).scale.set(1,.34,.66);
      o.ball(x+.125,.66,.10,.17,F).scale.set(1,.38,.66);
    }break;
  }
  case 'cloudcatcher': {
    // Two thin mesh sails over one collecting trough, not full plot paving.
    for(const x of [-1.74,0,1.74])pillar(x,-.47,2.40,.09,C);
    for(const x of [-.88,.88]){
      box(x,1.54,-.49,1.72,1.35,.11,T);
      for(let i=0;i<5;i++){
        const a=x+(i-2)*.32;
        beam([a,.91,-.41],[a,2.16,-.41],C,.022);
      }
      for(let i=0;i<5;i++){const y=.96+i*.27;beam([x-.82,y,-.408],[x+.82,y,-.408],B,.024);}
      pad(x,.36,1.44,.62,B,.27);box(x,.281,.36,1.24,.025,.50,T);
    }
    for(const x of [-1.73,1.74])foliage(x,1.46);
    const indicator=turn(0,.72,.39,.8);
    indicator.horizontal(0,0,0,.43,.041,T);indicator.ball(.41,.03,0,.13,'#9edde3');
    signs(0,1.5);break;
  }
  case 'roverTrials': {
    for(const [i,r] of [[0,1.83],[1,1.48]])hoop(0,.14,0,r,i?A:I,.15);
    for(const z of [-1.03,1.04])pad(0,z,.63,.49,R,.08);
    footing(0,0,.54,.15);pillar(0,0,1.45,.10,I);k.ball(0,1.53,0,.18,A);
    const rover=turn(0,0,0,-.86);
    rover.bevel(1.64,.37,0,.52,.24,.66,F);
    rover.bevel(1.64,.57,-.03,.39,.18,.41,C);
    for(const x of [1.39,1.9])for(const z of [-.21,.22])rover.round(x,.25,z,.16,.10,I).rotation.z=Math.PI/2;
    rover.round(1.62,.75,-.10,.04,.22,B);rover.ball(1.62,.88,-.10,.078,T);
    break;
  }
  case 'flywheelWorks': {
    for(const x of [-1.34,1.34]){
      pad(x,-.24,.65,1.27,R,.15);pillar(x,-.24,2.0,.16,C);
      beam([x,.19,.44],[x,1.59,-.22],F,.09);
    }
    beam([-1.46,1.71,-.25],[1.46,1.71,-.25],I,.12);
    // A vertical wheel spins around its axle.
    const drive=turn(0,1.57,-.24,1.14);
    animations.at(-1)[2]='z';
    drive.arc(0,0,0,1.15,.104,B);
    petals(8,(a,i)=>drive.bar([0,0,0],[1.12*Math.cos(a),1.12*Math.sin(a),0],.07,i%2?C:A));
    drive.ball(0,0,.11,.24,F);
    box(0,.31,1.41,1.17,.62,.56,T);signs(0,1.81);break;
  }
  case 'moonsoilLab': {
    for(const [x,z,r,col] of [[-1.01,-.59,.94,T],[1.04,-.50,.91,B],[.13,1.05,.83,'#a8d2be']]){
      footing(x,z,r,.22,I);k.round(x,.31,z,r,.20,C);k.dome(x,.42,z,r,.82,col);
      const rib=k.arc(x,.40,z,r,.038,C,Math.PI);rib.scale.y=.87;
      box(x,.28,z+r,.54,.52,.12,R);
    }
    for(const x of [-1.41,1.41])pad(x,1.47,.56,.66,'#7b5955',.12);
    const fan=turn(.20,1.25,1.02,1.8);
    for(const dx of [-.34,.34])fan.bevel(dx,.045,0,.52,.032,.19,A);fan.ball(0,0,0,.107,F);
    break;
  }
  case 'pollinatorCarousel': {
    footing(0,0,.62,.16,R);pillar(0,0,1.54,.19,C);k.dome(0,1.58,0,.43,.39,Y);
    petals(6,(a,i)=>{
      const x=Math.cos(a),z=Math.sin(a), tone=[F,T,A][i%3];
      beam([0,1.22,0],[1.53*x,.95,1.53*z],C,.071);
      k.round(1.52*x,.87,1.52*z,.47,.24,tone);
      k.round(1.52*x,1.012,1.52*z,.395,.048,G);
      for(let j=0;j<4;j++)k.ball(1.52*x+(j-1.5)*.14,1.12+j%2*.08,1.52*z,.104,j%2?C:tone);
    });
    const bee=turn(0,1.35,0,.96);
    bee.ball(1.82,0,0,.15,Y);bee.ball(1.82,.06,.15,.12,C);bee.ball(1.82,.06,-.15,.12,C);
    break;
  }
  case 'orbitPost': {
    footing(0,-.42,1.45,.22);k.round(0,.73,-.42,1.44,1.02,C);
    k.dome(0,1.27,-.42,1.46,.76,B);hoop(0,1.39,-.42,1.42,T,.09);
    box(0,.49,1.04,.76,.87,.14,I);
    for(const x of [-1.36,1.36]){pad(x,1.41,.79,.81,R,.14);box(x,.35,1.41,.56,.43,.49,F);}
    const sign=turn(0,2.17,-.42,.46);
    sign.bevel(0,.14,0,.76,.39,.26,A);sign.bar([-.29,.21,.135],[0,.08,.135],.025,C);sign.bar([0,.08,.135],[.29,.21,.135],.025,C);
    break;
  }
  case 'skyhookCargo': {
    for(const x of [-1.79,1.79]){pad(x,-.57,.64,.88,R,.13);pillar(x,-.57,2.53,.16,C);beam([x,.24,.27],[x,1.51,-.57],T,.104);}
    beam([-2.09,2.47,-.57],[2.09,2.47,-.57],A,.161);
    for(let i=0;i<7;i++)box(-1.74+i*.58,2.65,-.57,.25,.095,.33,I);
    pad(0,1.08,2.91,1.22,R,.16);
    for(const [x,z,col] of [[-1.03,1.0,F],[1.03,1.0,T],[1.03,1.51,A]])box(x,.43,z,.64,.53,.43,col);
    const hook=turn(0,2.28,-.5,.49);
    hook.bar([0,0,0],[.11,-.91,.22],.048,I);
    hook.bevel(.11,-1.1,.22,.65,.37,.46,F);
    for(const x of [-.08,.30])hook.bevel(x,-1.10,.464,.06,.38,.03,C);
    break;
  }
  case 'sunrayBaths': {
    for(const [x,z,r] of [[-.90,-.22,.97],[.97,.25,1.12]]){
      footing(x,z,r,.23,C);k.round(x,.241,z,r*.80,.034,T);hoop(x,.27,z,r*.90,B);
      pad(x,z+r,.76,.49,R,.115);
    }
    for(const x of [-1.35,1.38])pillar(x,-1.27,1.77,.08,I);
    box(0,1.78,-1.29,3.26,.15,1.11,C);solar(k,0,1.99,-1.29,1.55,.17);
    const ring=turn(.97,.29,.25,.78);ring.horizontal(.35,0,.24,.20,.044,C);
    signs(-1.58,1.47,T);break;
  }
  case 'gentleSteps': {
    pad(.15,-.31,3.61,1.45,T,.54);
    for(let i=0;i<4;i++){const h=.135*(4-i);pad(.39, .58+i*.31,1.01,.34,A,h);}
    const ramp=box(-1.11,.236,.90,.86,.115,1.60,C);ramp.rotation.x=.32;
    for(const x of [-1.56,-.72]){beam([x,.40,1.61],[x,1.0,.16],I);pillar(x,1.62,.41,.05,I);pillar(x,.19,1.0,.05,I);}
    for(const x of [-1.38,1.41]){pillar(x,-1.06,1.53,.08,C);beam([x,.78,-.68],[x,1.5,-1.06],C);}
    box(0,1.48,-1.15,3.33,.18,.65,B);
    const marker=turn(0,1.64,-1.14,.56);marker.bar([-.28,.05,0],[.28,.05,0],.045,Y);marker.ball(.28,.05,0,.10,F);
    break;
  }
  case 'auroraShell': {
    pad(0,-.67,3.45,1.70,R,.27);
    for(let i=0;i<5;i++){
      const rib=k.arc(0,.29,-1.37+i*.34,1.63-i*.10,.15,[B,T,G,A,F][i],Math.PI);
      rib.scale.y=.70+(4-i)*.16;
    }
    for(const x of [-1.25,1.25])for(const z of [.78,1.56])pad(x,z,.76,.34,F,.27);
    const chimes=turn(0,1.57,-.32,.37);
    for(let i=0;i<5;i++){const x=(i-2)*.16;chimes.bar([x,0,0],[x,-.16-i*.048,0],.039,i%2?A:C);}
    break;
  }
  case 'cometSculpture': {
    for(const x of [-1.13,1.12]){footing(x,0,.42,.16,R);beam([x,.15,0],[x*.7,1.29,0],C,.13);}
    for(const [r,y,col] of [[1.55,1.4,B],[1.64,1.77,T]]){
      const track=hoop(0,y,0,r,col,.085);
      track.rotation.z=.25;
    }
    const comets=turn(0,1.59,0,1.12);
    for(const [x,col] of [[1.58,F],[-1.58,A]]){
      comets.ball(x,0,0,.26,col);comets.ball(x,.067,x>0?-.21:.21,.16,C);
      comets.bar([x,0,0],[x,.012,x>0?-.42:.42],.10,col);
    }
    pad(0,1.42,1.36,.65,A,.12);signs(1.56,1.43,F);break;
  }
  default:return false;
  }
  return true;
}
