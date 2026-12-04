import * as THREE from 'three';
import {bakeModernArt} from './modern-art/batch.js';
import {showDuration} from './town-shows.js';
import {townShows} from './town-show-catalog.js';

const tau=Math.PI*2, sin=Math.sin, cos=Math.cos, {smoothstep}=THREE.MathUtils;
const cream='#fff0cb', ink='#344655', wood='#906249', leaf='#65985c', water='#7ac4d4', gold='#ffc95e', brass='#c49355';
const palettes={
  forest:['#d97949','#93b757','#f3bf67','#72476a','#896849'],
  medieval:['#4c8f94','#b55763','#edb552','#54588c','#966543'],
  industrial:['#579091','#cc734c','#e8b36b','#6d768c','#685d55'],
  modern:['#5ab4b9','#ee8a62','#e8c268','#697ac5','#4f6577'],
  space:['#66bdc1','#f58c73','#efd38a','#8987d5','#52648a'],
};
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const smooth=(s)=>s*s*(3-2*s);
const wave=(t)=>.5+.5*sin(t);
const cycle=t=>t-Math.floor(t);

function paint(group){
  const materials=new Map();
  function mesh(geometry,color,x,y,z){
    if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83,flatShading:true,side:THREE.DoubleSide}));
    const m=new THREE.Mesh(geometry,materials.get(color));m.position.set(x,y,z);group.add(m);return m;
  }
  const box=(c,x,y,z,w,h,d)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z);
  const ball=(c,x,y,z,sx,sy=sx,sz=sx)=>{const m=mesh(new THREE.SphereGeometry(1,10,7),c,x,y,z);m.scale.set(sx,sy,sz);return m;};
  const cup=(c,x,y,z,r1,r2,h,n=10)=>mesh(new THREE.CylinderGeometry(r1,r2,h,n),c,x,y,z);
  const hoop=(c,x,y,z,r,h=.035,horizontal=false)=>{
    const m=mesh(new THREE.TorusGeometry(r,h,7,18),c,x,y,z);
    if(horizontal)m.rotation.x=Math.PI/2;
    return m;
  };
  const beam=(c,a,b,r=.035)=>{
    const A=v(...a),B=v(...b),d=B.clone().sub(A),m=cup(c,...A.lerp(B,.5),r,r,d.length(),7);
    m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m;
  };
  const face=(c,a,b,d)=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...d],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1],2));g.computeVertexNormals();
    return mesh(g,c,0,0,0);
  };
  return {box,ball,cup,hoop,beam,face};
}

function part(root,at,build){
  const group=new THREE.Group(), source=new THREE.Group();
  build(paint(source));bakeModernArt(source,group);
  group.traverse(m=>{if(m.isMesh)m.castShadow=false;});
  group.position.set(...at);root.add(group);return group;
}

function backdrop(p,mode,c,accent,frame){
  const {box,ball,cup,beam,face}=p;
  if(['work','lesson','market','picnic'].includes(mode)){
    const height=mode==='picnic'?.28:.54, width=mode==='market'?1.7:1.44;
    for(const x of [-width*.43,width*.43])for(const z of [-.34,.34])box(frame,x,height*.48,z,.095,height,.10);
    box(frame,0,height-.06,0,width,.13,.88);
    box(mode==='market'?accent:cream,0,height+.02,0,width*.62,.035,.84);
    for(const x of [-.14,0,.14])box(c,x,height+.04,.31,.045,.018,.11);
  }
  if(['stage','market','line'].includes(mode)){
    for(const x of [-1,1]){
      cup(frame,x,.89,-.57,.055,.073,1.74);
      ball(gold,x,1.77,-.57,.08);
      cup(frame,x,.09,-.57,.13,.18,.18);
    }
    beam(frame,[-1,1.63,-.57],[1,1.63,-.57],.025);
    for(let i=0;i<7;i++){
      const x=-.86+i*.28;
      face(i%2?accent:c,[x,1.62,-.54],[x+.2,1.62,-.54],[x+.105,1.42+(i%2)*.05,-.54]);
    }
    if(mode==='stage')for(let i=0;i<7;i++)box(i%2?wood:frame,-.81+i*.27,.065,0,.26,.13,1.27);
  }
  if(mode==='quiet'){
    for(const x of [-.51,.51]){
      box(frame,x,.16,.55,.1,.31,.26);
      for(let i=0;i<3;i++)box(wood,x*.55,.33,.48+i*.10,.68,.053,.092);
    }
    for(const x of [-.83,.83]){
      cup(c,x,.13,-.43,.15,.11,.25);ball(leaf,x,.3,-.43,.16,.105,.13);ball(accent,x,.39,-.43,.09);
    }
  }
  if(['parade','play'].includes(mode)){
    for(const [i,x] of [-.85,-.44,0,.44,.85].entries()){
      const z=i%2?.57:-.56;
      cup(cream,x,.048,z,.125,.15,.096);
      cup(i%2?accent:c,x,.19,z,.032,.092,.22,7);
    }
  }
}
const floorFor={work:.57,lesson:.57,market:.57,picnic:.31,stage:.13,line:0,quiet:0,parade:0,play:0};

