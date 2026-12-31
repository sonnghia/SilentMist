// Three.js 3D Game Engine for Silent Mist (Chapters 1-5, Multi-Monster, Doomsday & FX)
import * as THREE from 'three';
import {
  PLAYER_EYE_HEIGHT,
  PUZZLE_TYPES,
  getFlashlightStats,
} from './constants.js';
import { buildMap3D } from '../generator/mapBuilder3D.js';
import { createPlayerAvatar } from '../models/playerModel.js';
import { createFirstPersonRig } from '../models/firstPersonRig.js';
import { createMonsterModel } from '../models/monsterModel.js';
import { PlayerController } from './playerController.js';

function segmentIntersectsAABB(ax, az, bx, bz, box) {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < box.minX || ax > box.maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (box.minX - ax) * invD;
    let t2 = (box.maxX - ax) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < box.minZ || az > box.maxZ) return false;
  } else {
    const invD = 1 / dz;
    let t1 = (box.minZ - az) * invD;
    let t2 = (box.maxZ - az) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return tmax >= 0 && tmin <= 1;
}

function buildDoorCollider(door) {
  const halfW = (door.width || 1.4) * 0.5;
  const halfT = 0.16;
  const cx = door.position.x;
  const cz = door.position.z;
  const alongX = door.axis ? door.axis === 'x' : Math.abs(Math.sin(door.yaw || 0)) < 0.707;
  if (alongX) {
    return { minX: cx - halfW, maxX: cx + halfW, minZ: cz - halfT, maxZ: cz + halfT };
  }
  return { minX: cx - halfT, maxX: cx + halfT, minZ: cz - halfW, maxZ: cz + halfW };
}

export class GameEngine {
  constructor(container, { audio, hudUI, chatAndPing, callbacks = {} }) {
    this.container = container;
    this.audio = audio;
    this.hudUI = hudUI;
    this.chatAndPing = chatAndPing;
    this.cb = callbacks;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // Three.js core
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / Math.max(1, window.innerHeight), 0.08, 80);
    this.scene.add(this.camera);

    // Intense close-range strobe SpotLight attached to camera for jumpscare face illumination
    this.jumpscareStrobeLight = new THREE.SpotLight(0xff1822, 0, 12, Math.PI * 0.42, 0.35, 1.0);
    this.jumpscareStrobeLight.position.set(0, 0.02, 0.05);
    this.jumpscareStrobeLight.target.position.set(0, 0, -2.0);
    this.jumpscareStrobeLight.visible = false;
    this.camera.add(this.jumpscareStrobeLight);
    this.camera.add(this.jumpscareStrobeLight.target);

    // Controller
    this.controller = new PlayerController(this.camera, this.renderer.domElement, {
      onInteract: (target) => this.cb.onInteract && this.cb.onInteract(target),
      onInteractPrompt: (text) => this.hudUI.setInteractPrompt(text),
      onReviveUI: (ratio, name) => this.hudUI.setReviveProgress(ratio, name),
      onReviveProgress: (targetId, active) => {
        if (active && this.audio) this.audio.playReviveTick();
        if (this.cb.onReviveProgress) this.cb.onReviveProgress(targetId, active);
      },
      onFootstep: (pos, isRun) => {
        if (this.audio) this.audio.playFootstep(pos, isRun, true);
      },
      onNoise: (kind, pos, radius) => {
        if (this.cb.onNoise) this.cb.onNoise(kind, pos, radius);
      },
      onPing: () => this._handleLocalPing(),
      onUseConsumable: (itemId) => this.cb.onUseConsumable && this.cb.onUseConsumable(itemId),
      onOpenJournal: () => this.cb.onOpenJournal && this.cb.onOpenJournal(),
      onOpenChat: () => this.cb.onOpenChat && this.cb.onOpenChat(),
      onPointerLockChange: (locked) => this.cb.onPointerLockChange && this.cb.onPointerLockChange(locked),
      onToast: (msg, variant) => this.hudUI.showToast(msg, variant),
      onClueDiscovered: (clue) => this.cb.onClueDiscovered && this.cb.onClueDiscovered(clue),
      onCycleSpectator: () => this._cycleSpectatorTarget(),
    });

    // Level state
    this.myId = null;
    this.mapData = null;
    this.levelConfig = null;
    this.worldState = null;
    this.worldView = null;
    this.ambientLight = null;
    this.hemiLight = null;
    this.fpRig = null;

    // Multi-monster Map (supports 1 monster normally, Màn 40 dual-monster, Màn 50 Đêm Tận dual-monster)
    this.monsterModels = new Map(); // id -> { id, monsterType, model, pos, targetPos, yaw, targetYaw, data, prevState, stepTimer, growlTimer }
    this.jumpscareMonsterId = null;

    // Màn 50 "Đêm Tận" blood-red fog transition & smoke burst FX
    this.doomsdayActive = false;
    this.doomsdayFactor = 0;
    this.baseFogColor = new THREE.Color(0x080a0f);
    this.baseFogDensity = 0.056;
    this.baseAmbientIntensity = 0.22;
    this.baseHemiIntensity = 0.17;
    this.hidingVisBlend = 0;
    this.doomsdayFogColor = new THREE.Color(0x220406);
    this._tempFogColor = new THREE.Color();
    this.smokeBursts = [];

    this.remoteAvatars = new Map(); // id -> { avatar, pos, targetPos, yaw, targetYaw, data, stepTimer }
    this.latestPlayers = [];
    this.spectatorTargetId = null;

    // Timers
    this.netSyncTimer = 0;
    this.flashlightHitTimer = 0;
    this.jumpscareTimer = 0;
    this.jumpscareAfterState = 'downed';
    this.abductState = null; // { phase: 'jumpscare'|'fade'|'daze', timer, teleportPos, monsterId, monsterPos, startPos }
    this.snatcherLookTimer = 0;
    this.snatcherSpotSent = false;
    this.isAbductionActive = false; // global lock: set on FIRST frame the snatcher is seen, cleared when sequence ends
    this.abductionWatchdog = 0;

    // Reusable math helpers
    this._camDir = new THREE.Vector3();
    this._camUp = new THREE.Vector3(0, 1, 0);
    this._monsterEyePos = new THREE.Vector3();
    this._toMonster = new THREE.Vector3();
    this._raycaster = new THREE.Raycaster();
    this._centerNDC = new THREE.Vector2(0, 0);

