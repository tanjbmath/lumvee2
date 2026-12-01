import test from 'node:test';
import assert from 'node:assert/strict';
import { bounds, bridges, caches, distance, encounters, groundHeight, isWalkable, resourceNodes, river, sites, snowCover, spawn } from '../src/forest/map.js';
import { decodeProgress, freshProgress, inventory } from '../src/forest/progression.js';
import { scenery } from '../src/forest/scenery.js';
import { Expedition, harvestDuration } from '../src/game/play.js';

const obstacles = scenery().filter(item => item.radius);
const still = { x: 0, z: 0 };

function visit(game, site, zOffset = 0) {
  Object.assign(game.player, { x: site.x, z: site.z + zOffset });
  game.interact();
  if (site.kind) {
    for (let i = 0; i < 40; i++) game.update(0.03, still);
  }
}

function duel(game, enemy) {
  Object.assign(game.player, { x: enemy.x, z: enemy.z + 2.15, facing: Math.PI });
  let swings = 0;
  while (enemy.health > 0 && swings < 12) {
    game.player.facing = Math.atan2(enemy.x - game.player.x, enemy.z - game.player.z);
    game.attack();
    swings++;
    for (let i = 0; i < 19; i++) {
      game.update(0.029, still);
    }
  }
  assert.equal(enemy.health, 0);
  return swings;
}

test('the directed expedition spends its supplies once and opens each trail in order', () => {
  let saved = null;
  const game = new Expedition(freshProgress(), obstacles, {
    save: value => { saved = JSON.stringify(value); }, tell() {},
  });
  visit(game, sites.bench, 2);
  assert.equal(game.stage, 0);
  visit(game, sites.rowan);
  assert.equal(game.stage, 1);
  for (const kind of ['wood', 'stone']) {
    const sitesOfKind = resourceNodes.filter(node => node.kind === kind);
    visit(game, sitesOfKind[0]);
    visit(game, sitesOfKind[0]);
    assert.equal(inventory(game.progress)[kind], 2);
    visit(game, sitesOfKind[1]);
  }
  visit(game, sites.bench, 2);
  assert.equal(game.stage, 2);
  assert.deepEqual(inventory(game.progress), { wood: 0, stone: 0, chips: 0, kit: true, brace: true, seal: false, salve: 0, gold: 0 });
  visit(game, sites.bench, 2);
  assert.equal(game.stage, 2);
  visit(game, sites.bridge, 5.5);
  assert.equal(game.stage, 3);
  const warden = game.enemies.find(enemy => enemy.type === 'warden');
  Object.assign(game.player, { x: warden.x, z: warden.z + 2.2, facing: Math.PI });
  game.attack();
  assert.equal(warden.health, warden.stats.health);
  for (const enemy of game.enemies.filter(enemy => enemy.type === 'sentry').slice(0, 2)) {
    game.player.swing = 0;
    assert.ok(duel(game, enemy) <= 3);
  }
  assert.equal(game.stage, 4);
  assert.equal(inventory(game.progress).chips, 0);
  visit(game, sites.beacon, 2.55);
  assert.equal(game.stage, 4);
  assert.ok(duel(game, warden) <= 6);
  assert.equal(game.stage, 5);
  assert.ok(inventory(game.progress).seal);
  visit(game, sites.beacon, 2.55);
  assert.equal(game.stage, 6);
  assert.ok(!inventory(game.progress).seal);
  assert.deepEqual(decodeProgress(saved), game.progress);
  const reopened = new Expedition(decodeProgress(saved), obstacles, { save() {}, tell() {} });
  assert.equal(reopened.stage, 6);
  assert.equal(reopened.enemies.find(enemy => enemy.type === 'warden').health, 0);
  visit(reopened, sites.beacon, 2.55);
  assert.equal(reopened.stage, 6);
});

function walkableCells(stage) {
  const key = (x, z) => `${x}|${z}`;
  const pending = [[spawn.x, spawn.z]];
  const seen = new Set([key(spawn.x, spawn.z)]);
  for (let i = 0; i < pending.length; i++) {
    const [x, z] = pending[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nextX = x + dx, nextZ = z + dz;
      const id = key(nextX, nextZ);
      if (seen.has(id) || !isWalkable(nextX, nextZ, stage, obstacles)) continue;
      seen.add(id);
      pending.push([nextX, nextZ]);
    }
  }
  return pending.map(([x, z]) => ({ x, z }));
}

