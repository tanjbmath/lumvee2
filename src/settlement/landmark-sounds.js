// Original short effects, not background music. A wooden pipe's airy onset
// and bell bronze's inharmonic decay have different envelopes and timbres.
const tau=2*Math.PI;
export const landmarkSoundNames=['organPuff','doorbellKnock'];
const pipes=[
  // onset, sustain, frequency, breath pressure
  [.08,.74,261.63,.48], [.23,.75,392,.25],
  [.91,.71,293.66,.52], [1.07,.65,440,.25],
  [1.71,.84,261.63,.58], [1.79,.68,329.63,.24], [1.92,.64,392,.20],
];

function organ(rate){
  const samples=new Float32Array(Math.round(2.82*rate));
  let rng=0xace71,low=0,slow=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    low+=(rng/2147483648-1-low)*.21;
    slow+=(low-slow)*.09;
    const breath=low-slow;
    let sum=0;
    for(const [start,length,pitch,level] of pipes){
      const q=t-start;
      if(q<=0||q>=length+.18)continue;
      const rise=Math.min(1,q/.105),fade=Math.max(0,1-Math.max(0,q-length)/.18);
      const P=tau*q*pitch+.13*Math.sin(tau*q*4.1)+.06*Math.exp(-q*22)*Math.sin(tau*q*29);
      const tone=.64*Math.sin(P)+.12*Math.sin(2*P+.37)+.095*Math.sin(3*P)+.026*Math.sin(5*P);
      const pressure=.84+.08*Math.sin(tau*q*2.6)+.05*Math.sin(tau*t*4.9);
      sum+=level*(tone*pressure+.16*breath*(.43+.57*Math.exp(-q*17)))*rise*rise*fade*fade;
    }
    samples[i]=sum*.74;
  }
  return samples;
}

function doorbell(rate){
  const duration=1.82,samples=new Float32Array(Math.round(duration*rate));
  const parts=[[287,.32,3.4],[574,.18,4.6],[686,.175,5.1],[818,.15,7.4],[1134,.13,11],[1725,.064,16]];
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    const y=parts.reduce((sum,[hz,a,d])=>sum+a*Math.sin(hz*tau*t)*Math.exp(-d*t),0);
    samples[i]=y*Math.min(1,t/.008)*Math.max(0,Math.min(1,(duration-t)/.16))*.62;
  }
  return samples;
}

export function landmarkSoundSamples(kind,rate){
  if(kind==='organPuff')return organ(rate);
  if(kind==='doorbellKnock')return doorbell(rate);
  return null;
}

// The instrument is heard up close by its visible landmark, not across town.
export function landmarkSoundMix(x,y,span){
  if(![x,y,span].every(Number.isFinite))return null;
  const edge=Math.max(Math.abs(x),Math.abs(y));
  if(edge>=.92||span>=33)return null;
  return {volume:.63*Math.min(1,(.92-edge)/.29)*Math.min(1,(33-span)/11),pan:x*.7};
}

// Private, display-only clock. Approaching a landmark triggers a little show
// after a brief dwell. A cooldown prevents retriggering by panning back/forth.
export function createLandmarkPerformance(interval,delay=.48){
  let cooldown=0,dwell=0,age=Infinity,played=false;
  return (dt,near,{start,play})=>{
    if(!(dt>0))return;
    cooldown=Math.max(0,cooldown-dt);
    if(!near){dwell=0;age=Infinity;return;}
    dwell+=dt;age+=dt;
    if(cooldown===0&&dwell>=delay){
      cooldown=interval;age=0;played=false;
      start();
    }
    if(age<.44&&!played)played=play();
  };
}
