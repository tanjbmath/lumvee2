import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer,Quaternion,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makePassingVehicle} from '../src/settlement/passing-traffic-art.js';

const asset = (name) => readFileSync(new URL('../src/assets/settlement/'+name,import.meta.url));
const json = b => JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const load = b => new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const expectedClips = {
  acornCarousel:'AcornCarouselLoop', bellowsOrgan:'BellowsLoop', brasshourTower:'BrasshourLoop',
  duckPondGame:'DuckPondLoop', honeycombHollows:'HoneybeeLoop', paperKiteSchool:'KitewindLoop',
  raincatchCistern:'CisternFlow', timberloopCoaster:'TimberloopRide',
};

test('the painted Waterwheel mesh is circular in XY and thin along its mounted Z axle',()=>{
  const data=json(asset('irrigationWheel.glb'));
  const index=data.nodes.findIndex(n=>n.name==='building_watermill_wheel_blue');
  assert.ok(data.nodes.some(n=>n.children?.includes(index)));
  const {max,min}=data.accessors[data.meshes[data.nodes[index].mesh].primitives[0].attributes.POSITION];
  const dims=max.map((n,i)=>n-min[i]);
  assert.ok(Math.abs(dims[0]-dims[1])<.001);
  assert.ok(dims[2]<dims[0]*.45);
  const view=readFileSync(new URL('../src/settlement/view.js',import.meta.url),'utf8');
  assert.match(view,/entry\.wheel\.rotation\.z\s*=/);
  assert.doesNotMatch(view,/entry\.wheel\.rotation\.[xy]\s*=/);
});

test('the eight animated Gold Store assets have finite keyframes attached to existing parts',()=>{
  for(const [model,expected] of Object.entries(expectedClips)){
    const b=asset('store-expansion/'+model+'.glb');
    const data=json(b);
    const glb=data.animations.find(a=>a.name===expected);
    assert.ok(glb?.channels.length,model);
    for(const {target,sampler} of glb.channels){
      assert.ok(data.nodes[target.node],model);
      for(const accessorId of [glb.samplers[sampler].input,glb.samplers[sampler].output]){
        const accessor=data.accessors[accessorId];
        assert.ok([...accessor.min,...accessor.max].every(Number.isFinite),model);
      }
    }
  }
});

test('the roller-coaster wheels roll forwards, follow speed changes and loop without snapping',async()=>{
  const {scene,animations}=await load(asset('store-expansion/timberloopCoaster.glb'));
  const clip=animations.find(c=>c.name==='TimberloopRide');
  const mixer=new AnimationMixer(scene);
  mixer.clipAction(clip).play();
  for(const cartName of ['Cart_Amber','Cart_Crimson']){
    const cart=scene.getObjectByName(cartName);
    const front=cart.getObjectByName(cartName+'_Axle_1');
    const rear=cart.getObjectByName(cartName+'_Axle_0');
    assert.ok(front.position.z>0&&rear.position.z<0);
    const rest=new Quaternion(), displacement=new Vector3();
    // Sample steep and flat sections; positive axle spin moves the wheel's
    // contact patch toward local -Z while the cart itself travels local +Z.
    for(const t of [0,2.7,4.1,6.9,9.4,12.3,15.97]){
      mixer.setTime(t);rest.copy(front.quaternion);
      const p=cart.position.clone(),forward=new Vector3(0,0,1).applyQuaternion(cart.quaternion);
      mixer.setTime(t+.012);
      displacement.copy(cart.position).sub(p);
      const delta=rest.clone().invert().multiply(front.quaternion);
      if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
      assert.ok(delta.x>0 && Math.abs(delta.y)+Math.abs(delta.z)<1e-5);
      assert.ok(displacement.dot(forward)>0);
      assert.ok(Math.abs(delta.angleTo(new Quaternion())*.117/displacement.length()-1)<.055);
      assert.ok(front.quaternion.clone().normalize().angleTo(rear.quaternion.clone().normalize())<1e-5);
    }
    mixer.setTime(0);rest.copy(front.quaternion);
    mixer.setTime(clip.duration-.0001);
    assert.ok(rest.angleTo(front.quaternion)<.01);
  }
});

test('the Industrial and Modern passersby roll along their forward axis',()=>{
  for(const era of ['industrial','modern']){
    const v=makePassingVehicle(era,{});
    const wheels=v.root.children.filter(part=>part.isGroup);
    assert.equal(wheels.length,4);
    v.update(.1,0,false);
    for(const wheel of wheels){
      const contact=new Vector3(0,-wheel.position.y,0).applyQuaternion(wheel.quaternion);
      assert.ok(contact.z<0);
      assert.ok(Math.abs(wheel.rotation.x*wheel.position.y-.1)<1e-6);
    }
    v.dispose();
  }
});
