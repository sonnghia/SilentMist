import { MONSTER_STUN_LOOK_SEC, getFlashlightStats } from '../public/engine/constants.js';
import { resolveCircleWallCollision } from '../public/generator/mapGenerator.js';

const MONSTER_RADIUS = 0.42;
const CATCH_DISTANCE = 1.25;
const LOCKER_CATCH_DISTANCE = 1.65;
const LOCKER_WITNESS_DISTANCE = 6.0;
const STUN_COVER_FACE_SEC = 2.0;
const JUMPSCARE_LOCK_SEC = 0.95;
const CATCH_COOLDOWN_SEC = 4.5;
const INITIAL_GRACE_SEC = 5.5;
const FLASHLIGHT_HIT_TIMEOUT_MS = 260;
const SNATCHER_COOLDOWN_MIN_SEC = 150.0;
const SNATCHER_COOLDOWN_MAX_SEC = 210.0;
const SNATCHER_INITIAL_MIN_SEC = 65.0;
const SNATCHER_INITIAL_MAX_SEC = 115.0;
const SNATCHER_LIFETIME_SEC = 25.0;
const SNATCHER_SIGHT_MAX_DIST = 16.5;

const MIMIC_LURE_PHRASES = [
  'Ở đây này...',
  'Nhanh lên, qua bên này...',
  'Ê, lại đây xem cái này...',
  'Cửa mở rồi, đi theo tôi...',
  'Tôi ở ngay phía trước này...',
  'Lại đây giúp tôi một tay...',
];

function dist2D(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

function normalizeAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function segmentIntersectsAABB(ax, az, bx, bz, box) {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < box.minX || ax > box.maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (box.minX - ax) * invD;
    let t2 = (box.maxX - ax) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < box.minZ || az > box.maxZ) return false;
  } else {
    const invD = 1 / dz;
    let t1 = (box.minZ - az) * invD;
    let t2 = (box.maxZ - az) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return tmax >= 0 && tmin <= 1;
}

function buildDoorCollider(door) {
  const halfW = (door.width || 1.4) * 0.5;
  const halfT = 0.16;
  const cx = door.position.x;
  const cz = door.position.z;
  const alongX = door.axis ? door.axis === 'x' : Math.abs(Math.sin(door.yaw || 0)) < 0.707;
  if (alongX) {
    return { minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfT, maxZ: cz + halfT };
  }
  return { minX: cx - halfT, maxX: cx + halfT, minZ: cz - halfW, maxZ: cz + halfW };
}

export class MonsterAI {
  constructor(mapData, callbacks = {}, options = {}) {
    this.mapData = mapData;
    this.config = mapData.config;
    this.callbacks = callbacks;

    this.id = options.id || 'primary';
    this.monsterType =
      options.monsterTypeOverride ||
      this.config?.monsterType ||
      this.config?.chapterInfo?.monsterType ||
      'shadow';
    this.hasHospitalAlarm = Boolean(this.config?.hasHospitalAlarm);
    this.hasTrailingBlackout = Boolean(this.config?.hasTrailingBlackout);
    this.isFinalNight = Boolean(this.config?.isFinalNight);
    this.doomsdayBoost = false;

    this.waypoints = Array.isArray(mapData.waypoints) ? mapData.waypoints : [];
    this.waypointIdToIndex = new Map();
    for (let i = 0; i < this.waypoints.length; i++) {
      const wp = this.waypoints[i];
      if (wp && wp.id !== undefined) {
        this.waypointIdToIndex.set(wp.id, i);
      }
    }

    this.walls = Array.isArray(mapData.walls) ? mapData.walls : [];
    this.propColliders = Array.isArray(mapData.props)
      ? mapData.props.map((p) => p && p.collider).filter(Boolean)
      : [];
    this.staticColliders = [...this.walls, ...this.propColliders];

    const spawn = options.spawnOverride || mapData.monsterSpawn || { x: 0, y: 0, z: 0 };
    this.x = spawn.x;
    this.y = spawn.y || 0;
    this.z = spawn.z;
    this.yaw = 0;
    this.speed = 0;

    // Climax (Màn 10, 20, 30, 40, 50) boosts aggression & senses on top of config scaling
    this.isClimax = Boolean(this.config?.isChapterClimax);
    this.patrolSpeed = this.config?.monsterPatrolSpeed || 2.1;
    this.chaseSpeed = this.config?.monsterChaseSpeed || 3.85;
    this.detectRange = this.config?.monsterDetectRange || 13.0;
    this.stunRetreatSec = this.config?.monsterStunRetreatSec || 7.5;

    // Slight speed balance when running dual-monster on Màn 40 so tunnels remain fair & intense
    if (this.config?.hasDualMineBlind && options.id === 'secondary') {
      this.patrolSpeed *= 0.92;
      this.chaseSpeed *= 0.94;
    }

    this.state = 'patrol'; // 'patrol' | 'chase' | 'stunned' | 'retreat' | 'jumpscare'
    this.stateTimer = 0;
    this.graceTimer = options.skipInitialGrace ? 0.6 : INITIAL_GRACE_SEC;
    this.catchCooldown = 0;

    this.targetPlayerId = null;
    this.lastKnownTargetPos = null;
    this.loseSightTimer = 0;
    this.investigateTarget = null; // { x, z, expiresAt }
    this.climaxHuntTimer = this.hasTrailingBlackout ? 6.5 : this.isClimax ? 10 : 999999;

    // Waypoint path state
    this.path = [];
    this.pathCursor = 0;
    this.repathTimer = 0;
    this.stuckTimer = 0;
    this.lastPosCheck = { x: this.x, z: this.z };

    // Flashlight stun state
    this.stunAccum = 0;
    this.stunProgress = 0;
    this.lastFlashlightHitMs = 0;
    this.activeFlashlightPlayers = new Map(); // playerId -> { time, intensity }

    // Compromised locker memory: playerId -> { lockerId, x, z, expiresAt }
    this.compromisedLockers = new Map();

    // Chapter 2 (blind_bandaged) sound-only hunting & listening state
    this.listening = false;
    this.listenTimer = 0;
    this.nextListenCooldown = 4.5 + Math.random() * 3.0;
    this.soundChasePos = null; // { x, z, expiresAt }
    this.hospitalAlarmTimer = this.hasHospitalAlarm ? 5.0 : 999999;

    // Chapter 3 (mimic) deception & distortion state
    this.mimicDistortion = 0;
    this.mimicFootstepTimer = 2.5 + Math.random() * 1.5;
    this.mimicVoiceTimer = 6.5 + Math.random() * 4.5;
    this.mimicPhraseCursor = 0;

    // Chapter 4 (mine_stalker) iron-bar scrape & lone-wolf isolated rage state
    this.isolatedRage = false;
    this.mineScrapeTimer = 2.4 + Math.random() * 1.6;

    // Chapter 5 (mist_entity) short-range blink teleport state
    this.blinkCooldown = 5.5 + Math.random() * 2.0;
    this.blinkTimer = 0;
    this.blinkAlpha = 1.0;

    // Secondary Abduction Monster: "Kẻ Kéo Bóng" (snatcher) — rare sight-triggered lurker (150–210s cooldown, 25s lifetime)
    this.snatcherCooldown = 0;
    this.snatcherActiveTimer = 0;
    if (this.monsterType === 'snatcher') {
      const initDelay =
        Number.isFinite(options.initialCooldownSec)
          ? options.initialCooldownSec
          : SNATCHER_INITIAL_MIN_SEC + Math.random() * (SNATCHER_INITIAL_MAX_SEC - SNATCHER_INITIAL_MIN_SEC);
      if (initDelay > 0) {
        this.state = 'hidden';
        this.snatcherCooldown = initDelay;
      } else {
        this.state = 'lurk';
        this.isTriggered = false;
        this.snatcherActiveTimer = SNATCHER_LIFETIME_SEC;
      }
      this.graceTimer = 0;
    }
  }

