// Procedural multi-stage horror puzzle generator for Silent Mist (PURE JS - NO THREE.JS)

import { PUZZLE_TYPES, BREAKER_COLORS, SYMBOL_DEFS, TILE_SIZE } from '../engine/constants.js';
import { getNotesForLevel } from './storyData.js';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V'];

const KEYCARD_NAMES_BY_CHAPTER = {
  1: 'Thẻ Từ Hiệu Trưởng',
  2: 'Thẻ Từ Bác Sĩ Hầm',
  3: 'Thẻ Từ Quản Lý Chung Cư',
  4: 'Thẻ Từ Kỹ Sư Hầm Mỏ',
  5: 'Ấn Ký Chủ Nhà Cổ',
};

const RELIC_NAMES_BY_SYMBOL = {
  eye: 'Mảnh Cổ Vật Con Mắt',
  cross: 'Mảnh Cổ Vật Chữ Thập',
  moon: 'Mảnh Cổ Vật Trăng Khuyết',
  triangle: 'Mảnh Cổ Vật Tam Giác',
};

/**
 * Fallback wall spots computed from room grid bounds if mapGenerator didn't attach wallSpots.
 */
function getRoomWallSpots(room) {
  if (Array.isArray(room.wallSpots) && room.wallSpots.length > 0) {
    return room.wallSpots;
  }
  const ts = TILE_SIZE;
  const minX = room.col * ts + 0.22;
  const maxX = (room.col + room.w) * ts - 0.22;
  const minZ = room.row * ts + 0.22;
  const maxZ = (room.row + room.h) * ts - 0.22;
  const cx = room.center ? room.center.x : (minX + maxX) * 0.5;
  const cz = room.center ? room.center.z : (minZ + maxZ) * 0.5;
  return [
    { x: cx, z: minZ, normal: { x: 0, z: 1 }, roomId: room.id },
    { x: cx, z: maxZ, normal: { x: 0, z: -1 }, roomId: room.id },
    { x: minX, z: cz, normal: { x: 1, z: 0 }, roomId: room.id },
    { x: maxX, z: cz, normal: { x: -1, z: 0 }, roomId: room.id },
  ];
}

/**
 * Fallback floor spots computed from room grid bounds if mapGenerator didn't attach floorSpots.
 */
function getRoomFloorSpots(room) {
  if (Array.isArray(room.floorSpots) && room.floorSpots.length > 0) {
    return room.floorSpots;
  }
  const cx = room.center ? room.center.x : (room.col + room.w * 0.5) * TILE_SIZE;
  const cz = room.center ? room.center.z : (room.row + room.h * 0.5) * TILE_SIZE;
  return [
    { x: cx, z: cz, roomId: room.id },
    { x: cx - 0.9, z: cz - 0.7, roomId: room.id },
    { x: cx + 0.9, z: cz + 0.7, roomId: room.id },
    { x: cx - 0.8, z: cz + 0.8, roomId: room.id },
    { x: cx + 0.8, z: cz - 0.8, roomId: room.id },
  ];
}

function distSq2D(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}

/**
 * Chooses 3-4 puzzle types for the level.
 * Chapters 1–3 (levels 1–30) keep their exact selection untouched.
 * Chapter 4 always features BACKUP_GENERATORS; Chapter 5 always features RELIC_ALTAR (especially Màn 50!).
 */
