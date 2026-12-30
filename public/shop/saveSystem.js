// Progress persistence (localStorage) & compact checksummed Save Code (SM-XXXX-XXXX)
import { CHARACTER_IDS, MAX_LEVELS } from '../engine/constants.js';

export const STORAGE_KEY = 'silent_mist_progress_v1';

// 32-character unambiguous uppercase alphabet (no 0, O, 1, I) -> 5 bits per char
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_CHAR_MAP = Object.create(null);
for (let i = 0; i < CODE_ALPHABET.length; i++) {
  CODE_CHAR_MAP[CODE_ALPHABET[i]] = i;
}

const MAX_ENCODABLE_COINS = 65535;
const MAX_UPGRADE_LEVEL = 5;
const MAX_CONSUMABLE_CARRY = 5;
const BASE_SCRAMBLE_MASK = 0x09e3779b; // 28-bit mask

const DEFAULT_PROGRESS = Object.freeze({
  maxUnlockedLevel: 1,
  coins: 0,
  flashlightLevel: 1,
  staminaLevel: 1,
  batteries: 0,
  energyDrinks: 0,
  playerName: '',
  characterId: 'minh',
});

function clampInt(value, min, max, fallback) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeProgress(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const charId = CHARACTER_IDS.includes(src.characterId)
    ? src.characterId
    : DEFAULT_PROGRESS.characterId;
  const playerName =
    typeof src.playerName === 'string'
      ? src.playerName.trim().slice(0, 24)
      : DEFAULT_PROGRESS.playerName;

  return {
    maxUnlockedLevel: clampInt(src.maxUnlockedLevel, 1, MAX_LEVELS, 1),
    coins: clampInt(src.coins, 0, MAX_ENCODABLE_COINS, 0),
    flashlightLevel: clampInt(src.flashlightLevel, 1, MAX_UPGRADE_LEVEL, 1),
    staminaLevel: clampInt(src.staminaLevel, 1, MAX_UPGRADE_LEVEL, 1),
    batteries: clampInt(src.batteries, 0, MAX_CONSUMABLE_CARRY, 0),
    energyDrinks: clampInt(src.energyDrinks, 0, MAX_CONSUMABLE_CARRY, 0),
    playerName,
    characterId: charId,
  };
}

