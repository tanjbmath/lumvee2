# Lumvee: Epochs

Lumvee: Epochs is a standalone 3D adventure RPG. The first playable map is the Forest Epoch, which follows a trail from Embercamp through woodland, river banks, flint ridges and a snowy mountain pass to Heartwood Beacon.

## Play in your browser

Open [Lumvee: Epochs on GitHub Pages](https://tanjbmath.github.io/lumvee2/). GitHub Actions tests and builds the game on pushes to `main`, then publishes the compiled site from `dist/`.

## Play locally

Use Node.js 20.19+ within the 20.x release line or Node.js 22.12+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use WASD or the arrow keys to move, E to interact, Space to attack, Shift to dodge and I to open the satchel. Touch devices have a joystick and action buttons. The trail map marks the current objective in gold.

## Forest progression

1. Speak to Rowan at Embercamp. Chop lumber trees in Alder Grove and mine flint-bearing rocks in Flint Ridge. Approach the resource and interact to perform a short tool animation. Each completed action yields two units; gather four lumber and four flint. Each habitat has three harvestable sites. Moving cancels an unfinished action.
2. Craft a class-specific equipment upgrade and bridge brace at the workbench. Repair Alder Crossing to reach Mossward.
3. Recover two rune chips from any two of the three sentries. Their attack wind-ups introduce the dodge timing used by the Warden.
4. Defeat the Moss Warden and climb Pinebreak Pass to Heartwood Beacon. Lighting the beacon opens the Eastbank Footbridge back to camp. Continue up to Snowcap Lookout to find another trail cache.

Trail caches offer optional healing salves and gold. Rowan and the far-bank waystone restore health for free, and being knocked out preserves earned supplies and completed objectives. There are no respawn waits or random drops on the quest route. Game progression stays in the current browser and resumes from a safe location. The expedition is single-player. Cloud profiles and cooperative sessions are future integrations.

## Classes and guild training

Choose Scout, Guardian or Mage for free when you first start. Scouts move and dodge faster, Guardians have more health and stronger melee strikes, and Mages trade health for range. Visit Embercamp Guild when you want to change classes. The guild charges 30 gold and 12 fresh Knowledge Points. Every request starts at zero. Complete MiniSTEP rounds from the active request to earn points, then confirm the change at the guild. Previously banked points and completed requests cannot pay for a new request.

Guild training opens the [published MiniSTEP quiz embed](https://ministep.web.app/lumvee-quiz.html) from `tanjbmath/kids` only when a player selects an activity. The game checks the embed’s origin, frame, completion and tier before crediting the local request. The embed does not link accounts or write to MiniSTEP student progress. This browser-based receipt is for the local expedition. Cloud-backed progression would need an authoritative completion service before using it for shared rewards.

`src/forest/` holds the authored map, scenery and progression rules. `src/game/play.js` runs the simulation and `src/view/` renders the world and interface. The [art manifest](src/assets/forest/ATTRIBUTION.md) records the locally bundled KayKit artwork.

Run `npm test` for progression and map collision checks. Run `npm run build` for the static production bundle.

## Forest homestead (Phase 2A)

After crafting the initial trail gear, visit the green-banner homestead southeast of Embercamp (green square on the trail map). Interact to choose a building, then drag its 3D preview anywhere within the homestead boundary, adjust the rotation slider, and confirm with the tick when the footprint is green. A red footprint blocks confirmation. Up to six structures can be built, and existing buildings can be moved or rotated for free. Cancel leaves the previous layout and materials unchanged. The construction signpost is only for building cottages/workshops and rearranging existing structures. Walk up to the cottage and interact to restore health. Approach the workshop and interact to craft and place fences or decorative crates. Building functions follow their current positions after relocation. Building costs use the existing wood and flint inventory without consuming the quest supplies twice. Once initial gear is crafted, harvested trees and rocks replenish after 30 seconds; regeneration waits until the player clears the footprint. Existing one-time quest drops and story progression are unchanged. Homestead progress is part of the existing browser save; older expedition saves open with an empty homestead; fixed-plot homestead saves retain existing buildings and positions. No cloud or multiplayer changes are included.