  enableDoomsdayBoost() {
    if (this.doomsdayBoost) return;
    this.doomsdayBoost = true;
    this.patrolSpeed *= 1.18;
    this.chaseSpeed *= 1.14;
    this.detectRange += 4.5;
    this.graceTimer = 0;
    this.climaxHuntTimer = Math.min(this.climaxHuntTimer, 3.5);
    this.blinkCooldown = Math.min(this.blinkCooldown, 3.0);
  }

  emitAudioCue(cue) {
    if (typeof this.callbacks.onAudioCue === 'function') {
      this.callbacks.onAudioCue({
        monsterId: this.id,
        monsterType: this.monsterType,
        timestamp: Date.now(),
        ...cue,
      });
    }
  }

  getNeighborIndices(wp) {
    if (!wp || !Array.isArray(wp.neighbors)) return [];
    const out = [];
    for (const n of wp.neighbors) {
      if (typeof n === 'number' && n >= 0 && n < this.waypoints.length) {
        out.push(n);
      } else if (this.waypointIdToIndex.has(n)) {
        out.push(this.waypointIdToIndex.get(n));
      }
    }
    return out;
  }

  findNearestWaypointIndex(x, z) {
    if (this.waypoints.length === 0) return -1;
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.waypoints.length; i++) {
      const wp = this.waypoints[i];
      const dx = wp.x - x;
      const dz = wp.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  findPath(startIdx, goalIdx) {
    if (startIdx < 0 || goalIdx < 0 || startIdx >= this.waypoints.length || goalIdx >= this.waypoints.length) {
      return [];
    }
    if (startIdx === goalIdx) return [goalIdx];

    const openSet = new Set([startIdx]);
    const cameFrom = new Map();
    const gScore = new Map([[startIdx, 0]]);
    const goalWp = this.waypoints[goalIdx];

    const heuristic = (idx) => {
      const wp = this.waypoints[idx];
      return Math.hypot(goalWp.x - wp.x, goalWp.z - wp.z);
    };

    const fScore = new Map([[startIdx, heuristic(startIdx)]]);

    while (openSet.size > 0) {
      let current = -1;
      let lowestF = Infinity;
      for (const idx of openSet) {
        const f = fScore.get(idx) ?? Infinity;
        if (f < lowestF) {
          lowestF = f;
          current = idx;
        }
      }
      if (current === -1) break;
      if (current === goalIdx) {
        const path = [current];
        while (cameFrom.has(current)) {
          current = cameFrom.get(current);
          path.push(current);
        }
        path.reverse();
        return path;
      }

      openSet.delete(current);
      const currWp = this.waypoints[current];
      const currG = gScore.get(current) ?? Infinity;

      for (const neighbor of this.getNeighborIndices(currWp)) {
        const nWp = this.waypoints[neighbor];
        const tentativeG = currG + Math.hypot(nWp.x - currWp.x, nWp.z - currWp.z);
        if (tentativeG < (gScore.get(neighbor) ?? Infinity)) {
          cameFrom.set(neighbor, current);
          gScore.set(neighbor, tentativeG);
          fScore.set(neighbor, tentativeG + heuristic(neighbor));
          openSet.add(neighbor);
        }
      }
    }

    return [goalIdx];
  }

  setPathToPoint(tx, tz) {
    if (this.waypoints.length === 0) {
      this.path = [];
      this.pathCursor = 0;
      return;
    }
    const startIdx = this.findNearestWaypointIndex(this.x, this.z);
    const goalIdx = this.findNearestWaypointIndex(tx, tz);
    this.path = this.findPath(startIdx, goalIdx);
    this.pathCursor = this.path.length > 1 ? 1 : 0;
  }

  pickPatrolWaypoint(players) {
    if (this.waypoints.length === 0) return;

    // On climax levels or Doomsday, periodically steer patrol toward active player sectors
    if ((this.isClimax || this.doomsdayBoost) && this.climaxHuntTimer <= 0 && players && players.size > 0) {
      const alive = [];
      for (const p of players.values()) {
        if (p.state === 'alive') alive.push(p);
      }
      if (alive.length > 0) {
        const chosen = alive[Math.floor(Math.random() * alive.length)];
        this.climaxHuntTimer = this.doomsdayBoost
          ? 4.8 + Math.random() * 2.5
          : this.hasTrailingBlackout
            ? 6.0 + Math.random() * 3.0
            : 11 + Math.random() * 6;
        this.setPathToPoint(chosen.x, chosen.z);
        return;
      }
    }

    const candidates = [];
    for (let i = 0; i < this.waypoints.length; i++) {
      const wp = this.waypoints[i];
      if (dist2D(this.x, this.z, wp.x, wp.z) >= 8.0) {
        candidates.push(i);
      }
    }
    const pool = candidates.length > 0 ? candidates : this.waypoints.map((_, i) => i);
    const goalIdx = pool[Math.floor(Math.random() * pool.length)];
    const startIdx = this.findNearestWaypointIndex(this.x, this.z);
    this.path = this.findPath(startIdx, goalIdx);
    this.pathCursor = this.path.length > 1 ? 1 : 0;
  }

  pickRetreatWaypoint(players, minDist = 14) {
    if (this.waypoints.length === 0) return;
    let bestIdx = 0;
    let bestScore = -Infinity;

    const living = [];
    if (players) {
      for (const p of players.values()) {
        if (p.state === 'alive' || p.state === 'hiding') living.push(p);
      }
    }

    for (let i = 0; i < this.waypoints.length; i++) {
      const wp = this.waypoints[i];
      let minPlayerDist = Infinity;
      for (const p of living) {
        const d = dist2D(wp.x, wp.z, p.x, p.z);
        if (d < minPlayerDist) minPlayerDist = d;
      }
      if (!Number.isFinite(minPlayerDist)) {
        minPlayerDist = dist2D(wp.x, wp.z, this.x, this.z);
      }
      const selfDist = dist2D(wp.x, wp.z, this.x, this.z);
      const score = minPlayerDist + (selfDist >= minDist ? 6 : 0) + Math.random() * 4;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const startIdx = this.findNearestWaypointIndex(this.x, this.z);
    this.path = this.findPath(startIdx, bestIdx);
    this.pathCursor = this.path.length > 1 ? 1 : 0;
  }

  hasLineOfSight(ax, az, bx, bz, doorsMap) {
    for (let i = 0; i < this.walls.length; i++) {
      if (segmentIntersectsAABB(ax, az, bx, bz, this.walls[i])) {
        return false;
      }
    }
    if (doorsMap) {
      const doors = doorsMap instanceof Map ? doorsMap.values() : doorsMap;
      for (const door of doors) {
        if (!door.open) {
          const box = buildDoorCollider(door);
          if (segmentIntersectsAABB(ax, az, bx, bz, box)) {
            return false;
          }
        }
      }
    }
    return true;
  }

  getBlindHearingRadius(kind, fallbackRadius) {
    // Reduced ~23% for fairer stealth experience
    switch (kind) {
      case 'run':
        return 20;
      case 'exhausted':
        return 21.5;
      case 'door':
        return 18.5;
      case 'steam_valve':
      case 'generator_start':
        return 21.5;
      case 'puzzle_noise':
      case 'puzzle_error':
      case 'relic_error':
        return 17;
      case 'locker':
        return 11;
      case 'walk':
        return 3.4;
      default:
        return Math.max(12, fallbackRadius * 1.15);
    }
  }

  hearNoise(x, z, radius = 9.0, sourcePlayerId = null, kind = 'footstep', nowMs = Date.now()) {
    if (this.state === 'stunned' || this.state === 'retreat' || this.state === 'jumpscare') return;
    if (this.graceTimer > 0) return;

    // Chapter 2 (and Màn 40 secondary): Kẻ Mù Băng Gạc hunts exclusively by audio!
    if (this.monsterType === 'blind_bandaged') {
      const baseRadius = this.getBlindHearingRadius(kind, radius);
      const effectiveRadius = baseRadius * (this.hasHospitalAlarm ? 1.15 : 1.0);
      const d = dist2D(this.x, this.z, x, z);
      if (d > effectiveRadius) return;

      this.listening = false;
      this.listenTimer = 0;

      const isLoud =
        kind === 'run' ||
        kind === 'exhausted' ||
        kind === 'door' ||
        kind === 'steam_valve' ||
        kind === 'generator_start' ||
        kind === 'puzzle_noise' ||
        kind === 'puzzle_error' ||
        kind === 'relic_error' ||
        d <= 6.0;

      if (isLoud) {
        this.state = 'chase';
        this.soundChasePos = {
          x,
          z,
          expiresAt: nowMs + (this.hasHospitalAlarm ? 7500 : 5800),
        };
        this.lastKnownTargetPos = { x, z };
        this.investigateTarget = null;
        this.setPathToPoint(x, z);
        this.repathTimer = 0.25;
      } else {
        this.investigateTarget = { x, z, expiresAt: nowMs + 6500 };
        this.setPathToPoint(x, z);
      }
      return;
    }

    // Standard (Ch1/4/5) & Mimic (Ch3) hearing (-22% radius)
    const effectiveRadius = radius * 0.78 * (this.isClimax || this.doomsdayBoost ? 1.24 : 1.0);
    const d = dist2D(this.x, this.z, x, z);
    if (d > effectiveRadius) return;

    if (this.state === 'patrol') {
      this.investigateTarget = { x, z, expiresAt: nowMs + (this.isClimax ? 9500 : 7000) };
      this.setPathToPoint(x, z);
      if (
        d < 5.5 &&
        sourcePlayerId &&
        (kind === 'run' || kind === 'exhausted' || kind === 'door' || kind === 'generator_start')
      ) {
        this.lastKnownTargetPos = { x, z };
      }
    } else if (this.state === 'chase' && sourcePlayerId === this.targetPlayerId) {
      this.lastKnownTargetPos = { x, z };
      this.loseSightTimer = Math.max(this.loseSightTimer, this.isClimax ? 6.5 : 4.5);
    }
  }

  notifyPlayerEnteredLocker(playerId, lockerId, x, z, doorsMap, nowMs = Date.now()) {
    if (this.state === 'stunned' || this.state === 'retreat' || this.state === 'jumpscare') return;

    if (this.monsterType === 'blind_bandaged') {
      const d = dist2D(this.x, this.z, x, z);
      if (this.state === 'chase' && d < 4.2) {
        this.compromisedLockers.set(playerId, {
          lockerId,
          x,
          z,
          expiresAt: nowMs + 14000,
        });
      }
      return;
    }

    const d = dist2D(this.x, this.z, x, z);
    const wasChasing = this.state === 'chase' && (this.targetPlayerId === playerId || d < LOCKER_WITNESS_DISTANCE);
    if (wasChasing && d < LOCKER_WITNESS_DISTANCE && this.hasLineOfSight(this.x, this.z, x, z, doorsMap)) {
      this.compromisedLockers.set(playerId, {
        lockerId,
        x,
        z,
        expiresAt: nowMs + 18000,
      });
    } else if (this.targetPlayerId === playerId) {
      this.targetPlayerId = null;
      this.investigateTarget = { x, z, expiresAt: nowMs + 4500 };
    }
  }

  notifyPlayerExitedLocker(playerId) {
    this.compromisedLockers.delete(playerId);
  }

  registerFlashlightHit(player, intensity = 1.0, doorsMap = null, nowMs = Date.now()) {
    // Chapter 2 (blind_bandaged) & Secondary (snatcher) are not stunned by flashlight
    if (this.monsterType === 'blind_bandaged' || this.monsterType === 'snatcher') return false;

    if (this.state === 'stunned' || this.state === 'retreat' || this.state === 'jumpscare') return false;
    if (!player || player.state !== 'alive' || !player.flashlightOn) return false;

    const flStats = getFlashlightStats(player.upgrades?.flashlightLevel || 1);
    const maxRange = flStats.distance || 48;
    const d = dist2D(this.x, this.z, player.x, player.z);
    if (d > maxRange) return false;

    if (!this.hasLineOfSight(player.x, player.z, this.x, this.z, doorsMap)) {
      return false;
    }

    const baseIntensity = Math.max(0.5, Math.min(1.5, Number(intensity) || 1.0));
    const upgradedIntensity = baseIntensity * (flStats.stunSpeedMultiplier || 1.0);
    this.lastFlashlightHitMs = nowMs;
    this.activeFlashlightPlayers.set(player.id, {
      time: nowMs,
      intensity: upgradedIntensity,
    });
    return true;
  }

  detectBestTarget(players, doorsMap, nowMs) {
    // Chapter 2: Kẻ Mù Băng Gạc is 100% blind — NEVER uses visual sight/FOV detection!
    if (this.monsterType === 'blind_bandaged') {
      return null;
    }

    let bestPlayer = null;
    let bestScore = Infinity;

    for (const player of players.values()) {
      if (!player || player.state === 'dead' || player.state === 'downed') continue;
      if (player.invulnerableUntil && player.invulnerableUntil > nowMs) continue;

      if (player.state === 'hiding') {
        const comp = this.compromisedLockers.get(player.id);
        if (!comp || comp.expiresAt < nowMs || comp.lockerId !== player.hidingLockerId) {
          this.compromisedLockers.delete(player.id);
          continue;
        }
        const d = dist2D(this.x, this.z, comp.x, comp.z);
        if (d < bestScore) {
          bestScore = d;
          bestPlayer = player;
        }
        continue;
      }

      const d = dist2D(this.x, this.z, player.x, player.z);
      const effectiveRange = this.detectRange * (player.flashlightOn ? 1.35 : 1.0);
      if (d > effectiveRange) continue;

      const angleToPlayer = Math.atan2(player.x - this.x, player.z - this.z);
      const angleDiff = Math.abs(normalizeAngle(angleToPlayer - this.yaw));
      const maxFov = this.isClimax || this.doomsdayBoost ? 1.65 : 1.36;
      const inSightCone = d < 3.4 || angleDiff <= maxFov || this.targetPlayerId === player.id;

      if (!inSightCone) continue;
      if (!this.hasLineOfSight(this.x, this.z, player.x, player.z, doorsMap)) continue;

      const score = d - (this.targetPlayerId === player.id ? 1.5 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestPlayer = player;
      }
    }

    return bestPlayer;
  }

  moveTowards(tx, tz, moveSpeed, dt, doorsMap) {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-4) {
      this.speed = 0;
      return true;
    }

    const step = Math.min(d, moveSpeed * dt);
    const nx = this.x + (dx / d) * step;
    const nz = this.z + (dz / d) * step;

    // Open unlocked closed doors near monster (Mimic proactively opens doors from farther away!)
    if (doorsMap) {
      const doorOpenReach =
        this.monsterType === 'mimic' ? (this.hasTrailingBlackout ? 2.6 : 2.1) : 1.35;
      const doors = doorsMap instanceof Map ? doorsMap.values() : doorsMap;
      for (const door of doors) {
        if (!door.open && !door.locked) {
          if (dist2D(nx, nz, door.position.x, door.position.z) < doorOpenReach) {
            if (typeof this.callbacks.onOpenDoor === 'function') {
              this.callbacks.onOpenDoor(door.id);
            }
            if (this.monsterType === 'mimic') {
              this.emitAudioCue({
                kind: 'mimic_door',
                x: door.position.x,
                y: door.position.y || 0,
                z: door.position.z,
                doorId: door.id,
              });
            }
          }
        }
      }
    }

    const colliders = this.staticColliders;
    const resolved = resolveCircleWallCollision(nx, nz, MONSTER_RADIUS, colliders);
    const moved = dist2D(this.x, this.z, resolved.x, resolved.z);
    this.x = resolved.x;
    this.z = resolved.z;
    this.speed = dt > 0 ? moved / dt : 0;

    const targetYaw = Math.atan2(dx, dz);
    const diff = normalizeAngle(targetYaw - this.yaw);
    const turnRate = Math.min(1, dt * 8.5);
    this.yaw = normalizeAngle(this.yaw + diff * turnRate);

    return d <= 0.45;
  }

  followPath(moveSpeed, dt, doorsMap) {
    if (!this.path || this.pathCursor >= this.path.length) {
      this.speed = 0;
      return true;
    }
    const wp = this.waypoints[this.path[this.pathCursor]];
    if (!wp) {
      this.pathCursor++;
      return false;
    }
    const reached = this.moveTowards(wp.x, wp.z, moveSpeed, dt, doorsMap);
    if (reached) {
      this.pathCursor++;
    }
    return this.pathCursor >= this.path.length;
  }

  isPlayerIsolated(target, players) {
    if (!target || target.state !== 'alive') return false;
    const aliveOthers = [];
    for (const p of players.values()) {
      if (p.id !== target.id && p.state === 'alive') {
        aliveOthers.push(p);
      }
    }
    // Co-op: isolated if no living teammate is within 11m
    if (aliveOthers.length > 0) {
      for (const mate of aliveOthers) {
        if (dist2D(target.x, target.z, mate.x, mate.z) <= 11.0) {
          return false;
        }
      }
      return true;
    }
    // Solo: enraged during tight tunnel ambush away from initial spawn room
    const spawn = this.mapData.spawnPoints?.[0];
    const farFromSpawn = spawn ? dist2D(target.x, target.z, spawn.x, spawn.z) > 8.5 : true;
    const closeChase = dist2D(this.x, this.z, target.x, target.z) < 14.0;
    return farFromSpawn && closeChase;
  }

  updateMineStalkerEffects(dt, players) {
    if (this.monsterType !== 'mine_stalker') {
      this.isolatedRage = false;
      return;
    }

    if (this.state === 'chase' && this.targetPlayerId) {
      const target = players.get(this.targetPlayerId);
      this.isolatedRage = this.isPlayerIsolated(target, players);
    } else {
      this.isolatedRage = false;
    }

    if (this.state === 'stunned' || this.state === 'jumpscare' || this.graceTimer > 0) return;

    let nearestDist = Infinity;
    for (const p of players.values()) {
      if (p.state === 'alive' || p.state === 'hiding') {
        const d = dist2D(this.x, this.z, p.x, p.z);
        if (d < nearestDist) nearestDist = d;
      }
    }

    this.mineScrapeTimer -= dt;
    if (this.mineScrapeTimer <= 0 && this.speed > 0.35 && nearestDist < 32) {
      this.mineScrapeTimer = this.isolatedRage
        ? 1.45 + Math.random() * 0.8
        : this.state === 'chase'
          ? 1.9 + Math.random() * 0.9
          : 2.9 + Math.random() * 1.4;
      this.emitAudioCue({
        kind: 'mine_scrape',
        x: Number(this.x.toFixed(3)),
        y: Number(this.y.toFixed(3)),
        z: Number(this.z.toFixed(3)),
        intensity: this.isolatedRage ? 1.0 : this.state === 'chase' ? 0.85 : 0.55,
      });
    }
  }

  updateMistEntityEffects(dt, players, doorsMap) {
    if (this.monsterType !== 'mist_entity') {
      this.blinkTimer = 0;
      this.blinkAlpha = 1.0;
      return;
    }

    if (this.blinkTimer > 0) {
      this.blinkTimer = Math.max(0, this.blinkTimer - dt);
      const frac = 1 - this.blinkTimer / 0.55;
      this.blinkAlpha = Math.min(1.0, 0.15 + frac * 0.85);
    } else {
      this.blinkAlpha = 1.0;
    }

    if (this.blinkCooldown > 0) {
      this.blinkCooldown = Math.max(0, this.blinkCooldown - dt);
    }

    if (
      this.graceTimer > 0 ||
      this.blinkCooldown > 0 ||
      this.state === 'stunned' ||
      this.state === 'retreat' ||
      this.state === 'jumpscare'
    ) {
      return;
    }

    // Attempt short-range Blink when chasing or stalking in Doomsday
    if (this.state !== 'chase' && !this.doomsdayBoost) return;

    let target = this.targetPlayerId ? players.get(this.targetPlayerId) : null;
    if (!target || target.state !== 'alive') {
      let bestDist = Infinity;
      for (const p of players.values()) {
        if (p.state === 'alive') {
          const d = dist2D(this.x, this.z, p.x, p.z);
          if (d < bestDist) {
            bestDist = d;
            target = p;
          }
        }
      }
    }
    if (!target) return;

    const currentDist = dist2D(this.x, this.z, target.x, target.z);
    if (currentDist <= 5.5 || currentDist > 26.0) return;

    // Check if player is NOT looking directly at the Mist Entity (camera forward = -Z)
    const lookX = -Math.sin(target.yaw || 0);
    const lookZ = -Math.cos(target.yaw || 0);
    const toMX = (this.x - target.x) / currentDist;
    const toMZ = (this.z - target.z) / currentDist;
    const gazeDot = lookX * toMX + lookZ * toMZ;
    const hasLOS = this.hasLineOfSight(target.x, target.z, this.x, this.z, doorsMap);

    const unobserved = gazeDot < 0.45 || !hasLOS;
    if (!unobserved) return;

    // Find a valid waypoint 6..10.5m from monster that moves closer to target while staying >=3.8m away from any player
    let bestWp = null;
    let bestScore = Infinity;

    for (let i = 0; i < this.waypoints.length; i++) {
      const wp = this.waypoints[i];
      const jumpDist = dist2D(this.x, this.z, wp.x, wp.z);
      if (jumpDist < 6.0 || jumpDist > 10.5) continue;

      const newTargetDist = dist2D(wp.x, wp.z, target.x, target.z);
      if (newTargetDist >= currentDist - 1.5) continue;

      let safeFromAll = true;
      for (const p of players.values()) {
        if (p.state === 'alive' && dist2D(wp.x, wp.z, p.x, p.z) < 3.8) {
          safeFromAll = false;
          break;
        }
      }
      if (!safeFromAll) continue;

      if (newTargetDist < bestScore) {
        bestScore = newTargetDist;
        bestWp = wp;
      }
    }

    if (!bestWp) return;

    const oldX = this.x;
    const oldZ = this.z;
    this.emitAudioCue({
      kind: 'mist_blink',
      phase: 'leave',
      x: Number(oldX.toFixed(3)),
      y: 0.3,
      z: Number(oldZ.toFixed(3)),
    });

    this.x = bestWp.x;
    this.z = bestWp.z;
    this.yaw = Math.atan2(target.x - this.x, target.z - this.z);
    this.blinkTimer = 0.55;
    this.blinkAlpha = 0.15;
    this.blinkCooldown = this.doomsdayBoost ? 4.8 + Math.random() * 1.7 : 6.0 + Math.random() * 2.0;
    this.setPathToPoint(target.x, target.z);
    this.repathTimer = 0.35;

    this.emitAudioCue({
      kind: 'mist_blink',
      phase: 'arrive',
      x: Number(this.x.toFixed(3)),
      y: 0.3,
      z: Number(this.z.toFixed(3)),
    });
  }

  updateMimicEffects(dt, players) {
    if (this.monsterType !== 'mimic') {
      this.mimicDistortion = 0;
      return;
    }

    let nearestDist = Infinity;
    for (const p of players.values()) {
      if (p.state === 'alive' || p.state === 'hiding') {
        const d = dist2D(this.x, this.z, p.x, p.z);
        if (d < nearestDist) nearestDist = d;
      }
    }

    let targetDistortion = 0;
    if (this.state === 'jumpscare') {
      targetDistortion = 1.0;
    } else if (this.state === 'chase') {
      targetDistortion = Math.min(1.0, 0.7 + Math.max(0, 1 - nearestDist / 10) * 0.3);
    } else if (this.state === 'stunned' || this.state === 'retreat') {
      targetDistortion = 0.55;
    } else if (nearestDist < 11.5) {
      targetDistortion = Math.max(0, Math.min(0.68, (11.5 - nearestDist) / 8.0));
    }
    this.mimicDistortion += (targetDistortion - this.mimicDistortion) * Math.min(1, dt * 4.5);

    if (this.state === 'stunned' || this.state === 'jumpscare' || this.graceTimer > 0) return;

    this.mimicFootstepTimer -= dt;
    if (this.mimicFootstepTimer <= 0 && this.speed > 0.5 && nearestDist < 30) {
      this.mimicFootstepTimer = this.state === 'chase' ? 1.5 + Math.random() * 1.0 : 2.6 + Math.random() * 1.8;
      this.emitAudioCue({
        kind: 'mimic_footstep',
        x: Number(this.x.toFixed(3)),
        y: Number(this.y.toFixed(3)),
        z: Number(this.z.toFixed(3)),
      });
    }

    this.mimicVoiceTimer -= dt;
    if (this.mimicVoiceTimer <= 0 && nearestDist < 28) {
      const baseCooldown = this.hasTrailingBlackout ? 5.5 : 8.0;
      this.mimicVoiceTimer = baseCooldown + Math.random() * 4.5;
      const phraseIndex = this.mimicPhraseCursor % MIMIC_LURE_PHRASES.length;
      this.mimicPhraseCursor++;
      this.emitAudioCue({
        kind: 'mimic_voice',
        x: Number(this.x.toFixed(3)),
        y: Number(this.y.toFixed(3)),
        z: Number(this.z.toFixed(3)),
        phraseIndex,
        text: MIMIC_LURE_PHRASES[phraseIndex],
      });
    }
  }

  updateBlindMonster(dt, players, doorsMap, nowMs) {
    if (this.hasHospitalAlarm && this.graceTimer <= 0) {
      this.hospitalAlarmTimer -= dt;
      if (this.hospitalAlarmTimer <= 0) {
        this.hospitalAlarmTimer = 7.2 + Math.random() * 1.8;
        this.emitAudioCue({
          kind: 'hospital_alarm',
          x: Number(this.x.toFixed(3)),
          y: Number(this.y.toFixed(3)),
          z: Number(this.z.toFixed(3)),
          intensity: 1.0,
        });

        const alive = [];
        for (const p of players.values()) {
          if (p.state === 'alive') alive.push(p);
        }
        if (alive.length > 0 && this.state !== 'jumpscare' && this.state !== 'retreat') {
          const chosen = alive[Math.floor(Math.random() * alive.length)];
          const jitterX = chosen.x + (Math.random() - 0.5) * 4.5;
          const jitterZ = chosen.z + (Math.random() - 0.5) * 4.5;
          this.listening = false;
          this.listenTimer = 0;
          this.state = 'chase';
          this.soundChasePos = { x: jitterX, z: jitterZ, expiresAt: nowMs + 6500 };
          this.setPathToPoint(jitterX, jitterZ);
        }
      }
    }

    if (this.catchCooldown <= 0 && this.graceTimer <= 0) {
      for (const p of players.values()) {
        if (p.invulnerableUntil && p.invulnerableUntil > nowMs) continue;
        if (p.state === 'alive' && dist2D(this.x, this.z, p.x, p.z) <= CATCH_DISTANCE) {
          this.listening = false;
          this.triggerCatch(p);
          return;
        }
        if (p.state === 'hiding') {
          const comp = this.compromisedLockers.get(p.id);
          if (comp && comp.expiresAt >= nowMs && comp.lockerId === p.hidingLockerId) {
            if (dist2D(this.x, this.z, comp.x, comp.z) <= LOCKER_CATCH_DISTANCE) {
              this.listening = false;
              this.triggerCatch(p);
              return;
            }
          }
        }
      }
    }

    if (this.listening) {
      this.speed = 0;
      this.listenTimer -= dt;
      this.yaw = normalizeAngle(this.yaw + Math.sin(nowMs * 0.004) * dt * 0.9);
      if (this.listenTimer <= 0) {
        this.listening = false;
        this.nextListenCooldown = 5.0 + Math.random() * 3.5;
        if (this.state === 'patrol' && (this.path.length === 0 || this.pathCursor >= this.path.length)) {
          this.pickPatrolWaypoint(players);
        }
      }
      return;
    }

    if (this.state === 'chase') {
      if (!this.soundChasePos || nowMs > this.soundChasePos.expiresAt) {
        this.soundChasePos = null;
        this.state = 'patrol';
        this.enterBlindListenPause();
        return;
      }

      const dDest = dist2D(this.x, this.z, this.soundChasePos.x, this.soundChasePos.z);
      if (dDest < 1.1) {
        this.soundChasePos = null;
        this.state = 'patrol';
        this.enterBlindListenPause();
        return;
      }

      if (this.repathTimer <= 0 || this.pathCursor >= this.path.length) {
        this.setPathToPoint(this.soundChasePos.x, this.soundChasePos.z);
        this.repathTimer = 0.55;
      }
      const done = this.followPath(this.chaseSpeed, dt, doorsMap);
      if (done) {
        this.moveTowards(this.soundChasePos.x, this.soundChasePos.z, this.chaseSpeed, dt, doorsMap);
      }
      this.checkStuck(dt, players);
      return;
    }

    this.nextListenCooldown -= dt;
    if (this.nextListenCooldown <= 0 && !this.investigateTarget) {
      this.enterBlindListenPause();
      return;
    }

    if (this.investigateTarget) {
      if (nowMs > this.investigateTarget.expiresAt) {
        this.investigateTarget = null;
        this.enterBlindListenPause();
      } else {
        const dNoise = dist2D(this.x, this.z, this.investigateTarget.x, this.investigateTarget.z);
        if (dNoise < 1.2) {
          this.investigateTarget = null;
          this.enterBlindListenPause();
        } else {
          const done = this.followPath(this.patrolSpeed * 1.22, dt, doorsMap);
          if (done) {
            this.moveTowards(this.investigateTarget.x, this.investigateTarget.z, this.patrolSpeed * 1.22, dt, doorsMap);
          }
        }
      }
    } else {
      if (this.path.length === 0 || this.pathCursor >= this.path.length) {
        this.pickPatrolWaypoint(players);
      }
      this.followPath(this.patrolSpeed, dt, doorsMap);
    }

    this.checkStuck(dt, players);
  }

  enterBlindListenPause() {
    this.listening = true;
    this.listenTimer = this.hasHospitalAlarm ? 1.05 : 1.55;
    this.speed = 0;
    this.emitAudioCue({
      kind: 'blind_listen',
      x: Number(this.x.toFixed(3)),
      y: Number(this.y.toFixed(3)),
      z: Number(this.z.toFixed(3)),
    });
  }

  randomSnatcherCooldown() {
    return SNATCHER_COOLDOWN_MIN_SEC + Math.random() * (SNATCHER_COOLDOWN_MAX_SEC - SNATCHER_COOLDOWN_MIN_SEC);
  }

  pickSnatcherAmbushWaypoint(players, doorsMap) {
    if (this.waypoints.length === 0) return null;
    const alive = [];
    for (const p of players.values()) {
      if (p && p.state === 'alive') alive.push(p);
    }

    let bestWp = null;
    let bestScore = -Infinity;
    for (const wp of this.waypoints) {
      let minD = Infinity;
      let visibleNow = false;
      for (const p of alive) {
        const d = dist2D(wp.x, wp.z, p.x, p.z);
        if (d < minD) minD = d;
        if (d < 12 && this.hasLineOfSight(p.x, p.z, wp.x, wp.z, doorsMap)) {
          visibleNow = true;
        }
      }
      // Prefer shadowy corners/rooms/hallway turns 8.5m..20m away, NOT popping directly in front of player's eyes
      let score = Math.random() * 6;
      if (minD >= 8.5 && minD <= 20.0) score += 20;
      else if (minD < 6.0) score -= 40;
      else score += Math.max(0, 14 - Math.abs(minD - 14));
      if (visibleNow) score -= 18;
      if (score > bestScore) {
        bestScore = score;
        bestWp = wp;
      }
    }
    return bestWp || this.waypoints[Math.floor(Math.random() * this.waypoints.length)];
  }

  triggerSnatcherSightAbduct(player, doorsMap, nowMs = Date.now()) {
    if (this.monsterType !== 'snatcher') return false;
    if (this.state !== 'lurk') return false;
    if (this.isTriggered) return false; // lock: never re-trigger while an abduction is in progress
    if (!player || player.state !== 'alive') return false;
    if (player.invulnerableUntil && player.invulnerableUntil > nowMs) return false;

    const d = dist2D(this.x, this.z, player.x, player.z);
    if (d > SNATCHER_SIGHT_MAX_DIST) return false;
    if (!this.hasLineOfSight(player.x, player.z, this.x, this.z, doorsMap)) return false;

    // Confirmed direct sight line (no wall/door obstruction) -> lunge & abduct!
    this.isTriggered = true;
    this.state = 'vanish';
    this.stateTimer = 0.65;
    this.speed = 0;
    this.yaw = Math.atan2(player.x - this.x, player.z - this.z);
    this.targetPlayerId = null;

    if (typeof this.callbacks.onAbductPlayer === 'function') {
      this.callbacks.onAbductPlayer(player.id, {
        monsterId: this.id,
        monsterType: 'snatcher',
        x: this.x,
        y: this.y,
        z: this.z,
      });
    }
    return true;
  }

  updateSnatcher(dt, players, doorsMap, nowMs) {
    // Long rare cooldown (150–210s) while hidden between appearances (~2–3x per 15-min level)
    if (this.state === 'hidden') {
      this.speed = 0;
      this.snatcherCooldown -= dt;
      if (this.snatcherCooldown <= 0) {
        const wp = this.pickSnatcherAmbushWaypoint(players, doorsMap);
        if (wp) {
          this.x = wp.x;
          this.z = wp.z;
        }
        // Face nearest living player silently from the corner/room
        let nearest = null;
        let minD = Infinity;
        for (const p of players.values()) {
          if (p && p.state === 'alive') {
            const d = dist2D(this.x, this.z, p.x, p.z);
            if (d < minD) {
              minD = d;
              nearest = p;
            }
          }
        }
        if (nearest) {
          this.yaw = Math.atan2(nearest.x - this.x, nearest.z - this.z);
        }
        this.state = 'lurk';
        this.isTriggered = false;
        this.snatcherActiveTimer = SNATCHER_LIFETIME_SEC;
      }
      return;
    }

    // Dissolve into mist after abducting OR timing out -> enter 150–210s cooldown
    if (this.state === 'vanish') {
      this.speed = 0;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'hidden';
        this.snatcherCooldown = this.randomSnatcherCooldown();
        this.snatcherActiveTimer = 0;
        this.targetPlayerId = null;
      }
      return;
    }

    // Lurk silently in place (NO continuous chasing, NO touch kill) — wait up to 25s to be spotted!
    this.speed = 0;
    this.snatcherActiveTimer -= dt;

    // Gently turn toward closest player while standing still in the shadows
    let nearest = null;
    let minD = Infinity;
    for (const p of players.values()) {
      if (p && p.state === 'alive') {
        const d = dist2D(this.x, this.z, p.x, p.z);
        if (d < minD) {
          minD = d;
          nearest = p;
        }
      }
    }
    if (nearest) {
      const targetYaw = Math.atan2(nearest.x - this.x, nearest.z - this.z);
      const diff = normalizeAngle(targetYaw - this.yaw);
      this.yaw = normalizeAngle(this.yaw + diff * Math.min(1, dt * 3.5));
    }

    // If nobody sees it within 25s, quietly dissolve back into the mist & enter 150–210s cooldown
    if (this.snatcherActiveTimer <= 0) {
      this.emitAudioCue({
        kind: 'snatcher_vanish',
        x: Number(this.x.toFixed(3)),
        y: 1.2,
        z: Number(this.z.toFixed(3)),
      });
      this.state = 'vanish';
      this.stateTimer = 0.65;
    }
  }

