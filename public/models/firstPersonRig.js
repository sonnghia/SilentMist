import * as THREE from 'three';
import { CHARACTERS, getFlashlightStats } from '../engine/constants.js';

let sharedBeamTexture = null;
let sharedGlowTexture = null;

function getVolumetricBeamTexture() {
  if (sharedBeamTexture) return sharedBeamTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Vertical gradient: bright near flashlight lens (y=0, cone tip) fading smoothly to 0 at far end (y=256)
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255, 248, 228, 0.72)');
  grad.addColorStop(0.14, 'rgba(255, 245, 220, 0.42)');
  grad.addColorStop(0.45, 'rgba(235, 240, 250, 0.16)');
  grad.addColorStop(0.78, 'rgba(210, 224, 245, 0.04)');
  grad.addColorStop(1.0, 'rgba(200, 220, 245, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  sharedBeamTexture = tex;
  return tex;
}

function getLensGlowTexture() {
  if (sharedGlowTexture) return sharedGlowTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 252, 235, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 240, 200, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 230, 180, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 220, 170, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedGlowTexture = tex;
  return tex;
}

function getCharacterPalette(characterId) {
  const char = CHARACTERS[characterId] || CHARACTERS.minh;
  const cuffColors = {
    minh: '#1f281d',
    linh: '#521520',
    khoa: '#2b2d34',
    an: '#142740',
  };
  const trimColors = {
    minh: '#5c7854',
    linh: '#8c2a3c',
    khoa: '#d6a632',
    an: '#2b5387',
  };
  return {
    sleeve: char.sleeveColor,
    cuff: cuffColors[char.id] || '#22242a',
    trim: trimColors[char.id] || char.accentColor,
    skin: char.skinColor,
  };
}

/**
 * Computes a realistic electrical low-battery flicker factor (0..1) when batteryRatio < 0.25.
 */
function computeBatteryFlicker(time, batteryRatio) {
  if (batteryRatio <= 0.001) return 0;
  if (batteryRatio >= 0.25) return 1;

  // Severity goes 0 (at 25%) -> 1 (near 0%)
  const severity = 1 - batteryRatio / 0.25;
  const baseDim = 1 - severity * 0.42;

  // Multi-frequency pseudo-chaotic flicker
  const wave1 = Math.sin(time * 27.3) * Math.sin(time * 11.7 + 1.3);
  const wave2 = Math.sin(time * 53.1 + 0.7);
  const pulse = wave1 * 0.65 + wave2 * 0.35;

  // Occasional sharp voltage dips as battery gets critical
  const threshold = 0.62 - severity * 0.42;
  if (pulse > threshold) {
    const drop = Math.min(0.92, 0.35 + severity * 0.58);
    return Math.max(0.04, baseDim * (1 - drop));
  }

  return Math.max(0.12, baseDim + pulse * 0.1 * severity);
}

/**
 * Computes eerie electromagnetic/supernatural flashlight interference (0..1)
 * when close to Chapter 5's "Thực Thể Rừng Sương" (opts.interference in 0..1).
 * Includes erratic micro-flickers and brief complete cut-outs at high interference.
 */
function computeInterferenceFactor(time, interference) {
  if (interference <= 0.01) return 1;
  const s = Math.min(1, Math.max(0, interference));

  const w1 = Math.sin(time * 43.7) * Math.sin(time * 19.3 + 0.8);
  const w2 = Math.sin(time * 71.1 + 1.9);
  const burst = Math.sin(time * 8.9) * Math.sin(time * 23.4 + 2.1);
  const chaos = w1 * 0.5 + w2 * 0.3 + burst * 0.2;

  // Brief complete cut-outs as Thực Thể Rừng Sương closes in
  const cutoutThreshold = 0.78 - s * 0.56;
  if (burst > cutoutThreshold) {
    return 0;
  }

  // Erratic voltage dips
  const dipThreshold = 0.45 - s * 0.35;
  if (chaos > dipThreshold) {
    return Math.max(0.05, 1 - s * 0.88);
  }

  return Math.max(0.18, 1 - s * 0.28 + chaos * 0.24 * s);
}

/**
 * Creates the first-person right arm + detailed 3D flashlight rig attached to the player camera.
 * Forward direction is -Z (standard Three.js camera space).
 */
