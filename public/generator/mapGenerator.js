// Pure-JS procedural map generator & collision resolver for Silent Mist
// IMPORTANT: MUST NOT import 'three' so Node.js server can import it directly.

import { TILE_SIZE, WALL_HEIGHT, getLevelConfig } from '../engine/constants.js';
import { SeededRandom } from './seededRandom.js';
import { generatePuzzlesForMap } from '../puzzles/puzzleGenerator.js';

const WALL_THICKNESS = 0.24;
const HALF_WALL = WALL_THICKNESS * 0.5;
const DOOR_WIDTH = 1.4;

// Thematic Vietnamese room templates per chapter (1..5)
const CHAPTER_ROOM_POOLS = {
  1: {
    spawn: { name: 'Sảnh Chính Trường Học', type: 'spawn' },
    exit: { name: 'Phòng Cửa Hầm Kỹ Thuật', type: 'exit' },
    required: [
      { name: 'Phòng Điện', type: 'electrical' },
      { name: 'Phòng Bảo Vệ', type: 'security' },
      { name: 'Thư Viện', type: 'library' },
      { name: 'Văn Phòng Hiệu Trưởng', type: 'office' },
      { name: 'Phòng Y Tế', type: 'infirmary' },
      { name: 'Kho Thiết Bị', type: 'storage' },
    ],
    extra: [
      { name: 'Lớp Học 10A', type: 'classroom' },
      { name: 'Lớp Học 11B', type: 'classroom' },
      { name: 'Lớp Học 12C', type: 'classroom' },
      { name: 'Phòng Thí Nghiệm', type: 'lab' },
      { name: 'Nhà Vệ Sinh Nam', type: 'restroom' },
      { name: 'Nhà Vệ Sinh Nữ', type: 'restroom' },
      { name: 'Phòng Hội Đồng', type: 'office' },
      { name: 'Phòng Âm Nhạc', type: 'classroom' },
      { name: 'Phòng Mỹ Thuật', type: 'classroom' },
      { name: 'Phòng Tin Học', type: 'lab' },
      { name: 'Phòng Lưu Trữ Hồ Sơ', type: 'storage' },
      { name: 'Phòng Giáo Viên', type: 'office' },
    ],
  },
  2: {
    spawn: { name: 'Lối Xuống Tầng Hầm Bệnh Viện', type: 'spawn' },
    exit: { name: 'Sảnh Thang Máy Bệnh Viện', type: 'exit' },
    required: [
      { name: 'Trạm Điện Hầm', type: 'electrical' },
      { name: 'Phòng Nồi Hơi', type: 'storage' },
      { name: 'Phòng Cấp Cứu Ngầm', type: 'infirmary' },
      { name: 'Phòng Phẫu Thuật Cũ', type: 'lab' },
      { name: 'Nhà Xác Hầm B2', type: 'lab' },
      { name: 'Phòng Hồ Sơ 1994', type: 'library' },
      { name: 'Kho Dược Phẩm', type: 'storage' },
      { name: 'Phòng Cách Ly', type: 'classroom' },
    ],
    extra: [
      { name: 'Phòng Trực Y Tá', type: 'security' },
      { name: 'Văn Phòng Bác Sĩ Trưởng', type: 'office' },
      { name: 'Phòng Xét Nghiệm Cũ', type: 'lab' },
      { name: 'Phòng Lạnh Số 1', type: 'infirmary' },
      { name: 'Phòng Lạnh Số 2', type: 'infirmary' },
      { name: 'Phòng Khử Trùng', type: 'storage' },
      { name: 'Buồng Cách Ly B3', type: 'classroom' },
      { name: 'Nhà Vệ Sinh Bệnh Viện', type: 'restroom' },
      { name: 'Kho Băng Gạc', type: 'storage' },
      { name: 'Phòng Bảo Trì Ống Hơi', type: 'electrical' },
    ],
  },
  3: {
    spawn: { name: 'Sảnh Lễ Tân Chung Cư', type: 'spawn' },
    exit: { name: 'Hành Lang Cửa Hầm Sau', type: 'exit' },
    required: [
      { name: 'Phòng Điện Tầng', type: 'electrical' },
      { name: 'Phòng Bảo Vệ Lễ Tân', type: 'security' },
      { name: 'Phòng Quản Lý', type: 'office' },
      { name: 'Phòng Giặt Là', type: 'storage' },
      { name: 'Kho Chăn Ga', type: 'storage' },
      { name: 'Phòng 201', type: 'bedroom' },
      { name: 'Phòng 202', type: 'bedroom' },
      { name: 'Phòng 203', type: 'bedroom' },
    ],
    extra: [
      { name: 'Phòng 204', type: 'bedroom' },
      { name: 'Phòng 205', type: 'bedroom' },
      { name: 'Phòng 206', type: 'bedroom' },
      { name: 'Phòng 207', type: 'bedroom' },
      { name: 'Phòng 208', type: 'bedroom' },
      { name: 'Phòng 301', type: 'bedroom' },
      { name: 'Phòng 302', type: 'bedroom' },
      { name: 'Phòng 304', type: 'bedroom' },
      { name: 'Phòng 306', type: 'bedroom' },
      { name: 'Phòng 308', type: 'bedroom' },
      { name: 'Phòng Y Tế Chung Cư', type: 'infirmary' },
      { name: 'Phòng Lưu Trữ Chìa Khóa', type: 'library' },
    ],
  },
  4: {
    spawn: { name: 'Đường Hầm Chính', type: 'spawn' },
    exit: { name: 'Cổng Sắt Thủy Lực', type: 'exit' },
    required: [
      { name: 'Cống Ngầm Khu A', type: 'sewer' },
      { name: 'Trạm Bơm Nước', type: 'electrical' },
      { name: 'Kho Thuốc Nổ Cũ', type: 'storage' },
      { name: 'Hầm Khai Thác Số 4', type: 'mine' },
      { name: 'Trạm Sửa Chữa Mỏ', type: 'office' },
      { name: 'Hầm Thông Gió', type: 'storage' },
      { name: 'Cửa Xả Cống', type: 'sewer' },
      { name: 'Trạm Kiểm Soát Hầm', type: 'security' },
    ],
    extra: [
      { name: 'Đường Ray Mỏ B2', type: 'mine' },
      { name: 'Cống Ngầm Khu B', type: 'sewer' },
      { name: 'Kho Đèn Mỏ', type: 'storage' },
      { name: 'Phòng Trực Thợ Mỏ', type: 'office' },
      { name: 'Hầm Khai Thác Số 7', type: 'mine' },
      { name: 'Hố Sụt Cống Cũ', type: 'sewer' },
      { name: 'Phòng Máy Ép Khí', type: 'electrical' },
      { name: 'Kho Dụng Cụ Đào', type: 'storage' },
      { name: 'Hầm Chứa Quặng', type: 'mine' },
      { name: 'Trạm Gác Cửa Mỏ', type: 'security' },
    ],
  },
  5: {
    spawn: { name: 'Hành Lang Gỗ Cổ', type: 'spawn' },
    exit: { name: 'Sân Cổng Chính', type: 'exit' },
    required: [
      { name: 'Phòng Thờ Cổ', type: 'altar' },
      { name: 'Sân Rừng Sương Mù', type: 'forest' },
      { name: 'Lối Mòn Rừng Đen', type: 'forest' },
      { name: 'Gian Chính Nhà Cổ', type: 'hall' },
      { name: 'Thư Phòng Mục', type: 'library' },
      { name: 'Phòng Gương Cũ', type: 'lab' },
      { name: 'Bếp Củi Cổ', type: 'storage' },
      { name: 'Kho Ấn Ký Cổ', type: 'electrical' },
    ],
    extra: [
      { name: 'Rừng Cây Khô Bắc', type: 'forest' },
      { name: 'Bãi Bia Đá Rêu', type: 'forest' },
      { name: 'Phòng Ngủ Cổ Đông', type: 'classroom' },
      { name: 'Phòng Ngủ Cổ Tây', type: 'classroom' },
      { name: 'Gác Xép Mục Nát', type: 'storage' },
      { name: 'Phòng Tiếp Khách Cổ', type: 'hall' },
      { name: 'Khu Giếng Đá Sương', type: 'forest' },
      { name: 'Phòng Quản Gia', type: 'office' },
      { name: 'Vườn Sương Sau', type: 'forest' },
      { name: 'Gian Chứa Đèn Lồng', type: 'security' },
    ],
  },
};

