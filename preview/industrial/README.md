# Industrial Timberworks preview

Run `npm run dev` and open `/preview/industrial/`. The Town view places the mill alongside Medieval homes on Alderbrook’s existing map. Mill close-up follows Wren as they feed logs, operate the saw, collect planks, and haul the load. The camera supports the normal pan, zoom, and rotate controls.

The preview starts with its own sample settlement in memory. The sample uses the live district challenge and worker systems with preloaded milestones. It does not read or write player saves.

The normal production build excludes this demonstration route. The playable Industrial district shares its mill assets. Run `npm run build -- --mode industrial-preview` to include it in a private preview build. The [asset manifest](../../src/assets/industrial/manifest.json) identifies the three recolored CC0 Kenney assets. The world, character rigs, timber, and handcart use the game’s existing artwork.
