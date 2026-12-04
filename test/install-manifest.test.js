import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=name=>readFileSync(new URL('../'+name,import.meta.url));
const origin='https://tanjbmath.github.io/lumvee2/';
test('Android installation opens the live game without browser controls',()=>{
  const manifest=JSON.parse(source('public/lumvee.webmanifest'));
  const uri=new URL('lumvee.webmanifest',origin);
  assert.equal(manifest.display,'standalone');
  for(const entry of ['id','scope','start_url'])assert.equal(new URL(manifest[entry],uri).href,origin);
  assert.ok(new URL('family.html',uri).href.startsWith(new URL(manifest.scope,uri).href));
  assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512']);
  for(const icon of manifest.icons){
    const size=Number(icon.sizes.split('x')[0]),bytes=source('public/'+icon.src);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),size);
    assert.equal(bytes.readUInt32BE(20),size);
  }
  for(const page of ['index.html','family.html'])assert.match(source(page).toString(),/rel="manifest" href="\.\/lumvee\.webmanifest"/);
});