    this._onResize = () => this._handleResize();
    window.addEventListener('resize', this._onResize);
  }

  _handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setInputBlocked(blocked) {
    this.controller.inputBlocked = Boolean(blocked);
    if (blocked) {
      this.controller.keys.clear();
    }
  }

  requestPointerLock() {
    this.controller.requestPointerLock();
  }

  exitPointerLock() {
    this.controller.exitPointerLock();
  }

  loadLevel({ myId, mapData, config, worldState, players, monster }) {
    this.clearLevel();

    this.myId = myId;
    this.mapData = mapData;
    this.levelConfig = config || mapData.config;
    this.worldState = worldState;
    this.latestPlayers = players || [];

    const ch = this.levelConfig.chapterInfo;
    const fogDensity = this.levelConfig.isBlackout
      ? Math.min(0.095, (ch.fogDensity || 0.06) * 1.25)
      : (ch.fogDensity || 0.056);

    this.baseFogColor.setHex(ch.fogColor ?? 0x080a0f);
    this.baseFogDensity = fogDensity;
    this.doomsdayActive = Boolean(worldState?.doomsdayActive);
    this.doomsdayFactor = this.doomsdayActive ? 1 : 0;

    this.scene.background = this.baseFogColor.clone();
    this.scene.fog = new THREE.FogExp2(ch.fogColor ?? 0x080a0f, fogDensity);

    // Classic dark horror ambient lighting — strong contrast with the powerful upgraded flashlight beam!
    const ambInt = this.levelConfig.isBlackout ? 0.06 : (ch.ambientIntensity ?? 0.22);
    const hemiInt = this.levelConfig.isBlackout ? 0.05 : 0.17;
    this.baseAmbientIntensity = ambInt;
    this.baseHemiIntensity = hemiInt;
    this.hidingVisBlend = 0;
    this.renderer.toneMappingExposure = 1.0;

    this.ambientLight = new THREE.AmbientLight(ch.ambientColor ?? 0x141d2b, ambInt);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(
      ch.ambientColor ?? 0x182436,
      0x050608,
      hemiInt
    );
    this.scene.add(this.hemiLight);

    // Build procedural 3D map
    this.worldView = buildMap3D(this.scene, mapData);

    // Attach 3D ping system to scene
    if (this.chatAndPing) {
      this.chatAndPing.attachScene(this.scene);
    }

    // Spawn local player & first-person flashlight rig
    const me = this.latestPlayers.find((p) => p.id === this.myId) || this.latestPlayers[0];
    const spawnPt = me
      ? { x: me.x, y: me.y || 0, z: me.z, yaw: me.yaw || 0 }
      : (mapData.spawnPoints?.[0] || { x: 2, y: 0, z: 2, yaw: 0 });

    const charId = me?.characterId || 'minh';
    this.fpRig = createFirstPersonRig(this.camera, charId);

    this.controller.resetForLevel({
      spawnPoint: spawnPt,
      flashlightLevel: me?.upgrades?.flashlightLevel || 1,
      staminaLevel: me?.upgrades?.staminaLevel || 1,
      battery: me?.battery ?? 100,
    });
    this.controller.enabled = true;
    this.controller.inputBlocked = false;

    // Initialize monster(s) via unified multi-monster snapshot handler
    const initialMonster = monster || {
      id: 'primary',
      monsterType: this.levelConfig.monsterType || 'shadow',
      ...(mapData.monsterSpawn || { x: 10, y: 0, z: 10 }),
      yaw: 0,
      state: 'patrol',
      speed: 0,
      stunProgress: 0,
    };
    this.applyMonsterSnapshot(initialMonster);

    // Sync initial remote players & world state
    this.applyPlayersSnapshot(this.latestPlayers);
    this.applyWorldState(worldState);

    this.jumpscareTimer = 0;
    this.jumpscareMonsterId = null;
    this.abductState = null;
    this.snatcherLookTimer = 0;
    this.snatcherSpotSent = false;
    this.isAbductionActive = false;
    this.abductionWatchdog = 0;
    this.hudUI.setJumpscareActive(false);
    this.hudUI.setAbductionVisual('none');
    this.hudUI.setLockerMode(false);
    this.hudUI.updateThreatIndicators([], true);
    this.hudUI.setPlayerStateBanner('alive');
    this.hudUI.setStunProgress(0);

    this.startLoop();
  }

  clearLevel() {
    this.stopLoop();
    this.controller.enabled = false;
    this.controller.exitPointerLock();

    if (this.chatAndPing) {
      this.chatAndPing.clearPings();
    }

    this._clearSmokeBursts();

    if (this.worldView) {
      try {
        this.worldView.dispose();
      } catch (err) {
        console.warn('[Silent Mist] worldView.dispose warning:', err);
      }
      this.worldView = null;
    }

    if (this.fpRig) {
      try {
        this.fpRig.dispose();
      } catch {
        // ignore
      }
      this.fpRig = null;
    }

    for (const entry of this.monsterModels.values()) {
      try {
        entry.model.dispose();
      } catch {
        // ignore
      }
    }
    this.monsterModels.clear();

    for (const entry of this.remoteAvatars.values()) {
      try {
        entry.avatar.dispose();
      } catch {
        // ignore
      }
    }
    this.remoteAvatars.clear();

    if (this.ambientLight) {
      this.scene.remove(this.ambientLight);
      this.ambientLight = null;
    }
    if (this.hemiLight) {
      this.scene.remove(this.hemiLight);
      this.hemiLight = null;
    }

    this.mapData = null;
    this.worldState = null;
    this.latestPlayers = [];
    this.jumpscareTimer = 0;
    this.jumpscareMonsterId = null;
    this.doomsdayActive = false;
    this.doomsdayFactor = 0;
    this.hidingVisBlend = 0;
    this.renderer.toneMappingExposure = 1.0;
    if (this.jumpscareStrobeLight) {
      this.jumpscareStrobeLight.intensity = 0;
      this.jumpscareStrobeLight.visible = false;
    }

    if (this.audio) {
      this.audio.setAmbientState({
        active: false,
        isChase: false,
        exhausted: false,
        monsterDist: 999,
        isBlackout: false,
        hasHospitalAlarm: false,
        hasTrailingBlackout: false,
        isMine: false,
        isDoomsday: false,
      });
    }
  }

  activateDoomsday() {
    this.doomsdayActive = true;
  }

  spawnBlinkSmokeBurst(pos) {
    if (!pos || !this.scene) return;
    const group = new THREE.Group();
    group.position.set(pos.x ?? 0, (pos.y ?? 0.3) + 0.85, pos.z ?? 0);

    const puffs = [];
    const geo = new THREE.SphereGeometry(0.24, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x09060c,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });

    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(geo, mat);
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 1.4;
      const vy = (Math.random() - 0.35) * 1.2;
      m.position.set((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.4);
      m.scale.setScalar(0.6 + Math.random() * 0.8);
      group.add(m);
      puffs.push({ mesh: m, vx: Math.cos(ang) * spd, vy, vz: Math.sin(ang) * spd });
    }

    this.scene.add(group);
    this.smokeBursts.push({ group, geo, mat, puffs, age: 0, maxAge: 0.85 });
  }

  _updateSmokeBursts(dt) {
    for (let i = this.smokeBursts.length - 1; i >= 0; i--) {
      const b = this.smokeBursts[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.scene.remove(b.group);
        b.geo.dispose();
        b.mat.dispose();
        this.smokeBursts.splice(i, 1);
        continue;
      }
      const t = b.age / b.maxAge;
      b.mat.opacity = 0.78 * (1 - t);
      for (const p of b.puffs) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.addScalar(dt * 1.3);
      }
    }
  }

  _clearSmokeBursts() {
    for (const b of this.smokeBursts) {
      this.scene.remove(b.group);
      b.geo.dispose();
      b.mat.dispose();
    }
    this.smokeBursts.length = 0;
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      try {
        this._update(dt);
      } catch (err) {
        // Never let a single-frame exception kill the render loop (this caused the freeze/crash)
        console.error('[Silent Mist] L\u1ed7i trong v\u00f2ng l\u1eb7p c\u1eadp nh\u1eadt game:', err);
      }
      try {
        this.renderer.render(this.scene, this.camera);
      } catch (err) {
        console.error('[Silent Mist] L\u1ed7i render:', err);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  applyWorldState(ws) {
    if (!ws) return;
    this.worldState = ws;
    if (ws.doomsdayActive && !this.doomsdayActive) {
      this.activateDoomsday();
    }

    if (this.worldView) {
      if (Array.isArray(ws.doors)) {
        for (const d of ws.doors) {
          if (typeof this.worldView.setDoorOpen === 'function') {
            this.worldView.setDoorOpen(d.id, Boolean(d.open));
          }
        }
      }
      if (Array.isArray(ws.collectibles)) {
        for (const c of ws.collectibles) {
          if (c.picked && typeof this.worldView.setItemPicked === 'function') {
            this.worldView.setItemPicked(c.id);
          }
        }
      }
      if (Array.isArray(ws.puzzles)) {
        for (const p of ws.puzzles) {
          if (typeof this.worldView.updatePuzzleVisual === 'function') {
            this.worldView.updatePuzzleVisual(p);
          }
        }
      }
      if (ws.exitDoor && typeof this.worldView.setExitUnlocked === 'function') {
        this.worldView.setExitUnlocked(Boolean(ws.exitDoor.unlocked));
      }
    }
  }

  applyPlayersSnapshot(players = []) {
    this.latestPlayers = players;
    const seenIds = new Set();

    for (const p of players) {
      seenIds.add(p.id);
      if (p.id === this.myId) {
        if (p.upgrades) {
          this.controller.setUpgrades(p.upgrades);
        }
        if (this.jumpscareTimer <= 0 && p.state !== this.controller.playerState) {
          const locker = p.hidingLockerId
            ? this.worldState?.lockers?.find((l) => l.id === p.hidingLockerId)
            : null;
          this.controller.setPlayerState(p.state, locker);
          this.hudUI.setLockerMode(p.state === 'hiding');
          if (p.state === 'alive' || p.state === 'hiding') {
            this.hudUI.setPlayerStateBanner('alive');
          }
        }
        continue;
      }

      let entry = this.remoteAvatars.get(p.id);
      if (!entry) {
        const avatar = createPlayerAvatar(p.characterId || 'minh', p.name || 'Đồng đội');
        avatar.group.position.set(p.x, p.y || 0, p.z);
        avatar.group.rotation.y = p.yaw || 0;
        this.scene.add(avatar.group);
        entry = {
          avatar,
          pos: new THREE.Vector3(p.x, p.y || 0, p.z),
          targetPos: new THREE.Vector3(p.x, p.y || 0, p.z),
          yaw: p.yaw || 0,
          targetYaw: p.yaw || 0,
          data: p,
          stepTimer: 0,
        };
        this.remoteAvatars.set(p.id, entry);
      } else {
        entry.targetPos.set(p.x, p.y || 0, p.z);
        entry.targetYaw = p.yaw || 0;
        entry.data = p;
      }
    }

    for (const [id, entry] of this.remoteAvatars.entries()) {
      if (!seenIds.has(id)) {
        entry.avatar.dispose();
        this.remoteAvatars.delete(id);
      }
    }
  }

  applyMonsterSnapshot(snapshot) {
    if (!snapshot) return;

    const list =
      Array.isArray(snapshot.monsters) && snapshot.monsters.length > 0
        ? snapshot.monsters
        : [snapshot];

    const seenIds = new Set();
    let hasBlindMonster = false;

    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m) continue;
      const id = m.id || (i === 0 ? 'primary' : `monster-${i}`);
      const mType = m.monsterType || this.levelConfig?.monsterType || 'shadow';
      seenIds.add(id);
      if (mType === 'blind_bandaged') hasBlindMonster = true;

      let entry = this.monsterModels.get(id);
      if (!entry || entry.monsterType !== mType) {
        if (entry) {
          try {
            entry.model.dispose();
          } catch {
            // ignore
          }
        }
        const model = createMonsterModel(mType || this.levelConfig?.chapter || 1);
        const startPos = new THREE.Vector3(m.x ?? 0, m.y ?? 0, m.z ?? 0);
        model.group.position.copy(startPos);
        model.group.rotation.y = m.yaw ?? 0;
        this.scene.add(model.group);
        entry = {
          id,
          monsterType: mType,
          model,
          pos: startPos.clone(),
          targetPos: startPos.clone(),
          yaw: m.yaw ?? 0,
          targetYaw: m.yaw ?? 0,
          data: m,
          prevState: m.state || 'patrol',
          stepTimer: 0,
          growlTimer: 2.0 + Math.random() * 2.5,
        };
        this.monsterModels.set(id, entry);
      } else {
        // Snap instantaneously if monster just blinked (> 4.5m jump in one tick)
        const jumpDist = Math.hypot((m.x ?? 0) - entry.pos.x, (m.z ?? 0) - entry.pos.z);
        entry.targetPos.set(m.x ?? 0, m.y ?? 0, m.z ?? 0);
        if (m.blinking || jumpDist > 4.5) {
          entry.pos.copy(entry.targetPos);
        }
        entry.targetYaw = m.yaw ?? 0;
        entry.data = m;

        if (snapshot.justStunned || m.justStunned || (entry.prevState !== 'stunned' && m.state === 'stunned')) {
          if (this.audio) this.audio.playMonsterStun(entry.pos);
        }
        entry.prevState = m.state || 'patrol';
      }
    }

    for (const [id, entry] of this.monsterModels.entries()) {
      if (!seenIds.has(id)) {
        try {
          entry.model.dispose();
        } catch {
          // ignore
        }
        this.monsterModels.delete(id);
      }
    }

    this.controller.emitWalkNoise = hasBlindMonster;
  }

  triggerLocalJumpscare(finalState = 'downed', monsterPos = null, monsterId = null) {
    this.jumpscareTimer = 1.12;
    this.jumpscareAfterState = finalState;
    this.hudUI.setLockerMode(false);
    this.hudUI.setJumpscareActive(true);
    this.hudUI.setStunProgress(0);
    if (this.audio) this.audio.playJumpscare();

    // Pick the monster that caught us (by id, closest to monsterPos, or closest to camera)
    let chosen = monsterId ? this.monsterModels.get(monsterId) : null;
    if (!chosen && this.monsterModels.size > 0) {
      const refX = monsterPos?.x ?? this.camera.position.x;
      const refZ = monsterPos?.z ?? this.camera.position.z;
      let bestDist = Infinity;
      for (const entry of this.monsterModels.values()) {
        const d = Math.hypot(entry.pos.x - refX, entry.pos.z - refZ);
        if (d < bestDist) {
          bestDist = d;
          chosen = entry;
        }
      }
    }

    if (chosen) {
      this.jumpscareMonsterId = chosen.id;
      if (monsterPos) {
        chosen.pos.set(monsterPos.x, monsterPos.y || 0, monsterPos.z);
        chosen.targetPos.copy(chosen.pos);
      }
    }
  }

  /**
   * Triggers Kẻ Kéo Bóng (Snatcher) non-lethal abduction sequence:
   * 1.2s purple-strobe jumpscare + violent shake -> 0.5s dark fade & safe teleport -> 2.0s daze vignette!
   */
  triggerLocalAbduction(monsterPos, teleportPos, monsterId = 'snatcher') {
    try {
      this._triggerLocalAbductionInner(monsterPos, teleportPos, monsterId);
    } catch (err) {
      console.error('[Silent Mist] Lỗi khi kích hoạt bắt cóc, dịch chuyển trực tiếp:', err);
      this._applyAbductionTeleport(teleportPos);
      this._endAbduction();
    }
  }

  _triggerLocalAbductionInner(monsterPos, teleportPos, monsterId = 'snatcher') {
    if (this.jumpscareTimer > 0) {
      this.isAbductionActive = false;
      return; // Don't override lethal jumpscare
    }
    if (this.abductState) return; // already running — ignore duplicate triggers
    this.isAbductionActive = true;
    const entry = this.monsterModels.get(monsterId || 'snatcher');
    const startPos = entry
      ? entry.pos.clone()
      : monsterPos
        ? new THREE.Vector3(monsterPos.x, monsterPos.y || 0, monsterPos.z)
        : this.camera.position.clone().addScaledVector(this._camDir, 4.0);

    this.abductState = {
      phase: 'jumpscare',
      timer: 1.2,
      elapsed: 0,
      teleportPos: teleportPos || { x: this.controller.position.x, y: 0, z: this.controller.position.z, yaw: this.controller.yaw },
      monsterId: monsterId || 'snatcher',
      monsterPos: monsterPos || null,
      startPos,
    };
    this.snatcherLookTimer = 0;
    this.snatcherSpotSent = true;
    try {
      this.hudUI.setAbductionVisual('jumpscare');
      if (this.audio && typeof this.audio.playSnatcherAbduct === 'function') {
        this.audio.playSnatcherAbduct();
      }
    } catch (err) {
      console.warn('[Silent Mist] Bỏ qua lỗi âm thanh/HUD jumpscare Snatcher:', err);
    }
  }

  _applyAbductionTeleport(tp) {
    if (!tp || !Number.isFinite(tp.x) || !Number.isFinite(tp.z)) return;
    const c = this.controller;
    c.position.set(tp.x, 0, tp.z);
    if (Number.isFinite(tp.yaw)) c.yaw = tp.yaw;
    c.pitch = 0;
    c.speed = 0; // reset velocity
    // Directly place camera at correct eye height so the player never falls through the floor
    this.camera.position.set(tp.x, PLAYER_EYE_HEIGHT, tp.z);
    this.camera.rotation.set(0, c.yaw, 0, 'YXZ');
    try {
      if (this.cb.onSendPlayerUpdate) {
        this.cb.onSendPlayerUpdate(c.getSnapshotPayload());
      }
    } catch (err) {
      console.warn('[Silent Mist] Không gửi được tọa độ dịch chuyển:', err);
    }
    // Snatcher dissolves away immediately after a successful abduction
    const entry = this.monsterModels.get('snatcher');
    if (entry && entry.model) entry.model.group.visible = false;
  }

  _endAbduction() {
    try {
      this.hudUI.setAbductionVisual('none');
      if (this.jumpscareStrobeLight) {
        this.jumpscareStrobeLight.intensity = 0;
        this.jumpscareStrobeLight.visible = false;
      }
    } catch (err) {
      console.warn(err);
    }
    this.abductState = null;
    this.snatcherSpotSent = false;
    this.snatcherLookTimer = 0;
    this.abductionWatchdog = 0;
    this.isAbductionActive = false;
  }

  _updateAbductionSequence(dt) {
    try {
      this._updateAbductionSequenceInner(dt);
    } catch (err) {
      console.error('[Silent Mist] Lỗi trong chuỗi bắt cóc — kết thúc an toàn:', err);
      const tp = this.abductState?.teleportPos;
      this._applyAbductionTeleport(tp);
      this._endAbduction();
    }
  }

  _updateAbductionSequenceInner(dt) {
    const ab = this.abductState;
    if (!ab) return;
    ab.timer -= dt;
    ab.elapsed = (ab.elapsed || 0) + dt;

    if (ab.phase === 'jumpscare') {
      // Lunge Kẻ Kéo Bóng rapidly straight up in front of the player's face in 0.18s, then lock & shake violently!
      const entry = this.monsterModels.get(ab.monsterId);
      const camPos = this.camera.position;
      this.camera.getWorldDirection(this._camDir);
      const horizDir = new THREE.Vector3(this._camDir.x, 0, this._camDir.z);
      if (horizDir.lengthSq() < 0.001) horizDir.set(0, 0, -1);
      horizDir.normalize();

      const lungeGoal = new THREE.Vector3(
        camPos.x + horizDir.x * 0.62,
        0,
        camPos.z + horizDir.z * 0.62
      );
      const lungeT = Math.min(1, ab.elapsed / 0.16);
      const easeOut = 1 - (1 - lungeT) * (1 - lungeT);

      if (entry && entry.model) {
        entry.model.group.visible = true;
        entry.pos.lerpVectors(ab.startPos, lungeGoal, easeOut);
        entry.targetPos.copy(entry.pos);
        entry.yaw = Math.atan2(camPos.x - entry.pos.x, camPos.z - entry.pos.z);
        entry.model.group.position.copy(entry.pos);
        entry.model.group.rotation.y = entry.yaw;
        entry.model.eyeWorldPos(this._monsterEyePos);
      } else {
        this._monsterEyePos.set(lungeGoal.x, 1.76, lungeGoal.z);
      }

      // Intense red-white-violet strobe light blasting straight into the Snatcher's vortex maw
      if (this.jumpscareStrobeLight) {
        this.jumpscareStrobeLight.visible = true;
        const flashStep = Math.floor(ab.elapsed * 26) % 3;
        this.jumpscareStrobeLight.color.setHex(
          flashStep === 0 ? 0xff1628 : flashStep === 1 ? 0xffffff : 0xc020ff
        );
        this.jumpscareStrobeLight.intensity = 20 + Math.random() * 10;
      }

      const shake = Math.max(0.04, (ab.timer / 1.2) * 0.17);
      this.camera.position.set(
        this.controller.position.x + (Math.random() - 0.5) * shake,
        PLAYER_EYE_HEIGHT + (Math.random() - 0.5) * shake,
        this.controller.position.z + (Math.random() - 0.5) * shake
      );
      this.camera.lookAt(
        this._monsterEyePos.x + (Math.random() - 0.5) * shake * 0.7,
        this._monsterEyePos.y + (Math.random() - 0.5) * shake * 0.7,
        this._monsterEyePos.z + (Math.random() - 0.5) * shake * 0.7
      );
      // Violent Dutch tilt roll during jumpscare
      this.camera.rotation.z += (Math.random() - 0.5) * 0.42;

      if (ab.timer <= 0) {
        ab.phase = 'fade';
        ab.timer = 0.5;
        if (this.jumpscareStrobeLight) {
          this.jumpscareStrobeLight.intensity = 0;
          this.jumpscareStrobeLight.visible = false;
        }
        this.hudUI.setAbductionVisual('fade');
        // Teleport local player safely to the destination stored BEFORE the effect started
        this._applyAbductionTeleport(ab.teleportPos);
      }
      return;
    }

    if (ab.phase === 'fade') {
      if (ab.timer <= 0) {
        ab.phase = 'daze';
        ab.timer = 2.0;
        this.hudUI.setAbductionVisual('daze', 1.0);
        this.hudUI.showToast('Bạn vừa bị Kẻ Kéo Bóng kéo đi nơi khác!', 'warn');
      }
      return;
    }

    if (ab.phase === 'daze') {
      const ratio = Math.max(0, Math.min(1, ab.timer / 2.0));
      this.hudUI.setAbductionVisual('daze', ratio);
      if (ab.timer <= 0) {
        this._endAbduction();
      }
    }
  }

  _checkSnatcherLineOfSight(dt, colliders, jumpscareActive) {
    // Global lock: once triggered, ignore ALL raycast checks until the abduction fully ends
    if (this.isAbductionActive) return;
    try {
      this._checkSnatcherLineOfSightInner(dt, colliders, jumpscareActive);
    } catch (err) {
      this.snatcherLookTimer = 0;
      console.warn('[Silent Mist] Bỏ qua lỗi kiểm tra tầm nhìn Snatcher:', err);
    }
  }

  _checkSnatcherLineOfSightInner(dt, colliders, jumpscareActive) {
    if (jumpscareActive || this.abductState || this.controller.playerState !== 'alive' || this.controller.inputBlocked) {
      this.snatcherLookTimer = 0;
      return;
    }

    const entry = this.monsterModels.get('snatcher');
    const mData = entry?.data;
    if (!entry || !mData || mData.hidden || mData.state !== 'lurk') {
      this.snatcherLookTimer = 0;
      this.snatcherSpotSent = false;
      return;
    }

    entry.model.eyeWorldPos(this._monsterEyePos);
    this._toMonster.subVectors(this._monsterEyePos, this.camera.position);
    const dist = this._toMonster.length();

    // Check distance <= 16m and angle from camera center < 30 degrees (cos(30°) ≈ 0.866)
    if (dist < 0.25 || dist > 16.0) {
      this.snatcherLookTimer = Math.max(0, this.snatcherLookTimer - dt * 2.5);
      return;
    }

    const dir = this._toMonster.clone().divideScalar(dist);
    const dot = this._camDir.dot(dir);
    if (dot < 0.866) {
      this.snatcherLookTimer = Math.max(0, this.snatcherLookTimer - dt * 2.5);
      return;
    }

    // 1) Fast 2D wall/closed-door AABB occlusion check
    const ax = this.camera.position.x;
    const az = this.camera.position.z;
    const bx = entry.pos.x;
    const bz = entry.pos.z;
    for (let i = 0; i < colliders.length; i++) {
      if (segmentIntersectsAABB(ax, az, bx, bz, colliders[i])) {
        this.snatcherLookTimer = Math.max(0, this.snatcherLookTimer - dt * 2.5);
        return;
      }
    }

    // 2) Full 3D Three.js Raycaster occlusion check against world geometry (walls, pillars, props, closed doors)
    if (this.worldView?.group) {
      this._raycaster.set(this.camera.position, dir);
      this._raycaster.near = 0.15;
      this._raycaster.far = Math.max(0.2, dist - 0.35);
      const hits = this._raycaster.intersectObjects(this.worldView.group.children, true);
      for (let i = 0; i < hits.length; i++) {
        const obj = hits[i].object;
        // Ignore transparent glow halos / sprites / steam puffs — only solid meshes block sight
        if (obj && obj.isMesh && obj.visible && (!obj.material || !obj.material.transparent)) {
          this.snatcherLookTimer = Math.max(0, this.snatcherLookTimer - dt * 2.5);
          return;
        }
      }
    }

    // Clear unobstructed direct Line of Sight! Maintain for 0.28s to prevent corner-clip false triggers
    this.snatcherLookTimer += dt;
    if (this.snatcherLookTimer >= 0.28 && !this.snatcherSpotSent) {
      // Lock IMMEDIATELY on this first qualifying frame so no further trigger/jumpscare/sound can start
      this.isAbductionActive = true;
      this.abductionWatchdog = 2.0;
      this.snatcherSpotSent = true;
      if (this.cb.onSnatcherSpotted) {
        this.cb.onSnatcherSpotted(entry.id);
      }
    }
  }

  _buildActiveColliders() {
    const colliders = [];
    if (this.mapData?.walls) {
      for (const w of this.mapData.walls) colliders.push(w);
    }
    if (this.mapData?.props) {
      for (const pr of this.mapData.props) {
        if (pr && pr.collider) colliders.push(pr.collider);
      }
    }
    const doors = this.worldState?.doors || this.mapData?.doors || [];
    for (const d of doors) {
      if (d && !d.open) {
        colliders.push(buildDoorCollider(d));
      }
    }
    return colliders;
  }

  _buildLiveInteractables() {
    const list = [];
    const ws = this.worldState;
    if (!ws) return list;

    // Doors
    for (const d of ws.doors || []) {
      list.push({
        id: d.id,
        kind: 'door',
        label: d.locked
          ? `Cửa ${d.roomName || ''} (Đang khóa)`
          : d.open
            ? `Đóng cửa ${d.roomName || ''}`.trim()
            : `Mở cửa ${d.roomName || ''}`.trim(),
        position: { x: d.position.x, y: 1.35, z: d.position.z },
        radius: 2.5,
        data: d,
      });
    }

    // Lockers
    for (const l of ws.lockers || []) {
      const occupied = Boolean(l.occupantId && l.occupantId !== this.myId);
      list.push({
        id: l.id,
        kind: 'locker',
        label: occupied ? 'Tủ sắt (Đã có người trốn)' : 'Trốn vào tủ sắt',
        position: { x: l.position.x, y: 1.3, z: l.position.z },
        radius: 2.4,
        disabled: occupied,
        data: l,
      });
    }

    // Unpicked Collectibles (coins, fuses, keycards, notes, relics)
    for (const c of ws.collectibles || []) {
      if (c.picked) continue;
      let prefix = 'Nhặt';
      if (c.kind === 'note') prefix = 'Đọc ghi chú:';
      const itemLabel = c.relicName || c.label || 'Vật phẩm';
      list.push({
        id: c.id,
        kind: 'collectible',
        label: `${prefix} ${itemLabel}`,
        position: c.position,
        radius: 2.5,
        data: c,
      });
    }

    // Unsolved Puzzles (All 8 types across Chapters 1-5)
    for (const p of ws.puzzles || []) {
      if (p.solved) continue;

      if (p.type === PUZZLE_TYPES.SYMBOLS && Array.isArray(p.data?.switches)) {
        for (const sw of p.data.switches) {
          if (sw.pressed) continue;
          list.push({
            id: sw.id,
            kind: 'symbol_switch',
            label: `Nhấn công tắc ${sw.symbolName || sw.symbolId} (${sw.glyph || ''})`,
            position: sw.position,
            radius: 2.4,
            data: { puzzle: p, switchObj: sw },
          });
        }
      } else if (p.type === PUZZLE_TYPES.STEAM_VALVES && Array.isArray(p.data?.valves)) {
        for (const valve of p.data.valves) {
          if (valve.closed) continue;
          list.push({
            id: valve.id,
            kind: 'steam_valve',
            label: `Khóa ${valve.label || 'van hơi nước'}`,
            position: valve.position,
            radius: 2.5,
            data: { puzzleId: p.id, valveId: valve.id, valve, puzzle: p },
          });
        }
      } else if (p.type === PUZZLE_TYPES.COLOR_BREAKER) {
        const cur = p.data?.currentProgress?.length || 0;
        const tot = p.data?.sequence?.length || 4;
        list.push({
          id: p.id,
          kind: 'puzzle_color_breaker',
          label: `Mở bảng công tắc màu (${cur}/${tot})`,
          position: p.position,
          radius: 2.6,
          data: p,
        });
      } else if (p.type === PUZZLE_TYPES.BACKUP_GENERATORS && Array.isArray(p.data?.generators)) {
        for (const gen of p.data.generators) {
          if (gen.activated) continue;
          list.push({
            id: gen.id,
            kind: 'backup_generator',
            label: `Kích hoạt ${gen.label || `Trạm Phát Điện #${gen.order}`}`,
            position: gen.position,
            radius: 2.6,
            data: { puzzleId: p.id, generatorId: gen.id, order: gen.order, generator: gen, puzzle: p },
          });
        }
      } else if (p.type === PUZZLE_TYPES.RELIC_ALTAR) {
        const placed = p.data?.placedCount || 0;
        const req = p.data?.requiredCount || p.data?.slots?.length || 3;
        list.push({
          id: p.id,
          kind: 'puzzle_relic_altar',
          label: `Đặt Cổ Vật Lên Bệ Thờ (${placed}/${req})`,
          position: p.position,
          radius: 2.8,
          data: p,
        });
      } else {
        let label = p.title || 'Tương tác cơ chế';
        if (p.type === PUZZLE_TYPES.FUSE) {
          const cur = p.data?.installedCount || 0;
          const req = p.data?.requiredCount || 2;
          label = `Lắp Cầu Chì (${cur}/${req})`;
        } else if (p.type === PUZZLE_TYPES.KEYPAD) {
          label = 'Mở Bàn Phím Mật Mã';
        } else if (p.type === PUZZLE_TYPES.KEYCARD) {
          label = `Quẹt ${p.data?.keycardName || 'Thẻ Từ'}`;
        }
        list.push({
          id: p.id,
          kind: 'puzzle',
          label,
          position: p.position,
          radius: 2.6,
          data: p,
        });
      }
    }

    // Visible Clues on walls (Keypad digits & Color Breaker whiteboard diagrams)
    for (const clue of this.mapData?.clues || []) {
      if (clue.requiresFlashlight) continue;
      const clueLabel = clue.kind === 'color_diagram'
        ? 'Xem sơ đồ bảng điện màu (Bảng Trắng)'
        : `Xem mảnh giấy (${clue.shortLabel || 'Manh mối'})`;
      list.push({
        id: clue.id,
        kind: 'clue',
        label: clueLabel,
        position: clue.position,
        radius: 2.5,
        data: clue,
      });
    }

    // Exit Door
    if (ws.exitDoor?.position) {
      const unlocked = Boolean(ws.exitDoor.unlocked);
      list.push({
        id: ws.exitDoor.id || 'exit-door',
        kind: 'exit',
        label: unlocked
          ? `Thoát qua ${ws.exitDoor.label || 'Cửa Thoát Hiểm'} (ĐÃ MỞ!)`
          : `${ws.exitDoor.label || 'Cửa Thoát Hiểm'} (Cần giải đủ câu đố)`,
        position: { x: ws.exitDoor.position.x, y: 1.5, z: ws.exitDoor.position.z },
        radius: 3.1,
        data: ws.exitDoor,
      });
    }

    return list;
  }

  _update(dt) {
    if (!this.mapData) return;

    const colliders = this._buildActiveColliders();
    const interactables = this._buildLiveInteractables();
    const downedTeammates = this.latestPlayers.filter(
      (p) => p.id !== this.myId && p.state === 'downed'
    );

    // Watchdog: if the server never confirms the abduction (e.g. rejected), release the lock instead of freezing
    if (this.isAbductionActive && !this.abductState) {
      this.abductionWatchdog -= dt;
      if (this.abductionWatchdog <= 0) {
        this.isAbductionActive = false;
        this.snatcherSpotSent = false;
        this.snatcherLookTimer = 0;
      }
    }

    const abductCameraLocked = Boolean(this.abductState && (this.abductState.phase === 'jumpscare' || this.abductState.phase === 'fade'));
    const jumpscareActive = this.jumpscareTimer > 0 || abductCameraLocked;

    // 1. Update local PlayerController
    const ctrlInfo = this.controller.update(dt, {
      colliders,
      interactables,
      downedTeammates,
      clues: this.mapData.clues || [],
      jumpscareActive,
    });

    // 2. Update Remote Player Avatars & 3D spatial footsteps
    const lerpK = 1 - Math.exp(-12 * dt);
    for (const entry of this.remoteAvatars.values()) {
      entry.pos.lerp(entry.targetPos, lerpK);
      let dYaw = entry.targetYaw - entry.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      entry.yaw += dYaw * lerpK;

      const d = entry.data;
      entry.avatar.group.visible = d.state !== 'dead';
      entry.avatar.group.position.copy(entry.pos);
      entry.avatar.group.rotation.y = entry.yaw;
      entry.avatar.setPose(
        {
          anim: d.anim || 'idle',
          pitch: d.pitch || 0,
          speed: d.speed || 0,
          flashlightOn: Boolean(d.flashlightOn && d.state === 'alive'),
          batteryRatio: 1.0,
        },
        dt
      );

      if (d.state === 'alive' && (d.anim === 'walk' || d.anim === 'run')) {
        const interval = d.anim === 'run' ? 0.35 : 0.56;
        entry.stepTimer += dt;
        if (entry.stepTimer >= interval) {
          entry.stepTimer = 0;
          if (this.audio) this.audio.playFootstep(entry.pos, d.anim === 'run', false);
        }
      }
    }

    // 3. Update ALL Active Monster 3D Models, Spatial Sounds, Light Suppressors & Mist Interference
    let nearestMonsterDist = 999;
    let anyMonsterChasing = false;
    const lightSuppressors = [];
    let mistInterference = 0;

    for (const entry of this.monsterModels.values()) {
      const mData = entry.data || {};
      const isSnatcher = entry.monsterType === 'snatcher';
      const isHiddenSnatcher = isSnatcher && (Boolean(mData.hidden) || mData.state === 'hidden');
      const isAbductTarget = Boolean(this.abductState && this.abductState.phase === 'jumpscare' && entry.id === this.abductState.monsterId);
      const isJumpscareTarget = (this.jumpscareTimer > 0 && entry.id === this.jumpscareMonsterId) || isAbductTarget;

      if (!isJumpscareTarget) {
        entry.pos.lerp(entry.targetPos, 1 - Math.exp(-10 * dt));
        let mdy = entry.targetYaw - entry.yaw;
        while (mdy > Math.PI) mdy -= Math.PI * 2;
        while (mdy < -Math.PI) mdy += Math.PI * 2;
        entry.yaw += mdy * (1 - Math.exp(-10 * dt));
      }

      entry.model.group.position.copy(entry.pos);
      entry.model.group.rotation.y = entry.yaw;
      entry.model.update(dt, {
        state: isJumpscareTarget ? 'jumpscare' : (mData.state || 'patrol'),
        speed: mData.speed || 0,
        stunProgress: mData.stunProgress || 0,
        listening: Boolean(mData.listening),
        mimicDistortion: mData.mimicDistortion || 0,
        isolatedRage: Boolean(mData.isolatedRage),
        blinking: Boolean(mData.blinking),
        blinkAlpha: mData.blinkAlpha ?? (mData.blinking ? 0.15 : 1.0),
        hidden: isHiddenSnatcher && !isAbductTarget,
      });

      if (isHiddenSnatcher) continue;

      const dist = this.camera.position.distanceTo(entry.pos);
      if (!isSnatcher) {
        if (dist < nearestMonsterDist) nearestMonsterDist = dist;
        if (mData.state === 'chase' && dist < 24) anyMonsterChasing = true;
      }

      // Chapter 4 Bóng Đêm Hầm Mỏ suppresses lights within 8.5m
      if (entry.monsterType === 'mine_stalker') {
        lightSuppressors.push({ x: entry.pos.x, z: entry.pos.z, radius: 8.5 });
      }

      // Chapter 5 Thực Thể Rừng Sương causes flashlight electromagnetic interference within 11m
      if (entry.monsterType === 'mist_entity' && dist < 11.0) {
        const factor = Math.max(0, Math.min(1, (11.0 - dist) / 8.5));
        if (factor > mistInterference) mistInterference = factor;
      }

      // Spatial heavy monster footsteps (skip for floating mist_entity & silent snatcher)
      const mSpeed = mData.speed || 0;
      if (!jumpscareActive && mSpeed > 0.3 && mData.state !== 'stunned' && entry.monsterType !== 'mist_entity' && !isSnatcher) {
        const interval = Math.max(0.28, 0.92 / Math.max(1.2, mSpeed * 0.65));
        entry.stepTimer += dt;
        if (entry.stepTimer >= interval) {
          entry.stepTimer = 0;
          if (dist < 32 && this.audio) {
            this.audio.playMonsterFootstep(entry.pos);
          }
        }
      }

      // Eerie monster growls when close or chasing (Snatcher stays eerily quiet)
      entry.growlTimer -= dt;
      if (!jumpscareActive && !isSnatcher && entry.growlTimer <= 0 && dist < 24) {
        const chasing = mData.state === 'chase';
        entry.growlTimer = chasing ? (2.2 + Math.random() * 2.2) : (5.0 + Math.random() * 5.0);
        if (this.audio) {
          this.audio.playMonsterGrowl(entry.pos, chasing ? 0.9 : 0.45);
        }
      }
    }

    // 4. Handle Lethal Jumpscare, Snatcher Abduction Sequence, OR Spectator Camera
    if (this.jumpscareTimer > 0) {
      this._updateJumpscareCamera(dt);
    } else if (this.abductState) {
      this._updateAbductionSequence(dt);
    } else if (this.controller.playerState === 'dead') {
      this._updateSpectatorCamera(dt);
    }

    // 5. Flashlight-on-Monster-Face Stun Raycast (across all non-blind monsters!)
    const flashStats = getFlashlightStats(this.controller.flashlightLevel);
    const flashlightActive = Boolean(
      this.controller.flashlightOn &&
      this.controller.playerState === 'alive' &&
      !jumpscareActive
    );

    this.camera.getWorldDirection(this._camDir);

    // 5b. Update Red Directional Threat Indicators around crosshair (ONLY standard damage monsters — NO teleport monsters!)
    const threats = [];
    const fwdLen = Math.hypot(this._camDir.x, this._camDir.z) || 1;
    const fwdX = this._camDir.x / fwdLen;
    const fwdZ = this._camDir.z / fwdLen;
    const rightX = -fwdZ;
    const rightZ = fwdX;
    for (const entry of this.monsterModels.values()) {
      const mData = entry.data || {};
      // Completely disable directional threat indicators for teleporting monsters (Kẻ Kéo Bóng & Thực Thể Rừng Sương)
      if (entry.monsterType === 'snatcher' || entry.monsterType === 'mist_entity') continue;
      if (Boolean(mData.hidden) || mData.state === 'hidden' || mData.state === 'vanish') continue;
      const dx = entry.pos.x - this.camera.position.x;
      const dz = entry.pos.z - this.camera.position.z;
      const dist = Math.hypot(dx, dz);
      const isChasing = mData.state === 'chase' || mData.state === 'jumpscare';
      const isStunned = mData.state === 'stunned';
      const isRetreating = mData.state === 'retreat';
      if (isStunned) continue;
      if (isRetreating && dist > 11) continue;
      if (dist <= 25 || isChasing) {
        const fDot = dx * fwdX + dz * fwdZ;
        const rDot = dx * rightX + dz * rightZ;
        const angleDeg = (Math.atan2(rDot, fDot) * 180) / Math.PI;
        const prox = Math.max(0, Math.min(1, (25 - dist) / 21));
        const intensity = isChasing
          ? Math.max(0.55, Math.min(1, prox * 0.72 + 0.45))
          : isRetreating
            ? prox * 0.38
            : Math.max(0.2, prox * 0.85);
        threats.push({
          id: entry.id,
          variant: 'lethal',
          angleDeg,
          dist,
          intensity,
          chasing: isChasing,
          enraged: Boolean(mData.isolatedRage),
        });
      }
    }
    this.hudUI.updateThreatIndicators(threats, jumpscareActive || this.controller.playerState === 'dead');
    // 5c. Kẻ Kéo Bóng (Snatcher) Direct Line-of-Sight Raycaster Check (<30°, <=16m, 0.28s hold, zero wall penetration)
    this._checkSnatcherLineOfSight(dt, colliders, jumpscareActive);

    const hitEntry = this._findFlashlightHitMonster(flashlightActive, flashStats, colliders);
    const shiningAtFace = Boolean(hitEntry);
    this.controller.shiningMonsterFace = shiningAtFace;

    if (shiningAtFace) {
      this.flashlightHitTimer += dt;
      if (this.flashlightHitTimer >= 0.09) {
        this.flashlightHitTimer = 0;
        if (this.cb.onFlashlightHitMonster) {
          this.cb.onFlashlightHitMonster(true, 1.0, hitEntry.id);
        }
      }
    } else {
      this.flashlightHitTimer = 0.09;
    }

    // Compute highest visible stun progress among non-blind monsters
    let maxStunProg = 0;
    let anyStunned = false;
    for (const entry of this.monsterModels.values()) {
      if (entry.monsterType === 'blind_bandaged') continue;
      const p = entry.data?.stunProgress || 0;
      if (p > maxStunProg) maxStunProg = p;
      if (entry.data?.state === 'stunned') anyStunned = true;
    }
    const showStunRatio =
      shiningAtFace || maxStunProg > 0.05
        ? Math.max(maxStunProg, shiningAtFace ? 0.06 : 0)
        : 0;
    this.hudUI.setStunProgress(anyStunned ? 1 : showStunRatio);

    // 6. Update First-Person Arm + Flashlight Rig (with Ch5 mist_entity interference!)
    if (this.fpRig) {
      const hideRig =
        this.controller.playerState === 'hiding' ||
        this.controller.playerState === 'downed' ||
        this.controller.playerState === 'dead' ||
        jumpscareActive;

      this.fpRig.update(dt, {
        flashlightOn: flashlightActive,
        batteryRatio: 1.0,
        flashlightLevel: this.controller.flashlightLevel,
        hidden: hideRig,
        isMoving: ctrlInfo.moving,
        isRunning: ctrlInfo.running,
        speed: this.controller.speed,
        mouseDeltaX: ctrlInfo.swayX,
        mouseDeltaY: ctrlInfo.swayY,
        shiningMonster: shiningAtFace,
        stunProgress: maxStunProg,
        interference: mistInterference,
      });
    }

    // 7. Màn 50 "Đêm Tận" blood-red fog & Locker Hiding Visibility Boost (smoothly restored on exit)
    const targetDoom = this.doomsdayActive ? 1 : 0;
    const isHiding = this.controller.playerState === 'hiding';
    const targetHidingBlend = isHiding ? 1 : 0;
    const doomChanged = Math.abs(targetDoom - this.doomsdayFactor) > 0.0005;
    const hidingChanged = Math.abs(targetHidingBlend - this.hidingVisBlend) > 0.0005;

    if (doomChanged) {
      this.doomsdayFactor += (targetDoom - this.doomsdayFactor) * Math.min(1, dt * 1.4);
    }
    if (hidingChanged) {
      this.hidingVisBlend += (targetHidingBlend - this.hidingVisBlend) * Math.min(1, dt * 5.5);
    }

    if (doomChanged || hidingChanged) {
      const h = this.hidingVisBlend;
      // Boost exposure & ambient slightly while peeking through locker slats, restore dark atmosphere on exit
      this.renderer.toneMappingExposure = 1.0 + h * 0.46;
      if (this.ambientLight) {
        this.ambientLight.intensity = this.baseAmbientIntensity + h * 0.52;
      }
      if (this.hemiLight) {
        this.hemiLight.intensity = this.baseHemiIntensity + h * 0.28;
      }
      if (this.scene.fog) {
        this._tempFogColor.copy(this.baseFogColor).lerp(this.doomsdayFogColor, this.doomsdayFactor);
        this.scene.fog.color.copy(this._tempFogColor);
        const rawDensity = this.baseFogDensity + this.doomsdayFactor * 0.016;
        this.scene.fog.density = rawDensity * (1 - h * 0.55);
        if (this.scene.background && this.scene.background.isColor) {
          this.scene.background.copy(this._tempFogColor);
        }
      }
    }

    // 8. Update 3D Map Animations, UV Symbols, Màn 30 Trailing Light-Out, Ch4 Light Suppressors & Doomsday
    if (this.worldView && typeof this.worldView.update === 'function') {
      let poppedViaCallback = false;
      const worldStateWithPos = this.worldState
        ? { ...this.worldState, localPlayerPos: this.camera.position, playerPos: this.camera.position }
        : { localPlayerPos: this.camera.position, playerPos: this.camera.position };

      const updateRes = this.worldView.update(dt, worldStateWithPos, {
        on: flashlightActive,
        origin: this.camera.position,
        position: this.camera.position,
        playerPos: this.camera.position,
        direction: this._camDir,
        distance: flashStats.distance,
        angle: flashStats.angle,
        intensity: flashStats.intensity,
        lightSuppressors,
        doomsdayFactor: this.doomsdayFactor,
        onLightPop: (pos) => {
          poppedViaCallback = true;
          if (this.audio && typeof this.audio.playLightPop === 'function') {
            this.audio.playLightPop(pos);
          }
        },
      });

      if (!poppedViaCallback && updateRes && this.audio && typeof this.audio.playLightPop === 'function') {
        const poppedList = Array.isArray(updateRes)
          ? updateRes
          : Array.isArray(updateRes.poppedLights)
            ? updateRes.poppedLights
            : [];
        for (const item of poppedList) {
          const pos = item?.position || item;
          if (pos && Number.isFinite(pos.x)) {
            this.audio.playLightPop(pos);
          }
        }
      }
    }

    // 9. Update 3D Smoke Bursts & Ping Pillars
    this._updateSmokeBursts(dt);
    if (this.chatAndPing) {
      this.chatAndPing.update(dt, this.camera, window.innerWidth, window.innerHeight);
    }

    // 10. Update 3D Spatial Audio Listener, Ambient Tension & Danger Vignette
    if (this.audio) {
      this.audio.updateListener(this.camera.position, this._camDir, this._camUp);
      this.audio.setAmbientState({
        active: true,
        isBlackout: Boolean(this.levelConfig?.isBlackout),
        hasHospitalAlarm: Boolean(this.levelConfig?.hasHospitalAlarm),
        hasTrailingBlackout: Boolean(this.levelConfig?.hasTrailingBlackout),
        isMine: this.levelConfig?.chapter === 4,
        isDoomsday: this.doomsdayActive,
        isChase: anyMonsterChasing || this.doomsdayActive,
        monsterDist: nearestMonsterDist,
        exhausted: Boolean(this.controller.exhausted && this.controller.playerState === 'alive'),
      });
    }

    const dangerIntensity =
      !jumpscareActive && nearestMonsterDist < 14
        ? Math.max(0, Math.min(1, (14 - nearestMonsterDist) / 11)) * (anyMonsterChasing ? 1.0 : 0.6)
        : 0;
    this.hudUI.setDangerIntensity(dangerIntensity);

    // 11. Update HUD Vitals & Send 20 Hz Network Update
    const meServer = this.latestPlayers.find((p) => p.id === this.myId);
    this.hudUI.updateVitals({
      stamina: this.controller.stamina,
      maxStamina: this.controller.maxStamina,
      exhausted: this.controller.exhausted,
      speedBoostSec: this.controller.speedBoostSec,
      battery: this.controller.battery,
      flashlightOn: this.controller.flashlightOn,
      coins: meServer?.coins,
      batteries: meServer?.inventory?.batteries,
      energyDrinks: meServer?.inventory?.energyDrinks,
      notesCount: meServer?.inventory?.notes?.length,
    });

    this.netSyncTimer += dt;
    if (this.netSyncTimer >= 0.05) {
      this.netSyncTimer = 0;
      if (this.cb.onSendPlayerUpdate) {
        this.cb.onSendPlayerUpdate(this.controller.getSnapshotPayload());
      }
    }
  }

  _findFlashlightHitMonster(flashlightActive, flashStats, colliders) {
    if (!flashlightActive || this.monsterModels.size === 0) return null;

    let bestEntry = null;
    let bestDist = Infinity;

    for (const entry of this.monsterModels.values()) {
      // Chapter 2 Kẻ Mù Băng Gạc & Kẻ Kéo Bóng (Snatcher) are immune to flashlight stun
      if (entry.monsterType === 'blind_bandaged' || entry.monsterType === 'snatcher') continue;
      const st = entry.data?.state;
      if (st === 'stunned' || st === 'retreat' || st === 'jumpscare') continue;

      entry.model.eyeWorldPos(this._monsterEyePos);
      const dist = this.camera.position.distanceTo(this._monsterEyePos);
      if (dist > Math.min(17.5, flashStats.distance) || dist < 0.4 || dist >= bestDist) continue;

      this._toMonster.subVectors(this._monsterEyePos, this.camera.position).normalize();
      if (this._camDir.dot(this._toMonster) < 0.945) continue;

      const ax = this.camera.position.x;
      const az = this.camera.position.z;
      const bx = this._monsterEyePos.x;
      const bz = this._monsterEyePos.z;
      let blocked = false;
      for (const box of colliders) {
        if (segmentIntersectsAABB(ax, az, bx, bz, box)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        bestDist = dist;
        bestEntry = entry;
      }
    }

    return bestEntry;
  }

  _updateJumpscareCamera(dt) {
    try {
      this.jumpscareTimer -= dt;
      const entry =
        (this.jumpscareMonsterId && this.monsterModels.get(this.jumpscareMonsterId)) ||
        this.monsterModels.values().next().value;

      if (entry) {
        entry.model.eyeWorldPos(this._monsterEyePos);
        const fwdX = Math.sin(entry.yaw);
        const fwdZ = Math.cos(entry.yaw);
        const shakeX = (Math.random() - 0.5) * 0.16;
        const shakeY = (Math.random() - 0.5) * 0.16;
        const shakeZ = (Math.random() - 0.5) * 0.12;

        // Extreme horrifying close-up (0.58m from lens) so gaping jaw, fangs & blood fill the screen
        this.camera.position.set(
          this._monsterEyePos.x + fwdX * 0.58 + shakeX,
          this._monsterEyePos.y - 0.05 + shakeY,
          this._monsterEyePos.z + fwdZ * 0.58 + shakeZ
        );
        this.camera.lookAt(
          this._monsterEyePos.x + shakeX * 0.35,
          this._monsterEyePos.y - 0.02 + shakeY * 0.35,
          this._monsterEyePos.z
        );
        // Violent Dutch tilt roll
        this.camera.rotation.z += (Math.random() - 0.5) * 0.46;

        // Intense red-white strobe SpotLight straight onto the monster's face
        if (this.jumpscareStrobeLight) {
          this.jumpscareStrobeLight.visible = true;
          const strobeWhite = Math.floor(this.jumpscareTimer * 28) % 2 === 0;
          this.jumpscareStrobeLight.color.setHex(strobeWhite ? 0xffffff : 0xff101e);
          this.jumpscareStrobeLight.intensity = strobeWhite ? 26 : 22;
        }
      }

      if (this.jumpscareTimer <= 0) {
        this.jumpscareTimer = 0;
        this.jumpscareMonsterId = null;
        if (this.jumpscareStrobeLight) {
          this.jumpscareStrobeLight.intensity = 0;
          this.jumpscareStrobeLight.visible = false;
        }
        this.hudUI.setJumpscareActive(false);
        this.controller.setPlayerState(this.jumpscareAfterState);
        if (this.jumpscareAfterState === 'downed') {
          this.hudUI.setPlayerStateBanner('downed');
        } else if (this.jumpscareAfterState === 'dead') {
          this._cycleSpectatorTarget();
        }
      }
    } catch (err) {
      console.warn('[Silent Mist] Lỗi _updateJumpscareCamera:', err);
      this.jumpscareTimer = 0;
      if (this.jumpscareStrobeLight) {
        this.jumpscareStrobeLight.intensity = 0;
        this.jumpscareStrobeLight.visible = false;
      }
      this.hudUI.setJumpscareActive(false);
    }
  }

  _cycleSpectatorTarget() {
    const candidates = this.latestPlayers.filter(
      (p) => p.id !== this.myId && (p.state === 'alive' || p.state === 'hiding')
    );
    if (candidates.length === 0) {
      this.spectatorTargetId = null;
      this.hudUI.setPlayerStateBanner('dead', '');
      return;
    }
    const idx = candidates.findIndex((c) => c.id === this.spectatorTargetId);
    const next = candidates[(idx + 1) % candidates.length];
    this.spectatorTargetId = next.id;
    this.hudUI.setPlayerStateBanner('dead', next.name);
  }

  _updateSpectatorCamera(dt) {
    let target = this.latestPlayers.find(
      (p) => p.id === this.spectatorTargetId && (p.state === 'alive' || p.state === 'hiding')
    );
    if (!target) {
      this._cycleSpectatorTarget();
      target = this.latestPlayers.find((p) => p.id === this.spectatorTargetId);
    }
    if (!target) return;

    const entry = this.remoteAvatars.get(target.id);
    const tx = entry ? entry.pos.x : target.x;
    const tz = entry ? entry.pos.z : target.z;
    const tyaw = entry ? entry.yaw : target.yaw || 0;

    const backX = Math.sin(tyaw) * 1.45;
    const backZ = Math.cos(tyaw) * 1.45;
    const desired = new THREE.Vector3(tx + backX, PLAYER_EYE_HEIGHT + 0.35, tz + backZ);
    this.camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(tx - Math.sin(tyaw) * 2.5, PLAYER_EYE_HEIGHT - 0.1, tz - Math.cos(tyaw) * 2.5);
  }

  _handleLocalPing() {
    if (!this.cb.onSendPing) return;
    this._raycaster.setFromCamera(this._centerNDC, this.camera);
    this._raycaster.far = 24;

    let hitPos = null;
    if (this.worldView?.group) {
      const hits = this._raycaster.intersectObject(this.worldView.group, true);
      if (hits && hits.length > 0) {
        hitPos = hits[0].point;
      }
    }

    if (!hitPos) {
      this.camera.getWorldDirection(this._camDir);
      hitPos = new THREE.Vector3()
        .copy(this.camera.position)
        .addScaledVector(this._camDir, 8);
      hitPos.y = 0.05;
    }

    this.cb.onSendPing({
      x: Number(hitPos.x.toFixed(3)),
      y: Number(Math.max(0.05, Math.min(2.2, hitPos.y)).toFixed(3)),
      z: Number(hitPos.z.toFixed(3)),
      label: this.controller.currentTarget?.label || 'Đánh dấu vị trí',
    });
  }

  getRelativeDirectionLabel(worldPos) {
    if (!worldPos || !Number.isFinite(worldPos.x) || !Number.isFinite(worldPos.z)) return '';
    const dx = worldPos.x - this.camera.position.x;
    const dz = worldPos.z - this.camera.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2) return 'ngay bên cạnh';

    this.camera.getWorldDirection(this._camDir);
    const fx = this._camDir.x;
    const fz = this._camDir.z;
    const flen = Math.hypot(fx, fz) || 1;
    const nfx = fx / flen;
    const nfz = fz / flen;
    const ndx = dx / dist;
    const ndz = dz / dist;

    const dot = nfx * ndx + nfz * ndz;
    const rightDot = -nfz * ndx + nfx * ndz;
    if (dot > 0.6) return 'phía trước';
    if (dot < -0.6) return 'sau lưng';
    return rightDot > 0 ? 'bên phải' : 'bên trái';
  }

  dispose() {
    this.clearLevel();
    this.controller.dispose();
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
