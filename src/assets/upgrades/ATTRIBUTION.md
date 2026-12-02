# District upgrade models

This library contains 31 selected CC0 models for future district rewards. Original source model names, pinned source revisions, blob hashes, texture/buffer provenance, use and modifications are recorded in [manifest.json](manifest.json). KayKit is the primary source; Quaternius supplements it for animals, growing crops and village props. The GLB archive is a third-party mirror, with pack licenses independently checked on the creator's pages. The KayKit glTF files are self-contained. The Quaternius GLBs preserve their original rigs and animation clips; only nonviolent clips are intended for the settlement.

| Use | Models |
| --- | --- |
| Occupations and technology | anvil, grindstone, handSaw, fishingRod, openJournal |
| Livestock, transport, companions, wildlife | cow, horse, villageDog, deer, sheep, chicken |
| Farming | scarecrow, hayBale, carrotSeedling, carrotYoung, carrotGrowing, carrotMature, carrotHarvest |
| Trade and harvest | berryBasket, appleCrate |
| Infrastructure and public space | lanternPost, gardenBench, stonePath, gardenGazebo |
| Social activity | villageBell, playBall (later epoch) |

Reuse the existing settlement wheelbarrow and tradeWagon; existing irrigationWheel, bridge, fences, plants, lanterns/torches and hand tools also remain available. The ball's modern styling is not approved for the Forest Epoch. Horse hitching, actual riding, cart pushing, farming, lighting, fishing, smithing, music, animal care and public-space activities need their own animation, simulation, scale, clearance and visual integration before being enabled as rewards. No new reward is made eligible merely because the model exists. Instruments and a standalone fountain remain sourcing gaps.

Use the settlement view's `loadUpgradeAsset(name)` only when an actual eligible development or its reveal needs a model. The loader shares a prepared asset per view, retries after failure, and does not load assets at startup. Use the existing `assetObject` helper for independent instances and an appropriate animation mixer for animals. Do not modify the cached original.

Structural validation checks the embedded files, recorded byte counts and Git hashes, and required animal clips. Visual fit, rig behavior, scale, placement, attachment points and mobile rendering are not yet verified.

Initial live integration uses the four carrot stages, harvested carrot, cow and hay bale. These are triggered by eligible agriculture quiz rewards; other assets remain catalogued for future behavior work. The pasture uses existing fence models and the animal's native idle, walk and eating clips.

The transport/lighting phase activates the horse and lanternPost. Horse-haulage uses the original horse animation clips and existing trade wagon, with a faster saved travel duration for future shipments. The residential lantern is a placeable infrastructure project with a single warm point light that follows the day/night cycle. Original shipments and structures remain available.

The outdoor smithing yard activates the original KayKit anvil; a recruited artisan alternates indoor work with a navigated smithing/collection/delivery cycle. Existing mallet and material props are reused. The yard uses placement validation and retains its identity when moved. Model-to-hand contact, timing and scale still need browser visual inspection.

Wheelbarrow haulage uses the existing original KayKit wheelbarrow, not an imported replacement. The source indexed mesh is split by connected components at runtime to animate its real wheel. Wren loads timber, pushes it to the original workshop, unloads once, returns the empty barrow and resumes indoor work. Clearance-aware navigation is checked before reward eligibility and after layout edits. Existing hand-carry and export routines remain available. Visual grip alignment remains subject to browser testing.

Advanced carpentry adds two original KayKit Resource Bits plank models. Wren alternates the existing hammering work with a reciprocal hand-saw action at the existing joinery bench, using hand-slot IK, sawdust and visible cut timber. Output follows the existing export, wheelbarrow or indoor delivery paths. No existing assets were modified. Visual reach and saw-to-plank contact still require browser testing.

River fishing uses the existing KayKit rod plus original KayKit float and fish barrel models, and the animated CC0 Quaternius Fish1. Sorrel alternates ordinary field work with fishing when a granary, recruit and safe dry-bank route exist. The native rod's hanging line is hidden only on its runtime clone; a dynamic line connects the original tip to the float. The catch uses the original swim clip and is delivered as existing agriculture production. Tool contact and browser rendering remain unverified.

Fernbank deer, the Hearthside dog, and Sunmeadow sheep and chickens use the original animal rigs. The sheep and chicken are the CC0 Poly Pizza releases by Quaternius. The game walks them along bounded dry-ground routes and keeps their discoveries in the saved village.
