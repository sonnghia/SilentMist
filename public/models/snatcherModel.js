// Secondary Abduction Monster: "Kẻ Kéo Bóng" (The Snatcher) — Upgraded Terrifying Visuals
// Grotesque hunched/crawling dark-violet silhouette (opacity ~0.85), writhing shadow tendrils behind back,
// hollow black vortex face with glowing crimson-purple cracked veins & inner jagged fangs,
// elongated bony outstretched grabbing arms with dried bloodstains, and eerie shadow glitch/flicker.
import * as THREE from 'three';

let sharedPurpleSmokeTexture = null;

function getPurpleSmokeTexture() {
  if (sharedPurpleSmokeTexture) return sharedPurpleSmokeTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(186, 78, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(128, 32, 180, 0.36)');
  grad.addColorStop(0.8, 'rgba(56, 12, 86, 0.14)');
  grad.addColorStop(1.0, 'rgba(26, 6, 48, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedPurpleSmokeTexture = tex;
  return tex;
}

export function createSnatcherModel() {
  const group = new THREE.Group();
  group.name = 'Monster_KeKeoBong_Snatcher';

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

  // Translucent dark black-violet tattered body (opacity ~0.85)
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14081e,
      emissive: 0x260c38,
      emissiveIntensity: 0.42,
      roughness: 0.78,
      metalness: 0.12,
      transparent: true,
      opacity: 0.85,
    })
  );

  const tendrilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0c0416,
      emissive: 0x3b105c,
      emissiveIntensity: 0.48,
      roughness: 0.82,
      transparent: true,
      opacity: 0.82,
    })
  );

  const boneArmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d1838,
      emissive: 0x421454,
      emissiveIntensity: 0.35,
      roughness: 0.62,
      transparent: true,
      opacity: 0.88,
    })
  );

  const driedBloodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52060c,
      emissive: 0x300308,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
    })
  );

  const fangMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8c8ba,
      emissive: 0x4a1026,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );

  const vortexCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x020004 })
  );

  const veinGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0388c, // glowing crimson-purple cracked veins
      transparent: true,
      opacity: 0.94,
    })
  );

  const vortexRimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc26eff,
      transparent: true,
      opacity: 0.92,
    })
  );

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Grotesque hunched/crawling forward posture (~1.95m tall)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.90, 0);
  bodyRoot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.22)), bodyMat);
  pelvis.add(pelvisMesh);

  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.056, 0.34, 5, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.38, 5, 8));
  const buildLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, -0.04, 0);
    hip.rotation.x = -0.26;
    pelvis.add(hip);
    const thigh = new THREE.Mesh(thighGeo, bodyMat);
    thigh.position.set(0, -0.21, 0);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    knee.rotation.x = 0.42;
    hip.add(knee);
    const shin = new THREE.Mesh(shinGeo, bodyMat);
    shin.position.set(0, -0.22, 0);
    knee.add(shin);
    return { hip, knee };
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Deeply bent hunched spine
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  spine.rotation.x = 0.52;
  pelvis.add(spine);

  const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.13, 0.64, 10)), bodyMat);
  chest.position.set(0, 0.32, 0.02);
  spine.add(chest);

  // 7 Writhing Multi-Segment Shadow Tendrils undulating behind its back!
  const tendrilSegGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.34, 4, 7));
  const tendrils = [];
  for (let i = 0; i < 7; i++) {
    const spread = (i - 3) * 0.34;
    const tBase = new THREE.Group();
    tBase.position.set(Math.sin(spread) * 0.2, 0.42 - Math.abs(i - 3) * 0.05, -0.14);
    tBase.rotation.set(-0.65 - (i % 2) * 0.25, spread, spread * 0.45);
    spine.add(tBase);

    const seg1 = new THREE.Mesh(tendrilSegGeo, tendrilMat);
    seg1.position.set(0, 0.2, 0);
    tBase.add(seg1);

    const tMid = new THREE.Group();
    tMid.position.set(0, 0.4, 0);
    tBase.add(tMid);

    const seg2 = new THREE.Mesh(tendrilSegGeo, tendrilMat);
    seg2.scale.set(0.74, 1.05, 0.74);
    seg2.position.set(0, 0.2, 0);
    tMid.add(seg2);

    const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.32, 5)), tendrilMat);
    tip.position.set(0, 0.52, 0);
    tMid.add(tip);

    tendrils.push({ base: tBase, mid: tMid, baseRotX: tBase.rotation.x, baseRotZ: tBase.rotation.z, phase: i * 1.15 });
  }

  // Head: Hollow Black Vortex Pit + Crimson-Purple Cracked Veins + Hidden Ring of Sharp Fangs
  const neck = new THREE.Group();
  neck.position.set(0, 0.66, 0.10);
  neck.rotation.x = -0.35; // lifts vortex face straight toward victim despite hunched back
  spine.add(neck);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.20, 14, 12)), bodyMat);
  headMesh.scale.set(0.96, 1.18, 0.96);
  headMesh.position.set(0, 0.15, 0.05);
  neck.add(headMesh);

  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.15, 0.22);
  neck.add(faceGroup);

  const vortexHole = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.138, 24)), vortexCoreMat);
  faceGroup.add(vortexHole);

  const outerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.144, 0.016, 10, 28)), vortexRimMat);
  faceGroup.add(outerRim);

  // Glowing crimson-purple cracked veins radiating outward from the hollow face
  const veinGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.095, 0.008));
  for (let v = 0; v < 8; v++) {
    const a = (v / 8) * Math.PI * 2 + 0.2;
    const vein = new THREE.Mesh(veinGeo, veinGlowMat);
    vein.position.set(Math.cos(a) * 0.155, Math.sin(a) * 0.155, -0.006);
    vein.rotation.z = a + Math.PI * 0.5 + ((v % 2 === 0 ? 1 : -1) * 0.22);
    faceGroup.add(vein);
  }

  // Spinning vortex spirals + inner jagged teeth lurking inside the black pit!
  const swirlGroup = new THREE.Group();
  swirlGroup.position.z = 0.008;
  faceGroup.add(swirlGroup);
  for (let r = 0; r < 3; r++) {
    const arc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.04 + r * 0.034, 0.008, 6, 16, Math.PI * 1.2)),
      veinGlowMat
    );
    arc.rotation.z = r * 2.1;
    swirlGroup.add(arc);
  }

  const innerFangGeo = trackGeo(new THREE.ConeGeometry(0.012, 0.058, 4));
  const fangRing = new THREE.Group();
  fangRing.position.z = 0.012;
  faceGroup.add(fangRing);
  for (let f = 0; f < 12; f++) {
    const a = (f / 12) * Math.PI * 2;
    const fang = new THREE.Mesh(innerFangGeo, fangMat);
    fang.position.set(Math.cos(a) * 0.118, Math.sin(a) * 0.118, 0);
    fang.rotation.z = a + Math.PI * 0.5; // points sharply inward toward vortex center!
    fangRing.add(fang);
  }

  const faceLight = new THREE.PointLight(0xc438ff, 1.4, 6.5, 1.5);
  faceLight.position.set(0, 0.15, 0.36);
  neck.add(faceLight);

  // Unnaturally Elongated Bony Arms Reaching Forward (+Z) with Dried Bloodstains & Sharp Claws
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.68, 5, 8));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.030, 0.74, 5, 8));
  const fingerGeo = trackGeo(new THREE.ConeGeometry(0.009, 0.28, 5));
  fingerGeo.rotateX(Math.PI);

  const buildGrabbingArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.26, 0.56, 0.06);
    shoulder.rotation.set(-Math.PI * 0.72, side * 0.14, side * 0.12);
    spine.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, boneArmMat);
    upper.position.set(0, -0.36, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.72, 0);
    elbow.rotation.set(-0.26, 0, -side * 0.1);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(forearmGeo, boneArmMat);
    lower.position.set(0, -0.38, 0);
    elbow.add(lower);

    // Dried blood smear wrapping forearm & wrist
    const bloodWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.034, 0.031, 0.26, 8)),
      driedBloodMat
    );
    bloodWrap.position.set(0, -0.58, 0);
    elbow.add(bloodWrap);

    const hand = new THREE.Group();
    hand.position.set(0, -0.78, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.11, 0.04)), driedBloodMat);
    hand.add(palm);

    const fingers = [];
    for (let f = 0; f < 5; f++) {
      const fPivot = new THREE.Group();
      const spread = (f - 2) * 0.022;
      fPivot.position.set(spread, -0.05, 0.01);
      fPivot.rotation.set(0.32, 0, (f - 2) * 0.15);
      const finger = new THREE.Mesh(fingerGeo, fangMat);
      finger.position.set(0, -0.13, 0);
      fPivot.add(finger);
      hand.add(fPivot);
      fingers.push(fPivot);
    }

    return { shoulder, elbow, hand, fingers };
  };

  const leftArm = buildGrabbingArm(-1);
  const rightArm = buildGrabbingArm(1);

  // Orbiting translucent purple smoke particles
  const smokeTex = getPurpleSmokeTexture();
  const smokeMat = trackMat(
    smokeTex
      ? new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xc266ff,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      : new THREE.MeshBasicMaterial({
          color: 0x9b4dff,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
  );

  const smokeParticles = [];
  const smokeSphereGeo = smokeTex ? null : trackGeo(new THREE.SphereGeometry(0.11, 6, 6));
  for (let i = 0; i < 16; i++) {
    const p = smokeTex ? new THREE.Sprite(smokeMat) : new THREE.Mesh(smokeSphereGeo, smokeMat);
    const scale = 0.28 + (i % 4) * 0.12;
    if (smokeTex) p.scale.set(scale, scale, 1);
    else p.scale.setScalar(scale);
    group.add(p);
    smokeParticles.push({
      obj: p,
      angle: (i / 16) * Math.PI * 2,
      radius: 0.48 + (i % 3) * 0.22,
      baseY: 0.32 + (i / 16) * 1.48,
      speed: (i % 2 === 0 ? 1 : -1) * (0.95 + (i % 5) * 0.22),
      phase: i * 0.8,
    });
  }

  let elapsed = 0;
  let vanishScale = 1.0;

  function eyeWorldPos(out = new THREE.Vector3()) {
    group.updateMatrixWorld(true);
    faceGroup.getWorldPosition(out);
    return out;
  }

  function update(dt = 0.016, monsterState = {}) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += safeDt;

    const st = monsterState.state || 'lurk';
    const isHidden = Boolean(monsterState.hidden) || st === 'hidden';
    const isVanishing = st === 'vanish';
    const isJumpscare = st === 'jumpscare' || st === 'abducting' || st === 'chase';

    if (isHidden) {
      group.visible = false;
      faceLight.intensity = 0;
      return;
    }

    group.visible = true;

    // Subtle shadow glitch/flicker when lurking in the dark!
    const glitchWave = Math.sin(elapsed * 37.3) * Math.sin(elapsed * 13.7);
    const isGlitching = !isJumpscare && glitchWave > 0.78;
    const glitchOpacityMul = isGlitching ? 0.35 : 1.0;
    bodyRoot.position.x = isGlitching ? (Math.sin(elapsed * 95) * 0.065) : 0;

    const targetVanish = isVanishing ? 0.05 : 1.0;
    vanishScale += (targetVanish - vanishScale) * Math.min(1, safeDt * 6.5);
    bodyRoot.scale.setScalar(Math.max(0.05, vanishScale));
    bodyMat.opacity = 0.85 * vanishScale * glitchOpacityMul;
    tendrilMat.opacity = 0.82 * vanishScale * glitchOpacityMul;
    boneArmMat.opacity = 0.88 * vanishScale * glitchOpacityMul;

    // Swirling vortex + snapping inner fangs
    swirlGroup.rotation.z -= safeDt * (isJumpscare ? 9.2 : 3.2);
    fangRing.rotation.z += safeDt * (isJumpscare ? 4.5 : 0.8);
    const fangExpand = isJumpscare ? 1.18 + Math.sin(elapsed * 28) * 0.1 : 1.0;
    fangRing.scale.setScalar(fangExpand);

    const pulse = 0.82 + 0.18 * Math.sin(elapsed * (isJumpscare ? 20 : 4.6));
    vortexRimMat.opacity = 0.92 * vanishScale * pulse;
    veinGlowMat.opacity = (isJumpscare ? 1.0 : 0.86) * vanishScale * pulse;
    faceLight.intensity = (isJumpscare ? 2.6 : 1.35) * vanishScale * pulse;

    // Grotesque twitching posture & outstretched grabbing arms
    pelvis.position.y = 0.90 + Math.sin(elapsed * 2.8) * 0.035;
    spine.rotation.x = (isJumpscare ? 0.34 : 0.52) + Math.sin(elapsed * 3.1) * 0.05;
    neck.rotation.z = Math.sin(elapsed * 3.7) * 0.18 + (isGlitching ? 0.25 : 0);

    const reachWave = Math.sin(elapsed * (isJumpscare ? 14 : 3.4));
    leftArm.shoulder.rotation.x = -Math.PI * 0.72 + reachWave * (isJumpscare ? 0.22 : 0.08);
    rightArm.shoulder.rotation.x = -Math.PI * 0.72 - reachWave * (isJumpscare ? 0.22 : 0.08);

    const clawCurl = isJumpscare ? 0.55 + 0.24 * Math.sin(elapsed * 18) : 0.3 + 0.1 * Math.sin(elapsed * 4.5);
    for (const f of leftArm.fingers) f.rotation.x = clawCurl;
    for (const f of rightArm.fingers) f.rotation.x = clawCurl;

    // Writhing shadow tendrils behind back
    for (const td of tendrils) {
      td.base.rotation.x = td.baseRotX + Math.sin(elapsed * (isJumpscare ? 8.5 : 3.2) + td.phase) * 0.26;
      td.base.rotation.z = td.baseRotZ + Math.cos(elapsed * (isJumpscare ? 7.2 : 2.6) + td.phase) * 0.22;
      td.mid.rotation.x = Math.sin(elapsed * 4.5 + td.phase * 1.4) * 0.42;
    }

    // Orbiting purple smoke particles
    for (const sp of smokeParticles) {
      sp.angle += sp.speed * safeDt * (isVanishing ? 2.8 : 1.0);
      const r = sp.radius * (isVanishing ? 1.7 : 1.0);
      sp.obj.position.set(
        Math.cos(sp.angle) * r,
        sp.baseY + Math.sin(elapsed * 2.3 + sp.phase) * 0.18,
        Math.sin(sp.angle) * r + 0.12
      );
    }
  }

  function dispose() {
    for (const g of ownedGeos) g.dispose();
    for (const m of ownedMats) m.dispose();
  }

  return { group, headMesh, eyeWorldPos, update, dispose };
}
