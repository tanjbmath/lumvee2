import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createVisitSession} from '../src/settlement/visit-network.js';
import {pack,unpack,peerId,visitLabel} from '../src/settlement/visit-protocol.js';

// In-memory PeerJS-compatible transport exercises protocol lifecycle. It does
// not claim actual ICE, signaling, WebRTC or cross-network browser validation.
function fakeNetwork(){
  const peers=new Map();let n=0;
  class Connection extends EventEmitter{
    constructor(label){super();this.label=label;this.open=false;}
    send(value){if(!this.open)throw Error('closed');queueMicrotask(()=>{if(this.other.open)this.other.emit('data',value);});}
    close(){const was=this.open;this.open=false;if(was){this.emit('close');this.other.open=false;this.other.emit('close');}}
  }
  class Peer extends EventEmitter{
    constructor(id){super();this.id=typeof id==='string'?id:'guest-'+(++n);this.connections=[];peers.set(this.id,this);queueMicrotask(()=>this.emit('open',this.id));}
    connect(id,opts){
      const other=peers.get(id);if(!other)throw Error('not found');
      const a=new Connection(opts.label),b=new Connection(opts.label);a.other=b;b.other=a;
      this.connections.push(a);other.connections.push(b);
      queueMicrotask(()=>{other.emit('connection',b);a.open=b.open=true;b.emit('open');a.emit('open');});
      return a;
    }
    destroy(){for(const c of this.connections)c.close();peers.delete(this.id);}
  }
  return Peer;
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('private visit requires approval, permits one visitor and returns home on close',async()=>{
  const Peer=fakeNetwork();let actions=[],frames=[],ended=[],appearances=[],arrivals=[],approvals=0,now=100,advertised;
  const look={headwear:'moonpoint-hat',bottom:'river-trousers',handheld:'story-journal',outfit:"trail-blue",accessory:"envoy-satchel",emblem:"trail-star"};
  const env={loadPeer:async()=>Peer,now:()=>now,randomBytes:()=>new Uint8Array(10)};
  const host=createVisitSession({scene:options=>{advertised=options;return {public:true};},intent:d=>actions.push(d),approval:()=>approvals++,visitorAvatar:(look,seed)=>{const arrival={cosmetics:look,seed,startedAt:100};appearances.push(arrival);return arrival;}},env);
  const guest=createVisitSession({avatar:()=>look,joined:a=>arrivals.push(a),frame:d=>frames.push(d),ended:(role,reason)=>ended.push([role,reason])},env);
  const extra=createVisitSession({},env);
  try{
    await host.host();await flush();
    assert.equal(host.status().stage,'hosting');
    const code=host.status().code;
    await guest.join(code);await flush();
    assert.equal(host.status().stage,'approval');assert.equal(guest.status().stage,'waiting');assert.equal(approvals,1);
    assert.equal(frames.length,0);assert.equal(appearances.length,0);assert.equal(guest.intent('wake-sector',{sector:'industry'}),false);
    assert.equal(host.approve(true),true);await flush();
    assert.equal(guest.status().stage,'connected');assert.deepEqual(frames,[{public:true}]);
    assert.deepEqual(advertised,{reserveLayout:true});
    assert.deepEqual(appearances,[{cosmetics:look,seed:0,startedAt:100}]);
    assert.deepEqual(arrivals,appearances);
    assert.equal(guest.intent('wake-sector',{sector:'industry'}),true);await flush();
    guest.intent('wake-citizen',{id:'moss'});await flush();assert.equal(actions.length,1);
    now+=651;guest.intent('wake-citizen',{id:'moss'});await flush();assert.equal(actions.length,2);
    guest.stop();await flush();
    assert.equal(host.status().stage,'hosting');assert.equal(guest.status().stage,'idle');assert.equal(ended.at(-1)[0],'visitor');
    await extra.join(code);await flush();
    assert.equal(host.status().stage,'approval');host.approve(false);await flush();
    assert.equal(host.status().stage,'hosting');assert.equal(extra.status().stage,'idle');
    assert.equal(appearances.length,1);
    await extra.join(code);await flush();
    assert.equal(host.approve(true),true);await flush();
    assert.equal(extra.status().stage,'connected');
    assert.equal(appearances.length,1); // Visiting without cosmetics is still supported.
  }finally{guest.stop();extra.stop();host.stop();}
});

test('the host uses a compatible render frame for old visitor hellos',async()=>{
  const Peer=fakeNetwork(),env={loadPeer:async()=>Peer,randomBytes:()=>new Uint8Array(10)};
  const host=createVisitSession({scene:options=>options},env);
  let legacy;
  try{
    await host.host();await flush();
    legacy=new Peer();await flush();
    const conn=legacy.connect(peerId(host.status().code),{label:visitLabel}),received=[];
    conn.on('open',()=>conn.send(pack('hello')));
    conn.on('data',data=>received.push(unpack(data)));
    await flush();
    assert.equal(host.status().stage,'approval');
    assert.equal(host.approve(true),true);await flush();
    assert.deepEqual(received.find(p=>p.type==='scene').scene,{reserveLayout:false});
  }finally{legacy?.destroy();host.stop();}
});
