import * as THREE from 'three';
import { createSnatcherModel } from './snatcherModel.js';

let sharedEyeHaloTexture = null;
let sharedRedBeamTexture = null;
let sharedDarkSmokeTexture = null;

function getEyeHaloTexture() {
  if (sharedEyeHaloTexture) return sharedEyeHaloTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(225, 240, 255, 0.45)');
  grad.addColorStop(0.65, 'rgba(180, 210, 255, 0.12)');
  grad.addColorStop(1.0, 'rgba(150, 180, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedEyeHaloTexture = tex;
  return tex;
}

function getRedBeamTexture() {
  if (sharedRedBeamTexture) return sharedRedBeamTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 45, 45, 0.78)');
  grad.addColorStop(0.25, 'rgba(230, 25, 25, 0.35)');
  grad.addColorStop(0.7, 'rgba(160, 12, 18, 0.08)');
  grad.addColorStop(1.0, 'rgba(120, 8, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedRedBeamTexture = tex;
  return tex;
}

function getDarkSmokeTexture() {
  if (sharedDarkSmokeTexture) return sharedDarkSmokeTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(8, 8, 14, 0.92)');
  grad.addColorStop(0.45, 'rgba(12, 10, 18, 0.55)');
  grad.addColorStop(0.8, 'rgba(18, 14, 24, 0.16)');
  grad.addColorStop(1.0, 'rgba(10, 10, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedDarkSmokeTexture = tex;
  return tex;
}

function getShadowChapterTheme(chapter) {
  const ch = Math.max(1, Math.min(5, Math.floor(chapter) || 1));
  const themes = {
    1: {
      bodyColor: 0x050507,
      ribColor: 0x0b0c10,
      eyeColor: 0xf0f6ff,
      eyeEmissive: 0xdceeff,
      wispColor: 0x090a0e,
      wispOpacity: 0.28,
      heightScale: 1.0,
      twitchRate: 1.0,
    },
    4: {
      // Viện Dưỡng Lão Bị Nguyền: dark crimson-ash undertones, pale feverish eyes
      bodyColor: 0x080405,
      ribColor: 0x160b0c,
      eyeColor: 0xfff3eb,
      eyeEmissive: 0xffd8c8,
      wispColor: 0x18090a,
      wispOpacity: 0.32,
      heightScale: 1.01,
      twitchRate: 1.4,
    },
    5: {
      // Căn Nguyên Sương Mù: deeper abyssal void, intense white eyes, taller shadow crown
      bodyColor: 0x030306,
      ribColor: 0x0d0c18,
      eyeColor: 0xffffff,
      eyeEmissive: 0xe8ecff,
      wispColor: 0x141226,
      wispOpacity: 0.40,
      heightScale: 1.025,
      twitchRate: 1.5,
    },
  };
  return themes[ch] || themes[1];
}

// ============================================================================
// CHAPTER 1 (and 4-5): "Bóng Đen Hành Lang" — 2.60m tall shadow entity
// ============================================================================
function createShadowMonster(chapter = 1) {
  const theme = getShadowChapterTheme(chapter);

  const group = new THREE.Group();
  group.name = `Monster_BongDen_Ch${chapter}`;

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  const shadowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.bodyColor,
      roughness: 0.94,
      metalness: 0.04,
    })
  );
  const ribShadowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.ribColor,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.eyeColor,
      emissive: theme.eyeEmissive,
      emissiveIntensity: 2.3,
      roughness: 0.1,
      metalness: 0.0,
    })
  );
  const wispMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: theme.wispColor,
      transparent: true,
      opacity: theme.wispOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(theme.heightScale);
  group.add(bodyRoot);

  // Pelvis at y = 1.38
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 1.38, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.15, 0.17)),
    shadowMat
  );
  pelvisGroup.add(pelvisMesh);

  // Long Gaunt Legs (Hip 1.38 -> Knee 0.68 -> Ankle 0.04)
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.60, 5, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.56, 5, 8));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.06, 0.25));

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.02, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(thighGeo, shadowMat);
    thigh.position.set(0, -0.34, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.68, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, shadowMat);
    shin.position.set(0, -0.32, 0);
    knee.add(shin);

    const foot = new THREE.Mesh(footGeo, shadowMat);
    foot.position.set(0, -0.65, 0.06);
    knee.add(foot);

    return { hip, knee };
  }

  const rightLeg = buildLeg(-1);
  const leftLeg = buildLeg(1);

  // Gaunt Hunched Torso (y = 1.40 to 2.16)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.04, 0);
  pelvisGroup.add(torsoGroup);

  const waistMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.095, 0.34, 10)),
    shadowMat
  );
  waistMesh.scale.set(1.05, 1.0, 0.72);
  waistMesh.position.set(0, 0.17, 0);
  torsoGroup.add(waistMesh);

  const chestMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.125, 0.42, 10)),
    shadowMat
  );
  chestMesh.scale.set(1.12, 1.0, 0.78);
  chestMesh.position.set(0, 0.52, 0.02);
  torsoGroup.add(chestMesh);

  // Pale bone-charred rib/teeth/blood materials for terrifying close-up detail
  const boneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8cdb8,
      emissive: 0x261414,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.1,
    })
  );
  const bloodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4a0408,
      emissive: 0x2b0205,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.18,
    })
  );
  const socketMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );

  // Exposed protruding ribcage (6 sharp gaunt ribs)
  const ribGeo = trackGeo(new THREE.TorusGeometry(0.155, 0.014, 6, 14, Math.PI * 1.48));
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(ribGeo, boneMat);
    rib.position.set(0, 0.26 + i * 0.068, 0.028);
    rib.rotation.x = Math.PI / 2 + 0.16;
    rib.rotation.z = -Math.PI * 0.24;
    const s = 0.78 + i * 0.085;
    rib.scale.set(s * 1.22, s * 0.84, 1);
    torsoGroup.add(rib);
  }

  // Dark crimson/black blood streaks dripping down chest
  const streakGeo = trackGeo(new THREE.PlaneGeometry(0.032, 0.36));
  for (let b = 0; b < 4; b++) {
    const streak = new THREE.Mesh(streakGeo, bloodMat);
    streak.position.set((b - 1.5) * 0.058, 0.46 - (b % 2) * 0.06, 0.168);
    streak.rotation.z = (b - 1.5) * 0.06;
    torsoGroup.add(streak);
  }

  // Jagged protruding dorsal spine vertebrae along back
  const spineGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.11, 5));
  spineGeo.rotateX(-Math.PI * 0.48);
  for (let i = 0; i < 9; i++) {
    const vertebra = new THREE.Mesh(spineGeo, boneMat);
    vertebra.position.set(0, 0.14 + i * 0.074, -0.12 - Math.sin((i / 8) * Math.PI) * 0.055);
    torsoGroup.add(vertebra);
  }

  const clavicle = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.052, 0.54, 5, 10)),
    shadowMat
  );
  clavicle.rotation.z = Math.PI / 2;
  clavicle.position.set(0, 0.71, 0.02);
  torsoGroup.add(clavicle);

  // Elongated Broken-Angle Twisted Neck & Horrifying Gaping-Jaw Head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.73, 0.03);
  torsoGroup.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.052, 0.25, 8)),
    shadowMat
  );
  neckMesh.position.set(0, 0.11, 0.025);
  neckMesh.rotation.x = 0.24;
  neckMesh.rotation.z = 0.22; // unnatural snapped-angle neck
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0.035, 0.34, 0.055);
  neckPivot.add(headPivot);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.148, 16, 14));
  const posAttr = headGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const z = posAttr.getZ(i);
    if (z > 0.04) {
      posAttr.setZ(i, 0.04 + (z - 0.04) * 0.62);
    }
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, shadowMat);
  headMesh.name = 'MonsterHead';
  headMesh.scale.set(0.84, 1.24, 0.94);
  headPivot.add(headMesh);

  // Deep sunken black eye sockets with 2 tiny piercing cold-white pinpoint pupils!
  const socketGeo = trackGeo(new THREE.SphereGeometry(0.034, 10, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.0085, 8, 6));
  const haloTex = getEyeHaloTexture();
  const eyeHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: theme.eyeColor,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const eyeHalos = [];
  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.position.set(side * 0.048, 0.032, 0.095);
    socket.scale.set(1.15, 1.25, 0.52);
    headPivot.add(socket);

    const pupil = new THREE.Mesh(pupilGeo, eyeMat);
    pupil.position.set(side * 0.048, 0.032, 0.114);
    headPivot.add(pupil);

    const halo = new THREE.Sprite(eyeHaloMat);
    halo.position.set(side * 0.048, 0.032, 0.122);
    halo.scale.set(0.075, 0.075, 1);
    headPivot.add(halo);
    eyeHalos.push(halo);
  }

  // Dark gaping mouth interior + upper jagged fangs
  const mouthCavity = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.068, 10, 8)),
    socketMat
  );
  mouthCavity.position.set(0, -0.072, 0.075);
  mouthCavity.scale.set(1.05, 1.35, 0.72);
  headPivot.add(mouthCavity);

  const fangGeo = trackGeo(new THREE.ConeGeometry(0.0085, 0.046, 5));
  for (let t = 0; t < 7; t++) {
    const ang = ((t - 3) / 3) * 0.85;
    const fang = new THREE.Mesh(fangGeo, toothMat);
    fang.rotation.x = Math.PI; // pointing down
    fang.position.set(Math.sin(ang) * 0.062, -0.045, 0.072 + Math.cos(ang) * 0.048);
    fang.scale.y = t % 2 === 0 ? 1.15 : 0.82;
    headPivot.add(fang);
  }

  // Unhinged articulated Lower Jaw (drops wide open & roars during chase & jumpscare!)
  const lowerJawPivot = new THREE.Group();
  lowerJawPivot.position.set(0, -0.075, 0.03);
  headPivot.add(lowerJawPivot);

  const jawMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.078, 0.042, 0.135, 10)),
    shadowMat
  );
  jawMesh.scale.set(0.92, 1, 0.88);
  jawMesh.position.set(0, -0.055, 0.042);
  lowerJawPivot.add(jawMesh);

  for (let t = 0; t < 7; t++) {
    const ang = ((t - 3) / 3) * 0.82;
    const fang = new THREE.Mesh(fangGeo, toothMat);
    fang.position.set(Math.sin(ang) * 0.056, -0.005, 0.044 + Math.cos(ang) * 0.044);
    fang.scale.y = t % 2 === 1 ? 1.18 : 0.8;
    lowerJawPivot.add(fang);
  }

  // Blood dripping from chin
  const chinBlood = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.075, 0.14)), bloodMat);
  chinBlood.position.set(0, -0.12, 0.088);
  lowerJawPivot.add(chinBlood);

  const eyeLight = new THREE.PointLight(theme.eyeEmissive, 0.55, 3.8, 1.5);
  eyeLight.position.set(0, 0.02, 0.22);
  headPivot.add(eyeLight);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.015, 0.118);
  headPivot.add(eyeAnchor);

  // Extra-Long Arms Reaching Past Knees + Elongated Slender Fingers
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.64, 5, 8));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.034, 0.68, 5, 8));
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.11, 0.032));
  const fingerGeo = trackGeo(new THREE.ConeGeometry(0.0085, 0.23, 5));
  fingerGeo.rotateX(Math.PI);

  function buildLongArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.305, 0.68, 0.02);
    torsoGroup.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, shadowMat);
    upperArm.position.set(0, -0.36, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.72, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, shadowMat);
    forearm.position.set(0, -0.38, 0);
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.76, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(palmGeo, shadowMat);
    palm.position.set(0, -0.045, 0);
    hand.add(palm);

    const fingers = [];
    for (let i = 0; i < 5; i++) {
      const fPivot = new THREE.Group();
      const spread = (i - 2) * 0.017;
      const isThumb = i === 0;
      fPivot.position.set(
        isThumb ? -side * 0.038 : spread,
        isThumb ? -0.04 : -0.095,
        isThumb ? 0.016 : 0.004
      );
      fPivot.rotation.z = isThumb ? -side * 0.45 : (i - 2) * 0.09;
      fPivot.rotation.x = -0.18;

      const fMesh = new THREE.Mesh(fingerGeo, boneMat);
      const lenScale = i === 2 ? 1.28 : i === 0 ? 0.85 : 1.06;
      fMesh.scale.set(1, lenScale, 1);
      fMesh.position.set(0, -0.11 * lenScale, 0);
      // Curved sharp bony claw tip
      const clawTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.0055, 0.09, 4)), toothMat);
      clawTip.rotation.x = Math.PI + 0.58;
      clawTip.position.set(0, -0.22 * lenScale, 0.022);
      fPivot.add(fMesh, clawTip);
      hand.add(fPivot);
      fingers.push(fPivot);
    }

    return { shoulder, elbow, hand, fingers };
  }

  const rightArm = buildLongArm(-1);
  const leftArm = buildLongArm(1);

  // Subtle Eerie Floating Shadow Tendrils
  const wispCount = chapter >= 5 ? 7 : 5;
  const wisps = [];
  const wispGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.78, 1, 3));
  for (let i = 0; i < wispCount; i++) {
    const wisp = new THREE.Mesh(wispGeo, wispMat);
    const angle = (i / wispCount) * Math.PI * 2;
    const radius = 0.28 + (i % 2) * 0.08;
    wisp.position.set(
      Math.cos(angle) * radius,
      0.32 + (i % 3) * 0.16,
      Math.sin(angle) * radius * 0.75 - 0.04
    );
    wisp.rotation.y = angle + Math.PI / 2;
    torsoGroup.add(wisp);
    wisps.push({ mesh: wisp, angle, radius, phase: i * 1.37 });
  }

  bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material !== wispMat && obj.material !== eyeMat) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let elapsed = 0;
  let stridePhase = 0;

  const smooth = {
    bodyY: 0,
    bodyZ: 0,
    torsoX: 0.10,
    torsoY: 0,
    torsoZ: 0,
    neckX: -0.06,
    neckY: 0,
    neckZ: 0,
    lHipX: 0,
    lKneeX: 0.08,
    rHipX: 0,
    rKneeX: 0.08,
    lShX: -0.06,
    lShY: 0,
    lShZ: 0.09,
    lElbX: -0.14,
    rShX: -0.06,
    rShY: 0,
    rShZ: -0.09,
    rElbX: -0.14,
    fingerCurl: -0.22,
  };

  function eyeWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    eyeAnchor.getWorldPosition(target);
    return target;
  }

  function update(dt = 0.016, monsterState = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const state = (monsterState && monsterState.state) || 'patrol';
    const speed = Number(monsterState && monsterState.speed) || 0;
    const stunProgress = Math.max(
      0,
      Math.min(1, Number(monsterState && monsterState.stunProgress) || 0)
    );

    let tBodyY = 0;
    let tBodyZ = 0;
    let tTorsoX = 0.10;
    let tTorsoY = 0;
    let tTorsoZ = 0;
    let tNeckX = -0.06;
    let tNeckY = 0;
    let tNeckZ = 0;
    let tLHipX = 0;
    let tLKneeX = 0.08;
    let tRHipX = 0;
    let tRKneeX = 0.08;
    let tLShX = -0.05;
    let tLShY = 0;
    let tLShZ = 0.08;
    let tLElbX = -0.15;
    let tRShX = -0.05;
    let tRShY = 0;
    let tRShZ = -0.08;
    let tRElbX = -0.15;
    let tFingerCurl = -0.22;

    let eyeGlowIntensity = 2.3;
    let eyeHaloOpacity = 0.52;
    let eyeHaloScale = 0.11;
    let trembleAmp = 0;

    // Continuous eerie broken-neck twitching & gaping jaw roar animation!
    const twitchPulse = Math.sin(elapsed * 29.0) * Math.sin(elapsed * 11.3);
    const violentTwitch = twitchPulse > 0.62 ? (twitchPulse - 0.62) * 1.15 : 0;
    const jawTarget =
      state === 'jumpscare'
        ? 0.78 + Math.sin(elapsed * 32) * 0.12
        : state === 'chase'
          ? 0.48 + Math.sin(elapsed * 12) * 0.08
          : 0.22 + violentTwitch * 0.25;
    lowerJawPivot.rotation.x += (jawTarget - lowerJawPivot.rotation.x) * Math.min(1, delta * 14);
    headPivot.rotation.z = 0.26 + Math.sin(elapsed * 3.1) * 0.08 + violentTwitch * 0.48;
    headPivot.rotation.y = Math.cos(elapsed * 17.5) * violentTwitch * 0.32;

    if (state === 'stunned') {
      trembleAmp = 1.0;
      tBodyY = -0.08;
      tBodyZ = -0.12;
      tTorsoX = -0.12;
      tTorsoZ = Math.sin(elapsed * 22) * 0.05;

      tNeckX = 0.24;
      tNeckY = Math.sin(elapsed * 28) * 0.14;
      tNeckZ = Math.cos(elapsed * 24) * 0.12;

      tLHipX = -0.22;
      tLKneeX = 0.36;
      tRHipX = 0.14;
      tRKneeX = 0.24;

      tLShX = -1.06 + Math.sin(elapsed * 32) * 0.06;
      tLShY = 0.32;
      tLShZ = -0.26;
      tLElbX = -1.82 + Math.cos(elapsed * 35) * 0.07;

      tRShX = -1.02 + Math.cos(elapsed * 30) * 0.06;
      tRShY = -0.32;
      tRShZ = 0.26;
      tRElbX = -1.86 + Math.sin(elapsed * 33) * 0.07;

      tFingerCurl = -0.38;

      const flicker = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 31));
      eyeGlowIntensity = 0.65 * flicker;
      eyeHaloOpacity = 0.22 * flicker;
      eyeHaloScale = 0.08;
    } else if (state === 'retreat') {
      const freq = 10.5;
      stridePhase += delta * freq;
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = -0.10 + Math.abs(c) * 0.07;
      tTorsoX = 0.22;
      tTorsoY = s * 0.16;
      tNeckX = 0.22;
      tNeckZ = -0.18;

      tLHipX = -s * 0.62;
      tRHipX = s * 0.62;
      tLKneeX = Math.max(0, c) * 0.85 + 0.15;
      tRKneeX = Math.max(0, -c) * 0.85 + 0.15;

      tLShX = -1.04;
      tLShY = 0.28;
      tLShZ = -0.22;
      tLElbX = -1.78;

      tRShX = 0.35 + s * 0.35;
      tRShZ = -0.28;
      tRElbX = -0.45;
      tFingerCurl = -0.42;

      trembleAmp = 0.35;
      eyeGlowIntensity = 0.9;
      eyeHaloOpacity = 0.28;
    } else if (state === 'jumpscare') {
      trembleAmp = 0.75;
      const lungePulse = Math.sin(elapsed * 22);
      tBodyY = -0.05;
      tBodyZ = 0.24;
      tTorsoX = 0.24;
      tNeckX = -0.18;
      tNeckZ = Math.sin(elapsed * 34) * 0.14;

      tLShX = -1.68 + lungePulse * 0.12;
      tLShY = -0.18;
      tLShZ = 0.44;
      tLElbX = -0.58;

      tRShX = -1.68 - lungePulse * 0.12;
      tRShY = 0.18;
      tRShZ = -0.44;
      tRElbX = -0.58;

      tFingerCurl = 0.18;

      eyeGlowIntensity = 4.6 + Math.sin(elapsed * 45) * 0.8;
      eyeHaloOpacity = 0.92;
      eyeHaloScale = 0.22;
    } else if (state === 'chase') {
      const speedFactor = speed > 0.2 ? Math.max(0.75, Math.min(1.5, speed / 3.8)) : 1.0;
      stridePhase += delta * 9.8 * speedFactor;
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = -0.14 + Math.abs(c) * 0.095;
      tTorsoX = 0.38;
      tTorsoY = s * 0.18;
      tTorsoZ = -s * 0.06;

      tNeckX = -0.34;
      tNeckZ = Math.sin(elapsed * 8.5 * theme.twitchRate) * 0.06;

      tLHipX = -s * 0.68;
      tRHipX = s * 0.68;
      tLKneeX = Math.max(0, c) * 0.92 + 0.20;
      tRKneeX = Math.max(0, -c) * 0.92 + 0.20;

      tLShX = -0.82 + s * 0.55;
      tLShZ = 0.18;
      tLElbX = -0.52 - Math.max(0, -s) * 0.28;

      tRShX = -0.82 - s * 0.55;
      tRShZ = -0.18;
      tRElbX = -0.52 - Math.max(0, s) * 0.28;

      tFingerCurl = -0.48;

      eyeGlowIntensity = 3.1 + Math.sin(elapsed * 12) * 0.25;
      eyeHaloOpacity = 0.68;
      eyeHaloScale = 0.135;
    } else {
      const isMoving = speed > 0.12;
      const speedFactor = isMoving ? Math.max(0.6, Math.min(1.3, speed / 2.0)) : 0;
      stridePhase += delta * (isMoving ? 4.6 * speedFactor : 1.2);
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = isMoving ? Math.abs(c) * 0.042 - 0.02 : Math.sin(elapsed * 1.4) * 0.015;
      tTorsoX = 0.14 + Math.sin(elapsed * 1.2) * 0.03;
      tTorsoY = isMoving ? s * 0.08 : 0;
      tTorsoZ = Math.sin(elapsed * 0.9) * 0.04;

      const twitchWave = Math.sin(elapsed * 1.3 * theme.twitchRate);
      const sharpTilt = Math.pow(Math.abs(twitchWave), 3) * Math.sign(twitchWave);
      tNeckX = -0.10;
      tNeckY = Math.sin(elapsed * 0.65) * 0.16;
      tNeckZ = sharpTilt * 0.34;

      if (isMoving) {
        tLHipX = -s * 0.36;
        tRHipX = s * 0.36;
        tLKneeX = Math.max(0, c) * 0.52 + 0.08;
        tRKneeX = Math.max(0, -c) * 0.52 + 0.08;

        tLShX = s * 0.24 - 0.08;
        tRShX = -s * 0.24 - 0.08;
      } else {
        tLShX = -0.08 + Math.sin(elapsed * 1.1) * 0.04;
        tRShX = -0.08 - Math.sin(elapsed * 1.1) * 0.04;
      }

      tLShZ = 0.07;
      tRShZ = -0.07;
      tLElbX = -0.16 + Math.sin(elapsed * 1.8) * 0.05;
      tRElbX = -0.16 + Math.cos(elapsed * 1.8) * 0.05;
      tFingerCurl = -0.22 + Math.sin(elapsed * 2.5) * 0.08;

      eyeGlowIntensity = 2.15 + Math.sin(elapsed * 2.2) * 0.2;
      eyeHaloOpacity = 0.48;
      eyeHaloScale = 0.105;
    }

    if (stunProgress > 0.02 && state !== 'stunned' && state !== 'retreat' && state !== 'jumpscare') {
      const flinch = stunProgress;
      trembleAmp = Math.max(trembleAmp, flinch * 0.55);
      tLShX += (-1.05 - tLShX) * flinch * 0.55;
      tLElbX += (-1.70 - tLElbX) * flinch * 0.55;
      tRShX += (-1.05 - tRShX) * flinch * 0.45;
      tRElbX += (-1.70 - tRElbX) * flinch * 0.45;
      tNeckX += flinch * 0.22;
      tNeckZ += Math.sin(elapsed * 32) * 0.12 * flinch;
      eyeGlowIntensity += flinch * 1.8;
      eyeHaloScale += flinch * 0.07;
    }

    const lerpSpeed = state === 'jumpscare' || state === 'stunned' ? 16 : 9;
    const k = 1 - Math.exp(-lerpSpeed * delta);

    smooth.bodyY += (tBodyY - smooth.bodyY) * k;
    smooth.bodyZ += (tBodyZ - smooth.bodyZ) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoY += (tTorsoY - smooth.torsoY) * k;
    smooth.torsoZ += (tTorsoZ - smooth.torsoZ) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckY += (tNeckY - smooth.neckY) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lHipX += (tLHipX - smooth.lHipX) * k;
    smooth.lKneeX += (tLKneeX - smooth.lKneeX) * k;
    smooth.rHipX += (tRHipX - smooth.rHipX) * k;
    smooth.rKneeX += (tRKneeX - smooth.rKneeX) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShY += (tLShY - smooth.lShY) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShY += (tRShY - smooth.rShY) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;
    smooth.fingerCurl += (tFingerCurl - smooth.fingerCurl) * k;

    const jitterX = trembleAmp > 0 ? Math.sin(elapsed * 58) * 0.022 * trembleAmp : 0;
    const jitterZ = trembleAmp > 0 ? Math.cos(elapsed * 51) * 0.022 * trembleAmp : 0;
    const headJitter = trembleAmp > 0 ? Math.sin(elapsed * 64) * 0.08 * trembleAmp : 0;

    bodyRoot.position.set(jitterX, smooth.bodyY, smooth.bodyZ + jitterZ);
    torsoGroup.rotation.set(smooth.torsoX, smooth.torsoY, smooth.torsoZ);
    neckPivot.rotation.set(smooth.neckX, smooth.neckY + headJitter, smooth.neckZ);

    leftLeg.hip.rotation.x = smooth.lHipX;
    leftLeg.knee.rotation.x = smooth.lKneeX;
    rightLeg.hip.rotation.x = smooth.rHipX;
    rightLeg.knee.rotation.x = smooth.rKneeX;

    leftArm.shoulder.rotation.set(smooth.lShX, smooth.lShY, smooth.lShZ);
    leftArm.elbow.rotation.x = smooth.lElbX;
    rightArm.shoulder.rotation.set(smooth.rShX, smooth.rShY, smooth.rShZ);
    rightArm.elbow.rotation.x = smooth.rElbX;

    for (let i = 0; i < 5; i++) {
      const wave = Math.sin(elapsed * 4.5 + i * 0.7) * 0.05;
      leftArm.fingers[i].rotation.x = smooth.fingerCurl + wave;
      rightArm.fingers[i].rotation.x = smooth.fingerCurl - wave;
    }

    eyeMat.emissiveIntensity = eyeGlowIntensity;
    eyeHaloMat.opacity = eyeHaloOpacity;
    for (const h of eyeHalos) {
      h.scale.set(eyeHaloScale, eyeHaloScale * 0.72, 1);
    }
    eyeLight.intensity = 0.22 * eyeGlowIntensity;

    for (const w of wisps) {
      const a = w.angle + Math.sin(elapsed * 0.9 + w.phase) * 0.25;
      w.mesh.position.x = Math.cos(a) * w.radius;
      w.mesh.position.z = Math.sin(a) * w.radius * 0.75 - 0.04;
      w.mesh.rotation.z = Math.sin(elapsed * 1.8 + w.phase) * 0.22;
      w.mesh.rotation.y = a + Math.PI / 2;
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}

