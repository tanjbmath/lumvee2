import test from 'node:test';
import assert from 'node:assert/strict';
import {createMomentCue,createWorldSounds,screenSound,soundNames,soundSamples} from '../src/settlement/world-sounds.js';

test('all world cues are deterministic, short, bounded one-shots',()=>{
  const waveforms=soundNames.map(kind=>{
    const samples=soundSamples(kind);
    assert.ok(samples.length<10000,kind);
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