export function createFirstPersonRig(camera, characterId = 'minh') {
  const group = new THREE.Group();
  group.name = 'FirstPersonRig';

  const ownedGeometries = [];
  const ownedMaterials = [];
  const trackGeo = (g) => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMaterials.push(m);
    return m;
  };

  const palette = getCharacterPalette(characterId);

  // Materials
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.sleeve,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const cuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.cuff,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.trim,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.skin,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const bodyMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1d22,
      roughness: 0.42,
      metalness: 0.75,
    })
  );
  const gripRubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101216,
      roughness: 0.92,
      metalness: 0.1,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b94a0,
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  const switchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x992626,
      roughness: 0.55,
      metalness: 0.15,
    })
  );
  const lensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xfff1cc,
      emissiveIntensity: 2.2,
      roughness: 0.1,
      metalness: 0.05,
    })
  );

  // Pivot for arm + flashlight animations (bob, sway, toggle recoil)
  const rigPivot = new THREE.Group();
  const baseRigPos = new THREE.Vector3(0.27, -0.24, -0.42);
  const baseRigRot = new THREE.Euler(0.03, 0.11, -0.04);
  rigPivot.position.copy(baseRigPos);
  rigPivot.rotation.copy(baseRigRot);
  group.add(rigPivot);

  // --- Detailed 3D Flashlight (aligned along -Z, lens facing -Z) ---
  const flashlightGroup = new THREE.Group();
  rigPivot.add(flashlightGroup);

  // Main aluminum handle barrel
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.021, 0.02, 0.21, 14));
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, bodyMetalMat);
  barrel.position.set(0, 0, 0.01);
  flashlightGroup.add(barrel);

  // Knurled rubber grip collar
  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.0228, 0.0228, 0.095, 14));
  gripGeo.rotateX(Math.PI / 2);
  const grip = new THREE.Mesh(gripGeo, gripRubberMat);
  grip.position.set(0, 0, 0.02);
  flashlightGroup.add(grip);

  // Tail cap with subtle ridge
  const tailGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.019, 0.028, 12));
  tailGeo.rotateX(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, bodyMetalMat);
  tail.position.set(0, 0, 0.12);
  flashlightGroup.add(tail);

  // Flared head neck
  const flareGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.022, 0.048, 16));
  flareGeo.rotateX(Math.PI / 2);
  const flare = new THREE.Mesh(flareGeo, bodyMetalMat);
  flare.position.set(0, 0, -0.108);
  flashlightGroup.add(flare);

  // Front bezel rim
  const bezelGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.035, 0.022, 16));
  bezelGeo.rotateX(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeo, chromeMat);
  bezel.position.set(0, 0, -0.138);
  flashlightGroup.add(bezel);

  // Recessed glowing glass lens
  const lensGeo = trackGeo(new THREE.CircleGeometry(0.031, 16));
  lensGeo.rotateY(Math.PI); // face -Z
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  lensMesh.position.set(0, 0, -0.147);
  flashlightGroup.add(lensMesh);

  // Side red power button
  const btnGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.01, 0.018));
  const btnMesh = new THREE.Mesh(btnGeo, switchMat);
  btnMesh.position.set(0, 0.023, -0.055);
  flashlightGroup.add(btnMesh);

  // Subtle lens flare/halo sprite
  const glowTex = getLensGlowTexture();
  const lensHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff2d2,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const lensHalo = new THREE.Sprite(lensHaloMat);
  lensHalo.position.set(0, 0, -0.155);
  lensHalo.scale.set(0.14, 0.14, 1);
  flashlightGroup.add(lensHalo);

  // --- Volumetric Light Beam Cone ---
  // Cone tip at origin (0,0,0), opening outward along -Z
  const beamLength = 5.4;
  const beamRadius = 1.38;
  const beamGeo = trackGeo(new THREE.ConeGeometry(beamRadius, beamLength, 20, 1, true));
  // Default ConeGeometry has tip at +height/2 and base at -height/2 along Y.
  // Translate so tip is at Y=0 and base is at Y=-beamLength, then rotate X +90deg so base extends along -Z!
  beamGeo.translate(0, -beamLength / 2, 0);
  beamGeo.rotateX(Math.PI / 2);

  const beamTex = getVolumetricBeamTexture();
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xfff2d8,
      transparent: true,
      opacity: 0.095,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 0, -0.148);
  flashlightGroup.add(beamMesh);

  // --- Right Hand gripping the flashlight ---
  const handGroup = new THREE.Group();
  rigPivot.add(handGroup);

  // Palm cradling underside/right of barrel
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.052, 0.088));
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0.024, -0.018, 0.028);
  palm.rotation.z = -0.18;
  handGroup.add(palm);

  // 4 curled fingers wrapping over the left/top of grip
  const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.036, 4, 6));
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(fingerGeo, skinMat);
    f.position.set(-0.014, -0.014 + (i === 0 ? 0.004 : 0), -0.008 + i * 0.02);
    f.rotation.z = Math.PI * 0.42;
    f.rotation.y = 0.14;
    handGroup.add(f);
  }

  // Thumb resting along top-left near the power switch
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.034, 4, 6));
  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.set(-0.012, 0.021, -0.016);
  thumb.rotation.x = Math.PI * 0.46;
  thumb.rotation.z = -0.35;
  handGroup.add(thumb);

  // Wrist connecting hand to forearm
  const wristGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.075, 10));
  wristGeo.rotateX(Math.PI / 2);
  const wrist = new THREE.Mesh(wristGeo, skinMat);
  wrist.position.set(0.036, -0.032, 0.095);
  wrist.rotation.set(-0.18, -0.14, 0);
  handGroup.add(wrist);

  // Dark wristwatch band on wrist for grounded human detail
  const watchBandGeo = trackGeo(new THREE.CylinderGeometry(0.0335, 0.0335, 0.018, 12));
  watchBandGeo.rotateX(Math.PI / 2);
  const watchBand = new THREE.Mesh(watchBandGeo, gripRubberMat);
  watchBand.position.set(0.04, -0.036, 0.112);
  watchBand.rotation.set(-0.18, -0.14, 0);
  handGroup.add(watchBand);

  // --- Character Forearm Sleeve ---
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.039, 0.042, 0.042, 12));
  cuffGeo.rotateX(Math.PI / 2);
  const cuff = new THREE.Mesh(cuffGeo, cuffMat);
  cuff.position.set(0.048, -0.046, 0.148);
  cuff.rotation.set(-0.22, -0.18, 0);
  handGroup.add(cuff);

  // Subtle jacket/sweater accent stripe near cuff
  const trimRingGeo = trackGeo(new THREE.CylinderGeometry(0.0445, 0.045, 0.014, 12));
  trimRingGeo.rotateX(Math.PI / 2);
  const trimRing = new THREE.Mesh(trimRingGeo, trimMat);
  trimRing.position.set(0.056, -0.056, 0.175);
  trimRing.rotation.set(-0.22, -0.18, 0);
  handGroup.add(trimRing);

  // Main forearm sleeve extending back toward off-screen right elbow
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.058, 0.34, 12));
  sleeveGeo.rotateX(Math.PI / 2);
  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.position.set(0.095, -0.11, 0.33);
  sleeve.rotation.set(-0.28, -0.22, 0);
  handGroup.add(sleeve);

  // Disable shadow casting & frustum culling on viewmodel meshes so they never glitch or block the beam
  rigPivot.traverse((obj) => {
    if (obj.isMesh || obj.isSprite) {
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.frustumCulled = false;
    }
  });

  // --- Real Shadow-Casting SpotLight ---
  const defaultStats = getFlashlightStats(1);
  const spotLight = new THREE.SpotLight(
    0xfff5df,
    defaultStats.intensity,
    defaultStats.distance,
    defaultStats.angle,
    0.28, // lower penumbra for a brighter, wider crisp beam
    0.55 // lower decay so intensity illuminates 48..78m cleanly
  );
  spotLight.castShadow = true;
  spotLight.shadow.mapSize.set(1024, 1024);
  spotLight.shadow.camera.near = 0.22;
  spotLight.shadow.camera.far = 56;
  spotLight.shadow.bias = -0.0005;
  spotLight.shadow.normalBias = 0.025;
  spotLight.shadow.radius = 3;

  // Position near lens in camera space; aim straight down center crosshair
  spotLight.position.set(0.18, -0.15, -0.45);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, -0.01, -12.0);
  group.add(spotLight);
  group.add(spotTarget);
  spotLight.target = spotTarget;

  if (camera && typeof camera.add === 'function') {
    camera.add(group);
  }

  // Animation state
  let elapsed = 0;
  let bobPhase = 0;
  let smoothBobX = 0;
  let smoothBobY = 0;
  let smoothSwayX = 0;
  let smoothSwayY = 0;
  let prevOn = true;
  let toggleDip = 0;
  let hideBlend = 0; // 0 = visible, 1 = lowered/hidden
  let smoothFlare = 0;

  function setCharacter(newCharacterId) {
    const p = getCharacterPalette(newCharacterId);
    sleeveMat.color.set(p.sleeve);
    cuffMat.color.set(p.cuff);
    trimMat.color.set(p.trim);
    skinMat.color.set(p.skin);
  }

  function update(dt = 0.016, opts = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    // Flexible option parsing so callers can pass either shorthand or full fields
    const isOn =
      opts.flashlightOn !== undefined
        ? Boolean(opts.flashlightOn)
        : opts.on !== undefined
          ? Boolean(opts.on)
          : true;

    let batteryRatio = 1.0;
    if (opts.batteryRatio !== undefined) {
      batteryRatio = opts.batteryRatio;
    } else if (opts.battery !== undefined) {
      batteryRatio = opts.battery > 1 ? opts.battery / 100 : opts.battery;
    }
    batteryRatio = Math.max(0, Math.min(1, batteryRatio));

    const stats = getFlashlightStats(opts.flashlightLevel || 1);
    const baseDistance = opts.distance !== undefined ? opts.distance : stats.distance;
    const baseAngle = opts.angle !== undefined ? opts.angle : stats.angle;
    const baseIntensity = opts.intensity !== undefined ? opts.intensity : stats.intensity;

    const isHidden = Boolean(opts.hidden) || opts.visible === false;
    const isRunning = Boolean(opts.isRunning || opts.running);
    const speedNum = typeof opts.speed === 'number' ? opts.speed : 0;
    const isMoving =
      opts.isMoving !== undefined ? Boolean(opts.isMoving) : speedNum > 0.2;

    const rawSwayX = opts.swayX ?? opts.mouseDeltaX ?? 0;
    const rawSwayY = opts.swayY ?? opts.mouseDeltaY ?? 0;
    const interference = Math.max(0, Math.min(1, Number(opts.interference) || 0));

    // Beam flare when shining at the monster's face
    let targetFlare = 0;
    if (typeof opts.stunProgress === 'number' && opts.stunProgress > 0) {
      targetFlare = Math.min(1, 0.35 + opts.stunProgress * 0.65);
    } else if (opts.shiningMonster || opts.isStunning) {
      targetFlare = 0.85;
    }

    // Trigger subtle mechanical dip when toggling flashlight switch
    if (isOn !== prevOn) {
      toggleDip = 1.0;
      prevOn = isOn;
    }
    toggleDip = Math.max(0, toggleDip - delta * 6.5);

    const damp = 1 - Math.exp(-10 * delta);
    smoothFlare += (targetFlare - smoothFlare) * (1 - Math.exp(-8 * delta));
    hideBlend += ((isHidden ? 1 : 0) - hideBlend) * (1 - Math.exp(-9 * delta));

    // Smooth headbob
    if (isMoving && !isHidden) {
      const freq = isRunning ? 12.2 : 7.8;
      const ampX = isRunning ? 0.022 : 0.011;
      const ampY = isRunning ? 0.024 : 0.011;
      bobPhase += delta * freq;
      const targetBobX = Math.sin(bobPhase) * ampX;
      const targetBobY = Math.abs(Math.cos(bobPhase)) * ampY - ampY * 0.5;
      smoothBobX += (targetBobX - smoothBobX) * damp;
      smoothBobY += (targetBobY - smoothBobY) * damp;
    } else {
      // Gentle idle breathing motion
      const idleX = Math.sin(elapsed * 1.35) * 0.0028;
      const idleY = Math.sin(elapsed * 2.1) * 0.0038;
      smoothBobX += (idleX - smoothBobX) * (1 - Math.exp(-5 * delta));
      smoothBobY += (idleY - smoothBobY) * (1 - Math.exp(-5 * delta));
    }

    // Mouse look inertia sway (clamped so fast flicks don't push arm off screen)
    const clampedSwayX = Math.max(-0.045, Math.min(0.045, -rawSwayX * 0.0016));
    const clampedSwayY = Math.max(-0.035, Math.min(0.035, rawSwayY * 0.0016));
    smoothSwayX += (clampedSwayX - smoothSwayX) * (1 - Math.exp(-9 * delta));
    smoothSwayY += (clampedSwayY - smoothSwayY) * (1 - Math.exp(-9 * delta));

    // High-frequency tension micro-tremor when shining at monster's face or under supernatural interference
    const shakeStrength = Math.max(smoothFlare, interference * 0.75);
    const flareJitterX =
      shakeStrength > 0.05 ? Math.sin(elapsed * 44) * 0.0024 * shakeStrength : 0;
    const flareJitterY =
      shakeStrength > 0.05 ? Math.cos(elapsed * 39) * 0.002 * shakeStrength : 0;

    // Apply transform to rigPivot
    rigPivot.position.set(
      baseRigPos.x + smoothBobX + smoothSwayX + flareJitterX,
      baseRigPos.y + smoothBobY + smoothSwayY - toggleDip * 0.025 - hideBlend * 0.34 + flareJitterY,
      baseRigPos.z + (isRunning ? -0.018 : 0) + toggleDip * 0.012
    );
    rigPivot.rotation.set(
      baseRigRot.x + smoothSwayY * 1.6 - toggleDip * 0.14 - hideBlend * 0.65 + (isRunning ? -0.06 : 0),
      baseRigRot.y + smoothSwayX * 1.8,
      baseRigRot.z - smoothBobX * 2.2 + smoothSwayX * 1.2
    );
    rigPivot.visible = hideBlend < 0.96;

    // SpotLight & beam power (combines low-battery flicker + supernatural interference from Thực Thể Rừng Sương)
    const flicker = isOn && !isHidden ? computeBatteryFlicker(elapsed, batteryRatio) : 0;
    const interferenceFactor =
      isOn && !isHidden ? computeInterferenceFactor(elapsed, interference) : 1;
    const power = isOn && !isHidden ? flicker * interferenceFactor : 0;

    // Beam flare pulse when stunning monster
    const flarePulse =
      smoothFlare > 0.02
        ? 1 + smoothFlare * (0.48 + 0.16 * Math.sin(elapsed * 26))
        : 1;

    spotLight.visible = power > 0.01;
    spotLight.intensity = baseIntensity * power * flarePulse;
    spotLight.distance = baseDistance * (1 + smoothFlare * 0.15) * (1 - interference * 0.22);
    spotLight.angle = baseAngle * (1 - smoothFlare * 0.08);

    // Subtle color shift: intense white during monster stun flare, cold eerie tint under mist interference, warm when battery dying
    if (interference > 0.15 && smoothFlare <= 0.05) {
      spotLight.color.setRGB(
        1.0 - interference * 0.12,
        0.95 - interference * 0.18,
        0.88 + interference * 0.12
      );
    } else if (smoothFlare > 0.05) {
      spotLight.color.setRGB(
        1.0,
        0.96 + smoothFlare * 0.04,
        0.86 + smoothFlare * 0.14
      );
    } else if (batteryRatio < 0.25) {
      const lowT = 1 - batteryRatio / 0.25;
      spotLight.color.setRGB(1.0, 0.94 - lowT * 0.12, 0.84 - lowT * 0.2);
    } else {
      spotLight.color.setHex(0xfff3d8);
    }

    // Subtle hand-tracked target movement so the beam feels physical without losing aim accuracy
    spotTarget.position.set(
      (smoothBobX + smoothSwayX) * 6.5,
      -0.01 + (smoothBobY + smoothSwayY) * 6.5,
      -12.0
    );

    // Lens glow & volumetric beam cone
    lensMat.emissiveIntensity = 0.05 + 2.4 * power * flarePulse;
    lensHalo.visible = power > 0.02;
    lensHaloMat.opacity = (0.34 + smoothFlare * 0.35) * power;
    const haloScale = 0.13 + smoothFlare * 0.11;
    lensHalo.scale.set(haloScale, haloScale, 1);

    beamMesh.visible = power > 0.02;
    beamMat.opacity = (0.085 + smoothFlare * 0.095) * power;
    const beamWidthScale = (baseAngle / 0.48) * (1 + smoothFlare * 0.08);
    beamMesh.scale.set(beamWidthScale, beamWidthScale, 1 + smoothFlare * 0.18);
  }

  function dispose() {
    if (group.parent) {
      group.parent.remove(group);
    }
    for (const geo of ownedGeometries) {
      geo.dispose();
    }
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
  }

  return {
    group,
    spotLight,
    beamMesh,
    update,
    setCharacter,
    dispose,
  };
}