  update(dt, players, doorsMap, nowMs = Date.now()) {
    if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);
    if (this.catchCooldown > 0) this.catchCooldown = Math.max(0, this.catchCooldown - dt);
    if (this.repathTimer > 0) this.repathTimer = Math.max(0, this.repathTimer - dt);

    // Secondary Abduction Monster: "Kẻ Kéo Bóng" (non-lethal)
    if (this.monsterType === 'snatcher') {
      this.updateSnatcher(dt, players, doorsMap, nowMs);
      return;
    }
    if ((this.isClimax || this.doomsdayBoost) && this.climaxHuntTimer > 0) {
      this.climaxHuntTimer = Math.max(0, this.climaxHuntTimer - dt);
    }

    for (const [pid, info] of this.compromisedLockers.entries()) {
      if (info.expiresAt < nowMs) this.compromisedLockers.delete(pid);
    }

    // Update chapter-specific monster behaviors
    this.updateMimicEffects(dt, players);
    this.updateMineStalkerEffects(dt, players);
    this.updateMistEntityEffects(dt, players, doorsMap);

    // Flashlight stun accumulation (skipped for blind_bandaged since it's immune to light)
    if (this.monsterType !== 'blind_bandaged') {
      let beamers = 0;
      let totalIntensity = 0;
      let lastBeamerId = null;
      for (const [pid, hit] of this.activeFlashlightPlayers.entries()) {
        if (nowMs - hit.time > FLASHLIGHT_HIT_TIMEOUT_MS) {
          this.activeFlashlightPlayers.delete(pid);
        } else {
          beamers++;
          totalIntensity += hit.intensity;
          lastBeamerId = pid;
        }
      }

      const requiredStunSec =
        this.monsterType === 'mimic' || this.monsterType === 'mist_entity'
          ? MONSTER_STUN_LOOK_SEC * 1.25
          : MONSTER_STUN_LOOK_SEC;

      if (this.state !== 'stunned' && this.state !== 'retreat' && this.state !== 'jumpscare') {
        if (beamers > 0 && nowMs - this.lastFlashlightHitMs <= FLASHLIGHT_HIT_TIMEOUT_MS) {
          const boost = Math.min(2.2, totalIntensity / Math.max(1, beamers) + (beamers - 1) * 0.25);
          this.stunAccum += dt * boost;
          this.stunProgress = Math.min(1, this.stunAccum / requiredStunSec);

          if (this.stunAccum >= requiredStunSec) {
            this.state = 'stunned';
            this.stateTimer = STUN_COVER_FACE_SEC;
            this.stunProgress = 1;
            this.speed = 0;
            this.isolatedRage = false;
            this.targetPlayerId = null;
            this.investigateTarget = null;
            this.compromisedLockers.clear();
            this.activeFlashlightPlayers.clear();
            if (typeof this.callbacks.onStunned === 'function') {
              this.callbacks.onStunned({
                monsterId: this.id,
                monsterType: this.monsterType,
                x: this.x,
                y: this.y,
                z: this.z,
                byPlayerId: lastBeamerId,
              });
            }
            return;
          }
        } else {
          this.stunAccum = Math.max(0, this.stunAccum - dt * 0.65);
          this.stunProgress = Math.min(1, this.stunAccum / requiredStunSec);
        }
      }
    } else {
      this.stunAccum = 0;
      this.stunProgress = 0;
    }

