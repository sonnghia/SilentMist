// Procedural 3D world builder for Silent Mist (Browser only — imports Three.js)

import * as THREE from 'three';
import { BREAKER_COLORS } from '../engine/constants.js';
import {
  createChapterTextureSet,
  createKeypadClueTexture,
  createUvSymbolTexture,
  createSymbolSwitchTexture,
  createRoomSignTexture,
  createStationLabelTexture,
  createColorDiagramTexture,
  createGeneratorSignTexture,
} from './textures.js';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V'];
const POOL_LIGHT_COUNT = 8;

/**
 * Builds the entire atmospheric 3D level from mapData and returns worldView.
 *
 * @param {THREE.Scene} scene
 * @param {object} mapData - output of generateLevelMap(level)
 * @returns {object} worldView
 */
export function buildMap3D(scene, mapData) {
  const group = new THREE.Group();
  group.name = `SilentMist_Level_${mapData.level}`;

  const geometries = [];
  const materials = [];
  const extraTextures = [];

  function trackGeo(g) {
    geometries.push(g);
    return g;
  }
  function trackMat(m) {
    materials.push(m);
    return m;
  }
  function trackTex(t) {
    extraTextures.push(t);
    return t;
  }

  const chapterInfo = mapData.config?.chapterInfo || { chapter: 1 };
  const isBlackout = Boolean(mapData.config?.isBlackout);
  const hasHospitalAlarm = Boolean(mapData.config?.hasHospitalAlarm);
  const hasTrailingBlackout = Boolean(mapData.config?.hasTrailingBlackout);
  const baseLightHex = chapterInfo.lightColor ?? 0xcfe2ff;
  const baseLightColor = new THREE.Color(baseLightHex);
  const alarmRedColor = new THREE.Color(0xff1e1e);
  const doomsdayCrimsonColor = new THREE.Color(0xd91822);
  const tempLightColor = new THREE.Color();

  const textures = createChapterTextureSet(chapterInfo);

  const ts = mapData.tileSize || 4.0;
  const wh = mapData.wallHeight || 3.6;

  // Shared materials
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262c33, roughness: 0.55, metalness: 0.65 })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a959c, roughness: 0.35, metalness: 0.78 })
  );
  const rustPipeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3c2e, roughness: 0.72, metalness: 0.58 })
  );
  const redValveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.5, metalness: 0.55 })
  );
  const dieselOliveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4534, roughness: 0.65, metalness: 0.45 })
  );
  const oilBarrelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x452d25, roughness: 0.6, metalness: 0.52 })
  );
  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x231d19, roughness: 0.95, metalness: 0.03 })
  );
  const mossyStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x343b34, roughness: 0.9, metalness: 0.06 })
  );
  const woodPropMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 0.82, metalness: 0.08 })
  );
  const darkTimberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2e2017, roughness: 0.88, metalness: 0.05 })
  );
  const hospitalMattressMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa4ad9e, roughness: 0.92, metalness: 0.02 })
  );
  const beddingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x59423a, roughness: 0.9, metalness: 0.03 })
  );
  const pillowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc4bca8, roughness: 0.92, metalness: 0.02 })
  );
  const lockerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.locker, roughness: 0.62, metalness: 0.58 })
  );
  const lockerInsideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161c20,
      roughness: 0.78,
      metalness: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const doorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.woodDoor, roughness: 0.78, metalness: 0.1 })
  );
  const doorFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x241a13, roughness: 0.85, metalness: 0.1 })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc29c4a, roughness: 0.35, metalness: 0.82 })
  );
  const exitDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.exitDoor, roughness: 0.55, metalness: 0.6 })
  );
  const blackboardMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.blackboard, roughness: 0.9, metalness: 0.05 })
  );
  const whiteboardPropMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.whiteboard, roughness: 0.6, metalness: 0.05 })
  );
  const stoneTabletMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.stoneTablet, roughness: 0.88, metalness: 0.05 })
  );
  const debrisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d2c2a, roughness: 0.95, metalness: 0.05 })
  );

  // Track Ch5 paper lanterns so Màn 50 doomsdayFactor tints them crimson too
  const lanternMats = [];

  // =========================================================================
  // 1. FLOORS & CEILINGS
  // =========================================================================
  for (let r = 0; r < mapData.gridRows; r++) {
    let c = 0;
    while (c < mapData.gridCols) {
      if (mapData.grid[r][c] === 0) {
        c++;
        continue;
      }
      const startC = c;
      while (c < mapData.gridCols && mapData.grid[r][c] > 0) c++;
      const span = c - startC;
      const stripW = span * ts;
      const cx = (startC + span * 0.5) * ts;
      const cz = (r + 0.5) * ts;

      const fTex = trackTex(textures.floor.clone());
      fTex.repeat.set(span, 1);
      fTex.needsUpdate = true;
      const floorMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(stripW, ts)),
        trackMat(new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.86, metalness: 0.08 }))
      );
      floorMesh.rotation.x = -Math.PI * 0.5;
      floorMesh.position.set(cx, 0, cz);
      floorMesh.receiveShadow = true;
      group.add(floorMesh);

      const cTex = trackTex(textures.ceiling.clone());
      cTex.repeat.set(span, 1);
      cTex.needsUpdate = true;
      const ceilMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(stripW, ts)),
        trackMat(new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.92, metalness: 0.05 }))
      );
      ceilMesh.rotation.x = Math.PI * 0.5;
      ceilMesh.position.set(cx, wh, cz);
      group.add(ceilMesh);
    }
  }

  // =========================================================================
  // 2. WALLS
  // =========================================================================
  const wallMatCache = new Map();
  function getWallMaterial(repeatLen) {
    const key = repeatLen.toFixed(2);
    if (wallMatCache.has(key)) return wallMatCache.get(key);
    const wTex = trackTex(textures.wall.clone());
    wTex.repeat.set(Math.max(0.25, repeatLen), 1);
    wTex.needsUpdate = true;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.88, metalness: 0.06 })
    );
    wallMatCache.set(key, mat);
    return mat;
  }

  for (const w of mapData.walls) {
    const sizeX = Math.max(0.05, w.maxX - w.minX);
    const sizeZ = Math.max(0.05, w.maxZ - w.minZ);
    const longSide = Math.max(sizeX, sizeZ);
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sizeX, wh, sizeZ)),
      getWallMaterial(longSide / ts)
    );
    mesh.position.set((w.minX + w.maxX) * 0.5, wh * 0.5, (w.minZ + w.maxZ) * 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // =========================================================================
  // 3. INTERACTIVE DOORS + TRANSOM LINTELS
  // =========================================================================
  const interactables = [];
  const doorEntries = new Map();
  const doorHeight = 2.36;
  const lintelHeight = Math.max(0.2, wh - doorHeight);

  for (const door of mapData.doors) {
    const doorRoot = new THREE.Group();
    doorRoot.position.set(door.position.x, 0, door.position.z);
    doorRoot.rotation.y = door.yaw;

    const lintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(door.width + 0.08, lintelHeight, 0.25)),
      getWallMaterial(door.width / ts)
    );
    lintel.position.set(0, doorHeight + lintelHeight * 0.5, 0);
    doorRoot.add(lintel);

    const jambGeo = trackGeo(new THREE.BoxGeometry(0.08, doorHeight, 0.28));
    const leftJamb = new THREE.Mesh(jambGeo, doorFrameMat);
    leftJamb.position.set(-door.width * 0.5 + 0.02, doorHeight * 0.5, 0);
    const rightJamb = new THREE.Mesh(jambGeo, doorFrameMat);
    rightJamb.position.set(door.width * 0.5 - 0.02, doorHeight * 0.5, 0);
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(door.width, 0.08, 0.28)),
      doorFrameMat
    );
    topBar.position.set(0, doorHeight - 0.02, 0);
    doorRoot.add(leftJamb, rightJamb, topBar);

    if (door.roomName) {
      const signTex = trackTex(createRoomSignTexture(door.roomName));
      const signMat = trackMat(
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65, metalness: 0.2 })
      );
      const signGeo = trackGeo(new THREE.PlaneGeometry(0.76, 0.2));
      const signFront = new THREE.Mesh(signGeo, signMat);
      signFront.position.set(0, doorHeight + 0.26, 0.135);
      const signBack = new THREE.Mesh(signGeo, signMat);
      signBack.position.set(0, doorHeight + 0.26, -0.135);
      signBack.rotation.y = Math.PI;
      doorRoot.add(signFront, signBack);
    }

    const leafW = door.width - 0.1;
    const pivot = new THREE.Group();
    pivot.position.set(-leafW * 0.5, 0, 0);

    const leaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leafW, doorHeight - 0.04, 0.075)),
      doorMat
    );
    leaf.position.set(leafW * 0.5, (doorHeight - 0.04) * 0.5, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    const handleGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.035, 0.14));
    const handle = new THREE.Mesh(handleGeo, brassMat);
    handle.position.set(leafW - 0.14, 1.04, 0);
    pivot.add(handle);

    doorRoot.add(pivot);
    group.add(doorRoot);

    const interactable = {
      id: door.id,
      kind: 'door',
      label: door.open ? `Đóng cửa ${door.roomName}` : `Mở cửa ${door.roomName}`,
      position: { x: door.position.x, y: 1.2, z: door.position.z },
      radius: 2.3,
      data: door,
    };
    interactables.push(interactable);

    doorEntries.set(door.id, {
      door,
      pivot,
      currentAngle: door.open ? Math.PI * 0.48 : 0,
      targetAngle: door.open ? Math.PI * 0.48 : 0,
      interactable,
    });
  }

  // =========================================================================
  // 4. INTERACTIVE HIDING LOCKERS
  // =========================================================================
  const lockerEntries = new Map();
  for (const locker of mapData.lockers) {
    const root = new THREE.Group();
    root.position.set(locker.position.x, 0, locker.position.z);
    root.rotation.y = locker.yaw;

    const w = 0.84;
    const h = 2.12;
    const d = 0.68;
    const thick = 0.04;

    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, thick)), lockerInsideMat);
    back.position.set(0, h * 0.5, -d * 0.5 + thick * 0.5);
    const leftSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(thick, h, d)), lockerMat);
    leftSide.position.set(-w * 0.5 + thick * 0.5, h * 0.5, 0);
    leftSide.castShadow = true;
    const rightSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(thick, h, d)), lockerMat);
    rightSide.position.set(w * 0.5 - thick * 0.5, h * 0.5, 0);
    rightSide.castShadow = true;
    const topPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, thick, d)), lockerMat);
    topPanel.position.set(0, h - thick * 0.5, 0);
    const bottomPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, thick, d)), lockerInsideMat);
    bottomPanel.position.set(0, thick * 0.5, 0);
    root.add(back, leftSide, rightSide, topPanel, bottomPanel);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-w * 0.5 + thick, 0, d * 0.5 - thick * 0.5);
    const doorW = w - thick * 2;

    // Open eye-level horizontal louver slats (y = 1.24m..1.84m, centered right on PLAYER_EYE_HEIGHT = 1.62m!)
    const lowerDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW, 1.22, thick)), lockerMat);
    lowerDoor.position.set(doorW * 0.5, 0.63, 0);
    doorPivot.add(lowerDoor);

    const upperDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW, 0.24, thick)), lockerMat);
    upperDoor.position.set(doorW * 0.5, 1.98, 0);
    doorPivot.add(upperDoor);

    const stileGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.62, thick));
    const leftStile = new THREE.Mesh(stileGeo, lockerMat);
    leftStile.position.set(0.04, 1.55, 0);
    const rightStile = new THREE.Mesh(stileGeo, lockerMat);
    rightStile.position.set(doorW - 0.04, 1.55, 0);
    doorPivot.add(leftStile, rightStile);

    // 4 slim open horizontal metal slats with generous transparent gaps so player sees clearly into the corridor!
    const slatGeo = trackGeo(new THREE.BoxGeometry(doorW - 0.16, 0.018, thick * 0.55));
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(slatGeo, darkMetalMat);
      slat.position.set(doorW * 0.5, 1.35 + s * 0.135, 0);
      slat.rotation.x = 0.18;
      doorPivot.add(slat);
    }

    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.14, 0.06)), brassMat);
    handle.position.set(doorW - 0.09, 1.12, 0.03);
    doorPivot.add(handle);

    root.add(doorPivot);
    group.add(root);

    interactables.push({
      id: locker.id,
      kind: 'locker',
      label: 'Trốn vào tủ sắt',
      position: { x: locker.position.x, y: 1.2, z: locker.position.z },
      radius: 2.1,
      data: locker,
    });

    lockerEntries.set(locker.id, {
      locker,
      doorPivot,
      angle: 0,
    });
  }

  // =========================================================================
  // 5. DECORATIVE PROPS (Ch1 School, Ch2 Hospital, Ch3 Apartment, Ch4 Mine, Ch5 House/Forest)
  // =========================================================================
  for (const prop of mapData.props) {
    const pGroup = new THREE.Group();
    pGroup.position.set(prop.position.x, prop.position.y, prop.position.z);
    pGroup.rotation.y = prop.yaw || 0;

    if (prop.kind === 'blackboard') {
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.05, 0.06)), blackboardMat);
      pGroup.add(board);
      const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.06, 0.12)), woodPropMat);
      tray.position.set(0, -0.54, 0.04);
      pGroup.add(tray);
    } else if (prop.kind === 'whiteboard') {
      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.75, 0.92, 0.05)),
        whiteboardPropMat
      );
      pGroup.add(board);
      const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.05, 0.1)), steelMat);
      tray.position.set(0, -0.48, 0.04);
      pGroup.add(tray);
    } else if (prop.kind === 'hospital_bed') {
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 1.62)), steelMat);
      frame.position.set(0, 0.62, 0);
      const mattress = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.82, 0.14, 1.56)),
        hospitalMattressMat
      );
      mattress.position.set(0, 0.72, 0);
      mattress.castShadow = true;
      const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.1, 0.3)), pillowMat);
      pillow.position.set(0, 0.83, -0.56);
      const headRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.44, 0.05)), steelMat);
      headRail.position.set(0, 0.86, -0.8);
      const footRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.3, 0.05)), steelMat);
      footRail.position.set(0, 0.78, 0.8);
      const legGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.62, 0.05));
      for (const [lx, lz] of [
        [-0.38, -0.74],
        [0.38, -0.74],
        [-0.38, 0.74],
        [0.38, 0.74],
      ]) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(lx, 0.31, lz);
        pGroup.add(leg);
      }
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.85, 8)), steelMat);
      pole.position.set(0.5, 0.92, -0.68);
      pGroup.add(frame, mattress, pillow, headRail, footRail, pole);
    } else if (prop.kind === 'med_cart') {
      const legGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.88, 0.035));
      for (const [lx, lz] of [
        [-0.28, -0.22],
        [0.28, -0.22],
        [-0.28, 0.22],
        [0.28, 0.22],
      ]) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(lx, 0.44, lz);
        pGroup.add(leg);
      }
      const trayGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.035, 0.48));
      const topTray = new THREE.Mesh(trayGeo, steelMat);
      topTray.position.set(0, 0.86, 0);
      const midTray = new THREE.Mesh(trayGeo, steelMat);
      midTray.position.set(0, 0.42, 0);
      const bottle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x487a58, roughness: 0.3 }))
      );
      bottle.position.set(-0.14, 0.95, 0.04);
      pGroup.add(topTray, midTray, bottle);
    } else if (prop.kind === 'steam_pipe') {
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.085, wh, 12)),
        rustPipeMat
      );
      pipe.position.set(0, wh * 0.5, 0);
      const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12));
      const f1 = new THREE.Mesh(flangeGeo, darkMetalMat);
      f1.position.set(0, 1.1, 0);
      const f2 = new THREE.Mesh(flangeGeo, darkMetalMat);
      f2.position.set(0, 2.5, 0);
      pGroup.add(pipe, f1, f2);
    } else if (prop.kind === 'mine_timber') {
      // Chapter 4 heavy mine support timber pillar & diagonal brace
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, wh, 0.22)), darkTimberMat);
      post.position.set(0, wh * 0.5, 0);
      const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.2, 0.22)), darkTimberMat);
      header.position.set(0, wh - 0.12, 0.08);
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.72, 0.14)), darkTimberMat);
      brace.position.set(0.26, wh - 0.42, 0.06);
      brace.rotation.z = -0.68;
      pGroup.add(post, header, brace);
    } else if (prop.kind === 'sewer_pipe') {
      // Chapter 4 thick dark rusted iron sewer drainage pipe
      const pipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.16, wh, 14)),
        rustPipeMat
      );
      pipe.position.set(0, wh * 0.5, 0);
      const collarGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 14));
      const c1 = new THREE.Mesh(collarGeo, darkMetalMat);
      c1.position.set(0, 0.85, 0);
      const c2 = new THREE.Mesh(collarGeo, darkMetalMat);
      c2.position.set(0, 2.35, 0);
      pGroup.add(pipe, c1, c2);
    } else if (prop.kind === 'oil_barrel') {
      // Chapter 4 dented rusted industrial oil barrel
      const drum = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 16)),
        oilBarrelMat
      );
      drum.position.set(0, 0.46, 0);
      drum.castShadow = true;
      const ribGeo = trackGeo(new THREE.TorusGeometry(0.285, 0.016, 6, 16));
      const r1 = new THREE.Mesh(ribGeo, darkMetalMat);
      r1.rotation.x = Math.PI * 0.5;
      r1.position.set(0, 0.28, 0);
      const r2 = new THREE.Mesh(ribGeo, darkMetalMat);
      r2.rotation.x = Math.PI * 0.5;
      r2.position.set(0, 0.64, 0);
      pGroup.add(drum, r1, r2);
    } else if (prop.kind === 'dead_tree') {
      // Chapter 5 gnarled dead forest tree with jagged bare branches
      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 2.85, 10)),
        barkMat
      );
      trunk.position.set(0, 1.42, 0);
      trunk.rotation.z = 0.06;
      trunk.castShadow = true;
      pGroup.add(trunk);
      const branches = [
        { y: 1.75, rz: 0.65, ry: 0.2, len: 1.15 },
        { y: 2.05, rz: -0.72, ry: 1.9, len: 1.05 },
        { y: 2.35, rz: 0.58, ry: 3.6, len: 0.95 },
        { y: 2.55, rz: -0.5, ry: 5.1, len: 0.85 },
      ];
      for (const b of branches) {
        const br = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.035, 0.08, b.len, 7)),
          barkMat
        );
        br.position.set(Math.cos(b.ry) * 0.28, b.y + 0.22, Math.sin(b.ry) * 0.28);
        br.rotation.y = b.ry;
        br.rotation.z = b.rz;
        pGroup.add(br);
      }
    } else if (prop.kind === 'stone_tablet') {
      // Chapter 5 mossy carved stone stele
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.24, 0.42)), mossyStoneMat);
      base.position.set(0, 0.12, 0);
      const stele = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.48, 0.18)), stoneTabletMat);
      stele.position.set(0, 0.96, 0);
      stele.castShadow = true;
      pGroup.add(base, stele);
    } else if (prop.kind === 'wood_pillar') {
      // Chapter 5 carved dark traditional ancient house wooden column
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.36)), mossyStoneMat);
      plinth.position.set(0, 0.12, 0);
      const col = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.13, 0.145, wh - 0.24, 12)),
        darkTimberMat
      );
      col.position.set(0, 0.24 + (wh - 0.24) * 0.5, 0);
      pGroup.add(plinth, col);
    } else if (prop.kind === 'paper_lantern') {
      // Chapter 5 eerie hanging traditional paper lantern (tints crimson in Màn 50!)
      const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.32)), darkTimberMat);
      bracket.position.set(0, 0.22, -0.1);
      const lMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd9b37c,
          emissive: 0xc28640,
          emissiveIntensity: 0.72,
          roughness: 0.85,
        })
      );
      lanternMats.push(lMat);
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 12)), lMat);
      const capTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.05, 12)), darkTimberMat);
      capTop.position.y = 0.19;
      const capBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.05, 12)), darkTimberMat);
      capBot.position.y = -0.19;
      pGroup.add(bracket, body, capTop, capBot);
    } else if (prop.kind === 'bed') {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.34, 1.66)), woodPropMat);
      base.position.set(0, 0.24, 0);
      const headboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.86, 0.08)), woodPropMat);
      headboard.position.set(0, 0.52, -0.82);
      const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.18, 1.56)), beddingMat);
      mattress.position.set(0, 0.48, 0.02);
      mattress.castShadow = true;
      const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.11, 0.3)), pillowMat);
      pillow.position.set(0, 0.61, -0.56);
      pGroup.add(base, headboard, mattress, pillow);
    } else if (prop.kind === 'nightstand') {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.52, 0.42)), woodPropMat);
      box.position.set(0, 0.26, 0);
      const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 10)), brassMat);
      lampBase.position.set(0, 0.6, 0);
      const lampShade = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 0.16, 10)),
        pillowMat
      );
      lampShade.position.set(0, 0.74, 0);
      pGroup.add(box, lampBase, lampShade);
    } else if (prop.kind === 'wardrobe') {
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 2.02, 0.54)), woodPropMat);
      body.position.set(0, 1.01, 0);
      body.castShadow = true;
      const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 1.9, 0.02)), doorFrameMat);
      seam.position.set(0, 1.01, 0.275);
      const knobGeo = trackGeo(new THREE.SphereGeometry(0.025, 8, 8));
      const k1 = new THREE.Mesh(knobGeo, brassMat);
      k1.position.set(-0.08, 1.05, 0.29);
      const k2 = new THREE.Mesh(knobGeo, brassMat);
      k2.position.set(0.08, 1.05, 0.29);
      pGroup.add(body, seam, k1, k2);
    } else if (prop.kind === 'reception') {
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.82, 1.06, 0.64)), woodPropMat);
      counter.position.set(0, 0.53, 0);
      counter.castShadow = true;
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.06, 0.72)), doorFrameMat);
      top.position.set(0, 1.09, 0);
      const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 8)), brassMat);
      bell.scale.y = 0.55;
      bell.position.set(0.45, 1.14, 0.14);
      pGroup.add(counter, top, bell);
    } else if (prop.kind === 'desk') {
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.06, 0.65)), woodPropMat);
      top.position.set(0, 0.76, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      pGroup.add(top);
      const legGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.75, 0.05));
      for (const [lx, lz] of [
        [-0.48, -0.26],
        [0.48, -0.26],
        [-0.48, 0.26],
        [0.48, 0.26],
      ]) {
        const leg = new THREE.Mesh(legGeo, darkMetalMat);
        leg.position.set(lx, 0.375, lz);
        pGroup.add(leg);
      }
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.4)), woodPropMat);
      seat.position.set(0, 0.44, 0.46);
      const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.38, 0.04)), woodPropMat);
      backrest.position.set(0, 0.64, 0.65);
      pGroup.add(seat, backrest);
    } else if (prop.kind === 'shelf') {
      const postGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.0, 0.05));
      for (const [lx, lz] of [
        [-0.68, -0.22],
        [0.68, -0.22],
        [-0.68, 0.22],
        [0.68, 0.22],
      ]) {
        const post = new THREE.Mesh(postGeo, darkMetalMat);
        post.position.set(lx, 1.0, lz);
        pGroup.add(post);
      }
      const plankGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.04, 0.5));
      for (const sy of [0.35, 0.9, 1.45, 1.98]) {
        const plank = new THREE.Mesh(plankGeo, woodPropMat);
        plank.position.set(0, sy, 0);
        pGroup.add(plank);
      }
    } else if (prop.kind === 'cabinet') {
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.25, 0.52)), darkMetalMat);
      body.position.set(0, 0.625, 0);
      body.castShadow = true;
      pGroup.add(body);
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.05, 0.56)), woodPropMat);
      top.position.set(0, 1.27, 0);
      pGroup.add(top);
    } else if (prop.kind === 'bench') {
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.07, 0.42)), woodPropMat);
      seat.position.set(0, 0.46, 0);
      pGroup.add(seat);
      const legGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.45, 0.36));
      const l1 = new THREE.Mesh(legGeo, darkMetalMat);
      l1.position.set(-0.56, 0.225, 0);
      const l2 = new THREE.Mesh(legGeo, darkMetalMat);
      l2.position.set(0.56, 0.225, 0);
      pGroup.add(l1, l2);
    } else {
      const box1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.34, 0.44)), debrisMat);
      box1.position.set(-0.14, 0.17, 0.08);
      box1.rotation.y = 0.35;
      const box2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.32)), woodPropMat);
      box2.position.set(0.24, 0.13, -0.1);
      box2.rotation.y = -0.5;
      pGroup.add(box1, box2);
    }

    group.add(pGroup);
  }

  // =========================================================================
  // 6. CEILING LIGHTS (Blackout, Hospital Alarm Màn 20, Trailing Blackout Màn 30, Ch4 Mine Suppressors, Màn 50 Doomsday)
  // =========================================================================
  const ceilingFixtures = [];
  const fixtureById = new Map();
  const alarmBeacons = [];
  const fixtureHousingGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.06, 0.24));
  const fixtureTubeGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.035, 0.1));
  const alarmDomeGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
  const mineLanternGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10));

  for (let i = 0; i < mapData.lights.length; i++) {
    const l = mapData.lights[i];
    const fGroup = new THREE.Group();
    fGroup.position.set(l.position.x, l.position.y, l.position.z);

    const isLanternStyle = chapterInfo.chapter === 4 || chapterInfo.chapter === 5;
    const baseEmissive = chapterInfo.chapter === 4 ? 0.58 : 0.85;

    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isBlackout ? 0x1a1f24 : baseLightHex,
        emissive: isBlackout ? 0x000000 : baseLightHex,
        emissiveIntensity: isBlackout ? 0 : baseEmissive,
        roughness: 0.3,
      })
    );

    if (isLanternStyle) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10)),
        darkMetalMat
      );
      const bulb = new THREE.Mesh(mineLanternGeo, tubeMat);
      bulb.position.set(0, -0.1, 0);
      fGroup.add(cap, bulb);
    } else {
      const housing = new THREE.Mesh(fixtureHousingGeo, darkMetalMat);
      const tube = new THREE.Mesh(fixtureTubeGeo, tubeMat);
      tube.position.set(0, -0.04, 0);
      fGroup.add(housing, tube);
    }

    if (hasHospitalAlarm && l.isHallway) {
      const domeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x550808 }));
      const dome = new THREE.Mesh(alarmDomeGeo, domeMat);
      dome.position.set(0.68, -0.05, 0);
      fGroup.add(dome);
      alarmBeacons.push({ domeMat, phase: i * 0.9 });
    }

    group.add(fGroup);

    const fx = {
      id: l.id,
      data: l,
      tubeMat,
      flicker: l.flicker,
      phase: i * 1.73 + 0.5,
      baseEmissive,
      currentFactor: isBlackout ? 0 : 1,
      suppressMul: 1.0, // smoothly damped near Bóng Đêm Hầm Mỏ (mine_stalker)
      state: isBlackout ? 'dead' : 'lit',
      passedSeen: false,
      dieTimer: 0,
    };
    ceilingFixtures.push(fx);
    fixtureById.set(l.id, fx);
  }

  const lightPool = [];
  if (!isBlackout) {
    const poolDist = chapterInfo.chapter === 4 ? 9.5 : 12.0;
    for (let i = 0; i < POOL_LIGHT_COUNT; i++) {
      const pl = new THREE.PointLight(baseLightHex, 0, poolDist, 2.0);
      pl.castShadow = false;
      group.add(pl);
      lightPool.push(pl);
    }
  }

  // =========================================================================
  // 7. PUZZLE STATIONS (All 8 Puzzle Types)
  // =========================================================================
  const puzzleVisuals = new Map();
  const steamValveEntries = [];
  const generatorEntries = [];
  const relicAltarEntries = [];

  for (const puzzle of mapData.puzzles) {
    const yaw = Math.atan2(puzzle.wallNormal.x, puzzle.wallNormal.z);

    if (puzzle.type === 'fuse') {
      const station = new THREE.Group();
      station.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);
      station.rotation.y = yaw;

      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.78, 0.18)), darkMetalMat);
      box.position.set(0, 0, 0.08);
      station.add(box);

      const labelTex = trackTex(createStationLabelTexture('TỦ CẦU CHÌ', '#e6a23c'));
      const labelMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.58, 0.2)),
        trackMat(new THREE.MeshBasicMaterial({ map: labelTex }))
      );
      labelMesh.position.set(0, 0.24, 0.175);
      station.add(labelMesh);

      const req = puzzle.data?.requiredCount || 2;
      const slotMeshes = [];
      for (let i = 0; i < req; i++) {
        const sx = (i - (req - 1) * 0.5) * 0.18;
        const slotBg = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, 0.28, 0.04)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0x0e1216, roughness: 0.7 }))
        );
        slotBg.position.set(sx, -0.08, 0.16);
        station.add(slotBg);

        const fuseCyl = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 12)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x52f2d8,
              emissive: 0x1fc4a8,
              emissiveIntensity: 0.85,
              roughness: 0.25,
              metalness: 0.4,
            })
          )
        );
        fuseCyl.position.set(sx, -0.08, 0.19);
        fuseCyl.visible = i < (puzzle.data?.installedCount || 0);
        station.add(fuseCyl);

        const ledMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: i < (puzzle.data?.installedCount || 0) ? 0x35f279 : 0xf23838,
          })
        );
        const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 10)), ledMat);
        led.position.set(sx, -0.27, 0.18);
        station.add(led);
        slotMeshes.push({ fuseCyl, ledMat });
      }

      const masterLedMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0xf23838 })
      );
      const masterLed = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.03, 10, 10)),
        masterLedMat
      );
      masterLed.position.set(0.24, 0.32, 0.18);
      station.add(masterLed);

      group.add(station);

      const interactable = {
        id: puzzle.id,
        kind: 'puzzle',
        puzzleType: 'fuse',
        label: `Lắp Cầu Chì (${puzzle.data?.installedCount || 0}/${req})`,
        position: { ...puzzle.position },
        radius: 2.3,
        data: puzzle,
      };
      interactables.push(interactable);
      puzzleVisuals.set(puzzle.id, { type: 'fuse', slotMeshes, masterLedMat, interactable });
    } else if (puzzle.type === 'keypad') {
      const station = new THREE.Group();
      station.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);
      station.rotation.y = yaw;

      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.12)), darkMetalMat);
      body.position.set(0, 0, 0.06);
      station.add(body);

      const screenMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x26d970 : 0xd98c26 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.3, 0.1)), screenMat);
      screen.position.set(0, 0.16, 0.125);
      station.add(screen);

      const btnGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.045, 0.025));
      const btnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x52606e, roughness: 0.4 }));
      for (let br = 0; br < 4; br++) {
        for (let bc = 0; bc < 3; bc++) {
          const btn = new THREE.Mesh(btnGeo, btnMat);
          btn.position.set((bc - 1) * 0.085, 0.03 - br * 0.068, 0.125);
          station.add(btn);
        }
      }

      const masterLedMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0xf23838 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 10, 10)), masterLedMat);
      led.position.set(0.14, 0.24, 0.128);
      station.add(led);

      group.add(station);

      const interactable = {
        id: puzzle.id,
        kind: 'puzzle',
        puzzleType: 'keypad',
        label: 'Nhập Mật Mã Bàn Phím',
        position: { ...puzzle.position },
        radius: 2.3,
        data: puzzle,
      };
      interactables.push(interactable);
      puzzleVisuals.set(puzzle.id, { type: 'keypad', screenMat, masterLedMat, interactable });
    } else if (puzzle.type === 'symbols') {
      const swList = puzzle.data?.switches || [];
      const backW = Math.max(1.2, swList.length * 0.56 + 0.3);
      const backplate = new THREE.Group();
      backplate.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);
      backplate.rotation.y = yaw;

      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(backW, 0.58, 0.06)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 0.7, metalness: 0.5 }))
      );
      board.position.set(0, 0, 0.03);
      backplate.add(board);

      const masterLedMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0xf23838 })
      );
      const mLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 10)), masterLedMat);
      mLed.position.set(0, 0.22, 0.07);
      backplate.add(mLed);
      group.add(backplate);

      const switchVisuals = new Map();
      for (const sw of swList) {
        const swGroup = new THREE.Group();
        swGroup.position.set(sw.position.x, sw.position.y, sw.position.z);
        swGroup.rotation.y = Math.atan2(sw.wallNormal.x, sw.wallNormal.z);

        const swTex = trackTex(createSymbolSwitchTexture(sw.glyph, sw.symbolName, sw.color));
        const plateMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: swTex,
            emissive: new THREE.Color(sw.color || '#4ef2c5'),
            emissiveIntensity: sw.pressed || puzzle.solved ? 0.85 : 0.12,
            roughness: 0.4,
          })
        );
        const btnMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.08)), plateMat);
        btnMesh.position.set(0, 0, 0.075);
        swGroup.add(btnMesh);

        const ringMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: sw.pressed || puzzle.solved ? 0x35f279 : 0x455666,
          })
        );
        const ring = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.03, 0.04)), ringMat);
        ring.position.set(0, -0.19, 0.09);
        swGroup.add(ring);

        group.add(swGroup);

        const swInteractable = {
          id: sw.id,
          kind: 'puzzle_switch',
          puzzleType: 'symbols',
          label: `Nhấn ký hiệu: ${sw.symbolName} (${sw.glyph})`,
          position: { ...sw.position },
          radius: 2.1,
          data: {
            puzzleId: puzzle.id,
            switchId: sw.id,
            symbolId: sw.symbolId,
            puzzle,
          },
        };
        interactables.push(swInteractable);
        switchVisuals.set(sw.symbolId, { plateMat, ringMat, btnMesh, interactable: swInteractable });
      }

      puzzleVisuals.set(puzzle.id, { type: 'symbols', switchVisuals, masterLedMat });
    } else if (puzzle.type === 'keycard') {
      const station = new THREE.Group();
      station.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);
      station.rotation.y = yaw;

      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.5, 0.12)), darkMetalMat);
      body.position.set(0, 0, 0.06);
      station.add(body);

      const labelTex = trackTex(createStationLabelTexture('QUẸT THẺ TỪ', '#4fa3ff'));
      const labelMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.32, 0.12)),
        trackMat(new THREE.MeshBasicMaterial({ map: labelTex }))
      );
      labelMesh.position.set(0, 0.15, 0.126);
      station.add(labelMesh);

      const slotMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0x3a82f6 })
      );
      const slot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.03, 0.03)), slotMat);
      slot.position.set(0, -0.04, 0.12);
      station.add(slot);

      const masterLedMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0xf23838 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 10, 10)), masterLedMat);
      led.position.set(0, -0.15, 0.128);
      station.add(led);

      group.add(station);

      const interactable = {
        id: puzzle.id,
        kind: 'puzzle',
        puzzleType: 'keycard',
        label: `Quẹt ${puzzle.data?.keycardName || 'Thẻ Từ'}`,
        position: { ...puzzle.position },
        radius: 2.3,
        data: puzzle,
      };
      interactables.push(interactable);
      puzzleVisuals.set(puzzle.id, { type: 'keycard', slotMat, masterLedMat, interactable });
    } else if (puzzle.type === 'steam_valves') {
      const valveVisuals = new Map();
      const valves = puzzle.data?.valves || [];
      const steamPuffGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));

      for (let vi = 0; vi < valves.length; vi++) {
        const v = valves[vi];
        const vYaw = Math.atan2(v.wallNormal.x, v.wallNormal.z);
        const vGroup = new THREE.Group();
        vGroup.position.set(v.position.x, v.position.y, v.position.z);
        vGroup.rotation.y = vYaw;

        const pipe = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.07, 0.07, wh, 12)),
          rustPipeMat
        );
        pipe.position.set(0, wh * 0.5 - v.position.y, 0.08);
        vGroup.add(pipe);

        const stem = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10)),
          darkMetalMat
        );
        stem.rotation.x = Math.PI * 0.5;
        stem.position.set(0, 0, 0.16);
        vGroup.add(stem);

        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(0, 0, 0.24);
        const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.17, 0.025, 10, 20)), redValveMat);
        const hub = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10)),
          darkMetalMat
        );
        hub.rotation.x = Math.PI * 0.5;
        const spoke1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.024, 0.022)), redValveMat);
        const spoke2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.32, 0.022)), redValveMat);
        wheelGroup.add(rim, hub, spoke1, spoke2);
        vGroup.add(wheelGroup);

        const ledMat = trackMat(
          new THREE.MeshBasicMaterial({ color: v.closed ? 0x35f279 : 0xf24838 })
        );
        const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 10, 10)), ledMat);
        led.position.set(0.18, 0.22, 0.12);
        vGroup.add(led);

        const steamPuffs = [];
        for (let p = 0; p < 5; p++) {
          const pMat = trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xd8e6df,
              transparent: true,
              opacity: v.closed ? 0 : 0.36,
              depthWrite: false,
            })
          );
          const puff = new THREE.Mesh(steamPuffGeo, pMat);
          puff.position.set(0, 0.18 + p * 0.22, 0.22);
          puff.visible = !v.closed;
          vGroup.add(puff);
          steamPuffs.push({ mesh: puff, mat: pMat, offset: p / 5 });
        }

        group.add(vGroup);

        const vInteractable = {
          id: v.id,
          kind: 'steam_valve',
          puzzleType: 'steam_valves',
          label: v.closed ? `${v.label} (Đã khóa)` : `Khóa ${v.label} (Hơi nước)`,
          position: { ...v.position },
          radius: 2.3,
          data: {
            puzzleId: puzzle.id,
            valveId: v.id,
            valve: v,
            puzzle,
          },
        };
        interactables.push(vInteractable);

        const entry = {
          valve: v,
          wheelGroup,
          ledMat,
          steamPuffs,
          interactable: vInteractable,
          currentSpin: v.closed ? Math.PI * 1.5 : 0,
          targetSpin: v.closed ? Math.PI * 1.5 : 0,
          closed: Boolean(v.closed),
          phase: vi * 1.3,
        };
        valveVisuals.set(v.id, entry);
        steamValveEntries.push(entry);
      }

      puzzleVisuals.set(puzzle.id, { type: 'steam_valves', valveVisuals });
    } else if (puzzle.type === 'color_breaker') {
      const station = new THREE.Group();
      station.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);
      station.rotation.y = yaw;

      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.68, 0.16)), darkMetalMat);
      box.position.set(0, 0, 0.08);
      station.add(box);

      const labelTex = trackTex(createStationLabelTexture('CÔNG TẮC MÀU', '#38b86b'));
      const labelMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.64, 0.18)),
        trackMat(new THREE.MeshBasicMaterial({ map: labelTex }))
      );
      labelMesh.position.set(0, 0.22, 0.165);
      station.add(labelMesh);

      const progressSet = new Set(puzzle.data?.currentProgress || []);
      const colorSwitches = new Map();

      BREAKER_COLORS.forEach((col, idx) => {
        const sx = (idx - 1.5) * 0.16;
        const isOn = puzzle.solved || progressSet.has(col.id);

        const colMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(col.hex),
            emissive: new THREE.Color(col.hex),
            emissiveIntensity: isOn ? 0.6 : 0.15,
            roughness: 0.35,
          })
        );
        const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.22, 0.03)), colMat);
        plate.position.set(sx, -0.04, 0.16);
        station.add(plate);

        const leverPivot = new THREE.Group();
        leverPivot.position.set(sx, -0.04, 0.18);
        leverPivot.rotation.x = isOn ? -0.45 : 0.45;
        const lever = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.035, 0.04, 0.1)),
          steelMat
        );
        lever.position.set(0, 0, 0.045);
        leverPivot.add(lever);
        station.add(leverPivot);

        const ledMat = trackMat(
          new THREE.MeshBasicMaterial({ color: isOn ? 0x35f279 : 0x303840 })
        );
        const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 10)), ledMat);
        led.position.set(sx, -0.22, 0.17);
        station.add(led);

        colorSwitches.set(col.id, { colMat, leverPivot, ledMat });
      });

      const masterLedMat = trackMat(
        new THREE.MeshBasicMaterial({ color: puzzle.solved ? 0x35f279 : 0xf23838 })
      );
      const mLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 10, 10)), masterLedMat);
      mLed.position.set(0.3, 0.27, 0.17);
      station.add(mLed);

      group.add(station);

      const interactable = {
        id: puzzle.id,
        kind: 'puzzle_color_breaker',
        puzzleType: 'color_breaker',
        label: puzzle.solved
          ? 'Bảng Công Tắc Màu (Đã kích hoạt)'
          : 'Mở Bảng Công Tắc Màu',
        position: { ...puzzle.position },
        radius: 2.3,
        data: puzzle,
      };
      interactables.push(interactable);
      puzzleVisuals.set(puzzle.id, {
        type: 'color_breaker',
        colorSwitches,
        masterLedMat,
        interactable,
      });
    } else if (puzzle.type === 'backup_generators') {
      // Chapter 4: Sequential Backup Diesel Generators (#1 -> #2 -> #3 -> #4)
      const genVisuals = new Map();
      const gens = puzzle.data?.generators || [];

      for (const gen of gens) {
        const gYaw = Math.atan2(gen.wallNormal.x, gen.wallNormal.z);
        const gRoot = new THREE.Group();
        gRoot.position.set(gen.position.x, 0, gen.position.z);
        gRoot.rotation.y = gYaw;

        const vibrateGroup = new THREE.Group();
        gRoot.add(vibrateGroup);

        // Heavy industrial diesel engine housing
        const baseFrame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.12, 0.14, 0.68)),
          darkMetalMat
        );
        baseFrame.position.set(0, 0.07, 0);
        const engineBody = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.02, 0.86, 0.6)),
          dieselOliveMat
        );
        engineBody.position.set(0, 0.57, 0);
        engineBody.castShadow = true;
        engineBody.receiveShadow = true;

        // Radiator vent grill on left side
        const grill = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.32, 0.52, 0.04)),
          darkMetalMat
        );
        grill.position.set(-0.28, 0.58, 0.31);

        // Exhaust stack pipe rising from top
        const exhaust = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.72, 10)),
          rustPipeMat
        );
        exhaust.position.set(-0.36, 1.32, -0.12);

        // Numbered glowing sign plate (#1, #2, #3...)
        const signTex = trackTex(createGeneratorSignTexture(gen.order));
        const signMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.56, 0.28)),
          trackMat(new THREE.MeshBasicMaterial({ map: signTex }))
        );
        signMesh.position.set(0.18, 0.66, 0.31);

        // Pull-start lever / switch handle
        const lever = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.06)),
          redValveMat
        );
        lever.position.set(0.18, 0.34, 0.33);

        // Top status beacon (red idle -> emerald green running)
        const beaconMat = trackMat(
          new THREE.MeshBasicMaterial({ color: gen.activated ? 0x35f279 : 0xf23838 })
        );
        const beacon = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.14, 12)),
          beaconMat
        );
        beacon.position.set(0.36, 1.08, 0);

        vibrateGroup.add(baseFrame, engineBody, grill, exhaust, signMesh, lever, beacon);
        group.add(gRoot);

        const gInteractable = {
          id: gen.id,
          kind: 'backup_generator',
          puzzleType: 'backup_generators',
          label: gen.activated
            ? `${gen.label} (Đang chạy)`
            : `Kích hoạt ${gen.label}`,
          position: { ...gen.position },
          radius: 2.4,
          data: {
            puzzleId: puzzle.id,
            generatorId: gen.id,
            order: gen.order,
            generator: gen,
            puzzle,
          },
        };
        interactables.push(gInteractable);

        const entry = {
          gen,
          vibrateGroup,
          beaconMat,
          lever,
          interactable: gInteractable,
          activated: Boolean(gen.activated),
          phase: gen.order * 1.7,
        };
        genVisuals.set(gen.id, entry);
        generatorEntries.push(entry);
      }

      puzzleVisuals.set(puzzle.id, { type: 'backup_generators', genVisuals });
    } else if (puzzle.type === 'relic_altar') {
      // Chapter 5: Ancient Mossy Stone Altar with carved glowing symbol sockets
      const aRoot = new THREE.Group();
      aRoot.position.set(puzzle.position.x, 0, puzzle.position.z);
      aRoot.rotation.y = yaw;

      // Stepped mossy stone plinth & altar slab
      const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.18, 0.96)), mossyStoneMat);
      step1.position.set(0, 0.09, 0);
      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.72, 0.68)), mossyStoneMat);
      pillar.position.set(0, 0.54, 0);
      pillar.castShadow = true;
      const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.16, 0.84)), darkTimberMat);
      slab.position.set(0, 0.96, 0);

      // Carved stone back tablet rising behind altar
      const backTablet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 0.62, 0.12)),
        mossyStoneMat
      );
      backTablet.position.set(0, 1.32, -0.32);

      const altarLabelTex = trackTex(createStationLabelTexture('BỆ THỜ CỔ VẬT', '#c83e4d'));
      const altarLabel = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.95, 0.28)),
        trackMat(new THREE.MeshBasicMaterial({ map: altarLabelTex }))
      );
      altarLabel.position.set(0, 1.4, -0.25);

      aRoot.add(step1, pillar, slab, backTablet, altarLabel);

      // Symbol sockets along the altar tabletop
      const slots = puzzle.data?.slots || [];
      const slotVisuals = new Map();
      const socketSpacing = slots.length >= 4 ? 0.36 : 0.44;
      const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));

      slots.forEach((slot, idx) => {
        const sx = (idx - (slots.length - 1) * 0.5) * socketSpacing;

        const symTex = trackTex(
          createSymbolSwitchTexture(slot.glyph, slot.symbolName, slot.color || '#ffd152')
        );
        const socketMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: symTex,
            emissive: new THREE.Color(slot.placed ? '#ffae38' : slot.color || '#c83e4d'),
            emissiveIntensity: slot.placed ? 0.95 : 0.18,
            roughness: 0.45,
          })
        );
        const socketPad = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.26, 0.05, 0.26)),
          socketMat
        );
        socketPad.position.set(sx, 1.06, 0.08);
        aRoot.add(socketPad);

        // Glowing crimson/gold relic crystal hovering above socket when placed
        const crystalMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(slot.color || '#ffcf54'),
            emissive: new THREE.Color('#ff7b29'),
            emissiveIntensity: 1.25,
            roughness: 0.2,
            metalness: 0.35,
          })
        );
        const crystal = new THREE.Mesh(crystalGeo, crystalMat);
        crystal.position.set(sx, 1.28, 0.08);
        crystal.visible = Boolean(slot.placed || puzzle.solved);
        aRoot.add(crystal);

        slotVisuals.set(slot.symbolId, { socketMat, crystal, placed: Boolean(slot.placed) });
      });

      const masterBeaconLight = new THREE.PointLight(
        puzzle.solved ? 0xffbf3c : 0x992434,
        puzzle.solved ? 2.2 : 0.9,
        6.5,
        2.0
      );
      masterBeaconLight.position.set(0, 1.55, 0.25);
      aRoot.add(masterBeaconLight);

      group.add(aRoot);

      const interactable = {
        id: puzzle.id,
        kind: 'puzzle_relic_altar',
        puzzleType: 'relic_altar',
        label: puzzle.solved
          ? 'Bệ Thờ Cổ Vật (Đã giải ấn)'
          : `Đặt Cổ Vật Lên Bệ Thờ (${puzzle.data?.placedCount || 0}/${slots.length})`,
        position: { ...puzzle.position },
        radius: 2.6,
        data: puzzle,
      };
      interactables.push(interactable);

      const altarEntry = {
        slotVisuals,
        masterBeaconLight,
        interactable,
        solved: Boolean(puzzle.solved),
      };
      puzzleVisuals.set(puzzle.id, { type: 'relic_altar', ...altarEntry });
      relicAltarEntries.push(altarEntry);
    }
  }

  // =========================================================================
  // 8. WALL CLUES (Keypad notes, UV Symbols, Whiteboard Color Diagrams)
  // =========================================================================
  const uvClueMeshes = [];
  const proximityHighlightItems = [];

  for (const clue of mapData.clues) {
    const yaw = Math.atan2(clue.wallNormal.x, clue.wallNormal.z);

    if (clue.kind === 'uv_symbol' || clue.requiresFlashlight) {
      const roman = ROMAN_NUMERALS[(clue.symbolOrder || 1) - 1] || String(clue.symbolOrder || 1);
      const uvTex = trackTex(
        createUvSymbolTexture(roman, clue.glyph, clue.symbolName, clue.color || '#4ef2c5')
      );
      const uvMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: uvTex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
        })
      );
      const uvPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.82, 0.82)), uvMat);
      uvPlane.position.set(
        clue.position.x + clue.wallNormal.x * 0.03,
        clue.position.y,
        clue.position.z + clue.wallNormal.z * 0.03
      );
      uvPlane.rotation.y = yaw;
      group.add(uvPlane);

      uvClueMeshes.push({
        clue,
        mesh: uvPlane,
        material: uvMat,
        worldPos: new THREE.Vector3(
          clue.position.x + clue.wallNormal.x * 0.03,
          clue.position.y,
          clue.position.z + clue.wallNormal.z * 0.03
        ),
        normal: new THREE.Vector3(clue.wallNormal.x, 0, clue.wallNormal.z).normalize(),
        opacity: 0,
      });
    } else if (clue.kind === 'color_diagram') {
      const diagTex = trackTex(createColorDiagramTexture(clue.sequence));
      const diagMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: diagTex,
          roughness: 0.58,
          emissive: 0x242c24,
          emissiveIntensity: 0.28,
        })
      );
      const wbGroup = new THREE.Group();
      wbGroup.position.set(
        clue.position.x + clue.wallNormal.x * 0.045,
        clue.position.y,
        clue.position.z + clue.wallNormal.z * 0.045
      );
      wbGroup.rotation.y = yaw;

      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.94, 0.05)), diagMat);
      const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.05, 0.1)), steelMat);
      tray.position.set(0, -0.49, 0.04);
      wbGroup.add(board, tray);
      group.add(wbGroup);

      interactables.push({
        id: clue.id,
        kind: 'clue',
        label: 'Xem sơ đồ bảng điện màu',
        position: { ...clue.position },
        radius: 2.5,
        data: clue,
      });
    } else {
      const paperTex = trackTex(
        createKeypadClueTexture(clue.shortLabel, clue.digitIndex || 0, clue.digitValue || '0')
      );
      const paperMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: paperTex,
          roughness: 0.85,
          emissive: 0x332b18,
          emissiveIntensity: 0.18,
        })
      );
      const paper = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.32)), paperMat);
      paper.position.set(
        clue.position.x + clue.wallNormal.x * 0.025,
        clue.position.y,
        clue.position.z + clue.wallNormal.z * 0.025
      );
      paper.rotation.y = yaw;
      paper.rotation.z = ((clue.digitIndex || 0) % 2 === 0 ? 1 : -1) * 0.05;
      group.add(paper);

      // Subtle proximity highlight halo behind keypad code paper when player walks near
      const paperGlowMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffdf7a,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const paperGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.54, 0.44)), paperGlowMat);
      paperGlow.position.set(
        clue.position.x + clue.wallNormal.x * 0.018,
        clue.position.y,
        clue.position.z + clue.wallNormal.z * 0.018
      );
      paperGlow.rotation.y = yaw;
      paperGlow.rotation.z = paper.rotation.z;
      group.add(paperGlow);
      proximityHighlightItems.push({
        pos: paper.position,
        glowMat: paperGlowMat,
        itemMat: paperMat,
        baseEmissive: 0.18,
        maxEmissive: 0.72,
        maxGlowOpacity: 0.34,
        holder: paper,
      });

      interactables.push({
        id: clue.id,
        kind: 'clue',
        label: `Xem mảnh giấy (${clue.shortLabel})`,
        position: { ...clue.position },
        radius: 2.2,
        data: clue,
      });
    }
  }

  // =========================================================================
  // 9. COLLECTIBLES (Survival Coins, Fuses, Keycards, Relics, Story Notes)
  // =========================================================================
  const collectibleVisuals = new Map();
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 20));
  const relicShardGeo = trackGeo(new THREE.OctahedronGeometry(0.15, 0));
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd152,
      emissive: 0xd4961a,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.88,
    })
  );
  const fuseItemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52f2d8,
      emissive: 0x1fc4a8,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.45,
    })
  );
  const keycardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x74b9ff,
      emissive: 0x2a76d4,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.3,
    })
  );
  const noteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8ddc2,
      emissive: 0x6b5d3e,
      emissiveIntensity: 0.35,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const flaskBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c8a8,
      emissive: 0x1ee6b8,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.25,
    })
  );
  const highlightHaloGeo = trackGeo(new THREE.RingGeometry(0.18, 0.27, 24));
  const highlightOrbGeo = trackGeo(new THREE.SphereGeometry(0.24, 14, 12));

  for (const item of mapData.collectibles) {
    const holder = new THREE.Group();
    holder.position.set(item.position.x, item.position.y, item.position.z);

    let spinSpeed = 1.6;
    let bobAmp = 0.06;

    if (item.kind === 'coin') {
      const coin = new THREE.Mesh(coinGeo, coinMat);
      coin.rotation.x = Math.PI * 0.5;
      holder.add(coin);
      spinSpeed = 2.4;
      bobAmp = 0.08;
    } else if (item.kind === 'fuse') {
      const core = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 14)),
        fuseItemMat
      );
      const cap1 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 14)),
        brassMat
      );
      cap1.position.y = 0.14;
      const cap2 = cap1.clone();
      cap2.position.y = -0.14;
      holder.add(core, cap1, cap2);
      holder.rotation.z = 0.35;
      spinSpeed = 1.8;
    } else if (item.kind === 'keycard') {
      const card = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.15, 0.015)), keycardMat);
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.242, 0.03, 0.018)),
        darkMetalMat
      );
      stripe.position.y = 0.035;
      holder.add(card, stripe);
      spinSpeed = 1.9;
    } else if (item.kind === 'relic') {
      // Chapter 5 faintly glowing mystical relic shard
      const colHex = item.color || '#ffd152';
      const shardMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(colHex),
          emissive: new THREE.Color(colHex),
          emissiveIntensity: 0.95,
          roughness: 0.22,
          metalness: 0.45,
        })
      );
      const shard = new THREE.Mesh(relicShardGeo, shardMat);
      shard.scale.set(0.85, 1.45, 0.85);
      const haloRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.22, 0.014, 8, 24)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(colHex),
            transparent: true,
            opacity: 0.55,
          })
        )
      );
      haloRing.rotation.x = Math.PI * 0.5;
      holder.add(shard, haloRing);
      spinSpeed = 1.4;
      bobAmp = 0.09;
    } else if (item.kind === 'stamina_flask' || item.kind === 'battery') {
      // Glowing Stamina Recovery Flask scattered across map
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.072, 0.082, 0.20, 16)),
        flaskBodyMat
      );
      const neck = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.056, 0.06, 14)),
        flaskBodyMat
      );
      neck.position.y = 0.125;
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.032, 12)),
        brassMat
      );
      cap.position.y = 0.165;
      holder.add(body, neck, cap);
      holder.rotation.z = 0.2;
      spinSpeed = 1.7;
      bobAmp = 0.06;
    } else if (item.kind === 'note') {
      const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.42)), noteMat);
      sheet.rotation.x = -Math.PI * 0.5 + 0.15;
      holder.add(sheet);
      spinSpeed = 0.5;
      bobAmp = 0.03;
    }

    // Add subtle proximity glow highlight for puzzle items & batteries (fuse, keycard, relic, battery, note)
    if (item.kind !== 'coin') {
      const glowColor =
        item.kind === 'fuse'
          ? 0x52f2d8
          : item.kind === 'keycard'
            ? 0x74b9ff
            : item.kind === 'stamina_flask' || item.kind === 'battery'
              ? 0x3ef5c5
              : item.kind === 'relic'
                ? new THREE.Color(item.color || '#ffd152')
                : 0xffebb3;
      const glowMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const glowOrb = new THREE.Mesh(highlightOrbGeo, glowMat);
      holder.add(glowOrb);

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: glowColor,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const ring = new THREE.Mesh(highlightHaloGeo, ringMat);
      ring.rotation.x = Math.PI * 0.5;
      holder.add(ring);

      proximityHighlightItems.push({
        pos: holder.position,
        glowMat,
        ringMat,
        maxGlowOpacity: item.kind === 'note' ? 0.20 : 0.30,
        holder,
      });
    }

    holder.visible = !item.picked;
    group.add(holder);

    const actionVerb = item.kind === 'note' ? 'Đọc ghi chú' : 'Nhặt';
    const interactable = {
      id: item.id,
      kind: 'collectible',
      subKind: item.kind,
      label: `${actionVerb}: ${item.label}`,
      position: { ...item.position },
      radius: 2.1,
      data: item,
      picked: Boolean(item.picked),
    };
    if (!item.picked) {
      interactables.push(interactable);
    }

    collectibleVisuals.set(item.id, {
      item,
      holder,
      baseY: item.position.y,
      spinSpeed,
      bobAmp,
      phase: (item.position.x + item.position.z) * 0.7,
      interactable,
    });
  }

  // =========================================================================
  // 10. EXIT DOOR WITH LOCKED (RED) / UNLOCKED (GREEN) STATUS BEACON
  // =========================================================================
  const exit = mapData.exitDoor;
  const exitGroup = new THREE.Group();
  exitGroup.position.set(exit.position.x, 0, exit.position.z);
  exitGroup.rotation.y = exit.yaw;

  const exitFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.26, 2.74, 0.24)),
    darkMetalMat
  );
  exitFrame.position.set(0, 1.37, 0.06);
  exitGroup.add(exitFrame);

  const exitPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.04, 2.54, 0.14)),
    exitDoorMat
  );
  exitPanel.position.set(0, 1.28, 0.14);
  exitGroup.add(exitPanel);

  const exitStatusMat = trackMat(
    new THREE.MeshBasicMaterial({ color: exit.unlocked ? 0x2df272 : 0xf22929 })
  );
  const exitBeacon = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.14, 0.14)),
    exitStatusMat
  );
  exitBeacon.position.set(0, 2.84, 0.18);
  exitGroup.add(exitBeacon);

  const exitLight = new THREE.PointLight(exit.unlocked ? 0x2df272 : 0xf22929, 1.6, 7.5, 2.0);
  exitLight.position.set(0, 2.75, 0.55);
  exitGroup.add(exitLight);

  group.add(exitGroup);

  const exitInteractable = {
    id: exit.id,
    kind: 'exit',
    label: exit.unlocked ? `Thoát qua ${exit.label}` : `${exit.label} (Đang khóa)`,
    position: { x: exit.position.x, y: 1.3, z: exit.position.z },
    radius: 2.6,
    data: exit,
  };
  interactables.push(exitInteractable);

  scene.add(group);

  // =========================================================================
  // RUNTIME UPDATERS & HELPERS
  // =========================================================================
  const _flashPos = new THREE.Vector3();
  const _flashDir = new THREE.Vector3();
  const _toClue = new THREE.Vector3();
  let elapsed = 0;

  function setDoorOpen(doorId, isOpen) {
    const entry = doorEntries.get(doorId);
    if (!entry) return;
    entry.door.open = Boolean(isOpen);
    entry.targetAngle = isOpen ? Math.PI * 0.48 : 0;
    entry.interactable.label = isOpen
      ? `Đóng cửa ${entry.door.roomName}`
      : `Mở cửa ${entry.door.roomName}`;
  }

  function setItemPicked(itemId) {
    const entry = collectibleVisuals.get(itemId);
    if (!entry) return;
    entry.item.picked = true;
    entry.holder.visible = false;
    entry.interactable.picked = true;
    const idx = interactables.indexOf(entry.interactable);
    if (idx !== -1) interactables.splice(idx, 1);
  }

  function extinguishLight(lightId) {
    const fx = fixtureById.get(lightId);
    if (!fx || fx.state === 'dead') return false;
    fx.state = 'dead';
    fx.currentFactor = 0;
    fx.tubeMat.color.setHex(0x1a1f24);
    fx.tubeMat.emissive.setHex(0x000000);
    fx.tubeMat.emissiveIntensity = 0;
    return true;
  }

  function updatePuzzleVisual(puzzle) {
    if (!puzzle) return;
    const vis = puzzleVisuals.get(puzzle.id);
    if (!vis) return;

    const solvedColor = puzzle.solved ? 0x35f279 : 0xf23838;
    if (vis.masterLedMat) vis.masterLedMat.color.setHex(solvedColor);

    if (vis.type === 'fuse') {
      const installed = puzzle.data?.installedCount || 0;
      const req = puzzle.data?.requiredCount || vis.slotMeshes.length;
      vis.slotMeshes.forEach((slot, i) => {
        const active = i < installed || puzzle.solved;
        slot.fuseCyl.visible = active;
        slot.ledMat.color.setHex(active ? 0x35f279 : 0xf23838);
      });
      vis.interactable.data = puzzle;
      vis.interactable.label = puzzle.solved
        ? 'Tủ Cầu Chì (Đã khôi phục)'
        : `Lắp Cầu Chì (${installed}/${req})`;
    } else if (vis.type === 'keypad') {
      vis.screenMat.color.setHex(puzzle.solved ? 0x26d970 : 0xd98c26);
      vis.interactable.data = puzzle;
      vis.interactable.label = puzzle.solved
        ? 'Bàn Phím An Ninh (Đã mở khóa)'
        : 'Nhập Mật Mã Bàn Phím';
    } else if (vis.type === 'symbols') {
      const progress = new Set(puzzle.data?.currentProgress || []);
      const switches = puzzle.data?.switches || [];
      for (const sw of switches) {
        const sv = vis.switchVisuals.get(sw.symbolId);
        if (!sv) continue;
        const active = puzzle.solved || sw.pressed || progress.has(sw.symbolId);
        sv.plateMat.emissiveIntensity = active ? 0.95 : 0.12;
        sv.ringMat.color.setHex(active ? 0x35f279 : 0x455666);
        sv.btnMesh.position.z = active ? 0.055 : 0.075;
      }
    } else if (vis.type === 'keycard') {
      vis.slotMat.color.setHex(puzzle.solved ? 0x35f279 : 0x3a82f6);
      vis.interactable.data = puzzle;
      vis.interactable.label = puzzle.solved
        ? 'Đầu Đọc Thẻ Từ (Đã xác thực)'
        : `Quẹt ${puzzle.data?.keycardName || 'Thẻ Từ'}`;
    } else if (vis.type === 'steam_valves') {
      const valves = puzzle.data?.valves || [];
      for (const v of valves) {
        const ve = vis.valveVisuals.get(v.id);
        if (!ve) continue;
        const isClosed = Boolean(v.closed || puzzle.solved);
        if (isClosed && !ve.closed) {
          ve.closed = true;
          ve.targetSpin = Math.PI * 1.75;
        }
        ve.valve.closed = isClosed;
        ve.ledMat.color.setHex(isClosed ? 0x35f279 : 0xf24838);
        ve.interactable.label = isClosed
          ? `${v.label} (Đã khóa)`
          : `Khóa ${v.label} (Hơi nước)`;
        ve.interactable.data.valve = v;
        ve.interactable.data.puzzle = puzzle;
      }
    } else if (vis.type === 'color_breaker') {
      const progressSet = new Set(puzzle.data?.currentProgress || []);
      for (const [cid, sw] of vis.colorSwitches.entries()) {
        const isOn = puzzle.solved || progressSet.has(cid);
        sw.colMat.emissiveIntensity = isOn ? 0.72 : 0.15;
        sw.leverPivot.rotation.x = isOn ? -0.45 : 0.45;
        sw.ledMat.color.setHex(isOn ? 0x35f279 : 0x303840);
      }
      vis.interactable.data = puzzle;
      vis.interactable.label = puzzle.solved
        ? 'Bảng Công Tắc Màu (Đã kích hoạt)'
        : 'Mở Bảng Công Tắc Màu';
    } else if (vis.type === 'backup_generators') {
      const gens = puzzle.data?.generators || [];
      for (const g of gens) {
        const ge = vis.genVisuals.get(g.id);
        if (!ge) continue;
        const isAct = Boolean(g.activated || puzzle.solved);
        ge.activated = isAct;
        ge.gen.activated = isAct;
        ge.beaconMat.color.setHex(isAct ? 0x35f279 : 0xf23838);
        ge.lever.rotation.x = isAct ? -0.55 : 0;
        ge.interactable.label = isAct
          ? `${g.label} (Đang chạy)`
          : `Kích hoạt ${g.label}`;
        ge.interactable.data.generator = g;
        ge.interactable.data.puzzle = puzzle;
      }
    } else if (vis.type === 'relic_altar') {
      const slots = puzzle.data?.slots || [];
      let placedCnt = 0;
      for (const slot of slots) {
        const sv = vis.slotVisuals.get(slot.symbolId);
        if (!sv) continue;
        const isPlaced = Boolean(slot.placed || puzzle.solved);
        if (isPlaced) placedCnt++;
        sv.placed = isPlaced;
        sv.crystal.visible = isPlaced;
        sv.socketMat.emissive.setHex(isPlaced ? 0xffae38 : 0x9c2838);
        sv.socketMat.emissiveIntensity = isPlaced ? 1.05 : 0.18;
      }
      vis.solved = Boolean(puzzle.solved);
      vis.masterBeaconLight.color.setHex(puzzle.solved ? 0xffbf3c : 0x992434);
      vis.masterBeaconLight.intensity = puzzle.solved ? 2.4 : 0.9 + placedCnt * 0.35;
      vis.interactable.data = puzzle;
      vis.interactable.label = puzzle.solved
        ? 'Bệ Thờ Cổ Vật (Đã giải ấn)'
        : `Đặt Cổ Vật Lên Bệ Thờ (${placedCnt}/${slots.length})`;
    }
  }

  function setExitUnlocked(unlocked) {
    exit.unlocked = Boolean(unlocked);
    const col = exit.unlocked ? 0x2df272 : 0xf22929;
    exitStatusMat.color.setHex(col);
    exitLight.color.setHex(col);
    exitInteractable.label = exit.unlocked
      ? `Thoát qua ${exit.label}`
      : `${exit.label} (Đang khóa)`;
  }

  const lastPoppedLights = [];

  function update(dt, worldState, flashlightInfo) {
    const safeDt = Math.min(0.1, Math.max(0, dt || 0.016));
    elapsed += safeDt;
    lastPoppedLights.length = 0;

    if (worldState) {
      if (Array.isArray(worldState.doors)) {
        for (const d of worldState.doors) setDoorOpen(d.id, d.open);
      }
      if (Array.isArray(worldState.puzzles)) {
        for (const p of worldState.puzzles) updatePuzzleVisual(p);
      }
      if (typeof worldState.exitUnlocked === 'boolean' && worldState.exitUnlocked !== exit.unlocked) {
        setExitUnlocked(worldState.exitUnlocked);
      }
      if (Array.isArray(worldState.lockers)) {
        for (const l of worldState.lockers) {
          const le = lockerEntries.get(l.id);
          if (le) le.locker.occupantId = l.occupantId;
        }
      }
    }

    // 1. Smooth door opening/closing animation
    for (const entry of doorEntries.values()) {
      const diff = entry.targetAngle - entry.currentAngle;
      if (Math.abs(diff) > 0.002) {
        entry.currentAngle += diff * Math.min(1, safeDt * 7.5);
        entry.pivot.rotation.y = entry.currentAngle;
      }
    }

    // 2. Locker subtle door settle
    for (const entry of lockerEntries.values()) {
      const target = entry.locker.occupantId ? 0.02 : 0.0;
      entry.angle += (target - entry.angle) * Math.min(1, safeDt * 8);
      entry.doorPivot.rotation.y = entry.angle;
    }

    // 3. Spin & bob collectibles + subtle proximity highlight for puzzle items when player stands near
    const localPlayerPos =
      flashlightInfo?.playerPos ||
      flashlightInfo?.origin ||
      worldState?.localPlayerPos ||
      worldState?.playerPos ||
      null;

    for (const cv of collectibleVisuals.values()) {
      if (!cv.holder.visible) continue;
      cv.holder.rotation.y += cv.spinSpeed * safeDt;
      cv.holder.position.y = cv.baseY + Math.sin(elapsed * 2.6 + cv.phase) * cv.bobAmp;
    }

    if (localPlayerPos && proximityHighlightItems.length > 0) {
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.2);
      for (let i = 0; i < proximityHighlightItems.length; i++) {
        const hi = proximityHighlightItems[i];
        if (!hi.holder || !hi.holder.visible) continue;
        const dx = localPlayerPos.x - hi.pos.x;
        const dz = localPlayerPos.z - hi.pos.z;
        const dist = Math.hypot(dx, dz);
        // Subtle glow fades in smoothly within 6.2m, strongest within 2.8m
        const prox = Math.max(0, Math.min(1, (6.2 - dist) / 3.4));
        const targetGlow = prox * hi.maxGlowOpacity * pulse;
        hi.glowMat.opacity += (targetGlow - hi.glowMat.opacity) * Math.min(1, safeDt * 7);
        if (hi.ringMat) {
          const targetRing = prox * 0.52 * pulse;
          hi.ringMat.opacity += (targetRing - hi.ringMat.opacity) * Math.min(1, safeDt * 7);
        }
        if (hi.itemMat && hi.baseEmissive !== undefined) {
          hi.itemMat.emissiveIntensity =
            hi.baseEmissive + prox * (hi.maxEmissive - hi.baseEmissive) * pulse;
        }
      }
    }

    // 4. Animate Steam Valves
    for (const ve of steamValveEntries) {
      const spinDiff = ve.targetSpin - ve.currentSpin;
      if (Math.abs(spinDiff) > 0.005) {
        ve.currentSpin += spinDiff * Math.min(1, safeDt * 6.5);
        ve.wheelGroup.rotation.z = ve.currentSpin;
      }
      for (const sp of ve.steamPuffs) {
        if (ve.closed) {
          if (sp.mat.opacity > 0.005) {
            sp.mat.opacity = Math.max(0, sp.mat.opacity - safeDt * 1.4);
          } else {
            sp.mesh.visible = false;
          }
        } else {
          sp.mesh.visible = true;
          const cycle = (elapsed * 0.85 + sp.offset + ve.phase) % 1;
          sp.mesh.position.set(
            Math.sin(elapsed * 3.1 + sp.offset * 12) * 0.07 * cycle,
            0.12 + cycle * 1.35,
            0.22 + cycle * 0.25
          );
          const scale = 0.55 + cycle * 1.45;
          sp.mesh.scale.setScalar(scale);
          sp.mat.opacity = Math.sin(cycle * Math.PI) * 0.42;
        }
      }
    }

    // 5. Animate Backup Generators (running engine vibration when activated!)
    for (const ge of generatorEntries) {
      if (ge.activated) {
        ge.vibrateGroup.position.x = Math.sin(elapsed * 58 + ge.phase) * 0.008;
        ge.vibrateGroup.position.y = Math.cos(elapsed * 64 + ge.phase) * 0.006;
      } else {
        ge.vibrateGroup.position.set(0, 0, 0);
      }
    }

    // 6. Animate placed Relic Crystals on Altar
    for (const ae of relicAltarEntries) {
      for (const sv of ae.slotVisuals.values()) {
        if (sv.crystal.visible) {
          sv.crystal.rotation.y += safeDt * 1.6;
          sv.crystal.position.y = 1.28 + Math.sin(elapsed * 2.8) * 0.04;
        }
      }
    }

    // 7. Exit beacon subtle pulse
    exitLight.intensity = exit.unlocked
      ? 2.1 + Math.sin(elapsed * 4.5) * 0.45
      : 1.3 + Math.sin(elapsed * 2.2) * 0.25;

    // 8. Ceiling lights (flicker, Màn 20 alarm, Màn 30 trailing blackout, Ch4 mine suppressors, Màn 50 doomsday crimson)
    const playerPos =
      worldState?.localPlayerPos ||
      flashlightInfo?.playerPos ||
      flashlightInfo?.position ||
      flashlightInfo?.origin ||
      mapData.spawnPoints[0];

    const lightSuppressors =
      flashlightInfo?.lightSuppressors || worldState?.lightSuppressors || null;
    const doomsdayFactor = Math.max(
      0,
      Math.min(
        1,
        Number(
          flashlightInfo?.doomsdayFactor ??
            worldState?.doomsdayFactor ??
            (worldState?.doomsdayActive ? 1 : 0)
        ) || 0
      )
    );

    // Tint Ch5 paper lanterns crimson during Màn 50 "Đêm Tận"
    if (lanternMats.length > 0 && doomsdayFactor > 0.01) {
      const dPulse = 0.65 + 0.35 * Math.sin(elapsed * 3.8);
      for (const lm of lanternMats) {
        lm.emissive.setHex(0xc28640).lerp(doomsdayCrimsonColor, doomsdayFactor * 0.88);
        lm.emissiveIntensity = 0.72 + doomsdayFactor * 0.55 * dPulse;
      }
    }

    if (!isBlackout) {
      const alarmPulse = hasHospitalAlarm
        ? Math.pow(0.5 + 0.5 * Math.sin(elapsed * 5.2), 2.2)
        : 0;
      const doomsdayPulse = doomsdayFactor > 0 ? 0.55 + 0.45 * Math.sin(elapsed * 3.2) : 0;

      if (hasHospitalAlarm) {
        for (const ab of alarmBeacons) {
          const bWave = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 5.2 + ab.phase * 0.15), 2);
          ab.domeMat.color.setRGB(0.25 + bWave * 0.75, 0.02, 0.02);
        }
      }

      const px = playerPos?.x ?? 0;
      const pz = playerPos?.z ?? 0;

      for (const fx of ceilingFixtures) {
        if (hasTrailingBlackout && fx.data.isHallway && fx.state !== 'dead') {
          const dx = fx.data.position.x - px;
          const dz = fx.data.position.z - pz;
          const dist = Math.hypot(dx, dz);

          if (fx.state === 'lit') {
            if (dist < 4.2) {
              fx.passedSeen = true;
            } else if (fx.passedSeen && dist > 4.9) {
              fx.state = 'dying';
              fx.dieTimer = 0.42;
            }
          } else if (fx.state === 'dying') {
            fx.dieTimer -= safeDt;
            if (fx.dieTimer <= 0) {
              extinguishLight(fx.id);
              const popInfo = { id: fx.id, position: { ...fx.data.position } };
              lastPoppedLights.push(popInfo);
              if (typeof flashlightInfo?.onLightPop === 'function') {
                flashlightInfo.onLightPop(popInfo.position);
              } else if (typeof worldState?.onLightPop === 'function') {
                worldState.onLightPop(popInfo.position);
              }
              continue;
            }
          }
        }

        if (fx.state === 'dead') {
          fx.currentFactor = 0;
          fx.tubeMat.emissiveIntensity = 0;
          continue;
        }

        // Bóng Đêm Hầm Mỏ light suppression (dims/extinguishes lights within ~8.5m!)
        let targetSuppress = 1.0;
        if (Array.isArray(lightSuppressors) && lightSuppressors.length > 0) {
          for (const sup of lightSuppressors) {
            const rad = sup?.radius || 8.5;
            const sdx = fx.data.position.x - (sup.x || 0);
            const sdz = fx.data.position.z - (sup.z || 0);
            const sDist = Math.hypot(sdx, sdz);
            if (sDist < rad) {
              const t = sDist / rad; // 0 at monster, 1 at edge
              const dim = t < 0.65 ? 0.02 : (t - 0.65) / 0.35;
              if (dim < targetSuppress) targetSuppress = dim;
            }
          }
        }
        fx.suppressMul += (targetSuppress - fx.suppressMul) * Math.min(1, safeDt * 6.5);

        let factor = 1.0;
        if (fx.state === 'dying') {
          factor = Math.sin(elapsed * 75 + fx.phase) > 0 ? 1.55 : 0.05;
        } else if (fx.flicker) {
          const wave =
            Math.sin(elapsed * 13.7 + fx.phase) *
            Math.sin(elapsed * 29.3 + fx.phase * 1.9);
          factor = wave > 0.62 ? 0.14 : wave > 0.48 ? 0.55 : 0.96;
        }
        fx.currentFactor = factor * fx.suppressMul;

        if (hasHospitalAlarm) {
          tempLightColor.copy(baseLightColor).lerp(alarmRedColor, alarmPulse * 0.82);
          fx.tubeMat.emissive.copy(tempLightColor);
          fx.tubeMat.emissiveIntensity = (0.55 + alarmPulse * 0.75) * fx.currentFactor;
        } else if (doomsdayFactor > 0.01) {
          tempLightColor.copy(baseLightColor).lerp(doomsdayCrimsonColor, doomsdayFactor * 0.85);
          fx.tubeMat.emissive.copy(tempLightColor);
          fx.tubeMat.emissiveIntensity =
            (fx.baseEmissive * (0.65 + doomsdayPulse * 0.55)) * fx.currentFactor;
        } else {
          fx.tubeMat.emissive.copy(baseLightColor);
          fx.tubeMat.emissiveIntensity = fx.baseEmissive * fx.currentFactor;
        }
      }

      if (playerPos && lightPool.length > 0) {
        const isMine = chapterInfo.chapter === 4;
        const sorted = ceilingFixtures
          .filter((fx) => fx.state !== 'dead' && fx.suppressMul > 0.05)
          .map((fx) => {
            const dx = fx.data.position.x - px;
            const dz = fx.data.position.z - pz;
            return { fx, dSq: dx * dx + dz * dz };
          })
          .sort((a, b) => a.dSq - b.dSq);

        for (let i = 0; i < lightPool.length; i++) {
          const pl = lightPool[i];
          const item = sorted[i];
          if (item && item.dSq < 26 * 26) {
            pl.position.set(
              item.fx.data.position.x,
              item.fx.data.position.y - 0.25,
              item.fx.data.position.z
            );
            if (hasHospitalAlarm) {
              tempLightColor.copy(baseLightColor).lerp(alarmRedColor, alarmPulse * 0.88);
              pl.color.copy(tempLightColor);
              pl.intensity = (0.75 + alarmPulse * 1.35) * item.fx.currentFactor;
            } else if (doomsdayFactor > 0.01) {
              tempLightColor.copy(baseLightColor).lerp(doomsdayCrimsonColor, doomsdayFactor * 0.9);
              pl.color.copy(tempLightColor);
              pl.intensity = (0.85 + doomsdayPulse * 0.85) * item.fx.currentFactor;
            } else {
              pl.color.copy(baseLightColor);
              const baseInt = isMine
                ? item.fx.data.isHallway
                  ? 0.68
                  : 0.82
                : item.fx.data.isHallway
                  ? 1.0
                  : 1.2;
              pl.intensity = baseInt * item.fx.currentFactor;
            }
          } else {
            pl.intensity = 0;
          }
        }
      }
    }

    // 9. UV hidden wall symbols: ONLY reveal smoothly when illuminated by flashlight cone!
    const flashOn = Boolean(flashlightInfo && (flashlightInfo.on || flashlightInfo.active));
    const fPosSrc = flashlightInfo?.position || flashlightInfo?.origin;
    const fDirSrc = flashlightInfo?.direction || flashlightInfo?.dir;
    const coneAngle = flashlightInfo?.angle || 0.52;
    const maxDist = flashlightInfo?.distance || 18.0;
    const cosCutoff = Math.cos(coneAngle * 0.92);

    if (flashOn && fPosSrc && fDirSrc) {
      _flashPos.set(fPosSrc.x, fPosSrc.y, fPosSrc.z);
      _flashDir.set(fDirSrc.x, fDirSrc.y, fDirSrc.z).normalize();
    }

    for (const uv of uvClueMeshes) {
      let targetOpacity = 0.0;
      if (flashOn && fPosSrc && fDirSrc) {
        _toClue.subVectors(uv.worldPos, _flashPos);
        const dist = _toClue.length();
        if (dist > 0.1 && dist < maxDist) {
          _toClue.divideScalar(dist);
          const coneDot = _flashDir.dot(_toClue);
          const frontDot = uv.normal.dot(_toClue);
          if (coneDot > cosCutoff && frontDot < -0.15) {
            const angularFactor = Math.min(1, (coneDot - cosCutoff) / Math.max(0.05, 1 - cosCutoff));
            const distFactor = Math.max(0.15, 1 - dist / maxDist);
            targetOpacity = Math.min(0.98, 0.25 + angularFactor * distFactor * 1.1);
          }
        }
      }
      const speed = targetOpacity > uv.opacity ? 6.5 : 4.2;
      uv.opacity += (targetOpacity - uv.opacity) * Math.min(1, safeDt * speed);
      if (uv.opacity < 0.005) uv.opacity = 0;
      uv.material.opacity = uv.opacity;
    }

    return { poppedLights: lastPoppedLights };
  }

  function dispose() {
    scene.remove(group);
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of extraTextures) t.dispose();
    textures.dispose();
  }

  return {
    group,
    interactables,
    update,
    setDoorOpen,
    setItemPicked,
    updatePuzzleVisual,
    setExitUnlocked,
    extinguishLight,
    poppedLights: lastPoppedLights,
    dispose,
  };
}
