import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../src/assets/upgrades/',import.meta.url);
const {assets} = JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
const dataLength = uri => Buffer.from(uri.split(',')[1],'base64').length;

test('district upgrade library contains only catalogued, self-contained models with preserved provenance',()=>{
  const files = readdirSync(root).filter(file=>/\.(gltf|glb)$/.test(file)).sort();
  assert.deepEqual(files,assets.map(asset=>asset.file).sort());
  assert.equal(new Set(assets.map(asset=>asset.name)).size,assets.length);
  assert.ok(assets.length>=24);
  for (const asset of assets) {
    const bytes=readFileSync(new URL(asset.file,root));
    assert.equal(bytes.length,asset.bytes,asset.name);
    const hash=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    assert.equal(hash,asset.sha,asset.name);
    assert.equal(asset.license,'CC0-1.0');
    if (asset.source.url) assert.match(asset.source.url,/^https:\/\/static\.poly\.pizza\/[a-f0-9-]+\.glb$/);
    else assert.match(asset.source.revision,/^[0-9a-f]{40}$/);
    let model;
    if (asset.file.endsWith('.glb')) {
      assert.equal(bytes.readUInt32LE(0),0x46546c67);
      assert.equal(bytes.readUInt32LE(4),2);
      assert.equal(bytes.readUInt32LE(8),bytes.length);
      const jsonLength=bytes.readUInt32LE(12);
      assert.equal(bytes.readUInt32LE(16),0x4e4f534a);
      model=JSON.parse(bytes.subarray(20,20+jsonLength).toString('utf8'));
      const binaryStart=20+jsonLength;
      assert.equal(bytes.readUInt32LE(binaryStart+4),0x004e4942);
      const binLength=bytes.readUInt32LE(binaryStart);
      assert.equal(binaryStart+8+binLength,bytes.length);
      assert.ok(model.buffers.every(buffer=>!buffer.uri && buffer.byteLength<=binLength));
      assert.ok((model.images??[]).every(image=>!image.uri && Number.isInteger(image.bufferView)));
    } else {
      model=JSON.parse(bytes.toString('utf8'));
      assert.ok(model.buffers.every(buffer=>buffer.uri.startsWith('data:') && dataLength(buffer.uri)===buffer.byteLength));
      assert.ok((model.images??[]).every(image=>image.uri.startsWith('data:image/') && dataLength(image.uri)>0));
    }
    assert.equal(model.asset.version,'2.0');
    assert.ok(model.meshes?.length,asset.name);
    for (const clip of asset.requiredClips??[]) {
      assert.ok(model.skins?.length,asset.name);
      assert.ok(model.animations?.some(animation=>animation.name===clip && animation.channels?.length),`${asset.name}: ${clip}`);
    }
  }
});
