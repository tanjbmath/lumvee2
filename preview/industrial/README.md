# Alderbrook era comparison

Run `npm run dev` and open `/preview/industrial/`. Select a district, then switch between Medieval and Industrial to compare the same plots. The camera supports the normal pan, zoom, and rotate controls.

The sample uses the live district and worker systems with preloaded milestones. It keeps its own settlement in memory and does not read or write player saves.

Run `npm run build -- --mode industrial-preview` to include the comparison page in a private preview build. The [asset manifest](../../src/assets/industrial/manifest.json) identifies the recolored CC0 Kenney assets. The game reuses its existing terrain, KayKit character rigs, and task props. Open sites use custom brick, iron, and glass structures that preserve the original paths and routines.
