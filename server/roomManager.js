import {
  CHARACTER_IDS,
  MAX_LEVELS,
  MAX_PLAYERS,
  SHOP_ITEMS,
  SOCKET_EVENTS,
} from '../public/engine/constants.js';
import { GameSession } from './gameSession.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 4;

let cachedSaveSystem = null;
async function getSaveSystem() {
  if (cachedSaveSystem) return cachedSaveSystem;
  try {
    cachedSaveSystem = await import('../public/shop/saveSystem.js');
  } catch {
    cachedSaveSystem = null;
  }
  return cachedSaveSystem;
}

function clampInt(val, min, max, fallback) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizePlayerName(raw, fallbackIndex = 1) {
  const cleaned = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return cleaned || `Người Chơi ${fallbackIndex}`;
}

function sanitizeProgress(raw = {}) {
  if (!raw || typeof raw !== 'object') {
    return {
      maxUnlockedLevel: 1,
      coins: 0,
      flashlightLevel: 1,
      staminaLevel: 1,
      batteries: 1,
      energyDrinks: 1,
    };
  }
  return {
    maxUnlockedLevel: clampInt(raw.maxUnlockedLevel, 1, MAX_LEVELS, 1),
    coins: clampInt(raw.coins, 0, 999999, 0),
    flashlightLevel: clampInt(raw.flashlightLevel, 1, 5, 1),
    staminaLevel: clampInt(raw.staminaLevel, 1, 5, 1),
    batteries: clampInt(raw.batteries, 0, 5, 1),
    energyDrinks: clampInt(raw.energyDrinks, 0, 5, 1),
  };
}

class Room {
  constructor(code, hostMember) {
    this.code = code;
    this.hostId = hostMember.id;
    this.phase = 'lobby'; // 'lobby' | 'playing' | 'shop' | 'gameover'
    this.startLevel = 1;
    this.currentLevel = 1;
    this.maxUnlockedLevel = hostMember.maxUnlockedLevel || 1;
    this.lastCompletedLevel = 0;
    this.lastRewardCoins = 0;
    this.members = new Map([[hostMember.id, hostMember]]);
    this.session = null;
    this.createdAt = Date.now();
    this.campaignStats = {
      startedAtMs: null,
      levelsCleared: 0,
      coinsCollected: 0,
      puzzlesSolved: 0,
      revivesGiven: 0,
      timesDowned: 0,
      monsterStuns: 0,
      perPlayer: new Map(),
    };
    this.collectedNotes = [];
    this.ensurePlayerStats(hostMember);
  }

  ensurePlayerStats(member) {
    if (!member) return null;
    let entry = this.campaignStats.perPlayer.get(member.id);
    if (!entry) {
      entry = {
        id: member.id,
        name: member.name,
        characterId: member.characterId,
        coinsCollected: 0,
        puzzlesSolved: 0,
        revivesGiven: 0,
        timesDowned: 0,
        monsterStuns: 0,
      };
      this.campaignStats.perPlayer.set(member.id, entry);
    } else {
      entry.name = member.name;
      entry.characterId = member.characterId;
    }
    return entry;
  }

  recordStat(playerId, statKey, delta = 1) {
    if (!Number.isFinite(delta) || delta === 0) return;
    if (typeof this.campaignStats[statKey] === 'number') {
      this.campaignStats[statKey] += delta;
    }
    const member = this.members.get(playerId);
    const entry = member ? this.ensurePlayerStats(member) : this.campaignStats.perPlayer.get(playerId);
    if (entry && typeof entry[statKey] === 'number') {
      entry[statKey] += delta;
    }
  }

  computeSurvivalRank(stat) {
    const score =
      (stat.puzzlesSolved || 0) * 20 +
      (stat.revivesGiven || 0) * 25 +
      (stat.monsterStuns || 0) * 15 +
      Math.floor((stat.coinsCollected || 0) / 10) -
      (stat.timesDowned || 0) * 22;
    if ((stat.timesDowned || 0) === 0 && score >= 40) return 'S';
    if ((stat.timesDowned || 0) <= 1 && score >= 15) return 'A';
    if ((stat.timesDowned || 0) <= 3) return 'B';
    return 'C';
  }

