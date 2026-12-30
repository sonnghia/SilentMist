import * as THREE from 'three';
import { CHARACTERS } from '../engine/constants.js';

let sharedRemoteBeamTexture = null;
let sharedSoftGlowTexture = null;

function getRemoteBeamTexture() {
  if (sharedRemoteBeamTexture) return sharedRemoteBeamTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 246, 224, 0.72)');
  grad.addColorStop(0.22, 'rgba(255, 242, 215, 0.35)');
  grad.addColorStop(0.65, 'rgba(220, 232, 248, 0.10)');
  grad.addColorStop(1.0, 'rgba(200, 220, 245, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedRemoteBeamTexture = tex;
  return tex;
}

function getSoftGlowTexture() {
  if (sharedSoftGlowTexture) return sharedSoftGlowTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedSoftGlowTexture = tex;
  return tex;
}

function createNameTagTexture(playerName, character) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark translucent pill
  const padX = 14;
  const padY = 12;
  const w = canvas.width - padX * 2;
  const h = canvas.height - padY * 2;
  const r = 16;

  ctx.beginPath();
  ctx.moveTo(padX + r, padY);
  ctx.lineTo(padX + w - r, padY);
  ctx.quadraticCurveTo(padX + w, padY, padX + w, padY + r);
  ctx.lineTo(padX + w, padY + h - r);
  ctx.quadraticCurveTo(padX + w, padY + h, padX + w - r, padY + h);
  ctx.lineTo(padX + r, padY + h);
  ctx.quadraticCurveTo(padX, padY + h, padX, padY + h - r);
  ctx.lineTo(padX, padY + r);
  ctx.quadraticCurveTo(padX, padY, padX + r, padY);
  ctx.closePath();

  ctx.fillStyle = 'rgba(10, 13, 18, 0.68)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = character.accentColor || '#6c8aa6';
  ctx.stroke();

  // Accent dot
  ctx.beginPath();
  ctx.arc(padX + 22, canvas.height / 2, 6, 0, Math.PI * 2);
  ctx.fillStyle = character.accentColor || '#8ab4d8';
  ctx.fill();

  // Crisp Vietnamese text
  const displayName = (playerName || character.name || 'Người chơi').trim().slice(0, 18);
  ctx.font = '600 25px "Segoe UI", "Roboto", "Noto Sans", sans-serif';
  ctx.fillStyle = 'rgba(238, 244, 250, 0.94)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(displayName, padX + 38, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSosBadgeTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(120, 12, 18, 0.85)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 172, 52, 12);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ff4d5a';
  ctx.stroke();

  ctx.font = '700 26px "Segoe UI", "Roboto", sans-serif';
  ctx.fillStyle = '#ffe5e8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOS • CỨU!', 96, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeLowBatteryFlicker(time, batteryRatio) {
  if (batteryRatio <= 0.001) return 0;
  if (batteryRatio >= 0.25) return 1;
  const severity = 1 - batteryRatio / 0.25;
  const baseDim = 1 - severity * 0.45;
  const wave = Math.sin(time * 29.7) * Math.sin(time * 13.1 + 0.9);
  if (wave > 0.58 - severity * 0.42) {
    return Math.max(0.05, baseDim * (1 - (0.4 + severity * 0.55)));
  }
  return Math.max(0.15, baseDim);
}

/**
 * Creates a ~1.75m realistic-proportioned articulated 3D human avatar for remote players.
 * Facing direction is -Z so group.rotation.y = player.yaw aligns directly with Three.js camera yaw.
 */