// ============================================================================
// CHAPTER 2: "Kẻ Mù Băng Gạc" — ~2.05m hunched blind hospital patient
// Tattered stained gown, completely bandage-wrapped head with NO eyes,
// twitching searching hands & prominent head-tilting listening animation.
// ============================================================================
function createBlindBandagedMonster() {
  const group = new THREE.Group();
  group.name = 'Monster_KeMuBangGac_Ch2';

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  // Materials: aged yellowed hospital gown, soiled gauze, dried blood stains, pale gaunt skin
  const gownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa9a185,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const gownGrimeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x69644f,
      roughness: 0.96,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const bandageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc5bc9b,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const bandageDirtyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b9274,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const bloodStainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x521d1a,
      roughness: 0.85,
      metalness: 0.06,
    })
  );
  const paleSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f8877,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const wristTagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d4d8,
      roughness: 0.6,
      metalness: 0.05,
    })
  );

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(0.985); // ~2.05m hunched hospital patient height
  group.add(bodyRoot);

  // Pelvis at y = 1.04
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 1.04, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.18)),
    gownGrimeMat
  );
  pelvisGroup.add(pelvisMesh);

  // Bare/bandaged gaunt legs (Hip 1.02 -> Knee 0.54 -> Ankle 0.06 -> Foot 0.0)
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.058, 0.38, 5, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.045, 0.38, 5, 8));
  const shinWrapGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.049, 0.16, 10));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.06, 0.23));

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.02, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(thighGeo, paleSkinMat);
    thigh.position.set(0, -0.24, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.48, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, paleSkinMat);
    shin.position.set(0, -0.24, 0);
    knee.add(shin);

    // Bandage wrap around lower shin/calf
    const wrap = new THREE.Mesh(shinWrapGeo, side > 0 ? bandageDirtyMat : bandageMat);
    wrap.position.set(0, -0.22, 0);
    wrap.rotation.z = side * 0.08;
    knee.add(wrap);

    const foot = new THREE.Mesh(footGeo, paleSkinMat);
    foot.position.set(0, -0.49, 0.05);
    knee.add(foot);

    return { hip, knee };
  }

  const rightLeg = buildLeg(-1);
  const leftLeg = buildLeg(1);

  // Hunched Torso in tattered yellowed hospital patient gown
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.04, 0); // world y = 1.08
  pelvisGroup.add(torsoGroup);

  // Main upper gown tunic
  const gownUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.20, 0.25, 0.62, 12)),
    gownMat
  );
  gownUpper.scale.set(1.06, 1.0, 0.78);
  gownUpper.position.set(0, 0.31, 0);
  torsoGroup.add(gownUpper);

  // Hunched upper back lump & soiled hospital gown collar
  const hunchBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.19, 10, 8)),
    gownGrimeMat
  );
  hunchBack.scale.set(1.15, 0.9, 0.85);
  hunchBack.position.set(0, 0.49, -0.08);
  torsoGroup.add(hunchBack);

  // Dried blood & grime stains across chest and abdomen
  const stain1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.24, 0.02)),
    bloodStainMat
  );
  stain1.position.set(0.05, 0.34, 0.168);
  stain1.rotation.z = -0.18;
  torsoGroup.add(stain1);

  const stain2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.02)),
    gownGrimeMat
  );
  stain2.position.set(-0.08, 0.14, 0.182);
  stain2.rotation.z = 0.25;
  torsoGroup.add(stain2);

  // Tattered skirt & hanging frayed cloth strips below waist
  const gownSkirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.30, 0.40, 12, 1, true)),
    gownMat
  );
  gownSkirt.scale.set(1.04, 1.0, 0.82);
  gownSkirt.position.set(0, -0.18, 0);
  torsoGroup.add(gownSkirt);

  const tatterGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.26));
  const tatters = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tatter = new THREE.Mesh(tatterGeo, i % 3 === 0 ? gownGrimeMat : gownMat);
    tatter.position.set(Math.cos(a) * 0.26, -0.44 - (i % 2) * 0.05, Math.sin(a) * 0.21);
    tatter.rotation.y = -a + Math.PI / 2;
    tatter.rotation.x = 0.1;
    torsoGroup.add(tatter);
    tatters.push(tatter);
  }

  // --- Completely Bandage-Wrapped Head (NO EYES!) — top ~ 2.05m ---
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.63, 0.05); // world y = 1.71
  torsoGroup.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.14, 10)),
    bandageDirtyMat
  );
  neckMesh.position.set(0, 0.06, 0);
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.21, 0.02); // world y = 1.92
  neckPivot.add(headPivot);

  // Base head wrapped in yellowed gauze (top = 1.92 + 0.14 = 2.06m!)
  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.132, 16, 14)),
    bandageMat
  );
  headMesh.name = 'MonsterHead';
  headMesh.scale.set(0.92, 1.08, 0.96);
  headPivot.add(headMesh);

  // Overlapping criss-crossed bandage strips completely covering eyes & face
  const bandRingGeo = trackGeo(new THREE.TorusGeometry(0.126, 0.022, 7, 18));
  const bandConfigs = [
    { pos: [0, 0.02, 0.0], rot: [Math.PI / 2 + 0.12, 0.08, 0], mat: bloodStainMat, scale: [0.97, 1.0, 1.15] },
    { pos: [0, 0.055, 0.0], rot: [Math.PI / 2 - 0.16, -0.1, 0], mat: bandageMat, scale: [0.94, 0.98, 1.05] },
    { pos: [0, -0.02, 0.0], rot: [Math.PI / 2 + 0.22, -0.08, 0], mat: bandageDirtyMat, scale: [0.95, 0.98, 1.05] },
    { pos: [0, 0.01, 0.0], rot: [0.45, 0.65, 0.22], mat: bandageMat, scale: [0.96, 1.06, 0.98] },
    { pos: [0, 0.01, 0.0], rot: [0.42, -0.65, -0.25], mat: bandageDirtyMat, scale: [0.96, 1.06, 0.98] },
    { pos: [0, -0.06, 0.01], rot: [Math.PI / 2 - 0.08, 0.12, 0], mat: bandageMat, scale: [0.85, 0.88, 1.0] },
  ];
  for (const cfg of bandConfigs) {
    const strip = new THREE.Mesh(bandRingGeo, cfg.mat);
    strip.position.set(...cfg.pos);
    strip.rotation.set(...cfg.rot);
    strip.scale.set(...cfg.scale);
    headPivot.add(strip);
  }

  // Dark blood-soaked gauze pad right across the blind eye socket line (+Z)
  const blindPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.065, 0.032)),
    bloodStainMat
  );
  blindPad.position.set(0, 0.02, 0.118);
  headPivot.add(blindPad);

  // Two loose dangling bandage tails trailing off the back/side of head
  const tailGeo = trackGeo(new THREE.PlaneGeometry(0.042, 0.26));
  const looseTail1 = new THREE.Mesh(tailGeo, bandageDirtyMat);
  looseTail1.position.set(-0.08, -0.10, -0.10);
  looseTail1.rotation.set(0.18, -0.4, 0.22);
  headPivot.add(looseTail1);

  const looseTail2 = new THREE.Mesh(tailGeo, bandageMat);
  looseTail2.position.set(0.09, -0.12, -0.08);
  looseTail2.rotation.set(0.24, 0.35, -0.18);
  headPivot.add(looseTail2);

  // Face world anchor (for Jumpscare camera lock & proximity checks)
  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.02, 0.13);
  headPivot.add(eyeAnchor);

  // --- Gaunt Bandaged Arms + Twitching Searching Hands ---
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.082, 0.26, 10));
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.045, 0.32, 5, 8));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.32, 5, 8));
  const armWrapGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.041, 0.18, 10));
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.095, 0.038));
  const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.085, 4, 6));

  function buildSearchingArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.265, 0.56, 0.03);
    torsoGroup.add(shoulder);

    const sleeve = new THREE.Mesh(sleeveGeo, gownMat);
    sleeve.position.set(0, -0.12, 0);
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(upperArmGeo, paleSkinMat);
    upperArm.position.set(0, -0.20, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.39, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, paleSkinMat);
    forearm.position.set(0, -0.19, 0);
    elbow.add(forearm);

    const wrap = new THREE.Mesh(armWrapGeo, side > 0 ? bandageMat : bandageDirtyMat);
    wrap.position.set(0, -0.24, 0);
    elbow.add(wrap);

    // Hospital patient wristband on right wrist
    if (side < 0) {
      const tag = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 10)),
        wristTagMat
      );
      tag.position.set(0, -0.34, 0);
      elbow.add(tag);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.39, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(palmGeo, paleSkinMat);
    palm.position.set(0, -0.045, 0);
    hand.add(palm);

    const fingers = [];
    for (let i = 0; i < 5; i++) {
      const fPivot = new THREE.Group();
      const isThumb = i === 0;
      fPivot.position.set(
        isThumb ? -side * 0.038 : (i - 2.5) * 0.018,
        isThumb ? -0.04 : -0.09,
        isThumb ? 0.02 : 0.005
      );
      fPivot.rotation.z = isThumb ? -side * 0.5 : (i - 2.5) * 0.09;
      const fMesh = new THREE.Mesh(fingerGeo, paleSkinMat);
      fMesh.position.set(0, -0.048, 0);
      fPivot.add(fMesh);
      hand.add(fPivot);
      fingers.push(fPivot);
    }

    return { shoulder, elbow, hand, fingers };
  }

  const rightArm = buildSearchingArm(-1);
  const leftArm = buildSearchingArm(1);

  bodyRoot.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let elapsed = 0;
  let stridePhase = 0;

  const smooth = {
    bodyY: 0,
    bodyZ: 0,
    torsoX: 0.24,
    torsoY: 0,
    torsoZ: 0,
    neckX: -0.16,
    neckY: 0,
    neckZ: 0,
    lHipX: 0,
    lKneeX: 0.14,
    rHipX: 0,
    rKneeX: 0.14,
    lShX: -0.55,
    lShZ: 0.16,
    lElbX: -0.65,
    rShX: -0.55,
    rShZ: -0.16,
    rElbX: -0.65,
  };

  function eyeWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    eyeAnchor.getWorldPosition(target);
    return target;
  }

  function update(dt = 0.016, monsterState = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const state = (monsterState && monsterState.state) || 'patrol';
    const speed = Number(monsterState && monsterState.speed) || 0;
    const isListening = Boolean(monsterState && monsterState.listening);

    let tBodyY = -0.04;
    let tBodyZ = 0;
    let tTorsoX = 0.26; // naturally hunched hospital patient
    let tTorsoY = 0;
    let tTorsoZ = 0;
    let tNeckX = -0.18;
    let tNeckY = 0;
    let tNeckZ = 0;
    let tLHipX = 0;
    let tLKneeX = 0.14;
    let tRHipX = 0;
    let tRKneeX = 0.14;
    let tLShX = -0.55;
    let tLShZ = 0.15;
    let tLElbX = -0.62;
    let tRShX = -0.55;
    let tRShZ = -0.15;
    let tRElbX = -0.62;
    let fingerTwitchAmp = 0.28;
    let trembleAmp = 0.12;

    if (state === 'jumpscare') {
      trembleAmp = 0.85;
      fingerTwitchAmp = 0.45;
      tBodyY = -0.06;
      tBodyZ = 0.22;
      tTorsoX = 0.34;
      tNeckX = -0.26;
      tNeckZ = Math.sin(elapsed * 38) * 0.28; // frantic bandaged head thrash
      tLShX = -1.65 + Math.sin(elapsed * 24) * 0.14;
      tLShZ = 0.38;
      tLElbX = -0.52;
      tRShX = -1.65 - Math.sin(elapsed * 24) * 0.14;
      tRShZ = -0.38;
      tRElbX = -0.52;
    } else if (state === 'chase') {
      // Frantic hunched blind charge toward sound
      const speedFactor = speed > 0.2 ? Math.max(0.8, Math.min(1.5, speed / 3.8)) : 1.0;
      stridePhase += delta * 10.6 * speedFactor;
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = -0.14 + Math.abs(c) * 0.085;
      tTorsoX = 0.46; // deep aggressive hunch
      tTorsoY = s * 0.18;
      tTorsoZ = -s * 0.07;

      // Head whipping sharply left/right tracking the footsteps
      tNeckX = -0.36;
      tNeckY = Math.sin(elapsed * 6.5) * 0.22;
      tNeckZ = Math.sin(elapsed * 9.5) * 0.24;

      tLHipX = -s * 0.66;
      tRHipX = s * 0.66;
      tLKneeX = Math.max(0, c) * 0.88 + 0.22;
      tRKneeX = Math.max(0, -c) * 0.88 + 0.22;

      // Clawing searching arms lunging frantically ahead
      tLShX = -1.18 + s * 0.48;
      tLShZ = 0.22;
      tLElbX = -0.42 - Math.max(0, -s) * 0.35;

      tRShX = -1.18 - s * 0.48;
      tRShZ = -0.22;
      tRElbX = -0.42 - Math.max(0, s) * 0.35;
      trembleAmp = 0.32;
      fingerTwitchAmp = 0.4;
    } else if (state === 'stunned' || state === 'retreat') {
      trembleAmp = 0.7;
      tBodyY = -0.08;
      tTorsoX = 0.12;
      tNeckX = 0.18;
      tNeckZ = Math.sin(elapsed * 26) * 0.28;
      tLShX = -0.95;
      tLElbX = -1.45;
      tRShX = -0.95;
      tRElbX = -1.45;
    } else if (isListening) {
      // Prominent "ngoẹo đầu dò âm thanh" listening pose!
      trembleAmp = 0.25;
      fingerTwitchAmp = 0.48;
      tBodyY = -0.07;
      tTorsoX = 0.32;
      tTorsoZ = Math.sin(elapsed * 1.4) * 0.08;

      // Dramatic ear-cocked head tilting side to side with creepy sudden jerks
      const listenCycle = Math.sin(elapsed * 2.2);
      const sharpSnap = Math.sign(listenCycle) * Math.pow(Math.abs(listenCycle), 0.55);
      tNeckX = -0.10 + Math.sin(elapsed * 4.1) * 0.08;
      tNeckY = sharpSnap * 0.42;
      tNeckZ = sharpSnap * 0.62; // ~36 deg unmistakable listening head tilt!

      // Hands raised & trembling slightly forward sensing sound vibrations
      tLShX = -0.82 + Math.sin(elapsed * 5.2) * 0.08;
      tLShZ = 0.28;
      tLElbX = -0.88 + Math.cos(elapsed * 6.4) * 0.08;

      tRShX = -0.78 + Math.cos(elapsed * 4.9) * 0.08;
      tRShZ = -0.28;
      tRElbX = -0.84 + Math.sin(elapsed * 6.1) * 0.08;
    } else {
      // Patrol: hunched uneven shuffling stalk with groping hands & periodic head-tilt listening
      const isMoving = speed > 0.12;
      const speedFactor = isMoving ? Math.max(0.6, Math.min(1.3, speed / 2.0)) : 0;
      stridePhase += delta * (isMoving ? 5.2 * speedFactor : 1.5);
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = -0.05 + (isMoving ? Math.abs(c) * 0.045 : Math.sin(elapsed * 1.6) * 0.015);
      tTorsoX = 0.28 + Math.sin(elapsed * 1.3) * 0.04;
      tTorsoY = isMoving ? s * 0.10 : 0;
      // Subtle hospital limp tilt
      tTorsoZ = isMoving ? 0.06 + s * 0.05 : 0.04;

      // Ongoing unsettling listening head-tilts while patrolling
      const tiltWave = Math.sin(elapsed * 1.55);
      const earTilt = Math.sign(tiltWave) * Math.pow(Math.abs(tiltWave), 0.7);
      tNeckX = -0.18;
      tNeckY = earTilt * 0.28;
      tNeckZ = earTilt * 0.44;

      if (isMoving) {
        tLHipX = -s * 0.40;
        tRHipX = s * 0.34;
        tLKneeX = Math.max(0, c) * 0.56 + 0.14;
        tRKneeX = Math.max(0, -c) * 0.48 + 0.18;
      }

      // Searching blind hands held out ahead, groping gently through the air
      tLShX = -0.68 + Math.sin(elapsed * 2.1) * 0.16;
      tLShZ = 0.18 + Math.sin(elapsed * 1.4) * 0.06;
      tLElbX = -0.64 + Math.cos(elapsed * 2.4) * 0.14;

      tRShX = -0.64 + Math.cos(elapsed * 1.9) * 0.16;
      tRShZ = -0.18 - Math.cos(elapsed * 1.5) * 0.06;
      tRElbX = -0.68 + Math.sin(elapsed * 2.3) * 0.14;
    }

    const lerpSpeed = state === 'jumpscare' || isListening ? 14 : 9;
    const k = 1 - Math.exp(-lerpSpeed * delta);

    smooth.bodyY += (tBodyY - smooth.bodyY) * k;
    smooth.bodyZ += (tBodyZ - smooth.bodyZ) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoY += (tTorsoY - smooth.torsoY) * k;
    smooth.torsoZ += (tTorsoZ - smooth.torsoZ) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckY += (tNeckY - smooth.neckY) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lHipX += (tLHipX - smooth.lHipX) * k;
    smooth.lKneeX += (tLKneeX - smooth.lKneeX) * k;
    smooth.rHipX += (tRHipX - smooth.rHipX) * k;
    smooth.rKneeX += (tRKneeX - smooth.rKneeX) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;

    const jitterX = Math.sin(elapsed * 49) * 0.012 * trembleAmp;
    const headTwitch = Math.sin(elapsed * 37) * 0.045 * trembleAmp;

    bodyRoot.position.set(jitterX, smooth.bodyY, smooth.bodyZ);
    torsoGroup.rotation.set(smooth.torsoX, smooth.torsoY, smooth.torsoZ);
    neckPivot.rotation.set(smooth.neckX, smooth.neckY + headTwitch, smooth.neckZ);

    leftLeg.hip.rotation.x = smooth.lHipX;
    leftLeg.knee.rotation.x = smooth.lKneeX;
    rightLeg.hip.rotation.x = smooth.rHipX;
    rightLeg.knee.rotation.x = smooth.rKneeX;

    leftArm.shoulder.rotation.set(smooth.lShX, 0, smooth.lShZ);
    leftArm.elbow.rotation.x = smooth.lElbX;
    rightArm.shoulder.rotation.set(smooth.rShX, 0, smooth.rShZ);
    rightArm.elbow.rotation.x = smooth.rElbX;

    // Twitching blind searching fingers (asynchronous creepy curl)
    for (let i = 0; i < 5; i++) {
      const lWave = Math.sin(elapsed * (6.2 + i * 1.9) + i) * fingerTwitchAmp;
      const rWave = Math.cos(elapsed * (5.8 + i * 2.1) + i * 1.3) * fingerTwitchAmp;
      leftArm.fingers[i].rotation.x = -0.35 + lWave;
      rightArm.fingers[i].rotation.x = -0.35 + rWave;
    }

    // Sway loose gauze strips & tattered gown hem
    looseTail1.rotation.z = 0.22 + Math.sin(elapsed * 3.1) * 0.14 - smooth.neckZ * 0.5;
    looseTail2.rotation.z = -0.18 + Math.cos(elapsed * 2.8) * 0.14 - smooth.neckZ * 0.5;
    for (let i = 0; i < tatters.length; i++) {
      tatters[i].rotation.x = 0.1 + Math.sin(elapsed * 2.6 + i) * 0.08;
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}

// ============================================================================
// CHAPTER 3: "Kẻ Giả Dạng" — ~1.78m human-sized mimic silhouette
// Dark muted jacket & pants, NO flashlight, NO name tag, pitch-black shadow face.
// Walks deceptively human when far, then arms/elbows/wrists twist & contort
// unnaturally as mimicDistortion increases or on chase/jumpscare!
// ============================================================================
function createMimicMonster() {
  const group = new THREE.Group();
  group.name = 'Monster_KeGiaDang_Ch3';

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  // Muted survivor-like dark clothing materials (intentionally blends with human teammates in fog)
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      roughness: 0.86,
      metalness: 0.06,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x242830,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x17191f,
      roughness: 0.9,
      metalness: 0.06,
    })
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191b22,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14151a,
      roughness: 0.85,
      metalness: 0.06,
    })
  );
  const paleHandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a7672, // unnaturally desaturated grey-pale skin on hands
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const voidHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x040406,
      roughness: 0.98,
      metalness: 0.0,
    })
  );
  // Light-absorbing pitch-black face shroud so even direct flashlight shows hollow darkness
  const voidFaceMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020203,
    })
  );

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(0.968); // exact ~1.78m human height matching player avatars
  group.add(bodyRoot);

  // Pelvis at y = 0.94 (human proportions, total height ~1.78m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.94, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.30, 0.13, 0.19)),
    pantsMat
  );
  pelvisMesh.position.set(0, 0.02, 0);
  pelvisGroup.add(pelvisMesh);

  // Human-proportioned Legs (Hip 0.92 -> Knee 0.48 -> Foot 0.0)
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.32, 5, 10));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.054, 0.31, 5, 10));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.08, 0.23));

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, -0.02, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.set(0, -0.22, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, -0.21, 0);
    knee.add(shin);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.44, 0.042); // +Z forward!
    knee.add(shoe);

    return { hip, knee };
  }

  const rightLeg = buildLeg(-1);
  const leftLeg = buildLeg(1);

  // Torso wearing dark muted jacket
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.05, 0); // world y = 0.99
  pelvisGroup.add(torsoGroup);

  const chestMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.46, 0.21)),
    jacketMat
  );
  chestMesh.position.set(0, 0.24, 0);
  torsoGroup.add(chestMesh);

  const shoulderBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.088, 0.27, 5, 10)),
    jacketMat
  );
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.position.set(0, 0.43, 0);
  torsoGroup.add(shoulderBridge);

  const jacketHem = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.37, 0.05, 0.22)),
    trimMat
  );
  jacketHem.position.set(0, 0.03, 0);
  torsoGroup.add(jacketHem);

  const jacketCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.085, 12)),
    trimMat
  );
  jacketCollar.position.set(0, 0.48, -0.01);
  torsoGroup.add(jacketCollar);

  const zipperStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.44, 0.012)),
    trimMat
  );
  zipperStrip.position.set(0, 0.24, 0.106);
  torsoGroup.add(zipperStrip);

  // --- Head completely obscured in pitch-black shadow (~1.78m top) ---
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.48, 0); // world y = 1.47
  torsoGroup.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.058, 0.10, 8)),
    voidHeadMat
  );
  neckMesh.position.set(0, 0.045, 0);
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.175, 0.005); // world y = 1.645
  neckPivot.add(headPivot);

  // Outer hooded/dark silhouette frame
  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.122, 16, 14)),
    voidHeadMat
  );
  headMesh.name = 'MonsterHead';
  headMesh.scale.set(0.92, 1.10, 0.98); // top = 1.645 + 0.134 = 1.779m (~1.78m!)
  headPivot.add(headMesh);

  // Dark hood/hair outline framing the abyssal shadowed face
  const hoodShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.134, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    trimMat
  );
  hoodShell.scale.set(0.96, 1.08, 1.04);
  hoodShell.rotation.x = -0.35; // pulled low over brow
  hoodShell.position.set(0, 0.012, -0.01);
  headPivot.add(hoodShell);

  // Pitch-black lightless void mask across front face (+Z)
  const voidFace = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.114, 14, 12)),
    voidFaceMat
  );
  voidFace.scale.set(0.86, 1.0, 0.45);
  voidFace.position.set(0, -0.008, 0.072);
  headPivot.add(voidFace);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.01, 0.12);
  headPivot.add(eyeAnchor);

  // --- Articulated Arms with Wrist & Finger Joints for Unnatural Contortion ---
  // NO flashlight held — empty pale hands that twist grotesquely when close/chasing!
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.21, 5, 10));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.041, 0.20, 5, 10));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.043, 0.036, 10));
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.088, 0.036));
  const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0075, 0.072, 4, 6));

  function buildMimicArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235, 0.43, 0);
    torsoGroup.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
    upperArm.position.set(0, -0.14, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.285, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
    forearm.position.set(0, -0.13, 0);
    elbow.add(forearm);

    const cuff = new THREE.Mesh(cuffGeo, trimMat);
    cuff.position.set(0, -0.235, 0);
    elbow.add(cuff);

    const wrist = new THREE.Group();
    wrist.position.set(0, -0.275, 0);
    elbow.add(wrist);

    const palm = new THREE.Mesh(palmGeo, paleHandMat);
    palm.position.set(0, -0.04, 0);
    wrist.add(palm);

    const fingers = [];
    for (let i = 0; i < 5; i++) {
      const fPivot = new THREE.Group();
      const isThumb = i === 0;
      fPivot.position.set(
        isThumb ? -side * 0.034 : (i - 2.5) * 0.015,
        isThumb ? -0.035 : -0.082,
        isThumb ? 0.015 : 0.003
      );
      fPivot.rotation.z = isThumb ? -side * 0.42 : (i - 2.5) * 0.07;
      const fMesh = new THREE.Mesh(fingerGeo, paleHandMat);
      fMesh.position.set(0, -0.04, 0);
      fPivot.add(fMesh);
      wrist.add(fPivot);
      fingers.push(fPivot);
    }

    return { shoulder, elbow, wrist, fingers, baseY: 0.43 };
  }

  const rightArm = buildMimicArm(-1);
  const leftArm = buildMimicArm(1);

  bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj.material !== voidFaceMat) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let elapsed = 0;
  let walkCycle = 0;
  let smoothDistortion = 0;

  const smooth = {
    bodyY: 0,
    bodyZ: 0,
    torsoX: 0,
    torsoY: 0,
    torsoZ: 0,
    neckX: 0,
    neckY: 0,
    neckZ: 0,
    lHipX: 0,
    lKneeX: 0,
    rHipX: 0,
    rKneeX: 0,
    lShX: 0,
    lShY: 0,
    lShZ: 0.06,
    lElbX: -0.14,
    lElbY: 0,
    lElbZ: 0,
    lWrX: 0,
    lWrZ: 0,
    rShX: 0,
    rShY: 0,
    rShZ: -0.06,
    rElbX: -0.14,
    rElbY: 0,
    rElbZ: 0,
    rWrX: 0,
    rWrZ: 0,
  };

  function eyeWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    eyeAnchor.getWorldPosition(target);
    return target;
  }

  function update(dt = 0.016, monsterState = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const state = (monsterState && monsterState.state) || 'patrol';
    const speed = Number(monsterState && monsterState.speed) || 0;
    const rawDistortion = Math.max(
      0,
      Math.min(1, Number(monsterState && monsterState.mimicDistortion) || 0)
    );

    // Distortion ramps up strongly on chase/jumpscare or whenever server signals proximity
    let targetDistortion = rawDistortion;
    if (state === 'chase') targetDistortion = Math.max(0.82, rawDistortion);
    else if (state === 'jumpscare') targetDistortion = 1.0;
    else if (state === 'stunned' || state === 'retreat') targetDistortion = Math.max(0.65, rawDistortion);

    smoothDistortion += (targetDistortion - smoothDistortion) * (1 - Math.exp(-7 * delta));
    const d = smoothDistortion;

    let tBodyY = 0;
    let tBodyZ = 0;
    let tTorsoX = 0;
    let tTorsoY = 0;
    let tTorsoZ = 0;
    let tNeckX = 0;
    let tNeckY = 0;
    let tNeckZ = 0;
    let tLHipX = 0;
    let tLKneeX = 0.04;
    let tRHipX = 0;
    let tRKneeX = 0.04;
    let tLShX = 0;
    let tLShY = 0;
    let tLShZ = 0.06;
    let tLElbX = -0.14;
    let tLElbY = 0;
    let tLElbZ = 0;
    let tLWrX = 0;
    let tLWrZ = 0;
    let tRShX = 0;
    let tRShY = 0;
    let tRShZ = -0.06;
    let tRElbX = -0.14;
    let tRElbY = 0;
    let tRElbZ = 0;
    let tRWrX = 0;
    let tRWrZ = 0;

    if (state === 'jumpscare') {
      tBodyY = -0.04;
      tBodyZ = 0.24;
      tTorsoX = 0.22;
      tNeckX = -0.15;
      tNeckZ = 0.72 + Math.sin(elapsed * 42) * 0.24; // unnaturally snapped head tilt

      // Grotesquely twisted arms lunging straight at face
      tLShX = -1.72;
      tLShZ = 0.42;
      tLElbX = -0.45;
      tLElbZ = -0.58;
      tLWrX = 0.75;
      tLWrZ = 0.92;

      tRShX = -1.68;
      tRShZ = -0.42;
      tRElbX = -0.48;
      tRElbZ = 0.62;
      tRWrX = -0.68;
      tRWrZ = -0.95;
    } else if (state === 'stunned') {
      tBodyY = -0.06;
      tBodyZ = -0.10;
      tTorsoX = -0.14;
      tNeckX = 0.25;
      tNeckZ = -0.52 + Math.sin(elapsed * 32) * 0.18;

      tLShX = -1.35;
      tLShY = 0.42;
      tLElbX = -1.55;
      tLElbZ = -0.42;
      tLWrZ = 0.75;

      tRShX = -1.32;
      tRShY = -0.42;
      tRElbX = -1.58;
      tRElbZ = 0.45;
      tRWrZ = -0.78;
    } else if (state === 'chase' || state === 'retreat') {
      // Uncanny high-speed predatory sprint with contorting joints!
      const isRetreat = state === 'retreat';
      const speedFactor = speed > 0.2 ? Math.max(0.8, Math.min(1.6, speed / 4.2)) : 1.0;
      walkCycle += delta * 12.2 * speedFactor;
      const s = Math.sin(walkCycle);
      const c = Math.cos(walkCycle);

      tBodyY = Math.abs(c) * 0.06 - 0.05;
      tTorsoX = isRetreat ? 0.16 : 0.28;
      tTorsoY = s * 0.16;
      tTorsoZ = Math.sin(elapsed * 9.5) * 0.12 * d;

      // Neck snapped unnaturally sideways while staring straight ahead
      tNeckX = -0.22;
      tNeckZ = (0.58 + Math.sin(elapsed * 16) * 0.18) * (isRetreat ? -1 : 1);

      tLHipX = -s * 0.72;
      tRHipX = s * 0.72;
      tLKneeX = Math.max(0, c) * 0.92 + 0.14;
      tRKneeX = Math.max(0, -c) * 0.92 + 0.14;

      // Arms flailing & reaching forward with visibly twisted elbows & cranked wrists
      tLShX = (isRetreat ? 0.2 : -0.95) + s * 0.65;
      tLShY = 0.28 * d;
      tLShZ = 0.26 + Math.sin(elapsed * 14) * 0.14;
      tLElbX = -0.45 + Math.sin(elapsed * 18) * 0.42 * d;
      tLElbY = 0.85 * d;
      tLElbZ = -0.68 * d;
      tLWrX = Math.sin(elapsed * 22) * 0.85 * d;
      tLWrZ = 1.05 * d;

      tRShX = (isRetreat ? -0.8 : -0.95) - s * 0.65;
      tRShY = -0.32 * d;
      tRShZ = -0.26 + Math.cos(elapsed * 13) * 0.14;
      tRElbX = -0.52 + Math.cos(elapsed * 19) * 0.42 * d;
      tRElbY = -0.90 * d;
      tRElbZ = 0.72 * d;
      tRWrX = Math.cos(elapsed * 24) * 0.85 * d;
      tRWrZ = -1.10 * d;
    } else {
      // Patrol: Deceptively normal human walk when far (d ~ 0), progressively contorting as d rises!
      const isMoving = speed > 0.12;
      const speedFactor = isMoving ? Math.max(0.65, Math.min(1.3, speed / 2.6)) : 0;
      walkCycle += delta * (isMoving ? 7.2 * speedFactor : 1.8);
      const s = Math.sin(walkCycle);
      const c = Math.cos(walkCycle);

      if (isMoving) {
        // Normal human walk cycle
        tBodyY = Math.abs(c) * 0.028 - 0.012;
        tTorsoX = 0.05 + d * 0.14;
        tTorsoY = s * 0.06;
        tLHipX = -s * 0.42;
        tRHipX = s * 0.42;
        tLKneeX = Math.max(0, c) * 0.50 + 0.05;
        tRKneeX = Math.max(0, -c) * 0.50 + 0.05;

        // Natural human alternating arm swing at d = 0
        tLShX = s * 0.42;
        tRShX = -s * 0.42;
        tLElbX = -0.24 - Math.max(0, s) * 0.14;
        tRElbX = -0.24 - Math.max(0, -s) * 0.14;
      } else {
        // Human-like idle breathing
        const breathe = Math.sin(elapsed * 1.9);
        tBodyY = breathe * 0.008;
        tTorsoX = breathe * 0.015;
        tLShX = breathe * 0.025;
        tRShX = -breathe * 0.025;
        tLElbX = -0.15;
        tRElbX = -0.15;
      }

      // Uncanny distortion overlay as mimicDistortion increases (0 -> 1)
      if (d > 0.02) {
        const twitch = Math.sin(elapsed * 17) * Math.sin(elapsed * 6.3);
        tTorsoZ += Math.sin(elapsed * 3.1) * 0.14 * d;
        // Sudden uncanny sideways head snap
        tNeckZ += (0.48 * Math.sign(Math.sin(elapsed * 1.1) || 1) + twitch * 0.25) * d;
        tNeckX -= 0.12 * d;

        // Elbows & wrists visibly twist/hyper-bend unnaturally!
        tLShY += 0.35 * d;
        tLShZ += 0.22 * d;
        tLElbX += (0.55 + Math.sin(elapsed * 11) * 0.35) * d; // hyper-extends backward!
        tLElbY += 0.95 * d;
        tLElbZ -= 0.62 * d;
        tLWrX += Math.sin(elapsed * 15) * 0.78 * d;
        tLWrZ += (0.95 + twitch * 0.35) * d;

        tRShY -= 0.38 * d;
        tRShZ -= 0.20 * d;
        tRElbX += (-0.65 + Math.cos(elapsed * 12) * 0.32) * d;
        tRElbY -= 0.92 * d;
        tRElbZ += 0.68 * d;
        tRWrX += Math.cos(elapsed * 16) * 0.78 * d;
        tRWrZ -= (1.02 + twitch * 0.35) * d;
      }
    }

    const lerpSpeed = state === 'jumpscare' || d > 0.6 ? 15 : 10;
    const k = 1 - Math.exp(-lerpSpeed * delta);

    smooth.bodyY += (tBodyY - smooth.bodyY) * k;
    smooth.bodyZ += (tBodyZ - smooth.bodyZ) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoY += (tTorsoY - smooth.torsoY) * k;
    smooth.torsoZ += (tTorsoZ - smooth.torsoZ) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckY += (tNeckY - smooth.neckY) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lHipX += (tLHipX - smooth.lHipX) * k;
    smooth.lKneeX += (tLKneeX - smooth.lKneeX) * k;
    smooth.rHipX += (tRHipX - smooth.rHipX) * k;
    smooth.rKneeX += (tRKneeX - smooth.rKneeX) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShY += (tLShY - smooth.lShY) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.lElbY += (tLElbY - smooth.lElbY) * k;
    smooth.lElbZ += (tLElbZ - smooth.lElbZ) * k;
    smooth.lWrX += (tLWrX - smooth.lWrX) * k;
    smooth.lWrZ += (tLWrZ - smooth.lWrZ) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShY += (tRShY - smooth.rShY) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;
    smooth.rElbY += (tRElbY - smooth.rElbY) * k;
    smooth.rElbZ += (tRElbZ - smooth.rElbZ) * k;
    smooth.rWrX += (tRWrX - smooth.rWrX) * k;
    smooth.rWrZ += (tRWrZ - smooth.rWrZ) * k;

    // Asymmetric shoulder dislocation & micro-jitter as distortion rises
    const jitter = d > 0.15 ? Math.sin(elapsed * 54) * 0.014 * d : 0;
    bodyRoot.position.set(jitter, smooth.bodyY, smooth.bodyZ);
    torsoGroup.rotation.set(smooth.torsoX, smooth.torsoY, smooth.torsoZ);
    neckPivot.rotation.set(smooth.neckX, smooth.neckY, smooth.neckZ);

    leftLeg.hip.rotation.x = smooth.lHipX;
    leftLeg.knee.rotation.x = smooth.lKneeX;
    rightLeg.hip.rotation.x = smooth.rHipX;
    rightLeg.knee.rotation.x = smooth.rKneeX;

    leftArm.shoulder.position.y = leftArm.baseY + 0.038 * d;
    rightArm.shoulder.position.y = rightArm.baseY - 0.042 * d;

    leftArm.shoulder.rotation.set(smooth.lShX, smooth.lShY, smooth.lShZ);
    leftArm.elbow.rotation.set(smooth.lElbX, smooth.lElbY, smooth.lElbZ);
    leftArm.wrist.rotation.set(smooth.lWrX, 0, smooth.lWrZ);

    rightArm.shoulder.rotation.set(smooth.rShX, smooth.rShY, smooth.rShZ);
    rightArm.elbow.rotation.set(smooth.rElbX, smooth.rElbY, smooth.rElbZ);
    rightArm.wrist.rotation.set(smooth.rWrX, 0, smooth.rWrZ);

    // Fingers subtly elongate & splay/twitch unnaturally as distortion climbs
    const fingerLenScale = 1 + d * 0.42;
    for (let i = 0; i < 5; i++) {
      const curl = -0.18 - d * 0.35 + Math.sin(elapsed * (7 + i * 2) + i) * 0.22 * d;
      leftArm.fingers[i].rotation.x = curl;
      leftArm.fingers[i].scale.set(1, fingerLenScale, 1);
      rightArm.fingers[i].rotation.x = curl;
      rightArm.fingers[i].scale.set(1, fingerLenScale, 1);
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}

/**
 * Factory for Silent Mist chapter monsters (all facing +Z):
 * - chapter 1 (and 4-5): "Bóng Đen Hành Lang" (2.60m tall shadow entity)
 * - chapter 2: "Kẻ Mù Băng Gạc" (~2.05m hunched blind bandaged hospital patient)
 * - chapter 3: "Kẻ Giả Dạng" (~1.78m human-sized mimic with shadow face & contorting limbs)
 */
// ============================================================================
// CHAPTER 4: "Bóng Đêm Hầm Mỏ" ('mine_stalker') — ~2.35m massive hulking miner
// Tattered dark miner coveralls & harness, mining hard hat with blinking red
// headlamp (emissive + red PointLight + red beam cone), and right hand dragging
// a long heavy rusted iron bar along the floor!
// ============================================================================
function createMineStalkerMonster() {
  const group = new THREE.Group();
  group.name = 'Monster_BongDemHamMo_Ch4';

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  const coverallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e22,
      roughness: 0.92,
      metalness: 0.08,
    })
  );
  const grimePatchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a221c,
      roughness: 0.96,
      metalness: 0.06,
    })
  );
  const harnessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141210,
      roughness: 0.85,
      metalness: 0.18,
    })
  );
  const bootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111114,
      roughness: 0.88,
      metalness: 0.12,
    })
  );
  const helmetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a3422,
      roughness: 0.58,
      metalness: 0.25,
    })
  );
  const darkMaskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0a0a0d,
      roughness: 0.94,
      metalness: 0.1,
    })
  );
  const rustIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x45261a,
      roughness: 0.72,
      metalness: 0.68,
    })
  );
  const rustEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c3626,
      roughness: 0.55,
      metalness: 0.78,
    })
  );
  const headlampLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3030,
      emissive: 0xff1118,
      emissiveIntensity: 3.2,
      roughness: 0.12,
      metalness: 0.1,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x705d3a,
      roughness: 0.48,
      metalness: 0.72,
    })
  );

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Heavy Pelvis at y = 1.14
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 1.14, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.30)),
    coverallMat
  );
  pelvisGroup.add(pelvisMesh);

  const belt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.49, 0.085, 0.33)),
    harnessMat
  );
  belt.position.set(0, 0.09, 0);
  pelvisGroup.add(belt);

  const buckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.085, 0.075, 0.04)),
    brassMat
  );
  buckle.position.set(0, 0.09, 0.165);
  pelvisGroup.add(buckle);

  const batteryPack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.18, 0.14)),
    harnessMat
  );
  batteryPack.position.set(0.27, 0.06, -0.02);
  pelvisGroup.add(batteryPack);

  // Massive Heavy Legs (Hip 1.12 -> Knee 0.57 -> Boot sole 0.0)
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.42, 5, 10));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 0.40, 5, 10));
  const bootGeo = trackGeo(new THREE.BoxGeometry(0.165, 0.14, 0.34));

  function buildHeavyLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.165, -0.02, 0);
    pelvisGroup.add(hip);

    const thigh = new THREE.Mesh(thighGeo, coverallMat);
    thigh.position.set(0, -0.27, 0);
    hip.add(thigh);

    const kneePad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.13, 0.06)),
      grimePatchMat
    );
    kneePad.position.set(0, -0.52, 0.095);
    hip.add(kneePad);

    const knee = new THREE.Group();
    knee.position.set(0, -0.55, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, coverallMat);
    shin.position.set(0, -0.26, 0);
    knee.add(shin);

    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.50, 0.065);
    knee.add(boot);

    return { hip, knee };
  }

  const rightLeg = buildHeavyLeg(-1);
  const leftLeg = buildHeavyLeg(1);

  // Massive Hulking Hunched Torso (y = 1.20 to 1.98)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.06, 0);
  pelvisGroup.add(torsoGroup);

  const chestMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.72, 0.36)),
    coverallMat
  );
  chestMesh.position.set(0, 0.38, 0.01);
  torsoGroup.add(chestMesh);

  const hunchMass = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.28, 12, 10)),
    grimePatchMat
  );
  hunchMass.scale.set(1.28, 0.85, 0.88);
  hunchMass.position.set(0, 0.64, -0.07);
  torsoGroup.add(hunchMass);

  for (const side of [-1, 1]) {
    const strapFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.74, 0.028)),
      harnessMat
    );
    strapFront.position.set(side * 0.17, 0.39, 0.192);
    torsoGroup.add(strapFront);

    const strapBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.74, 0.028)),
      harnessMat
    );
    strapBack.position.set(side * 0.17, 0.39, -0.172);
    torsoGroup.add(strapBack);

    const strapTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.032, 0.39)),
      harnessMat
    );
    strapTop.position.set(side * 0.17, 0.755, 0.01);
    torsoGroup.add(strapTop);
  }

  const tatterGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.22, 0.022));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const t = new THREE.Mesh(tatterGeo, i % 2 === 0 ? grimePatchMat : coverallMat);
    t.position.set(Math.cos(a) * 0.28, -0.02, Math.sin(a) * 0.17);
    t.rotation.y = -a + Math.PI / 2;
    torsoGroup.add(t);
  }

  // Thick Neck, Respirator Mask & Mining Hard Hat with Blinking Red Headlamp (~2.35m)
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.76, 0.06);
  torsoGroup.add(neckPivot);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 0.12, 10)),
    darkMaskMat
  );
  neckMesh.position.set(0, 0.05, 0);
  neckPivot.add(neckMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.19, 0.02);
  neckPivot.add(headPivot);

  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.142, 14, 12)),
    darkMaskMat
  );
  headMesh.name = 'MonsterHead';
  headMesh.scale.set(0.96, 1.06, 0.98);
  headPivot.add(headMesh);

  const respirator = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.062, 0.072, 0.09, 10)),
    harnessMat
  );
  respirator.rotation.x = Math.PI / 2;
  respirator.position.set(0, -0.045, 0.13);
  headPivot.add(respirator);

  const helmetDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    helmetMat
  );
  helmetDome.scale.set(1.02, 1.08, 1.08);
  helmetDome.position.set(0, 0.02, -0.005);
  headPivot.add(helmetDome);

  const helmetRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.052, 0.045, 0.28)),
    helmetMat
  );
  helmetRidge.position.set(0, 0.175, 0);
  headPivot.add(helmetRidge);

  const helmetBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.178, 0.185, 0.022, 16)),
    helmetMat
  );
  helmetBrim.scale.set(1.0, 1.0, 1.18);
  helmetBrim.position.set(0, 0.032, 0.035);
  headPivot.add(helmetBrim);

  // Blinking Red Headlamp mounted on helmet front (+Z)
  const lampHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.075, 12)),
    harnessMat
  );
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.088, 0.175);
  headPivot.add(lampHousing);

  const lampLens = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.040, 12)),
    headlampLensMat
  );
  lampLens.position.set(0, 0.088, 0.214);
  headPivot.add(lampLens);

  const redHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: getEyeHaloTexture(),
      color: 0xff2020,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const redHalo = new THREE.Sprite(redHaloMat);
  redHalo.position.set(0, 0.088, 0.228);
  redHalo.scale.set(0.32, 0.32, 1);
  headPivot.add(redHalo);

  // Faint volumetric red headlamp beam cone pointing along +Z
  const redConeLen = 4.2;
  const redConeGeo = trackGeo(new THREE.ConeGeometry(0.95, redConeLen, 16, 1, true));
  redConeGeo.translate(0, -redConeLen / 2, 0);
  redConeGeo.rotateX(-Math.PI / 2);
  const redBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: getRedBeamTexture(),
      color: 0xff2028,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const redBeamMesh = new THREE.Mesh(redConeGeo, redBeamMat);
  redBeamMesh.position.set(0, 0.088, 0.216);
  headPivot.add(redBeamMesh);

  const headlampLight = new THREE.PointLight(0xff1820, 2.2, 6.8, 1.4);
  headlampLight.position.set(0, 0.088, 0.32);
  headPivot.add(headlampLight);

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.03, 0.15);
  headPivot.add(eyeAnchor);

  // Massive Hulking Arms + Heavy Rusted Iron Bar in Right Hand (-X side)
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.092, 0.34, 5, 10));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.078, 0.34, 5, 10));
  const gloveGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.145, 0.095));

  function buildHeavyArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.395, 0.66, 0.02);
    torsoGroup.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, coverallMat);
    upperArm.position.set(0, -0.22, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.45, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, side < 0 ? grimePatchMat : coverallMat);
    forearm.position.set(0, -0.21, 0);
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.44, 0);
    elbow.add(hand);

    const glove = new THREE.Mesh(gloveGeo, bootMat);
    glove.position.set(0, -0.05, 0);
    hand.add(glove);

    return { shoulder, elbow, hand };
  }

  const rightArm = buildHeavyArm(-1);
  const leftArm = buildHeavyArm(1);

  const ironBarPivot = new THREE.Group();
  ironBarPivot.position.set(0, -0.08, 0.02);
  rightArm.hand.add(ironBarPivot);

  const barShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 1.18, 8)),
    rustIronMat
  );
  barShaft.position.set(0, -0.48, 0);
  ironBarPivot.add(barShaft);

  const barHook = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.14, 0.042)),
    rustEdgeMat
  );
  barHook.position.set(0, -1.06, 0.032);
  barHook.rotation.x = 0.35;
  ironBarPivot.add(barHook);

  const barCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.08, 8)),
    rustEdgeMat
  );
  barCollar.position.set(0, -0.76, 0);
  ironBarPivot.add(barCollar);

  bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj !== redBeamMesh && obj !== lampLens) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  let elapsed = 0;
  let stridePhase = 0;

  const smooth = {
    bodyY: 0,
    bodyZ: 0,
    torsoX: 0.18,
    torsoY: 0,
    torsoZ: 0,
    neckX: -0.14,
    neckZ: 0,
    lHipX: 0,
    lKneeX: 0.10,
    rHipX: 0,
    rKneeX: 0.10,
    lShX: -0.12,
    lShZ: 0.14,
    lElbX: -0.32,
    rShX: 0.22,
    rShZ: -0.14,
    rElbX: -0.18,
    barRotX: 0.42,
  };

  function eyeWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    eyeAnchor.getWorldPosition(target);
    return target;
  }

  function update(dt = 0.016, monsterState = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const state = (monsterState && monsterState.state) || 'patrol';
    const speed = Number(monsterState && monsterState.speed) || 0;
    const isolatedRage = Boolean(monsterState && monsterState.isolatedRage);

    let tBodyY = 0;
    let tBodyZ = 0;
    let tTorsoX = 0.18;
    let tTorsoY = 0;
    let tTorsoZ = 0;
    let tNeckX = -0.14;
    let tNeckZ = 0;
    let tLHipX = 0;
    let tLKneeX = 0.10;
    let tRHipX = 0;
    let tRKneeX = 0.10;
    let tLShX = -0.12;
    let tLShZ = 0.14;
    let tLElbX = -0.32;
    let tRShX = 0.24;
    let tRShZ = -0.14;
    let tRElbX = -0.14;
    let tBarRotX = 0.45;
    let rageShake = 0;

    if (state === 'jumpscare') {
      rageShake = 0.9;
      tBodyY = -0.05;
      tBodyZ = 0.25;
      tTorsoX = 0.26;
      tNeckX = -0.18;
      tNeckZ = Math.sin(elapsed * 32) * 0.12;

      tLShX = -1.62;
      tLShZ = 0.36;
      tLElbX = -0.45;

      tRShX = -2.35 + Math.sin(elapsed * 22) * 0.18;
      tRShZ = -0.28;
      tRElbX = -0.42;
      tBarRotX = -0.85;
    } else if (state === 'stunned' || state === 'retreat') {
      rageShake = state === 'stunned' ? 0.75 : 0.3;
      const isRetreat = state === 'retreat';
      if (isRetreat) {
        stridePhase += delta * 9.5;
        const s = Math.sin(stridePhase);
        const c = Math.cos(stridePhase);
        tLHipX = -s * 0.56;
        tRHipX = s * 0.56;
        tLKneeX = Math.max(0, c) * 0.78 + 0.14;
        tRKneeX = Math.max(0, -c) * 0.78 + 0.14;
      }
      tBodyY = -0.08;
      tBodyZ = isRetreat ? 0 : -0.10;
      tTorsoX = isRetreat ? 0.24 : -0.08;
      tNeckX = 0.22;
      tLShX = -1.25;
      tLShZ = -0.28;
      tLElbX = -1.55;
      tRShX = 0.35;
      tRElbX = -0.15;
      tBarRotX = 0.52;
    } else if (state === 'chase') {
      const rageMult = isolatedRage ? 1.38 : 1.0;
      const speedFactor = speed > 0.2 ? Math.max(0.8, Math.min(1.6, speed / 3.8)) : 1.0;
      stridePhase += delta * 9.0 * speedFactor * rageMult;
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = -0.11 + Math.abs(c) * 0.085;
      tTorsoX = isolatedRage ? 0.42 : 0.32;
      tTorsoY = s * (isolatedRage ? 0.24 : 0.16);
      tTorsoZ = -s * 0.08;

      tNeckX = -0.26;
      tNeckZ = Math.sin(elapsed * (isolatedRage ? 18 : 8)) * 0.08;

      tLHipX = -s * 0.64;
      tRHipX = s * 0.64;
      tLKneeX = Math.max(0, c) * 0.86 + 0.18;
      tRKneeX = Math.max(0, -c) * 0.86 + 0.18;

      tLShX = -0.95 + s * 0.52;
      tLShZ = 0.22;
      tLElbX = -0.58;

      if (isolatedRage) {
        rageShake = 0.55;
        tRShX = -0.65 - s * 0.72;
        tRShZ = -0.32;
        tRElbX = -0.45 - Math.max(0, s) * 0.35;
        tBarRotX = -0.55 + s * 0.45;
      } else {
        tRShX = 0.18 - s * 0.38;
        tRShZ = -0.22;
        tRElbX = -0.25;
        tBarRotX = 0.42 + s * 0.18;
      }
    } else {
      const isMoving = speed > 0.12;
      const speedFactor = isMoving ? Math.max(0.6, Math.min(1.25, speed / 2.0)) : 0;
      stridePhase += delta * (isMoving ? 4.4 * speedFactor : 1.1);
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);

      tBodyY = isMoving ? Math.abs(c) * 0.048 - 0.025 : Math.sin(elapsed * 1.4) * 0.012;
      tTorsoX = 0.20 + Math.sin(elapsed * 1.3) * 0.025;
      tTorsoY = isMoving ? s * 0.09 : 0;
      tTorsoZ = isMoving ? -0.05 + s * 0.04 : -0.04;

      tNeckX = -0.14;
      tNeckZ = Math.sin(elapsed * 0.9) * 0.08;

      if (isMoving) {
        tLHipX = -s * 0.38;
        tRHipX = s * 0.38;
        tLKneeX = Math.max(0, c) * 0.50 + 0.10;
        tRKneeX = Math.max(0, -c) * 0.50 + 0.10;
        tLShX = s * 0.28 - 0.10;
        tRShX = 0.26 - s * 0.16;
      } else {
        tLShX = -0.10;
        tRShX = 0.22;
      }
      tLShZ = 0.14;
      tLElbX = -0.28;
      tRShZ = -0.15;
      tRElbX = -0.12;
      tBarRotX = 0.46 + (isMoving ? Math.sin(stridePhase * 2) * 0.06 : 0);
    }

    const lerpSpeed = state === 'jumpscare' || isolatedRage ? 14 : 8.5;
    const k = 1 - Math.exp(-lerpSpeed * delta);

    smooth.bodyY += (tBodyY - smooth.bodyY) * k;
    smooth.bodyZ += (tBodyZ - smooth.bodyZ) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoY += (tTorsoY - smooth.torsoY) * k;
    smooth.torsoZ += (tTorsoZ - smooth.torsoZ) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lHipX += (tLHipX - smooth.lHipX) * k;
    smooth.lKneeX += (tLKneeX - smooth.lKneeX) * k;
    smooth.rHipX += (tRHipX - smooth.rHipX) * k;
    smooth.rKneeX += (tRKneeX - smooth.rKneeX) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;
    smooth.barRotX += (tBarRotX - smooth.barRotX) * k;

    const jx = rageShake > 0 ? Math.sin(elapsed * 52) * 0.018 * rageShake : 0;
    bodyRoot.position.set(jx, smooth.bodyY, smooth.bodyZ);
    torsoGroup.rotation.set(smooth.torsoX, smooth.torsoY, smooth.torsoZ);
    neckPivot.rotation.set(smooth.neckX, 0, smooth.neckZ);

    leftLeg.hip.rotation.x = smooth.lHipX;
    leftLeg.knee.rotation.x = smooth.lKneeX;
    rightLeg.hip.rotation.x = smooth.rHipX;
    rightLeg.knee.rotation.x = smooth.rKneeX;

    leftArm.shoulder.rotation.set(smooth.lShX, 0, smooth.lShZ);
    leftArm.elbow.rotation.x = smooth.lElbX;
    rightArm.shoulder.rotation.set(smooth.rShX, 0, smooth.rShZ);
    rightArm.elbow.rotation.x = smooth.rElbX;
    ironBarPivot.rotation.x = smooth.barRotX;

    let lampPower = 1.0;
    if (state === 'jumpscare') {
      lampPower = 1.6 + Math.sin(elapsed * 42) * 0.4;
    } else if (isolatedRage || state === 'chase') {
      const pulse = Math.sin(elapsed * (isolatedRage ? 16 : 9));
      lampPower = pulse > -0.35 ? (isolatedRage ? 1.55 : 1.2) : 0.15;
    } else {
      const cycle = elapsed % 3.2;
      if (cycle > 2.65 && cycle < 2.82) lampPower = 0.08;
      else if (cycle > 2.90 && cycle < 3.02) lampPower = 0.12;
      else lampPower = 0.78 + 0.22 * Math.sin(elapsed * 4.5);
    }

    headlampLensMat.emissiveIntensity = 0.2 + 3.2 * lampPower;
    headlampLight.intensity = 2.2 * lampPower;
    redHaloMat.opacity = Math.min(0.95, 0.65 * lampPower);
    const haloSize = 0.28 + 0.14 * lampPower;
    redHalo.scale.set(haloSize, haloSize, 1);
    redBeamMat.opacity = 0.14 * lampPower;
    redBeamMesh.visible = lampPower > 0.1;
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}