function edgeKey(c1, r1, c2, r2) {
  if (c1 < c2 || (c1 === c2 && r1 < r2)) {
    return `${c1},${r1}|${c2},${r2}`;
  }
  return `${c2},${r2}|${c1},${r1}`;
}

function distSq2D(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

/**
 * Chooses well-spaced corridor indices inside [1, size - 2] so room bands between
 * corridors are always 2..4 cells wide, producing clean looping hallways + rooms.
 */
function pickCorridorLines(size, rng) {
  const innerStart = 1;
  const innerEnd = size - 2;
  const innerLen = innerEnd - innerStart + 1;

  let count = 2;
  if (innerLen >= 19) count = 4;
  else if (innerLen >= 15) count = 3;

  const lines = [];
  const step = innerLen / (count + 1);
  for (let i = 1; i <= count; i++) {
    let idx = Math.round(innerStart + step * i - 0.5);
    const jitter = rng.int(-1, 1);
    const candidate = idx + jitter;
    const prev = lines.length > 0 ? lines[lines.length - 1] : innerStart - 1;
    const remaining = count - i;
    const maxAllowed = innerEnd - 2 - remaining * 3;
    const minAllowed = prev + 3;
    if (candidate >= minAllowed && candidate <= maxAllowed) {
      idx = candidate;
    } else {
      idx = Math.max(minAllowed, Math.min(maxAllowed, idx));
    }
    lines.push(idx);
  }
  return lines;
}

/**
 * Merges touching collinear static wall AABBs so there are no collision seams
 * and fewer 3D wall meshes.
 */
function mergeStaticWalls(rawWalls) {
  const eps = 1e-4;
  const horiz = [];
  const vert = [];

  for (const w of rawWalls) {
    if (w.axis === 'x') horiz.push({ ...w });
    else vert.push({ ...w });
  }

  horiz.sort((a, b) => a.minZ - b.minZ || a.minX - b.minX);
  const mergedH = [];
  for (const w of horiz) {
    const prev = mergedH[mergedH.length - 1];
    if (
      prev &&
      Math.abs(prev.minZ - w.minZ) < eps &&
      Math.abs(prev.maxZ - w.maxZ) < eps &&
      Math.abs(prev.maxX - w.minX) < eps
    ) {
      prev.maxX = w.maxX;
      prev.isInterior = prev.isInterior && w.isInterior;
    } else {
      mergedH.push(w);
    }
  }

  vert.sort((a, b) => a.minX - b.minX || a.minZ - b.minZ);
  const mergedV = [];
  for (const w of vert) {
    const prev = mergedV[mergedV.length - 1];
    if (
      prev &&
      Math.abs(prev.minX - w.minX) < eps &&
      Math.abs(prev.maxX - w.maxX) < eps &&
      Math.abs(prev.maxZ - w.minZ) < eps
    ) {
      prev.maxZ = w.maxZ;
      prev.isInterior = prev.isInterior && w.isInterior;
    } else {
      mergedV.push(w);
    }
  }

  return [...mergedH, ...mergedV];
}

/**
 * Generates a deterministic procedural level map for levels 1..50.
 * Pure JS (no Three.js) so Node.js server and browser client generate identical maps.
 */
export function generateLevelMap(level) {
  const config = getLevelConfig(level);
  const rng = new SeededRandom(config.seed);

  const gridCols = config.gridCols;
  const gridRows = config.gridRows;
  const tileSize = TILE_SIZE;
  const wallHeight = WALL_HEIGHT;

  // 0 = void/wall, 1 = corridor, 2 = room
  const grid = Array.from({ length: gridRows }, () => new Array(gridCols).fill(0));
  const cellRoom = Array.from({ length: gridRows }, () => new Array(gridCols).fill(null));

  // 1. Carve looping corridors
  const corrRows = pickCorridorLines(gridRows, rng);
  const corrCols = pickCorridorLines(gridCols, rng);

  for (const r of corrRows) {
    for (let c = 1; c <= gridCols - 2; c++) {
      grid[r][c] = 1;
    }
  }
  for (const c of corrCols) {
    for (let r = 1; r <= gridRows - 2; r++) {
      grid[r][c] = 1;
    }
  }

  // 2. Identify rectangular room blocks bounded by corridors and outer boundary
  const rowBands = [];
  let rStart = 1;
  for (const r of corrRows) {
    if (r - 1 >= rStart) rowBands.push([rStart, r - 1]);
    rStart = r + 1;
  }
  if (gridRows - 2 >= rStart) rowBands.push([rStart, gridRows - 2]);

  const colBands = [];
  let cStart = 1;
  for (const c of corrCols) {
    if (c - 1 >= cStart) colBands.push([cStart, c - 1]);
    cStart = c + 1;
  }
  if (gridCols - 2 >= cStart) colBands.push([cStart, gridCols - 2]);

  const splitMin = config.chapter === 3 ? 3 : 4;
  const splitChance = config.chapter === 3 ? 0.85 : 0.75;

  const rawRects = [];
  for (const [r0, r1] of rowBands) {
    for (const [c0, c1] of colBands) {
      const w = c1 - c0 + 1;
      const h = r1 - r0 + 1;
      if (w <= 0 || h <= 0) continue;

      if (w >= splitMin && rng.chance(splitChance)) {
        const split = c0 + Math.floor(w / 2);
        rawRects.push({ col: c0, row: r0, w: split - c0, h });
        rawRects.push({ col: split, row: r0, w: c1 - split + 1, h });
      } else if (h >= splitMin && rng.chance(splitChance)) {
        const split = r0 + Math.floor(h / 2);
        rawRects.push({ col: c0, row: r0, w, h: split - r0 });
        rawRects.push({ col: c0, row: split, w, h: r1 - split + 1 });
      } else {
        rawRects.push({ col: c0, row: r0, w, h });
      }
    }
  }

  const desiredCount = config.chapter === 3 ? Math.min(22, config.roomCount + 3) : config.roomCount;
  const targetRoomCount = Math.max(7, Math.min(rawRects.length, desiredCount));
  const sortedRects = rng.shuffle(rawRects).sort((a, b) => {
    const scoreA = a.w * a.h >= 4 ? 1 : 0;
    const scoreB = b.w * b.h >= 4 ? 1 : 0;
    return scoreB - scoreA;
  });

  const chosenRects = sortedRects.slice(0, targetRoomCount);

  const cornerIdx = rng.int(0, 3);
  const cornerTargets = [
    { c: 1, r: 1 },
    { c: gridCols - 2, r: 1 },
    { c: 1, r: gridRows - 2 },
    { c: gridCols - 2, r: gridRows - 2 },
  ];
  const targetCorner = cornerTargets[cornerIdx];

  let spawnIdx = 0;
  let bestSpawnScore = Infinity;
  chosenRects.forEach((rect, idx) => {
    const rc = rect.col + rect.w * 0.5;
    const rr = rect.row + rect.h * 0.5;
    const d = Math.hypot(rc - targetCorner.c, rr - targetCorner.r) - (rect.w * rect.h >= 4 ? 1.5 : 0);
    if (d < bestSpawnScore) {
      bestSpawnScore = d;
      spawnIdx = idx;
    }
  });

  const spawnRect = chosenRects[spawnIdx];
  const spawnCenterC = spawnRect.col + spawnRect.w * 0.5;
  const spawnCenterR = spawnRect.row + spawnRect.h * 0.5;

  let exitIdx = spawnIdx === 0 ? 1 : 0;
  let bestExitDist = -1;
  chosenRects.forEach((rect, idx) => {
    if (idx === spawnIdx) return;
    const rc = rect.col + rect.w * 0.5;
    const rr = rect.row + rect.h * 0.5;
    const d = Math.hypot(rc - spawnCenterC, rr - spawnCenterR);
    if (d > bestExitDist) {
      bestExitDist = d;
      exitIdx = idx;
    }
  });

  const pool = CHAPTER_ROOM_POOLS[config.chapter] || CHAPTER_ROOM_POOLS[1];
  const functionalQueue = [...pool.required, ...rng.shuffle(pool.extra)];
  let funcCursor = 0;

  const rooms = chosenRects.map((rect, idx) => {
    const isSpawn = idx === spawnIdx;
    const isExit = idx === exitIdx;
    let template;
    if (isSpawn) {
      template = pool.spawn;
    } else if (isExit) {
      template = pool.exit;
    } else {
      template = functionalQueue[funcCursor % functionalQueue.length];
      funcCursor++;
    }

    const roomId = `room-${idx + 1}`;
    const roomName =
      !isSpawn && !isExit && funcCursor > functionalQueue.length
        ? `${template.name} #${idx}`
        : template.name;

    for (let r = rect.row; r < rect.row + rect.h; r++) {
      for (let c = rect.col; c < rect.col + rect.w; c++) {
        grid[r][c] = 2;
        cellRoom[r][c] = roomId;
      }
    }

    return {
      id: roomId,
      name: roomName,
      type: template.type,
      col: rect.col,
      row: rect.row,
      w: rect.w,
      h: rect.h,
      center: {
        x: Number(((rect.col + rect.w * 0.5) * tileSize).toFixed(3)),
        z: Number(((rect.row + rect.h * 0.5) * tileSize).toFixed(3)),
      },
      isSpawn,
      isExit,
      wallSpots: [],
      floorSpots: [],
    };
  });

  const roomById = new Map(rooms.map((r) => [r.id, r]));

  for (let pass = 0; pass < 3; pass++) {
    for (let r = 1; r < gridRows - 1; r++) {
      for (let c = 1; c < gridCols - 1; c++) {
        if (grid[r][c] !== 1) continue;
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        let corrNeighbors = 0;
        let roomNeighbors = 0;
        for (const [dc, dr] of dirs) {
          const v = grid[r + dr][c + dc];
          if (v === 1) corrNeighbors++;
          else if (v === 2) roomNeighbors++;
        }
        if (corrNeighbors <= 1 && roomNeighbors === 0) {
          grid[r][c] = 0;
        }
      }
    }
  }

  // 3. Create doorways connecting every room to adjacent corridor(s)
  const doorEdges = new Set();
  const doors = [];

  for (const room of rooms) {
    const candidates = [];
    for (let r = room.row; r < room.row + room.h; r++) {
      for (let c = room.col; c < room.col + room.w; c++) {
        const dirs = [
          { dc: 0, dr: -1, axis: 'x', nx: 0, nz: -1 },
          { dc: 0, dr: 1, axis: 'x', nx: 0, nz: 1 },
          { dc: -1, dr: 0, axis: 'z', nx: -1, nz: 0 },
          { dc: 1, dr: 0, axis: 'z', nx: 1, nz: 0 },
        ];
        for (const d of dirs) {
          const nc = c + d.dc;
          const nr = r + d.dr;
          if (nc >= 0 && nc < gridCols && nr >= 0 && nr < gridRows && grid[nr][nc] === 1) {
            candidates.push({ c, r, nc, nr, ...d });
          }
        }
      }
    }

    if (candidates.length === 0) {
      for (let r = room.row; r < room.row + room.h; r++) {
        for (let c = room.col; c < room.col + room.w; c++) {
          const dirs = [
            { dc: 0, dr: -1, axis: 'x', nx: 0, nz: -1 },
            { dc: 0, dr: 1, axis: 'x', nx: 0, nz: 1 },
            { dc: -1, dr: 0, axis: 'z', nx: -1, nz: 0 },
            { dc: 1, dr: 0, axis: 'z', nx: 1, nz: 0 },
          ];
          for (const d of dirs) {
            const nc = c + d.dc;
            const nr = r + d.dr;
            if (
              nc >= 0 &&
              nc < gridCols &&
              nr >= 0 &&
              nr < gridRows &&
              grid[nr][nc] === 2 &&
              cellRoom[nr][nc] !== room.id
            ) {
              candidates.push({ c, r, nc, nr, ...d });
            }
          }
        }
      }
    }

    const shuffled = rng.shuffle(candidates);
    const secondDoorThreshold = config.chapter === 3 ? 4 : 6;
    const secondDoorProb = config.chapter === 3 ? 0.65 : 0.55;
    const desiredDoors =
      !room.isExit &&
      room.w * room.h >= secondDoorThreshold &&
      shuffled.length >= 2 &&
      rng.chance(secondDoorProb)
        ? 2
        : 1;
    const pickedEdges = [];

    for (const cand of shuffled) {
      if (pickedEdges.length >= desiredDoors) break;
      const key = edgeKey(cand.c, cand.r, cand.nc, cand.nr);
      if (doorEdges.has(key)) continue;
      const tooClose = pickedEdges.some((p) => Math.abs(p.c - cand.c) + Math.abs(p.r - cand.r) <= 1);
      if (tooClose) continue;

      doorEdges.add(key);
      pickedEdges.push(cand);

      const wx = cand.axis === 'x' ? (cand.c + 0.5) * tileSize : Math.max(cand.c, cand.nc) * tileSize;
      const wz = cand.axis === 'z' ? (cand.r + 0.5) * tileSize : Math.max(cand.r, cand.nr) * tileSize;
      const yaw = cand.axis === 'x' ? 0 : Math.PI * 0.5;
      const doorId = `door-${doors.length + 1}`;
      const halfDoor = DOOR_WIDTH * 0.5;
      const doorHalfThick = 0.09;

      const collider =
        cand.axis === 'x'
          ? {
              minX: Number((wx - halfDoor).toFixed(3)),
              maxX: Number((wx + halfDoor).toFixed(3)),
              minZ: Number((wz - doorHalfThick).toFixed(3)),
              maxZ: Number((wz + doorHalfThick).toFixed(3)),
              isDoorWall: true,
              doorId,
            }
          : {
              minX: Number((wx - doorHalfThick).toFixed(3)),
              maxX: Number((wx + doorHalfThick).toFixed(3)),
              minZ: Number((wz - halfDoor).toFixed(3)),
              maxZ: Number((wz + halfDoor).toFixed(3)),
              isDoorWall: true,
              doorId,
            };

      doors.push({
        id: doorId,
        position: { x: Number(wx.toFixed(3)), y: 0, z: Number(wz.toFixed(3)) },
        yaw,
        axis: cand.axis,
        width: DOOR_WIDTH,
        open: false,
        locked: false,
        roomId: room.id,
        roomName: room.name,
        collider,
      });
    }
  }

  // 4. Build static wall AABBs, room interior wallSpots, and corridor wallSpots
  const rawWalls = [];
  const corridorWallSpots = [];
  const processedEdges = new Set();

  function addWallSegment(minX, maxX, minZ, maxZ, axis, isInterior) {
    rawWalls.push({
      minX: Number(minX.toFixed(3)),
      maxX: Number(maxX.toFixed(3)),
      minZ: Number(minZ.toFixed(3)),
      maxZ: Number(maxZ.toFixed(3)),
      isDoorWall: false,
      axis,
      isInterior,
    });
  }

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const cellVal = grid[r][c];
      if (cellVal === 0) continue;

      const myRoomId = cellRoom[r][c];
      const neighbors = [
        { dc: 0, dr: -1, axis: 'x', normalFromNeighbor: { x: 0, z: 1 } },
        { dc: 0, dr: 1, axis: 'x', normalFromNeighbor: { x: 0, z: -1 } },
        { dc: -1, dr: 0, axis: 'z', normalFromNeighbor: { x: 1, z: 0 } },
        { dc: 1, dr: 0, axis: 'z', normalFromNeighbor: { x: -1, z: 0 } },
      ];

      for (const n of neighbors) {
        const nc = c + n.dc;
        const nr = r + n.dr;
        const nVal = nc >= 0 && nc < gridCols && nr >= 0 && nr < gridRows ? grid[nr][nc] : 0;
        const nRoomId = nc >= 0 && nc < gridCols && nr >= 0 && nr < gridRows ? cellRoom[nr][nc] : null;

        const isSameRoom = cellVal === 2 && nVal === 2 && myRoomId === nRoomId;
        const isBothCorridor = cellVal === 1 && nVal === 1;
        if (isSameRoom || isBothCorridor) continue;

        const key = edgeKey(c, r, nc, nr);
        const isDoor = doorEdges.has(key);

        const isInterior = nVal > 0;
        if (!processedEdges.has(key)) {
          processedEdges.add(key);

          if (n.axis === 'x') {
            const edgeZ = (n.dr < 0 ? r : r + 1) * tileSize;
            const x0 = c * tileSize;
            const x1 = (c + 1) * tileSize;
            if (isDoor) {
              const jambLen = (tileSize - DOOR_WIDTH) * 0.5;
              addWallSegment(x0, x0 + jambLen, edgeZ - HALF_WALL, edgeZ + HALF_WALL, 'x', isInterior);
              addWallSegment(x1 - jambLen, x1, edgeZ - HALF_WALL, edgeZ + HALF_WALL, 'x', isInterior);
            } else {
              addWallSegment(x0, x1, edgeZ - HALF_WALL, edgeZ + HALF_WALL, 'x', isInterior);
            }
          } else {
            const edgeX = (n.dc < 0 ? c : c + 1) * tileSize;
            const z0 = r * tileSize;
            const z1 = (r + 1) * tileSize;
            if (isDoor) {
              const jambLen = (tileSize - DOOR_WIDTH) * 0.5;
              addWallSegment(edgeX - HALF_WALL, edgeX + HALF_WALL, z0, z0 + jambLen, 'z', isInterior);
              addWallSegment(edgeX - HALF_WALL, edgeX + HALF_WALL, z1 - jambLen, z1, 'z', isInterior);
            } else {
              addWallSegment(edgeX - HALF_WALL, edgeX + HALF_WALL, z0, z1, 'z', isInterior);
            }
          }
        }

        if (!isDoor) {
          const wallInset = HALF_WALL + 0.04;
          let sx, sz;
          if (n.axis === 'x') {
            const edgeZ = (n.dr < 0 ? r : r + 1) * tileSize;
            sx = (c + 0.5) * tileSize;
            sz = edgeZ + n.normalFromNeighbor.z * wallInset;
          } else {
            const edgeX = (n.dc < 0 ? c : c + 1) * tileSize;
            sx = edgeX + n.normalFromNeighbor.x * wallInset;
            sz = (r + 0.5) * tileSize;
          }

          const spot = {
            x: Number(sx.toFixed(3)),
            z: Number(sz.toFixed(3)),
            normal: { x: n.normalFromNeighbor.x, z: n.normalFromNeighbor.z },
            isExterior: nVal === 0,
            c,
            r,
            roomId: myRoomId,
          };

          if (cellVal === 2 && myRoomId) {
            roomById.get(myRoomId).wallSpots.push(spot);
          } else if (cellVal === 1) {
            corridorWallSpots.push(spot);
          }
        }
      }
    }
  }

  const walls = mergeStaticWalls(rawWalls);

  for (const room of rooms) {
    for (let r = room.row; r < room.row + room.h; r++) {
      for (let c = room.col; c < room.col + room.w; c++) {
        const cx = (c + 0.5) * tileSize;
        const cz = (r + 0.5) * tileSize;
        const offsets = [
          [0, 0],
          [-0.95, -0.95],
          [0.95, -0.95],
          [-0.95, 0.95],
          [0.95, 0.95],
        ];
        for (const [ox, oz] of offsets) {
          const px = cx + ox;
          const pz = cz + oz;
          const nearDoor = doors.some((d) => distSq2D(px, pz, d.position.x, d.position.z) < 1.35 * 1.35);
          if (!nearDoor) {
            room.floorSpots.push({
              x: Number(px.toFixed(3)),
              z: Number(pz.toFixed(3)),
              roomId: room.id,
            });
          }
        }
      }
    }
  }

  // 5. Place Exit Door on a solid wall of the Exit Room
  const exitRoom = rooms.find((r) => r.isExit) || rooms[rooms.length - 1];
  const exitSpotCandidates = exitRoom.wallSpots
    .slice()
    .sort((a, b) => (b.isExterior ? 1 : 0) - (a.isExterior ? 1 : 0));
  const exitSpot = exitSpotCandidates[0] || {
    x: exitRoom.center.x,
    z: exitRoom.row * tileSize + HALF_WALL + 0.04,
    normal: { x: 0, z: 1 },
  };
  exitRoom.wallSpots = exitRoom.wallSpots.filter((s) => s !== exitSpot);

  const exitDoor = {
    id: 'exit-door',
    position: { x: exitSpot.x, y: 0, z: exitSpot.z },
    yaw: Math.atan2(exitSpot.normal.x, exitSpot.normal.z),
    wallNormal: { x: exitSpot.normal.x, z: exitSpot.normal.z },
    unlocked: false,
    roomId: exitRoom.id,
    label: config.chapterInfo.exitName || 'Cửa Thoát Hiểm',
  };

  // 6. Place Hiding Lockers along solid walls in corridors & rooms
  const lockers = [];
  const lockerDepthHalf = 0.34;
  const lockerCandidates = [
    ...rng.shuffle(corridorWallSpots),
    ...rng.shuffle(
      rooms
        .filter((r) => !r.isSpawn && !r.isExit)
        .flatMap((r) => r.wallSpots.map((s) => ({ ...s, _ownerRoom: r, _origSpot: s })))
    ),
  ];

  for (const spot of lockerCandidates) {
    if (lockers.length >= config.lockerCount) break;
    const nearDoor = doors.some((d) => distSq2D(spot.x, spot.z, d.position.x, d.position.z) < 2.1 * 2.1);
    if (nearDoor) continue;
    if (distSq2D(spot.x, spot.z, exitDoor.position.x, exitDoor.position.z) < 2.5 * 2.5) continue;
    const tooClose = lockers.some((l) => distSq2D(spot.x, spot.z, l.position.x, l.position.z) < 4.5 * 4.5);
    if (tooClose) continue;
    if (spot._ownerRoom && spot._ownerRoom.wallSpots.length <= 2) continue;

    const lx = Number((spot.x + spot.normal.x * lockerDepthHalf).toFixed(3));
    const lz = Number((spot.z + spot.normal.z * lockerDepthHalf).toFixed(3));
    lockers.push({
      id: `locker-${lockers.length + 1}`,
      position: { x: lx, y: 0, z: lz },
      yaw: Math.atan2(spot.normal.x, spot.normal.z),
      lookDir: { x: spot.normal.x, z: spot.normal.z },
      occupantId: null,
      roomId: spot.roomId || null,
    });

    if (spot._ownerRoom) {
      spot._ownerRoom.wallSpots = spot._ownerRoom.wallSpots.filter((s) => s !== spot._origSpot);
    }
  }

  // 7. Generate 3-4 multi-stage puzzles, collectibles, and clues
  const { puzzles, collectibles, clues } = generatePuzzlesForMap(rng, config, rooms);

  // Reserve all positions occupied by exitDoor, lockers, puzzles, valves, switches, generators, altar, and clues
  const reservedWallPos = [
    exitDoor.position,
    ...lockers.map((l) => l.position),
    ...puzzles.map((p) => p.position),
    ...puzzles.flatMap((p) => (Array.isArray(p.data?.valves) ? p.data.valves.map((v) => v.position) : [])),
    ...puzzles.flatMap((p) => (Array.isArray(p.data?.switches) ? p.data.switches.map((s) => s.position) : [])),
    ...puzzles.flatMap((p) => (Array.isArray(p.data?.generators) ? p.data.generators.map((g) => g.position) : [])),
    ...clues.map((c) => c.position),
  ];

  // 8. Spawn Points (4 points inside spawn room facing toward its doorway)
  const spawnRoom = rooms.find((r) => r.isSpawn) || rooms[0];
  const spawnDoor = doors.find((d) => d.roomId === spawnRoom.id);
  const spawnYaw = spawnDoor
    ? Math.atan2(spawnDoor.position.x - spawnRoom.center.x, spawnDoor.position.z - spawnRoom.center.z)
    : 0;

  const spawnOffsets = [
    [-0.75, -0.75],
    [0.75, -0.75],
    [-0.75, 0.75],
    [0.75, 0.75],
  ];
  const spawnPoints = spawnOffsets.map(([ox, oz]) => {
    const res = resolveCircleWallCollision(
      spawnRoom.center.x + ox,
      spawnRoom.center.z + oz,
      0.42,
      walls
    );
    return {
      x: Number(res.x.toFixed(3)),
      y: 0,
      z: Number(res.z.toFixed(3)),
      yaw: Number(spawnYaw.toFixed(3)),
    };
  });

  // 9. Place thematic decorative props (Ch1 school, Ch2 hospital, Ch3 apartment, Ch4 mine/sewer, Ch5 old house/forest)
  const props = [];
  const reservedFloorPos = [
    ...spawnPoints,
    ...collectibles.map((c) => c.position),
    ...doors.map((d) => d.position),
    ...lockers.map((l) => l.position),
    ...puzzles.map((p) => p.position),
    ...puzzles.flatMap((p) => (Array.isArray(p.data?.generators) ? p.data.generators.map((g) => g.position) : [])),
    exitDoor.position,
  ];

  // Chapter 2: industrial steam pipes along selected corridor walls
  if (config.chapter === 2) {
    const pipeSpots = rng.shuffle(corridorWallSpots);
    let placedPipes = 0;
    for (const ps of pipeSpots) {
      if (placedPipes >= 8) break;
      if (reservedWallPos.some((rp) => distSq2D(ps.x, ps.z, rp.x, rp.z) < 2.2 * 2.2)) continue;
      if (doors.some((d) => distSq2D(ps.x, ps.z, d.position.x, d.position.z) < 2.0 * 2.0)) continue;
      const px = Number((ps.x + ps.normal.x * 0.14).toFixed(3));
      const pz = Number((ps.z + ps.normal.z * 0.14).toFixed(3));
      props.push({
        kind: 'steam_pipe',
        position: { x: px, y: 0, z: pz },
        yaw: Math.atan2(ps.normal.x, ps.normal.z),
        roomId: null,
      });
      reservedWallPos.push({ x: px, z: pz });
      placedPipes++;
    }
  }

  // Chapter 4: mine support timber beams & sewer pipes along dark tunnel walls
  if (config.chapter === 4) {
    const tunnelSpots = rng.shuffle(corridorWallSpots);
    let placedMine = 0;
    for (const tsSpot of tunnelSpots) {
      if (placedMine >= 14) break;
      if (reservedWallPos.some((rp) => distSq2D(tsSpot.x, tsSpot.z, rp.x, rp.z) < 2.3 * 2.3)) continue;
      if (doors.some((d) => distSq2D(tsSpot.x, tsSpot.z, d.position.x, d.position.z) < 2.0 * 2.0)) continue;
      const kind = placedMine % 3 === 0 ? 'sewer_pipe' : 'mine_timber';
      const inset = kind === 'mine_timber' ? 0.12 : 0.18;
      const px = Number((tsSpot.x + tsSpot.normal.x * inset).toFixed(3));
      const pz = Number((tsSpot.z + tsSpot.normal.z * inset).toFixed(3));
      props.push({
        kind,
        position: { x: px, y: 0, z: pz },
        yaw: Math.atan2(tsSpot.normal.x, tsSpot.normal.z),
        roomId: null,
      });
      reservedWallPos.push({ x: px, z: pz });
      placedMine++;
    }
  }

  // Chapter 5: hanging/standing paper lanterns & carved wooden pillars along old house corridors
  if (config.chapter === 5) {
    const hallSpots = rng.shuffle(corridorWallSpots);
    let placedCh5 = 0;
    for (const hs of hallSpots) {
      if (placedCh5 >= 12) break;
      if (reservedWallPos.some((rp) => distSq2D(hs.x, hs.z, rp.x, rp.z) < 2.4 * 2.4)) continue;
      if (doors.some((d) => distSq2D(hs.x, hs.z, d.position.x, d.position.z) < 2.0 * 2.0)) continue;
      const kind = placedCh5 % 2 === 0 ? 'wood_pillar' : 'paper_lantern';
      const inset = kind === 'wood_pillar' ? 0.16 : 0.24;
      const px = Number((hs.x + hs.normal.x * inset).toFixed(3));
      const pz = Number((hs.z + hs.normal.z * inset).toFixed(3));
      props.push({
        kind,
        position: { x: px, y: kind === 'paper_lantern' ? 2.45 : 0, z: pz },
        yaw: Math.atan2(hs.normal.x, hs.normal.z),
        roomId: null,
      });
      reservedWallPos.push({ x: px, z: pz });
      placedCh5++;
    }
  }

  for (const room of rooms) {
    const freeWallSpots = rng.shuffle(
      room.wallSpots.filter(
        (s) => !reservedWallPos.some((rp) => distSq2D(s.x, s.z, rp.x, rp.z) < 1.65 * 1.65)
      )
    );

    if (freeWallSpots.length > 0) {
      let wallPropKind = null;
      if (config.chapter === 2) {
        if (room.type === 'lab' || room.type === 'infirmary' || room.type === 'office') wallPropKind = 'whiteboard';
        else if (room.type === 'storage' || room.type === 'electrical') wallPropKind = 'steam_pipe';
        else if (room.type === 'library' || room.type === 'security' || room.type === 'classroom') wallPropKind = 'cabinet';
      } else if (config.chapter === 3) {
        if (room.type === 'bedroom') wallPropKind = 'wardrobe';
        else if (room.isSpawn || room.type === 'office') wallPropKind = 'reception';
        else if (room.type === 'storage' || room.type === 'library') wallPropKind = 'shelf';
        else if (room.type === 'security' || room.type === 'infirmary') wallPropKind = 'cabinet';
      } else if (config.chapter === 4) {
        if (room.type === 'mine') wallPropKind = 'mine_timber';
        else if (room.type === 'sewer') wallPropKind = 'sewer_pipe';
        else if (room.type === 'storage' || room.type === 'electrical') wallPropKind = 'shelf';
        else if (room.type === 'office' || room.type === 'security') wallPropKind = 'cabinet';
      } else if (config.chapter === 5) {
        if (room.type === 'forest' || room.type === 'altar') wallPropKind = 'stone_tablet';
        else if (room.type === 'hall' || room.isSpawn || room.isExit) wallPropKind = 'paper_lantern';
        else if (room.type === 'library' || room.type === 'storage') wallPropKind = 'shelf';
        else wallPropKind = 'wood_pillar';
      } else {
        if (room.type === 'classroom' || room.type === 'lab') wallPropKind = 'blackboard';
        else if (room.type === 'library' || room.type === 'storage') wallPropKind = 'shelf';
        else if (room.type === 'infirmary' || room.type === 'office' || room.type === 'security') wallPropKind = 'cabinet';
      }

      if (wallPropKind) {
        const ws = freeWallSpots[0];
        const yaw = Math.atan2(ws.normal.x, ws.normal.z);
        const isFlatBoard = wallPropKind === 'blackboard' || wallPropKind === 'whiteboard';
        const depth = isFlatBoard
          ? 0.06
          : wallPropKind === 'steam_pipe' || wallPropKind === 'mine_timber'
            ? 0.14
            : wallPropKind === 'sewer_pipe' || wallPropKind === 'wood_pillar'
              ? 0.18
              : wallPropKind === 'paper_lantern'
                ? 0.26
                : wallPropKind === 'reception'
                  ? 0.44
                  : 0.3;
        const px = Number((ws.x + ws.normal.x * depth).toFixed(3));
        const pz = Number((ws.z + ws.normal.z * depth).toFixed(3));
        const py = isFlatBoard ? 1.55 : wallPropKind === 'paper_lantern' ? 2.45 : 0;
        const prop = {
          kind: wallPropKind,
          position: { x: px, y: py, z: pz },
          yaw,
          roomId: room.id,
        };
        if (
          wallPropKind === 'shelf' ||
          wallPropKind === 'cabinet' ||
          wallPropKind === 'wardrobe' ||
          wallPropKind === 'reception' ||
          wallPropKind === 'stone_tablet'
        ) {
          const halfWide = wallPropKind === 'reception' ? 0.92 : wallPropKind === 'stone_tablet' ? 0.42 : 0.72;
          const halfDeep = wallPropKind === 'reception' ? 0.36 : wallPropKind === 'stone_tablet' ? 0.22 : 0.28;
          const hx = Math.abs(ws.normal.z) > 0.5 ? halfWide : halfDeep;
          const hz = Math.abs(ws.normal.z) > 0.5 ? halfDeep : halfWide;
          prop.collider = {
            minX: Number((px - hx).toFixed(3)),
            maxX: Number((px + hx).toFixed(3)),
            minZ: Number((pz - hz).toFixed(3)),
            maxZ: Number((pz + hz).toFixed(3)),
          };
        }
        props.push(prop);
        reservedWallPos.push(prop.position);
      }
    }

    if (room.isSpawn || room.isExit) {
      if (freeWallSpots.length > 1) {
        const ws = freeWallSpots[1];
        const px = Number((ws.x + ws.normal.x * 0.35).toFixed(3));
        const pz = Number((ws.z + ws.normal.z * 0.35).toFixed(3));
        if (!reservedFloorPos.some((rp) => distSq2D(px, pz, rp.x, rp.z) < 1.3 * 1.3)) {
          props.push({
            kind: config.chapter === 4 ? 'oil_barrel' : 'bench',
            position: { x: px, y: 0, z: pz },
            yaw: Math.atan2(ws.normal.x, ws.normal.z),
            roomId: room.id,
          });
        }
      }
      continue;
    }

    let floorPropKind;
    if (config.chapter === 2) {
      if (room.type === 'infirmary' || room.type === 'classroom') floorPropKind = 'hospital_bed';
      else if (room.type === 'lab' || room.type === 'security') floorPropKind = 'med_cart';
      else if (room.type === 'office') floorPropKind = 'desk';
      else floorPropKind = 'debris';
    } else if (config.chapter === 3) {
      if (room.type === 'bedroom') floorPropKind = 'bed';
      else if (room.type === 'office' || room.type === 'security') floorPropKind = 'desk';
      else if (room.type === 'infirmary') floorPropKind = 'bench';
      else floorPropKind = 'debris';
    } else if (config.chapter === 4) {
      if (room.type === 'mine' || room.type === 'sewer' || room.type === 'storage' || room.type === 'electrical') {
        floorPropKind = 'oil_barrel';
      } else if (room.type === 'office' || room.type === 'security') {
        floorPropKind = 'desk';
      } else {
        floorPropKind = 'debris';
      }
    } else if (config.chapter === 5) {
      if (room.type === 'forest') floorPropKind = 'dead_tree';
      else if (room.type === 'altar' || room.type === 'hall') floorPropKind = 'bench';
      else if (room.type === 'office' || room.type === 'library' || room.type === 'classroom') floorPropKind = 'desk';
      else floorPropKind = 'debris';
    } else {
      floorPropKind =
        room.type === 'classroom' || room.type === 'office' || room.type === 'security' || room.type === 'lab'
          ? 'desk'
          : room.type === 'infirmary' || room.type === 'hall'
            ? 'bench'
            : 'debris';
    }

    const maxFloorProps = room.w * room.h >= 6 ? 2 : 1;
    let placedFloor = 0;
    const candidateSpots = rng.shuffle(room.floorSpots);
    for (const fs of candidateSpots) {
      if (placedFloor >= maxFloorProps) break;
      const localX = ((fs.x % tileSize) + tileSize) % tileSize;
      const localZ = ((fs.z % tileSize) + tileSize) % tileSize;
      if (Math.hypot(localX - tileSize * 0.5, localZ - tileSize * 0.5) < 0.75) continue;
      if (reservedFloorPos.some((rp) => distSq2D(fs.x, fs.z, rp.x, rp.z) < 1.45 * 1.45)) continue;
      if (props.some((p) => distSq2D(fs.x, fs.z, p.position.x, p.position.z) < 1.55 * 1.55)) continue;

      const kindToPlace =
        config.chapter === 3 && room.type === 'bedroom' && placedFloor === 1
          ? 'nightstand'
          : floorPropKind;

      const yaw = rng.pick([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]);
      const prop = {
        kind: kindToPlace,
        position: { x: fs.x, y: 0, z: fs.z },
        yaw,
        roomId: room.id,
      };
      if (kindToPlace === 'desk') {
        prop.collider = {
          minX: Number((fs.x - 0.52).toFixed(3)),
          maxX: Number((fs.x + 0.52).toFixed(3)),
          minZ: Number((fs.z - 0.34).toFixed(3)),
          maxZ: Number((fs.z + 0.34).toFixed(3)),
        };
      } else if (kindToPlace === 'hospital_bed' || kindToPlace === 'bed') {
        const isRot = Math.abs(Math.sin(yaw)) > 0.5;
        const hx = isRot ? 0.78 : 0.44;
        const hz = isRot ? 0.44 : 0.78;
        prop.collider = {
          minX: Number((fs.x - hx).toFixed(3)),
          maxX: Number((fs.x + hx).toFixed(3)),
          minZ: Number((fs.z - hz).toFixed(3)),
          maxZ: Number((fs.z + hz).toFixed(3)),
        };
      } else if (kindToPlace === 'med_cart' || kindToPlace === 'nightstand') {
        prop.collider = {
          minX: Number((fs.x - 0.3).toFixed(3)),
          maxX: Number((fs.x + 0.3).toFixed(3)),
          minZ: Number((fs.z - 0.28).toFixed(3)),
          maxZ: Number((fs.z + 0.28).toFixed(3)),
        };
      } else if (kindToPlace === 'oil_barrel' || kindToPlace === 'dead_tree') {
        const rad = kindToPlace === 'dead_tree' ? 0.34 : 0.32;
        prop.collider = {
          minX: Number((fs.x - rad).toFixed(3)),
          maxX: Number((fs.x + rad).toFixed(3)),
          minZ: Number((fs.z - rad).toFixed(3)),
          maxZ: Number((fs.z + rad).toFixed(3)),
        };
      }
      props.push(prop);
      reservedFloorPos.push(prop.position);
      placedFloor++;
    }
  }

  // 10. Place Ceiling Lights (corridors + room centers)
  const lights = [];
  for (const room of rooms) {
    lights.push({
      id: `light-room-${room.id}`,
      position: { x: room.center.x, y: Number((wallHeight - 0.08).toFixed(3)), z: room.center.z },
      flicker: !room.isSpawn && rng.chance(config.chapter === 2 || config.chapter === 4 ? 0.45 : 0.35),
      isHallway: false,
      roomId: room.id,
    });
  }
  for (let r = 1; r < gridRows - 1; r++) {
    for (let c = 1; c < gridCols - 1; c++) {
      if (grid[r][c] !== 1) continue;
      if ((r + c) % 2 !== 0) continue;
      lights.push({
        id: `light-hall-${c}-${r}`,
        position: {
          x: Number(((c + 0.5) * tileSize).toFixed(3)),
          y: Number((wallHeight - 0.08).toFixed(3)),
          z: Number(((r + 0.5) * tileSize).toFixed(3)),
        },
        flicker: rng.chance(config.chapter === 2 || config.chapter === 4 ? 0.5 : 0.38),
        isHallway: true,
      });
    }
  }

  // 11. Build 100% connected Waypoints graph for smooth server-side monster pathfinding
  const waypoints = [];
  const cellToWp = new Map();

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      if (grid[r][c] === 0) continue;
      const idx = waypoints.length;
      cellToWp.set(`${c},${r}`, idx);
      waypoints.push({
        id: `wp-${idx}`,
        x: Number(((c + 0.5) * tileSize).toFixed(3)),
        z: Number(((r + 0.5) * tileSize).toFixed(3)),
        neighbors: [],
        col: c,
        row: r,
        roomId: cellRoom[r][c],
      });
    }
  }

  for (const wp of waypoints) {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dc, dr] of dirs) {
      const nc = wp.col + dc;
      const nr = wp.row + dr;
      const nIdx = cellToWp.get(`${nc},${nr}`);
      if (nIdx === undefined) continue;

      const myVal = grid[wp.row][wp.col];
      const nVal = grid[nr][nc];
      const sameRoom = myVal === 2 && nVal === 2 && wp.roomId === cellRoom[nr][nc];
      const bothCorr = myVal === 1 && nVal === 1;
      const isDoor = doorEdges.has(edgeKey(wp.col, wp.row, nc, nr));

      if (sameRoom || bothCorr || isDoor) {
        wp.neighbors.push(nIdx);
      }
    }
  }

  const spawnTileC = Math.min(gridCols - 2, Math.max(1, Math.floor(spawnRoom.center.x / tileSize)));
  const spawnTileR = Math.min(gridRows - 2, Math.max(1, Math.floor(spawnRoom.center.z / tileSize)));
  const spawnWpIdx = cellToWp.get(`${spawnTileC},${spawnTileR}`) ?? 0;

  const distFromSpawn = new Array(waypoints.length).fill(-1);
  const queue = [spawnWpIdx];
  distFromSpawn[spawnWpIdx] = 0;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const nb of waypoints[cur].neighbors) {
      if (distFromSpawn[nb] === -1) {
        distFromSpawn[nb] = distFromSpawn[cur] + 1;
        queue.push(nb);
      }
    }
  }

  let finalWaypoints = waypoints;
  if (queue.length < waypoints.length) {
    const oldToNew = new Map();
    const pruned = [];
    waypoints.forEach((wp, oldIdx) => {
      if (distFromSpawn[oldIdx] !== -1) {
        oldToNew.set(oldIdx, pruned.length);
        pruned.push({
          id: `wp-${pruned.length}`,
          x: wp.x,
          z: wp.z,
          neighbors: [],
          roomId: wp.roomId,
        });
      }
    });
    waypoints.forEach((wp, oldIdx) => {
      if (!oldToNew.has(oldIdx)) return;
      const newIdx = oldToNew.get(oldIdx);
      pruned[newIdx].neighbors = wp.neighbors
        .filter((nb) => oldToNew.has(nb))
        .map((nb) => oldToNew.get(nb));
    });
    finalWaypoints = pruned;
  } else {
    finalWaypoints = waypoints.map((wp) => ({
      id: wp.id,
      x: wp.x,
      z: wp.z,
      neighbors: wp.neighbors,
      roomId: wp.roomId,
    }));
  }

  // 12. Place Monster Spawn at a distant corridor/non-spawn waypoint
  let monsterWp = waypoints[spawnWpIdx];
  let bestMonsterDist = -1;
  waypoints.forEach((wp, idx) => {
    const d = distFromSpawn[idx];
    if (d <= 0) return;
    if (wp.roomId === spawnRoom.id) return;
    const score = d + (wp.roomId === null ? 1.5 : 0);
    if (score > bestMonsterDist) {
      bestMonsterDist = score;
      monsterWp = wp;
    }
  });

  const monsterSpawn = {
    x: monsterWp.x,
    y: 0,
    z: monsterWp.z,
  };

  const cleanRooms = rooms.map(({ wallSpots, floorSpots, ...rest }) => rest);

  return {
    level: config.level,
    config,
    gridCols,
    gridRows,
    tileSize,
    wallHeight,
    grid,
    rooms: cleanRooms,
    spawnPoints,
    monsterSpawn,
    exitDoor,
    walls,
    doors,
    lockers,
    lights,
    props,
    waypoints: finalWaypoints,
    puzzles,
    collectibles,
    clues,
  };
}

