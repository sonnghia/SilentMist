// Shared constants for Silent Mist (used by both Node.js server and browser client)

export const MAX_PLAYERS = 4;
export const MAX_LEVELS = 50;
export const LEVELS_PER_CHAPTER = 10;
export const MAX_REVIVES_PER_LEVEL = 2;
export const REVIVE_DURATION_SEC = 2.0;
export const REVIVE_INVULN_SEC = 3.0;
export const MONSTER_STUN_LOOK_SEC = 0.8;

export const TILE_SIZE = 4.0; // meters per grid cell
export const WALL_HEIGHT = 3.6;
export const PLAYER_EYE_HEIGHT = 1.62;
export const PLAYER_RADIUS = 0.36;

export const CHARACTERS = {
  minh: {
    id: 'minh',
    name: 'Minh',
    role: 'Người dẫn đường',
    description: 'Áo khoác bomber xanh rêu, quần jean tối, ba lô có dải phản quang mờ trên vai.',
    accentColor: '#4e6b47',
    sleeveColor: '#3b4d36',
    pantsColor: '#1d2433',
    skinColor: '#e0b899',
  },
  linh: {
    id: 'linh',
    name: 'Linh',
    role: 'Người quan sát',
    description: 'Áo hoodie đỏ đô, mũ lưỡi trai tối màu, tai nghe quanh cổ.',
    accentColor: '#7a2232',
    sleeveColor: '#6b1d2a',
    pantsColor: '#1f1f26',
    skinColor: '#ebd0bc',
  },
  khoa: {
    id: 'khoa',
    name: 'Khoa',
    role: 'Kỹ thuật viên',
    description: 'Áo khoác gió vàng mù tạt, đeo kính cận, túi chéo đựng dụng cụ.',
    accentColor: '#c29427',
    sleeveColor: '#b88c24',
    pantsColor: '#252930',
    skinColor: '#ddb495',
  },
  an: {
    id: 'an',
    name: 'An',
    role: 'Người giữ lửa',
    description: 'Áo len xanh dương đậm, áo gile đen, có ống phát sáng xanh lục treo bên hông.',
    accentColor: '#224775',
    sleeveColor: '#1b3556',
    pantsColor: '#1a1d24',
    skinColor: '#e5c1a6',
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS);

export const CHAPTERS = [
  {
    chapter: 1,
    name: 'Chương 1: Dư Âm Lớp Học — Trường Học Bỏ Hoang',
    shortName: 'Trường Học Bỏ Hoang',
    subtitle: 'Lần theo tin nhắn 02:14 và dấu vết máy quay của Huy tại ngôi trường bị đóng cửa năm 1994',
    monsterName: 'Bóng Đen Hành Lang',
    monsterType: 'shadow',
    fogColor: 0x2a303c,
    fogDensity: 0.017,
    ambientColor: 0x6c7c94,
    ambientIntensity: 1.35,
    lightColor: 0xcfe2ff,
    wallTint: '#363b42',
    floorTint: '#25282e',
    ceilingTint: '#1a1d22',
    exitName: 'Cửa Hầm Xuống Chương 2',
  },
  {
    chapter: 2,
    name: 'Chương 2: Tầng Hầm Bệnh Viện Cũ',
    shortName: 'Tầng Hầm Bệnh Viện Cũ',
    subtitle: 'Lối hầm trường học dẫn sang khu bệnh viện ngầm bị phong tỏa từ thập niên 90',
    monsterName: 'Kẻ Mù Băng Gạc',
    monsterType: 'blind_bandaged',
    fogColor: 0x263432,
    fogDensity: 0.020,
    ambientColor: 0x648074,
    ambientIntensity: 1.28,
    lightColor: 0xb8d982,
    wallTint: '#2d3d31',
    floorTint: '#1c261f',
    ceilingTint: '#121a15',
    exitName: 'Thang Máy Thoát Lên Mặt Đất',
  },
  {
    chapter: 3,
    name: 'Chương 3: Chung Cư Hoang Sương Mù',
    shortName: 'Chung Cư Hoang Sương Mù',
    subtitle: 'Khu chung cư và khách sạn bỏ hoang bị cô lập trong sương cùng những tiếng gọi giả dạng',
    monsterName: 'Kẻ Giả Dạng',
    monsterType: 'mimic',
    fogColor: 0x2e313b,
    fogDensity: 0.019,
    ambientColor: 0x7a7682,
    ambientIntensity: 1.32,
    lightColor: 0xe8c48e,
    wallTint: '#40362f',
    floorTint: '#29211c',
    ceilingTint: '#1c1714',
    exitName: 'Lối Hầm Ngầm Sang Chương 4',
  },
  {
    chapter: 4,
    name: 'Chương 4: Hầm Mỏ & Cống Ngầm',
    shortName: 'Hầm Mỏ & Cống Ngầm',
    subtitle: 'Đường hầm tối tăm, vách đá ẩm ướt và tiếng kim loại cào đất vọng lại trong bóng tối',
    monsterName: 'Bóng Đêm Hầm Mỏ',
    monsterType: 'mine_stalker',
    fogColor: 0x282d36,
    fogDensity: 0.024,
    ambientColor: 0x686c75,
    ambientIntensity: 1.22,
    lightColor: 0xd99b66,
    wallTint: '#2b2826',
    floorTint: '#1a191a',
    ceilingTint: '#121112',
    exitName: 'Lối Lên Mặt Đất (Cổng Sắt Thủy Lực)',
  },
  {
    chapter: 5,
    name: 'Chương 5: Nhà Cổ & Rừng Sương Mù',
    shortName: 'Nhà Cổ & Rừng Sương Mù',
    subtitle: 'Căn nhà cổ nhiều gian giữa rừng sương — nơi Huy bị giam giữ trong Lõi Phong Ấn',
    monsterName: 'Thực Thể Rừng Sương',
    monsterType: 'mist_entity',
    fogColor: 0x2a2f3d,
    fogDensity: 0.022,
    ambientColor: 0x6e738c,
    ambientIntensity: 1.28,
    lightColor: 0xd4b68c,
    wallTint: '#2d2624',
    floorTint: '#1a1d19',
    ceilingTint: '#111015',
    exitName: 'Cánh Cổng Chính Thoát Khỏi Rừng Sương',
  },
];

export function getChapterForLevel(level) {
  const clamped = Math.max(1, Math.min(MAX_LEVELS, Math.floor(level) || 1));
  const idx = Math.floor((clamped - 1) / LEVELS_PER_CHAPTER);
  return CHAPTERS[idx] || CHAPTERS[0];
}

export function getLevelConfig(level) {
  const lvl = Math.max(1, Math.min(MAX_LEVELS, Math.floor(level) || 1));
  const chapter = getChapterForLevel(lvl);
  const stageInChapter = ((lvl - 1) % LEVELS_PER_CHAPTER) + 1; // 1..10
  const isChapterClimax = stageInChapter === 10;
  // Màn 10 (Ch1): mất điện toàn khu
  // Màn 20 (Ch2): báo động bệnh viện hú vang
  // Màn 30 (Ch3): rượt đuổi tốc độ cao + đèn hành lang tắt dần sau lưng
  // Màn 40 (Ch4): song quái Bóng Đêm Hầm Mỏ + Kẻ Mù Băng Gạc trong không gian hẹp
  // Màn 50 (Ch5): Đêm Tận (sương đỏ tối, cao trào cuối, Thực Thể Rừng Sương + Bóng Đen Hành Lang)
  const climaxMode = !isChapterClimax
    ? null
    : chapter.chapter === 1
      ? 'blackout'
      : chapter.chapter === 2
        ? 'hospital_alarm'
        : chapter.chapter === 3
          ? 'trailing_blackout'
          : chapter.chapter === 4
            ? 'dual_mine_blind'
            : 'final_night';
  const isBlackout = climaxMode === 'blackout';
  const hasHospitalAlarm = climaxMode === 'hospital_alarm';
  const hasTrailingBlackout = climaxMode === 'trailing_blackout';
  const hasDualMineBlind = climaxMode === 'dual_mine_blind';
  const isFinalNight = climaxMode === 'final_night';

  // Map scales steadily from level 1 to 50 for ~15 min pacing
  const gridCols = Math.min(25, 13 + Math.floor((lvl - 1) * 0.25) + (stageInChapter >= 5 ? 2 : 0));
  const gridRows = Math.min(25, 13 + Math.floor((lvl - 1) * 0.25) + (stageInChapter >= 7 ? 2 : 0));
  const roomCount = Math.min(18, 7 + Math.floor(stageInChapter * 0.8) + (chapter.chapter - 1));
  const puzzleCount = lvl <= 2 ? 3 : 4;
  const lockerCount = Math.min(14, 6 + Math.floor(stageInChapter * 0.6));
  const coinCount = 10 + stageInChapter * 2 + (chapter.chapter - 1) * 2;
  const staminaFlaskCount = Math.min(6, 3 + Math.floor(stageInChapter * 0.3) + Math.floor((chapter.chapter - 1) * 0.4));
  const clearRewardCoins = 40 + lvl * 8 + (isChapterClimax ? 60 : 0);

  // Monster difficulty scaling (-22% speed & detection range, longer retreat cooldown after stun)
  const monsterPatrolSpeed =
    (2.0 + (lvl - 1) * 0.03 + (isChapterClimax ? 0.65 : 0) + (hasTrailingBlackout ? 0.45 : 0)) * 0.78;
  const monsterChaseSpeed =
    (3.75 + (lvl - 1) * 0.035 + (isChapterClimax ? 0.85 : 0) + (hasTrailingBlackout ? 0.65 : 0)) * 0.78;
  const monsterDetectRange =
    (12.5 + (lvl - 1) * 0.12 + (isChapterClimax ? 4.5 : 0)) * 0.78;
  const monsterStunRetreatSec = Math.max(7.5, 12.0 - (lvl - 1) * 0.05 - (isChapterClimax ? 1.5 : 0));

  return {
    level: lvl,
    chapter: chapter.chapter,
    stageInChapter,
    chapterInfo: chapter,
    monsterType: chapter.monsterType || 'shadow',
    secondaryMonsterType: hasDualMineBlind ? 'blind_bandaged' : isFinalNight ? 'shadow' : null,
    isChapterClimax,
    climaxMode,
    isBlackout,
    hasHospitalAlarm,
    hasTrailingBlackout,
    hasDualMineBlind,
    isFinalNight,
    seed: 10007 * lvl + 31337,
    gridCols,
    gridRows,
    roomCount,
    puzzleCount,
    lockerCount,
    coinCount,
    staminaFlaskCount,
    clearRewardCoins,
    monsterPatrolSpeed,
    monsterChaseSpeed,
    monsterDetectRange,
    monsterStunRetreatSec,
  };
}

export const SHOP_ITEMS = {
  stamina_flask: {
    id: 'stamina_flask',
    name: 'Bình Hồi Thể Lực',
    shortName: 'Hồi sức (Phím 1)',
    description: 'Nhấn phím 1 để hồi ngay 100% thể lực và hết thở dốc tức thì.',
    type: 'consumable',
    hotkey: '1',
    price: 20,
    maxCarry: 5,
  },
  energy_drink: {
    id: 'energy_drink',
    name: 'Nước Tăng Lực',
    shortName: 'Tăng lực (Phím 2)',
    description: 'Nhấn phím 2 để hồi đầy thể lực và tăng tốc chạy trong 10 giây.',
    type: 'consumable',
    hotkey: '2',
    price: 30,
    maxCarry: 5,
  },
  flashlight_upgrade: {
    id: 'flashlight_upgrade',
    name: 'Nâng Cấp Đèn Pin',
    shortName: 'Đèn pin',
    description: 'Tăng tầm chiếu sáng xa hơn, chùm sáng rộng hơn và đẩy lùi Bóng Đen Hành Lang nhanh hơn (giữ xuyên suốt chiến dịch).',
    type: 'upgrade',
    maxLevel: 5,
    basePrice: 50,
    priceStep: 40,
  },
  stamina_upgrade: {
    id: 'stamina_upgrade',
    name: 'Nâng Cấp Thể Lực',
    shortName: 'Thể lực',
    description: 'Tăng thể lực tối đa và tốc độ hồi sức (giữ xuyên suốt chiến dịch).',
    type: 'upgrade',
    maxLevel: 5,
    basePrice: 45,
    priceStep: 35,
  },
};

export function getUpgradePrice(itemId, currentLevel) {
  const item = SHOP_ITEMS[itemId];
  if (!item || item.type !== 'upgrade') return 9999;
  return item.basePrice + (currentLevel - 1) * item.priceStep;
}

export function getFlashlightStats(level = 1) {
  const lvl = Math.max(1, Math.min(5, level));
  return {
    distance: 48 + (lvl - 1) * 7.5, // chiếu xa 48m..78m
    angle: Math.min(1.16, 0.72 + (lvl - 1) * 0.07), // chùm sáng rộng hơn theo cấp
    intensity: 12.0 + (lvl - 1) * 2.2, // sáng mạnh
    drainPerSec: 0, // Đèn pin không giới hạn pin!
    stunDrainMultiplier: 0,
    stunSpeedMultiplier: Number((1.0 + (lvl - 1) * 0.22).toFixed(2)), // đẩy lùi Bóng Đen nhanh hơn theo cấp
  };
}

export function getStaminaStats(level = 1) {
  const lvl = Math.max(1, Math.min(5, level));
  return {
    maxStamina: 130 + (lvl - 1) * 36, // +30% thể lực tối đa
    drainPerSec: 19,
    regenPerSec: 21 + (lvl - 1) * 3.5, // hồi thể lực nhanh hơn
    walkSpeed: 3.3,
    runSpeed: 5.55,
    boostSpeed: 6.9,
  };
}

export const PUZZLE_TYPES = {
  FUSE: 'fuse',
  KEYPAD: 'keypad',
  SYMBOLS: 'symbols',
  KEYCARD: 'keycard',
  STEAM_VALVES: 'steam_valves',
  COLOR_BREAKER: 'color_breaker',
  BACKUP_GENERATORS: 'backup_generators',
  RELIC_ALTAR: 'relic_altar',
};

export const BREAKER_COLORS = [
  { id: 'red', name: 'Đỏ', hex: '#d93838' },
  { id: 'green', name: 'Xanh Lục', hex: '#38b86b' },
  { id: 'yellow', name: 'Vàng', hex: '#e0b838' },
  { id: 'blue', name: 'Xanh Dương', hex: '#3b82d6' },
];

export const SYMBOL_DEFS = [
  { id: 'eye', name: 'Con Mắt', glyph: '◉', color: '#4ef2c5' },
  { id: 'cross', name: 'Chữ Thập', glyph: '✚', color: '#78e6ff' },
  { id: 'moon', name: 'Trăng Khuyết', glyph: '☾', color: '#c8a6ff' },
  { id: 'triangle', name: 'Tam Giác', glyph: '▲', color: '#9dff6e' },
];

export const SOCKET_EVENTS = {
  // Lobby & rooms
  CREATE_ROOM: 'room:create',
  JOIN_ROOM: 'room:join',
  LEAVE_ROOM: 'room:leave',
  ROOM_STATE: 'room:state',
  SELECT_CHARACTER: 'room:selectCharacter',
  SET_START_LEVEL: 'room:setStartLevel',
  APPLY_SAVE_CODE: 'room:applySaveCode',
  START_GAME: 'game:start',
  INTRO_SKIP: 'game:introSkip',
  INTRO_END: 'game:introEnd',
  RETRY_LEVEL: 'game:retryLevel',
  NEXT_LEVEL: 'game:nextLevel',

  // Real-time game sync
  GAME_INIT: 'game:init',
  PLAYER_UPDATE: 'player:update',
  PLAYERS_SNAPSHOT: 'players:snapshot',
  MONSTER_SNAPSHOT: 'monster:snapshot',
  WORLD_STATE: 'world:state',

  // Interactions
  DOOR_TOGGLE: 'world:doorToggle',
  LOCKER_TOGGLE: 'world:lockerToggle',
  PICKUP_ITEM: 'world:pickupItem',
  PUZZLE_ACTION: 'world:puzzleAction',
  EXIT_REACH: 'world:exitReach',
  NOISE_EVENT: 'world:noise',
  FLASHLIGHT_HIT_MONSTER: 'monster:flashlightHit',
  SNATCHER_SPOTTED: 'snatcher:spotted',
  MONSTER_AUDIO_CUE: 'monster:audioCue',

  // Revive & health
  REVIVE_PROGRESS: 'player:reviveProgress',
  PLAYER_DOWNED: 'player:downed',
  PLAYER_REVIVED: 'player:revived',
  PLAYER_DEAD: 'player:dead',
  PLAYER_ABDUCTED: 'player:abducted',
  GAME_OVER: 'game:over',
  LEVEL_COMPLETE: 'game:levelComplete',
  DOOMSDAY_TRIGGER: 'game:doomsday',
  CAMPAIGN_VICTORY: 'game:campaignVictory',

  // Shop
  SHOP_BUY: 'shop:buy',
  SHOP_READY: 'shop:ready',
  SHOP_STATE: 'shop:state',
  USE_CONSUMABLE: 'player:useConsumable',

  // Communication
  CHAT_SEND: 'chat:send',
  CHAT_MESSAGE: 'chat:message',
  PING_SEND: 'ping:send',
  PING_BROADCAST: 'ping:broadcast',
};
