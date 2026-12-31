import {
  BREAKER_COLORS,
  CHARACTERS,
  MAX_LEVELS,
  MAX_REVIVES_PER_LEVEL,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  PUZZLE_TYPES,
  REVIVE_DURATION_SEC,
  REVIVE_INVULN_SEC,
  SHOP_ITEMS,
  SOCKET_EVENTS,
  getStaminaStats,
  getUpgradePrice,
} from '../public/engine/constants.js';
import { generateLevelMap, resolveCircleWallCollision } from '../public/generator/mapGenerator.js';
import { MonsterAI } from './monsterAI.js';

const TICK_HZ = 20;
const TICK_MS = Math.round(1000 / TICK_HZ);
const REVIVE_RANGE = 2.4;
const INTERACT_RANGE = 3.6;
const EXIT_RANGE = 3.6;
const SPEED_BOOST_MS = 10000;
const PING_COOLDOWN_MS = 1200;

function distXZ(ax, az, bx, bz) {
  return Math.hypot(bx - ax, bz - az);
}

function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export class GameSession {
  constructor(room, level, io) {
    this.room = room;
    this.level = Math.max(1, Math.min(MAX_LEVELS, Math.floor(level) || 1));
    this.io = io;

    this.mapData = generateLevelMap(this.level);
    this.config = this.mapData.config;
    this.phase = 'playing'; // 'playing' | 'shop' | 'gameover'

    // Authoritative world objects
    this.doors = new Map();
    for (const d of this.mapData.doors || []) {
      this.doors.set(d.id, cloneJson(d));
    }

    this.lockers = new Map();
    for (const l of this.mapData.lockers || []) {
      this.lockers.set(l.id, { ...cloneJson(l), occupantId: null });
    }

    this.collectibles = new Map();
    for (const c of this.mapData.collectibles || []) {
      this.collectibles.set(c.id, { ...cloneJson(c), picked: false });
    }

    this.puzzles = new Map();
    for (const p of this.mapData.puzzles || []) {
      this.puzzles.set(p.id, cloneJson(p));
    }

    this.exitDoor = cloneJson(
      this.mapData.exitDoor || {
        id: 'exit-door',
        position: { x: 0, y: 0, z: 0 },
        yaw: 0,
        unlocked: false,
        label: this.config.chapterInfo?.exitName || 'Cửa Thoát Hiểm',
      }
    );

    // Initialize players from room members
    this.players = new Map();
    const spawnPoints = this.mapData.spawnPoints || [{ x: 0, y: 0, z: 0, yaw: 0 }];
    let idx = 0;
    for (const member of this.room.members.values()) {
      const sp = spawnPoints[idx % spawnPoints.length] || { x: 0, y: 0, z: 0, yaw: 0 };
      const staminaStats = getStaminaStats(member.staminaLevel || 1);
      this.players.set(member.id, {
        id: member.id,
        name: member.name,
        characterId: member.characterId,
        x: sp.x,
        y: sp.y || 0,
        z: sp.z,
        yaw: sp.yaw || 0,
        pitch: 0,
        anim: 'idle',
        speed: 0,
        flashlightOn: true,
        battery: 100,
        stamina: staminaStats.maxStamina,
        maxStamina: staminaStats.maxStamina,
        exhausted: false,
        speedBoostUntil: 0,
        state: 'alive', // 'alive' | 'downed' | 'dead' | 'hiding'
        revivesUsed: 0,
        invulnerableUntil: 0,
        hidingLockerId: null,
        reviveElapsed: 0,
        reviveProgress: 0,
        revivingTargetId: null,
        reviveHeartbeatMs: 0,
        inventory: {
          fuses: 0,
          keycards: [],
          relics: [],
          notes: Array.isArray(this.room.collectedNotes) ? this.room.collectedNotes.map((n) => ({ ...n })) : [],
          batteries: member.batteries ?? 1,
          energyDrinks: member.energyDrinks ?? 1,
        },
        coins: member.coins ?? 0,
        upgrades: {
          flashlightLevel: member.flashlightLevel ?? 1,
          staminaLevel: member.staminaLevel ?? 1,
        },
        atExit: false,
        lastNoiseMs: 0,
        lastPingMs: 0,
      });
      idx++;
    }

    this.doomsdayActive = false;
    this.monsters = [];

    const primaryMonster = this.createMonsterInstance('primary', this.config.monsterType, null, false);
    this.monsters.push(primaryMonster);
    this.monster = primaryMonster;

    // Màn 40 (hasDualMineBlind): spawn BOTH Bóng Đêm Hầm Mỏ & Kẻ Mù Băng Gạc from the start!
    if (this.config.hasDualMineBlind) {
      const secondarySpawn = this.pickDistantMonsterSpawn([
        { x: primaryMonster.x, z: primaryMonster.z },
      ]);
      const secondaryMonster = this.createMonsterInstance(
        'secondary',
        'blind_bandaged',
        secondarySpawn,
        false
      );
      this.monsters.push(secondaryMonster);
    }

    // Spawn secondary non-lethal abduction monster "Kẻ Kéo Bóng" (Snatcher) across ALL levels (Màn 1–50)!
    const snatcherSpawn = this.pickDistantMonsterSpawn([
      this.mapData.monsterSpawn || { x: 0, z: 0 },
    ]);
    this.snatcher = this.createMonsterInstance('snatcher', 'snatcher', snatcherSpawn, true);
    this.monsters.push(this.snatcher);

    this.tickHandle = null;
    this.gameOverTimer = null;
    this.introTimer = null;
    this.introActive = this.level === 1;
    this.lastTickMs = Date.now();
    this.chatSeq = 0;
  }

  createMonsterInstance(id, monsterTypeOverride, spawnOverride, skipInitialGrace) {
    return new MonsterAI(
      this.mapData,
      {
        onCatchPlayer: (playerId, monsterPos) => this.handleMonsterCatch(playerId, monsterPos),
        onAbductPlayer: (playerId, monsterPos) => this.handleSnatcherAbduct(playerId, monsterPos),
        onStunned: (info) => this.handleMonsterStunned(info),
        onOpenDoor: (doorId) => this.handleMonsterOpenDoor(doorId),
        onAudioCue: (cue) => this.handleMonsterAudioCue(cue),
      },
      {
        id,
        monsterTypeOverride,
        spawnOverride,
        skipInitialGrace,
      }
    );
  }

  pickDistantMonsterSpawn(avoidPoints = []) {
    const waypoints = Array.isArray(this.mapData.waypoints) ? this.mapData.waypoints : [];
    if (waypoints.length === 0) {
      return this.mapData.monsterSpawn || { x: 0, y: 0, z: 0 };
    }

    const refs = [...avoidPoints];
    for (const p of this.players.values()) {
      if (p.state === 'alive' || p.state === 'hiding') {
        refs.push({ x: p.x, z: p.z });
      }
    }
    if (refs.length === 0 && this.mapData.spawnPoints?.[0]) {
      refs.push(this.mapData.spawnPoints[0]);
    }

    let bestWp = waypoints[0];
    let bestScore = -Infinity;
    for (const wp of waypoints) {
      let minDist = Infinity;
      for (const r of refs) {
        const d = distXZ(wp.x, wp.z, r.x, r.z);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestScore) {
        bestScore = minDist;
        bestWp = wp;
      }
    }
    return { x: bestWp.x, y: 0, z: bestWp.z };
  }

  getMonsterPayload() {
    const allSnaps = this.monsters.map((m) => m.getSnapshot());
    const primary = allSnaps[0] || this.monster.getSnapshot();
    return {
      ...primary,
      monsters: allSnaps,
    };
  }

  broadcastNoiseToMonsters(x, z, radius, sourcePlayerId, kind, nowMs = Date.now()) {
    for (const m of this.monsters) {
      m.hearNoise(x, z, radius, sourcePlayerId, kind, nowMs);
    }
  }

  start() {
    this.phase = 'playing';
    this.room.phase = 'playing';
    this.lastTickMs = Date.now();

    // Send full initial state to every player in the room (Level 1 starts with synced 30s Cinematic Intro!)
    this.io.to(this.room.code).emit(SOCKET_EVENTS.GAME_INIT, {
      level: this.level,
      config: this.config,
      mapData: this.mapData,
      worldState: this.getWorldState(),
      players: this.getPlayersSnapshot(),
      monster: this.getMonsterPayload(),
      room: this.room.getPublicState(),
      playIntro: this.introActive,
    });

    if (this.introActive) {
      this.introTimer = setTimeout(() => {
        this.endIntro(false);
      }, 31500);
    }

    let introNotice;
    if (this.config.isFinalNight) {
      introNotice = `☠️ MÀN KẾT 50 — ĐÊM TẬN: Phá vỡ phong ấn tại Bệ Thờ Cổ Vật cùng Thực Thể Rừng Sương! Khi vượt quá 50% tiến độ, bóng tối tột cùng sẽ thức tỉnh!`;
    } else if (this.config.hasDualMineBlind) {
      introNotice = `🚨 CẢNH BÁO MÀN 40 — SONG QUÁI HẦM MỎ: Cả Bóng Đêm Hầm Mỏ lẫn Kẻ Mù Băng Gạc đang săn lùng đồng thời trong đường hầm hẹp! Đừng đi lẻ và giữ im lặng!`;
    } else if (this.config.hasHospitalAlarm) {
      introNotice = `🚨 CẢNH BÁO MÀN ${this.level}: Báo động bệnh viện hú vang liên tục! ${this.config.chapterInfo.monsterName} mù hoàn toàn nhưng cực nhạy âm thanh — hãy mở ${this.exitDoor.label || 'Thang Máy Thoát Lên Mặt Đất'} ngay!`;
    } else if (this.config.hasTrailingBlackout) {
      introNotice = `⚡ CẢNH BÁO MÀN ${this.level}: Đèn hành lang sẽ tắt dần sau lưng bạn! ${this.config.chapterInfo.monsterName} đang truy đuổi tốc độ cao — chạy về phía ${this.exitDoor.label || 'Lối Hầm Ngầm'}!`;
    } else if (this.config.isBlackout) {
      introNotice = `⚠️ CẢNH BÁO MÀN ${this.level}: Mất điện toàn khu! ${this.config.chapterInfo.monsterName} đang săn lùng rất hung hãn!`;
    } else if (this.config.monsterType === 'blind_bandaged') {
      introNotice = `Màn ${this.level} — ${this.config.chapterInfo.name}. ${this.config.chapterInfo.monsterName} bị mù và miễn nhiễm đèn pin nhưng rất thính tai — đứng yên và tắt đèn để tránh bị phát hiện!`;
    } else if (this.config.monsterType === 'mimic') {
      introNotice = `Màn ${this.level} — ${this.config.chapterInfo.name}. Coi chừng ${this.config.chapterInfo.monsterName} biết mở cửa và giả tiếng gọi — đồng đội thật luôn có thể đánh dấu bằng phím G!`;
    } else if (this.config.monsterType === 'mine_stalker') {
      introNotice = `Màn ${this.level} — ${this.config.chapterInfo.name}. ${this.config.chapterInfo.monsterName} dập tắt đèn xung quanh và sẽ tăng tốc điên cuồng nếu bạn tách lẻ khỏi đồng đội!`;
    } else if (this.config.monsterType === 'mist_entity') {
      introNotice = `Màn ${this.level} — ${this.config.chapterInfo.name}. ${this.config.chapterInfo.monsterName} có thể dịch chuyển ngắn ngoài tầm mắt và làm nhiễu đèn pin khi tiến lại gần!`;
    } else {
      introNotice = `Màn ${this.level} — ${this.config.chapterInfo.name}. Hãy giải toàn bộ câu đố để mở khóa ${this.exitDoor.label || 'cửa thoát hiểm'}.`;
    }
    this.emitSystemChat(introNotice);

    this.tickHandle = setInterval(() => this.tick(), TICK_MS);
  }

  stop() {
    if (this.tickHandle) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
    if (this.gameOverTimer) {
      clearTimeout(this.gameOverTimer);
      this.gameOverTimer = null;
    }
    if (this.introTimer) {
      clearTimeout(this.introTimer);
      this.introTimer = null;
    }
  }

  handleIntroSkip(socketId) {
    if (!this.introActive) return { ok: true, alreadyEnded: true };
    if (this.room.members.size > 1 && socketId !== this.room.hostId) {
      return { ok: false, error: 'Chỉ chủ phòng mới có thể bỏ qua đoạn Intro cho cả nhóm.' };
    }
    this.endIntro(true);
    return { ok: true };
  }

  endIntro(skipped = false) {
    if (!this.introActive) return;
    this.introActive = false;
    if (this.introTimer) {
      clearTimeout(this.introTimer);
      this.introTimer = null;
    }
    for (const m of this.monsters) {
      m.graceTimer = Math.max(m.graceTimer, 5.5);
    }
    this.io.to(this.room.code).emit(SOCKET_EVENTS.INTRO_END, {
      level: this.level,
      skipped: Boolean(skipped),
    });
  }

  emitSystemChat(text) {
    this.chatSeq++;
    this.io.to(this.room.code).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
      id: `sys-${this.level}-${this.chatSeq}-${Date.now()}`,
      senderId: 'system',
      senderName: 'Hệ Thống',
      characterId: null,
      text,
      isSystem: true,
      timestamp: Date.now(),
    });
  }

  syncPlayerToMember(player) {
    const member = this.room.members.get(player.id);
    if (!member) return;
    member.coins = player.coins;
    member.batteries = player.inventory.batteries;
    member.energyDrinks = player.inventory.energyDrinks;
    member.flashlightLevel = player.upgrades.flashlightLevel;
    member.staminaLevel = player.upgrades.staminaLevel;
  }

  getPlayersSnapshot() {
    const now = Date.now();
    const list = [];
    for (const p of this.players.values()) {
      list.push({
        id: p.id,
        name: p.name,
        characterId: p.characterId,
        x: Number(p.x.toFixed(3)),
        y: Number(p.y.toFixed(3)),
        z: Number(p.z.toFixed(3)),
        yaw: Number(p.yaw.toFixed(3)),
        pitch: Number(p.pitch.toFixed(3)),
        anim: p.anim,
        speed: Number(p.speed.toFixed(2)),
        flashlightOn: p.flashlightOn,
        battery: Number(p.battery.toFixed(1)),
        stamina: Number(p.stamina.toFixed(1)),
        maxStamina: p.maxStamina,
        exhausted: p.exhausted,
        speedBoostActive: p.speedBoostUntil > now,
        state: p.state,
        invulnerable: Boolean(p.invulnerableUntil && p.invulnerableUntil > now),
        revivesUsed: p.revivesUsed,
        maxRevives: MAX_REVIVES_PER_LEVEL,
        hidingLockerId: p.hidingLockerId,
        reviveProgress: Number(p.reviveProgress.toFixed(3)),
        revivingTargetId: p.revivingTargetId,
        inventory: {
          fuses: p.inventory.fuses,
          keycards: p.inventory.keycards,
          relics: p.inventory.relics,
          notes: p.inventory.notes,
          batteries: p.inventory.batteries,
          energyDrinks: p.inventory.energyDrinks,
        },
        coins: p.coins,
        upgrades: { ...p.upgrades },
        atExit: p.atExit,
      });
    }
    return list;
  }

  getWorldState() {
    let solvedCount = 0;
    const puzzlesArr = [];
    for (const p of this.puzzles.values()) {
      if (p.solved) solvedCount++;
      puzzlesArr.push(p);
    }

    return {
      level: this.level,
      doors: Array.from(this.doors.values()),
      lockers: Array.from(this.lockers.values()),
      collectibles: Array.from(this.collectibles.values()),
      puzzles: puzzlesArr,
      exitDoor: this.exitDoor,
      solvedPuzzles: solvedCount,
      totalPuzzles: puzzlesArr.length,
      allPuzzlesSolved: puzzlesArr.length > 0 && solvedCount === puzzlesArr.length,
      doomsdayActive: this.doomsdayActive,
    };
  }

  broadcastWorldState() {
    this.io.to(this.room.code).emit(SOCKET_EVENTS.WORLD_STATE, this.getWorldState());
  }

  tick() {
    if (this.phase !== 'playing') return;

    const now = Date.now();
    const dt = Math.min(0.15, Math.max(0.01, (now - this.lastTickMs) / 1000));
    this.lastTickMs = now;

    // Update revive progress authoritatively
    this.updateRevives(dt, now);

    // Pause monster AI during Level 1 Cinematic Intro so nobody is attacked while watching
    if (!this.introActive) {
      for (const m of this.monsters) {
        m.update(dt, this.players, this.doors, now);
      }
    }

    // Broadcast 20 Hz snapshots
    this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYERS_SNAPSHOT, {
      t: now,
      players: this.getPlayersSnapshot(),
    });
    this.io.to(this.room.code).emit(SOCKET_EVENTS.MONSTER_SNAPSHOT, {
      t: now,
      ...this.getMonsterPayload(),
    });

    // Check if exit condition is satisfied
    if (this.exitDoor.unlocked) {
      this.checkExitCompletion();
    }
  }

  updateRevives(dt, now) {
    // Track which downed players currently have an active valid helper
    const activeHelpersByTarget = new Map();

    for (const helper of this.players.values()) {
      if (!helper.revivingTargetId) continue;

      const target = this.players.get(helper.revivingTargetId);
      const expired = now - helper.reviveHeartbeatMs > 4500;
      const invalidState = helper.state !== 'alive' || !target || target.state !== 'downed';
      const tooFar = target ? distXZ(helper.x, helper.z, target.x, target.z) > REVIVE_RANGE : true;

      if (expired || invalidState || tooFar) {
        helper.revivingTargetId = null;
        continue;
      }

      if (!activeHelpersByTarget.has(target.id)) {
        activeHelpersByTarget.set(target.id, []);
      }
      activeHelpersByTarget.get(target.id).push(helper);
    }

    for (const target of this.players.values()) {
      if (target.state !== 'downed') {
        target.reviveElapsed = 0;
        target.reviveProgress = 0;
        continue;
      }

      const helpers = activeHelpersByTarget.get(target.id);
      if (helpers && helpers.length > 0) {
        // Multiple teammates helping gives slight speed bonus (up to 1.35x)
        const speedMult = helpers.length > 1 ? 1.35 : 1.0;
        target.reviveElapsed += dt * speedMult;
        target.reviveProgress = Math.min(1, target.reviveElapsed / REVIVE_DURATION_SEC);

        if (target.reviveElapsed >= REVIVE_DURATION_SEC) {
          this.completeRevive(target, helpers[0]);
        }
      } else if (target.reviveElapsed > 0) {
        target.reviveElapsed = Math.max(0, target.reviveElapsed - dt * 0.7);
        target.reviveProgress = Math.min(1, target.reviveElapsed / REVIVE_DURATION_SEC);
      }
    }
  }

  completeRevive(target, primaryHelper) {
    target.state = 'alive';
    target.revivesUsed += 1;
    target.reviveElapsed = 0;
    target.reviveProgress = 0;
    target.stamina = Math.max(target.stamina, target.maxStamina * 0.85);
    target.exhausted = false;
    target.invulnerableUntil = Date.now() + REVIVE_INVULN_SEC * 1000;

    for (const p of this.players.values()) {
      if (p.revivingTargetId === target.id) {
        p.revivingTargetId = null;
      }
    }

    const revivesLeft = Math.max(0, MAX_REVIVES_PER_LEVEL - target.revivesUsed);
    this.room.recordStat(primaryHelper.id, 'revivesGiven', 1);
    this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYER_REVIVED, {
      playerId: target.id,
      byPlayerId: primaryHelper.id,
      revivesUsed: target.revivesUsed,
      revivesLeft,
      invulnerableSec: REVIVE_INVULN_SEC,
    });

    this.emitSystemChat(
      `💚 ${primaryHelper.name} đã cứu sống ${target.name} (+${REVIVE_INVULN_SEC}s miễn sát thương)! Lượt hồi sinh còn lại: ${revivesLeft}/${MAX_REVIVES_PER_LEVEL}`
    );
  }

  handleMonsterAudioCue(cue) {
    if (this.phase !== 'playing' || !cue) return;
    this.io.to(this.room.code).emit(SOCKET_EVENTS.MONSTER_AUDIO_CUE, cue);
  }

  handleMonsterOpenDoor(doorId) {
    const door = this.doors.get(doorId);
    if (!door || door.open || door.locked) return;
    door.open = true;
    this.io.to(this.room.code).emit(SOCKET_EVENTS.DOOR_TOGGLE, {
      doorId: door.id,
      open: true,
      byPlayerId: 'monster',
      position: door.position,
    });
    this.broadcastWorldState();
  }

  handleMonsterStunned(info) {
    const byPlayer = info.byPlayerId ? this.players.get(info.byPlayerId) : null;
    if (byPlayer) {
      this.room.recordStat(byPlayer.id, 'monsterStuns', 1);
    }
    this.io.to(this.room.code).emit(SOCKET_EVENTS.MONSTER_SNAPSHOT, {
      t: Date.now(),
      ...this.getMonsterPayload(),
      justStunned: true,
      stunnedMonsterId: info.monsterId || 'primary',
    });
    const mName =
      info.monsterType === 'shadow'
        ? 'Bóng Đen Hành Lang'
        : this.config.chapterInfo.monsterName;
    if (byPlayer) {
      this.emitSystemChat(
        `🔦 ${byPlayer.name} đã chiếu đèn pin làm choáng ${mName}! Nó đang lùi bước!`
      );
    } else {
      this.emitSystemChat(`🔦 ${mName} đã bị ánh đèn làm choáng và phải tháo chạy!`);
    }
  }

  pickSafeAbductionDestination(victim) {
    // Walkable tiles come straight from the Map Generator grid (0 = wall/void, >0 = corridor/room).
    // Bounded search: at most 50 attempts — NEVER an unbounded loop — then fall back to the level spawn point.
    const TILE = this.mapData.tileSize || 4.0;
    const grid = Array.isArray(this.mapData.grid) ? this.mapData.grid : [];
    const allTiles = [];
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < row.length; c++) {
        if (row[c] > 0) allTiles.push({ x: (c + 0.5) * TILE, z: (r + 0.5) * TILE });
      }
    }
    // Also accept waypoint nodes as walkable candidates when grid is unavailable
    if (allTiles.length === 0 && Array.isArray(this.mapData.waypoints)) {
      for (const wp of this.mapData.waypoints) {
        if (wp && Number.isFinite(wp.x) && Number.isFinite(wp.z)) allTiles.push({ x: wp.x, z: wp.z });
      }
    }

    const lethalMonsters = this.monsters.filter((m) => m.monsterType !== 'snatcher' && m.state !== 'hidden');
    const teammates = [];
    for (const p of this.players.values()) {
      if (p.id !== victim.id && (p.state === 'alive' || p.state === 'hiding')) teammates.push(p);
    }
    const staticColliders = [
      ...(this.mapData.walls || []),
      ...((this.mapData.props || []).map((pr) => pr?.collider).filter(Boolean)),
    ];

    // Prefer tiles > 10m from current position; if none exist use any other valid tile as fallback
    const farTiles = allTiles.filter((t) => distXZ(t.x, t.z, victim.x, victim.z) > 10);
    const pool = farTiles.length > 0 ? farTiles : allTiles;

    let bestDest = null;
    let bestScore = -Infinity;
    const MAX_ATTEMPTS = 50;
    for (let attempt = 0; attempt < MAX_ATTEMPTS && pool.length > 0; attempt++) {
      const t = pool[Math.floor(Math.random() * pool.length)];
      const resolved = resolveCircleWallCollision(t.x, t.z, PLAYER_RADIUS + 0.14, staticColliders);
      if (!resolved || !Number.isFinite(resolved.x) || !Number.isFinite(resolved.z)) continue;
      if (distXZ(t.x, t.z, resolved.x, resolved.z) > 0.35) continue; // would be stuck in a wall

      let minLethal = Infinity;
      for (const lm of lethalMonsters) minLethal = Math.min(minLethal, distXZ(resolved.x, resolved.z, lm.x, lm.z));
      if (minLethal < 8.0) continue; // never drop right in front of the main monster

      let minMate = Infinity;
      for (const mate of teammates) minMate = Math.min(minMate, distXZ(resolved.x, resolved.z, mate.x, mate.z));

      const score =
        Math.min(28, distXZ(resolved.x, resolved.z, victim.x, victim.z)) * 1.8 +
        (Number.isFinite(minMate) ? Math.min(24, minMate) * 1.25 : 0) +
        Math.min(26, minLethal) * 1.5 +
        Math.random() * 6;
      if (score > bestScore) {
        bestScore = score;
        bestDest = { x: resolved.x, z: resolved.z };
      }
    }

    if (!bestDest) {
      const sp = this.mapData.spawnPoints?.[0] || { x: victim.x, z: victim.z };
      bestDest = { x: sp.x, z: sp.z };
    }

    return {
      x: Number(bestDest.x.toFixed(3)),
      y: 0,
      z: Number(bestDest.z.toFixed(3)),
      yaw: Number((Math.random() * Math.PI * 2 - Math.PI).toFixed(3)),
    };
  }

  handleSnatcherAbduct(playerId, monsterPos) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(playerId);
    if (!player || player.state !== 'alive') return;
    if (player.invulnerableUntil && player.invulnerableUntil > Date.now()) return;

    const dest = this.pickSafeAbductionDestination(player);
    const abductNow = Date.now();

    // Non-lethal: NEVER damages, NEVER downs, NEVER reduces revivesUsed!
    // Destination is stored first; the actual server-side move happens when the 1.2s jumpscare ends,
    // and client position updates are ignored in between so the old position can't overwrite the teleport.
    player.abductLockUntil = abductNow + 1900;
    player.revivingTargetId = null;
    // Protect during 1.2s jumpscare + 0.5s fade + 2.0s daze recovery
    player.invulnerableUntil = abductNow + 4500;
    setTimeout(() => {
      if (this.phase !== 'playing') return;
      player.x = dest.x;
      player.y = 0;
      player.z = dest.z;
      player.yaw = dest.yaw;
      this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYERS_SNAPSHOT, {
        t: Date.now(),
        players: this.getPlayersSnapshot(),
      });
    }, 1250);

    // Emit purple smoke vanish cue at abduction point
    this.handleMonsterAudioCue({
      kind: 'snatcher_vanish',
      x: monsterPos?.x ?? dest.x,
      y: 1.2,
      z: monsterPos?.z ?? dest.z,
    });

    // Notify room immediately so abducted player runs jumpscare -> fade -> teleport -> daze & teammates see synced pos
    this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYER_ABDUCTED, {
      playerId: player.id,
      playerName: player.name,
      monsterId: 'snatcher',
      monsterPos,
      teleportPos: dest,
      jumpscareMs: 1200,
      fadeMs: 500,
      dazeMs: 2000,
    });

    this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYERS_SNAPSHOT, {
      t: Date.now(),
      players: this.getPlayersSnapshot(),
    });

    this.emitSystemChat(
      `🟣 ${player.name} vừa nhìn thấy và bị Kẻ Kéo Bóng kéo vào màn sương! Hãy dùng phím G (Ping) để tìm lại nhau!`
    );
  }

  handleSnatcherSpotted(socketId) {
    if (this.phase !== 'playing' || this.introActive || !this.snatcher) return;
    const player = this.players.get(socketId);
    if (!player || player.state !== 'alive') return;
    this.snatcher.triggerSnatcherSightAbduct(player, this.doors, Date.now());
  }

  handleMonsterCatch(playerId, monsterPos) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(playerId);
    if (!player || player.state === 'dead' || player.state === 'downed') return;
    if (player.invulnerableUntil && player.invulnerableUntil > Date.now()) return;

    // If yanked out of a compromised locker, release locker
    if (player.state === 'hiding' && player.hidingLockerId) {
      const locker = this.lockers.get(player.hidingLockerId);
      if (locker) {
        locker.occupantId = null;
        const dir = locker.lookDir || { x: Math.sin(locker.yaw || 0), z: Math.cos(locker.yaw || 0) };
        player.x = locker.position.x + dir.x * 0.9;
        player.z = locker.position.z + dir.z * 0.9;
        this.io.to(this.room.code).emit(SOCKET_EVENTS.LOCKER_TOGGLE, {
          lockerId: locker.id,
          occupantId: null,
          playerId: player.id,
          entering: false,
          forcedByMonster: true,
          position: locker.position,
        });
      }
      player.hidingLockerId = null;
      this.broadcastWorldState();
    }

    player.flashlightOn = false;
    player.revivingTargetId = null;
    player.atExit = false;
    this.room.recordStat(player.id, 'timesDowned', 1);

    if (player.revivesUsed >= MAX_REVIVES_PER_LEVEL) {
      player.state = 'dead';
      player.anim = 'downed';
      this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYER_DEAD, {
        playerId: player.id,
        monsterPos,
        revivesUsed: player.revivesUsed,
        message: 'Bạn đã hết lượt hồi sinh và chuyển sang chế độ quan sát cho đến hết màn!',
      });
      this.emitSystemChat(
        `☠️ ${player.name} đã bị hạ gục hoàn toàn (hết lượt hồi sinh) và chuyển sang chế độ quan sát!`
      );
    } else {
      player.state = 'downed';
      player.anim = 'downed';
      player.reviveElapsed = 0;
      player.reviveProgress = 0;
      const revivesLeft = Math.max(0, MAX_REVIVES_PER_LEVEL - player.revivesUsed);
      this.io.to(this.room.code).emit(SOCKET_EVENTS.PLAYER_DOWNED, {
        playerId: player.id,
        monsterPos,
        revivesUsed: player.revivesUsed,
        revivesLeft,
        message: 'Bạn đã bị quái vật hạ gục! Hãy chờ đồng đội giữ phím E để cứu sống.',
      });
      if (this.players.size > 1) {
        this.emitSystemChat(
          `🩸 ${player.name} đã bị ${this.config.chapterInfo.monsterName} hạ gục! Đồng đội hãy lại gần giữ phím E trong 2 giây để cứu!`
        );
      } else {
        this.emitSystemChat(`🩸 ${player.name} đã bị ${this.config.chapterInfo.monsterName} bắt được!`);
      }
    }

    this.checkGameOver();
  }

  checkGameOver() {
    if (this.phase !== 'playing' || this.players.size === 0) return;

    let anyStanding = false;
    for (const p of this.players.values()) {
      if (p.state === 'alive' || p.state === 'hiding') {
        anyStanding = true;
        break;
      }
    }

    if (!anyStanding && !this.gameOverTimer) {
      // Allow ~1.35s for the final victim's Jumpscare sequence before showing Game Over screen
      this.gameOverTimer = setTimeout(() => {
        this.gameOverTimer = null;
        if (this.phase !== 'playing') return;
        this.stop();
        this.phase = 'gameover';
        this.room.phase = 'gameover';

        this.io.to(this.room.code).emit(SOCKET_EVENTS.GAME_OVER, {
          level: this.level,
          chapterInfo: this.config.chapterInfo,
          reason: 'Toàn bộ đội đã bị bóng tối nuốt chửng.',
          retryLabel: 'Chơi lại màn này',
          hostId: this.room.hostId,
        });
        this.io.to(this.room.code).emit(SOCKET_EVENTS.ROOM_STATE, this.room.getPublicState());
      }, 1350);
    }
  }

  handlePlayerUpdate(socketId, payload = {}) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(socketId);
    if (!player || player.state === 'dead' || player.state === 'downed') return;

    const now = Date.now();

    if (Number.isFinite(payload.yaw)) player.yaw = payload.yaw;
    if (Number.isFinite(payload.pitch)) {
      player.pitch = Math.max(-1.45, Math.min(1.45, payload.pitch));
    }

    if (player.state === 'hiding') {
      player.anim = 'hiding';
      player.speed = 0;
      player.flashlightOn = false;
      return;
    }

    if (Number.isFinite(payload.x) && Number.isFinite(payload.z) && !(player.abductLockUntil && player.abductLockUntil > now)) {
      // Anti-teleport clamp (generous enough for network jitter while stopping wild values)
      const moveDist = distXZ(player.x, player.z, payload.x, payload.z);
      if (moveDist < 8.0) {
        player.x = payload.x;
        player.z = payload.z;
      }
    }
    if (Number.isFinite(payload.y)) {
      player.y = Math.max(-1, Math.min(4, payload.y));
    }

    const allowedAnims = ['idle', 'walk', 'run', 'downed', 'hiding'];
    if (allowedAnims.includes(payload.anim)) {
      player.anim = payload.anim;
    }
    if (Number.isFinite(payload.speed)) {
      player.speed = Math.max(0, Math.min(12, payload.speed));
    }
    // Unlimited flashlight battery — always 100%
    player.battery = 100;
    if (Number.isFinite(payload.stamina)) {
      player.stamina = Math.max(0, Math.min(player.maxStamina, payload.stamina));
    }
    if (typeof payload.exhausted === 'boolean') {
      player.exhausted = payload.exhausted;
    }
    if (typeof payload.flashlightOn === 'boolean') {
      player.flashlightOn = payload.flashlightOn;
    }

    // Generate footsteps / exhausted breathing noise periodically for MonsterAI
    const hasBlindMonster = this.monsters.some((m) => m.monsterType === 'blind_bandaged');
    if (now - player.lastNoiseMs >= 550) {
      if (player.exhausted) {
        player.lastNoiseMs = now;
        this.broadcastNoiseToMonsters(player.x, player.z, 11.5, player.id, 'exhausted', now);
      } else if (player.anim === 'run' || player.speed > 4.2) {
        player.lastNoiseMs = now;
        this.broadcastNoiseToMonsters(player.x, player.z, 9.5, player.id, 'run', now);
      } else if (hasBlindMonster && (player.anim === 'walk' || player.speed > 0.6)) {
        player.lastNoiseMs = now;
        this.broadcastNoiseToMonsters(player.x, player.z, 4.5, player.id, 'walk', now);
      }
    }

    // Track proximity to unlocked exit door
    if (this.exitDoor.unlocked) {
      const dExit = distXZ(player.x, player.z, this.exitDoor.position.x, this.exitDoor.position.z);
      player.atExit = dExit <= 2.4;
    }
  }

  handleDoorToggle(socketId, payload = {}) {
    if (this.phase !== 'playing') return { ok: false, error: 'Trận đấu chưa bắt đầu.' };
    const player = this.players.get(socketId);
    if (!player || player.state !== 'alive') {
      return { ok: false, error: 'Bạn không thể tương tác với cửa lúc này.' };
    }

    const doorId = payload.doorId || payload.id;
    const door = this.doors.get(doorId);
    if (!door) return { ok: false, error: 'Không tìm thấy cánh cửa này.' };

    if (distXZ(player.x, player.z, door.position.x, door.position.z) > INTERACT_RANGE) {
      return { ok: false, error: 'Bạn đang ở quá xa cánh cửa.' };
    }
    if (door.locked) {
      return { ok: false, error: 'Cánh cửa này đang bị khóa!' };
    }

    door.open = !door.open;
    this.broadcastNoiseToMonsters(door.position.x, door.position.z, 10.5, player.id, 'door');

    this.io.to(this.room.code).emit(SOCKET_EVENTS.DOOR_TOGGLE, {
      doorId: door.id,
      open: door.open,
      byPlayerId: player.id,
      position: door.position,
    });
    this.broadcastWorldState();
    return { ok: true, doorId: door.id, open: door.open };
  }

  handleLockerToggle(socketId, payload = {}) {
    if (this.phase !== 'playing') return { ok: false, error: 'Trận đấu chưa bắt đầu.' };
    const player = this.players.get(socketId);
    if (!player || (player.state !== 'alive' && player.state !== 'hiding')) {
      return { ok: false, error: 'Không thể sử dụng tủ trốn lúc này.' };
    }

    // Exit locker if already hiding
    if (player.state === 'hiding') {
      const locker = this.lockers.get(player.hidingLockerId);
      if (locker) {
        locker.occupantId = null;
        const dir = locker.lookDir || { x: Math.sin(locker.yaw || 0), z: Math.cos(locker.yaw || 0) };
        player.x = locker.position.x + dir.x * 0.95;
        player.z = locker.position.z + dir.z * 0.95;
        this.broadcastNoiseToMonsters(locker.position.x, locker.position.z, 7.0, player.id, 'locker');
      }
      const exitedLockerId = player.hidingLockerId;
      player.state = 'alive';
      player.anim = 'idle';
      player.hidingLockerId = null;
      for (const m of this.monsters) {
        m.notifyPlayerExitedLocker(player.id);
      }

      this.io.to(this.room.code).emit(SOCKET_EVENTS.LOCKER_TOGGLE, {
        lockerId: exitedLockerId,
        occupantId: null,
        playerId: player.id,
        entering: false,
        position: locker?.position || { x: player.x, y: 0, z: player.z },
        exitPos: { x: player.x, y: player.y, z: player.z },
      });
      this.broadcastWorldState();
      return { ok: true, hiding: false, lockerId: exitedLockerId };
    }

    // Enter locker
    const lockerId = payload.lockerId || payload.id;
    const locker = this.lockers.get(lockerId);
    if (!locker) return { ok: false, error: 'Không tìm thấy tủ này.' };
    if (distXZ(player.x, player.z, locker.position.x, locker.position.z) > INTERACT_RANGE) {
      return { ok: false, error: 'Hãy tiến lại gần tủ hơn để chui vào trốn.' };
    }
    if (locker.occupantId && locker.occupantId !== player.id) {
      return { ok: false, error: 'Tủ này đã có đồng đội trốn bên trong!' };
    }

    locker.occupantId = player.id;
    player.state = 'hiding';
    player.anim = 'hiding';
    player.hidingLockerId = locker.id;
    player.flashlightOn = false;
    player.revivingTargetId = null;
    player.x = locker.position.x;
    player.z = locker.position.z;
    if (locker.lookDir) {
      // Camera & playerModel forward = -Z, so facing lookDir uses atan2(-x, -z)
      player.yaw = Math.atan2(-locker.lookDir.x, -locker.lookDir.z);
    } else if (Number.isFinite(locker.yaw)) {
      player.yaw = locker.yaw;
    }

    for (const m of this.monsters) {
      m.notifyPlayerEnteredLocker(
        player.id,
        locker.id,
        locker.position.x,
        locker.position.z,
        this.doors
      );
    }
    this.broadcastNoiseToMonsters(locker.position.x, locker.position.z, 6.0, player.id, 'locker');

    this.io.to(this.room.code).emit(SOCKET_EVENTS.LOCKER_TOGGLE, {
      lockerId: locker.id,
      occupantId: player.id,
      playerId: player.id,
      entering: true,
      position: locker.position,
      lookDir: locker.lookDir,
      yaw: locker.yaw,
    });
    this.broadcastWorldState();
    return { ok: true, hiding: true, lockerId: locker.id };
  }

  handlePickupItem(socketId, payload = {}) {
    if (this.phase !== 'playing') return { ok: false, error: 'Trận đấu chưa bắt đầu.' };
    const player = this.players.get(socketId);
    if (!player || player.state !== 'alive') {
      return { ok: false, error: 'Bạn không thể nhặt vật phẩm lúc này.' };
    }

    const itemId = payload.itemId || payload.id;
    const item = this.collectibles.get(itemId);
    if (!item || item.picked) {
      return { ok: false, error: 'Vật phẩm này đã được nhặt rồi.' };
    }
    if (distXZ(player.x, player.z, item.position.x, item.position.z) > INTERACT_RANGE) {
      return { ok: false, error: 'Bạn đang ở quá xa vật phẩm.' };
    }

    item.picked = true;
    let message = '';

    switch (item.kind) {
      case 'coin': {
        const value = Number(item.value) || 10;
        player.coins += value;
        this.syncPlayerToMember(player);
        this.room.recordStat(player.id, 'coinsCollected', value);
        message = `+${value} Xu Sinh Tồn`;
        break;
      }
      case 'stamina_flask':
      case 'battery': {
        const maxCarry = SHOP_ITEMS.stamina_flask?.maxCarry || 5;
        if ((player.inventory.batteries || 0) < maxCarry) {
          player.inventory.batteries = (player.inventory.batteries || 0) + 1;
          this.syncPlayerToMember(player);
          message = 'Đã nhặt +1 Bình Hồi Thể Lực (Nhấn phím 1 để dùng)';
        } else {
          player.stamina = player.maxStamina;
          player.exhausted = false;
          message = 'Túi đã đầy — Hồi ngay 100% thể lực!';
        }
        break;
      }
      case 'fuse': {
        player.inventory.fuses += 1;
        message = `Đã nhặt ${item.label || 'Cầu Chì'}`;
        this.emitSystemChat(`🔌 ${player.name} đã tìm thấy ${item.label || 'Cầu Chì'}.`);
        break;
      }
      case 'keycard': {
        const cardName = item.label || 'Thẻ Từ';
        player.inventory.keycards.push({
          id: item.id,
          name: cardName,
          puzzleId: item.puzzleId || null,
        });
        message = `Đã nhặt ${cardName}`;
        this.emitSystemChat(`💳 ${player.name} đã nhặt được ${cardName}.`);
        break;
      }
      case 'relic': {
        const relicName = item.relicName || item.label || 'Mảnh Cổ Vật';
        player.inventory.relics.push({
          id: item.id,
          symbolId: item.symbolId || null,
          label: relicName,
          puzzleId: item.puzzleId || null,
        });
        message = `Đã thu thập ${relicName}`;
        this.emitSystemChat(`🔮 ${player.name} đã tìm thấy ${relicName}!`);
        break;
      }
      case 'note': {
        const noteObj = item.noteData || {
          id: item.id,
          title: item.label || 'Mảnh Ghi Chú',
          body: '',
          author: 'Không rõ',
        };
        // Share & persist story dossiers across the entire campaign's Clue Notebook
        if (Array.isArray(this.room.collectedNotes) && !this.room.collectedNotes.some((n) => n.id === noteObj.id)) {
          this.room.collectedNotes.push(noteObj);
        }
        for (const p of this.players.values()) {
          if (!p.inventory.notes.some((n) => n.id === noteObj.id)) {
            p.inventory.notes.push(noteObj);
          }
        }
        message = `Đã lưu vào Sổ Tay Manh Mối: ${noteObj.title}`;
        this.emitSystemChat(`📄 ${player.name} đã thu thập "${noteObj.title}" (nhấn J hoặc Tab mở Sổ Tay Manh Mối).`);
        break;
      }
      default: {
        message = `Đã nhặt ${item.label || 'vật phẩm'}`;
      }
    }

    this.io.to(this.room.code).emit(SOCKET_EVENTS.PICKUP_ITEM, {
      itemId: item.id,
      kind: item.kind,
      label: item.relicName || item.label,
      symbolId: item.symbolId || null,
      byPlayerId: player.id,
      noteData: item.noteData || null,
      position: item.position,
      message,
    });
    this.broadcastWorldState();
    return { ok: true, itemId: item.id, kind: item.kind, message, noteData: item.noteData || null };
  }

  handlePuzzleAction(socketId, payload = {}) {
    if (this.phase !== 'playing') return { ok: false, error: 'Trận đấu chưa bắt đầu.' };
    const player = this.players.get(socketId);
    if (!player || player.state !== 'alive') {
      return { ok: false, error: 'Bạn không thể giải đố lúc này.' };
    }

    const puzzleId = payload.puzzleId || payload.id;
    const puzzle = this.puzzles.get(puzzleId);
    if (!puzzle) return { ok: false, error: 'Không tìm thấy câu đố này.' };
    if (puzzle.solved) {
      return { ok: true, solved: true, message: 'Câu đố này đã được hoàn thành rồi.' };
    }

    let result = { ok: false, solved: false, reset: false, message: '' };
    let actionPos = puzzle.position;

    if (puzzle.type === PUZZLE_TYPES.FUSE) {
      if (distXZ(player.x, player.z, puzzle.position.x, puzzle.position.z) > INTERACT_RANGE) {
        return { ok: false, error: 'Hãy tiến lại gần bảng cầu chì hơn.' };
      }
      if (player.inventory.fuses <= 0) {
        return { ok: false, error: 'Bạn chưa có Cầu Chì nào! Hãy tìm cầu chì trong các phòng xung quanh.' };
      }
      player.inventory.fuses -= 1;
      puzzle.data.installedCount = (puzzle.data.installedCount || 0) + 1;
      const req = puzzle.data.requiredCount || 2;

      if (puzzle.data.installedCount >= req) {
        puzzle.solved = true;
        result = {
          ok: true,
          solved: true,
          message: `Đã lắp đủ cầu chì (${req}/${req})! Nguồn điện đã được khôi phục.`,
        };
        this.emitSystemChat(`⚡ ${player.name} đã khôi phục xong ${puzzle.title}!`);
      } else {
        result = {
          ok: true,
          solved: false,
          message: `Đã lắp cầu chì (${puzzle.data.installedCount}/${req}). Cần thêm ${req - puzzle.data.installedCount} cầu chì nữa.`,
        };
        this.emitSystemChat(
          `🔌 ${player.name} đã lắp cầu chì vào ${puzzle.title} (${puzzle.data.installedCount}/${req}).`
        );
      }
    } else if (puzzle.type === PUZZLE_TYPES.KEYPAD) {
      if (distXZ(player.x, player.z, puzzle.position.x, puzzle.position.z) > INTERACT_RANGE + 0.5) {
        return { ok: false, error: 'Hãy đứng gần bàn phím mật mã hơn.' };
      }
      const submitted = String(payload.code ?? '').trim();
      const expected = String(puzzle.data?.code ?? '').trim();
      if (submitted === expected && expected.length > 0) {
        puzzle.solved = true;
        result = {
          ok: true,
          solved: true,
          message: `Mật mã chính xác! Đã mở khóa ${puzzle.title}.`,
        };
        this.emitSystemChat(`🔢 ${player.name} đã giải mã thành công ${puzzle.title}!`);
      } else {
        this.broadcastNoiseToMonsters(puzzle.position.x, puzzle.position.z, 9.5, player.id, 'puzzle_error');
        result = {
          ok: false,
          solved: false,
          message: 'Mật mã không đúng! Hãy kiểm tra các mảnh giấy số gợi ý trong những phòng khác.',
        };
      }
    } else if (puzzle.type === PUZZLE_TYPES.SYMBOLS) {
      const switches = Array.isArray(puzzle.data?.switches) ? puzzle.data.switches : [];
      const sw = switches.find(
        (s) =>
          (payload.switchId && s.id === payload.switchId) ||
          (payload.symbolId && s.symbolId === payload.symbolId)
      );
      if (!sw) return { ok: false, error: 'Không tìm thấy công tắc biểu tượng này.' };

      actionPos = sw.position || puzzle.position;
      if (distXZ(player.x, player.z, actionPos.x, actionPos.z) > INTERACT_RANGE) {
        return { ok: false, error: 'Hãy tiến lại gần công tắc biểu tượng hơn.' };
      }

      const sequence = Array.isArray(puzzle.data.sequence) ? puzzle.data.sequence : [];
      if (!Array.isArray(puzzle.data.currentProgress)) {
        puzzle.data.currentProgress = [];
      }

      if (sw.pressed) {
        return { ok: true, solved: false, message: 'Công tắc này đã được kích hoạt rồi.' };
      }

      const expectedSymbol = sequence[puzzle.data.currentProgress.length];
      if (sw.symbolId === expectedSymbol) {
        sw.pressed = true;
        puzzle.data.currentProgress.push(sw.symbolId);
        if (puzzle.data.currentProgress.length >= sequence.length) {
          puzzle.solved = true;
          result = {
            ok: true,
            solved: true,
            message: `Đã kích hoạt chính xác toàn bộ chuỗi biểu tượng của ${puzzle.title}!`,
          };
          this.emitSystemChat(`✨ ${player.name} đã hoàn thành chuỗi biểu tượng ${puzzle.title}!`);
        } else {
          result = {
            ok: true,
            solved: false,
            message: `Chính xác (${puzzle.data.currentProgress.length}/${sequence.length})! Hãy tìm và bật biểu tượng tiếp theo.`,
          };
        }
      } else {
        // Wrong switch order -> reset all switches and alert monster slightly
        puzzle.data.currentProgress = [];
        for (const s of switches) s.pressed = false;
        this.broadcastNoiseToMonsters(actionPos.x, actionPos.z, 10.5, player.id, 'puzzle_error');
        result = {
          ok: false,
          solved: false,
          reset: true,
          message:
            'Sai thứ tự biểu tượng! Tất cả công tắc đã đặt lại. Hãy soi đèn pin lên tường để nhìn thứ tự ký hiệu ẩn.',
        };
      }
    } else if (puzzle.type === PUZZLE_TYPES.KEYCARD) {
      if (distXZ(player.x, player.z, puzzle.position.x, puzzle.position.z) > INTERACT_RANGE) {
        return { ok: false, error: 'Hãy tiến lại gần đầu đọc thẻ từ hơn.' };
      }
      const reqItemId = puzzle.data?.keycardItemId;
      const cardIdx = player.inventory.keycards.findIndex(
        (c) => (reqItemId && c.id === reqItemId) || c.puzzleId === puzzle.id
      );
      const fallbackIdx = cardIdx >= 0 ? cardIdx : player.inventory.keycards.length > 0 && !reqItemId ? 0 : -1;

      if (fallbackIdx < 0) {
        const neededName = puzzle.data?.keycardName || 'Thẻ Từ';
        return { ok: false, error: `Bạn cần có "${neededName}" để quẹt mở khóa thiết bị này!` };
      }

      const [usedCard] = player.inventory.keycards.splice(fallbackIdx, 1);
      puzzle.solved = true;
      result = {
        ok: true,
        solved: true,
        message: `Đã quẹt ${usedCard.name || 'Thẻ Từ'} thành công!`,
      };
      this.emitSystemChat(`💳 ${player.name} đã quẹt ${usedCard.name || 'Thẻ Từ'} mở khóa ${puzzle.title}!`);
    } else if (puzzle.type === PUZZLE_TYPES.STEAM_VALVES) {
      const valves = Array.isArray(puzzle.data?.valves) ? puzzle.data.valves : [];
      const valveId = payload.valveId || payload.id;
      const valve = valves.find((v) => v.id === valveId);
      if (!valve) return { ok: false, error: 'Không tìm thấy van hơi nước này.' };

      actionPos = valve.position || puzzle.position;
      if (distXZ(player.x, player.z, actionPos.x, actionPos.z) > INTERACT_RANGE) {
        return { ok: false, error: 'Hãy tiến lại gần van hơi nước hơn để vặn khóa.' };
      }

      if (valve.closed) {
        return { ok: true, solved: puzzle.solved, message: 'Van hơi nước này đã được khóa rồi.' };
      }

      valve.closed = true;
      const req = puzzle.data.requiredCount || valves.length || 3;
      const closedCount = valves.filter((v) => v.closed).length;
      puzzle.data.closedCount = closedCount;

      // Turning rusted steam valves emits a loud hissing clank (dangerous near Kẻ Mù!)
      this.broadcastNoiseToMonsters(actionPos.x, actionPos.z, 26, player.id, 'steam_valve');

      if (closedCount >= req) {
        puzzle.solved = true;
        result = {
          ok: true,
          solved: true,
          message: `Đã khóa xong toàn bộ van hơi nước (${closedCount}/${req})! Lối hơi nước đã thông thoáng.`,
        };
        this.emitSystemChat(`💨 ${player.name} đã khóa toàn bộ van hơi nước của ${puzzle.title}!`);
      } else {
        result = {
          ok: true,
          solved: false,
          message: `Đã khóa ${valve.label || 'van hơi nước'} (${closedCount}/${req}) — Cẩn thận tiếng xì hơi vang xa!`,
        };
        this.emitSystemChat(
          `💨 ${player.name} đã khóa ${valve.label || 'van hơi nước'} (${closedCount}/${req})!`
        );
      }
    } else if (puzzle.type === PUZZLE_TYPES.COLOR_BREAKER) {
      if (distXZ(player.x, player.z, puzzle.position.x, puzzle.position.z) > INTERACT_RANGE + 0.5) {
        return { ok: false, error: 'Hãy đứng gần bảng công tắc điện hơn.' };
      }

      const colorId = String(payload.colorId || '').trim().toLowerCase();
      const colorDef = BREAKER_COLORS.find((c) => c.id === colorId);
      if (!colorDef) {
        return { ok: false, error: 'Công tắc màu không hợp lệ.' };
      }

      const sequence = Array.isArray(puzzle.data?.sequence) ? puzzle.data.sequence : [];
      if (!Array.isArray(puzzle.data.currentProgress)) {
        puzzle.data.currentProgress = [];
      }

      const expectedColor = sequence[puzzle.data.currentProgress.length];
      if (colorId === expectedColor) {
        puzzle.data.currentProgress.push(colorId);
        if (puzzle.data.currentProgress.length >= sequence.length && sequence.length > 0) {
          puzzle.solved = true;
          result = {
            ok: true,
            solved: true,
            message: `Chính xác! Đã đóng đúng toàn bộ bảng công tắc điện ${puzzle.title}.`,
          };
          this.emitSystemChat(`⚡ ${player.name} đã kích hoạt đúng sơ đồ màu cho ${puzzle.title}!`);
        } else {
          result = {
            ok: true,
            solved: false,
            message: `Đúng công tắc màu ${colorDef.name} (${puzzle.data.currentProgress.length}/${sequence.length})!`,
          };
        }
      } else {
        puzzle.data.currentProgress = [];
        // Wrong breaker order causes loud electrical spark noise!
        this.broadcastNoiseToMonsters(puzzle.position.x, puzzle.position.z, 20, player.id, 'puzzle_noise');
        result = {
          ok: false,
          solved: false,
          reset: true,
          message:
            'Sai thứ tự công tắc màu! Tia lửa điện phát ra tiếng động lớn và bảng điện đã đặt lại. Hãy xem lại sơ đồ trên bảng trắng!',
        };
      }
    } else if (puzzle.type === PUZZLE_TYPES.BACKUP_GENERATORS) {
      const generators = Array.isArray(puzzle.data?.generators) ? puzzle.data.generators : [];
      const genId = payload.generatorId || payload.id;
      const gen = generators.find(
        (g) => (genId && g.id === genId) || (payload.order && g.order === Number(payload.order))
      );
      if (!gen) return { ok: false, error: 'Không tìm thấy trạm phát điện dự phòng này.' };

      actionPos = gen.position || puzzle.position;
      if (distXZ(player.x, player.z, actionPos.x, actionPos.z) > INTERACT_RANGE) {
        return { ok: false, error: 'Hãy tiến lại gần trạm phát điện hơn để kích hoạt.' };
      }

      if (gen.activated) {
        return {
          ok: true,
          solved: puzzle.solved,
          message: `${gen.label || `Trạm Phát Điện #${gen.order}`} đã đang vận hành rồi.`,
        };
      }

      const expectedOrder = (puzzle.data.activatedCount || 0) + 1;
      if (gen.order !== expectedOrder) {
        return {
          ok: false,
          solved: false,
          message: `Cần kích hoạt Trạm Phát Điện #${expectedOrder} trước!`,
        };
      }

      gen.activated = true;
      const req = puzzle.data.requiredCount || generators.length || 3;
      const activatedCount = generators.filter((g) => g.activated).length;
      puzzle.data.activatedCount = activatedCount;

      // Loud diesel engine startup alerts all monsters across the mine!
      this.broadcastNoiseToMonsters(actionPos.x, actionPos.z, 26, player.id, 'generator_start');
      this.handleMonsterAudioCue({
        kind: 'generator_start',
        x: actionPos.x,
        y: actionPos.y || 0,
        z: actionPos.z,
        order: gen.order,
      });

      if (activatedCount >= req) {
        puzzle.solved = true;
        result = {
          ok: true,
          solved: true,
          message: `Đã kích hoạt đủ ${activatedCount}/${req} trạm phát điện dự phòng! Nguồn điện thủy lực đã sẵn sàng.`,
        };
        this.emitSystemChat(
          `⚡ ${player.name} đã hoàn tất chuỗi trạm phát điện dự phòng (${activatedCount}/${req})!`
        );
      } else {
        result = {
          ok: true,
          solved: false,
          message: `Đã khởi động ${gen.label || `Trạm Phát Điện #${gen.order}`} (${activatedCount}/${req}) — Tiếng động cơ vang dội khắp hầm mỏ!`,
        };
        this.emitSystemChat(
          `⚡ ${player.name} đã khởi động ${gen.label || `Trạm Phát Điện #${gen.order}`} (${activatedCount}/${req})!`
        );
      }
    } else if (puzzle.type === PUZZLE_TYPES.RELIC_ALTAR) {
      if (distXZ(player.x, player.z, puzzle.position.x, puzzle.position.z) > INTERACT_RANGE + 0.6) {
        return { ok: false, error: 'Hãy tiến lại gần Bệ Thờ Cổ Vật hơn.' };
      }

      const slots = Array.isArray(puzzle.data?.slots) ? puzzle.data.slots : [];
      const slotSymbolId = String(payload.slotSymbolId || payload.symbolId || '').trim();
      const relicSymbolId = String(payload.relicSymbolId || payload.symbolId || '').trim();

      const slot = slots.find((s) => s.symbolId === slotSymbolId);
      if (!slot) {
        return { ok: false, error: 'Không tìm thấy vị trí ký hiệu này trên bệ thờ.' };
      }
      if (slot.placed) {
        return { ok: true, solved: puzzle.solved, message: 'Ký hiệu này đã được đặt cổ vật rồi.' };
      }

      const relicIdx = player.inventory.relics.findIndex(
        (r) =>
          (payload.relicId && r.id === payload.relicId) ||
          (relicSymbolId && r.symbolId === relicSymbolId)
      );
      if (relicIdx < 0) {
        return {
          ok: false,
          error: 'Bạn chưa sở hữu mảnh cổ vật này! Hãy tìm các mảnh cổ vật phát sáng trong nhà cổ và rừng sương.',
        };
      }

      const heldRelic = player.inventory.relics[relicIdx];
      if (heldRelic.symbolId !== slot.symbolId) {
        this.broadcastNoiseToMonsters(puzzle.position.x, puzzle.position.z, 18, player.id, 'relic_error');
        this.handleMonsterAudioCue({
          kind: 'relic_place',
          success: false,
          x: puzzle.position.x,
          y: puzzle.position.y || 0,
          z: puzzle.position.z,
        });
        result = {
          ok: false,
          solved: false,
          message: 'Sai ký hiệu cổ vật! Bệ thờ rung chuyển và phát ra tiếng rít vang khắp rừng sương!',
        };
      } else {
        player.inventory.relics.splice(relicIdx, 1);
        slot.placed = true;
        const req = puzzle.data.requiredCount || slots.length || 3;
        const placedCount = slots.filter((s) => s.placed).length;
        puzzle.data.placedCount = placedCount;

        this.handleMonsterAudioCue({
          kind: 'relic_place',
          success: true,
          x: puzzle.position.x,
          y: puzzle.position.y || 0,
          z: puzzle.position.z,
        });

        if (placedCount >= req) {
          puzzle.solved = true;
          result = {
            ok: true,
            solved: true,
            message: `Đã đặt đủ ${placedCount}/${req} mảnh cổ vật lên bệ thờ! Phong ấn cổ xưa đã được giải trừ!`,
          };
          this.emitSystemChat(
            `🔮 ${player.name} đã hoàn thành Bệ Thờ Cổ Vật (${placedCount}/${req})!`
          );
        } else {
          result = {
            ok: true,
            solved: false,
            message: `Đã đặt cổ vật ${slot.symbolName || ''} khớp chính xác (${placedCount}/${req})!`,
          };
          this.emitSystemChat(
            `🔮 ${player.name} đã đặt cổ vật ${slot.symbolName || ''} lên bệ thờ (${placedCount}/${req})!`
          );
        }
      }
    } else {
      return { ok: false, error: 'Loại câu đố không được hỗ trợ.' };
    }

    if (result.solved) {
      this.room.recordStat(player.id, 'puzzlesSolved', 1);
    }

    // Màn 50 "Đêm Tận": check whether >= 50% overall seal progress has been reached!
    this.checkDoomsdayTrigger();

    // Check if ALL puzzles are now solved -> unlock exit door!
    let allSolved = true;
    for (const p of this.puzzles.values()) {
      if (!p.solved) {
        allSolved = false;
        break;
      }
    }

    let exitJustUnlocked = false;
    if (allSolved && !this.exitDoor.unlocked) {
      this.exitDoor.unlocked = true;
      exitJustUnlocked = true;
      this.emitSystemChat(
        `🚪 TẤT CẢ CÂU ĐỐ ĐÃ ĐƯỢC GIẢI! ${this.exitDoor.label || 'Cửa Thoát Hiểm'} đã mở khóa — Hãy tập trung thoát ra ngay!`
      );
    }

    this.io.to(this.room.code).emit(SOCKET_EVENTS.PUZZLE_ACTION, {
      puzzleId: puzzle.id,
      puzzle,
      ok: result.ok,
      solved: result.solved,
      reset: Boolean(result.reset),
      message: result.message,
      exitJustUnlocked,
      byPlayerId: player.id,
      position: actionPos,
    });
    this.broadcastWorldState();

    return { ...result, puzzle, exitJustUnlocked };
  }

  handleReviveProgress(socketId, payload = {}) {
    if (this.phase !== 'playing') return;
    const helper = this.players.get(socketId);
    if (!helper || helper.state !== 'alive') return;

    const active = payload.active !== false;
    const targetId = payload.targetId;

    if (!active || !targetId) {
      helper.revivingTargetId = null;
      return;
    }

    const target = this.players.get(targetId);
    if (!target || target.state !== 'downed') {
      helper.revivingTargetId = null;
      return;
    }

    if (distXZ(helper.x, helper.z, target.x, target.z) > REVIVE_RANGE) {
      helper.revivingTargetId = null;
      return;
    }

    helper.revivingTargetId = target.id;
    helper.reviveHeartbeatMs = Date.now();
  }

  checkDoomsdayTrigger() {
    if (!this.config.isFinalNight || this.doomsdayActive || this.phase !== 'playing') return;

    const total = this.puzzles.size;
    if (total === 0) return;

    let solvedCount = 0;
    let fractionalProgress = 0;
    for (const p of this.puzzles.values()) {
      if (p.solved) {
        solvedCount++;
        fractionalProgress += 1;
      } else if (p.type === PUZZLE_TYPES.RELIC_ALTAR && p.data?.requiredCount) {
        fractionalProgress += (p.data.placedCount || 0) / p.data.requiredCount;
      } else if (p.type === PUZZLE_TYPES.BACKUP_GENERATORS && p.data?.requiredCount) {
        fractionalProgress += (p.data.activatedCount || 0) / p.data.requiredCount;
      } else if (p.type === PUZZLE_TYPES.STEAM_VALVES && p.data?.requiredCount) {
        fractionalProgress += (p.data.closedCount || 0) / p.data.requiredCount;
      } else if (p.type === PUZZLE_TYPES.FUSE && p.data?.requiredCount) {
        fractionalProgress += (p.data.installedCount || 0) / p.data.requiredCount;
      }
    }

    if (solvedCount >= Math.ceil(total / 2) || fractionalProgress >= total * 0.5) {
      this.activateDoomsday();
    }
  }

  activateDoomsday() {
    if (this.doomsdayActive) return;
    this.doomsdayActive = true;

    // Spawn secondary Bóng Đen Hành Lang ('shadow') at a distant waypoint
    const existingPositions = this.monsters.map((m) => ({ x: m.x, z: m.z }));
    const secSpawn = this.pickDistantMonsterSpawn(existingPositions);
    const secondary = this.createMonsterInstance('secondary', 'shadow', secSpawn, true);
    this.monsters.push(secondary);

    // Enrage BOTH monsters into relentless Đêm Tận hunt mode
    for (const m of this.monsters) {
      m.enableDoomsdayBoost();
    }

    const message =
      'Bầu trời chuyển sang đỏ thẫm! Bóng Đen Hành Lang đã trỗi dậy cùng Thực Thể Rừng Sương — Hãy phá vỡ phong ấn cuối cùng và chạy thoát qua Cánh Cổng Chính!';
    this.io.to(this.room.code).emit(SOCKET_EVENTS.DOOMSDAY_TRIGGER, {
      active: true,
      level: this.level,
      title: '☠️ ĐÊM TẬN ĐÃ BẮT ĐẦU!',
      message,
      secondaryMonster: secondary.getSnapshot(),
    });
    this.emitSystemChat(`☠️ ĐÊM TẬN ĐÃ BẮT ĐẦU! ${message}`);
    this.io.to(this.room.code).emit(SOCKET_EVENTS.MONSTER_SNAPSHOT, {
      t: Date.now(),
      ...this.getMonsterPayload(),
    });
  }

  handleFlashlightHitMonster(socketId, payload = {}) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(socketId);
    if (!player) return;
    if (payload.active === false) return;

    const now = Date.now();
    const intensity = payload.intensity ?? 1.0;

    if (payload.monsterId) {
      const target = this.monsters.find((m) => m.id === payload.monsterId);
      if (target) {
        target.registerFlashlightHit(player, intensity, this.doors, now);
      }
      return;
    }

    // Apply beam to the closest non-blind monster in LOS
    let bestMonster = null;
    let bestDist = Infinity;
    for (const m of this.monsters) {
      if (m.monsterType === 'blind_bandaged') continue;
      const d = distXZ(player.x, player.z, m.x, m.z);
      if (d < bestDist) {
        bestDist = d;
        bestMonster = m;
      }
    }
    if (bestMonster) {
      bestMonster.registerFlashlightHit(player, intensity, this.doors, now);
    }
  }

  handleNoiseEvent(socketId, payload = {}) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(socketId);
    if (!player) return;

    const kind = payload.kind || 'footstep';
    const defaultRadius =
      kind === 'exhausted'
        ? 11.5
        : kind === 'run'
          ? 9.5
          : kind === 'door'
            ? 10.5
            : kind === 'walk'
              ? 4.5
              : kind === 'steam_valve' || kind === 'generator_start'
                ? 26
                : kind === 'puzzle_noise'
                  ? 20
                  : 7.5;
    const x = Number.isFinite(payload.x) ? payload.x : player.x;
    const z = Number.isFinite(payload.z) ? payload.z : player.z;
    const radius = Number.isFinite(payload.radius) ? Math.min(30, Math.max(2, payload.radius)) : defaultRadius;

    this.broadcastNoiseToMonsters(x, z, radius, player.id, kind, Date.now());
  }

  handleUseConsumable(socketId, payload = {}) {
    if (this.phase !== 'playing') return { ok: false, error: 'Chỉ có thể dùng vật phẩm khi đang chơi.' };
    const player = this.players.get(socketId);
    if (!player || player.state === 'dead' || player.state === 'downed') {
      return { ok: false, error: 'Bạn không thể sử dụng vật phẩm khi đang gục ngã.' };
    }

    const rawId = String(payload.itemId || payload.hotkey || '').toLowerCase();
    const itemId =
      rawId === '1' || rawId === 'stamina_flask' || rawId === 'battery'
        ? 'stamina_flask'
        : rawId === '2' || rawId === 'energy_drink' || rawId === 'energydrink'
          ? 'energy_drink'
          : rawId;

    if (itemId === 'stamina_flask') {
      if (player.state === 'hiding') {
        return { ok: false, error: 'Hãy ra khỏi tủ trước khi dùng Bình Hồi Thể Lực.' };
      }
      if (player.inventory.batteries <= 0) {
        return { ok: false, error: 'Bạn đã hết Bình Hồi Thể Lực! Hãy mua thêm ở Cửa Hàng giữa màn.' };
      }
      player.inventory.batteries -= 1;
      player.stamina = player.maxStamina;
      player.exhausted = false;
      this.syncPlayerToMember(player);

      const res = {
        ok: true,
        playerId: player.id,
        itemId: 'stamina_flask',
        stamina: player.stamina,
        batteries: player.inventory.batteries,
        message: 'Đã dùng Bình Hồi Thể Lực — Hồi đầy 100% thể lực và hết thở dốc!',
      };
      this.io.to(this.room.code).emit(SOCKET_EVENTS.USE_CONSUMABLE, res);
      return res;
    }

    if (itemId === 'energy_drink') {
      if (player.state === 'hiding') {
        return { ok: false, error: 'Hãy ra khỏi tủ trước khi uống Nước Tăng Lực.' };
      }
      if (player.inventory.energyDrinks <= 0) {
        return { ok: false, error: 'Bạn đã hết Nước Tăng Lực! Hãy mua thêm ở Cửa Hàng giữa màn.' };
      }
      player.inventory.energyDrinks -= 1;
      player.stamina = player.maxStamina;
      player.exhausted = false;
      player.speedBoostUntil = Date.now() + SPEED_BOOST_MS;
      this.syncPlayerToMember(player);

      const res = {
        ok: true,
        playerId: player.id,
        itemId: 'energy_drink',
        stamina: player.stamina,
        energyDrinks: player.inventory.energyDrinks,
        boostDurationMs: SPEED_BOOST_MS,
        message: 'Đã uống Nước Tăng Lực — Hồi đầy thể lực và tăng tốc chạy trong 10 giây!',
      };
      this.io.to(this.room.code).emit(SOCKET_EVENTS.USE_CONSUMABLE, res);
      return res;
    }

    return { ok: false, error: 'Vật phẩm không hợp lệ.' };
  }

  handleExitReach(socketId) {
    if (this.phase !== 'playing') return { ok: false, error: 'Trận đấu chưa bắt đầu.' };
    const player = this.players.get(socketId);
    if (!player || player.state !== 'alive') {
      return { ok: false, error: 'Bạn cần ở trạng thái còn sống để thoát ra.' };
    }

    if (!this.exitDoor.unlocked) {
      return {
        ok: false,
        error: `${this.exitDoor.label || 'Cửa thoát hiểm'} vẫn đang khóa! Hãy giải toàn bộ câu đố trước.`,
      };
    }

    const dExit = distXZ(player.x, player.z, this.exitDoor.position.x, this.exitDoor.position.z);
    if (dExit > EXIT_RANGE) {
      return { ok: false, error: 'Hãy tiến sát lại cánh cửa thoát hiểm.' };
    }

    player.atExit = true;
    const completed = this.checkExitCompletion();
    if (!completed) {
      this.emitSystemChat(`🚪 ${player.name} đã tới cửa thoát hiểm và đang chờ đồng đội còn sống tập hợp!`);
      return { ok: true, waitingForTeam: true, message: 'Đang chờ các đồng đội còn sống tập hợp tại cửa...' };
    }
    return { ok: true, levelComplete: true };
  }

  checkExitCompletion() {
    if (this.phase !== 'playing' || !this.exitDoor.unlocked) return false;

    const livingPlayers = [];
    for (const p of this.players.values()) {
      if (p.state === 'alive' || p.state === 'hiding') {
        livingPlayers.push(p);
      }
    }
    if (livingPlayers.length === 0) return false;

    const allAtExit = livingPlayers.every(
      (p) =>
        p.state === 'alive' &&
        (p.atExit || distXZ(p.x, p.z, this.exitDoor.position.x, this.exitDoor.position.z) <= 2.6)
    );

    if (!allAtExit) return false;

    this.completeLevel();
    return true;
  }

  completeLevel() {
    if (this.phase !== 'playing') return;
    this.stop();

    const rewardCoins = this.config.clearRewardCoins || 50;
    const isCampaignComplete = this.level >= MAX_LEVELS;
    const nextLevel = isCampaignComplete ? MAX_LEVELS : this.level + 1;

    this.room.campaignStats.levelsCleared += 1;

    // Award clear coins and persist player state to room members
    for (const player of this.players.values()) {
      player.coins += rewardCoins;
      this.syncPlayerToMember(player);
      this.room.recordStat(player.id, 'coinsCollected', rewardCoins);
    }

    // Unlock next level on room and members
    this.room.maxUnlockedLevel = Math.max(this.room.maxUnlockedLevel, nextLevel);
    this.room.currentLevel = nextLevel;
    this.room.lastCompletedLevel = this.level;
    this.room.lastRewardCoins = rewardCoins;

    for (const member of this.room.members.values()) {
      member.maxUnlockedLevel = Math.max(member.maxUnlockedLevel || 1, nextLevel);
      member.shopReady = false;
    }

    // Màn 50 Campaign Victory: emit CAMPAIGN_VICTORY with full epilogue & team stats instead of Shop!
    if (isCampaignComplete) {
      this.phase = 'victory';
      this.room.phase = 'victory';
      const victoryPayload = this.room.buildCampaignVictoryPayload(this.level, rewardCoins);
      this.io.to(this.room.code).emit(SOCKET_EVENTS.CAMPAIGN_VICTORY, victoryPayload);
      this.io.to(this.room.code).emit(SOCKET_EVENTS.ROOM_STATE, this.room.getPublicState());
      this.emitSystemChat(
        `🌅 CHIẾN THẮNG CHIẾN DỊCH! Cả đội đã phá vỡ phong ấn Màn 50, giải cứu thành công Huy và thoát khỏi Rừng Sương Mù! (+${rewardCoins} Xu Sinh Tồn)`
      );
      return;
    }

    this.phase = 'shop';
    this.room.phase = 'shop';

    const shopPayload = this.room.getShopState();
    this.io.to(this.room.code).emit(SOCKET_EVENTS.LEVEL_COMPLETE, {
      levelCompleted: this.level,
      nextLevel,
      isCampaignComplete: false,
      rewardCoins,
      chapterInfo: this.config.chapterInfo,
      players: shopPayload.players,
    });
    this.io.to(this.room.code).emit(SOCKET_EVENTS.SHOP_STATE, shopPayload);
    this.io.to(this.room.code).emit(SOCKET_EVENTS.ROOM_STATE, this.room.getPublicState());

    this.emitSystemChat(
      `🎉 Đã vượt qua Màn ${this.level}! Mỗi người nhận +${rewardCoins} Xu Sinh Tồn. Cửa Hàng nghỉ giữa màn đã mở!`
    );
  }

  handleShopBuy(socketId, payload = {}) {
    if (this.room.phase !== 'shop') {
      return { ok: false, error: 'Cửa hàng chỉ mở trong thời gian nghỉ giữa các màn.' };
    }
    const member = this.room.members.get(socketId);
    if (!member) return { ok: false, error: 'Không tìm thấy thông tin người chơi.' };

    const rawItemId = payload.itemId === 'battery' ? 'stamina_flask' : payload.itemId;
    const itemId = rawItemId;
    const item = SHOP_ITEMS[itemId];
    if (!item) return { ok: false, error: 'Vật phẩm không tồn tại trong cửa hàng.' };

    if (itemId === 'stamina_flask') {
      if ((member.batteries || 0) >= item.maxCarry) {
        return { ok: false, error: `Bạn đã mang tối đa ${item.maxCarry} Bình Hồi Thể Lực!` };
      }
      if ((member.coins || 0) < item.price) {
        return { ok: false, error: `Không đủ Xu Sinh Tồn (cần ${item.price} Xu)!` };
      }
      member.coins -= item.price;
      member.batteries = (member.batteries || 0) + 1;
    } else if (itemId === 'energy_drink') {
      if ((member.energyDrinks || 0) >= item.maxCarry) {
        return { ok: false, error: `Bạn đã mang tối đa ${item.maxCarry} Nước Tăng Lực!` };
      }
      if ((member.coins || 0) < item.price) {
        return { ok: false, error: `Không đủ Xu Sinh Tồn (cần ${item.price} Xu)!` };
      }
      member.coins -= item.price;
      member.energyDrinks = (member.energyDrinks || 0) + 1;
    } else if (itemId === 'flashlight_upgrade') {
      const curLvl = member.flashlightLevel || 1;
      if (curLvl >= item.maxLevel) {
        return { ok: false, error: 'Đèn pin đã đạt cấp tối đa (Cấp 5)!' };
      }
      const price = getUpgradePrice('flashlight_upgrade', curLvl);
      if ((member.coins || 0) < price) {
        return { ok: false, error: `Không đủ Xu Sinh Tồn (cần ${price} Xu)!` };
      }
      member.coins -= price;
      member.flashlightLevel = curLvl + 1;
    } else if (itemId === 'stamina_upgrade') {
      const curLvl = member.staminaLevel || 1;
      if (curLvl >= item.maxLevel) {
        return { ok: false, error: 'Thể lực đã đạt cấp tối đa (Cấp 5)!' };
      }
      const price = getUpgradePrice('stamina_upgrade', curLvl);
      if ((member.coins || 0) < price) {
        return { ok: false, error: `Không đủ Xu Sinh Tồn (cần ${price} Xu)!` };
      }
      member.coins -= price;
      member.staminaLevel = curLvl + 1;
    } else {
      return { ok: false, error: 'Mặt hàng không được hỗ trợ.' };
    }

    const shopState = this.room.getShopState();
    this.io.to(this.room.code).emit(SOCKET_EVENTS.SHOP_STATE, shopState);
    this.io.to(this.room.code).emit(SOCKET_EVENTS.ROOM_STATE, this.room.getPublicState());

    return {
      ok: true,
      itemId,
      message: `Đã mua thành công ${item.name}!`,
      shopState,
    };
  }

  handleShopReady(socketId, payload = {}) {
    if (this.room.phase !== 'shop') {
      return { ok: false, error: 'Hiện không ở màn hình cửa hàng.' };
    }
    const member = this.room.members.get(socketId);
    if (!member) return { ok: false, error: 'Không tìm thấy người chơi.' };

    member.shopReady = typeof payload.ready === 'boolean' ? payload.ready : !member.shopReady;
    const shopState = this.room.getShopState();
    this.io.to(this.room.code).emit(SOCKET_EVENTS.SHOP_STATE, shopState);
    return { ok: true, ready: member.shopReady, shopState };
  }

  handleChat(socketId, payload = {}) {
    const member = this.room.members.get(socketId);
    if (!member) return;
    const raw = String(payload.text || '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    const text = raw.slice(0, 240);

    this.chatSeq++;
    this.io.to(this.room.code).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
      id: `msg-${this.chatSeq}-${Date.now()}`,
      senderId: member.id,
      senderName: member.name,
      characterId: member.characterId,
      text,
      isSystem: false,
      timestamp: Date.now(),
    });
  }

  handlePing(socketId, payload = {}) {
    if (this.phase !== 'playing') return;
    const player = this.players.get(socketId);
    if (!player || player.state === 'dead') return;

    const now = Date.now();
    if (now - player.lastPingMs < PING_COOLDOWN_MS) return;
    player.lastPingMs = now;

    const x = Number.isFinite(payload.x) ? payload.x : player.x;
    const y = Number.isFinite(payload.y) ? payload.y : PLAYER_EYE_HEIGHT * 0.5;
    const z = Number.isFinite(payload.z) ? payload.z : player.z;
    const label = String(payload.label || 'Đánh dấu').trim().slice(0, 48) || 'Đánh dấu';
    const charInfo = CHARACTERS[player.characterId];

    this.io.to(this.room.code).emit(SOCKET_EVENTS.PING_BROADCAST, {
      id: `ping-${player.id}-${now}`,
      senderId: player.id,
      senderName: player.name,
      characterId: player.characterId,
      color: charInfo?.accentColor || '#4ef2c5',
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      z: Number(z.toFixed(3)),
      label,
      timestamp: now,
      durationMs: 6500,
    });
  }

  removePlayer(socketId) {
    const player = this.players.get(socketId);
    if (!player) return;

    if (player.hidingLockerId) {
      const locker = this.lockers.get(player.hidingLockerId);
      if (locker && locker.occupantId === socketId) {
        locker.occupantId = null;
      }
    }
    for (const m of this.monsters) {
      m.notifyPlayerExitedLocker(socketId);
    }
    this.players.delete(socketId);

    for (const p of this.players.values()) {
      if (p.revivingTargetId === socketId) {
        p.revivingTargetId = null;
      }
    }

    if (this.phase === 'playing') {
      this.broadcastWorldState();
      this.checkGameOver();
      if (this.exitDoor.unlocked) {
        this.checkExitCompletion();
      }
    }
  }
}
