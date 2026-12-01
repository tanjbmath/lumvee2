import test from 'node:test';
import assert from 'node:assert/strict';
import { Expedition } from '../src/game/play.js';
import { buildings, plots, territorySite, regrowMs, gatherResource, resourceAvailable, footprintRadius } from '../src/game/territory.js';
import { decodeProgress, freshProgress, inventory } from '../src/forest/progression.js';
import { isWalkable, resourceNodes, spawn } from '../src/forest/map.js';
import { scenery } from '../src/forest/scenery.js';
const staticObstacles = scenery().filter(item => item.radius);
const create = (progress, save = () => {}) => new Expedition(progress, staticObstacles, { save, tell() {} });
function starter() {
  const p = freshProgress();
  p.stage = 2;
  p.gathered = resourceNodes.filter((_, i) => i !== 2 && i !== 5).map(node => node.id);
  return p;
}
test('old saves migrate; resources are finite until initial crafting and renewable afterwards', () => {
  const p = freshProgress();
  delete p.territory;
  const old = decodeProgress(JSON.stringify(p));
  const node = resourceNodes[0];
  assert.equal(gatherResource(old, node, 2, 100), true);
  assert.equal(gatherResource(old, node, 2, 101), false);
  old.stage = 2;
  assert.equal(gatherResource(old, node, 2, 200), true);
  assert.equal(resourceAvailable(old, node, 200 + regrowMs - 1), false);
  assert.equal(resourceAvailable(old, node, 200 + regrowMs), true);
  assert.equal(gatherResource(old, node, 2, 200 + regrowMs), true);
  assert.equal(old.territory.earned.wood, 4);
  assert.deepEqual(decodeProgress(JSON.stringify(old)), old);
});
test('homestead placement spends materials, checks location and overlap, and preserves saves', () => {
  const p = starter(); p.territory.earned = { wood: 20, stone: 20 };
  let saved;
  const game = create(p, next => { saved = JSON.stringify(next); });
  assert.equal(game.build(0, 'cottage'), false);
  Object.assign(game.player, territorySite);
  assert.equal(game.interact(), 'territory');
  assert.equal(game.build(0, 'fence'), false);
  assert.equal(game.build(0, 'cottage'), true);
  assert.equal(game.build(0, 'workshop'), false);
  assert.equal(game.build(1, 'cottage'), false);
  assert.equal(inventory(p).wood, 14);
  assert.equal(inventory(p).stone, 18);
  assert.equal(isWalkable(plots[0].x, plots[0].z, game.stage, game.obstacles), false);
  assert.equal(game.build(1, 'workshop'), true);
  assert.equal(game.build(2, 'fence'), false);
  Object.assign(game.player, { x: plots[1].x, z: plots[1].z + footprintRadius('workshop') + 0.5 });
  assert.equal(game.interact(), 'workshop');
  assert.equal(game.build(2, 'fence'), true);
  Object.assign(game.player, territorySite);
  const before = inventory(p);
  assert.equal(game.moveBuilding(0, 1), false);
  assert.equal(game.moveBuilding(0, 3), true);
  assert.equal(isWalkable(plots[0].x, plots[0].z, game.stage, game.obstacles), true);
  assert.equal(isWalkable(plots[3].x, plots[3].z, game.stage, game.obstacles), false);
  assert.deepEqual(inventory(p), before);
  assert.equal(game.build(-1, 'crate'), false);
  assert.equal(game.build(4, 'unknown'), false);
  assert.equal(game.build(4, 'crate'), false);
  Object.assign(game.player, { x: plots[1].x, z: plots[1].z + footprintRadius('workshop') + 0.5 });
  assert.equal(game.build(4, 'crate'), true);
  Object.assign(game.player, territorySite);
  game.player.health = 10;
  assert.equal(game.restAtHome(), false);
  assert.equal(game.player.health, 10);
  Object.assign(game.player, { x: plots[3].x, z: plots[3].z - footprintRadius('cottage') - 0.5 });
  assert.equal(game.nearby().kind, 'cottage');
  game.interact();
  assert.equal(game.player.health, game.maxHealth);
  const reopened = create(decodeProgress(saved));
  assert.deepEqual(reopened.progress, p);
  assert.equal(isWalkable(plots[3].x, plots[3].z, reopened.stage, reopened.obstacles), false);
  assert.equal(isWalkable(spawn.x, spawn.z, reopened.stage, reopened.obstacles), true);
});
test('all plots have clear footprints before construction', () => {
  for (const plot of plots) assert.equal(isWalkable(plot.x, plot.z, 2, staticObstacles, buildings.cottage.radius), true);
});