function propKit(root,spec,palette){
  const [c,a,soft,blue,base]=palette;
  const y=floorFor[spec.scene], kind=spec.prop;
  const set=(x,h,z,b)=>part(root,[x,y+h,z],b), stage=b=>set(0,0,0,b);
  const trio=(builder,spacing=.47)=>[-1,0,1].map((n,i)=>set(n*spacing,0,(i%2)*.05,p=>builder(p,i,n)));
  const moves=[];
  const track=(group,fn)=>moves.push(t=>fn(group,t));
  const spin=(group,speed=1)=>track(group,(m,t)=>m.rotation.y=t*speed);
  const rise=(groups,amp=.38)=>groups.forEach((g,i)=>track(g,(m,t)=>m.position.y=y+amp*wave(t*1.7-i*.9)));
  const sail=(p,color,x,h,z,w,s)=>{
    p.face(color,[x-w,h-s,z],[x+w,h-s,z],[x-w*.77,h+s,z+.1]);
    p.face(color,[x-w*.77,h+s,z+.1],[x+w,h-s,z],[x+w*.71,h+s,z-.04]);
  };
  const plant=(p,i,variant)=>{
    p.cup(variant==='dome'?blue:wood,0,.09,0,.16,.12,.17);
    p.ball(leaf,0,.18,0,.15,.045,.15);
    p.beam(leaf,[0,.17,0],[0,.58,0],.025);
    for(const d of [-1,1])p.ball(i%2?leaf:c,d*.084,.37+(d+1)*.042,0,.097,.04,.06).rotation.z=d*.5;
    if(!['sprout','herbs','dome','mist'].includes(variant)){
      for(let j=0;j<6;j++)p.ball(j%2?a:soft,.103*cos(j*tau/6),.59+.103*sin(j*tau/6),.035,.07,.07,.036);
      p.ball(brass,0,.59,.067,.078,.072,.035);
    }
    if(variant==='dome')for(const d of [-1,1])p.hoop(water,0,.23,0,.28,.014).rotation.y=d*.8;
  };
  const stack=(p,i)=>{
    p.box(base,0,.16,0,.38,.3,.34);
    p.box(i%2?soft:c,0,.23,.173,.26,.07,.022);
    p.box(cream,0,.14,.18,.12,.10,.023).rotation.z=.13;
    for(const d of [-1,1])p.box(wood,d*.15,.16,.177,.035,.31,.026);
  };
  const ballRelief=(p,color,r,x,h,z)=>p.ball(color,x,h,z,r,r*.68,r*.82);
  const disk=(p,col,x,h,z,r,d=.07)=>p.cup(col,x,h,z,r,r,d,14).rotateX(Math.PI/2);
  const rail=()=>{
    stage(p=>{
      for(const z of [-.24,.24])p.box(ink,0,.07,z,1.91,.05,.07);
      for(let i=0;i<9;i++)p.box(wood,-.88+i*.22,.042,0,.075,.06,.64);
    });
  };
  const cases={
    bubbles(){const gs=trio(p=>{p.hoop(water,0,.62,0,.208,.024);p.hoop(cream,.24,.89,.12,.129,.018);p.hoop(c,-.16,.92,-.16,.14,.020);
      p.ball(cream,-.11,.74,.022,.041,.029,.024);});
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+1.05*cycle(t*.34+i*.31);m.rotation.y=t*.92+i;}));},
    ribbon(){const r=[];
      stage(p=>{p.beam(wood,[-1,.07,0],[-1,.96,0],.027);p.beam(wood,[1,.06,0],[1,.96,0],.027);});
      for(let i=0;i<9;i++){const x=-.96+i*.23;r.push(set(x,.91,0,p=>sail(p,i%2?c:a,0,0,0,.128,.18)));}
      r.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.92+sin(t*2+i*.65)*.14;m.rotation.y=sin(t+i*.55)*.42;}));},
    sprout(){const gs=trio((p,i)=>plant(p,i,kind));gs.forEach((g,i)=>track(g,(m,t)=>{m.scale.y=.47+.53*smooth(wave(t-i*.6));m.rotation.y=.2*sin(t*.9+i);}));},
    cloud(){const g=set(0,1.76,0,p=>{
      p.ball(cream,0,0,0,.57,.38,.38);p.ball('#e9e3cf',-.37,-.13,.12,.46,.23,.34);p.ball('#d7e8ed',.38,-.09,-.08,.39,.23,.32);
    });
      const shade=stage(p=>p.cup('#9aa785',0,.015,0,.64,.67,.028,12));
      track(g,(m,t)=>{m.position.x=.68*sin(t*.77);m.position.y=1.73+.14*cos(t);shade.position.x=m.position.x-.17;});},
    palette(){stage(p=>{p.box(frameColor(),0,.45,-.12,.9,.69,.09);p.box(cream,0,.45,-.063,.80,.6,.033);
      for(const x of [-.39,.39])p.beam(wood,[x,.03,.12],[x*.67,.82,-.19],.042);});
      const gs=trio((p,i)=>p.ball([c,a,gold][i],0,.36,0,.15,.18,.035),.23);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.13*wave(t*1.8+i);m.rotation.z=t*.56+i;}));},
    basket(){const g=stage(p=>{p.box(a,0,.035,0,1.49,.048,1.02);
      for(const x of [-.6,-.3,0,.3,.6])p.box(cream,x,.063,0,.11,.009,1.02);
      p.cup(wood,0,.25,0,.33,.25,.37);
      p.hoop(soft,0,.39,0,.28,.039);
      for(let i=0;i<5;i++)ballRelief(p,i%2?c:a,.087,(i-2)*.082,.434,.07*cos(i));});
      track(g,(m,t)=>m.scale.z=.68+.32*smooth(wave(t*.91)));},
    book(){stage(p=>{p.box(blue,0,.075,0,1.45,.108,.85);p.box(cream,0,.144,0,1.34,.062,.79);
      for(const x of [-.51,.25])for(let i=0;i<4;i++)p.box(i%2?soft:c,x+.14,.183,.09*i-.19,.33,.012,.03);});
      const page=set(0,.18,0,p=>{p.box('#ffefce',.35,.015,0,.70,.028,.79);p.ball(c,.37,.032,0,.19,.018,.19);});
      track(page,(m,t)=>m.rotation.z=Math.PI*smooth(wave(t*.8)));},
    stack(){const gs=Array.from({length:4},(_,i)=>set(0,.31*i,0,p=>stack(p,i)));
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.30*i+.16*i*wave(t*1.35);m.rotation.z=.08*i*sin(t*1.5);m.rotation.y=i*.2;}));},
    flags(){const gs=trio((p,i)=>{p.cup(wood,0,.55,0,.032,.046,1.1);sail(p,i%2?a:c,.15,.99,0,.20,.14);
      p.face(cream,[.05,.92,.027],[.19,1.08,.027],[.33,.92,.027]);},.57);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.rotation.y=sin(t*1.9+i)*.61;m.rotation.z=sin(t*1.24+i)*.09;}));},
    berries(){const gs=trio((p,i)=>{p.cup(wood,0,.12,0,.21,.16,.23);for(let j=0;j<7;j++)
      ballRelief(p,j%2?a:blue,.093,.128*cos(j),.26,.128*sin(j));});roundTrip(gs);},
    bell(){stage(p=>{for(const x of [-.69,.69])p.cup(base,x,.66,0,.054,.075,1.29);p.beam(wood,[-.75,1.27,0],[.75,1.27,0],.08);});
      for(const [i,x] of [-.36,.36].entries()){
        const g=set(x,1.18,0,p=>{p.cup(brass,0,-.23,0,.09,.24,.40);p.cup(gold,0,-.425,0,.25,.256,.07);p.ball(ink,0,-.49,0,.053);});
        track(g,(m,t)=>m.rotation.z=.42*sin(t*2.4+i*1.75));
      }
      ringMotion();},
    stones(){const gs=Array.from({length:5},(_,i)=>set(0,.112+i*.15,0,p=>
      p.ball(['#7d8a8d','#beb69b','#786d96',c,soft][i],0,0,0,.29-i*.033,.094,.19-i*.013)));
      gs.forEach((g,i)=>track(g,(m,t)=>{m.rotation.z=.13*sin(t+i*.7);m.position.x=sin(t*1.65-i*.7)*i*.044;}));},
    cups(){const gs=trio((p,i)=>{p.cup(i%2?cream:c,0,.16,0,.115,.079,.29);p.hoop(i%2?cream:c,.12,.18,0,.068,.022);
      p.cup(i%2?a:wood,0,.311,0,.102,.103,.013);});
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.x=(i-1)*(.48-.12*wave(t));m.position.y=y+.27*wave(t+i*.41);m.rotation.z=(1-i)*.38*wave(t);}));},
    water(){waterDemo(kind);},
    windsock(){stage(p=>{p.cup(wood,0,.85,0,.067,.081,1.7);p.ball(gold,0,1.72,0,.095);});
      const g=set(0,1.52,0,p=>{for(let i=0;i<6;i++){const r=.23-i*.025;kiteTube(p,i%2?cream:a,.14+i*.16,r,r-.022);}});
      track(g,(m,t)=>{m.rotation.y=.71*sin(t*.85);m.rotation.z=.2*sin(t*1.25);});},
    flowers(){const gs=trio((p,i)=>plant(p,i,'flowers'));
      gs.forEach((g,i)=>track(g,(m,t)=>{m.rotation.y=.85*sin(t*.85-i*.39);m.rotation.z=.1*sin(t+i);}));},
    tiles(){const gs=trio((p,i)=>{p.box([a,soft,c][i],0,.1,0,.29,.17,.32);
      p.cup(cream,.081,.19,-.046,.065,.065,.05,6);});
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.x=(i-1)*(.25+.5*wave(t));m.position.z=i%2?.38*wave(t):0;m.rotation.y=i===1?.48*sin(t):0;}));},
    socks(){const gs=trio((p,i)=>{p.box(i%2?c:a,0,.46,0,.24,.45,.075);p.ball(i%2?soft:cream,.1,.265,.01,.2,.118,.057);
      p.box(cream,0,.58,.045,.23,.061,.024);},.50);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.56+.08*cos(t*2.6+i);m.rotation.y=.6*sin(t+i);}));},
    arch(){for(const d of [-1,1]){
      const g=set(d*.52,0,0,p=>{p.cup(c,0,.12,0,.18,.23,.23);
        for(let j=0;j<7;j++){const u=j/6;p.ball(j%2?a:soft,-d*u*.47,.23+u*1.05-.25*u*u,0,.13,.147,.13);}});
      track(g,(m,t)=>m.position.x=d*(.49+.22*wave(t)));}},
    garland(){const gs=Array.from({length:9},(_,i)=>set((i-4)*.165,1.02,0,p=>p.ball([c,a,soft][i%3],0,0,0,.116,.096,.077)));
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+1.14- .32*sin(Math.PI*i/8)+.08*sin(t*2+i*.56);
        m.position.x=(i-4)*(.11+.051*wave(t));}));},
    fireflies(){stage(p=>{p.cup(wood,0,.25,0,.34,.42,.50);p.cup(soft,0,.505,0,.31,.33,.05);});
      orbitItems(8,(p,i)=>p.ball(i%2?gold:cream,0,0,0,.049),.5,1);},
    acorns(){const gs=trio((p,i)=>{p.ball(soft,0,.19,0,.174,.211,.17);p.cup(wood,0,.32,0,.11,.176,.108);
      p.beam(wood,[0,.32,0],[.055,.48,0],.034);});roundTrip(gs);},
    leafboats(){stage(p=>{p.cup(wood,0,.12,0,.61,.53,.24);p.cup(water,0,.255,0,.57,.56,.037);});
      const gs=trio((p,i)=>{p.ball(i%2?c:leaf,0,.045,0,.17,.044,.08);p.beam(wood,[0,.05,0],[0,.28,0],.014);
        p.face(soft,[0,.06,0],[0,.28,0],[.15,.06,0]);},.31);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.set(.37*cos(t+i*2.09),y+.275,.37*sin(t+i*2.09));m.rotation.y=-t-i*2.09;}));},
    mushrooms(){const gs=trio((p,i)=>{p.cup(cream,0,.20,0,.073,.10,.40);p.ball(i%2?a:c,0,.43,0,.22,.13,.20);
      for(let j=0;j<5;j++)p.ball(cream,.123*cos(j*tau/5),.528,.103*sin(j*tau/5),.028);});rise(gs,.11);},
    pinecone(){const g=stage(p=>{p.ball(wood,0,.55,0,.26,.51,.26);for(let i=0;i<27;i++){
      const h=i/27,r=.25*sin(.35+h*2.5),a=i*2.399;p.ball(i%2?wood:soft,r*cos(a),.17+h*.83,r*sin(a),.105,.082,.104);
      }});spin(g,.75);track(g,(m,t)=>m.scale.x=m.scale.z=.93+.14*wave(t));},
    puppets(){const gs=trio((p,i)=>{p.ball(i===1?soft:c,0,.27,0,.17,.177,.14);for(const d of [-1,1]){
      p.ball(a,d*.104,.42,0,.058,.135,.053);p.ball(ink,d*.058,.282,.12,.02);}
      p.ball(cream,0,.216,.132,.077,.054,.057);},.49);rise(gs,.49);},
    drums(){const gs=trio((p,i)=>{p.cup(i%2?c:wood,0,.16,0,.19,.145,.30);p.cup(cream,0,.322,0,.19,.197,.039);
      for(const d of [-1,1])p.beam(soft,[d*.11,.08,.12],[-d*.11,.27,.16],.018);
      p.ball(a,0,.49,0,.04);});
      gs.forEach((g,i)=>track(g,(m,t)=>m.scale.y=.85+.15*wave(t*4.5+i*1.5)));},
    prints(){stamp(false);},
    quill(){stage(p=>p.box(cream,0,.035,0,1.39,.062,.76));
      const g=set(0,.09,0,p=>{p.beam(ink,[-.14,0,0],[.22,.62,0],.020);p.ball(soft,.13,.48,0,.105,.26,.035).rotation.z=-.44;});
      track(g,(m,t)=>{m.position.x=.47*sin(t*1.2);m.position.z=.18*sin(t*3.6);m.rotation.z=sin(t)*.19;});},
    steam(){boil(spec.id==='steam-kettle-circle');},
    dye(){stage(p=>{p.cup(wood,0,.13,0,.44,.395,.26);p.cup(blue,0,.263,0,.405,.397,.026);});
      const gs=trio((p,i)=>sail(p,[a,c,blue][i],0,.52,0,.15,.21),.39);rise(gs,.47);},
    shells(){const gs=trio((p,i)=>{p.ball([cream,soft,c][i],0,.13,0,.13+i*.034,.15,.076);
      for(let j=0;j<6;j++)p.beam(cream,[0,.043,.071],[.135*cos(j*.55),.16+.10*sin(j*.55),.071],.009);});
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.x=(i-1)*(.34+.3*wave(t));m.rotation.y=t*.61+i;}));},
    nest(){const g=stage(p=>{for(let i=0;i<9;i++)p.hoop(i%2?wood:soft,0,.04+i*.023,0,.31+i*.015,.024,true).rotation.z+=.13*sin(i);
      for(const x of [-.15,.09,.19])p.ball(cream,x,.16,.05,.074,.104,.074);});spin(g,.6);},
    pipes(){const gs=trio((p,i)=>{for(let j=0;j<4;j++){const h=.28+j*.09;p.cup(i%2?c:soft,-.14+j*.09,h*.5,0,.038,.044,h);
      p.hoop(wood,-.14+j*.09,h,0,.033,.011,true);}});rise(gs,.22);ringMotion();},
    rings(){stage(p=>{p.cup(wood,0,.155,0,.57,.53,.31);p.cup(soft,0,.312,0,.54,.55,.031);});
      for(let i=0;i<5;i++){const g=set(0,.333+i*.003,0,p=>p.hoop(i%2?cream:wood,0,0,0,.095+i*.087,.017,true));
        track(g,(m,t)=>m.scale.setScalar(.84+.16*wave(t*1.25-i*.47)));}},
    roots(){const gs=trio((p,i)=>{p.ball(soft,0,.2,0,.12,.25,.102);
      for(const d of [-1,1]){p.ball(a,d*.072,.07,0,.067,.132,.068).rotation.z=d*.48;p.ball(leaf,d*.051,.45,0,.041,.14,.039).rotation.z=d*.45;}
      });rise(gs,.29);},
    gourds(){const gs=trio((p,i)=>{for(let j=0;j<6;j++)p.ball(i%2?a:soft,.075*cos(j*tau/6),.20,.075*sin(j*tau/6),.119,.197,.118);
      p.beam(leaf,[0,.35,0],[.06,.47,0],.037);});roundTrip(gs);},
    beads(){stage(p=>{for(let i=0;i<2;i++)p.hoop(brass,0,.46,-.20+i*.39,.38,.025);});
      for(let i=0;i<6;i++){const g=set(0,0,0,p=>p.ball([gold,soft,c][i%3],0,0,0,.072));
        track(g,(m,t)=>{const q=t*(i<3?1.35:-1)+i*tau/3;m.position.set(.38*cos(q),y+.46+.38*sin(q),i<3?-.20:.19);});}},
    bridge(){stage(p=>{for(const x of [-.64,.64])p.box(base,x,.105,0,.23,.21,.72);
      for(const z of [-.35,.35])p.beam(cream,[-.69,.25,z],[.69,.25,z],.033);});
      const g=set(-.61,.17,0,p=>{for(let i=0;i<8;i++)p.box(wood,.075+i*.152,0,0,.142,.078,.60);});
      track(g,(m,t)=>m.rotation.z=(spec.era==='forest'?.15:.66)*wave(t*.94));},
    windmill(){turbine(false);},
    lanterns(){const gs=trio((p,i)=>{p.box(base,0,.29,0,.25,.061,.25);p.cup(soft,0,.47,0,.098,.105,.30,6);
      p.cup(wood,0,.67,0,.028,.17,.16,6);p.hoop(gold,0,.77,0,.07,.023);});rise(gs,.39);},
    herbs(){cases.sprout();},
    scroll(){const sheet=set(0,.07,0,p=>{p.box(cream,0,0,0,1.31,.045,.75);for(let i=0;i<6;i++)p.box([blue,soft,c][i%3],(i%3-1)*.32,.032,Math.floor(i/3)*.25-.13,.23,.018,.14);});
      const roller=set(-.59,.13,0,p=>p.cup(wood,0,0,0,.07,.07,.87).rotateX(Math.PI/2));
      track(sheet,(m,t)=>{m.scale.x=.36+.64*wave(t);roller.position.x=-.64*m.scale.x;});},
    loom(){stage(p=>{for(const x of [-.7,.7])p.cup(wood,x,.67,0,.045,.064,1.34);for(const h of [.61,1.34])p.beam(wood,[-.68,h,0],[.68,h,0],.046);
      for(let i=0;i<12;i++)p.beam(i%2?cream:soft,[-.57+i*.102,.6,0],[-.57+i*.102,1.33,0],.009);});
      const g=set(0,.88,.06,p=>p.box(c,0,0,0,.23,.066,.15));track(g,(m,t)=>m.position.x=.50*sin(t*2.7));},
    bread(){const g=stage(p=>{p.box(wood,0,.045,0,1.39,.073,.73);for(let i=0;i<6;i++)p.ball(i%2?soft:brass,-.47+i*.193,.20,.102*sin(i*2.1),.182,.13,.162);});
      spin(g,.68);},
    sundial(){stage(p=>{p.cup(wood,0,.07,0,.55,.57,.13);p.hoop(cream,0,.15,0,.47,.029,true);
      for(let i=0;i<12;i++)p.box(soft,.42*cos(i*tau/12),.145,.42*sin(i*tau/12),.055,.038,.055);
      p.face(brass,[0,.16,0],[0,.66,0],[.39,.16,0]);});
      const g=set(0,.16,0,p=>p.face(ink,[0,0,0],[.47,0,.053],[.48,0,-.018]));spin(g,1.41);},
    crowns(){const gs=trio((p,i)=>{p.hoop(soft,0,.21,0,.16,.06,true);for(let j=0;j<5;j++){
      const q=j*tau/5;p.cup(i%2?c:brass,.161*cos(q),.34,.161*sin(q),.009,.052,.21,4);
      p.ball(a,.161*cos(q),.457,.161*sin(q),.037);}});rise(gs,.27);},
    wheel(){wheelShow();},
    seals(){stamp(true);},
    juggle(){orbitItems(3,(p,i)=>p.ball([a,c,gold][i],0,0,0,.13),.72,1.09,true);},
    scale(){stage(p=>{p.cup(wood,0,.30,0,.058,.075,.61);p.cup(soft,0,.06,0,.22,.25,.12);});
      const g=set(0,.63,0,p=>{p.beam(brass,[-.68,0,0],[.68,0,0],.043);
        for(const x of [-.59,.59]){p.beam(wood,[x,0,0],[x,-.21,0],.014);p.cup(c,x,-.25,0,.19,.163,.075);p.ball(x<0?a:ink,x,-.16,0,.087);}});
      track(g,(m,t)=>m.rotation.z=.24*sin(t*1.1));},
    bees(){stage(p=>{for(let i=0;i<7;i++){const f=sin((i+1)*.37);p.cup(i%2?soft:brass,0,.05+i*.085,0,.38*f,.38*f,.090,11);}
      p.ball(wood,0,.18,.272,.095,.069,.048);});orbitItems(5,(p,i)=>{p.ball(gold,0,0,0,.083,.048,.05);p.ball(cream,0,.05,0,.05,.021,.057);},.61,.56);},
    mortar(){stage(p=>{p.cup(wood,0,.19,0,.28,.19,.32);p.cup(leaf,0,.359,0,.235,.19,.036);});
      const g=set(0,.32,0,p=>{p.beam(brass,[-.07,0,0],[.11,.44,0],.061);p.ball(wood,-.063,.036,0,.088);});
      track(g,(m,t)=>{m.position.y=y+.30+.17*wave(t*3.25);m.rotation.z=.32*sin(t*1.3);});},
    train(){rail();const g=set(0,.13,0,p=>vehicle(p,'train'));track(g,(m,t)=>m.position.x=.61*sin(t*1.13));},
    crane(){stage(p=>{p.box(base,0,.08,0,.81,.15,.57);p.beam(wood,[-.35,.1,0],[-.35,1.60,0],.080);
      p.beam(brass,[-.70,1.51,0],[.68,1.51,0],.067);p.beam(ink,[-.35,1.13,0],[-.68,1.50,0],.026);p.box(ink,-.61,1.39,0,.29,.24,.30);});
      const g=set(.55,.4,0,p=>stack(p,1));
      const cable=set(.55,1.5,0,p=>p.beam(ink,[0,0,0],[0,-1,0],.019));
      track(g,(m,t)=>{m.position.y=y+.12+.91*wave(t*1.21);cable.scale.y=y+1.47-m.position.y-.30;});},
    bulbs(){const gs=trio((p,i)=>{p.cup(ink,0,.064,0,.097,.112,.13);p.ball([soft,cream,a][i],0,.255,0,.117,.163,.117);});
      gs.forEach((g,i)=>track(g,(m,t)=>m.scale.y=.76+.24*wave(t*2-i*1.8)));},
    clock(){stage(p=>{p.cup(wood,0,.55,0,.073,.09,1.08);disk(p,base,0,1.06,0,.50,.13);disk(p,cream,0,1.06,.074,.40,.03);
      for(let i=0;i<12;i++)p.ball(ink,.32*cos(i*tau/12),1.06+.32*sin(i*tau/12),.101,.029);});
      for(const [i,d] of [.24,.33].entries()){
        const g=set(0,1.06,.11,p=>p.beam(i?ink:a,[0,0,0],[0,d,0],.026));
        track(g,(m,t)=>m.rotation.z=-t*(i?2.25:.45));
      }},
    printing(){stamp(false);const g=set(0,.05,.22,p=>p.box(cream,0,0,0,.56,.026,.69));track(g,(m,t)=>m.position.z=.62*wave(t*1.65));},
    pump(){stage(p=>{p.cup(brass,-.25,.42,0,.15,.19,.80);p.cup(ink,-.25,.82,0,.18,.18,.12);
      p.beam(c,[-.25,.24,0],[.41,.24,0],.085);p.beam(c,[.41,.24,0],[.41,.57,0],.075);});
      const g=set(-.25,.84,0,p=>{p.cup(soft,0,.15,0,.062,.062,.30);p.box(a,0,.30,0,.41,.083,.23);});
      track(g,(m,t)=>m.position.y=y+.82+.30*wave(t*2.4));ringMotion();},
    turbine(){turbine(true);},
    tinbots(){const gs=trio((p,i)=>{p.box(c,0,.30,0,.25,.31,.22);p.box(soft,0,.55,0,.28,.22,.23);p.beam(ink,[0,.65,0],[.08,.77,0],.016);
      for(const d of [-1,1]){p.ball(ink,d*.068,.56,.12,.028);p.box(ink,d*.071,.074,0,.08,.15,.20);}
      p.box(a,0,.31,.13,.10,.095,.027);});roundTrip(gs,true);},
    signals(){const gs=trio((p,i)=>{p.cup(wood,0,.34,0,.039,.054,.66);p.box(ink,0,.63,0,.22,.21,.12);
      p.ball([c,soft,a][i],0,.63,.073,.074);});
      gs.forEach((g,i)=>track(g,(m,t)=>m.rotation.y=.68*sin(t*2+i*1.2)));ringMotion();},
    conveyor(){rail();for(const x of [-.62,0,.62])set(x,.14,0,p=>p.cup(ink,0,0,0,.10,.10,.60).rotateX(Math.PI/2));
      const gs=trio(stack);gs.forEach((g,i)=>track(g,(m,t)=>m.position.x=-.74+1.48*cycle(t*.27+i/3)));},
    barrels(){const gs=trio((p,i)=>{p.cup(wood,0,.21,0,.20,.20,.37).rotateX(Math.PI/2);
      for(const z of [-.13,.13])p.hoop(brass,0,.21,z,.198,.022);});roundTrip(gs);},
    mist(){cases.sprout();waterDemo('droplets');},
    solar(){const oven=spec.id==='solar-oven-picnic';
      if(oven)stage(p=>{
        p.box(ink,0,.18,0,.67,.32,.58);p.box(brass,0,.348,0,.59,.04,.51);
        p.cup(wood,0,.384,0,.18,.18,.042);p.ball(soft,0,.431,0,.127,.053,.12);
      });
      for(const d of [-1,1]){
      stage(p=>{p.cup(base,d*.48,.18,0,.057,.068,.36);p.cup(c,d*.48,.055,0,.19,.2,.11);});
      const g=set(d*.48,.39,0,p=>{p.box(soft,0,0,0,.87,.083,.64);
        for(let i=0;i<4;i++)for(let j=0;j<3;j++)p.box(oven?(i%2?cream:'#d7ddd4'):(i%2?blue:ink),-.31+i*.205,.052,-.21+j*.205,.185,.031,.184);});
      track(g,(m,t)=>{m.rotation.x=.43+.24*sin(t*.9);m.rotation.y=oven?d*(.40+.31*wave(t)):.47*sin(t*.85+d*.2);});
    }},
    cycle(){const g=stage(p=>{for(const x of [-.32,.32]){p.hoop(ink,x,.23,0,.22,.037);p.hoop(soft,x,.23,.024,.164,.015);}
      for(const [b,d] of [[[-.32,.24,0],[-.10,.50,0]],[[-.10,.50,0],[.20,.48,0]],[[.20,.48,0],[.32,.24,0]],[[.17,.49,0],[0,.26,0]],[[0,.26,0],[-.32,.24,0]]])p.beam(c,b,d,.035);
      p.box(a,-.10,.53,0,.17,.048,.12);p.box(ink,.24,.58,0,.13,.035,.20);});
      track(g,(m,t)=>{m.position.x=.66*cos(t);m.position.z=.42*sin(t);m.rotation.y=-t;});},
    weather(){cases.windsock();const g=set(0,1.95,0,p=>{for(let i=0;i<3;i++){const q=i*tau/3,x=.29*cos(q),z=.29*sin(q);
      p.beam(ink,[0,0,0],[x,0,z],.022);p.ball(c,x,.02,z,.083,.061,.072);}});spin(g,3);},
    electric(){let ambulance=spec.sector==='healthcare';const g=stage(p=>vehicle(p,ambulance?'clinic':'van'));
      track(g,(m,t)=>{m.position.x=.62*sin(t*.82);m.rotation.y=.09*sin(t*1.6);});},
    sorting(){stage(p=>{for(const [i,x] of [-.45,0,.45].entries()){
      p.box([a,c,blue][i],x,.17,-.18,.37,.32,.37);p.box(ink,x,.332,-.18,.25,.03,.22);}});
      const gs=trio((p,i)=>p.box([a,c,blue][i],0,.44,0,.17,.121,.15),.45);
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.z=.31-.49*wave(t*1.7-i);m.position.y=y+.27*sin(t*1.7-i);m.rotation.x=t*1.42;}));},
    fountain(){waterDemo('fountain');},
    traffic(){stage(p=>{p.box(ink,0,.06,0,1.55,.10,.77);for(let i=0;i<5;i++)p.box(cream,-.52+i*.26,.12,0,.12,.024,.7);
      p.cup(base,.51,.43,-.33,.034,.051,.69);p.box(ink,.51,.94,-.33,.23,.48,.16);});
      const gs=[a,soft,'#aada88'].map((col,i)=>set(.51,1.09-i*.145,-.235,p=>p.ball(col,0,0,0,.058,.058,.037)));
      gs.forEach((g,i)=>track(g,(m,t)=>m.scale.setScalar(Math.floor(t*1.30)%3===i?1.28:.60)));},
    sign(){stage(p=>p.box(ink,0,.55,0,1.15,.72,.17));
      const g=set(0,.53,.10,p=>{p.hoop(c,0,0,0,.25,.045);p.ball(a,-.094,.07,.032,.035);p.ball(a,.094,.07,.032,.035);
      p.beam(soft,[-.105,-.045,.034],[-.04,-.11,.034],.018);p.beam(soft,[-.04,-.11,.034],[.054,-.106,.034],.018);
      p.beam(soft,[.054,-.106,.034],[.108,-.041,.034],.018);});track(g,(m,t)=>m.scale.setScalar(.89+.11*wave(t*2.2)));},
    capsule(){
      const timeCapsule=spec.id==='community-time-capsule', docking=spec.id==='docking-practice';
      if(timeCapsule){
        stage(p=>{p.cup(brass,0,.15,0,.26,.26,.29);p.cup(ink,0,.304,0,.20,.20,.027);
          p.cup(cream,0,.37,0,.072,.072,.31).rotateZ(-.68);p.hoop(a,.03,.387,0,.072,.028);});
        const lid=set(0,.32,0,p=>p.cup(wood,0,.055,0,.26,.27,.11));
        track(lid,(m,t)=>{m.position.y=y+.38+.37*wave(t);m.rotation.z=.56*wave(t);});
      }else if(docking){
        for(const d of [-1,1]){
          const g=set(d*.56,.23,0,p=>pod(p,false));
          track(g,(m,t)=>{m.rotation.y=d<0?Math.PI:0;m.position.x=d*(.47+.29*wave(t));});
        }
      }else{
        rail();const g=stage(p=>pod(p,false));
        track(g,(m,t)=>{m.position.x=.62*sin(t);m.position.y=y+.14+.23*wave(t);m.rotation.y=.33*sin(t);});
      }
    },
    rover(){const g=stage(p=>vehicle(p,'rover'));track(g,(m,t)=>{m.position.x=.53*sin(t*1.11);m.position.z=.54*cos(t*1.11);m.rotation.y=t*1.11+.3;});},
    orbit(){const meal=spec.id==='gravity-kitchen';stage(p=>{p.cup(base,0,.12,0,.32,.32,.24);p.beam(base,[0,.13,0],[0,.77,0],.043);
      p.ball(meal?cream:c,0,.88,0,.26,meal?.056:.215,.24);p.hoop(cream,0,.90,0,.44,.030,true).rotation.y=.48;});
      orbitItems(3,(p,i)=>{
        if(meal){p.ball(brass,0,-.025,0,.124,.038,.092);p.ball(leaf,.008,.011,0,.10,.026,.079);p.ball(a,0,.036,0,.086,.021,.076);}
        else p.ball([a,soft,blue][i],0,0,0,.104);
      },.61,.91);},
    shields(){for(const d of [-1,1]){const g=set(d*.29,.38,0,p=>{
      p.ball(c,0,.17,0,.29,.40,.105);p.hoop(soft,0,.17,.067,.197,.028);});
      track(g,(m,t)=>{m.position.x=d*(.26+.27*wave(t));m.rotation.y=d*.61*wave(t);});}
      orbitItems(7,(p,i)=>p.ball(soft,0,0,0,.045),.70,.71);},
    aurora(){const gs=[];
      for(let i=0;i<12;i++)gs.push(set((i-5.5)*.15,1.40,0,p=>{
        const col=[c,'#91c5e0','#a1d398',blue][i%4];sail(p,col,0,0,0,.094,.29);}));
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.z=.24*sin(t*1.3+i*.49);m.position.y=y+1.70+.29*cos(t+i*.44);m.rotation.y=.50*cos(t+i*.36);}));},
    hover(){const g=stage(p=>pod(p,true));
      stage(p=>p.hoop(water,0,.02,0,.64,.023,true));
      track(g,(m,t)=>{m.position.set(.48*sin(t),y+.38+.12*cos(2*t),.43*cos(t));m.rotation.y=t;});},
    dome(){const gs=trio((p,i)=>plant(p,i,'dome'));rise(gs,.18);},
    constellation(){const gs=Array.from({length:7},(_,i)=>set(0,0,0,p=>star(p,[soft,c,cream][i%3],.12)));
      gs.forEach((g,i)=>track(g,(m,t)=>{const x=(i-3)*.23;m.position.set(x,y+1.2+.44*sin(i*.82)+.13*sin(t+i*.42),.23*cos(t+i*1.9));m.rotation.z=.33*sin(t+i);}));},
    comet(){const g=stage(p=>{p.ball(cream,.31,0,0,.132);for(let i=0;i<5;i++)p.ball(i%2?soft:water,.17-i*.16,0,0,.124-i*.019,.084-i*.009,.071);});
      track(g,(m,t)=>{const f=cycle(t*.32);m.position.set(-.98+1.97*f,y+1.6-.38*f,.38*sin(f*tau));m.rotation.z=-.26;});},
    dish(){stage(p=>{p.cup(base,0,.22,0,.12,.17,.44);p.hoop(c,0,.046,0,.38,.033,true);});
      const g=set(0,.61,0,p=>{p.ball(cream,0,0,0,.47,.13,.43);p.hoop(c,0,.05,0,.446,.034,true);
      p.beam(ink,[0,.02,0],[0,.47,0],.032);p.ball(a,0,.47,0,.075);});track(g,(m,t)=>{m.rotation.x=.72;m.rotation.y=t*1.3;});ringMotion();},
    crater(){stage(p=>{p.cup(wood,0,.10,0,.57,.50,.20);p.cup(soft,0,.218,0,.53,.52,.039);
      for(let i=0;i<3;i++)p.hoop(base,-.31+i*.26,.242,i%2?.17:-.13,.088+i*.029,.025,true);});
      const g=set(.15,0,-.13,p=>p.ball(ink,0,.085,0,.083));track(g,(m,t)=>m.position.y=y+.25+.96*(1-cycle(t*.69))**1.65);},
    boots(){for(const d of [-1,1]){
      const g=set(d*.31,.07,0,p=>{p.box(base,0,.085,.055,.38,.145,.53);p.ball(c,0,.20,.18,.183,.14,.153);
        p.cup(soft,0,.25,-.044,.16,.15,.255);p.hoop(cream,0,.36,-.04,.15,.028,true);});
      track(g,(m,t)=>{m.position.y=y+.04+.53*wave(t*2.3+d*1.61)**2;m.rotation.x=.23*sin(t*2.3+d*1.61);});
    }},
    droplets(){waterDemo('droplets');},
    sail(){stage(p=>{p.cup(base,0,.16,0,.10,.14,.31);p.beam(wood,[0,.23,0],[0,1.92,0],.039);});
      const g=set(0,1.30,0,p=>{for(const d of [-1,1]){
        p.face(d>0?cream:soft,[0,.65,0],[d*.92,0,.07],[0,-.59,0]);
        p.beam(ink,[0,.65,0],[d*.92,0,.07],.018);p.beam(ink,[d*.92,0,.07],[0,-.59,0],.018);}});
      track(g,(m,t)=>{m.scale.x=.31+.69*wave(t*.93);m.rotation.y=.6*sin(t*.81);});},
    crystals(){const gs=trio((p,i)=>{p.box(ink,0,.07,0,.36,.14,.31);p.cup([c,blue,soft][i],0,.33,0,.088,.138,.41,5);p.cup(cream,0,.60,0,.009,.088,.152,5);});
      gs.forEach((g,i)=>track(g,(m,t)=>{m.position.y=y+.26*wave(t+i);m.rotation.y=t*.98;}));},
  };
  function frameColor(){return spec.era==='industrial'?ink:base;}
  function kiteTube(p,col,x,r1,r2){p.cup(col,x,0,0,r2,r1,.166,11).rotateZ(-Math.PI/2);}
  function roundTrip(gs,bob=false){
    gs.forEach((g,i)=>track(g,(m,t)=>{
      const phase=t*1.8+i*1.15;
      m.position.x=(i-1)*.50+.16*sin(phase);m.position.z=.43*cos(phase);
      if(bob){m.position.y=y+.10*wave(phase*2);m.rotation.y=phase;}
      else m.rotation.x=phase*1.87;
    }));
  }
  function ringMotion(){
    for(const [i,r] of [.23,.37].entries()){
      const g=set(0,.108,0,p=>p.hoop(i?c:soft,0,0,0,r,.018,true));
      track(g,(m,t)=>m.scale.setScalar(.57+.73*wave(t*2-i*1.21)));
    }
  }
  function orbitItems(count,build,r,h,tall=false){
    for(let i=0;i<count;i++){
      const g=set(0,h,0,p=>build(p,i));
      track(g,(m,t)=>{const f=t*1.56+i*tau/count;
        m.position.set(r*cos(f),y+h+(tall?.45:.18)*cos(f*.91+i),.58*r*sin(f*1.05));
        m.rotation.y=f;
      });
    }
  }
  function waterDemo(variant){
    stage(p=>{p.cup(variant==='fountain'?c:blue,0,.057,0,.64,.67,.11,14);
      if(variant==='fountain')for(let i=0;i<7;i++)p.cup(i%2?cream:soft,.53*cos(i*tau/7),.139,.53*sin(i*tau/7),.06,.06,.012,6);
      p.cup(water,0,.121,0,.59,.59,.032,14);});
    ringMotion();
    if(variant==='water'&&spec.era==='shared')return;
    for(let i=0;i<6;i++){
      const g=set(0,.2,0,p=>p.ball(i%2?water:'#c5e8ed',0,0,0,i%2?.068:.102,.137,.068));
      track(g,(m,t)=>{const angle=t*.94+i*tau/6;
        m.position.set(.37*cos(angle),y+.19+(variant==='fountain'?1.04:.67)*wave(t*3+i*1.62),.37*sin(angle));});
    }
  }
  function boil(kettle){
    stage(p=>{p.cup(kettle?wood:base,0,.27,0,.37,.29,.52);
      p.cup(brass,0,.54,0,.245,.382,.095);p.cup(soft,0,.624,0,.099,.105,.093);
      p.beam(ink,[.24,.20,0],[.57,.49,0],.059);});
    for(let i=0;i<5;i++){
      const g=set(.54,.59,0,p=>p.ball('#e4e0ca',0,0,0,.11,.083,.084));
      track(g,(m,t)=>{const f=cycle(t*.47+i*.2);
        m.position.set(.50+.32*f,y+.54+1.22*f,.11*sin(t+i));
        m.scale.setScalar(.23+1.09*sin(Math.PI*f));});
    }
  }
  function stamp(seal){
    stage(p=>{for(const x of [-.41,0,.41]){p.box(cream,x,.04,0,.31,.06,.26);p.cup(seal?a:soft,x,.09,0,.073,.076,.033,8);}});
    const gs=trio((p,i)=>{p.cup(wood,0,.14,0,.041,.039,.27);p.cup(i%2?c:brass,0,.044,0,.095,.096,.082);p.ball(a,0,.29,0,.058);},.41);
    gs.forEach((g,i)=>track(g,(m,t)=>m.position.y=y+.10+.55*wave(t*2.12-i*1.3)));
  }
  function turbine(industrial){
    stage(p=>{p.cup(base,0,.63,0,.057,.093,1.25);p.cup(soft,0,.12,0,.19,.22,.24);});
    const g=set(0,1.23,.12,p=>{
      p.ball(industrial?brass:wood,0,0,0,.13);
      for(let i=0;i<(industrial?3:4);i++){
        const q=i*tau/(industrial?3:4);
        const blade=p.box(i%2?c:cream,.31*cos(q),.31*sin(q),0,.54,industrial?.13:.22,.052);blade.rotation.z=q;
        p.ball(soft,.54*cos(q),.54*sin(q),.017,.066);
      }});
    track(g,(m,t)=>m.rotation.z=t*(industrial?3.11:1.21));
  }
  function wheelShow(){
    stage(p=>{for(const z of [-.18,.22])p.cup(wood,0,.36,z,.057,.088,.71);});
    const g=set(0,.68,0,p=>{
      p.hoop(brass,0,0,0,.54,.078);p.ball(base,0,0,0,.134);
      for(let i=0;i<8;i++){
        const q=i*tau/8,x=.51*cos(q),h=.51*sin(q);
        p.beam(i%2?c:wood,[0,0,0],[x,h,0],.035);p.box(soft,x,h,0,.17,.087,.22).rotation.z=q;
      }});
    track(g,(m,t)=>m.rotation.z=-t*1.96);
  }
  function vehicle(p,type){
    const sci=type==='rover', train=type==='train', color=type==='clinic'?'#faf0d0':c;
    p.box(color,0,.24,0,.68,.22,.51);
    p.box(type==='clinic'?a:soft,0,.29,.271,.62,.091,.024);
    p.box(type==='clinic'?a:color,train?.20:-.12,.46,0,.31,.30,.51);
    p.box(ink,train?.18:-.14,.497,.268,.18,.107,.025);
    p.ball(gold,.335,.28,.17,.057);p.ball(a,-.342,.29,.166,.042);
    for(const x of sci?[-.28,0,.28]:[-.25,.25])for(const d of [-1,1]){
      disk(p,ink,x,.136,d*.262,.122,.092);disk(p,soft,x,.136,d*.31,.048,.024);
    }
    if(sci){
      p.beam(ink,[-.04,.41,0],[-.04,.76,0],.039);
      p.box(cream,.027,.78,0,.22,.11,.19);p.ball(blue,.11,.78,.041,.045);
    }
    if(train){
      p.cup(wood,-.23,.48,0,.068,.087,.24);
      p.cup(brass,-.23,.58,0,.101,.073,.08);
    }
  }
  function pod(p,hover){
    const d=hover?.46:.40;
    p.ball(base,0,.18,0,d,.18,.28);p.ball(cream,0,.29,0,d+.02,.15,.252);
    p.ball(c,.11,.40,0,.23,.116,.221);
    p.box(a,-.18,.27,.241,.144,.084,.041);
    for(const x of [-.25,.25])p.ball(hover?water:gold,x,.118,.228,.064,.034,.054);
  }
  function star(p,col,r){
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*tau/10,b=a+tau/10,R=i%2?r*.48:r,S=i%2?r:r*.48;
      p.face(col,[0,0,.04],[R*cos(a),R*sin(a),0],[S*cos(b),S*sin(b),0]);
    }
  }
  cases[kind]();
  return t=>moves.forEach(move=>move(t));
}