  buildCampaignVictoryPayload(levelCompleted, rewardCoins) {
    const now = Date.now();
    const totalDurationSec = this.campaignStats.startedAtMs
      ? Math.max(1, Math.round((now - this.campaignStats.startedAtMs) / 1000))
      : 1;

    const playerStats = [];
    for (const member of this.members.values()) {
      const s = this.ensurePlayerStats(member);
      playerStats.push({
        id: member.id,
        name: member.name,
        characterId: member.characterId,
        isHost: member.id === this.hostId,
        coins: member.coins,
        coinsCollected: s.coinsCollected,
        puzzlesSolved: s.puzzlesSolved,
        revivesGiven: s.revivesGiven,
        timesDowned: s.timesDowned,
        monsterStuns: s.monsterStuns,
        rank: this.computeSurvivalRank(s),
        flashlightLevel: member.flashlightLevel,
        staminaLevel: member.staminaLevel,
      });
    }

    const host = this.members.get(this.hostId) || this.members.values().next().value;
    const finalSaveCodeData = {
      maxUnlockedLevel: MAX_LEVELS,
      coins: host?.coins || 0,
      flashlightLevel: host?.flashlightLevel || 1,
      staminaLevel: host?.staminaLevel || 1,
      batteries: host?.batteries || 0,
      energyDrinks: host?.energyDrinks || 0,
    };

    return {
      levelCompleted,
      isCampaignComplete: true,
      rewardCoins,
      totalDurationSec,
      epilogue: {
        title: 'BÌNH MINH TRÊN RỪNG SƯƠNG MÙ',
        subtitle: 'Phong ấn 50 màn đã tan vỡ — Giải cứu thành công Huy và chấm dứt Dự Án Sương Lặng!',
        paragraphs: [
          'Khi mảnh cổ vật cuối cùng khớp vào Bệ Thờ Đá cổ và Cánh Cổng Chính mở toang, màn sương đỏ thẫm của Đêm Tận tan rã dưới những tia nắng bình minh đầu tiên xuyên qua tán rừng chết.',
          'Thực Thể Rừng Sương và Bóng Đen Hành Lang gầm lên lần cuối trước khi tan biến vĩnh viễn theo mạch sương cổ bị niêm phong. Ngay phía sau lõi phong ấn đã vỡ vụn, Huy loạng choạng bước ra — vẫn còn sống sau đêm kinh hoàng bị giam cầm làm mồi nhử.',
          'Từ tin nhắn cầu cứu lúc 02:14 sáng đến hành trình xuyên qua Trường Học 1994, Bệnh Viện Ngầm, Chung Cư Hoang, Hầm Mỏ và Căn Nhà Cổ — Minh, Linh, Khoa, An và Huy đã thoát khỏi cơn ác mộng mà không bỏ lại một ai phía sau.',
        ],
      },
      teamStats: {
        levelsCleared: this.campaignStats.levelsCleared,
        coinsCollected: this.campaignStats.coinsCollected,
        puzzlesSolved: this.campaignStats.puzzlesSolved,
        revivesGiven: this.campaignStats.revivesGiven,
        timesDowned: this.campaignStats.timesDowned,
        monsterStuns: this.campaignStats.monsterStuns,
        totalDurationSec,
      },
      playerStats,
      finalSaveCodeData,
      hostId: this.hostId,
    };
  }

  getPublicState() {
    const players = [];
    for (const m of this.members.values()) {
      players.push({
        id: m.id,
        name: m.name,
        characterId: m.characterId,
        isHost: m.id === this.hostId,
        coins: m.coins,
        flashlightLevel: m.flashlightLevel,
        staminaLevel: m.staminaLevel,
        batteries: m.batteries,
        energyDrinks: m.energyDrinks,
        maxUnlockedLevel: m.maxUnlockedLevel,
        shopReady: Boolean(m.shopReady),
      });
    }

    return {
      code: this.code,
      hostId: this.hostId,
      phase: this.phase,
      mode: this.members.size <= 1 ? 'solo' : 'coop',
      modeLabel: this.members.size <= 1 ? 'Chơi Đơn (Solo)' : `Phối Hợp (${this.members.size}/${MAX_PLAYERS} người)`,
      startLevel: this.startLevel,
      currentLevel: this.currentLevel,
      maxUnlockedLevel: this.maxUnlockedLevel,
      maxPlayers: MAX_PLAYERS,
      players,
    };
  }

  getShopState() {
    const levelCompleted = this.lastCompletedLevel || Math.max(1, this.currentLevel - 1);
    const isCampaignComplete = levelCompleted >= MAX_LEVELS;
    const nextLevel = isCampaignComplete ? MAX_LEVELS : Math.min(MAX_LEVELS, levelCompleted + 1);

    const players = [];
    for (const m of this.members.values()) {
      players.push({
        id: m.id,
        name: m.name,
        characterId: m.characterId,
        isHost: m.id === this.hostId,
        coins: m.coins,
        flashlightLevel: m.flashlightLevel,
        staminaLevel: m.staminaLevel,
        batteries: m.batteries,
        energyDrinks: m.energyDrinks,
        maxUnlockedLevel: m.maxUnlockedLevel,
        shopReady: Boolean(m.shopReady),
      });
    }

    return {
      levelCompleted,
      nextLevel,
      isCampaignComplete,
      rewardCoins: this.lastRewardCoins,
      hostId: this.hostId,
      players,
      items: SHOP_ITEMS,
    };
  }
}

