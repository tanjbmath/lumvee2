import test from 'node:test';
import assert from 'node:assert/strict';
import {createLandmarkPerformance,landmarkSoundMix,landmarkSoundNames} from '../src/settlement/landmark-sounds.js';
import {createMomentCue,createWorldSounds,screenSound,soundNames,soundSamples} from '../src/settlement/world-sounds.js';

test('all world cues are deterministic, short, bounded one-shots',()=>{
  const waveforms=soundNames.map(kind=>{
    const samples=soundSamples(kind);
    assert.ok(samples.length<(landmarkSoundNames.includes(kind)?64000:10000),kind);
    assert.equal(Math.abs(samples[0]),0,kind);
    assert.ok(Math.max(...samples)>.04 && Math.min(...samples)>-1 && Math.max(...samples)<1,kind);
    assert.ok(Math.abs(samples.at(-1))<.001,kind);
    assert.deepEqual(samples,soundSamples(kind));
    return samples.subarray(1,200).join();
  });
  assert.equal(new Set(waveforms).size,soundNames.length);
  assert.equal(soundSamples('constructor'),null);
});

test('offscreen sounds are silent, distant ones quieter, and pan follows the activity',()=>{
  assert.equal(screenSound(1.01,0,30),null);
  assert.equal(screenSound(0,-1.1,30),null);
  const near=screenSound(0,0,30);
  assert.equal(near.pan,0);
  assert.ok(screenSound(-.4,0,45).pan<0 && screenSound(.4,0,45).pan>0);
  assert.ok(screenSound(.4,0,68).volume<near.volume);
});

test('mute, browser gesture, crowd limits, and control stop are respected',()=>{
  const param=()=>({connect:()=>param()});
  const voices=[];
  const audio={
    state:'suspended',currentTime:0,destination:{},
    createBuffer:(_,len)=>({getChannelData:()=>new Float32Array(len)}),
    createBufferSource:()=>{const voice={...param(),start(){this.started=true;},stop(){this.stopped=true;this.onended?.();}};voices.push(voice);return voice;},
    createGain:()=>({...param(),gain:{}}),createStereoPanner:()=>({...param(),pan:{}}),
  };
  let permitted=false;
  const mixer=createWorldSounds(()=>audio,()=>permitted);
  assert.equal(mixer.play('chop'),false);
  permitted=true;
  assert.equal(mixer.play('chop'),false);
  assert.equal(voices.length,0);
  audio.state='running';
  assert.equal(mixer.play('chop'),true);
  assert.equal(mixer.play('mine'),false,'same-frame hits must not stack');
  audio.currentTime=.11;
  assert.equal(mixer.play('chop'),false,'same sound needs space');
  assert.equal(mixer.play('water'),true);
  audio.currentTime=.23;
  assert.equal(mixer.play('saw'),true);
  audio.currentTime=1;
  assert.equal(mixer.play('paving'),false,'at most three active voices');
  permitted=false;
  mixer.stop();
  assert.ok(voices.every(voice=>voice.stopped));
  assert.equal(mixer.play('mine'),false);
});

test('a town event or freight arrival plays once, and can retry only within its cue window',()=>{
  const cue=createMomentCue(), first={}, next={};
  let attempts=0;
  const tryPlay=()=>{attempts++;return attempts>1;};
  assert.equal(cue(first,-.2,.75,tryPlay),false);
  assert.equal(cue(first,.03,.75,tryPlay),false,'offscreen or rate-limited cue may retry');
  assert.equal(cue(first,.35,.75,tryPlay),true);
  assert.equal(cue(first,.5,.75,tryPlay),false,'no repeat for the same wagon or event');
  assert.equal(cue(next,.8,.75,tryPlay),false,'never play a late cue');
  assert.equal(cue(next,.1,.75,tryPlay),true);
  assert.equal(attempts,3);
});

test('duck sample stays short and keeps its duration when resampled',()=>{
  const normal=soundSamples('duck',22050), high=soundSamples('duck',48000);
  assert.ok(normal.length/22050>.35 && normal.length/22050<.42);
  assert.ok(Math.abs(normal.length/22050-high.length/48000)<.0001);
  assert.ok(Math.max(...high)<.6 && Math.min(...high)>-.6);
});

test('landmark notes are close, quiet, and localized',()=>{
  const center=landmarkSoundMix(0,0,22);
  assert.equal(center.pan,0);
  assert.ok(center.volume>0&&center.volume<1);
  assert.ok(landmarkSoundMix(-.56,.26,29).volume<center.volume);
  assert.ok(landmarkSoundMix(-.56,.26,29).pan<0);
  assert.equal(landmarkSoundMix(0,0,33),null);
  assert.equal(landmarkSoundMix(.95,0,24),null);
});

test('a landmark performance waits for an active nearby visit, then respects cooldown',()=>{
  const performance=createLandmarkPerformance(26);
  let starts=0, attempts=0, plays=0;
  const actions={start:()=>starts++,play:()=>{attempts++;if(attempts===1)return false;plays++;return true;}};
  performance(100,false,actions);
  performance(0,true,actions);
  performance(.32,true,actions);
  assert.equal(starts,0);
  performance(.17,true,actions);
  assert.equal(starts,1);assert.equal(attempts,1);
  performance(.10,true,actions);
  assert.equal(attempts,2);assert.equal(plays,1);
  performance(.25,true,actions);
  performance(0,true,actions);
  assert.equal(attempts,2,'paused frames and played phrases do not retrigger');
  performance(5,false,actions);performance(.55,true,actions);
  assert.equal(starts,1,'panning away and back cannot spam the instrument');
  performance(22,false,actions);
  performance(.5,true,actions);
  assert.equal(starts,2);assert.equal(plays,2);
});

test('an instrument voice changes level with the camera and stops when the landmark leaves view',()=>{
  const voices=[],gains=[],pans=[];
  const node=()=>({connect:()=>node()});
  const context={
    state:'running',currentTime:0,destination:{},
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    createBufferSource:()=>{const voice={...node(),start(){},stop(){this.stopped=true;this.onended();}};voices.push(voice);return voice;},
    createGain:()=>{const gain={...node(),gain:{value:0}};gains.push(gain);return gain;},
    createStereoPanner:()=>{const panner={...node(),pan:{value:0}};pans.push(panner);return panner;},
  };
  const world=createWorldSounds(()=>context,()=>true);
  const tag='store-bellowsOrgan';
  assert.equal(world.play('organPuff',{volume:.5,pan:0,tag}),true);
  assert.equal(world.play('organPuff',{volume:.5,pan:0,tag}),false);
  world.track(tag,{volume:.2,pan:-.4});
  assert.equal(gains[0].gain.value,.06);
  assert.equal(pans[0].pan.value,-.4);
  world.track(tag,null);
  assert.ok(voices[0].stopped);
});