test('map collision preserves objective approaches and keeps both river crossings gated', () => {
  const safeBank = walkableCells(2);
  assert.equal(safeBank.some(({ x, z }) => z < river.center(x)), false);
  for (const site of [sites.rowan, sites.guild, sites.bench, { x: 0, z: -3.5 }, ...resourceNodes, ...caches.slice(0, 2)]) {
    assert.ok(safeBank.some(cell => distance(site, cell) < (site.range ?? 2.3)), `could not reach ${JSON.stringify(site)}`);
  }
  const farBank = walkableCells(3);
  for (const site of [sites.altar, sites.beacon, ...encounters, ...caches.slice(2)]) {
    assert.ok(farBank.some(cell => distance(site, cell) < 2.3), `could not reach ${JSON.stringify(site)}`);
  }
  for (const bridge of bridges) {
    assert.equal(isWalkable(bridge.x, bridge.z, bridge.stage - 1, obstacles), false);
    assert.equal(isWalkable(bridge.x, bridge.z, bridge.stage, obstacles), true);
  }
  for (const x of [bounds.minX + 0.7, -26, 23, bounds.maxX - 0.7]) {
    assert.equal(isWalkable(x, river.center(x), 6, obstacles), false);
  }
  assert.equal(snowCover(spawn.x, spawn.z), 0);
  assert.equal(snowCover(sites.beacon.x, sites.beacon.z), 1);
  assert.ok(groundHeight(sites.beacon.x, sites.beacon.z) - groundHeight(spawn.x, spawn.z) > 4);
});

test('optional healing and defeat preserve one-time rewards and resume safely', () => {
  const progress = freshProgress();
  progress.stage = 3;
  const game = new Expedition(progress, obstacles, { save() {}, tell() {} });
  visit(game, caches[0]);
  visit(game, caches[0]);
  assert.equal(inventory(progress).salve, 1);
  game.player.health = 25;
  game.useSalve();
  game.useSalve();
  assert.equal(game.player.health, 65);
  assert.equal(inventory(progress).salve, 0);
  const enemy = game.enemies[0];
  enemy.health = 11;
  game.recoverPlayer();
  assert.equal(enemy.health, enemy.stats.health);
  assert.equal(game.player.health, game.maxHealth);
  assert.equal(progress.stage, 3);
  assert.equal(progress.found.length, 1);
  assert.throws(() => decodeProgress('{"version":2,"stage":4}'), /Unsupported/);
});

test('an active dodge avoids a telegraphed strike and has a recovery window', () => {
  const progress = freshProgress();
  progress.stage = 3;
  const create = () => new Expedition(progress, obstacles, { save() {}, tell() {} });
  for (const rolling of [false, true]) {
    const game = create();
    const enemy = game.enemies[0];
    Object.assign(game.player, { x: enemy.x, z: enemy.z + 1.55, facing: Math.PI });
    Object.assign(enemy, { phase: 'windup', timer: 0.045, facing: 0 });
    if (rolling) game.dodge();
    game.update(0.05, still);
    assert.equal(game.player.health, rolling ? game.maxHealth : game.maxHealth - enemy.stats.damage);
    if (!rolling) continue;
    game.update(0.30, still);
    game.dodge();
    assert.equal(game.player.roll, 0);
    game.update(0.55, still);
    game.dodge();
    assert.ok(game.player.roll > 0);
  }
});

test('chopping and mining grant materials only after an uninterrupted action and remove collision', () => {
  const progress = freshProgress();
  progress.stage = 1;
  const game = new Expedition(progress, obstacles, {save() {}, tell() {}});
  for (const node of [resourceNodes[0], resourceNodes[3]]) {
    Object.assign(game.player, {x: node.x, z: node.z + 1.8});
    assert.equal(game.nearby().id, node.id);
    assert.equal(isWalkable(node.x,node.z,game.stage,game.obstacles),false);
    const before = inventory(progress)[node.kind];
    game.interact();
    assert.equal(game.harvest.node.id,node.id);
    game.interact();
    game.attack();
    assert.equal(game.player.swing,0);
    game.update(harvestDuration / 2, still);
    assert.equal(inventory(progress)[node.kind],before);
    game.update(0.03,{x:0,z:1});
    assert.equal(game.harvest,null);
    assert.equal(inventory(progress)[node.kind],before);
    Object.assign(game.player,{x:node.x,z:node.z+1.8});
    game.interact();
    for(let i=0;i<40;i++)game.update(0.03,still);
    assert.equal(inventory(progress)[node.kind],before+2);
    assert.equal(game.isResourceAvailable(node),false);
    assert.equal(isWalkable(node.x,node.z,game.stage,game.obstacles),true);
    game.interact();
    assert.equal(game.harvest,null);
  }
});

test('resource regeneration waits until the player clears the footprint', () => {
  const progress = freshProgress();
  progress.stage = 2;
  const node = resourceNodes[0];
  progress.gathered.push(node.id);
  progress.territory.cooldowns[node.id] = Date.now() + 30000;
  const game = new Expedition(progress,obstacles,{save(){},tell(){}});
  Object.assign(game.player,{x:node.x,z:node.z});
  game.refreshResourceNodes(progress.territory.cooldowns[node.id]+1);
  assert.equal(game.isResourceAvailable(node),false);
  assert.equal(isWalkable(node.x,node.z,game.stage,game.obstacles),true);
  Object.assign(game.player,{x:node.x,z:node.z+2});
  game.refreshResourceNodes(progress.territory.cooldowns[node.id]+1);
  assert.equal(game.isResourceAvailable(node),true);
  assert.equal(isWalkable(node.x,node.z,game.stage,game.obstacles),false);
});
