const eras = ['forest', 'medieval', 'industrial', 'modern', 'space'];
const preferenceKey = 'lumvee-epochs:background-music';

export function soundtrackEra(state) {
  let latest = 0;
  for (const sites of [state.buildings, state.storedBuildings]) {
    for (const site of sites ?? []) latest = Math.max(latest, eras.indexOf(site.era));
  }
  return eras[latest];
}

export function createSoundtrack({
  getEra, createAudio = () => new Audio(), urlFor = track => './music/' + track + '.m4a',
  storage, delay = 10_000, schedule = setTimeout, cancel = clearTimeout,
} = {}) {
  let enabled = false;
  try { enabled = storage?.getItem(preferenceKey) === 'on'; } catch { /* optional device preference */ }
  let unlocked = false, paused = false, audio, track = null, sharedNext = false;
  let gap = null, needsGesture = false;
  function stopGap() {
    if (gap !== null) { cancel(gap); gap = null; }
  }
  function live() { return enabled && unlocked && !paused && !needsGesture; }
  function play() {
    if (!audio.paused) return;
    const active = audio, activeTrack = track;
    function reject() {
      if (audio === active && track === activeTrack && enabled && !paused && active.paused) needsGesture = true;
    }
    try { void audio.play()?.catch(reject); } catch { reject(); }
  }
  function advance() {
    if (!live() || gap !== null) return;
    if (track !== null) { play(); return; }
    if (!audio) {
      audio = createAudio();
      audio.preload = 'none';
      audio.volume = .72;
      audio.addEventListener('ended', () => {
        if (track === null) return;
        sharedNext = track !== 'shared';
        track = null;
        if (live()) gap = schedule(() => { gap = null; advance(); }, delay);
      });
      audio.addEventListener('error', () => {
        track = null;
        needsGesture = true;
      });
    }
    const era = getEra();
    track = sharedNext ? 'shared' : eras.includes(era) ? era : 'forest';
    audio.src = urlFor(track);
    play();
  }
  function gesture() {
    unlocked = true;
    needsGesture = false;
    advance();
  }
  function setEnabled(value) {
    enabled = Boolean(value);
    try { storage?.setItem(preferenceKey, enabled ? 'on' : 'off'); } catch { /* optional device preference */ }
    if (!enabled) { stopGap(); audio?.pause(); }
    else gesture();
  }
  function suspend(value) {
    if (paused === value) return;
    paused = value;
    if (paused) { stopGap(); audio?.pause(); }
    else advance();
  }
  return { get enabled() { return enabled; }, setEnabled, gesture, suspend };
}
