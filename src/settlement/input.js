const dragThreshold = 4;

export function bindWorldInput(world, view, { markerLayer, dragDraft, placeDraft, pan, tap, manualCamera }) {
  const pointers = new Map();
  let mode = null, pending = null, pair = null, draftPoint = null;
  let dx = 0, dy = 0, yaw = 0, pitch = 0, scale = 1, zoomAnchor = null, singlePan = false;

  function midpoint() {
    const [a,b] = pointers.values();
    return {
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
      distance: Math.hypot(b.x - a.x,b.y - a.y), angle: Math.atan2(b.y - a.y,b.x - a.x),
    };
  }

  function flush() {
    if(dx||dy||yaw||pitch||scale!==1)manualCamera?.();
    if (dx || dy) pan(dx,dy,singlePan);
    if (yaw || pitch) view.orbit(yaw,pitch);
    if (scale !== 1) view.zoom(scale,zoomAnchor);
    if (draftPoint) placeDraft(draftPoint.x,draftPoint.y);
    dx = dy = yaw = pitch = 0;
    scale = 1;
    singlePan = false;
    zoomAnchor = draftPoint = null;
  }

  world.addEventListener('contextmenu',event => event.preventDefault());
  function begin(event) {
    if ((event.button !== 0 && event.button !== 2) || pointers.size === 2) return;
    const marker = event.currentTarget === markerLayer ? event.target.closest('.district-pin') : null;
    if (event.currentTarget === markerLayer && (!marker || event.pointerType !== 'touch')) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId,{ ...point, origin: point, marker });
    world.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      draftPoint = null;
      pair = midpoint();
      mode = 'pinch';
    } else {
      mode = 'pending';
      pending = event.button === 2 || event.shiftKey ? 'orbit'
        : !marker && dragDraft(point.x,point.y,event.pointerType) ? 'draft' : 'pan';
    }
  }
  world.addEventListener('pointerdown',begin);
  markerLayer.addEventListener('pointerdown',begin);

  world.addEventListener('pointermove',event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const x = event.clientX, y = event.clientY;
    pointers.set(event.pointerId,{ ...previous,x,y });
    let from = previous;
    if (mode === 'pending') {
      if (Math.hypot(x - previous.origin.x,y - previous.origin.y) < dragThreshold) return;
      mode = pending;
      from = previous.origin;
    }
    if (mode === 'pinch') {
      const next = midpoint();
      dx += next.x - pair.x;
      dy += next.y - pair.y;
      if (pair.distance > 8 && next.distance > 8) {
        scale *= pair.distance / next.distance;
        zoomAnchor = next;
        const turn = next.angle - pair.angle;
        yaw -= Math.atan2(Math.sin(turn),Math.cos(turn)) * 110;
      }
      pair = next;
    } else if (mode === 'orbit') {
      yaw += x - from.x;
      pitch += y - from.y;
    } else if (mode === 'draft') {
      draftPoint = { x,y };
    } else {
      dx += x - from.x;
      dy += y - from.y;
      singlePan = true;
    }
    world.classList.add('dragging');
  });

  function release(event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointers.delete(event.pointerId);
    const wasTap = mode === 'pending' && event.type === 'pointerup' && event.button === 0;
    if (event.type === 'pointercancel') draftPoint = null;
    if (pointers.size) {
      // The remaining finger starts from its current position and cannot trigger a tap.
      mode = 'pan';
      pair = null;
      return;
    }
    if (mode === 'draft' && event.type === 'pointerup') draftPoint = { x: event.clientX, y: event.clientY };
    mode = pending = pair = null;
    world.classList.remove('dragging');
    if (wasTap) {
      flush();
      if (pointer.marker) pointer.marker.click();
      else tap(event.clientX,event.clientY,event.pointerType);
    }
  }

  for (const type of ['pointerup','pointercancel','lostpointercapture']) world.addEventListener(type,release);

  world.addEventListener('wheel',event => {
    event.preventDefault();
    scale *= Math.exp(Math.max(-150,Math.min(150,event.deltaY)) * .002);
    zoomAnchor = { x: event.clientX, y: event.clientY };
  },{ passive: false });

  world.addEventListener('keydown',event => {
    const scroll = { ArrowUp: [0,24],ArrowDown: [0,-24],ArrowLeft: [24,0],ArrowRight: [-24,0] }[event.key];
    if (!scroll) return;
    event.preventDefault();
    manualCamera?.();
    if (event.shiftKey) view.orbit(...scroll);
    else pan(...scroll,true);
  });

  return { flush, active: () => mode != null && mode !== 'pending' };
}
