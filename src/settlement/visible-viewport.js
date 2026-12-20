// Some mobile browsers briefly report a taller CSS viewport than the visible
// area after navigation or toolbar changes. Keep the world's lower HUD inside
// the actual visible area without reflowing the game during pinch zoom.
export function bindVisibleSettlementHeight(root, browser = window) {
  const viewport = browser.visualViewport;
  if (!viewport) return;
  let previousHeight;
  function sync() {
    const height = Math.floor(viewport.height);
    if (Math.abs(viewport.scale - 1) > .01 || !Number.isFinite(height) || height <= 0 || height === previousHeight) return;
    root.style.setProperty('--visible-settlement-height', `${height}px`);
    previousHeight = height;
  }
  sync();
  viewport.addEventListener('resize', sync);
  browser.addEventListener('resize', sync);
  browser.addEventListener('pageshow', sync);
}
