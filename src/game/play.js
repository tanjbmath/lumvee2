import { bridges, caches, districts, distance, encounters, isWalkable, resourceNodes, resourceTypes, sites, spawn } from '../forest/map.js';
import { canCraft, chipGoal, collectedChips, inventory, supplies, yieldPerNode } from '../forest/progression.js';
import { creditGuildPractice, currentClass, freshGuildKnowledge, guildCost, isClass } from './classes.js';

import { buildings, plots, territorySite, inHomestead, freshTerritory, canBuild, placedObjects, resourceAvailable, gatherResource, normalizePose, withinTerritory, overlapsPlacement, footprintRadius, territoryBounds } from './territory.js';

export const harvestDuration = 1.05;

export const enemyTypes = {
  sentry: { name: 'Moss Sentry', health: 70, speed: 2.7, aggro: 7, reach: 2.1, windup: 0.7, recovery: 1.05, damage: 17 },
  warden: { name: 'Moss Warden', health: 156, speed: 2.45, aggro: 10, reach: 3.05, windup: 0.95, recovery: 1.45, damage: 29 },
};

const direction = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const northCamp = { x: 2, z: -16.6 };
const angleDifference = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Expedition {
  constructor(progress, obstacles, { save, tell }) {
    this.progress = progress;
    this.progress.territory ??= freshTerritory();
    this.staticObstacles = [...obstacles];
    this.refreshTerritoryObstacles();
    this.save = save;
    this.tell = tell;
    this.player = { ...(progress.stage >= 4 && progress.stage < 6 ? northCamp : spawn), health: this.maxHealth,
      facing: Math.PI, moving: false, swing: 0, roll: 0, rollCooldown: 0, hurt: 0, spell: null };
    this.harvest = null;
    this.recentHarvest = null;
    this.activeResources = new Set();
    this.refreshResourceNodes();
    this.enemies = encounters.map(home => ({ ...home, home, stats: enemyTypes[home.type],
      health: progress.defeated.includes(home.id) ? 0 : enemyTypes[home.type].health,
      facing: 0, phase: 'idle', timer: 0, hitFlash: 0 }));
    this.region = 'Embercamp';
  }

  get stage() { return this.progress.stage; }
  get classId() { return this.progress.classId ?? 'scout'; }
  get classStats() { return currentClass(this.progress); }
  get maxHealth() { return this.classStats.health; }

  chooseStartingClass(id) {
    if (this.progress.classId || !isClass(id)) return false;
    this.progress.classId = id;
    this.player.health = this.maxHealth;
    this.save(this.progress);
    return true;
  }

  requestClassChange(id) {
    if (distance(this.player, sites.guild) > sites.guild.range || !this.progress.classId
      || !isClass(id) || id === this.classId || this.progress.classChange) return false;
    this.progress.classChange = { id: crypto.randomUUID(), target: id, startedAt: Date.now(), completions: [] };
    this.save(this.progress);
    return true;
  }

  cancelClassChange() {
    if (distance(this.player, sites.guild) > sites.guild.range || !this.progress.classChange) return false;
    this.progress.classChange = null;
    this.save(this.progress);
    return true;
  }

  acceptGuildPractice(completion) {
    if (!creditGuildPractice(this.progress.classChange, completion)) return false;
    this.save(this.progress);
    return true;
  }

  confirmClassChange() {
    const request = this.progress.classChange;
    if (!request || distance(this.player, sites.guild) > sites.guild.range || inventory(this.progress).gold < guildCost.gold
      || freshGuildKnowledge(request) < guildCost.knowledge) return false;
    const healthRatio = this.player.health / this.maxHealth;
    this.progress.goldSpent += guildCost.gold;
    this.progress.classId = request.target;
    this.progress.classChange = null;
    Object.assign(this.player, { health: Math.ceil(this.maxHealth * healthRatio), swing: 0, roll: 0, hurt: 0, spell: null });
    this.save(this.progress);
    this.tell('Class changed', `You are now a ${this.classStats.name}.`);
    return true;
  }

  refreshTerritoryObstacles() {
    const placed = placedObjects(this.progress.territory);
    this.territoryObstacles = placed;
    this.refreshObstacles();
    this.buildingSites = placed.filter(item => item.action).map(item => ({
      ...item, type: 'building', range: item.radius + 1.6, labelHeight: item.size + 0.25,
    }));
  }

  refreshObstacles() {
    this.obstacles = [...this.staticObstacles, ...this.territoryObstacles,
      ...resourceNodes.filter(node => this.activeResources?.has(node.id)).map(node => ({
        x: node.x, z: node.z, radius: resourceTypes[node.kind].radius,
      }))];
  }

  refreshResourceNodes(now = Date.now()) {
    let changed = false;
    for (const node of resourceNodes) {
      const present = this.activeResources.has(node.id);
      const available = resourceAvailable(this.progress, node, now);
      // Do not regrow an obstacle around the player if they stand on its former footprint.
      const clear = distance(this.player, node) >= resourceTypes[node.kind].radius + 0.6;
      const next = available && (present || clear);
      if (present === next) continue;
      if (next) this.activeResources.add(node.id);
      else this.activeResources.delete(node.id);
      changed = true;
    }
    if (changed) this.refreshObstacles();
  }

  get atHomestead() { return this.stage >= 2 && distance(this.player, territorySite) <= territorySite.range; }

  atBuilding(kind) {
    return this.stage >= 2 && this.buildingSites.some(site => site.kind === kind && distance(this.player, site) <= site.range);
  }

  isResourceAvailable(node) { return this.activeResources.has(node.id); }

  canPurchase(kind) {
    if (!Object.hasOwn(buildings, kind)) return false;
    const required = buildings[kind].requires;
    return (required ? this.atBuilding(required) : this.atHomestead) && canBuild(this.progress.territory, inventory(this.progress), kind);
  }

  placementIssue(kind, rawPose, moving = null) {
    if (!Object.hasOwn(buildings, kind)) return 'Building unavailable.';
    const required = buildings[kind].requires;
    if (moving !== null ? !this.atHomestead : required ? !this.atBuilding(required) : !this.atHomestead) {
      return moving === null && required ? 'Visit the workshop first.' : 'Visit the construction signpost first.';
    }
    const placed = this.progress.territory.placed;
    if (moving === null ? !this.canPurchase(kind) : !placed.some(item => item.slot === moving && item.kind === kind)) return 'Building unavailable.';
    const pose = normalizePose(rawPose);
    if (!pose || !withinTerritory(pose, kind)) return 'Stay inside the homestead.';
    const radius = footprintRadius(kind);
    if (distance(this.player, pose) < radius + 0.8 || distance(territorySite, pose) < radius + 1.4) return 'Keep the entrance and player clear.';
    if (!isWalkable(pose.x, pose.z, this.stage, this.staticObstacles, radius + 0.4)) return 'This area is blocked.';
    if (placed.some(other => other.slot !== moving && overlapsPlacement(pose, kind, other))) return 'Leave room between buildings.';
    return '';
  }

  suggestPlacement(kind) {
    const candidates = [...plots];
    const b = territoryBounds;
    for (let z = b.minZ + 1; z < b.maxZ; z += 1)
      for (let x = b.minX + 1; x < b.maxX; x += 1) candidates.push({ x, z });
    return candidates.map(({ x, z }) => ({ x, z, angle: 0 })).find(pose => !this.placementIssue(kind, pose))
      ?? { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, angle: 0 };
  }

  confirmPlacement(kind, rawPose, moving = null) {
    if (this.placementIssue(kind, rawPose, moving)) return false;
    const pose = normalizePose(rawPose);
    const placed = this.progress.territory.placed;
    if (moving === null) {
      const slot = plots.find(plot => !placed.some(item => item.slot === plot.id)).id;
      placed.push({ slot, kind, ...pose });
    } else Object.assign(placed.find(item => item.slot === moving), pose);
    this.refreshTerritoryObstacles();
    this.save(this.progress);
    this.tell('Homestead', buildings[kind].name + (moving === null ? ' built!' : ' moved!'));
    return true;
  }

  // Compatibility helpers for legacy callers; the editor uses free coordinates.
  canPlace(slot, kind) {
    return !!plots[slot] && !this.placementIssue(kind, { ...plots[slot], angle: 0 });
  }
  build(slot, kind) {
    return !!plots[slot] && this.confirmPlacement(kind, { ...plots[slot], angle: 0 });
  }
  moveBuilding(from, to) {
    const item = this.progress.territory.placed.find(item => item.slot === from);
    return !!item && !!plots[to] && this.confirmPlacement(item.kind, { ...plots[to], angle: item.angle }, from);
  }

  restAtHome() {
    if (!this.atBuilding('cottage')) return false;
    this.player.health = this.maxHealth;
    this.tell('Home sweet home', 'Health restored.');
    return true;
  }

  objective() {
    if (this.stage === 0) return [sites.rowan];
    if (this.stage === 1) {
      const bag = inventory(this.progress);
      if (canCraft(this.progress)) return [sites.bench];
      return resourceNodes.filter(node => bag[node.kind] < supplies[node.kind] && !this.progress.gathered.includes(node.id));
    }
    if (this.stage === 2) return [sites.bridge];
    if (this.stage === 3) return this.enemies.filter(enemy => enemy.type === 'sentry' && enemy.health > 0);
    if (this.stage === 4) return [this.enemies.find(enemy => enemy.type === 'warden')];
    if (this.stage === 5) return [sites.beacon];
    return [];
  }

  nearby() {
    if (this.harvest) return null;
    const bridgeApproach = { ...sites.bridge, z: -3.5, action: 'Repair crossing', range: 3.0, type: 'bridge' };
    const options = [
      { ...sites.rowan, action: 'Talk to Rowan', range: 2.75, type: 'rowan' },
      { ...sites.guild, action: 'Visit the guild', type: 'guild' },
      { ...sites.bench, action: 'Use workbench', range: 3.15, type: 'bench' },
      bridgeApproach,
      { ...sites.altar, action: 'Rest at the waystone', range: 2.8, type: 'altar' },
      { ...sites.beacon, action: this.stage === 6 ? 'Inspect beacon' : 'Kindle beacon', range: 3.6, type: 'beacon' },
      ...(this.stage >= 2 ? [{ ...territorySite, action: 'Manage construction', type: 'territory' }, ...this.buildingSites] : []),
      ...resourceNodes.filter(node => this.isResourceAvailable(node)).map(node => ({ ...node,
        action: resourceTypes[node.kind].action, radius: resourceTypes[node.kind].radius, range: resourceTypes[node.kind].radius + 1.65, type: 'resource' })),
      ...caches.filter(cache => !this.progress.found.includes(cache.id)).map(cache => ({ ...cache,
        action: 'Open trail cache', range: 2.65, type: 'cache' })),
    ];
    // Score functional buildings by distance to their accessible footprint, not their inaccessible center.
    const proximity = site => Math.max(0, distance(site, this.player) - (['building', 'resource'].includes(site.type) ? site.radius : 0));
    return options.filter(site => (site.type !== 'bridge' || this.stage < 3) && distance(site, this.player) <= site.range)
      .reduce((best, site) => !best || proximity(site) < proximity(best) ? site : best, null);
  }

  interact() {
    if (this.harvest) return;
    this.refreshResourceNodes();
    const site = this.nearby();
    if (!site) return;
    switch (site.type) {
      case 'guild': return 'guild';
      case 'territory': return 'territory';
      case 'building':
        if (site.kind === 'cottage') this.restAtHome();
        if (site.kind === 'workshop') return 'workshop';
        break;
      case 'rowan':
        if (this.stage === 0) {
          this.progress.stage = 1;
          this.save(this.progress);
          this.tell('Rowan', 'The crossing needs a brace. Chop trees in the west grove for lumber and mine rocks at the east ridge for flint.');
        } else {
          this.player.health = this.maxHealth;
          this.tell('Rowan', this.stage === 6 ? 'I saw the beacon from camp. Welcome home, trailkeeper.' : 'Take a breath by the fire. Keep to the paths until you reach the crossing.');
        }
        break;
      case 'bench':
        if (!canCraft(this.progress)) {
          this.tell('Workbench', this.stage >= 2 ? 'Your upgraded gear is ready for the far bank.' : 'Bring 4 wood and 4 flint for a bridge brace and a gear upgrade.');
          break;
        }
        this.progress.stage = 2;
        this.save(this.progress);
        this.tell('Tools ready', `Crafted a bridge brace and equipped your ${this.classStats.kit.toLowerCase()}.`);
        break;
      case 'bridge':
        if (this.stage !== 2) {
          this.tell('Alder Crossing', 'A missing brace makes the bridge unsafe. Craft a replacement at camp.');
          break;
        }
        this.progress.stage = 3;
        this.save(this.progress);
        this.tell('Crossing repaired', 'The trail into Mossward is open.');
        break;
      case 'resource':
        this.startHarvest(site);
        break;
      case 'cache':
        this.progress.found.push(site.id);
        this.save(this.progress);
        this.tell('Trail cache found', 'Added one healing salve and 10 gold to your satchel.');
        break;
      case 'altar':
        if (this.enemies.some(enemy => enemy.health > 0 && ['chase', 'windup'].includes(enemy.phase) && distance(enemy, this.player) < 9)) {
          this.tell('Wayfarer’s rest', 'Lose the pursuing sentry before you rest.');
          break;
        }
        this.player.health = this.maxHealth;
        this.tell('Wayfarer’s rest', 'Health restored.');
        break;
      case 'beacon':
        if (this.stage !== 5) {
          this.tell('Heartwood Beacon', this.stage >= 6 ? 'The flame is guiding travellers home.' : 'The beacon needs the Heartwood Seal from the Moss Warden.');
          break;
        }
        this.progress.stage = 6;
        this.save(this.progress);
        this.tell('Heartwood rekindled', 'The Eastbank Footbridge is open. You can keep exploring or return to Rowan.');
        break;
    }
  }

  startHarvest(site) {
    const node = resourceNodes.find(item => item.id === site.id);
    if (!node || this.harvest || this.player.swing > 0 || this.player.roll > 0 || this.player.hurt > 0
      || !this.isResourceAvailable(node) || distance(this.player, node) > resourceTypes[node.kind].radius + 1.65) return false;
    this.harvest = { node, remaining: harvestDuration };
    this.player.facing = direction(this.player, node);
    this.player.moving = false;
    this.player.spell = null;
    return true;
  }

  updateHarvest(dt, moving) {
    const work = this.harvest;
    if (!work) return;
    if (moving || this.player.hurt > 0 || !this.isResourceAvailable(work.node)
      || distance(this.player, work.node) > resourceTypes[work.node.kind].radius + 1.65) {
      this.harvest = null;
      return;
    }
    work.remaining -= dt;
    if (work.remaining > 0) return;
    this.harvest = null;
    if (!gatherResource(this.progress, work.node, yieldPerNode)) return;
    this.recentHarvest = { node: work.node, remaining: 0.65 };
    this.refreshResourceNodes();
    this.save(this.progress);
    this.tell(work.node.kind === 'wood' ? 'Tree chopped' : 'Stone mined', '+' + yieldPerNode + ' ' + resourceTypes[work.node.kind].material);
  }

  useSalve() {
    if (inventory(this.progress).salve < 1 || this.player.health >= this.maxHealth) return;
    this.progress.salvesUsed++;
    this.player.health = Math.min(this.maxHealth, this.player.health + 40);
    this.save(this.progress);
    this.tell('Healing salve', 'Restored up to 40 health.');
  }

  attack() {
    const player = this.player;
    if (this.harvest || player.swing > 0 || player.roll > 0) return;
    const stats = this.classStats;
    player.swing = stats.attackTime;
    const target = this.enemies.filter(enemy => enemy.health > 0 && distance(player, enemy) <= stats.reach
      && (distance(player, enemy) < 1.05 || angleDifference(player.facing, direction(player, enemy)) < 1.35)
      && (this.classId !== 'mage' || this.clearSpellPath(player, enemy)))
      .sort((left, right) => distance(player, left) - distance(player, right))[0];
    if (this.classId === 'mage') {
      player.spell = { fromX: player.x, fromZ: player.z, x: target?.x ?? player.x + Math.sin(player.facing) * stats.reach,
        z: target?.z ?? player.z + Math.cos(player.facing) * stats.reach, time: 0.3 };
    }
    if (!target) return;
    if (target.type === 'warden' && this.stage < 4) {
      this.tell('Rune ward', 'Recover two rune chips to break the Warden’s ward.');
      return;
    }
    player.facing = direction(player, target);
    target.health = Math.max(0, target.health - (this.stage >= 2 ? stats.kitDamage : stats.startingDamage));
    target.hitFlash = 0.27;
    if (target.health > 0) {
      if (target.phase === 'idle' || target.phase === 'return') target.phase = 'chase';
      return;
    }
    this.progress.defeated.push(target.id);
    if (target.type === 'warden') {
      this.progress.stage = 5;
      this.tell('Warden defeated', 'Earned 26 gold. Follow the mountain trail to Heartwood Beacon.');
    } else if (this.stage === 3 && collectedChips(this.progress) >= chipGoal) {
      this.progress.stage = 4;
      this.tell('Rune ward broken', 'Earned 9 gold. The chips open the way to the Moss Warden.');
    } else {
      this.tell('Sentry defeated', this.stage === 3 ? 'Recovered a rune chip and 9 gold.' : 'Earned 9 gold and cleared the trail.');
    }
    this.save(this.progress);
  }

  dodge() {
    if (this.harvest || this.player.rollCooldown > 0) return;
    this.player.roll = 0.28;
    this.player.rollCooldown = this.classStats.dodgeTime;
    this.player.rollDirection = this.player.facing;
  }

  clearSpellPath(from, to) {
    const length = distance(from, to);
    for (let step = 0.5; step < length - 0.2; step += 0.42) {
      const x = from.x + (to.x - from.x) * step / length;
      const z = from.z + (to.z - from.z) * step / length;
      if (this.obstacles.some(obstacle => Math.hypot(obstacle.x - x, obstacle.z - z) < obstacle.radius * 0.80)) return false;
    }
    return true;
  }

  move(object, dx, dz, radius) {
    const x = object.x + dx;
    const z = object.z + dz;
    if (isWalkable(x, object.z, this.stage, this.obstacles, radius)) object.x = x;
    if (isWalkable(object.x, z, this.stage, this.obstacles, radius)) object.z = z;
  }

  update(dt, movement) {
    const player = this.player;
    for (const timer of ['swing', 'roll', 'rollCooldown', 'hurt']) player[timer] = Math.max(0, player[timer] - dt);
    if (player.spell && (player.spell.time -= dt) <= 0) player.spell = null;
    this.refreshResourceNodes();
    if (this.recentHarvest && (this.recentHarvest.remaining -= dt) <= 0) this.recentHarvest = null;
    const moving = Math.hypot(movement.x, movement.z) > 0.08;
    this.updateHarvest(dt, moving);
    player.moving = moving && !this.harvest && player.swing < 0.22;
    if (player.moving) player.facing = Math.atan2(movement.x, movement.z);
    if (player.roll > 0) {
      this.move(player, Math.sin(player.rollDirection) * dt * 12, Math.cos(player.rollDirection) * dt * 12);
    } else if (player.moving) {
      this.move(player, movement.x * dt * this.classStats.speed, movement.z * dt * this.classStats.speed);
    }
    for (const enemy of this.enemies) this.updateEnemy(enemy, dt);
    const closest = districts.reduce((best, district) => distance(district, player) < distance(best, player) ? district : best);
    if (this.stage >= 2 && (inHomestead(player.x, player.z) || this.atHomestead)) this.region = 'My homestead';
    else if (distance(closest, player) < 17) this.region = closest.name;
    const discovered = districts.find(district => distance(district, player) < 8 && !this.progress.explored.includes(district.name));
    if (discovered) {
      this.progress.explored.push(discovered.name);
      this.save(this.progress);
    }
  }

  updateEnemy(enemy, dt) {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    if (enemy.health <= 0 || (enemy.type === 'warden' && this.stage < 4)) return;
    const { stats } = enemy;
    const player = this.player;
    const range = distance(enemy, player);
    const onFarBank = player.z < bridges[0].z - 4.4;
    if (enemy.phase === 'windup' || enemy.phase === 'recover') {
      enemy.timer -= dt;
      if (enemy.timer > 0) return;
      if (enemy.phase === 'windup') {
        if (onFarBank && range <= stats.reach + 0.35 && player.roll <= 0 && player.hurt <= 0
          && (enemy.type === 'warden' || angleDifference(enemy.facing, direction(enemy, player)) < 1.05)) {
          player.health = Math.max(0, player.health - stats.damage);
          player.hurt = 0.48;
          if (!player.health) {
            this.recoverPlayer();
            return;
          }
        }
        enemy.phase = 'recover';
        enemy.timer = stats.recovery;
        return;
      }
      enemy.phase = 'chase';
    }
    if (!onFarBank || distance(enemy.home, player) > stats.aggro + 5) {
      enemy.phase = distance(enemy, enemy.home) > 0.25 ? 'return' : 'idle';
    } else if (range < stats.aggro || enemy.phase === 'chase') {
      enemy.phase = 'chase';
    }
    if (enemy.phase === 'chase' && range <= stats.reach * 0.85) {
      enemy.phase = 'windup';
      enemy.facing = direction(enemy, player);
      enemy.timer = stats.windup;
    } else if (enemy.phase === 'chase' || enemy.phase === 'return') {
      const target = enemy.phase === 'chase' ? player : enemy.home;
      enemy.facing = direction(enemy, target);
      const stride = Math.min(distance(enemy, target), stats.speed * dt);
      this.move(enemy, Math.sin(enemy.facing) * stride, Math.cos(enemy.facing) * stride, 0.42);
    }
  }

  recoverPlayer() {
    this.harvest = null;
    Object.assign(this.player, this.stage >= 3 ? northCamp : spawn, { health: this.maxHealth, swing: 0, roll: 0, hurt: 0, spell: null });
    for (const enemy of this.enemies) {
      if (enemy.health > 0) Object.assign(enemy, { x: enemy.home.x, z: enemy.home.z,
        health: enemy.stats.health, phase: 'idle', timer: 0 });
    }
    this.tell('Back on your feet', 'You recovered at a safe spot and kept your supplies and completed objectives.');
  }
}