    if (this.state === 'stunned') {
      this.speed = 0;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'retreat';
        this.stateTimer =
          this.monsterType === 'mimic' || this.monsterType === 'mist_entity'
            ? Math.max(3.2, this.stunRetreatSec * 0.65)
            : this.stunRetreatSec;
        this.stunAccum = 0;
        this.stunProgress = 0;
        this.pickRetreatWaypoint(players, 14);
      }
      return;
    }

    if (this.state === 'jumpscare') {
      this.speed = 0;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'retreat';
        this.stateTimer = this.isClimax ? 4.8 : 6.2;
        this.targetPlayerId = null;
        this.soundChasePos = null;
        this.isolatedRage = false;
        this.pickRetreatWaypoint(players, 14);
      }
      return;
    }

    if (this.state === 'retreat') {
      this.stateTimer -= dt;
      const donePath = this.followPath(this.chaseSpeed * 1.25, dt, doorsMap);
      if (donePath && this.stateTimer > 0.5) {
        this.pickRetreatWaypoint(players, 12);
      }
      if (this.stateTimer <= 0) {
        this.state = 'patrol';
        this.pickPatrolWaypoint(players);
      }
      return;
    }

    if (this.graceTimer > 0) {
      if (this.path.length === 0 || this.pathCursor >= this.path.length) {
        this.pickPatrolWaypoint(players);
      }
      this.followPath(this.patrolSpeed * 0.85, dt, doorsMap);
      return;
    }

    if (this.monsterType === 'blind_bandaged') {
      this.updateBlindMonster(dt, players, doorsMap, nowMs);
      return;
    }

    // Sight & target evaluation (Ch1, Ch3, Ch4, Ch5)
    const spotted = this.detectBestTarget(players, doorsMap, nowMs);
    if (spotted) {
      this.state = 'chase';
      this.targetPlayerId = spotted.id;
      this.lastKnownTargetPos = { x: spotted.x, z: spotted.z };
      this.loseSightTimer = this.doomsdayBoost || this.hasTrailingBlackout ? 9.0 : this.isClimax ? 7.5 : 5.0;
      this.investigateTarget = null;
    }

    if (this.state === 'chase') {
      const target = this.targetPlayerId ? players.get(this.targetPlayerId) : null;
      const targetInvuln = Boolean(target && target.invulnerableUntil && target.invulnerableUntil > nowMs);
      const targetCompromised = target && target.state === 'hiding' && this.compromisedLockers.has(target.id);
      const targetValid = target && !targetInvuln && (target.state === 'alive' || targetCompromised);

      if (!targetValid) {
        this.targetPlayerId = null;
        this.isolatedRage = false;
        this.state = 'patrol';
        this.pickPatrolWaypoint(players);
        return;
      }

      const tx = targetCompromised ? this.compromisedLockers.get(target.id).x : target.x;
      const tz = targetCompromised ? this.compromisedLockers.get(target.id).z : target.z;
      const distToTarget = dist2D(this.x, this.z, tx, tz);
      const canSee = this.hasLineOfSight(this.x, this.z, tx, tz, doorsMap);

      if (canSee) {
        this.lastKnownTargetPos = { x: tx, z: tz };
        this.loseSightTimer = this.doomsdayBoost || this.hasTrailingBlackout ? 9.0 : this.isClimax ? 7.5 : 5.0;
      } else {
        this.loseSightTimer -= dt;
      }

      const catchDist = targetCompromised ? LOCKER_CATCH_DISTANCE : CATCH_DISTANCE;
      if (this.catchCooldown <= 0 && distToTarget <= catchDist && (canSee || distToTarget <= 1.05)) {
        this.triggerCatch(target);
        return;
      }

      if (this.loseSightTimer <= 0) {
        this.targetPlayerId = null;
        this.isolatedRage = false;
        this.state = 'patrol';
        this.pickPatrolWaypoint(players);
        return;
      }

      let activeChaseSpeed = this.chaseSpeed;
      if (this.monsterType === 'mimic' && !this.hasTrailingBlackout && distToTarget > 8.5) {
        activeChaseSpeed = this.patrolSpeed * 1.18;
      } else if (this.monsterType === 'mine_stalker' && this.isolatedRage) {
        activeChaseSpeed = this.chaseSpeed * 1.42;
      }

      if (canSee && distToTarget < 10.0) {
        this.moveTowards(tx, tz, activeChaseSpeed, dt, doorsMap);
      } else {
        const dest = this.lastKnownTargetPos || { x: tx, z: tz };
        if (this.repathTimer <= 0 || this.pathCursor >= this.path.length) {
          this.setPathToPoint(dest.x, dest.z);
          this.repathTimer = 0.45;
        }
        const reached = this.followPath(activeChaseSpeed, dt, doorsMap);
        if (reached) {
          this.moveTowards(dest.x, dest.z, activeChaseSpeed, dt, doorsMap);
        }
      }

      if (this.catchCooldown <= 0) {
        for (const p of players.values()) {
          if (p.state === 'alive' && dist2D(this.x, this.z, p.x, p.z) <= CATCH_DISTANCE * 0.92) {
            this.triggerCatch(p);
            return;
          }
        }
      }

      this.checkStuck(dt, players);
      return;
    }

    if (this.investigateTarget) {
      if (nowMs > this.investigateTarget.expiresAt) {
        this.investigateTarget = null;
        this.pickPatrolWaypoint(players);
      } else {
        const dNoise = dist2D(this.x, this.z, this.investigateTarget.x, this.investigateTarget.z);
        if (dNoise < 1.3) {
          this.investigateTarget = null;
          this.pickPatrolWaypoint(players);
        } else {
          const done = this.followPath(this.patrolSpeed * 1.18, dt, doorsMap);
          if (done) {
            this.moveTowards(this.investigateTarget.x, this.investigateTarget.z, this.patrolSpeed * 1.18, dt, doorsMap);
          }
        }
      }
    } else {
      if (this.path.length === 0 || this.pathCursor >= this.path.length) {
        this.pickPatrolWaypoint(players);
      }
      this.followPath(this.patrolSpeed, dt, doorsMap);
    }

    if (this.catchCooldown <= 0) {
      for (const p of players.values()) {
        if (p.state === 'alive' && dist2D(this.x, this.z, p.x, p.z) <= CATCH_DISTANCE) {
          this.triggerCatch(p);
          return;
        }
      }
    }

    this.checkStuck(dt, players);
  }

  checkStuck(dt, players) {
    this.stuckTimer += dt;
    if (this.stuckTimer < 2.2) return;
    this.stuckTimer = 0;
    const moved = dist2D(this.x, this.z, this.lastPosCheck.x, this.lastPosCheck.z);
    this.lastPosCheck = { x: this.x, z: this.z };
    if (moved < 0.25 && this.state !== 'stunned' && this.state !== 'jumpscare' && !this.listening) {
      const nearIdx = this.findNearestWaypointIndex(this.x, this.z);
      if (nearIdx >= 0) {
        const wp = this.waypoints[nearIdx];
        this.x = this.x * 0.65 + wp.x * 0.35;
        this.z = this.z * 0.65 + wp.z * 0.35;
      }
      this.pickPatrolWaypoint(players);
    }
  }

  triggerCatch(player) {
    this.state = 'jumpscare';
    this.stateTimer = JUMPSCARE_LOCK_SEC;
    this.catchCooldown = CATCH_COOLDOWN_SEC;
    this.speed = 0;
    this.listening = false;
    this.isolatedRage = false;
    this.yaw = Math.atan2(player.x - this.x, player.z - this.z);
    this.compromisedLockers.delete(player.id);
    if (typeof this.callbacks.onCatchPlayer === 'function') {
      this.callbacks.onCatchPlayer(player.id, {
        monsterId: this.id,
        monsterType: this.monsterType,
        x: this.x,
        y: this.y,
        z: this.z,
      });
    }
  }

  getSnapshot() {
    return {
      id: this.id,
      x: Number(this.x.toFixed(3)),
      y: Number(this.y.toFixed(3)),
      z: Number(this.z.toFixed(3)),
      yaw: Number(this.yaw.toFixed(3)),
      state: this.state,
      speed: Number(this.speed.toFixed(2)),
      stunProgress: Number(this.stunProgress.toFixed(3)),
      targetPlayerId: this.targetPlayerId,
      isClimax: this.isClimax,
      chapter: this.config?.chapter || 1,
      monsterType: this.monsterType,
      listening: Boolean(this.listening),
      mimicDistortion: Number(this.mimicDistortion.toFixed(3)),
      isolatedRage: Boolean(this.isolatedRage),
      blinking: this.blinkTimer > 0,
      blinkAlpha: Number(this.blinkAlpha.toFixed(3)),
      hidden: this.state === 'hidden',
    };
  }
}
