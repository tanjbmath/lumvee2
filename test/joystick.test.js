import test from 'node:test';
import assert from 'node:assert/strict';
import { bindFloatingJoystick } from '../src/view/joystick.js';

function fixture() {
  const handlers = new Map();
  const captured = new Set();
  const world = {
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, bottom: 420 }),
    addEventListener: (type, fn) => handlers.set(type, fn),
    setPointerCapture: id => captured.add(id),
    hasPointerCapture: id => captured.has(id),
    releasePointerCapture: id => captured.delete(id),
  };
  const knob = { style: {} };
  const joystick = { style: {}, querySelector: () => knob, getBoundingClientRect: () => ({ width: 100 }) };
  let enabled = true;
  const stick = bindFloatingJoystick({ world, joystick, canStart: () => enabled });
  function emit(type, x, y, id = 1, button = 0) {
    let prevented = false;
    handlers.get(type)({ target: world, pointerId: id, clientX: x, clientY: y, button, preventDefault() { prevented = true; } });
    return prevented;
  }
  return { ...stick, emit, joystick, knob, captured, disable: () => { enabled = false; } };
}

test('floating joystick starts centered at each left-side touch and clamps diagonal movement', () => {
  const f = fixture();
  assert.equal(f.emit('pointerdown', 100, 200), true);
  assert.equal(f.joystick.style.left, '90px');
  assert.equal(f.joystick.style.top, '180px');
  assert.deepEqual(f.vector, { x: 0, z: 0 });
  f.emit('pointermove', 115.5, 200);
  assert.equal(f.vector.x, 0.5);
  f.emit('pointermove', 200, 300);
  assert.ok(Math.abs(Math.hypot(f.vector.x, f.vector.z) - 1) < 1e-12);
  f.emit('pointerup', 200, 300);
  assert.deepEqual(f.vector, { x: 0, z: 0 });
  assert.equal(f.joystick.style.left, '');
  assert.equal(f.captured.size, 0);
  f.emit('pointerdown', 180, 350);
  assert.equal(f.joystick.style.left, '170px');
  assert.equal(f.joystick.style.top, '330px');
});

test('right side, extra pointers and inactive UI cannot take over movement', () => {
  const f = fixture();
  assert.equal(f.emit('pointerdown', 211, 250), false);
  assert.equal(f.emit('pointerdown', 80, 200, 1, 2), false);
  f.emit('pointerdown', 80, 200);
  f.emit('pointermove', 111, 200);
  assert.equal(f.vector.x, 1);
  assert.equal(f.emit('pointerdown', 150, 200, 2), false);
  f.emit('pointermove', 30, 200, 2);
  f.emit('pointerup', 30, 200, 2);
  assert.equal(f.vector.x, 1);
  f.emit('pointercancel', 111, 200);
  assert.deepEqual(f.vector, { x: 0, z: 0 });
  f.disable();
  assert.equal(f.emit('pointerdown', 80, 200), false);
});

test('lost capture and external reset clear movement and joystick position', () => {
  const f = fixture();
  f.emit('pointerdown', 80, 200);
  f.emit('pointermove', 111, 200);
  f.emit('lostpointercapture', 111, 200);
  assert.deepEqual(f.vector, { x: 0, z: 0 });
  f.emit('pointerdown', 100, 200);
  f.emit('pointermove', 100, 231);
  f.release();
  assert.deepEqual(f.vector, { x: 0, z: 0 });
  assert.equal(f.knob.style.transform, '');
  assert.equal(f.captured.size, 0);
});
