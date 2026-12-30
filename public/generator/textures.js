// Procedural canvas textures for Silent Mist (Browser only — imports Three.js)

import * as THREE from 'three';
import { BREAKER_COLORS } from '../engine/constants.js';

function hashNoise(x, y, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finishTexture(canvas, repeatX = 1, repeatY = 1, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isSRGB) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex) {
  const clean = String(hex || '#363b42').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16) || 0x363b42;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Chapter 1: Grungy school wall texture with lower wainscoting, peeling plaster, and damp stains.
 */
function buildWallTexture(wallTint, chapterNum) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(wallTint);

  ctx.fillStyle = `rgb(${clampByte(base.r + 18)}, ${clampByte(base.g + 18)}, ${clampByte(base.b + 16)})`;
  ctx.fillRect(0, 0, 512, 512);

  const wainscotY = 310;
  ctx.fillStyle = `rgb(${clampByte(base.r - 12)}, ${clampByte(base.g - 10)}, ${clampByte(base.b - 8)})`;
  ctx.fillRect(0, wainscotY, 512, 512 - wainscotY);

  ctx.fillStyle = `rgb(${clampByte(base.r - 28)}, ${clampByte(base.g - 26)}, ${clampByte(base.b - 24)})`;
  ctx.fillRect(0, wainscotY - 8, 512, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, wainscotY - 8, 512, 2);

  ctx.fillStyle = '#121417';
  ctx.fillRect(0, 486, 512, 26);

  for (let i = 0; i < 65; i++) {
    const x = hashNoise(i, 1, chapterNum) * 512;
    const y = hashNoise(i, 2, chapterNum) * 460;
    const w = 14 + hashNoise(i, 3, chapterNum) * 52;
    const h = 40 + hashNoise(i, 4, chapterNum) * 180;
    const alpha = 0.03 + hashNoise(i, 5, chapterNum) * 0.08;
    ctx.fillStyle = i % 3 === 0 ? `rgba(10,12,14,${alpha})` : `rgba(28,32,26,${alpha})`;
    ctx.fillRect(x, y, w, h);
  }

  for (let i = 0; i < 1200; i++) {
    const x = hashNoise(i, 11, chapterNum) * 512;
    const y = hashNoise(i, 12, chapterNum) * 512;
    const dark = hashNoise(i, 13, chapterNum) > 0.45;
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(12, 12, 14, 0.25)';
  ctx.lineWidth = 1.2;
  for (let c = 0; c < 6; c++) {
    let cx = hashNoise(c, 21, chapterNum) * 512;
    let cy = hashNoise(c, 22, chapterNum) * 320;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (hashNoise(c * 10 + s, 23, chapterNum) - 0.5) * 36;
      cy += 12 + hashNoise(c * 10 + s, 24, chapterNum) * 24;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const grad = ctx.createLinearGradient(0, 420, 0, 512);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 420, 512, 92);

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Chapter 2 (1990s Underground Hospital): Damp moldy upper brick/plaster + cracked green-grey hospital wall tiles.
 */
function buildHospitalWallTexture(wallTint) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(wallTint || '#2d3d31');

  ctx.fillStyle = `rgb(${clampByte(base.r + 14)}, ${clampByte(base.g + 18)}, ${clampByte(base.b + 10)})`;
  ctx.fillRect(0, 0, 512, 260);

  ctx.strokeStyle = 'rgba(8, 14, 10, 0.24)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 10; row++) {
    const y = row * 26;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = (row % 2) * 32;
    for (let x = offset; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 26);
      ctx.stroke();
    }
  }

  const tileStartY = 256;
  const tileSize = 32;
  for (let y = tileStartY; y < 490; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const n = (hashNoise(x, y, 22) - 0.5) * 14;
      ctx.fillStyle = `rgb(${clampByte(base.r + 22 + n)}, ${clampByte(base.g + 34 + n)}, ${clampByte(base.b + 20 + n)})`;
      ctx.fillRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
    }
  }

  ctx.strokeStyle = 'rgba(10, 16, 12, 0.65)';
  ctx.lineWidth = 2;
  for (let y = tileStartY; y <= 496; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, tileStartY);
    ctx.lineTo(x, 496);
    ctx.stroke();
  }

  for (let i = 0; i < 42; i++) {
    const x = hashNoise(i, 101, 2) * 512;
    const y = hashNoise(i, 102, 2) * 480;
    const rad = 16 + hashNoise(i, 103, 2) * 42;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const isRust = i % 4 === 0;
    g.addColorStop(0, isRust ? 'rgba(84, 42, 18, 0.36)' : 'rgba(14, 28, 16, 0.42)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#0d1410';
  ctx.fillRect(0, 488, 512, 24);

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Chapter 3 (Abandoned Apartment / Hotel): Aged peeling striped wallpaper + dark wood wainscoting.
 */
function buildApartmentWallTexture(wallTint) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(wallTint || '#40362f');

  ctx.fillStyle = `rgb(${clampByte(base.r + 22)}, ${clampByte(base.g + 16)}, ${clampByte(base.b + 10)})`;
  ctx.fillRect(0, 0, 512, 330);

  for (let x = 0; x < 512; x += 24) {
    ctx.fillStyle = x % 48 === 0 ? 'rgba(28, 18, 12, 0.16)' : 'rgba(255, 232, 196, 0.04)';
    ctx.fillRect(x, 0, 12, 330);
  }

  for (let i = 0; i < 24; i++) {
    const x = hashNoise(i, 201, 3) * 480;
    const y = hashNoise(i, 202, 3) * 300;
    const w = 18 + hashNoise(i, 203, 3) * 48;
    const h = 24 + hashNoise(i, 204, 3) * 75;
    ctx.fillStyle = 'rgba(26, 22, 19, 0.42)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(180, 150, 120, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }

  ctx.fillStyle = '#291d16';
  ctx.fillRect(0, 326, 512, 186);
  ctx.fillStyle = '#3b2b20';
  ctx.fillRect(0, 322, 512, 12);

  ctx.strokeStyle = 'rgba(12, 8, 5, 0.65)';
  ctx.lineWidth = 4;
  for (let x = 16; x < 500; x += 124) {
    ctx.strokeRect(x, 348, 100, 128);
  }

  ctx.fillStyle = '#140f0c';
  ctx.fillRect(0, 488, 512, 24);

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Chapter 4 (Hầm Mỏ & Cống Ngầm): Dark wet carved stone rockface + damp lower sewer brickwork.
 */
function buildMineWallTexture(wallTint) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(wallTint || '#2b2826');

  ctx.fillStyle = `rgb(${base.r}, ${base.g}, ${base.b})`;
  ctx.fillRect(0, 0, 512, 512);

  // Upper rugged jagged stone rock strata
  for (let i = 0; i < 85; i++) {
    const x = hashNoise(i, 401, 4) * 512;
    const y = hashNoise(i, 402, 4) * 290;
    const w = 28 + hashNoise(i, 403, 4) * 76;
    const h = 18 + hashNoise(i, 404, 4) * 44;
    const shade = (hashNoise(i, 405, 4) - 0.5) * 24;
    ctx.fillStyle = `rgb(${clampByte(base.r + shade)}, ${clampByte(base.g + shade)}, ${clampByte(base.b + shade)})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(5, 5, 6, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  // Lower damp dark sewer brickwork
  const brickY = 280;
  for (let row = 0; row < 10; row++) {
    const y = brickY + row * 24;
    const offset = (row % 2) * 28;
    for (let x = -offset; x < 512; x += 56) {
      const shade = (hashNoise(x, y, 44) - 0.5) * 18;
      ctx.fillStyle = `rgb(${clampByte(base.r - 4 + shade)}, ${clampByte(base.g - 2 + shade)}, ${clampByte(base.b - 2 + shade)})`;
      ctx.fillRect(x + 2, y + 2, 52, 20);
    }
  }

  // Wet glistening water streaks & dark moss along bottom sewer waterline
  for (let i = 0; i < 45; i++) {
    const x = hashNoise(i, 411, 4) * 512;
    const y = hashNoise(i, 412, 4) * 340;
    const h = 60 + hashNoise(i, 413, 4) * 160;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 150, 165, 0.08)' : 'rgba(6, 10, 8, 0.34)';
    ctx.fillRect(x, y, 4 + hashNoise(i, 414, 4) * 10, h);
  }

  const wetGrad = ctx.createLinearGradient(0, 390, 0, 512);
  wetGrad.addColorStop(0, 'rgba(0,0,0,0)');
  wetGrad.addColorStop(1, 'rgba(4, 10, 9, 0.72)');
  ctx.fillStyle = wetGrad;
  ctx.fillRect(0, 390, 512, 122);

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Chapter 5 (Nhà Cổ & Rừng Sương Mù): Weathered dark ancient timber planks + peeling lime plaster + forest moss.
 */
function buildAncientHouseWallTexture(wallTint) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(wallTint || '#2d2624');

  // Aged weathered plaster upper panel
  ctx.fillStyle = `rgb(${clampByte(base.r + 20)}, ${clampByte(base.g + 16)}, ${clampByte(base.b + 12)})`;
  ctx.fillRect(0, 0, 512, 260);

  // Dark aged timber beams framing traditional Vietnamese ancient house walls
  ctx.fillStyle = '#1f1612';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(0, 246, 512, 22);
  for (const x of [0, 162, 334, 492]) {
    ctx.fillRect(x, 0, 20, 512);
  }

  // Vertical dark weathered wooden planks on lower half
  for (let x = 0; x < 512; x += 32) {
    const shade = (hashNoise(x, 5, 55) - 0.5) * 18;
    ctx.fillStyle = `rgb(${clampByte(base.r - 6 + shade)}, ${clampByte(base.g - 8 + shade)}, ${clampByte(base.b - 8 + shade)})`;
    ctx.fillRect(x + 1, 268, 30, 244);
  }

  // Creeping dark forest moss & damp age stains
  for (let i = 0; i < 38; i++) {
    const x = hashNoise(i, 501, 5) * 512;
    const y = 260 + hashNoise(i, 502, 5) * 252;
    const rad = 14 + hashNoise(i, 503, 5) * 38;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(22, 42, 24, 0.48)');
    g.addColorStop(1, 'rgba(22, 42, 24, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Floor texture adapted cleanly per chapter (Ch1 school, Ch2 hospital, Ch3 apartment, Ch4 wet mine/grates, Ch5 old wood/mossy stone).
 */
function buildFloorTexture(floorTint, chapterNum) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(floorTint);

  ctx.fillStyle = `rgb(${base.r}, ${base.g}, ${base.b})`;
  ctx.fillRect(0, 0, 512, 512);

  if (chapterNum === 3) {
    const plankH = 32;
    for (let y = 0; y < 512; y += plankH) {
      const stagger = ((y / plankH) % 2) * 96;
      for (let x = -stagger; x < 512; x += 192) {
        const shade = (hashNoise(x, y, 33) - 0.5) * 18;
        ctx.fillStyle = `rgb(${clampByte(base.r + shade)}, ${clampByte(base.g + shade * 0.85)}, ${clampByte(base.b + shade * 0.7)})`;
        ctx.fillRect(x + 1, y + 1, 190, plankH - 2);
      }
    }
    ctx.strokeStyle = 'rgba(10, 7, 5, 0.65)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 512; y += plankH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else if (chapterNum === 4) {
    // Dark wet mine stone & sewer concrete + puddles + central metal drainage grate
    for (let i = 0; i < 1600; i++) {
      const x = hashNoise(i, 421, 4) * 512;
      const y = hashNoise(i, 422, 4) * 512;
      const s = (hashNoise(i, 423, 4) - 0.5) * 18;
      ctx.fillStyle = `rgb(${clampByte(base.r + s)}, ${clampByte(base.g + s)}, ${clampByte(base.b + s)})`;
      ctx.fillRect(x, y, 6, 6);
    }
    // Dark reflective sewer water puddles
    for (let p = 0; p < 10; p++) {
      const px = hashNoise(p, 431, 4) * 512;
      const py = hashNoise(p, 432, 4) * 512;
      const rx = 26 + hashNoise(p, 433, 4) * 54;
      const ry = 18 + hashNoise(p, 434, 4) * 40;
      const g = ctx.createRadialGradient(px, py, 3, px, py, Math.max(rx, ry));
      g.addColorStop(0, 'rgba(32, 48, 52, 0.52)');
      g.addColorStop(1, 'rgba(10, 14, 16, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Metal drainage grate strip across middle
    ctx.fillStyle = '#0c0e10';
    ctx.fillRect(216, 0, 80, 512);
    ctx.strokeStyle = '#3c4044';
    ctx.lineWidth = 4;
    ctx.strokeRect(218, 0, 76, 512);
    for (let y = 10; y < 512; y += 18) {
      ctx.fillStyle = '#2d3136';
      ctx.fillRect(222, y, 68, 6);
    }
  } else if (chapterNum === 5) {
    // Ancient mossy earth flagstones + dark weathered timber flooring
    const stoneSize = 64;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const s = (hashNoise(c, r, 58) - 0.5) * 16;
        ctx.fillStyle = `rgb(${clampByte(base.r + s)}, ${clampByte(base.g + 4 + s)}, ${clampByte(base.b + s)})`;
        ctx.fillRect(c * stoneSize + 3, r * stoneSize + 3, stoneSize - 6, stoneSize - 6);
      }
    }
    // Mossy crevices between flagstones
    ctx.strokeStyle = 'rgba(20, 38, 22, 0.78)';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 8; i++) {
      const p = i * stoneSize;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const x = hashNoise(i, 521, 5) * 512;
      const y = hashNoise(i, 522, 5) * 512;
      const rad = 16 + hashNoise(i, 523, 5) * 38;
      const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
      g.addColorStop(0, 'rgba(26, 48, 26, 0.44)');
      g.addColorStop(1, 'rgba(26, 48, 26, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const tiles = chapterNum === 2 ? 8 : 4;
    const tilePx = 512 / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        const alt = (r + c) % 2 === 0 ? 7 : -7;
        const jitter = (hashNoise(c, r, chapterNum * 3) - 0.5) * 14;
        ctx.fillStyle = `rgb(${clampByte(base.r + alt + jitter)}, ${clampByte(base.g + alt + jitter)}, ${clampByte(base.b + alt + jitter)})`;
        ctx.fillRect(c * tilePx + 2, r * tilePx + 2, tilePx - 4, tilePx - 4);
      }
    }

    ctx.strokeStyle = 'rgba(6, 7, 9, 0.72)';
    ctx.lineWidth = chapterNum === 2 ? 2 : 3;
    for (let i = 0; i <= tiles; i++) {
      const p = i * tilePx;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }

  const grimeCount = chapterNum === 2 ? 1200 : 900;
  for (let i = 0; i < grimeCount; i++) {
    const x = hashNoise(i, 31, chapterNum) * 512;
    const y = hashNoise(i, 32, chapterNum) * 512;
    ctx.fillStyle =
      hashNoise(i, 33, chapterNum) > 0.5
        ? 'rgba(0,0,0,0.14)'
        : chapterNum === 2
          ? 'rgba(72, 110, 74, 0.06)'
          : 'rgba(200,210,220,0.04)';
    ctx.fillRect(x, y, 3, 2);
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Water-stained acoustic / stone / timber ceiling texture.
 */
function buildCeilingTexture(ceilingTint, chapterNum) {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  const base = hexToRgb(ceilingTint);

  ctx.fillStyle = `rgb(${base.r}, ${base.g}, ${base.b})`;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  for (let i = 0; i < 14; i++) {
    const x = hashNoise(i, 41, chapterNum) * 256;
    const y = hashNoise(i, 42, chapterNum) * 256;
    const rad = 14 + hashNoise(i, 43, chapterNum) * 28;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, chapterNum === 2 ? 'rgba(18, 34, 16, 0.42)' : 'rgba(18, 22, 16, 0.35)');
    g.addColorStop(1, 'rgba(18, 22, 16, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Chapter-themed door texture (Ch1 wood, Ch2 hospital, Ch3 hotel wood, Ch4 rusted iron mine hatch, Ch5 carved ancient wood).
 */
function buildWoodDoorTexture(chapterNum) {
  const canvas = makeCanvas(256, 512);
  const ctx = canvas.getContext('2d');

  if (chapterNum === 2) {
    ctx.fillStyle = '#38463e';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = 'rgba(12, 18, 15, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 20, 220, 472);
    ctx.fillStyle = '#1b2722';
    ctx.fillRect(76, 72, 104, 130);
    ctx.strokeStyle = '#607368';
    ctx.lineWidth = 4;
    ctx.strokeRect(76, 72, 104, 130);
    ctx.fillStyle = '#4c5450';
    ctx.fillRect(16, 402, 224, 92);
    return finishTexture(canvas, 1, 1, true);
  }

  if (chapterNum === 4) {
    // Heavy rusted iron tunnel/sewer bulkhead door
    ctx.fillStyle = '#2d3133';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#141618';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 228, 484);
    ctx.strokeRect(32, 36, 192, 200);
    ctx.strokeRect(32, 272, 192, 204);
    // Rust patches & iron rivets
    for (let i = 0; i < 20; i++) {
      const rx = hashNoise(i, 441, 4) * 256;
      const ry = hashNoise(i, 442, 4) * 512;
      const rad = 14 + hashNoise(i, 443, 4) * 28;
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      g.addColorStop(0, 'rgba(118, 56, 22, 0.48)');
      g.addColorStop(1, 'rgba(118, 56, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5c6469';
    for (let y = 30; y < 490; y += 52) {
      ctx.beginPath();
      ctx.arc(24, y, 4, 0, Math.PI * 2);
      ctx.arc(232, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return finishTexture(canvas, 1, 1, true);
  }

  const baseR = chapterNum === 3 ? 74 : chapterNum === 5 ? 46 : 59;
  const baseG = chapterNum === 3 ? 46 : chapterNum === 5 ? 30 : 41;
  const baseB = chapterNum === 3 ? 28 : chapterNum === 5 ? 22 : 30;
  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, 256, 512);

  for (let x = 0; x < 256; x += 3) {
    const shade = (hashNoise(x, 1, 9 + chapterNum) - 0.5) * 18;
    ctx.fillStyle = `rgb(${clampByte(baseR + shade)}, ${clampByte(baseG + shade * 0.8)}, ${clampByte(baseB + shade * 0.6)})`;
    ctx.fillRect(x, 0, 3, 512);
  }

  ctx.strokeStyle = 'rgba(15, 9, 5, 0.75)';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 36, 200, 196);
  ctx.strokeRect(28, 274, 200, 196);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(34, 42, 188, 184);
  ctx.fillRect(34, 280, 188, 184);

  if (chapterNum === 3) {
    ctx.fillStyle = '#b59246';
    ctx.beginPath();
    ctx.arc(128, 136, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (chapterNum === 5) {
    // Traditional ancient carved lattice bars on upper half
    ctx.strokeStyle = '#1b110c';
    ctx.lineWidth = 5;
    for (let x = 64; x <= 192; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, 226);
      ctx.stroke();
    }
    for (let y = 78; y <= 200; y += 38) {
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(222, y);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(180, 150, 120, 0.12)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const x = 40 + hashNoise(i, 51, 9) * 170;
    const y = 120 + hashNoise(i, 52, 9) * 260;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hashNoise(i, 53, 9) - 0.5) * 30, y + 25 + hashNoise(i, 54, 9) * 35);
    ctx.stroke();
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Rusted weathered steel locker texture.
 */
function buildLockerTexture() {
  const canvas = makeCanvas(256, 512);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#334047';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 200; i++) {
    const x = hashNoise(i, 61, 5) * 256;
    const y = hashNoise(i, 62, 5) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 35);
  }

  for (let i = 0; i < 24; i++) {
    const x = hashNoise(i, 63, 5) * 256;
    const y = 300 + hashNoise(i, 64, 5) * 212;
    const r = 10 + hashNoise(i, 65, 5) * 26;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(110, 52, 24, 0.45)');
    g.addColorStop(1, 'rgba(110, 52, 24, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(10, 14, 16, 0.75)';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 504);

  ctx.fillStyle = '#0d1114';
  for (let v = 0; v < 5; v++) {
    ctx.fillRect(42, 415 + v * 14, 172, 6);
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Heavy industrial / ancient exit door with chapter-appropriate Vietnamese stencil.
 */
function buildExitDoorTexture(chapterNum) {
  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = chapterNum === 2 ? '#2b3430' : chapterNum === 5 ? '#2d1e18' : '#252b30';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#0c0f12';
  ctx.fillRect(252, 0, 8, 512);

  ctx.strokeStyle = '#15191d';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 22, 222, 468);
  ctx.strokeRect(272, 22, 222, 468);

  if (chapterNum !== 5) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(20, 410, 472, 54);
    ctx.clip();
    ctx.fillStyle = '#a8841e';
    ctx.fillRect(20, 410, 472, 54);
    ctx.fillStyle = '#15171a';
    for (let x = -60; x < 560; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 464);
      ctx.lineTo(x + 18, 464);
      ctx.lineTo(x + 42, 410);
      ctx.lineTo(x + 24, 410);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Ancient iron-bound wooden gate rings
    ctx.strokeStyle = '#8f7236';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(210, 290, 22, 0, Math.PI * 2);
    ctx.arc(302, 290, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  const mainText =
    chapterNum === 2
      ? 'THANG MÁY'
      : chapterNum === 4
        ? 'CỔNG THỦY LỰC'
        : chapterNum === 5
          ? 'CỔNG CHÍNH'
          : 'LỐI THOÁT';
  const subText =
    chapterNum === 2
      ? 'THOÁT LÊN MẶT ĐẤT'
      : chapterNum === 4
        ? 'LỐI LÊN MẶT ĐẤT'
        : chapterNum === 5
          ? 'THOÁT KHỎI RỪNG SƯƠNG'
          : 'KHÓA AN NINH TỰ ĐỘNG';

  ctx.fillStyle = '#d7dfe8';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(mainText, 256, 170);
  ctx.fillStyle = '#9aa8b8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subText, 256, 210);

  ctx.fillStyle = '#4a5560';
  for (let y = 40; y < 480; y += 54) {
    for (const x of [34, 226, 286, 478]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Classroom blackboard with eerie Vietnamese chalk scribbles.
 */
function buildBlackboardTexture() {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#162822';
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 40; i++) {
    const x = hashNoise(i, 71, 2) * 512;
    const y = hashNoise(i, 72, 2) * 256;
    const r = 18 + hashNoise(i, 73, 2) * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(210, 230, 220, 0.06)');
    g.addColorStop(1, 'rgba(210, 230, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#4a3322';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(220, 232, 226, 0.58)';
  ctx.font = 'italic 24px serif';
  ctx.fillText('ĐỪNG TẮT ĐÈN...', 38, 86);
  ctx.font = '20px serif';
  ctx.fillStyle = 'rgba(215, 225, 220, 0.44)';
  ctx.fillText('Chiếu thẳng vào mặt nó 1,5 giây!', 48, 138);
  ctx.fillText('Nam -> Hầm kỹ thuật', 230, 198);

  return finishTexture(canvas, 1, 1, true);
}

/**
 * Decorative 1990s hospital whiteboard texture (Chapter 2 prop).
 */
export function createWhiteboardPropTexture() {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c8d1c7';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#5a635d';
  ctx.lineWidth = 14;
  ctx.strokeRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(40, 52, 42, 0.12)';
  ctx.fillRect(28, 36, 456, 36);

  ctx.fillStyle = '#203025';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('KHU CÁCH LY NGẦM — 1994', 36, 62);

  ctx.fillStyle = '#7e1a1a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('GIỮ IM LẶNG TUYỆT ĐỐI!', 36, 122);

  ctx.fillStyle = '#2a3830';
  ctx.font = '18px sans-serif';
  ctx.fillText('• Đèn pin KHÔNG làm choáng được Kẻ Mù', 36, 166);
  ctx.fillText('• Đứng yên + tắt đèn khi nghe tiếng thở', 36, 200);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mossy ancient carved stone tablet texture (Chapter 5 prop).
 */
export function createStoneTabletTexture() {
  const canvas = makeCanvas(256, 384);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#343934';
  ctx.fillRect(0, 0, 256, 384);

  for (let i = 0; i < 30; i++) {
    const x = hashNoise(i, 551, 5) * 256;
    const y = hashNoise(i, 552, 5) * 384;
    const r = 10 + hashNoise(i, 553, 5) * 26;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(30, 56, 28, 0.45)');
    g.addColorStop(1, 'rgba(30, 56, 28, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#1d211d';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 364);

  ctx.fillStyle = '#aeb8ab';
  ctx.font = 'bold 20px serif';
  ctx.textAlign = 'center';
  ctx.fillText('BIA PHONG ẤN', 128, 66);
  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#89c4a8';
  ctx.fillText('◉  ✚  ☾  ▲', 128, 134);
  ctx.fillStyle = '#9aa398';
  ctx.font = '15px serif';
  ctx.fillText('Đặt đủ Cổ Vật lên', 128, 206);
  ctx.fillText('Bệ Thờ để phá tan', 128, 234);
  ctx.fillText('lời nguyền Rừng Sương', 128, 262);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Glowing industrial number plate for Chapter 4 Backup Generators (#1, #2, #3, #4).
 */
export function createGeneratorSignTexture(order) {
  const canvas = makeCanvas(256, 128);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a1e20';
  ctx.fillRect(0, 0, 256, 128);

  // Hazard yellow header
  ctx.fillStyle = '#d49a2a';
  ctx.fillRect(0, 0, 256, 22);

  ctx.strokeStyle = '#5a6368';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  ctx.fillStyle = '#e8eff5';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRẠM PHÁT ĐIỆN', 128, 52);

  ctx.fillStyle = '#ffcf54';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(`#${order}`, 128, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hand-drawn procedural whiteboard diagram showing the 4-color breaker sequence (PUZZLE_TYPES.COLOR_BREAKER).
 */
export function createColorDiagramTexture(sequence) {
  const canvas = makeCanvas(512, 320);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d4dad0';
  ctx.fillRect(0, 0, 512, 320);

  for (let i = 0; i < 18; i++) {
    const x = hashNoise(i, 81, 4) * 512;
    const y = hashNoise(i, 82, 4) * 320;
    const r = 18 + hashNoise(i, 83, 4) * 40;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(60, 72, 58, 0.14)');
    g.addColorStop(1, 'rgba(60, 72, 58, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#4e5854';
  ctx.lineWidth = 14;
  ctx.strokeRect(4, 4, 504, 312);

  ctx.fillStyle = '#1b2620';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SƠ ĐỒ BẢNG CÔNG TẮC MÀU', 256, 48);

  ctx.strokeStyle = '#2d3a32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 62);
  ctx.lineTo(466, 62);
  ctx.stroke();

  const colorMap = new Map(BREAKER_COLORS.map((c) => [c.id, c]));
  const seq = Array.isArray(sequence) && sequence.length > 0 ? sequence : BREAKER_COLORS.map((c) => c.id);

  const startX = 76;
  const stepX = 120;
  const cy = 165;

  ctx.strokeStyle = '#222b26';
  ctx.lineWidth = 5;
  for (let i = 0; i < seq.length - 1; i++) {
    const x1 = startX + i * stepX + 36;
    const x2 = startX + (i + 1) * stepX - 38;
    ctx.beginPath();
    ctx.moveTo(x1, cy);
    ctx.lineTo(x2, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, cy);
    ctx.lineTo(x2 - 10, cy - 8);
    ctx.lineTo(x2 - 10, cy + 8);
    ctx.closePath();
    ctx.fillStyle = '#222b26';
    ctx.fill();
  }

  seq.forEach((cid, idx) => {
    const def = colorMap.get(cid) || { name: cid, hex: '#888888' };
    const cx = startX + idx * stepX;

    ctx.fillStyle = def.hex;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#181f1b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = cid === 'yellow' ? '#141714' : '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), cx, cy + 1);

    ctx.fillStyle = '#18211c';
    ctx.font = 'bold 17px sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(def.name, cx, cy + 62);
  });

  ctx.fillStyle = '#7a1f1f';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Bật sai thứ tự sẽ gây chập nổ — kiểm tra kỹ!', 256, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Yellowed taped note paper showing a keypad digit clue (e.g., "Số #1: 4").
 */
export function createKeypadClueTexture(shortLabel, digitIndex, digitValue) {
  const canvas = makeCanvas(256, 192);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#d8ccb0';
  ctx.fillRect(0, 0, 256, 192);

  ctx.strokeStyle = '#8b7b5b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 184);

  ctx.fillStyle = 'rgba(205, 198, 165, 0.72)';
  ctx.fillRect(88, 0, 80, 24);

  ctx.fillStyle = '#2b1b16';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MẬT MÃ AN NINH', 128, 56);

  ctx.fillStyle = '#7e1919';
  ctx.font = 'bold 46px monospace';
  ctx.fillText(`#${digitIndex + 1} : ${digitValue}`, 128, 126);

  ctx.fillStyle = '#3c3329';
  ctx.font = '18px sans-serif';
  ctx.fillText(shortLabel || `Số #${digitIndex + 1}: ${digitValue}`, 128, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Glowing UV-style hidden symbol wall marking (transparent background, revealed ONLY by flashlight!).
 */
export function createUvSymbolTexture(roman, glyph, symbolName, color = '#4ef2c5') {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 118);
  grad.addColorStop(0, `${color}66`);
  grad.addColorStop(0.6, `${color}22`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px serif';
  ctx.textAlign = 'center';
  ctx.fillText(roman, 128, 68);

  ctx.fillStyle = color;
  ctx.font = 'bold 82px sans-serif';
  ctx.fillText(glyph || '◉', 128, 152);

  ctx.fillStyle = '#e8ffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(symbolName || '', 128, 200);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Engraved faceplate for an interactive Symbol Switch button / Altar socket.
 */
export function createSymbolSwitchTexture(glyph, symbolName, color = '#4ef2c5') {
  const canvas = makeCanvas(128, 128);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#182026';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#4f6270';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 120);

  ctx.fillStyle = color;
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(glyph || '◉', 64, 76);

  ctx.fillStyle = '#c8d8e4';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(symbolName || '', 64, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Small Vietnamese room plaque above doors.
 */
export function createRoomSignTexture(roomName) {
  const canvas = makeCanvas(256, 64);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a2027';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#6c7c8c';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = '#e5edf5';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(roomName || '').slice(0, 24), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Vietnamese faceplate label for puzzle stations.
 */
export function createStationLabelTexture(title, accentColor = '#e6a23c') {
  const canvas = makeCanvas(256, 96);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 256, 96);

  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 256, 14);

  ctx.strokeStyle = '#475361';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 92);

  ctx.fillStyle = '#eef4fa';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a chapter-tinted procedural texture bundle with unified disposal.
 */
export function createChapterTextureSet(chapterInfo) {
  const chNum = chapterInfo?.chapter || 1;
  const wall =
    chNum === 2
      ? buildHospitalWallTexture(chapterInfo?.wallTint || '#2d3d31')
      : chNum === 3
        ? buildApartmentWallTexture(chapterInfo?.wallTint || '#40362f')
        : chNum === 4
          ? buildMineWallTexture(chapterInfo?.wallTint || '#2b2826')
          : chNum === 5
            ? buildAncientHouseWallTexture(chapterInfo?.wallTint || '#2d2624')
            : buildWallTexture(chapterInfo?.wallTint || '#363b42', chNum);
  const floor = buildFloorTexture(chapterInfo?.floorTint || '#25282e', chNum);
  const ceiling = buildCeilingTexture(chapterInfo?.ceilingTint || '#1a1d22', chNum);
  const woodDoor = buildWoodDoorTexture(chNum);
  const locker = buildLockerTexture();
  const exitDoor = buildExitDoorTexture(chNum);
  const blackboard = buildBlackboardTexture();
  const whiteboard = createWhiteboardPropTexture();
  const stoneTablet = createStoneTabletTexture();

  const all = [
    wall,
    floor,
    ceiling,
    woodDoor,
    locker,
    exitDoor,
    blackboard,
    whiteboard,
    stoneTablet,
  ];

  return {
    wall,
    floor,
    ceiling,
    woodDoor,
    locker,
    exitDoor,
    blackboard,
    whiteboard,
    stoneTablet,
    dispose() {
      for (const t of all) {
        t.dispose();
      }
    },
  };
}