/**
 * Helper to derive an AABB from either a standard collider or a raw door object.
 */
function getColliderBounds(c) {
  if (typeof c.minX === 'number' && typeof c.maxX === 'number') {
    return c;
  }
  if (c.collider && typeof c.collider.minX === 'number') {
    return c.collider;
  }
  if (c.position && c.axis && c.width) {
    const halfW = c.width * 0.5;
    const halfT = 0.09;
    if (c.axis === 'x') {
      return {
        minX: c.position.x - halfW,
        maxX: c.position.x + halfW,
        minZ: c.position.z - halfT,
        maxZ: c.position.z + halfT,
      };
    }
    return {
      minX: c.position.x - halfT,
      maxX: c.position.x + halfT,
      minZ: c.position.z - halfW,
      maxZ: c.position.z + halfW,
    };
  }
  return null;
}

/**
 * Smooth sliding circle-vs-AABB wall collision resolver.
 * Resolves deepest penetration first over multiple micro-iterations to prevent
 * corner snagging, seam catching, and tunneling.
 * Automatically skips open doors (`c.open === true`) and disabled colliders (`c.disabled === true`).
 *
 * @param {number} x
 * @param {number} z
 * @param {number} radius
 * @param {Array} colliders
 * @returns {{ x: number, z: number, collided: boolean }}
 */
