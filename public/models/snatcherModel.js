// Secondary Abduction Monster: "Kẻ Kéo Bóng" (The Snatcher)
// Hunched translucent dark-purple silhouette (opacity ~0.85), orbiting purple smoke particles,
// extra-long arms constantly outstretched forward (+Z) ready to grab, swirling black vortex face with pale-purple glow rim.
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
  grad.addColorStop(0.0, 'rgba(182, 108, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(116, 48, 194, 0.36)');
  grad.addColorStop(0.8, 'rgba(52, 18, 96, 0.12)');
  grad.addColorStop(1.0, 'rgba(28, 10, 56, 0.0)');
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

  // Translucent dark black-violet body (opacity ~0.85)
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160c24,
      emissive: 0x261040,
      emissiveIntensity: 0.42,
      roughness: 0.78,
      metalness: 0.12,
      transparent: true,
      opacity: 0.85,
    })
  );

  const cloakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11081c,
      emissive: 0x1e0c36,
      emissiveIntensity: 0.35,
      roughness: 0.86,
      metalness: 0.08,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    })
  );

  const clawMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b1644,
      emissive: 0x5c2c94,
      emissiveIntensity: 0.55,
      roughness: 0.52,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    })
  );

  const vortexCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x030106,
      transparent: true,
      opacity: 0.96,
    })
  );

  const vortexRimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc27dff,
      transparent: true,
      opacity: 0.92,
    })
  );

  const vortexSwirlMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x8e44e8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Pelvis & slightly hunched posture (~2.05m tall)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.98, 0);
  bodyRoot.add(pelvis);

  const pelvisMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.22)), bodyMat);
  pelvis.add(pelvisMesh);

  // Slender dark-violet legs
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.06, 0.36, 5, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.38, 5, 8));
  const buildLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, -0.04, 0);
    pelvis.add(hip);
    const thigh = new THREE.Mesh(thighGeo, bodyMat);
    thigh.position.set(0, -0.22, 0);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.46, 0);
    hip.add(knee);
    const shin = new THREE.Mesh(shinGeo, bodyMat);
    shin.position.set(0, -0.23, 0);
    knee.add(shin);
    return { hip, knee };
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Hunched forward torso leaning aggressively toward +Z
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  spine.rotation.x = 0.28; // hunched forward
  pelvis.add(spine);

  const chest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.14, 0.62, 10)), bodyMat);
  chest.position.set(0, 0.32, 0.02);
  spine.add(chest);

  // Tattered shadowy violet drape strips hanging from shoulders & back
  const stripGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.92));
  const backStrips = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i - 2) * 0.42;
    const strip = new THREE.Mesh(stripGeo, cloakMat);
    strip.position.set(Math.sin(angle) * 0.22, 0.08, -Math.cos(angle) * 0.16);
    strip.rotation.y = Math.PI + angle;
    spine.add(strip);
    backStrips.push({ mesh: strip, phase: i * 1.1 });
  }

  // Head: Deep black swirling vortex socket with pale-purple glowing rim
  const neck = new THREE.Group();
  neck.position.set(0, 0.66, 0.08);
  spine.add(neck);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 14, 12)), bodyMat);
  headMesh.scale.set(0.95, 1.15, 0.95);
  headMesh.position.set(0, 0.16, 0.05);
  neck.add(headMesh);

  // Deep recessed black vortex face on +Z
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.16, 0.21);
  neck.add(faceGroup);

  const vortexHole = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.125, 24)), vortexCoreMat);
  faceGroup.add(vortexHole);

  const outerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.132, 0.016, 10, 28)), vortexRimMat);
  faceGroup.add(outerRim);

  // Spinning inner vortex spiral arcs
  const swirlGroup = new THREE.Group();
  swirlGroup.position.z = 0.008;
  faceGroup.add(swirlGroup);
  for (let r = 0; r < 3; r++) {
    const radius = 0.038 + r * 0.032;
    const arc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius, 0.007, 6, 16, Math.PI * 1.25)),
      vortexSwirlMat
    );
    arc.rotation.z = r * 2.1;
    swirlGroup.add(arc);
  }

  // Soft pale-purple face aura light
  const faceLight = new THREE.PointLight(0xb266ff, 1.35, 6.5, 1.5);
  faceLight.position.set(0, 0.16, 0.36);
  neck.add(faceLight);

  // EXTRA-LONG OUTSTRETCHED ARMS ALWAYS REACHING STRAIGHT FORWARD (+Z) READY TO GRAB!
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.62, 5, 8));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.68, 5, 8));
  const fingerGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.012, 0.24, 5));

  const buildGrabbingArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.25, 0.56, 0.05);
    // Point straight forward (+Z): rotate around X by -PI/2 (-1.57)
    shoulder.rotation.set(-Math.PI * 0.56, side * 0.12, side * 0.08);
    spine.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, bodyMat);
    upper.position.set(0, -0.34, 0);
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.68, 0);
    elbow.rotation.set(-0.22, 0, -side * 0.08);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(forearmGeo, bodyMat);
    lower.position.set(0, -0.36, 0);
    elbow.add(lower);

    const hand = new THREE.Group();
    hand.position.set(0, -0.74, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.11, 0.045)), clawMat);
    hand.add(palm);

    const fingers = [];
    for (let f = 0; f < 5; f++) {
      const fPivot = new THREE.Group();
      const spread = (f - 2) * 0.022;
      fPivot.position.set(spread, -0.05, 0.01);
      fPivot.rotation.set(0.28, 0, (f - 2) * 0.14);
      const finger = new THREE.Mesh(fingerGeo, clawMat);
      finger.position.set(0, -0.11, 0);
      fPivot.add(finger);
      hand.add(fPivot);
      fingers.push(fPivot);
    }

    return { shoulder, elbow, hand, fingers };
  };

  const leftArm = buildGrabbingArm(-1);
  const rightArm = buildGrabbingArm(1);

  // Orbiting translucent purple smoke particles around body
  const smokeTex = getPurpleSmokeTexture();
  const smokeMat = trackMat(
    smokeTex
      ? new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xb86eff,
          transparent: true,
          opacity: 0.48,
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
      baseY: 0.35 + (i / 16) * 1.55,
      speed: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 5) * 0.22),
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

    const st = monsterState.state || 'patrol';
    const isHidden = Boolean(monsterState.hidden) || st === 'hidden';
    const isVanishing = st === 'vanish';
    const isChasing = st === 'chase' || st === 'abducting' || st === 'jumpscare';
    const speed = Number(monsterState.speed) || 0;

    if (isHidden) {
      group.visible = false;
      faceLight.intensity = 0;
      return;
    }

    group.visible = true;

    // Smooth dissolve shrink/fade when vanishing into purple smoke
    const targetVanish = isVanishing ? 0.05 : 1.0;
    vanishScale += (targetVanish - vanishScale) * Math.min(1, safeDt * 6.5);
    bodyRoot.scale.setScalar(Math.max(0.05, vanishScale));
    bodyMat.opacity = 0.85 * vanishScale;
    cloakMat.opacity = 0.82 * vanishScale;
    clawMat.opacity = 0.88 * vanishScale;

    // Swirling vortex face animation
    swirlGroup.rotation.z -= safeDt * (isChasing ? 5.6 : 2.6);
    const pulse = 0.82 + 0.18 * Math.sin(elapsed * (isChasing ? 12 : 4.2));
    vortexRimMat.opacity = 0.92 * vanishScale * pulse;
    faceLight.intensity = (isChasing ? 2.2 : 1.35) * vanishScale * pulse;

    // Hunched gliding stride
    const strideFreq = isChasing ? 7.5 : 4.0;
    const strideAmp = Math.min(0.45, speed * 0.12);
    const s = Math.sin(elapsed * strideFreq);
    leftLeg.hip.rotation.x = s * strideAmp;
    rightLeg.hip.rotation.x = -s * strideAmp;
    leftLeg.knee.rotation.x = Math.max(0, -s * strideAmp * 0.9);
    rightLeg.knee.rotation.x = Math.max(0, s * strideAmp * 0.9);

    pelvis.position.y = 0.98 + Math.abs(Math.cos(elapsed * strideFreq)) * 0.04;
    spine.rotation.x = (isChasing ? 0.36 : 0.28) + Math.sin(elapsed * 2.4) * 0.04;
    neck.rotation.z = Math.sin(elapsed * 2.1) * 0.14;

    // Outstretched long grabbing arms lunging & clawing forward (+Z)
    const reachWave = Math.sin(elapsed * (isChasing ? 9.5 : 3.6));
    leftArm.shoulder.rotation.x = -Math.PI * 0.56 + reachWave * (isChasing ? 0.18 : 0.08);
    rightArm.shoulder.rotation.x = -Math.PI * 0.56 - reachWave * (isChasing ? 0.18 : 0.08);
    leftArm.elbow.rotation.x = -0.18 + Math.sin(elapsed * 5.2) * 0.08;
    rightArm.elbow.rotation.x = -0.18 - Math.sin(elapsed * 5.2) * 0.08;

    const clawCurl = isChasing ? 0.45 + 0.22 * Math.sin(elapsed * 14) : 0.26 + 0.08 * Math.sin(elapsed * 4);
    for (const f of leftArm.fingers) f.rotation.x = clawCurl;
    for (const f of rightArm.fingers) f.rotation.x = clawCurl;

    // Flowing tattered cloak strips
    for (const bs of backStrips) {
      bs.mesh.rotation.x = 0.18 + Math.sin(elapsed * 3.8 + bs.phase) * 0.14;
    }

    // Orbiting purple smoke particles
    for (const sp of smokeParticles) {
      sp.angle += sp.speed * safeDt * (isVanishing ? 2.6 : 1.0);
      const r = sp.radius * (isVanishing ? 1.65 : 1.0);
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
