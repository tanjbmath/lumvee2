import { duckQuack } from './duck-quack.js';
import {landmarkSoundNames,landmarkSoundSamples} from './landmark-sounds.js';

// Deterministic one-shots. No loops or network fetches.
const sounds=Object.freeze({
  chop:[.16,175,530,25,.48,.5],
  mine:[.18,520,1340,23,.59,.26],
  hammer:[.13,245,720,33,.39,.54],
  till:[.17,104,268,24,.72,.24],
  water:[.37,0,0,7.5,.70,.18],
  saw:[.15,0,0,15,.57,.28],
  paving:[.15,141,398,29,.58,.38],
  crate:[.18,108,302,26,.55,.18],
  wagon:[.36,454,878,9,.19,.42],
  train:[.38,370,494,8,.10,.30],
  duck:null, // Embedded recorded one-shot; see duck-quack.js.
  gift:[.42,784,1319,8,.18,.50],
  kite:[.38,0,0,6,.98,.26],
  pollinator:[.38,132,262,9,.18,.24],
  prism:[.41,740,1245,9,.13,.44],
});
export const soundNames=Object.freeze([...Object.keys(sounds),...landmarkSoundNames]);
export function soundSamples(kind,rate=22050){
  if(!Object.hasOwn(sounds,kind))return landmarkSoundSamples(kind,rate);
  if(kind==='duck')return duckQuack(rate);
  const [length,body,accent,decay,grit,damping]=sounds[kind];
  const samples=new Float32Array(Math.round(length*rate));
  let rng=0x5c011+soundNames.indexOf(kind)*433, low=0, slow=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate;
    rng=(Math.imul(rng,1664525)+1013904223)>>>0;
    const raw=rng/2147483648-1;
    low+=(raw-low)*damping;
    slow+=(low-slow)*.095;
    const air=kind==='water'?(low-slow)*(.73+.27*Math.sin(t*100)):kind==='saw'?
      (low-slow)*(.75+.25*Math.sin(t*219)):low;
    const edge=2*Math.PI*t;
    let tone=body?(Math.sin(body*edge)*.67+Math.sin(accent*edge)*.30*Math.exp(-t*18)):0;
    let shape=1;
    if(kind==='gift'||kind==='prism'){
      const hop=kind==='gift'?.092:.13, q=t-hop;
      tone=.38*Math.sin(body*edge)*Math.exp(-14*t)+(q>0?
        .54*Math.min(1,q/.008)*Math.sin(accent*2*Math.PI*q)*Math.exp(-12*q):0);
    }else if(kind==='train'){
      shape=Math.min(1,t/.045)*(.72+.28*Math.sin(t*22));
    }else if(kind==='kite'){
      shape=Math.min(1,t/.09)*(.64+.36*Math.sin(t*49)**2);
    }else if(kind==='pollinator'){
      shape=Math.min(1,t/.08)*(.53+.47*Math.sin(t*43)**2);
    }
    const rise=Math.min(1,t/(kind==='water'?.034:kind==='saw'?.015:.003));
    const tail=Math.min(1,(length-t)/.02);
    samples[i]=(air*grit+tone*(1-grit))*shape*rise*tail*Math.exp(-decay*t);
  }
  return samples;
}

export function screenSound(x,y,span){
  if(![x,y,span].every(Number.isFinite)||Math.abs(x)>1||Math.abs(y)>1)return null;
  return {volume:(1-.52*Math.max(Math.abs(x),Math.abs(y)))*
    Math.max(.25,Math.min(1,(68-span)/32)),pan:x*.72};
}

// A moment can sound once, inside a limited window. If the camera or
// mixer refuses it, retry while the moment is still playing nearby.
export function createMomentCue(){
  let played=null;
  return (id,age,window,play)=>{
    if(id==null||id===played||!Number.isFinite(age)||age<0||age>=window)return false;
    if(!play())return false;
    played=id;
    return true;
  };
}

export function createWorldSounds(getContext,enabled){
  const buffers=new Map(), voices=new Set(), recent=new Map(), scoped=new Map();
  let context,last=-Infinity;
  function play(kind,{volume=1,pan=0,tag}={}){
    if(!enabled()||!soundNames.includes(kind)||!Number.isFinite(volume)||volume<=0)return false;
    const next=getContext();
    if(!next||next.state!=='running')return false;
    if(context!==next){stop();buffers.clear();recent.clear();last=-Infinity;context=next;}
    const now=context.currentTime;
    if(tag!=null&&scoped.has(tag))return false;
    if(voices.size>=3||now-last<.095||now-(recent.get(kind)??-Infinity)<(kind==='saw'?.31:.24))return false;
    if(!buffers.has(kind)){
      const rate=22050,samples=soundSamples(kind,rate);
      const buffer=context.createBuffer(1,samples.length,rate);
      buffer.getChannelData(0).set(samples);
      buffers.set(kind,buffer);
    }
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffers.get(kind);
    gain.gain.value=.30*Math.min(1,volume);
    source.connect(gain);
    let panner;
    if(typeof context.createStereoPanner==='function'){
      panner=context.createStereoPanner();
      panner.pan.value=Number.isFinite(pan)?Math.max(-1,Math.min(1,pan)):0;
      gain.connect(panner).connect(context.destination);
    }else gain.connect(context.destination);
    source.onended=()=>{
      voices.delete(source);
      if(scoped.get(tag)?.source===source)scoped.delete(tag);
    };
    if(tag!=null)scoped.set(tag,{source,gain,panner});
    voices.add(source);last=now;recent.set(kind,now);source.start();
    return true;
  }
  function track(tag,mix){
    const entry=scoped.get(tag);
    if(!entry)return;
    const {source,gain,panner}=entry;
    const now=context.currentTime;
    if(!mix||!enabled()){
      scoped.delete(tag);voices.delete(source);
      if(typeof gain.gain.setTargetAtTime==='function'){
        gain.gain.setTargetAtTime(0,now,.018);
        source.stop(now+.07);
      }else source.stop();
      return;
    }
    const tune=(param,value)=>{
      if(!param)return;
      if(typeof param.setTargetAtTime==='function')param.setTargetAtTime(value,now,.055);
      else param.value=value;
    };
    tune(gain.gain,.30*Math.min(1,mix.volume));
    tune(panner?.pan,mix.pan);
  }
  function stop(){
    for(const voice of voices)voice.stop();
    voices.clear();scoped.clear();
  }
  return {play,stop,track};
}