function selectPuzzleTypes(levelConfig) {
  const puzzleCount = Math.max(3, Math.min(4, levelConfig.puzzleCount || 3));
  const chapter = levelConfig.chapter || 1;
  const stage = levelConfig.stageInChapter || 1;

  if (chapter === 1) {
    return puzzleCount === 3
      ? [PUZZLE_TYPES.FUSE, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.SYMBOLS]
      : [PUZZLE_TYPES.FUSE, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.SYMBOLS, PUZZLE_TYPES.KEYCARD];
  }

  if (chapter === 2) {
    const classicPairs = [
      [PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.KEYCARD],
      [PUZZLE_TYPES.FUSE, PUZZLE_TYPES.SYMBOLS],
      [PUZZLE_TYPES.FUSE, PUZZLE_TYPES.KEYCARD],
      [PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.SYMBOLS],
    ];
    const pair = classicPairs[(stage - 1) % classicPairs.length];
    return [PUZZLE_TYPES.STEAM_VALVES, PUZZLE_TYPES.COLOR_BREAKER, pair[0], pair[1]];
  }

  if (chapter === 3) {
    const ch3Sets = [
      [PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.KEYCARD, PUZZLE_TYPES.SYMBOLS],
      [PUZZLE_TYPES.STEAM_VALVES, PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.FUSE],
      [PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.FUSE, PUZZLE_TYPES.KEYCARD, PUZZLE_TYPES.SYMBOLS],
      [PUZZLE_TYPES.STEAM_VALVES, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.KEYCARD, PUZZLE_TYPES.COLOR_BREAKER],
    ];
    return ch3Sets[(stage - 1) % ch3Sets.length];
  }

  if (chapter === 4) {
    // Chapter 4 (Hầm Mỏ & Cống Ngầm): always includes sequential BACKUP_GENERATORS
    const ch4Sets = [
      [PUZZLE_TYPES.BACKUP_GENERATORS, PUZZLE_TYPES.STEAM_VALVES, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.KEYCARD],
      [PUZZLE_TYPES.BACKUP_GENERATORS, PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.FUSE, PUZZLE_TYPES.SYMBOLS],
      [PUZZLE_TYPES.BACKUP_GENERATORS, PUZZLE_TYPES.STEAM_VALVES, PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.KEYCARD],
      [PUZZLE_TYPES.BACKUP_GENERATORS, PUZZLE_TYPES.FUSE, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.SYMBOLS],
    ];
    return ch4Sets[(stage - 1) % ch4Sets.length];
  }

  // Chapter 5 (Nhà Cổ & Rừng Sương Mù): ALWAYS includes RELIC_ALTAR (especially Màn 50 "Đêm Tận"!)
  const ch5Sets = [
    [PUZZLE_TYPES.RELIC_ALTAR, PUZZLE_TYPES.SYMBOLS, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.KEYCARD],
    [PUZZLE_TYPES.RELIC_ALTAR, PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.SYMBOLS, PUZZLE_TYPES.FUSE],
    [PUZZLE_TYPES.RELIC_ALTAR, PUZZLE_TYPES.BACKUP_GENERATORS, PUZZLE_TYPES.KEYPAD, PUZZLE_TYPES.SYMBOLS],
    [PUZZLE_TYPES.RELIC_ALTAR, PUZZLE_TYPES.COLOR_BREAKER, PUZZLE_TYPES.KEYCARD, PUZZLE_TYPES.SYMBOLS],
  ];
  return ch5Sets[(stage - 1) % ch5Sets.length];
}

/**
 * Generates 3-4 multi-stage puzzles, collectibles (coins, fuses, keycards, relics, story notes),
 * and wall clues (keypad digits, flashlight-only UV symbols, and whiteboard color diagrams).
 *
 * @param {SeededRandom} rng
 * @param {object} levelConfig - from getLevelConfig(level)
 * @param {Array} rooms - array of room objects from mapGenerator
 * @returns {{ puzzles: Array, collectibles: Array, clues: Array }}
 */