export class RoomManager {
  constructor() {
    this.rooms = new Map(); // code -> Room
    this.socketToRoom = new Map(); // socketId -> roomCode
  }

  getRoomCount() {
    return this.rooms.size;
  }

  getRoomBySocket(socketId) {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) || null : null;
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 200; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
        code += ROOM_CODE_ALPHABET[idx];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Không thể tạo mã phòng mới lúc này.');
  }

  pickAvailableCharacter(room, preferredId) {
    const taken = new Set();
    if (room) {
      for (const m of room.members.values()) {
        taken.add(m.characterId);
      }
    }
    if (preferredId && CHARACTER_IDS.includes(preferredId) && !taken.has(preferredId)) {
      return preferredId;
    }
    for (const id of CHARACTER_IDS) {
      if (!taken.has(id)) return id;
    }
    return CHARACTER_IDS.includes(preferredId) ? preferredId : CHARACTER_IDS[0];
  }

  createRoom(socketId, payload = {}) {
    // Ensure socket is not lingering in another room
    if (this.socketToRoom.has(socketId)) {
      this.leaveRoom(socketId);
    }

    const code = this.generateRoomCode();
    const progress = sanitizeProgress(payload.progress || payload);
    const charId = CHARACTER_IDS.includes(payload.characterId) ? payload.characterId : CHARACTER_IDS[0];

    const hostMember = {
      id: socketId,
      name: sanitizePlayerName(payload.playerName, 1),
      characterId: charId,
      isHost: true,
      coins: progress.coins,
      flashlightLevel: progress.flashlightLevel,
      staminaLevel: progress.staminaLevel,
      batteries: progress.batteries,
      energyDrinks: progress.energyDrinks,
      maxUnlockedLevel: progress.maxUnlockedLevel,
      shopReady: false,
    };

    const room = new Room(code, hostMember);
    if (payload.startLevel) {
      room.startLevel = clampInt(payload.startLevel, 1, room.maxUnlockedLevel, 1);
      room.currentLevel = room.startLevel;
    }

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, code);

    return {
      ok: true,
      code,
      room: room.getPublicState(),
    };
  }

  joinRoom(socketId, payload = {}) {
    const code = String(payload.code || '')
      .trim()
      .toUpperCase();
    if (!code || code.length !== ROOM_CODE_LENGTH) {
      return { ok: false, error: 'Mã phòng phải gồm đúng 4 ký tự.' };
    }

    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Không tìm thấy phòng "${code}". Vui lòng kiểm tra lại mã phòng!` };
    }
    if (room.members.has(socketId)) {
      return { ok: true, code: room.code, room: room.getPublicState() };
    }
    if (room.members.size >= MAX_PLAYERS) {
      return { ok: false, error: `Phòng "${code}" đã đầy (tối đa ${MAX_PLAYERS} người chơi).` };
    }
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Phòng này đang trong màn chơi, không thể tham gia lúc này.' };
    }

    if (this.socketToRoom.has(socketId)) {
      this.leaveRoom(socketId);
    }

    const progress = sanitizeProgress(payload.progress || payload);
    const assignedChar = this.pickAvailableCharacter(room, payload.characterId);
    const member = {
      id: socketId,
      name: sanitizePlayerName(payload.playerName, room.members.size + 1),
      characterId: assignedChar,
      isHost: false,
      coins: progress.coins,
      flashlightLevel: progress.flashlightLevel,
      staminaLevel: progress.staminaLevel,
      batteries: progress.batteries,
      energyDrinks: progress.energyDrinks,
      maxUnlockedLevel: progress.maxUnlockedLevel,
      shopReady: false,
    };

    room.members.set(socketId, member);
    room.ensurePlayerStats(member);
    this.socketToRoom.set(socketId, code);

    return {
      ok: true,
      code,
      member,
      room: room.getPublicState(),
    };
  }

  leaveRoom(socketId) {
    const code = this.socketToRoom.get(socketId);
    if (!code) return { ok: false, deleted: false, room: null };

    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, deleted: false, room: null };

    const leftMember = room.members.get(socketId) || null;
    room.members.delete(socketId);

    if (room.session) {
      room.session.removePlayer(socketId);
    }

    if (room.members.size === 0) {
      if (room.session) {
        room.session.stop();
        room.session = null;
      }
      this.rooms.delete(code);
      return { ok: true, code, leftMember, newHost: null, deleted: true, room: null };
    }

    let newHost = null;
    if (room.hostId === socketId) {
      const nextMember = room.members.values().next().value;
      if (nextMember) {
        room.hostId = nextMember.id;
        nextMember.isHost = true;
        newHost = nextMember;
        // Keep room unlocked level at least as high as new host's unlocked level
        room.maxUnlockedLevel = Math.max(room.maxUnlockedLevel, nextMember.maxUnlockedLevel || 1);
      }
    }

    return {
      ok: true,
      code,
      leftMember,
      newHost,
      deleted: false,
      room,
    };
  }

  selectCharacter(socketId, characterId) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa tham gia phòng nào.' };
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Chỉ có thể đổi nhân vật khi đang ở sảnh chờ.' };
    }
    if (!CHARACTER_IDS.includes(characterId)) {
      return { ok: false, error: 'Nhân vật không hợp lệ.' };
    }

    for (const m of room.members.values()) {
      if (m.id !== socketId && m.characterId === characterId) {
        return { ok: false, error: 'Nhân vật này đã được đồng đội khác chọn trong phòng!' };
      }
    }

    const member = room.members.get(socketId);
    if (!member) return { ok: false, error: 'Không tìm thấy người chơi trong phòng.' };
    member.characterId = characterId;
    room.ensurePlayerStats(member);

    return { ok: true, room: room.getPublicState() };
  }

  setStartLevel(socketId, level) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa tham gia phòng nào.' };
    if (room.hostId !== socketId) {
      return { ok: false, error: 'Chỉ chủ phòng mới có thể chọn màn chơi bắt đầu.' };
    }
    if (room.phase !== 'lobby') {
      return { ok: false, error: 'Không thể đổi màn chơi khi trận đấu đang diễn ra.' };
    }

    const requested = Math.floor(Number(level));
    if (!Number.isFinite(requested) || requested < 1 || requested > MAX_LEVELS) {
      return { ok: false, error: `Màn chơi phải nằm trong khoảng từ 1 đến ${MAX_LEVELS}.` };
    }
    if (requested > room.maxUnlockedLevel) {
      return {
        ok: false,
        error: `Màn ${requested} chưa được mở khóa (hiện mở tới Màn ${room.maxUnlockedLevel}). Hãy vượt qua các màn trước hoặc nhập Mã Lưu!`,
      };
    }

    room.startLevel = requested;
    room.currentLevel = requested;
    return { ok: true, startLevel: requested, room: room.getPublicState() };
  }

  async applySaveCode(socketId, payload = {}) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa ở trong phòng chờ.' };
    const member = room.members.get(socketId);
    if (!member) return { ok: false, error: 'Không tìm thấy người chơi.' };

    let decodedData = null;

    if (typeof payload.code === 'string' && payload.code.trim().length > 0) {
      const saveSystem = await getSaveSystem();
      if (!saveSystem || typeof saveSystem.decodeSaveCode !== 'function') {
        return { ok: false, error: 'Hệ thống giải mã Mã Lưu tạm thời chưa sẵn sàng.' };
      }
      const res = saveSystem.decodeSaveCode(payload.code.trim());
      if (!res || !res.valid || !res.data) {
        return { ok: false, error: res?.error || 'Mã Lưu không hợp lệ hoặc bị sai ký tự kiểm tra!' };
      }
      decodedData = res.data;
    } else if (payload.progress && typeof payload.progress === 'object') {
      decodedData = payload.progress;
    } else if (Number.isFinite(Number(payload.maxUnlockedLevel))) {
      decodedData = payload;
    } else {
      return { ok: false, error: 'Vui lòng nhập Mã Lưu hợp lệ (ví dụ: SM-XXXX-XXXX).' };
    }

    const clean = sanitizeProgress(decodedData);
    member.maxUnlockedLevel = Math.max(member.maxUnlockedLevel || 1, clean.maxUnlockedLevel);
    member.coins = Math.max(member.coins || 0, clean.coins);
    member.flashlightLevel = Math.max(member.flashlightLevel || 1, clean.flashlightLevel);
    member.staminaLevel = Math.max(member.staminaLevel || 1, clean.staminaLevel);

    // Unlock levels on the room when host applies their Save Code
    const isHost = room.hostId === socketId;
    if (isHost) {
      room.maxUnlockedLevel = Math.max(room.maxUnlockedLevel, member.maxUnlockedLevel);
      if (room.startLevel > room.maxUnlockedLevel) {
        room.startLevel = room.maxUnlockedLevel;
      }
    }

    return {
      ok: true,
      appliedToRoom: isHost,
      progress: {
        maxUnlockedLevel: member.maxUnlockedLevel,
        coins: member.coins,
        flashlightLevel: member.flashlightLevel,
        staminaLevel: member.staminaLevel,
        batteries: member.batteries,
        energyDrinks: member.energyDrinks,
      },
      message: isHost
        ? `Áp dụng Mã Lưu thành công! Đã mở khóa tới Màn ${room.maxUnlockedLevel} (${member.coins} Xu, Đèn pin Cấp ${member.flashlightLevel}, Thể lực Cấp ${member.staminaLevel}).`
        : `Áp dụng Mã Lưu cá nhân thành công! (${member.coins} Xu, Đèn pin Cấp ${member.flashlightLevel}, Thể lực Cấp ${member.staminaLevel}).`,
      room: room.getPublicState(),
    };
  }

  startGame(socketId, io) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa tham gia phòng nào.' };
    if (room.hostId !== socketId) {
      return { ok: false, error: 'Chỉ chủ phòng mới có thể bắt đầu trò chơi!' };
    }
    if (room.phase === 'playing') {
      return { ok: false, error: 'Trò chơi đang diễn ra rồi.' };
    }

    if (room.session) {
      room.session.stop();
      room.session = null;
    }

    if (!room.campaignStats.startedAtMs || room.phase === 'victory') {
      room.campaignStats.startedAtMs = Date.now();
      if (room.phase === 'victory') {
        room.campaignStats.levelsCleared = 0;
        room.campaignStats.coinsCollected = 0;
        room.campaignStats.puzzlesSolved = 0;
        room.campaignStats.revivesGiven = 0;
        room.campaignStats.timesDowned = 0;
        room.campaignStats.monsterStuns = 0;
        room.campaignStats.perPlayer.clear();
        for (const m of room.members.values()) room.ensurePlayerStats(m);
      }
    }

    const levelToPlay = clampInt(room.startLevel, 1, room.maxUnlockedLevel, 1);
    room.currentLevel = levelToPlay;
    room.session = new GameSession(room, levelToPlay, io);
    room.session.start();

    return { ok: true, level: levelToPlay, room: room.getPublicState() };
  }

  retryLevel(socketId, io) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa tham gia phòng nào.' };
    if (room.hostId !== socketId) {
      return { ok: false, error: 'Chỉ chủ phòng mới có thể chọn chơi lại màn này!' };
    }

    if (room.session) {
      room.session.stop();
      room.session = null;
    }

    const levelToRetry = clampInt(room.currentLevel, 1, MAX_LEVELS, 1);
    room.session = new GameSession(room, levelToRetry, io);
    room.session.start();

    return { ok: true, level: levelToRetry, room: room.getPublicState() };
  }

  nextLevel(socketId, io) {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { ok: false, error: 'Bạn chưa tham gia phòng nào.' };
    if (room.hostId !== socketId) {
      return { ok: false, error: 'Chỉ chủ phòng mới có thể chuyển sang màn tiếp theo!' };
    }
    if (room.phase !== 'shop') {
      return { ok: false, error: 'Chỉ có thể sang màn tiếp theo sau khi hoàn thành màn hiện tại.' };
    }

    if (room.lastCompletedLevel >= MAX_LEVELS) {
      // Completed entire 50-level campaign -> return to lobby
      if (room.session) {
        room.session.stop();
        room.session = null;
      }
      room.phase = 'lobby';
      room.startLevel = MAX_LEVELS;
      room.currentLevel = MAX_LEVELS;
      io.to(room.code).emit(SOCKET_EVENTS.ROOM_STATE, room.getPublicState());
      return { ok: true, campaignComplete: true, room: room.getPublicState() };
    }

    if (room.session) {
      room.session.stop();
      room.session = null;
    }

    const nextLvl = clampInt(room.currentLevel, 1, MAX_LEVELS, 1);
    room.startLevel = nextLvl;
    room.session = new GameSession(room, nextLvl, io);
    room.session.start();

    return { ok: true, level: nextLvl, room: room.getPublicState() };
  }

  shutdownAll() {
    for (const room of this.rooms.values()) {
      if (room.session) {
        room.session.stop();
        room.session = null;
      }
    }
    this.rooms.clear();
    this.socketToRoom.clear();
  }
}
