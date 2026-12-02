import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { medievalCitizenLook } from '../src/settlement/medieval-citizens.js';

test('Medieval civilian outfits follow persistent occupations and leave store performers alone', () => {
  for (const [role,sector,look] of [
    ['farm','agriculture','farmer'], ['staff','industry','blacksmith'], ['trade','commerce','merchant'],
    ['staff','commerce','merchant'], ['builder','residential','builder'], ['joiner','industry','builder'],
    ['study','education','scholar'], ['staff','education','scholar'], ['home','residential','villager'],
  ]) {
    assert.equal(medievalCitizenLook({role,sector,phase:'idle'}),look);
    assert.equal(medievalCitizenLook({role,sector,phase:'careTravel'}),look);
  }
  assert.equal(medievalCitizenLook({role:'performer',source:'goldStore',sector:'entertainment'}),null);
});

test('Medieval body and head assets retain the live KayKit joint order and bind matrices', () => {
  const assets = new URL('../src/assets/medieval/citizens/',import.meta.url);
  const { assets: manifest } = JSON.parse(readFileSync(new URL('manifest.json',assets),'utf8'));
  const describe = bytes => {
    const length = bytes.readUInt32LE(12);
    const model = JSON.parse(bytes.subarray(20,20+length));
    const skin = model.skins[0];
    const inverse = model.accessors[skin.inverseBindMatrices];
    const view = model.bufferViews[inverse.bufferView];
    const start = 28+length+(view.byteOffset??0)+(inverse.byteOffset??0);
    return { model, names:skin.joints.map(node=>model.nodes[node].name),
      inverse:bytes.subarray(start,start+inverse.count*16*4) };
  };
  const live = describe(readFileSync(new URL('../src/assets/forest/hero.glb',import.meta.url)));
  for (const { file,sha256 } of manifest) {
    const bytes = readFileSync(new URL(file,assets));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
    const outfit = describe(bytes);
    assert.deepEqual(outfit.names,live.names,file);
    assert.ok(outfit.names.includes('handslot.l') && outfit.names.includes('handslot.r'));
    assert.equal(outfit.inverse.length,live.inverse.length,file);
    for (let i=0;i<outfit.inverse.length;i+=4) {
      assert.ok(Math.abs(outfit.inverse.readFloatLE(i)-live.inverse.readFloatLE(i))<.00001,file);
    }
    assert.equal(outfit.model.animations,undefined);
  }
});