function hasLocalStorage() {
  try {
    return typeof globalThis !== 'undefined' && typeof globalThis.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

/**
 * Load saved local player progress from localStorage.
 */
export function loadLocalProgress() {
  if (!hasLocalStorage()) {
    return { ...DEFAULT_PROGRESS };
  }
  try {
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return sanitizeProgress(parsed);
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

/**
 * Merge and persist player progress into localStorage.
 */
export function saveLocalProgress(data) {
  const current = loadLocalProgress();
  const merged = sanitizeProgress({
    ...current,
    ...(data && typeof data === 'object' ? data : {}),
  });

  if (hasLocalStorage()) {
    try {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }
  return merged;
}

/**
 * Compute a deterministic 12-bit checksum over the 28-bit payload.
 */
function computeChecksum12(payload28) {
  let h = ((payload28 ^ 0x05a7c391) >>> 0);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x119de1f3) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return ((h ^ (h >>> 12) ^ (h >>> 24)) & 0xfff) >>> 0;
}

/**
 * Reversible 28-bit obfuscation mask keyed by the 12-bit checksum.
 */
function deriveScrambleMask(checksum12) {
  const c = checksum12 & 0xfff;
  return (BASE_SCRAMBLE_MASK ^ ((c << 16) | (c << 4) | (c >>> 8))) & 0x0fffffff;
}

/**
 * Encode player campaign progress into a compact checksummed Save Code: SM-XXXX-XXXX.
 * Stores: maxUnlockedLevel (1..50), coins (0..65535), flashlightLevel (1..5), staminaLevel (1..5).
 */
export function encodeSaveCode(progress = {}) {
  const clean = sanitizeProgress(progress);

  const lvlBits = (clean.maxUnlockedLevel - 1) & 0x3f; // 6 bits (0..49)
  const flBits = (clean.flashlightLevel - 1) & 0x07; // 3 bits (0..4)
  const stBits = (clean.staminaLevel - 1) & 0x07; // 3 bits (0..4)
  const coinBits = clean.coins & 0xffff; // 16 bits (0..65535)

  // Pack into 28-bit integer
  const payload28 =
    ((lvlBits << 22) | (flBits << 19) | (stBits << 16) | coinBits) >>> 0;
  const checksum12 = computeChecksum12(payload28);
  const scrambled28 = (payload28 ^ deriveScrambleMask(checksum12)) >>> 0;

  // Combine into 40-bit value -> 8 characters x 5 bits
  const combined40 = (BigInt(scrambled28) << 12n) | BigInt(checksum12);

  let body = '';
  for (let i = 7; i >= 0; i--) {
    const idx = Number((combined40 >> BigInt(i * 5)) & 31n);
    body += CODE_ALPHABET[idx];
  }

  return `SM-${body.slice(0, 4)}-${body.slice(4, 8)}`;
}

/**
 * Validate and decode a Save Code (SM-XXXX-XXXX).
 * Returns `{ valid: true, data: { maxUnlockedLevel, coins, flashlightLevel, staminaLevel } }`
 * or `{ valid: false, error: '<Lý do bằng tiếng Việt>' }`.
 */
export function decodeSaveCode(code) {
  if (typeof code !== 'string' || !code.trim()) {
    return {
      valid: false,
      error: 'Vui lòng nhập mã lưu tiến trình trước khi áp dụng.',
    };
  }

  const normalized = code.trim().toUpperCase().replace(/\s+/g, '');

  // Accept SM-XXXX-XXXX or SMXXXXXXXX
  let body = '';
  const dashedMatch = normalized.match(/^SM-([A-Z0-9]{4})-([A-Z0-9]{4})$/);
  const compactMatch = normalized.match(/^SM([A-Z0-9]{8})$/);

  if (dashedMatch) {
    body = dashedMatch[1] + dashedMatch[2];
  } else if (compactMatch) {
    body = compactMatch[1];
  } else {
    return {
      valid: false,
      error: 'Định dạng mã lưu không hợp lệ. Mã đúng phải có dạng SM-XXXX-XXXX.',
    };
  }

  // Decode 8 base32 chars -> 40 bits
  let combined40 = 0n;
  for (let i = 0; i < 8; i++) {
    const ch = body[i];
    const val = CODE_CHAR_MAP[ch];
    if (val === undefined) {
      if (ch === '0' || ch === '1' || ch === 'O' || ch === 'I') {
        return {
          valid: false,
          error: `Mã lưu chứa ký tự không hợp lệ ("${ch}"). Mã lưu không sử dụng các ký tự dễ nhầm 0, 1, O, I.`,
        };
      }
      return {
        valid: false,
        error: `Mã lưu chứa ký tự không hợp lệ ("${ch}"). Vui lòng kiểm tra lại.`,
      };
    }
    combined40 = (combined40 << 5n) | BigInt(val);
  }

  const checksum12 = Number(combined40 & 0xfffn);
  const scrambled28 = Number((combined40 >> 12n) & 0x0fffffffn);
  const payload28 = (scrambled28 ^ deriveScrambleMask(checksum12)) >>> 0;

  // Verify 12-bit checksum
  const expectedChecksum = computeChecksum12(payload28);
  if (checksum12 !== expectedChecksum) {
    return {
      valid: false,
      error: 'Mã lưu không chính xác hoặc đã bị sai lệch ký tự (lỗi mã kiểm tra).',
    };
  }

  const maxUnlockedLevel = ((payload28 >>> 22) & 0x3f) + 1;
  const flashlightLevel = ((payload28 >>> 19) & 0x07) + 1;
  const staminaLevel = ((payload28 >>> 16) & 0x07) + 1;
  const coins = payload28 & 0xffff;

  // Semantic range verification
  if (
    maxUnlockedLevel < 1 ||
    maxUnlockedLevel > MAX_LEVELS ||
    flashlightLevel < 1 ||
    flashlightLevel > MAX_UPGRADE_LEVEL ||
    staminaLevel < 1 ||
    staminaLevel > MAX_UPGRADE_LEVEL
  ) {
    return {
      valid: false,
      error: 'Dữ liệu trong mã lưu không hợp lệ hoặc vượt quá giới hạn trò chơi.',
    };
  }

  return {
    valid: true,
    data: {
      maxUnlockedLevel,
      coins,
      flashlightLevel,
      staminaLevel,
    },
  };
}