// ============================================================================
// CHAPTER 5: "Thực Thể Rừng Sương" ('mist_entity') — Hovering Spectral Entity
// Hovers 30cm above ground (zero floor contact), tall tattered flowing dark
// cloak & hood, 18 orbiting black mist particles, glowing dark crimson ancient
// sigil on chest, and smoke-dissolve/materialize effect on blink!
// ============================================================================
function createMistEntityMonster() {
  const group = new THREE.Group();
  group.name = 'Monster_ThucTheRungSuong_Ch5';

  const ownedGeos = [];
  const ownedMats = [];
  const trackGeo = (g) => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = (m) => {
    ownedMats.push(m);
    return m;
  };

  const cloakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x08080e,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.98,
    })
  );
  const mantleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11101a,
      roughness: 0.90,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    })
  );
  const voidFaceMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020204,
      transparent: true,
      opacity: 1.0,
    })
  );
  const sigilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2848,
      emissive: 0xd10e2e,
      emissiveIntensity: 2.8,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.98,
    })
  );
  const spectralEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4e8,
      emissive: 0xff94a8,
      emissiveIntensity: 2.4,
      roughness: 0.1,
      transparent: true,
      opacity: 0.95,
    })
  );
  const clawMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15141e,
      roughness: 0.85,
      metalness: 0.12,
      transparent: true,
      opacity: 0.96,
    })
  );

  // Hover root: lowest tattered hem sits cleanly at y = 0.30m+ above floor!
  const bodyRoot = new THREE.Group();
  bodyRoot.position.set(0, 0.30, 0);
  group.add(bodyRoot);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.95, 0);
  bodyRoot.add(torsoGroup);

  const cloakLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.44, 1.05, 14, 1, true)),
    cloakMat
  );
  cloakLower.scale.set(1.0, 1.0, 0.84);
  cloakLower.position.set(0, -0.25, 0);
  torsoGroup.add(cloakLower);

  const hemStrips = [];
  const stripGeo = trackGeo(new THREE.PlaneGeometry(0.15, 0.34));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const strip = new THREE.Mesh(stripGeo, i % 2 === 0 ? cloakMat : mantleMat);
    const rx = Math.cos(a) * 0.41;
    const rz = Math.sin(a) * 0.34;
    strip.position.set(rx, -0.78, rz);
    strip.rotation.y = -a + Math.PI / 2;
    torsoGroup.add(strip);
    hemStrips.push({ mesh: strip, phase: i * 0.72 });
  }

  const upperBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.23, 0.62, 12)),
    cloakMat
  );
  upperBody.scale.set(1.12, 1.0, 0.78);
  upperBody.position.set(0, 0.48, 0);
  torsoGroup.add(upperBody);

  const shoulderMantle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.46, 0.38, 14, 1, true)),
    mantleMat
  );
  shoulderMantle.scale.set(1.1, 1.0, 0.82);
  shoulderMantle.position.set(0, 0.64, -0.01);
  torsoGroup.add(shoulderMantle);

  // Glowing Dark Crimson Ancient Sigil on Chest (+Z)
  const sigilGroup = new THREE.Group();
  sigilGroup.position.set(0, 0.50, 0.215);
  torsoGroup.add(sigilGroup);

  const sigilOuterRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.115, 0.011, 8, 24)),
    sigilMat
  );
  sigilGroup.add(sigilOuterRing);

  const sigilInnerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.068, 0.008, 6, 18)),
    sigilMat
  );
  sigilGroup.add(sigilInnerRing);

  const runeBarGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.20, 0.008));
  const runeVert = new THREE.Mesh(runeBarGeo, sigilMat);
  sigilGroup.add(runeVert);

  const runeDiag1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.010, 0.16, 0.008)),
    sigilMat
  );
  runeDiag1.rotation.z = Math.PI / 4;
  sigilGroup.add(runeDiag1);

  const runeDiag2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.010, 0.16, 0.008)),
    sigilMat
  );
  runeDiag2.rotation.z = -Math.PI / 4;
  sigilGroup.add(runeDiag2);

  const sigilCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.028, 0)),
    sigilMat
  );
  sigilGroup.add(sigilCore);

  const sigilHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: getEyeHaloTexture(),
      color: 0xe61938,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sigilHalo = new THREE.Sprite(sigilHaloMat);
  sigilHalo.position.set(0, 0, 0.025);
  sigilHalo.scale.set(0.46, 0.46, 1);
  sigilGroup.add(sigilHalo);

  const sigilLight = new THREE.PointLight(0xd4122e, 1.25, 4.6, 1.4);
  sigilLight.position.set(0, 0, 0.18);
  sigilGroup.add(sigilLight);

  // Deep Pointed Hood & Void Face
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.84, 0.02);
  torsoGroup.add(neckPivot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.16, 0.02);
  neckPivot.add(headPivot);

  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.135, 14, 12)),
    voidFaceMat
  );
  headMesh.name = 'MonsterHead';
  headMesh.scale.set(0.88, 1.15, 0.92);
  headPivot.add(headMesh);

  const hoodCowl = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.44, 12, 1, true)),
    mantleMat
  );
  hoodCowl.position.set(0, 0.08, -0.04);
  hoodCowl.rotation.x = -0.32;
  headPivot.add(hoodCowl);

  const hoodRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.145, 0.026, 8, 16)),
    cloakMat
  );
  hoodRim.position.set(0, 0.01, 0.095);
  hoodRim.scale.set(0.92, 1.16, 1.0);
  headPivot.add(hoodRim);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.013, 8, 6));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, spectralEyeMat);
    eye.position.set(side * 0.038, 0.015, 0.105);
    headPivot.add(eye);
  }

  const eyeAnchor = new THREE.Object3D();
  eyeAnchor.position.set(0, 0.015, 0.125);
  headPivot.add(eyeAnchor);

  // Floating Draped Spectral Arms & Long Claws
  const sleeveGeo = trackGeo(new THREE.ConeGeometry(0.125, 0.56, 10, 1, true));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.42, 4, 8));
  const fingerGeo = trackGeo(new THREE.ConeGeometry(0.009, 0.22, 5));
  fingerGeo.rotateX(Math.PI);

  function buildSpectralArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.34, 0.72, 0.02);
    torsoGroup.add(shoulder);

    const upperSleeve = new THREE.Mesh(sleeveGeo, mantleMat);
    upperSleeve.position.set(0, -0.26, 0);
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.48, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, clawMat);
    forearm.position.set(0, -0.22, 0);
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.45, 0);
    elbow.add(hand);

    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(fingerGeo, clawMat);
      f.position.set((i - 1.5) * 0.022, -0.10, 0.01);
      f.rotation.z = (i - 1.5) * 0.12;
      f.rotation.x = -0.22;
      hand.add(f);
      fingers.push(f);
    }

    return { shoulder, elbow, hand, fingers };
  }

  const rightArm = buildSpectralArm(-1);
  const leftArm = buildSpectralArm(1);

  // 18 Orbiting Black Mist Particles Swirling Continuously Around Body
  const mistParticles = [];
  const smokeTex = getDarkSmokeTexture();
  const mistCount = 18;
  for (let i = 0; i < mistCount; i++) {
    const pMat = trackMat(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: i % 5 === 0 ? 0x260912 : 0x050509,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    );
    const sprite = new THREE.Sprite(pMat);
    const baseScale = 0.28 + (i % 4) * 0.11;
    sprite.scale.set(baseScale, baseScale, 1);
    bodyRoot.add(sprite);
    mistParticles.push({
      sprite,
      mat: pMat,
      angle: (i / mistCount) * Math.PI * 2,
      speed: (0.85 + (i % 5) * 0.24) * (i % 2 === 0 ? 1 : -1),
      radius: 0.42 + (i % 4) * 0.14,
      baseY: 0.10 + (i / mistCount) * 1.95,
      bobAmp: 0.10 + (i % 3) * 0.05,
      baseScale,
      phase: i * 1.13,
    });
  }

  bodyRoot.traverse((obj) => {
    if (obj.isMesh && obj !== sigilOuterRing && obj !== sigilInnerRing) {
      obj.castShadow = true;
      obj.receiveShadow = false;
    }
  });

  let elapsed = 0;
  let smoothBlinkDissolve = 0;

  const smooth = {
    hoverY: 0.30,
    bodyZ: 0,
    torsoX: 0.06,
    torsoZ: 0,
    neckX: 0,
    neckZ: 0,
    lShX: -0.25,
    lShZ: 0.22,
    lElbX: -0.35,
    rShX: -0.25,
    rShZ: -0.22,
    rElbX: -0.35,
  };

  function eyeWorldPos(out) {
    const target = out || new THREE.Vector3();
    group.updateWorldMatrix(true, false);
    eyeAnchor.getWorldPosition(target);
    return target;
  }

  function update(dt = 0.016, monsterState = {}) {
    const delta = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += delta;

    const state = (monsterState && monsterState.state) || 'patrol';
    const isBlinking = Boolean(monsterState && monsterState.blinking);
    const hasBlinkAlpha =
      monsterState && typeof monsterState.blinkAlpha === 'number';
    const stunProgress = Math.max(
      0,
      Math.min(1, Number(monsterState && monsterState.stunProgress) || 0)
    );

    const targetDissolve = hasBlinkAlpha
      ? Math.max(0, Math.min(1, 1 - monsterState.blinkAlpha))
      : isBlinking
        ? 0.88
        : 0;
    smoothBlinkDissolve +=
      (targetDissolve - smoothBlinkDissolve) * (1 - Math.exp(-12 * delta));
    const vis = 1 - smoothBlinkDissolve;

    const floatBob = Math.sin(elapsed * 2.1) * 0.065;
    let tHoverY = 0.35 + floatBob;
    let tBodyZ = 0;
    let tTorsoX = 0.06;
    let tTorsoZ = Math.sin(elapsed * 1.1) * 0.04;
    let tNeckX = 0;
    let tNeckZ = Math.sin(elapsed * 0.9) * 0.08;
    let tLShX = -0.28 + Math.sin(elapsed * 1.7) * 0.12;
    let tLShZ = 0.24 + Math.sin(elapsed * 1.2) * 0.06;
    let tLElbX = -0.40;
    let tRShX = -0.28 + Math.cos(elapsed * 1.7) * 0.12;
    let tRShZ = -0.24 - Math.cos(elapsed * 1.2) * 0.06;
    let tRElbX = -0.40;
    let sigilPower = 1.0;

    if (state === 'jumpscare') {
      tHoverY = 0.28;
      tBodyZ = 0.28;
      tTorsoX = 0.24;
      tNeckX = -0.18;
      tNeckZ = Math.sin(elapsed * 32) * 0.16;
      tLShX = -1.75;
      tLShZ = 0.55;
      tLElbX = -0.35;
      tRShX = -1.75;
      tRShZ = -0.55;
      tRElbX = -0.35;
      sigilPower = 2.4;
    } else if (state === 'stunned' || state === 'retreat') {
      tHoverY = 0.36 + Math.sin(elapsed * 6) * 0.04;
      tBodyZ = state === 'stunned' ? -0.14 : 0;
      tTorsoX = -0.14;
      tNeckX = 0.22;
      tLShX = -1.18;
      tLShZ = -0.24;
      tLElbX = -1.45;
      tRShX = -1.18;
      tRShZ = 0.24;
      tRElbX = -1.45;
      sigilPower = 0.45;
    } else if (state === 'chase') {
      tHoverY = 0.34 + Math.sin(elapsed * 3.8) * 0.06;
      tTorsoX = 0.26;
      tTorsoZ = Math.sin(elapsed * 3.2) * 0.06;
      tNeckX = -0.22;
      tLShX = -1.15 + Math.sin(elapsed * 4.5) * 0.18;
      tLShZ = 0.42;
      tLElbX = -0.38;
      tRShX = -1.15 + Math.cos(elapsed * 4.5) * 0.18;
      tRShZ = -0.42;
      tRElbX = -0.38;
      sigilPower = 1.65;
    }

    if (stunProgress > 0.02 && state !== 'stunned' && state !== 'retreat' && state !== 'jumpscare') {
      tNeckZ += Math.sin(elapsed * 30) * 0.12 * stunProgress;
      sigilPower += stunProgress * 0.9;
    }

    const k = 1 - Math.exp(-(state === 'jumpscare' ? 15 : 8) * delta);
    smooth.hoverY += (tHoverY - smooth.hoverY) * k;
    smooth.bodyZ += (tBodyZ - smooth.bodyZ) * k;
    smooth.torsoX += (tTorsoX - smooth.torsoX) * k;
    smooth.torsoZ += (tTorsoZ - smooth.torsoZ) * k;
    smooth.neckX += (tNeckX - smooth.neckX) * k;
    smooth.neckZ += (tNeckZ - smooth.neckZ) * k;
    smooth.lShX += (tLShX - smooth.lShX) * k;
    smooth.lShZ += (tLShZ - smooth.lShZ) * k;
    smooth.lElbX += (tLElbX - smooth.lElbX) * k;
    smooth.rShX += (tRShX - smooth.rShX) * k;
    smooth.rShZ += (tRShZ - smooth.rShZ) * k;
    smooth.rElbX += (tRElbX - smooth.rElbX) * k;

    bodyRoot.position.set(0, smooth.hoverY, smooth.bodyZ);
    bodyRoot.scale.set(
      1 - smoothBlinkDissolve * 0.35,
      1 + smoothBlinkDissolve * 0.18,
      1 - smoothBlinkDissolve * 0.35
    );
    torsoGroup.rotation.set(smooth.torsoX, 0, smooth.torsoZ);
    neckPivot.rotation.set(smooth.neckX, 0, smooth.neckZ);

    leftArm.shoulder.rotation.set(smooth.lShX, 0, smooth.lShZ);
    leftArm.elbow.rotation.x = smooth.lElbX;
    rightArm.shoulder.rotation.set(smooth.rShX, 0, smooth.rShZ);
    rightArm.elbow.rotation.x = smooth.rElbX;

    cloakMat.opacity = Math.max(0.06, 0.98 * vis);
    mantleMat.opacity = Math.max(0.06, 0.95 * vis);
    voidFaceMat.opacity = Math.max(0.06, vis);
    clawMat.opacity = Math.max(0.06, 0.96 * vis);
    spectralEyeMat.opacity = Math.max(0.08, 0.95 * vis);

    const heartbeat = 0.85 + 0.15 * Math.sin(elapsed * 3.6);
    sigilMat.emissiveIntensity = (2.7 * sigilPower * heartbeat) * Math.max(0.25, vis);
    sigilMat.opacity = Math.max(0.15, 0.98 * vis);
    sigilOuterRing.rotation.z = elapsed * 0.45;
    sigilInnerRing.rotation.z = -elapsed * 0.72;
    sigilCore.rotation.y = elapsed * 1.4;
    sigilHaloMat.opacity = (0.52 * sigilPower * heartbeat) * Math.max(0.2, vis);
    sigilLight.intensity = 1.25 * sigilPower * heartbeat * Math.max(0.25, vis);

    for (const h of hemStrips) {
      h.mesh.rotation.x = Math.sin(elapsed * 2.8 + h.phase) * 0.18 + (state === 'chase' ? -0.22 : 0);
    }

    const swirlBoost = (state === 'chase' ? 1.8 : 1.0) + smoothBlinkDissolve * 2.6;
    const radiusBoost = 1 + smoothBlinkDissolve * 0.85;
    const scaleBoost = 1 + smoothBlinkDissolve * 0.9;

    for (const p of mistParticles) {
      p.angle += delta * p.speed * swirlBoost;
      const r = p.radius * radiusBoost;
      p.sprite.position.set(
        Math.cos(p.angle) * r,
        p.baseY + Math.sin(elapsed * 2.1 + p.phase) * p.bobAmp,
        Math.sin(p.angle) * r * 0.85
      );
      const sc = p.baseScale * scaleBoost;
      p.sprite.scale.set(sc, sc, 1);
      p.mat.opacity = Math.min(0.88, 0.56 + smoothBlinkDissolve * 0.32);
    }
  }

  function dispose() {
    if (group.parent) group.parent.remove(group);
    for (const geo of ownedGeos) geo.dispose();
    for (const mat of ownedMats) mat.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}

