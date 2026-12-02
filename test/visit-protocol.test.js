import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement} from '../src/settlement/simulation.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {publicScene,decodeScene,inviteCode,normalizeCode,pack,unpack,allowedIntent,intentLimiter,maxMessage} from '../src/settlement/visit-protocol.js';

test('public scene carries render state but never host balances, profiles or quiz records',()=>{
  const state=newSettlement(),village=createCitizens(state,()=>1);
  state.buildings.find(pose=>pose.id==='shop').era='medieval';
  state.gold=123456;state.districts.industry.resource=98765;state.lessons.push({id:'secret-lesson',activity:'secret-quiz'});
  state.profile='secret-profile';state.language='zh';
  const frame=publicScene(state,village,true),wire=pack('scene',{scene:frame});
  for(const secret of ['123456','98765','secret-lesson','secret-quiz','secret-profile','wellUntil','gold','resource','lessons'])assert.equal(wire.includes(secret),false,secret);
  const decoded=decodeScene(unpack(wire).scene);
  assert.ok(decoded);assert.equal(decoded.state.gold,0);assert.equal(decoded.state.districts.industry.resource,0);assert.deepEqual(decoded.state.buildings,state.buildings);
  assert.equal(decoded.state.citizens.length,village.people.length);
  assert.equal(decoded.running,true);
  decoded.state.buildings[0].x+=1;assert.notEqual(decoded.state.buildings[0].x,state.buildings[0].x);
});
test('private codes, version and scene size guards reject malformed input',()=>{
  const code=inviteCode(Uint8Array.from([0,1,2,3,4,5,6,7,8,9]));
  assert.equal(code.length,10);assert.equal(normalizeCode(code.toLowerCase()),code);
  assert.equal(normalizeCode('short'),null);assert.equal(unpack('{"v":2,"type":"hello"}'),null);
  assert.equal(unpack('x'.repeat(maxMessage+1)),null);
  const state=newSettlement(),village=createCitizens(state,()=>1),frame=publicScene(state,village,false);
  frame.citizens[0].x=999999;assert.equal(decodeScene(frame),null);
});
test('visitor action allowlist and limiter cannot change gold, layout, quiz or hidden citizens',()=>{
  const state=newSettlement(),village=createCitizens(state,()=>1);
  const moss=village.people.find(p=>p.id==='moss');
  assert.equal(allowedIntent({type:'wake-citizen',id:'moss'},village).person,moss);
  assert.equal(allowedIntent({type:'wake-sector',sector:'industry'},village).sector,'industry');
  for(const action of [{type:'gold',value:999},{type:'move',id:'shop'},{type:'quiz'},{type:'wake-sector',sector:'__proto__'},{type:'wake-citizen',id:'missing'}])assert.equal(allowedIntent(action,village),null);
  moss.phase='inside';assert.equal(allowedIntent({type:'wake-citizen',id:'moss'},village),null);
  const allowed=intentLimiter();assert.equal(allowed(0),true);assert.equal(allowed(100),false);assert.equal(allowed(650),true);
});
