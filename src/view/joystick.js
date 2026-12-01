// The world owns the gesture; the joystick is a visual indicator only.
// Keep its origin at the initial touch until that pointer is released.
export function bindFloatingJoystick({ world, joystick, canStart }) {
  const knob = joystick.querySelector('i');
  const vector = { x: 0, z: 0 };
  let pointer;
  let originX;
  let originY;
  let radius;

  function release(event) {
    if (event && event.pointerId !== pointer) return;
    const captured = pointer;
    pointer = undefined;
    vector.x = vector.z = 0;
    knob.style.transform = '';
    joystick.style.left = '';
    joystick.style.top = '';
    joystick.style.bottom = '';
    joystick.style.transform = '';
    if (captured !== undefined && world.hasPointerCapture(captured)) {
      world.releasePointerCapture(captured);
    }
  }

  function steer(event) {
    if (event.pointerId !== pointer) return;
    if (!canStart()) { release(event); return; }
    const x = event.clientX - originX;
    const z = event.clientY - originY;
    const length = Math.max(radius, Math.hypot(x, z));
    vector.x = x / length;
    vector.z = z / length;
    knob.style.transform = `translate(${vector.x * radius}px, ${vector.z * radius}px)`;
  }

  world.addEventListener('pointerdown', event => {
    if (pointer !== undefined || !canStart() || event.button !== 0) return;
    const rect = world.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX >= rect.left + rect.width / 2 ||
        event.clientY < rect.top || event.clientY >= rect.bottom) return;
    radius = joystick.getBoundingClientRect().width * 0.31;
    if (!(radius > 0)) return;
    event.preventDefault();
    pointer = event.pointerId;
    originX = event.clientX;
    originY = event.clientY;
    joystick.style.left = `${originX - rect.left}px`;
    joystick.style.top = `${originY - rect.top}px`;
    joystick.style.bottom = 'auto';
    joystick.style.transform = 'translate(-50%, -50%)';
    world.setPointerCapture(pointer);
    steer(event);
  });
  world.addEventListener('pointermove', steer);
  for (const type of ['pointerup', 'pointercancel']) world.addEventListener(type, release);
  world.addEventListener('lostpointercapture', event => {
    if (event.target === world) release(event);
  });
  return { vector, release };
}
