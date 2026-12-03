# Industrial Timberworks preview

Run `npm run dev` and open `/preview/industrial/`. The Town view places the mill alongside Medieval homes on Alderbrook’s existing map. Mill close-up follows a 20-second demonstration of hauling logs, cutting timber, loading the cart, and delivering planks. The camera supports the normal pan, zoom, and rotate controls.

The preview starts with its own sample settlement in memory. Its worker cycle is staged for review, and the prototype does not change era unlocks, incident calculations, or player saves.

The normal production build excludes this route and its models. Run `npm run build -- --mode industrial-preview` to include it in a private preview build. The [asset manifest](assets/manifest.json) identifies the three recolored CC0 Kenney assets. The world, character rigs, timber, and handcart use the game’s existing artwork.
