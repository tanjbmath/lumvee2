# Alderbrook artwork

Alderbrook reuses the existing [Forest Epoch models](../forest/ATTRIBUTION.md) and adds the following Kay Lousberg assets. The source packs use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Static models were repackaged as GLB with their textures embedded. Meshes and source materials are unchanged.

| Source pack | Local model and source name |
| --- | --- |
| [Medieval Hexagon Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0/tree/84fa4e91af6a88989be7c99e0891cede11f2ca38) | `farmCrop` / `building_grain`, `farmSoil` / `building_dirt`, `mill` / `building_windmill_yellow`, `forge` / `building_blacksmith_red`, `sawmill` / `building_lumbermill_red`, `mine` / `building_mine_red`, `cottageRed` / `building_home_B_red`, `cottageBlue` / `building_home_A_blue`, `lodge` / `building_tavern_blue`, `market` / `building_market_blue`, `well` / `building_well_yellow` |
| Medieval Hexagon Pack 1.0 | `schoolhouse` / `building_home_B_blue`, `studyTower` / `building_tower_A_blue`, `tradeStall` / `building_market_yellow`, `greenMarket` / `building_market_green`, `greenWell` / `building_well_green` |
| Medieval Hexagon Pack 1.0 | `joinery` / `building_lumbermill_blue`, `guestHouse` / `building_home_B_yellow`, `granary` / `building_tavern_yellow`, `mapmakersTower` / `building_tower_B_blue`, `exchange` / `building_market_red` |
| Medieval Hexagon Pack 1.0 | `clinic` / `building_home_B_green`, `apothecary` / `building_home_A_green`, `careSpring` / `building_well_blue`, `recoveryLodge` / `building_tavern_green` |
| Medieval Hexagon Pack 1.0 | `brassForge` / `building_blacksmith_blue`, `roseCottage` / `building_home_A_red`, `cloverMill` / `building_windmill_green`, `hearthHall` / `building_tavern_red`, `owlArchive` / `building_tower_B_red`, `weighHouse` / `building_blacksmith_green`, `gardenGate` / `fence_stone_straight_gate`, `birchInfirmary` / `building_home_A_yellow`, `irrigationWheel` / `building_watermill_blue`, `moonbellHall` / `building_church_blue`, `flagGreen` / `flag_green` |
| Medieval Hexagon Pack 1.0 | `projectBase`, `projectFrame` and `projectWall` / `building_stage_A`, `building_stage_B` and `building_stage_C`, `scaffold` / `building_scaffolding`, `bucket` / `bucket_water`, `stump` / `tree_single_A_cut`, `lily` / `waterlily_A`, `flagRed`, `flagBlue` and `flagYellow` / `flag_red`, `flag_blue` and `flag_yellow`. `barrel`, `sack`, `tent` and `wheelbarrow` retain their source names. |
| [Character Pack Adventures 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47) | `mug` / `mug_full`. `workAnimations` contains the original walking, hand-tool, interaction, pickup, cheer, jump, sit and lie-down clips from `Rogue.glb` with the non-animation data stripped. The existing characters share this rig. |
| [RPG Tools Bits 1.0 archive](https://github.com/GeorgeQLe/assets-kaykit-3d-props/tree/4376b8becf4218424edaba18c0e43a5989c189f6/assets/kaykit/rpg-tools-bits-1.0/Assets/gltf) | `mallet`, `shovel` |
| [Quaternius Medieval Village MegaKit, free edition](https://quaternius.com/packs/medievalvillagemegakit.html) | `tradeWagon` / `Prop_Wagon`, CC0. The wheel meshes were separated for rotation. The original wood color texture was resized to 512 px and embedded. |

The map, lighting and water effects are authored in the settlement renderer. The interface uses the existing self-hosted Fredoka and Nunito fonts under the SIL Open Font License 1.1.

The WebP pictures in `store/` are renders of the existing Trailkeepers’ Waystone, Sunmeadow Waterwheel and Moonbell Hall builds.

## Audio

- Duck visitor: [Cartoon - Duck Quack](https://freesound.org/people/Breviceps/sounds/445960/) by Breviceps (2018), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Converted to mono, filtered, faded, normalized, and packed as 12 kHz companded PCM in `src/settlement/duck-quack.js`. Other settlement work and event cues are synthesized in code.

The original Soup-Crown geometry is authored in `wardrobe-models.js`. The free chieftain cape uses the existing KayKit rigged cape with an original berry-red finish. Store pictures are renders of the actual equipped pieces.

The Parcel Post Jacket, Moonwatch Poncho, Parade Waistcoat, Puddle Waders, Patch-Pocket Shorts, and Trail-Guard Trousers are original designs in `tailoring.js`. Their shape fits use the existing KayKit citizen mesh and bones. Gold Store thumbnails are renders of the actual equipped garments.


## Gold Store landmark expansion

The 20 models under `store-expansion/` are original Lumvee: Epochs geometry and materials authored for this project. They use no downloaded geometry or textures. The Facilities, Farming, Entertainment and Timberloop generators are in `scripts/landmark-expansion/`. The `store/` WebPs for these items are local captures of the same model files with Alderbrook's lights, tone mapping and model scaling. Timberloop's two cart animations are original keyframes baked into its GLB.

The carousel, duck pond, bellows, kites, clock hands, cistern water and bees use original keyframes baked into their GLBs. The close-range pipe-pavilion and big-bell cues are synthesized originally in `src/settlement/landmark-sounds.js`; no recordings or music assets are imported.

### Passing traffic
- Forest timber cart and Medieval lantern coach reuse the Quaternius CC0 wagon and animated horse already listed here and in [the upgrade manifest](../upgrades/ATTRIBUTION.md), plus existing settlement cargo and KayKit keeper. The added harness, canopy, coachwork, lanterns and trim are original Lumvee meshes.
- The Industrial brass motorcar, Modern compact, and Space hover runabout are original Lumvee designs generated from low-poly geometry in `src/settlement/passing-traffic-art.js`. No new external assets are used.