export function createTownShowVisual(scene,event,elevation,actor,markMoment=false){
  const spec=townShows[event.id],palette=palettes[event.era], root=new THREE.Group();
  const floor=elevation(event.x,event.z)+.035;
  root.name='Alderbrook event: '+spec.name;
  root.position.set(event.x,floor,event.z);scene.add(root);
  const [c,a,,,frame]=palette;
  part(root,[0,0,0],p=>backdrop(p,spec.scene,c,a,frame));
  const animate=propKit(root,spec,palette);
  const sign=markMoment?part(root,[0,2.42,0],p=>{
    for(const d of [-1,1]){p.face(ink,[0,.24,0],[-.14*d,0,0],[0,-.23,0]);
      p.face(gold,[0,.19,.012],[-.106*d,0,.012],[0,-.178,.012]);}
  }):null;
  const actors=spec.prop==='cloud'||spec.prop==='fireflies'||spec.prop==='mushrooms'?[]:
    [actor(0,{...spec,era:event.era}),actor(1,{...spec,era:event.era})];
  return {
    draw(age,reduced,onScreen){
      root.visible=onScreen;
      for(const visitor of actors)visitor.visible(onScreen);
      if(!onScreen)return;
      const reveal=reduced?1:smoothstep(age,0,1.10)*(1-smoothstep(age,showDuration-1.05,showDuration));
      root.scale.setScalar(Math.max(.01,reveal));
      if(sign){sign.visible=age<7;sign.position.y=2.42+(reduced?0:.11*sin(age*2));}
      animate((reduced?6.25:age)*.93+(spec.index%5)*.11);
      for(const [i,visitor] of actors.entries()){
        const d=i?1:-1, track=spec.scene==='parade';
        const x=event.x+d*(track?1.26:1.13)+(track&&!reduced?.22*sin(age*2+i*2):0);
        const z=event.z+(i?.48:.62)+(track&&!reduced?.38*cos(age*2+i*2):0);
        visitor.draw(x,elevation(x,z)+.023,z,Math.atan2(event.x-x,event.z-z),age,reduced,reveal>.45);
      }
    },
    dispose(){
      actors.forEach(visitor=>visitor.dispose());
      root.removeFromParent();
      root.traverse(m=>{if(m.userData.ownsGeometry)m.geometry.dispose();if(m.userData.ownsMaterial)m.material.dispose();});
    },
  };
}