export function createPlayerAvatar(characterId = 'minh', playerName = '') {
  const charDef = CHARACTERS[characterId] || CHARACTERS.minh;
  const id = charDef.id;

  const group = new THREE.Group();
  group.name = `PlayerAvatar_${id}`;

  const ownedGeos = [];
  const ownedMats = [];
  const ownedTexs = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = (t) => {
    if (t) ownedTexs.push(t);
    return t;
  };

  // Core Materials
  const torsoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: charDef.accentColor,
      roughness: 0.84,
      metalness: 0.05,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: charDef.sleeveColor,
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: charDef.pantsColor,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: charDef.skinColor,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16161b,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: id === 'linh' ? 0x262830 : 0x191a1f,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b8594,
      roughness: 0.35,
      metalness: 0.8,
    })
  );

  // Body hierarchy root (moves vertically for step bob & slumped downed position)
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Pelvis at y = 0.92
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.92, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.30, 0.13, 0.19)),
    pantsMat
  );
  pelvisMesh.position.set(0, 0.02, 0);
  pelvisGroup.add(pelvisMesh);

  // Belt
  const beltMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.315, 0.036, 0.202)),
    darkTrimMat
  );
  beltMesh.position.set(0, 0.075, 0);
  pelvisGroup.add(beltMesh);

  // --- Articulated Legs (Hip -> Thigh -> Knee -> Shin + Shoe) ---
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.31, 5, 10));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.054, 0.30, 5, 10));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.08, 0.23));
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: id === 'linh' ? 0xd0d4dc : 0x111216,
      roughness: 0.9,
    })
  );
  const soleGeo = trackGeo(new THREE.BoxGeometry(0.098, 0.022, 0.236));

  function buildLeg(side) {
    // side: -1 = left, +1 = right
    const hip = new THREE.Group();
    hip.position.set(side * 0.096, -0.02, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.set(0, -0.21, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, -0.20, 0);
    knee.add(shin);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.43, -0.042);
    knee.add(shoe);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.462, -0.042);
    knee.add(sole);

    return { hip, knee };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- Torso Group (pivots from waist at y = 0.06 above pelvis -> world y = 0.98) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.06, 0);
  pelvisGroup.add(torsoGroup);

  // Main upper body tapered chest/waist
  const chestMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.45, 0.21)),
    torsoMat
  );
  chestMesh.position.set(0, 0.235, 0);
  torsoGroup.add(chestMesh);

  // Rounded shoulder cap bridge
  const shoulderBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.088, 0.26, 5, 10)),
    torsoMat
  );
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.position.set(0, 0.425, 0);
  torsoGroup.add(shoulderBridge);

  // --- Neck & Head (world y: neck ~ 1.46, head center ~ 1.62, top ~ 1.75m) ---
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.47, 0);
  torsoGroup.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.10, 10)),
    skinMat
  );
  neckMesh.position.set(0, 0.045, 0);
  neckPivot.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.165, -0.005); // world y = 0.92 + 0.06 + 0.47 + 0.165 = 1.615m
  neckPivot.add(headGroup);

  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.118, 16, 14)),
    skinMat
  );
  headMesh.scale.set(0.92, 1.08, 0.96); // top ~ 1.743m
  headGroup.add(headMesh);

  // Subtle realistic facial features (eyes, eyebrows, nose) facing -Z
  const eyeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.3 })
  );
  const pupilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.2 })
  );
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.008, 6, 6));
  const browGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.007, 0.008));

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(side * 0.036, 0.012, -0.104);
    eye.scale.set(1, 0.72, 0.5);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side * 0.036, 0.012, -0.11);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.036, 0.032, -0.107);
    headGroup.add(brow);
  }

  const nose = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.018, 0.028, 0.02)),
    skinMat
  );
  nose.position.set(0, -0.008, -0.112);
  headGroup.add(nose);

  // Base hair cap (customized per character below)
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.123, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hairCap.scale.set(0.94, 1.07, 0.99);
  hairCap.position.set(0, 0.01, 0.006);
  headGroup.add(hairCap);

  // Back hair lower cover
  const backHair = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.10, 0.06)),
    hairMat
  );
  backHair.position.set(0, -0.015, 0.085);
  headGroup.add(backHair);

  // --- Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) ---
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.20, 5, 10));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.19, 5, 10));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.064, 0.085, 0.048));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.044, 0.036, 10));

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235, 0.42, 0);
    torsoGroup.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
    upperArm.position.set(0, -0.135, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.275, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
    forearm.position.set(0, -0.125, 0);
    elbow.add(forearm);

    const cuff = new THREE.Mesh(cuffGeo, darkTrimMat);
    cuff.position.set(0, -0.23, 0);
    elbow.add(cuff);

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.275, 0);
    elbow.add(handGroup);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.02, 0);
    handGroup.add(hand);

    return { shoulder, elbow, handGroup };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // CHARACTER-SPECIFIC VIETNAMESE OUTFIT & ACCESSORY DETAILS
  // =========================================================================
  let glowstickMat = null;
  let glowstickLight = null;

  if (id === 'minh') {
    // Minh: Áo khoác bomber xanh rêu, quần jean tối, ba lô có dải phản quang mờ trên vai
    const bomberHem = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.368, 0.055, 0.22)),
      darkTrimMat
    );
    bomberHem.position.set(0, 0.035, 0);
    torsoGroup.add(bomberHem);

    const bomberCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.082, 0.09, 0.048, 12)),
      darkTrimMat
    );
    bomberCollar.position.set(0, 0.47, 0);
    torsoGroup.add(bomberCollar);

    const zipper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.014, 0.43, 0.01)),
      metalMat
    );
    zipper.position.set(0, 0.235, -0.106);
    torsoGroup.add(zipper);

    // Tactical dark backpack on back (+Z)
    const packMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.9 })
    );
    const backpack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.14)),
      packMat
    );
    backpack.position.set(0, 0.25, 0.165);
    torsoGroup.add(backpack);

    const packPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.04)),
      darkTrimMat
    );
    packPocket.position.set(0, 0.17, 0.245);
    torsoGroup.add(packPocket);

    // Shoulder straps + dim silver reflective strips (visible in dark hallways)
    const reflectiveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2d0dc,
        emissive: 0x5c758c,
        emissiveIntensity: 0.48,
        roughness: 0.35,
        metalness: 0.4,
      })
    );
    for (const side of [-1, 1]) {
      const strapFront = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.046, 0.36, 0.018)),
        packMat
      );
      strapFront.position.set(side * 0.12, 0.27, -0.112);
      torsoGroup.add(strapFront);

      const strapTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.046, 0.02, 0.24)),
        packMat
      );
      strapTop.position.set(side * 0.12, 0.465, 0.01);
      torsoGroup.add(strapTop);

      // Front shoulder reflective strip
      const reflectFront = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.036, 0.09, 0.008)),
        reflectiveMat
      );
      reflectFront.position.set(side * 0.12, 0.34, -0.123);
      torsoGroup.add(reflectFront);

      // Top/back shoulder reflective strip
      const reflectTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.036, 0.008, 0.09)),
        reflectiveMat
      );
      reflectTop.position.set(side * 0.12, 0.477, 0.02);
      torsoGroup.add(reflectTop);
    }
    // Horizontal reflective bar across back of backpack
    const packReflect = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.026, 0.008)),
      reflectiveMat
    );
    packReflect.position.set(0, 0.33, 0.238);
    torsoGroup.add(packReflect);
  } else if (id === 'linh') {
    // Linh: Áo hoodie đỏ đô, mũ lưỡi trai, tai nghe quanh cổ
    const hoodiePocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.028)),
      sleeveMat
    );
    hoodiePocket.position.set(0, 0.12, -0.112);
    torsoGroup.add(hoodiePocket);

    // Folded hood resting behind neck
    const foldedHood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.11, 0.11)),
      torsoMat
    );
    foldedHood.position.set(0, 0.43, 0.115);
    foldedHood.rotation.x = 0.25;
    torsoGroup.add(foldedHood);

    // Hoodie drawstrings
    const stringMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd2d6de, roughness: 0.9 })
    );
    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6)),
        stringMat
      );
      cord.position.set(side * 0.038, 0.36, -0.112);
      torsoGroup.add(cord);
    }

    // Baseball cap (dark charcoal) + forward brim
    const capMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1b1c24, roughness: 0.85 })
    );
    const capCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.127, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      capMat
    );
    capCrown.scale.set(0.95, 1.0, 1.02);
    capCrown.position.set(0, 0.022, 0);
    headGroup.add(capCrown);

    const capBrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.165, 0.014, 0.115)),
      capMat
    );
    capBrim.position.set(0, 0.032, -0.135);
    capBrim.rotation.x = 0.1;
    headGroup.add(capBrim);

    // Low ponytail peeking from back of cap
    const ponytail = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.034, 0.12, 4, 8)),
      hairMat
    );
    ponytail.position.set(0, -0.055, 0.13);
    ponytail.rotation.x = 0.25;
    headGroup.add(ponytail);

    // Over-ear headphones resting around neck
    const hpBandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.45, metalness: 0.3 })
    );
    const hpAccentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x993044, roughness: 0.4, metalness: 0.4 })
    );
    const neckBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.088, 0.012, 8, 16, Math.PI * 1.15)),
      hpBandMat
    );
    neckBand.rotation.x = Math.PI / 2 + 0.18;
    neckBand.rotation.z = -Math.PI * 0.08;
    neckBand.position.set(0, 0.475, 0.008);
    torsoGroup.add(neckBand);

    for (const side of [-1, 1]) {
      const earCup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.028, 12)),
        hpBandMat
      );
      earCup.rotation.z = Math.PI / 2;
      earCup.position.set(side * 0.095, 0.455, -0.055);
      torsoGroup.add(earCup);

      const cupTrim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.032, 10)),
        hpAccentMat
      );
      cupTrim.rotation.z = Math.PI / 2;
      cupTrim.position.set(side * 0.096, 0.455, -0.055);
      torsoGroup.add(cupTrim);
    }
  } else if (id === 'khoa') {
    // Khoa: Áo khoác gió vàng mù tạt, đeo kính, túi chéo
    const windCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.086, 0.095, 0.068, 12)),
      torsoMat
    );
    windCollar.position.set(0, 0.47, 0);
    torsoGroup.add(windCollar);

    const blackZip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.018, 0.45, 0.012)),
      darkTrimMat
    );
    blackZip.position.set(0, 0.24, -0.106);
    torsoGroup.add(blackZip);

    // Dark accent yoke stripe across upper chest
    const yokeStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.366, 0.032, 0.216)),
      darkTrimMat
    );
    yokeStripe.position.set(0, 0.36, 0);
    torsoGroup.add(yokeStripe);

    // Glasses on face
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.35, metalness: 0.4 })
    );
    const glassLensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbcd4e6,
        roughness: 0.1,
        metalness: 0.35,
        transparent: true,
        opacity: 0.48,
      })
    );
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.044, 0.028, 0.008)),
        frameMat
      );
      frame.position.set(side * 0.036, 0.012, -0.118);
      headGroup.add(frame);

      const lens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.036, 0.02, 0.01)),
        glassLensMat
      );
      lens.position.set(side * 0.036, 0.012, -0.118);
      headGroup.add(lens);

      const temple = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.006, 0.006, 0.095)),
        frameMat
      );
      temple.position.set(side * 0.064, 0.014, -0.072);
      headGroup.add(temple);
    }
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.028, 0.006, 0.008)),
      frameMat
    );
    bridge.position.set(0, 0.016, -0.119);
    headGroup.add(bridge);

    // Crossbody tool bag (diagonal strap from left shoulder to right hip + side bag)
    const bagMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.88 })
    );
    const strapFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.54, 0.016)),
      darkTrimMat
    );
    strapFront.position.set(0.02, 0.24, -0.114);
    strapFront.rotation.z = 0.52;
    torsoGroup.add(strapFront);

    const strapBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.54, 0.016)),
      darkTrimMat
    );
    strapBack.position.set(0.02, 0.24, 0.114);
    strapBack.rotation.z = 0.52;
    torsoGroup.add(strapBack);

    const crossbodyBag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.19, 0.20)),
      bagMat
    );
    crossbodyBag.position.set(0.205, 0.04, 0.02);
    crossbodyBag.rotation.z = -0.08;
    torsoGroup.add(crossbodyBag);

    const bagBuckle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.036, 0.044)),
      metalMat
    );
    bagBuckle.position.set(0.252, 0.06, 0.02);
    torsoGroup.add(bagBuckle);
  } else if (id === 'an') {
    // An: Áo len xanh dương đậm, gile đen, ống phát sáng xanh lục treo bên hông
    const vestMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.82, metalness: 0.08 })
    );
    const vestBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.376, 0.42, 0.228)),
      vestMat
    );
    vestBody.position.set(0, 0.23, 0);
    torsoGroup.add(vestBody);

    // Subtle quilted horizontal seams on black vest
    for (let i = 0; i < 3; i++) {
      const ridge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.382, 0.016, 0.234)),
        darkTrimMat
      );
      ridge.position.set(0, 0.12 + i * 0.11, 0);
      torsoGroup.add(ridge);
    }

    const vestCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.084, 0.092, 0.052, 12)),
      vestMat
    );
    vestCollar.position.set(0, 0.46, 0);
    torsoGroup.add(vestCollar);

    // Glowing green glowstick hanging on left hip (-X side)
    const glowstickGroup = new THREE.Group();
    glowstickGroup.position.set(-0.205, 0.02, -0.02);
    glowstickGroup.rotation.z = 0.18;
    torsoGroup.add(glowstickGroup);

    const clip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 8)),
      darkTrimMat
    );
    clip.position.set(0, 0.065, 0);
    glowstickGroup.add(clip);

    glowstickMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x55ff90,
        emissive: 0x22ee66,
        emissiveIntensity: 1.9,
        roughness: 0.2,
        metalness: 0.05,
      })
    );
    const stick = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.135, 10)),
      glowstickMat
    );
    glowstickGroup.add(stick);

    // Subtle green glow halo sprite + soft green local point light
    const glowSpriteMat = trackMat(
      new THREE.SpriteMaterial({
        map: getSoftGlowTexture(),
        color: 0x44ff88,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const glowSprite = new THREE.Sprite(glowSpriteMat);
    glowSprite.scale.set(0.24, 0.28, 1);
    glowstickGroup.add(glowSprite);

    glowstickLight = new THREE.PointLight(0x33ff77, 0.72, 2.8, 1.4);
    glowstickLight.position.set(-0.04, 0, -0.02);
    glowstickGroup.add(glowstickLight);
  }

  // =========================================================================
  // FLASHLIGHT ON RIGHT HAND (SpotLight + Volumetric Cone)
  // =========================================================================
  // Mounted with rotation.x = -PI/2 so its local -Z aligns with forearm -Y.
  // When rightShoulder.x + rightElbow.x = PI/2 + pitch, local -Z points directly along player aim!
  const flashlightGroup = new THREE.Group();
  flashlightGroup.position.set(0, -0.03, -0.02);
  flashlightGroup.rotation.x = -Math.PI / 2;
  rightArm.handGroup.add(flashlightGroup);

  const flMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.42, metalness: 0.7 })
  );
  const flLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xfff0cc,
      emissiveIntensity: 2.0,
      roughness: 0.12,
    })
  );

  const flBodyGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.016, 0.17, 10));
  flBodyGeo.rotateX(Math.PI / 2);
  const flBody = new THREE.Mesh(flBodyGeo, flMetalMat);
  flBody.position.set(0, 0, -0.02);
  flashlightGroup.add(flBody);

  const flHeadGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.019, 0.042, 10));
  flHeadGeo.rotateX(Math.PI / 2);
  const flHead = new THREE.Mesh(flHeadGeo, flMetalMat);
  flHead.position.set(0, 0, -0.115);
  flashlightGroup.add(flHead);

  const flLensGeo = trackGeo(new THREE.CircleGeometry(0.024, 10));
  flLensGeo.rotateY(Math.PI);
  const flLens = new THREE.Mesh(flLensGeo, flLensMat);
  flLens.position.set(0, 0, -0.137);
  flashlightGroup.add(flLens);

  const flashlightTipAnchor = new THREE.Object3D();
  flashlightTipAnchor.position.set(0, 0, -0.14);
  flashlightGroup.add(flashlightTipAnchor);

  // Remote flashlight SpotLight (no shadow map on remote players to preserve high FPS!)
  const flSpotLight = new THREE.SpotLight(0xfff1d4, 4.5, 22.5, 0.66, 0.48, 0.95);
  flSpotLight.castShadow = false;
  flSpotLight.position.set(0, 0, -0.14);
  const flTarget = new THREE.Object3D();
  flTarget.position.set(0, 0, -10);
  flashlightGroup.add(flSpotLight);
  flashlightGroup.add(flTarget);
  flSpotLight.target = flTarget;

  // Translucent volumetric beam cone
  const coneLen = 4.6;
  const coneGeo = trackGeo(new THREE.ConeGeometry(1.15, coneLen, 16, 1, true));
  coneGeo.translate(0, -coneLen / 2, 0);
  coneGeo.rotateX(Math.PI / 2);
  const flBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: getRemoteBeamTexture(),
      color: 0xfff0d0,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const flBeamMesh = new THREE.Mesh(coneGeo, flBeamMat);
  flBeamMesh.position.set(0, 0, -0.14);
  flashlightGroup.add(flBeamMesh);

  // Enable shadow casting/receiving on body meshes (skip translucent/glow sprites)
  bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj !== flBeamMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // =========================================================================
  // DOWNED PULSING RED SOS RING & BEACON
  // =========================================================================
  const sosGroup = new THREE.Group();
  sosGroup.position.set(0, 1.38, 0);
  sosGroup.visible = false;
  group.add(sosGroup);

  const sosRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2838,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sosRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.022, 8, 24)),
    sosRingMat
  );
  sosRing.rotation.x = Math.PI / 2;
  sosGroup.add(sosRing);

  const sosPulseRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4555,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const sosPulseRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.016, 8, 24)),
    sosPulseRingMat
  );
  sosPulseRing.rotation.x = Math.PI / 2;
  sosGroup.add(sosPulseRing);

  const sosTex = trackTex(createSosBadgeTexture());
  const sosSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: sosTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const sosSprite = new THREE.Sprite(sosSpriteMat);
  sosSprite.position.set(0, 0.24, 0);
  sosSprite.scale.set(0.62, 0.23, 1);
  sosGroup.add(sosSprite);

  const sosLight = new THREE.PointLight(0xff2030, 1.3, 4.5, 1.4);
  sosLight.position.set(0, 0.1, 0);
  sosGroup.add(sosLight);

  // =========================================================================
  // FLOATING SUBTLE VIETNAMESE NAME BADGE SPRITE
  // =========================================================================
  const nameTex = trackTex(createNameTagTexture(playerName || charDef.name, charDef));
  const nameSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: nameTex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    })
  );
  const nameSprite = new THREE.Sprite(nameSpriteMat);
  nameSprite.position.set(0, 1.96, 0);
  nameSprite.scale.set(0.84, 0.20, 1);
  group.add(nameSprite);

  // =========================================================================
  // ANIMATION & FLASHLIGHT STATE
  // =========================================================================
  let elapsed = 0;
  let walkCycle = 0;
  let flashlightOn = true;
  let currentBattery = 1.0;

  // Smoothed joint targets for buttery transitions
  const smooth = {
    bodyY: 0,
    torsoX: 0,
    torsoY: 0,
    neckX: 0,
    neckZ: 0,
    lHipX: 0,
    lHipZ: 0,
    lKneeX: 0,
    rHipX: 0,
    rHipZ: 0,
    rKneeX: 0,
    lShX: 0,
    lShZ: 0.08,
    lElbX: 0.15,
    rShX: Math.PI * 0.36,
    rShZ: -0.06,
    rElbX: Math.PI * 0.14,
  };

  function updateFlashlightVisuals(on, batteryRatio, isDowned) {
    const ratio = Math.max(0, Math.min(1, batteryRatio > 1 ? batteryRatio / 100 : batteryRatio));
    const flicker = on ? computeLowBatteryFlicker(elapsed, ratio) : 0;
    const dimmedFactor = isDowned ? 0.32 : 1.0;
    const power = on ? flicker * dimmedFactor : 0;

    flSpotLight.visible = power > 0.01;
    flSpotLight.intensity = 4.5 * power;
    flBeamMesh.visible = power > 0.01;
    flBeamMat.opacity = 0.14 * power;
    flLensMat.emissiveIntensity = 0.05 + 2.1 * power;
  }

  function setFlashlightOn(on, batteryRatio = 1.0) {
    flashlightOn = Boolean(on);
    currentBattery = batteryRatio;
    updateFlashlightVisuals(flashlightOn, currentBattery, false);
  }

  function getFlashlightWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    flashlightTipAnchor.getWorldPosition(target);
    return target;
  }

  function setPose(state = {}, dt = 0.016) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const anim = state.anim || 'idle';
    const pitch = Math.max(-1.1, Math.min(1.1, Number(state.pitch) || 0));
    const speed = Number(state.speed) || 0;

    if (state.flashlightOn !== undefined) {
      flashlightOn = Boolean(state.flashlightOn);
    }
    if (state.batteryRatio !== undefined) {
      currentBattery = state.batteryRatio;
    }

    // Handle hiding inside locker
    const isHiding = anim === 'hiding';
    group.visible = !isHiding;
    if (isHiding) {
      sosGroup.visible = false;
      updateFlashlightVisuals(false, currentBattery, false);
      return;
    }

    const isDowned = anim === 'downed';
    const isRun = anim === 'run';
    const isWalk = anim === 'walk';

    // Target pose variables
    let tBodyY = 0;
    let tTorsoX = 0;
    let tTorsoY = 0;
    let tNeckX = pitch * 0.72;
    let tNeckZ = 0;
    let tLHipX = 0;
    let tLHipZ = 0;
    let tLKneeX = 0;
    let tRHipX = 0;
    let tRHipZ = 0;
    let tRKneeX = 0;
    let tLShX = 0;
    let tLShZ = 0.07;
    let tLElbX = 0.14;
    let tRShX = Math.PI * 0.36 + pitch * 0.85;
    let tRShZ = -0.05;
    let tRElbX = Math.PI * 0.14;

    if (isDowned) {
      // Slumped sitting on floor holding knee/chest waiting for Revive
      const breathe = Math.sin(elapsed * 2.4);
      tBodyY = -0.74;
      tTorsoX = -0.32 + breathe * 0.035;
      tTorsoY = 0.06;
      tNeckX = -0.38 + breathe * 0.04;
      tNeckZ = Math.sin(elapsed * 1.1) * 0.09;

      // Legs bent & splayed sitting on floor
      tLHipX = 1.42;
      tLHipZ = 0.24;
      tLKneeX = -0.72;
      tRHipX = 1.32;
      tRHipZ = -0.22;
      tRKneeX = -0.42;

      // Left arm clutching chest/knee
      tLShX = 0.72;
      tLShZ = -0.36;
      tLElbX = 1.25;

      // Right arm resting weakly near thigh/floor with dimmed flashlight
      tRShX = 0.62;
      tRShZ = 0.16;
      tRElbX = 0.42;
    } else if (isRun || isWalk) {
      const freq = isRun ? 11.8 : 7.2;
      const strideMult = speed > 0.1 ? Math.min(1.25, Math.max(0.65, speed / (isRun ? 5.2 : 3.1))) : 1;
      walkCycle += delta * freq * strideMult;
      const s = Math.sin(walkCycle);
      const c = Math.cos(walkCycle);

      const hipAmp = isRun ? 0.68 : 0.40;
      const kneeAmp = isRun ? 0.88 : 0.48;
      const bobAmp = isRun ? 0.055 : 0.028;

      tBodyY = Math.abs(c) * bobAmp - bobAmp * 0.35;
      tTorsoX = isRun ? -0.17 : -0.05;
      tTorsoY = s * (isRun ? 0.11 : 0.055);

      tLHipX = s * hipAmp;
      tRHipX = -s * hipAmp;
      // Knees bend backward (-X) on swing-through phase
      tLKneeX = -Math.max(0, -c) * kneeAmp - (isRun ? 0.12 : 0.05);
      tRKneeX = -Math.max(0, c) * kneeAmp - (isRun ? 0.12 : 0.05);

      // Left arm swings opposite to left leg
      tLShX = -s * (isRun ? 0.78 : 0.44);
      tLElbX = isRun ? 0.75 + Math.max(0, -s) * 0.35 : 0.28 + Math.max(0, -s) * 0.16;

      // Right arm holds flashlight steadily aimed along pitch with gentle gait bob
      const aimBob = c * (isRun ? 0.09 : 0.04);
      tRShX = Math.PI * 0.35 + pitch * 0.85 + aimBob;
      tRElbX = Math.PI * 0.15 + (isRun ? 0.08 : 0.02);
    } else {
      // Idle breathing & alert posture
      const breathe = Math.sin(elapsed * 1.9);
      tBodyY = breathe * 0.008;
      tTorsoX = breathe * 0.015;
      tLShX = breathe * 0.03;
      tLElbX = 0.16;
      tRShX = Math.PI * 0.36 + pitch * 0.85 + breathe * 0.02;
      tRElbX = Math.PI * 0.14;
    }

    // Smooth exponential damping
    const k = 1 - Math.exp(-11 * delta);
    smooth.bodyY += (tBodyY - smooth.bodyY) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoY += (tTorsoY - smooth.torsoY) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lHipX += (tLHipX - smooth.lHipX) * k;
    smooth.lHipZ += (tLHipZ - smooth.lHipZ) * k;
    smooth.lKneeX += (tLKneeX - smooth.lKneeX) * k;
    smooth.rHipX += (tRHipX - smooth.rHipX) * k;
    smooth.rHipZ += (tRHipZ - smooth.rHipZ) * k;
    smooth.rKneeX += (tRKneeX - smooth.rKneeX) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;

    // Apply transforms
    bodyRoot.position.y = smooth.bodyY;
    torsoGroup.rotation.set(smooth.torsoX, smooth.torsoY, 0);
    neckPivot.rotation.set(smooth.neckX, 0, smooth.neckZ);

    leftLeg.hip.rotation.set(smooth.lHipX, 0, smooth.lHipZ);
    leftLeg.knee.rotation.x = smooth.lKneeX;
    rightLeg.hip.rotation.set(smooth.rHipX, 0, smooth.rHipZ);
    rightLeg.knee.rotation.x = smooth.rKneeX;

    leftArm.shoulder.rotation.set(smooth.lShX, 0, smooth.lShZ);
    leftArm.elbow.rotation.x = smooth.lElbX;
    rightArm.shoulder.rotation.set(smooth.rShX, 0, smooth.rShZ);
    rightArm.elbow.rotation.x = smooth.rElbX;

    // Downed SOS beacon animation
    sosGroup.visible = isDowned;
    if (isDowned) {
      const pulsePhase = (elapsed * 1.45) % 1;
      const pulseScale = 0.85 + pulsePhase * 1.45;
      sosPulseRing.scale.set(pulseScale, pulseScale, 1);
      sosPulseRingMat.opacity = (1 - pulsePhase) * 0.78;
      const beat = 0.65 + 0.35 * Math.sin(elapsed * 6.5);
      sosRingMat.opacity = 0.55 + 0.4 * beat;
      sosLight.intensity = 0.7 + 1.1 * beat;
      sosSprite.position.y = 0.24 + Math.sin(elapsed * 3.5) * 0.04;
    }

    // Subtle green glowstick pulse for An
    if (glowstickMat && glowstickLight) {
      const glowPulse = 0.92 + 0.08 * Math.sin(elapsed * 2.6);
      glowstickMat.emissiveIntensity = 1.85 * glowPulse;
      glowstickLight.intensity = 0.72 * glowPulse;
    }

    // Name tag height lowers smoothly when downed
    const targetNameY = isDowned ? 1.86 : 1.98;
    nameSprite.position.y += (targetNameY - nameSprite.position.y) * k;

    updateFlashlightVisuals(flashlightOn, currentBattery, isDowned);
  }

  function dispose() {
    if (group.parent) {
      group.parent.remove(group);
    }
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
    for (const tex of ownedTexs) tex.dispose();
  }

  return {
    group,
    setPose,
    setFlashlightOn,
    getFlashlightWorldPos,
    dispose,
  };
}
