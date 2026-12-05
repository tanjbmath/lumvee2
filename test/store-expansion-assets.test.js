import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {landmarkExpansion} from '../src/settlement/store-expansion.js';

const root=new URL('../src/assets/settlement/',import.meta.url);
test('the twenty new landmarks use self-contained lazy models and actual store thumbnails',()=>{
  assert.equal(Object.keys(landmarkExpansion).length,20);
  for(const [kind,spec] of Object.entries(landmarkExpansion)){
    assert.equal(spec.lazy,true,kind);
    const bytes=readFileSync(new URL(`store-expansion/${kind}.glb`,root));
    assert.equal(bytes.toString('ascii',0,4),'glTF',kind);
    assert.equal(bytes.readUInt32LE(8),bytes.length,kind);
    assert.ok(bytes.length<550_000,kind+' GLB exceeds budget');
    const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.ok(json.meshes.length>0,kind);
    assert.ok(json.buffers.every(buffer=>!buffer.uri),kind);
    assert.ok((json.images??[]).every(image=>!image.uri),kind);
    if(spec.clip)assert.ok(json.animations?.some(clip=>clip.name===spec.clip),kind);
    const thumb=new URL(`store/${kind}.webp`,root);
    assert.ok(statSync(thumb).size<45_000,kind+' thumbnail exceeds budget');
    assert.equal(readFileSync(thumb).toString('ascii',8,12),'WEBP',kind);
  }
});