/**
 * Factory for Silent Mist monsters (all facing +Z).
 * Accepts EITHER a chapter number (1..5) OR an explicit monsterType string:
 * - 1 / 'shadow': "Bóng Đen Hành Lang" (2.60m tall shadow entity)
 * - 2 / 'blind_bandaged': "Kẻ Mù Băng Gạc" (~2.05m hunched blind hospital patient)
 * - 3 / 'mimic': "Kẻ Giả Dạng" (~1.78m human-sized mimic with shadow face & contorting limbs)
 * - 4 / 'mine_stalker': "Bóng Đêm Hầm Mỏ" (~2.35m hulking miner with blinking red headlamp & dragging iron bar)
 * - 5 / 'mist_entity': "Thực Thể Rừng Sương" (hovering +30cm cloaked entity with orbiting black mist & crimson sigil)
 */
export function createMonsterModel(chapterOrType = 1) {
  if (typeof chapterOrType === 'string') {
    const type = chapterOrType.trim().toLowerCase();
    if (type === 'snatcher') return createSnatcherModel();
    if (type === 'blind_bandaged') return createBlindBandagedMonster();
    if (type === 'mimic') return createMimicMonster();
    if (type === 'mine_stalker') return createMineStalkerMonster();
    if (type === 'mist_entity') return createMistEntityMonster();
    return createShadowMonster(1);
  }

  const ch = Math.max(1, Math.min(5, Math.floor(chapterOrType) || 1));
  if (ch === 2) return createBlindBandagedMonster();
  if (ch === 3) return createMimicMonster();
  if (ch === 4) return createMineStalkerMonster();
  if (ch === 5) return createMistEntityMonster();
  return createShadowMonster(ch);
}