test('free placement validates coordinates, rotation, collision and charges only on confirm', () => {
  const p = starter(); p.territory.earned = {wood: 20, stone: 20};
  let writes = 0;
  const game = create(p, () => writes++);
  Object.assign(game.player, territorySite);
  const start = inventory(p);
  assert.equal(game.placementIssue('cottage', {x: 11,z: 29,angle: 0}), 'Stay inside the homestead.');
  assert.ok(game.placementIssue('cottage', {x: NaN,z: 30,angle: 0}));
  const pose = {x: 16.5,z: 29.5,angle: 135};
  assert.equal(game.placementIssue('cottage', pose), '');
  assert.deepEqual(inventory(p), start);
  assert.equal(writes, 0);
  assert.equal(game.confirmPlacement('cottage', pose), true);
  const placed = p.territory.placed[0];
  assert.deepEqual({x: placed.x,z: placed.z,angle: placed.angle}, pose);
  assert.equal(game.confirmPlacement('workshop', {...pose, angle: 90}), false);
  assert.equal(game.confirmPlacement('cottage', {x: 23,z: 30,angle: 270}, placed.slot), true);
  assert.equal(placed.angle, 270);
  assert.equal(placed.x, 23);
  assert.equal(inventory(p).wood, start.wood - buildings.cottage.wood);
  assert.equal(writes, 2);
  assert.equal(isWalkable(23,30,game.stage,game.obstacles),false);
  assert.equal(isWalkable(16.5,29.5,game.stage,game.obstacles),true);
  assert.deepEqual(decodeProgress(JSON.stringify(p)),p);
});
test('legacy fixed plots migrate without changing building type, position or material costs', () => {
  const p = starter();
  p.territory = { version: 1, earned: {wood: 20,stone: 20}, cooldowns: {}, placed: [
    {slot: 0,kind: 'cottage'}, {slot: 1,kind: 'workshop'}, {slot: 5,kind: 'fence'},
  ] };
  const bag = inventory(p);
  const migrated = decodeProgress(JSON.stringify(p));
  assert.equal(migrated.territory.version,2);
  for (const item of migrated.territory.placed) {
    assert.equal(item.x,plots[item.slot].x);
    assert.equal(item.z,plots[item.slot].z);
    assert.equal(item.angle,0);
  }
  assert.deepEqual(inventory(migrated),bag);
  assert.deepEqual(decodeProgress(JSON.stringify(migrated)),migrated);
});

test('building functions follow moved positions and remain separate from construction', () => {
  const p = starter(); p.territory.earned = {wood: 30, stone: 30};
  const game = create(p);
  Object.assign(game.player, territorySite);
  assert.equal(game.build(0,'cottage'),true);
  assert.equal(game.build(1,'workshop'),true);
  assert.equal(game.moveBuilding(1,5),true);
  assert.equal(game.nearby().type,'territory');
  assert.equal(game.canPurchase('fence'),false);
  assert.equal(game.confirmPlacement('fence',{...plots[2],angle:0}),false);
  Object.assign(game.player, {x:plots[1].x,z:plots[1].z+footprintRadius('workshop')+0.5});
  assert.equal(game.atBuilding('workshop'),false);
  Object.assign(game.player, {x:plots[5].x,z:plots[5].z-footprintRadius('workshop')-0.5});
  assert.equal(game.nearby().kind,'workshop');
  assert.equal(game.interact(),'workshop');
  assert.equal(game.canPurchase('fence'),true);
  assert.equal(game.confirmPlacement('fence',{...plots[1],angle:90}),true);
  assert.equal(game.canPurchase('cottage'),false);
  assert.equal(game.moveBuilding(0,3),false);
  const reopened = create(decodeProgress(JSON.stringify(p)));
  Object.assign(reopened.player, game.player);
  assert.equal(reopened.nearby().kind,'workshop');
  assert.equal(reopened.interact(),'workshop');
});
