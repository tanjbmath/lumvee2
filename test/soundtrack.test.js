import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundtrack,soundtrackEra} from '../src/settlement/soundtrack.js';

function harness(era='forest', initial) {
  const srcs = [], tasks = new Map(), event = {};
  let created = 0, i = 0;
  const memory = {value:initial, getItem(){return this.value},setItem(key,value){this.value=value}};
  const audio = {
    paused:true,currentTime:12,
    play(){this.paused=false;return Promise.resolve()},
    pause(){this.paused=true},
    addEventListener(type, fn){event[type]=fn},
    set src(s){srcs.push(s);this.currentTime=0},
  };
  const player=createSoundtrack({getEra:()=>era,storage:memory,createAudio:()=>{created++;return audio},
    schedule(fn,millis){assert.equal(millis,10_000);tasks.set(++i,fn);return i;},cancel(id){tasks.delete(id)}});
  return {player, audio, srcs, tasks, memory, get created(){return created;}, setEra(x){era=x;},
    end(){audio.paused=true;event.ended()}, fail(){audio.paused=true;event.error()},
    next(){const [entry]=tasks;assert.ok(entry);tasks.delete(entry[0]);entry[1]();}};
}

test('chooses latest completed district era including stored sites, never queued projects',()=>{
  assert.equal(soundtrackEra({buildings:[{era:'medieval'},{era:'unknown'}],jobs:[{pose:{era:'space'}}]}),'medieval');
  assert.equal(soundtrackEra({buildings:[{era:'industrial'}],storedBuildings:[{era:'modern'}]}),'modern');
  assert.equal(soundtrackEra({buildings:[{},{}]}),'forest');
});
test('uses each era and the shared track in turn, without allocating audio until opted in',()=>{
  for(const e of ['forest','medieval','industrial','modern','space']){
    const h=harness(e);
    h.player.gesture();assert.equal(h.created,0);
    h.player.setEnabled(true);assert.equal(h.created,1);assert.equal(h.audio.preload,'none');
    h.end();assert.equal(h.srcs.length,1);h.next();
    h.end();h.next();
    assert.deepEqual(h.srcs,[`./music/${e}.m4a`,'./music/shared.m4a',`./music/${e}.m4a`]);
  }
});
test('remembers explicit music preference but waits for a gesture to load',()=>{
  const h=harness('forest','on');assert.equal(h.player.enabled,true);
  assert.equal(h.created,0);h.player.gesture();assert.equal(h.created,1);
  h.audio.currentTime=22;h.player.setEnabled(false);assert.equal(h.audio.paused,true);
  assert.equal(h.memory.value,'off');h.player.setEnabled(true);assert.equal(h.audio.currentTime,22);
  assert.equal(h.memory.value,'on');
});
test('pauses on hidden/ineligible views and does not download another track there',()=>{
  const h=harness();h.player.setEnabled(true);h.audio.currentTime=37;h.player.suspend(true);
  assert.equal(h.audio.paused,true);h.player.gesture();assert.equal(h.audio.paused,true);
  h.player.suspend(false);assert.equal(h.audio.currentTime,37);
  h.end();h.player.suspend(true);assert.equal(h.tasks.size,0);assert.equal(h.srcs.length,1);
  h.player.suspend(false);assert.equal(h.srcs.at(-1),'./music/shared.m4a');
});
test('next era starts on the next era slot, and a failed download waits for another gesture',()=>{
  const h=harness('industrial');h.player.setEnabled(true);h.setEra('modern');h.end();h.next();h.end();h.next();
  assert.deepEqual(h.srcs,['./music/industrial.m4a','./music/shared.m4a','./music/modern.m4a']);
  h.fail();h.player.suspend(true);h.player.suspend(false);assert.equal(h.srcs.length,3);
  h.player.gesture();assert.equal(h.srcs.at(-1),'./music/modern.m4a');assert.equal(h.srcs.length,4);
});

test('ships exactly six independent AAC track files and matches their manifest',async()=>{
  const {readFile,stat}=await import('node:fs/promises');
  const dir=new URL('../public/music/',import.meta.url);
  const tracks=JSON.parse(await readFile(new URL('tracks.json',dir),'utf8'));
  assert.deepEqual(tracks.map(track=>track.slot),['forest','medieval','industrial','modern','space','shared']);
  for(const track of tracks){
    assert.equal(track.file,track.slot+'.m4a');
    const f=new URL(track.file,dir);
    const bytes=await stat(f);
    assert.equal(bytes.size,track.bytes);
    assert.ok(bytes.size>1_000_000&&bytes.size<1_800_000);
    assert.ok(track.seconds>120&&track.seconds<180);
    assert.equal((await readFile(f)).subarray(4,8).toString(),'ftyp');
  }
});
