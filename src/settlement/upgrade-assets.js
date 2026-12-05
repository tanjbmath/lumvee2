import { prepareAsset } from '../view/models.js';

// Keep unused reward models outside the eager settlement startup list.
const files = import.meta.glob(['../assets/upgrades/*.{glb,gltf}', '../assets/medieval/**/*.glb', '../assets/industrial/*.glb', '../assets/settlement/store-expansion/*.glb'], { query:'?url', import:'default' });
const urls = Object.fromEntries(Object.entries(files).map(([path, load]) =>
  [path.replace(/^.*\/assets\/(?:upgrades\/)?/,'').replace(/\.(glb|gltf)$/, ''), load]));

export function createUpgradeAssetLoader(loader) {
  const pending = new Map();
  return function loadUpgradeAsset(name) {
    if (!Object.hasOwn(urls,name)) return Promise.reject(new Error(`Unknown district upgrade asset: ${name}`));
    if (!pending.has(name)) {
      const promise = urls[name]().then(url=>loader.loadAsync(url)).then(prepareAsset)
        .catch(error=>{ pending.delete(name); throw error; });
      pending.set(name,promise);
    }
    return pending.get(name);
  };
}