export function generatePuzzlesForMap(rng, levelConfig, rooms) {
  const puzzles = [];
  const collectibles = [];
  const clues = [];

  const usedWallPositions = [];
  const usedFloorPositions = [];

  const nonSpawnRooms = rooms.filter((r) => !r.isSpawn);
  const regularRooms = rooms.filter((r) => !r.isSpawn && !r.isExit);
  const candidateRooms =
    regularRooms.length >= 4 ? regularRooms : nonSpawnRooms.length > 0 ? nonSpawnRooms : rooms;
  const allSearchRooms = nonSpawnRooms.length > 0 ? nonSpawnRooms : rooms;

  function claimWallSpot(room, minSpacing = 1.15, preferredY = 1.45) {
    const spots = rng.shuffle(getRoomWallSpots(room));
    for (const s of spots) {
      let tooClose = false;
      for (const used of usedWallPositions) {
        if (distSq2D(s, used) < minSpacing * minSpacing) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        usedWallPositions.push({ x: s.x, z: s.z });
        return {
          position: { x: Number(s.x.toFixed(3)), y: preferredY, z: Number(s.z.toFixed(3)) },
          wallNormal: { x: s.normal.x, z: s.normal.z },
        };
      }
    }
    const fallback = spots[0] || {
      x: room.center.x,
      z: room.center.z,
      normal: { x: 0, z: 1 },
    };
    const tangentX = -fallback.normal.z;
    const tangentZ = fallback.normal.x;
    const jitter = rng.range(-0.45, 0.45);
    const pos = {
      x: Number((fallback.x + tangentX * jitter).toFixed(3)),
      y: preferredY,
      z: Number((fallback.z + tangentZ * jitter).toFixed(3)),
    };
    usedWallPositions.push({ x: pos.x, z: pos.z });
    return { position: pos, wallNormal: { x: fallback.normal.x, z: fallback.normal.z } };
  }

  function claimFloorSpot(room, minSpacing = 0.85, y = 0.45) {
    const spots = rng.shuffle(getRoomFloorSpots(room));
    for (const s of spots) {
      let tooClose = false;
      for (const used of usedFloorPositions) {
        if (distSq2D(s, used) < minSpacing * minSpacing) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        usedFloorPositions.push({ x: s.x, z: s.z });
        return { x: Number(s.x.toFixed(3)), y, z: Number(s.z.toFixed(3)) };
      }
    }
    const base = room.center || {
      x: (room.col + room.w * 0.5) * TILE_SIZE,
      z: (room.row + room.h * 0.5) * TILE_SIZE,
    };
    const pos = {
      x: Number((base.x + rng.range(-0.9, 0.9)).toFixed(3)),
      y,
      z: Number((base.z + rng.range(-0.9, 0.9)).toFixed(3)),
    };
    usedFloorPositions.push({ x: pos.x, z: pos.z });
    return pos;
  }

  const shuffledPuzzleRooms = rng.shuffle(candidateRooms);
  const pickPuzzleRoom = (preferredTypes, usedRoomIds) => {
    for (const r of shuffledPuzzleRooms) {
      if (!usedRoomIds.has(r.id) && preferredTypes.includes(r.type)) {
        usedRoomIds.add(r.id);
        return r;
      }
    }
    for (const r of shuffledPuzzleRooms) {
      if (!usedRoomIds.has(r.id)) {
        usedRoomIds.add(r.id);
        return r;
      }
    }
    return rng.pick(allSearchRooms);
  };

  const selectedTypes = selectPuzzleTypes(levelConfig);
  const usedPuzzleRoomIds = new Set();

  function getOtherRooms(excludeRoomId, count) {
    const others = rng.shuffle(allSearchRooms.filter((r) => r.id !== excludeRoomId));
    const result = [];
    for (let i = 0; i < count; i++) {
      if (others.length > 0) {
        result.push(others[i % others.length]);
      } else {
        result.push(allSearchRooms[i % allSearchRooms.length]);
      }
    }
    return result;
  }

  // 1. FUSE PUZZLE
  if (selectedTypes.includes(PUZZLE_TYPES.FUSE)) {
    const stationRoom = pickPuzzleRoom(['electrical', 'storage', 'security'], usedPuzzleRoomIds);
    const placement = claimWallSpot(stationRoom, 1.3, 1.45);
    const requiredCount = levelConfig.isChapterClimax || levelConfig.level >= 8 ? 3 : 2;
    const puzzleId = `puzzle-fuse-${levelConfig.level}`;
    const itemIds = [];

    const fuseRooms = getOtherRooms(stationRoom.id, requiredCount);
    for (let i = 0; i < requiredCount; i++) {
      const fRoom = fuseRooms[i];
      const itemId = `item-fuse-${levelConfig.level}-${i + 1}`;
      itemIds.push(itemId);
      collectibles.push({
        id: itemId,
        kind: 'fuse',
        label: `Cầu Chì Công Suất #${i + 1}`,
        position: claimFloorSpot(fRoom, 0.9, 0.35),
        roomId: fRoom.id,
        roomName: fRoom.name,
        puzzleId,
        picked: false,
      });
    }

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.FUSE,
      title: 'Khôi Phục Tủ Cầu Chì',
      hint: `Tìm đủ ${requiredCount} Cầu Chì thất lạc trong các phòng và lắp vào tủ điện tại ${stationRoom.name}.`,
      roomId: stationRoom.id,
      roomName: stationRoom.name,
      position: placement.position,
      wallNormal: placement.wallNormal,
      solved: false,
      data: {
        requiredCount,
        installedCount: 0,
        itemIds,
      },
    });
  }

  // 2. KEYPAD PUZZLE
  if (selectedTypes.includes(PUZZLE_TYPES.KEYPAD)) {
    const stationRoom = pickPuzzleRoom(['security', 'office', 'infirmary'], usedPuzzleRoomIds);
    const placement = claimWallSpot(stationRoom, 1.3, 1.48);
    const puzzleId = `puzzle-keypad-${levelConfig.level}`;

    const digits = [rng.int(1, 9), rng.int(0, 9), rng.int(0, 9), rng.int(0, 9)];
    const code = digits.join('');

    const clueRooms = getOtherRooms(stationRoom.id, 4);
    for (let i = 0; i < 4; i++) {
      const cRoom = clueRooms[i];
      const spot = claimWallSpot(cRoom, 1.0, 1.52);
      clues.push({
        id: `clue-keypad-${levelConfig.level}-${i + 1}`,
        kind: 'keypad_digit',
        type: 'keypad_digit',
        puzzleId,
        roomId: cRoom.id,
        roomName: cRoom.name,
        position: spot.position,
        wallNormal: spot.wallNormal,
        text: `Mảnh giấy mật mã — Số #${i + 1}: ${digits[i]}`,
        shortLabel: `Số #${i + 1}: ${digits[i]}`,
        requiresFlashlight: false,
        digitIndex: i,
        digitValue: String(digits[i]),
      });
    }

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.KEYPAD,
      title: 'Giải Mật Mã Bàn Phím An Ninh',
      hint: `Tìm 4 mảnh giấy ghi chữ số mật mã dán trên tường các phòng rồi nhập vào bàn phím tại ${stationRoom.name}.`,
      roomId: stationRoom.id,
      roomName: stationRoom.name,
      position: placement.position,
      wallNormal: placement.wallNormal,
      solved: false,
      data: {
        code,
        digitsFound: [],
      },
    });
  }

  // 3. SYMBOLS PUZZLE
  if (selectedTypes.includes(PUZZLE_TYPES.SYMBOLS)) {
    const stationRoom = pickPuzzleRoom(
      ['library', 'classroom', 'bedroom', 'lab', 'hall', 'mine'],
      usedPuzzleRoomIds
    );
    const placement = claimWallSpot(stationRoom, 1.6, 1.45);
    const puzzleId = `puzzle-symbols-${levelConfig.level}`;

    const seqLength = levelConfig.isChapterClimax ? 4 : 3;
    const pickedSymbols = rng.shuffle(SYMBOL_DEFS).slice(0, seqLength);
    const sequence = pickedSymbols.map((s) => s.id);

    const tangentX = -placement.wallNormal.z;
    const tangentZ = placement.wallNormal.x;
    const switchSpacing = 0.52;
    const allSwitchesOrder = rng.shuffle(pickedSymbols);
    const switches = allSwitchesOrder.map((sym, idx) => {
      const offset = (idx - (allSwitchesOrder.length - 1) * 0.5) * switchSpacing;
      return {
        id: `switch-${levelConfig.level}-${sym.id}`,
        symbolId: sym.id,
        symbolName: sym.name,
        glyph: sym.glyph,
        color: sym.color,
        position: {
          x: Number((placement.position.x + tangentX * offset).toFixed(3)),
          y: 1.42,
          z: Number((placement.position.z + tangentZ * offset).toFixed(3)),
        },
        wallNormal: { x: placement.wallNormal.x, z: placement.wallNormal.z },
        pressed: false,
      };
    });

    const uvRooms = getOtherRooms(stationRoom.id, seqLength);
    for (let i = 0; i < seqLength; i++) {
      const sym = pickedSymbols[i];
      const uRoom = uvRooms[i];
      const spot = claimWallSpot(uRoom, 1.0, 1.55);
      const roman = ROMAN_NUMERALS[i] || String(i + 1);
      clues.push({
        id: `clue-uv-${levelConfig.level}-${i + 1}`,
        kind: 'uv_symbol',
        type: 'uv_symbol',
        puzzleId,
        roomId: uRoom.id,
        roomName: uRoom.name,
        position: spot.position,
        wallNormal: spot.wallNormal,
        text: `Ký hiệu ẩn ${roman}: ${sym.name} (${sym.glyph})`,
        shortLabel: `${roman} · ${sym.glyph}`,
        symbolId: sym.id,
        symbolName: sym.name,
        glyph: sym.glyph,
        color: sym.color,
        requiresFlashlight: true,
        symbolOrder: i + 1,
      });
    }

    const orderPreview = ROMAN_NUMERALS.slice(0, seqLength).join(' → ');
    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.SYMBOLS,
      title: 'Kích Hoạt Bảng Ký Hiệu Ẩn',
      hint: `Chiếu đèn pin lên tường các phòng để làm hiện ký hiệu huỳnh quang (${orderPreview}), rồi nhấn công tắc theo đúng thứ tự tại ${stationRoom.name}.`,
      roomId: stationRoom.id,
      roomName: stationRoom.name,
      position: placement.position,
      wallNormal: placement.wallNormal,
      solved: false,
      data: {
        sequence,
        currentProgress: [],
        switches,
      },
    });
  }

  // 4. KEYCARD PUZZLE
  if (selectedTypes.includes(PUZZLE_TYPES.KEYCARD)) {
    const stationRoom = pickPuzzleRoom(['office', 'exit', 'security', 'infirmary'], usedPuzzleRoomIds);
    const placement = claimWallSpot(stationRoom, 1.3, 1.46);
    const puzzleId = `puzzle-keycard-${levelConfig.level}`;
    const keycardName = KEYCARD_NAMES_BY_CHAPTER[levelConfig.chapter] || 'Thẻ Từ Hiệu Trưởng';
    const keycardItemId = `item-keycard-${levelConfig.level}`;

    const cardCandidates = allSearchRooms
      .filter((r) => r.id !== stationRoom.id)
      .sort((a, b) => distSq2D(b.center, stationRoom.center) - distSq2D(a.center, stationRoom.center));
    const cardRoom = cardCandidates[0] || allSearchRooms[0];

    collectibles.push({
      id: keycardItemId,
      kind: 'keycard',
      label: keycardName,
      position: claimFloorSpot(cardRoom, 0.9, 0.36),
      roomId: cardRoom.id,
      roomName: cardRoom.name,
      puzzleId,
      picked: false,
    });

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.KEYCARD,
      title: `Quẹt ${keycardName}`,
      hint: `Tìm ${keycardName} trong khu vực rồi mang về quẹt tại đầu đọc thẻ ở ${stationRoom.name}.`,
      roomId: stationRoom.id,
      roomName: stationRoom.name,
      position: placement.position,
      wallNormal: placement.wallNormal,
      solved: false,
      data: {
        keycardItemId,
        keycardName,
      },
    });
  }

  // 5. STEAM VALVES PUZZLE (Chapter 2+)
  if (selectedTypes.includes(PUZZLE_TYPES.STEAM_VALVES)) {
    const puzzleId = `puzzle-steam-${levelConfig.level}`;
    const requiredCount = levelConfig.isChapterClimax || levelConfig.chapter >= 3 ? 4 : 3;

    const preferredOrder = rng.shuffle(candidateRooms).sort((a, b) => {
      const pref = new Set(['storage', 'electrical', 'lab', 'infirmary', 'sewer']);
      return (pref.has(b.type) ? 1 : 0) - (pref.has(a.type) ? 1 : 0);
    });

    const valveRooms = [];
    for (const r of preferredOrder) {
      if (valveRooms.length >= requiredCount) break;
      valveRooms.push(r);
    }
    while (valveRooms.length < requiredCount) {
      valveRooms.push(allSearchRooms[valveRooms.length % allSearchRooms.length]);
    }

    const valves = valveRooms.map((vRoom, idx) => {
      const spot = claimWallSpot(vRoom, 1.35, 1.32);
      return {
        id: `valve-${levelConfig.level}-${idx + 1}`,
        label: `Van Hơi #${idx + 1}`,
        roomId: vRoom.id,
        roomName: vRoom.name,
        position: spot.position,
        wallNormal: spot.wallNormal,
        closed: false,
      };
    });

    const primaryValve = valves[0];
    usedPuzzleRoomIds.add(primaryValve.roomId);

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.STEAM_VALVES,
      title: 'Khóa Van Hơi Nước',
      hint: `Tìm và khóa đủ ${requiredCount} van hơi nước rò rỉ trong các phòng (tiếng xì hơi rất lớn, cẩn thận bị phát hiện!).`,
      roomId: primaryValve.roomId,
      roomName: primaryValve.roomName,
      position: { ...primaryValve.position },
      wallNormal: { ...primaryValve.wallNormal },
      solved: false,
      data: {
        valves,
        closedCount: 0,
        requiredCount,
        steamZonePos: { ...primaryValve.position },
      },
    });
  }

  // 6. COLOR BREAKER PUZZLE (Chapter 2+)
  if (selectedTypes.includes(PUZZLE_TYPES.COLOR_BREAKER)) {
    const stationRoom = pickPuzzleRoom(
      ['electrical', 'security', 'office', 'storage'],
      usedPuzzleRoomIds
    );
    const placement = claimWallSpot(stationRoom, 1.35, 1.46);
    const puzzleId = `puzzle-color-breaker-${levelConfig.level}`;

    const shuffledColors = rng.shuffle(BREAKER_COLORS);
    const sequence = shuffledColors.map((c) => c.id);
    const seqLabel = shuffledColors.map((c) => c.name).join(' → ');

    const otherRooms = rng.shuffle(allSearchRooms.filter((r) => r.id !== stationRoom.id));
    const diagramRoom =
      otherRooms.find((r) =>
        ['lab', 'infirmary', 'library', 'classroom', 'bedroom', 'office', 'mine', 'hall'].includes(r.type)
      ) ||
      otherRooms[0] ||
      stationRoom;

    const diagSpot = claimWallSpot(diagramRoom, 1.45, 1.58);
    clues.push({
      id: `clue-color-${levelConfig.level}`,
      kind: 'color_diagram',
      type: 'color_diagram',
      puzzleId,
      roomId: diagramRoom.id,
      roomName: diagramRoom.name,
      position: diagSpot.position,
      wallNormal: diagSpot.wallNormal,
      requiresFlashlight: false,
      sequence,
      text: `Sơ đồ bảng điện (Bảng Trắng — ${diagramRoom.name}): ${seqLabel}`,
      shortLabel: `Sơ đồ màu: ${seqLabel}`,
    });

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.COLOR_BREAKER,
      title: 'Bật Bảng Công Tắc Màu',
      hint: `Tìm sơ đồ mạch điện vẽ trên bảng trắng (${diagramRoom.name} hoặc các phòng lân cận), rồi bật đúng thứ tự 4 công tắc màu tại ${stationRoom.name}.`,
      roomId: stationRoom.id,
      roomName: stationRoom.name,
      position: placement.position,
      wallNormal: placement.wallNormal,
      solved: false,
      data: {
        sequence,
        currentProgress: [],
        diagramRoomId: diagramRoom.id,
        diagramRoomName: diagramRoom.name,
      },
    });
  }

  // 7. BACKUP GENERATORS PUZZLE (Chapter 4+: 3-4 sequential diesel generators activated in order 1..N)
  if (selectedTypes.includes(PUZZLE_TYPES.BACKUP_GENERATORS)) {
    const puzzleId = `puzzle-gen-${levelConfig.level}`;
    const requiredCount = levelConfig.isChapterClimax ? 4 : 3;

    const preferredOrder = rng.shuffle(candidateRooms).sort((a, b) => {
      const pref = new Set(['electrical', 'mine', 'sewer', 'storage', 'security']);
      return (pref.has(b.type) ? 1 : 0) - (pref.has(a.type) ? 1 : 0);
    });

    const genRooms = [];
    for (const r of preferredOrder) {
      if (genRooms.length >= requiredCount) break;
      genRooms.push(r);
    }
    while (genRooms.length < requiredCount) {
      genRooms.push(allSearchRooms[genRooms.length % allSearchRooms.length]);
    }

    const generators = genRooms.map((gRoom, idx) => {
      const spot = claimWallSpot(gRoom, 1.5, 1.05);
      // Step unit slightly inward from wall so chunky diesel housing sits flush against the wall
      const gx = Number((spot.position.x + spot.wallNormal.x * 0.38).toFixed(3));
      const gz = Number((spot.position.z + spot.wallNormal.z * 0.38).toFixed(3));
      return {
        id: `gen-${levelConfig.level}-${idx + 1}`,
        order: idx + 1,
        label: `Trạm Phát Điện #${idx + 1}`,
        roomId: gRoom.id,
        roomName: gRoom.name,
        position: { x: gx, y: 1.05, z: gz },
        wallNormal: spot.wallNormal,
        activated: false,
      };
    });

    const firstGen = generators[0];
    usedPuzzleRoomIds.add(firstGen.roomId);

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.BACKUP_GENERATORS,
      title: 'Kích Hoạt Trạm Phát Điện Dự Phòng',
      hint: `Kích hoạt tuần tự ${requiredCount} Trạm Phát Điện Dự Phòng theo đúng thứ tự #1 → #${requiredCount} (chú ý tiếng máy nổ rất lớn!).`,
      roomId: firstGen.roomId,
      roomName: firstGen.roomName,
      position: { ...firstGen.position },
      wallNormal: { ...firstGen.wallNormal },
      solved: false,
      data: {
        generators,
        activatedCount: 0,
        requiredCount,
      },
    });
  }

  // 8. RELIC ALTAR PUZZLE (Chapter 5: 3-4 glowing relic shards + ancient mossy stone altar with carved symbol sockets)
  if (selectedTypes.includes(PUZZLE_TYPES.RELIC_ALTAR)) {
    const puzzleId = `puzzle-relic-altar-${levelConfig.level}`;
    const altarRoom = pickPuzzleRoom(['altar', 'hall', 'library', 'forest', 'office'], usedPuzzleRoomIds);
    const altarWall = claimWallSpot(altarRoom, 1.65, 1.08);
    // Step altar 0.52m off wall so stone pedestal rests cleanly in front of wall
    const altarPos = {
      x: Number((altarWall.position.x + altarWall.wallNormal.x * 0.52).toFixed(3)),
      y: 1.08,
      z: Number((altarWall.position.z + altarWall.wallNormal.z * 0.52).toFixed(3)),
    };

    const requiredCount = levelConfig.level >= 45 || levelConfig.isChapterClimax ? 4 : 3;
    const chosenSymbols = rng.shuffle(SYMBOL_DEFS).slice(0, requiredCount);
    const relicRooms = getOtherRooms(altarRoom.id, requiredCount);

    const slots = chosenSymbols.map((sym, idx) => {
      const rRoom = relicRooms[idx];
      const relicItemId = `item-relic-${levelConfig.level}-${sym.id}`;
      const relicName = RELIC_NAMES_BY_SYMBOL[sym.id] || `Mảnh Cổ Vật ${sym.name}`;

      collectibles.push({
        id: relicItemId,
        kind: 'relic',
        symbolId: sym.id,
        symbolName: sym.name,
        glyph: sym.glyph,
        color: sym.color,
        relicName,
        label: relicName,
        position: claimFloorSpot(rRoom, 0.95, 0.52),
        roomId: rRoom.id,
        roomName: rRoom.name,
        puzzleId,
        picked: false,
      });

      return {
        symbolId: sym.id,
        symbolName: sym.name,
        glyph: sym.glyph,
        color: sym.color,
        placed: false,
        relicItemId,
      };
    });

    puzzles.push({
      id: puzzleId,
      type: PUZZLE_TYPES.RELIC_ALTAR,
      title: 'Giải Ấn Bệ Thờ Cổ Vật',
      hint: `Thu thập đủ ${requiredCount} Mảnh Cổ Vật phát sáng mờ trong Nhà Cổ & Rừng Sương, rồi đặt đúng ký hiệu lên Bệ Thờ Đá tại ${altarRoom.name}.`,
      roomId: altarRoom.id,
      roomName: altarRoom.name,
      position: altarPos,
      wallNormal: altarWall.wallNormal,
      solved: false,
      data: {
        slots,
        placedCount: 0,
        requiredCount,
      },
    });
  }

  // 9. STORY LORE NOTES
  const levelNotes = getNotesForLevel(levelConfig.level);
  const noteRooms = rng.shuffle(allSearchRooms);
  levelNotes.forEach((note, idx) => {
    const room =
      idx === 0 && rooms.some((r) => r.isSpawn)
        ? rooms.find((r) => r.isSpawn)
        : noteRooms[idx % noteRooms.length];
    collectibles.push({
      id: `item-note-${levelConfig.level}-${idx + 1}`,
      kind: 'note',
      label: note.title,
      position: claimFloorSpot(room, 0.85, 0.28),
      roomId: room.id,
      roomName: room.name,
      noteData: note,
      picked: false,
    });
  });

  // 10. SURVIVAL COINS
  const coinCount = levelConfig.coinCount || 12;
  const coinRooms = rng.shuffle(allSearchRooms);
  for (let i = 0; i < coinCount; i++) {
    const cRoom = coinRooms[i % coinRooms.length];
    collectibles.push({
      id: `item-coin-${levelConfig.level}-${i + 1}`,
      kind: 'coin',
      label: 'Xu Sinh Tồn',
      value: 5,
      position: claimFloorSpot(cRoom, 0.9, 0.65),
      roomId: cRoom.id,
      roomName: cRoom.name,
      picked: false,
    });
  }

  // 11. STAMINA FLASKS SCATTERED ACROSS MAP (replaces obsolete spare batteries!)
  const flaskCount = levelConfig.staminaFlaskCount || 4;
  const flaskRooms = rng.shuffle(allSearchRooms);
  for (let i = 0; i < flaskCount; i++) {
    const fRoom = flaskRooms[i % flaskRooms.length];
    collectibles.push({
      id: `item-flask-${levelConfig.level}-${i + 1}`,
      kind: 'stamina_flask',
      label: 'Bình Hồi Thể Lực',
      position: claimFloorSpot(fRoom, 0.95, 0.42),
      roomId: fRoom.id,
      roomName: fRoom.name,
      picked: false,
    });
  }

  return { puzzles, collectibles, clues };
}
