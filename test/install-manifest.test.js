import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=name=>readFileSync(new URL('../'+name,import.meta.url));
const origin='https://tanjbmath.github.io/lumvee2/';
test('Android installation opens the live game without browser controls',()=>{
  const manifest=JSON.parse(source('public/lumvee.webmanifest'));
  const uri=new URL('lumvee.webmanifest',origin);
  assert.equal(manifest.display,'standalone');
  for(const entry of ['scope','start_url'])assert.equal(new URL(manifest[entry],uri).href,origin);
  // Manifest identity is resolved against the start URL's origin, not its path.
  const start=new URL(manifest.start_url,uri);
  assert.equal(new URL(manifest.id,start.origin+'/').href,origin);
  assert.notEqual(new URL(manifest.id,start.origin+'/').href,start.origin+'/');
  assert.ok(new URL('family.html',uri).href.startsWith(new URL(manifest.scope,uri).href));
  assert.deepEqual(manifest.icons.map(icon=>[icon.sizes,icon.purpose]),[['192x192','any'],['512x512','any'],['512x512','maskable']]);
  for(const icon of manifest.icons){
    const size=Number(icon.sizes.split('x')[0]),bytes=source('public/'+icon.src);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),size);
    assert.equal(bytes.readUInt32BE(20),size);
    if(icon.purpose==='maskable') assert.equal(bytes[25],2,'maskable artwork is opaque RGB');
  }
  for(const page of ['index.html','family.html']){
    const html=source(page).toString();
    assert.match(html,/rel="manifest" href="\.\/lumvee\.webmanifest"/);
    assert.match(html,/rel="icon" type="image\/svg\+xml" href="\.\/icons\/epochs-emblem-v1\.svg"/);
    assert.match(html,/rel="apple-touch-icon" href="\.\/icons\/epochs-emblem-v1-180\.png"/);
  }
  assert.match(source('public/icons/epochs-emblem-v1.svg').toString(), /Lumvee: Epochs/);
  const touch=source('public/icons/epochs-emblem-v1-180.png');
  assert.equal(touch.readUInt32BE(16),180);
  assert.equal(touch.readUInt32BE(20),180);
});