export function resolveCircleWallCollision(x, z, radius, colliders) {
  let cx = x;
  let cz = z;
  let collided = false;

  if (!Array.isArray(colliders) || colliders.length === 0 || radius <= 0) {
    return { x: cx, z: cz, collided: false };
  }

  const rSq = radius * radius;
  const MAX_ITERS = 8;

  for (let iter = 0; iter < MAX_ITERS; iter++) {
    let bestPen = 0;
    let bestPushX = 0;
    let bestPushZ = 0;

    for (let i = 0; i < colliders.length; i++) {
      const raw = colliders[i];
      if (!raw || raw.open === true || raw.disabled === true) continue;
      const c = getColliderBounds(raw);
      if (!c) continue;

      if (
        cx + radius <= c.minX ||
        cx - radius >= c.maxX ||
        cz + radius <= c.minZ ||
        cz - radius >= c.maxZ
      ) {
        continue;
      }

      const closestX = cx < c.minX ? c.minX : cx > c.maxX ? c.maxX : cx;
      const closestZ = cz < c.minZ ? c.minZ : cz > c.maxZ ? c.maxZ : cz;
      const dx = cx - closestX;
      const dz = cz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq >= rSq) continue;

      let pen = 0;
      let nx = 0;
      let nz = 0;

      if (distSq > 1e-10) {
        const dist = Math.sqrt(distSq);
        pen = radius - dist;
        nx = dx / dist;
        nz = dz / dist;
      } else {
        const dLeft = cx - c.minX;
        const dRight = c.maxX - cx;
        const dTop = cz - c.minZ;
        const dBottom = c.maxZ - cz;
        const minFace = Math.min(dLeft, dRight, dTop, dBottom);

        if (minFace === dLeft) {
          nx = -1;
          nz = 0;
          pen = dLeft + radius;
        } else if (minFace === dRight) {
          nx = 1;
          nz = 0;
          pen = dRight + radius;
        } else if (minFace === dTop) {
          nx = 0;
          nz = -1;
          pen = dTop + radius;
        } else {
          nx = 0;
          nz = 1;
          pen = dBottom + radius;
        }
      }

      if (pen > bestPen) {
        bestPen = pen;
        bestPushX = nx * (pen + 1e-5);
        bestPushZ = nz * (pen + 1e-5);
      }
    }

    if (bestPen <= 1e-5) break;

    cx += bestPushX;
    cz += bestPushZ;
    collided = true;
  }

  return { x: cx, z: cz, collided };
}
