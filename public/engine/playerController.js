// FPS Player Controller — Pointer Lock, Sliding Collisions, Stamina/Battery, Locker Hiding, Interactions & Revive
import * as THREE from 'three';
import {
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  REVIVE_DURATION_SEC,
  getFlashlightStats,
  getStaminaStats,
} from './constants.js';
import { resolveCircleWallCollision } from '../generator/mapGenerator.js';

export class PlayerController {
  constructor(camera, domElement, callbacks = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.cb = callbacks;

    this.enabled = false;
    this.pointerLocked = false;
    this.inputBlocked = false; // true when modal/chat/pause/jumpscare open

    // Spatial state
    this.position = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 0;
    this.anim = 'idle'; // 'idle' | 'walk' | 'run' | 'downed' | 'hiding'
    this.playerState = 'alive'; // 'alive' | 'hiding' | 'downed' | 'dead'

    // Vitals & upgrades
    this.flashlightLevel = 1;
    this.staminaLevel = 1;
    this.stamina = 100;
    this.maxStamina = 100;
    this.exhausted = false;
    this.speedBoostSec = 0;
    this.battery = 100;
    this.flashlightOn = true;
    this.shiningMonsterFace = false;

    // Locker hiding state
    this.hidingLocker = null;
    this.lockerBaseYaw = 0;
    this.lockerReturnPos = new THREE.Vector3();

    // Movement & mouse input
    this.keys = new Set();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.mouseSensitivity = 0.0022;

    // Cadence timers
    this.stepTimer = 0;
    this.breathNoiseTimer = 0;
    this.runNoiseTimer = 0;
    this.walkNoiseTimer = 0;
    this.emitWalkNoise = false;
    this.reviveTargetId = null;
    this.reviveHeldSec = 0;
    this.reviveTickTimer = 0;
    this.holdingE = false;

    // Interactable targeting
    this.currentTarget = null;
    this.discoveredClueIds = new Set();

    // Reusable vectors
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._lookDir = new THREE.Vector3();
    this._toTarget = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');

    this._bindEvents();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (!this.enabled) return;

      // Always allow Chat / Journal when playing and no modal/chat blocking
      if (!this.inputBlocked) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (this.cb.onOpenChat) this.cb.onOpenChat();
          return;
        }
        if (e.key === 'Tab' || e.code === 'KeyJ') {
          e.preventDefault();
          if (this.cb.onOpenJournal) this.cb.onOpenJournal();
          return;
        }
      }

      if (this.inputBlocked) return;

      const code = e.code;

      if (code === 'Space' && this.playerState === 'dead') {
        e.preventDefault();
        if (this.cb.onCycleSpectator) this.cb.onCycleSpectator();
        return;
      }

      if (this.playerState === 'downed' || this.playerState === 'dead') return;

      if (code === 'KeyF' && !e.repeat) {
        this._toggleFlashlight();
        return;
      }

      if (code === 'KeyG' && !e.repeat && this.playerState === 'alive') {
        if (this.cb.onPing) this.cb.onPing();
        return;
      }

      if (code === 'Digit1' && !e.repeat) {
        if (this.cb.onUseConsumable) this.cb.onUseConsumable('battery');
        return;
      }

      if (code === 'Digit2' && !e.repeat) {
        if (this.cb.onUseConsumable) this.cb.onUseConsumable('energy_drink');
        return;
      }

      if (code === 'KeyE') {
        if (!e.repeat) {
          this.holdingE = true;
          this._handleInteractTap();
        }
        return;
      }

      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyE') {
        this.holdingE = false;
        if (this.reviveTargetId) {
          const prevTarget = this.reviveTargetId;
          this.reviveTargetId = null;
          this.reviveHeldSec = 0;
          if (this.cb.onReviveProgress) this.cb.onReviveProgress(prevTarget, false);
          if (this.cb.onReviveUI) this.cb.onReviveUI(0, '');
        }
      }
    };

    this._onMouseMove = (e) => {
      if (!this.enabled || !this.pointerLocked || this.inputBlocked) return;
      const dx = Math.max(-120, Math.min(120, e.movementX || 0));
      const dy = Math.max(-120, Math.min(120, e.movementY || 0));
      this.mouseDeltaX += dx;
      this.mouseDeltaY += dy;

      if (this.playerState === 'hiding' && this.hidingLocker) {
        // Limited peek turn inside locker slats
        const nextYaw = this.yaw - dx * this.mouseSensitivity;
        const diff = this._wrapAngle(nextYaw - this.lockerBaseYaw);
        const clampedDiff = Math.max(-0.46, Math.min(0.46, diff));
        this.yaw = this.lockerBaseYaw + clampedDiff;
        this.pitch = Math.max(-0.35, Math.min(0.35, this.pitch - dy * this.mouseSensitivity));
      } else if (this.playerState === 'alive' || this.playerState === 'downed') {
        this.yaw -= dx * this.mouseSensitivity;
        this.pitch = Math.max(-1.38, Math.min(1.38, this.pitch - dy * this.mouseSensitivity));
      }
    };

    this._onPointerLockChange = () => {
      const locked = document.pointerLockElement === this.domElement;
      this.pointerLocked = locked;
      if (!locked) {
        this.keys.clear();
        this.holdingE = false;
        this.reviveTargetId = null;
        this.reviveHeldSec = 0;
        if (this.cb.onReviveUI) this.cb.onReviveUI(0, '');
      }
      if (this.cb.onPointerLockChange) this.cb.onPointerLockChange(locked);
    };

    this._onCanvasClick = () => {
      if (!this.enabled || this.inputBlocked) return;
      if (!this.pointerLocked) {
        this.requestPointerLock();
      } else if (this.playerState === 'dead') {
        if (this.cb.onCycleSpectator) this.cb.onCycleSpectator();
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    this.domElement.addEventListener('click', this._onCanvasClick);
  }

  _wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  requestPointerLock() {
    if (!this.domElement || typeof this.domElement.requestPointerLock !== 'function') return;
    try {
      const res = this.domElement.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Ignore browser pointer lock rejection
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
  }

  resetForLevel({ spawnPoint, flashlightLevel = 1, staminaLevel = 1, battery = 100 }) {
    this.flashlightLevel = flashlightLevel;
    this.staminaLevel = staminaLevel;
    const stamStats = getStaminaStats(staminaLevel);
    this.maxStamina = stamStats.maxStamina;
    this.stamina = stamStats.maxStamina;
    this.exhausted = false;
    this.speedBoostSec = 0;
    this.battery = Math.max(0, Math.min(100, battery));
    this.flashlightOn = this.battery > 0;
    this.shiningMonsterFace = false;

    this.position.set(spawnPoint?.x || 0, 0, spawnPoint?.z || 0);
    this.yaw = spawnPoint?.yaw || 0;
    this.pitch = 0;
    this.speed = 0;
    this.anim = 'idle';
    this.playerState = 'alive';
    this.hidingLocker = null;
    this.currentTarget = null;
    this.discoveredClueIds.clear();
    this.keys.clear();
    this.holdingE = false;
    this.reviveTargetId = null;
    this.reviveHeldSec = 0;

    this.syncCameraToPlayer(1.0);
  }

  setUpgrades({ flashlightLevel, staminaLevel }) {
    if (flashlightLevel) this.flashlightLevel = flashlightLevel;
    if (staminaLevel) {
      this.staminaLevel = staminaLevel;
      this.maxStamina = getStaminaStats(staminaLevel).maxStamina;
      this.stamina = Math.min(this.stamina, this.maxStamina);
    }
  }

  setPlayerState(newState, lockerData = null) {
    const prev = this.playerState;
    this.playerState = newState;

    if (newState === 'hiding' && lockerData) {
      this.enterLocker(lockerData);
    } else if (prev === 'hiding' && newState === 'alive') {
      this.exitLocker();
    }

    if (newState === 'downed' || newState === 'dead') {
      this.keys.clear();
      this.holdingE = false;
      this.reviveTargetId = null;
      this.reviveHeldSec = 0;
      this.hidingLocker = null;
      if (this.cb.onReviveUI) this.cb.onReviveUI(0, '');
    }
  }

  enterLocker(locker) {
    if (!locker) return;
    this.lockerReturnPos.copy(this.position);
    this.hidingLocker = locker;
    this.playerState = 'hiding';
    this.flashlightOn = false;
    this.keys.clear();

    const lx = locker.lookDir?.x ?? Math.sin(locker.yaw || 0);
    const lz = locker.lookDir?.z ?? Math.cos(locker.yaw || 0);
    // Camera looks along -Z in Three.js, so forward = (-sin(yaw), 0, -cos(yaw))
    this.lockerBaseYaw = Math.atan2(-lx, -lz);
    this.yaw = this.lockerBaseYaw;
    this.pitch = 0;
    this.position.set(locker.position.x, 0, locker.position.z);
  }

  exitLocker() {
    if (this.hidingLocker) {
      const lx = this.hidingLocker.lookDir?.x ?? 0;
      const lz = this.hidingLocker.lookDir?.z ?? 1;
      const stepOutX = this.hidingLocker.position.x + lx * 0.95;
      const stepOutZ = this.hidingLocker.position.z + lz * 0.95;
      this.position.set(stepOutX, 0, stepOutZ);
    } else if (this.lockerReturnPos.lengthSq() > 0.01) {
      this.position.copy(this.lockerReturnPos);
    }
    this.hidingLocker = null;
    this.playerState = 'alive';
  }

  applyConsumableEffect(itemId) {
    if (itemId === 'battery') {
      this.battery = 100;
      this.flashlightOn = true;
    } else if (itemId === 'energy_drink') {
      this.stamina = this.maxStamina;
      this.exhausted = false;
      this.speedBoostSec = 10.0;
    }
  }

  _toggleFlashlight() {
    if (this.playerState === 'hiding') return;
    if (!this.flashlightOn && this.battery <= 0.1) {
      if (this.cb.onToast) this.cb.onToast('Đèn pin đã hết pin! Nhấn [1] để thay Pin Dự Phòng.', 'warn');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    if (this.cb.onFlashlightToggle) this.cb.onFlashlightToggle(this.flashlightOn);
  }

  _handleInteractTap() {
    if (this.playerState === 'hiding' && this.hidingLocker) {
      if (this.cb.onInteract) {
        this.cb.onInteract({ kind: 'locker', id: this.hidingLocker.id, exiting: true });
      }
      return;
    }
    if (!this.currentTarget) return;
    if (this.currentTarget.kind === 'revive') {
      // Handled via hold-E in update()
      return;
    }
    if (this.cb.onInteract) {
      this.cb.onInteract(this.currentTarget);
    }
  }

  update(dt, { colliders = [], interactables = [], downedTeammates = [], clues = [], jumpscareActive = false }) {
    const delta = Math.min(0.08, Math.max(0.001, dt));

    // Consume accumulated mouse sway for this frame
    const frameSwayX = this.mouseDeltaX;
    const frameSwayY = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;

    if (this.speedBoostSec > 0) {
      this.speedBoostSec = Math.max(0, this.speedBoostSec - delta);
    }

    // Flashlight battery drain
    const flashStats = getFlashlightStats(this.flashlightLevel);
    if (this.flashlightOn && this.playerState === 'alive') {
      const mult = this.shiningMonsterFace ? flashStats.stunDrainMultiplier : 1.0;
      this.battery = Math.max(0, this.battery - flashStats.drainPerSec * mult * delta);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        if (this.cb.onToast) this.cb.onToast('Đèn pin đã cạn sạch pin! Nhấn [1] để lắp pin mới.', 'danger');
      }
    }

    // Movement & Stamina (only when alive & not locked by jumpscare/UI)
    const stamStats = getStaminaStats(this.staminaLevel);
    this.maxStamina = stamStats.maxStamina;

    let moving = false;
    let running = false;

    if (this.playerState === 'alive' && !jumpscareActive && !this.inputBlocked) {
      let moveForward = 0;
      let moveRight = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

      moving = moveForward !== 0 || moveRight !== 0;
      const wantsSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

      if (moving && wantsSprint && !this.exhausted && this.stamina > 0.5) {
        running = true;
        if (this.speedBoostSec <= 0) {
          this.stamina = Math.max(0, this.stamina - stamStats.drainPerSec * delta);
          if (this.stamina <= 0.1) {
            this.stamina = 0;
            this.exhausted = true;
            this.breathNoiseTimer = 0;
            if (this.cb.onToast) this.cb.onToast('Bạn đã kiệt sức và đang thở dốc — Bóng Đen có thể nghe thấy!', 'warn');
          }
        }
      } else {
        const regenRate = moving ? stamStats.regenPerSec * 0.72 : stamStats.regenPerSec;
        this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * delta);
        if (this.exhausted && this.stamina >= this.maxStamina * 0.28) {
          this.exhausted = false;
        }
      }

      // Compute velocity
      let moveSpeed = stamStats.walkSpeed;
      if (running) {
        moveSpeed = this.speedBoostSec > 0 ? stamStats.boostSpeed : stamStats.runSpeed;
      } else if (this.exhausted) {
        moveSpeed = stamStats.walkSpeed * 0.78;
      } else if (this.speedBoostSec > 0) {
        moveSpeed = stamStats.walkSpeed * 1.25;
      }

      if (moving) {
        // Forward in Three.js camera space is (-sin(yaw), 0, -cos(yaw))
        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        let dx = -sinY * moveForward + cosY * moveRight;
        let dz = -cosY * moveForward - sinY * moveRight;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;

        const targetX = this.position.x + dx * moveSpeed * delta;
        const targetZ = this.position.z + dz * moveSpeed * delta;
        const resolved = resolveCircleWallCollision(targetX, targetZ, PLAYER_RADIUS, colliders);
        this.position.x = resolved.x;
        this.position.z = resolved.z;
        this.speed = moveSpeed;
        this.anim = running ? 'run' : 'walk';

        // Footstep cadence & noise
        const stepInterval = running ? 0.34 : 0.54;
        this.stepTimer += delta;
        if (this.stepTimer >= stepInterval) {
          this.stepTimer = 0;
          if (this.cb.onFootstep) this.cb.onFootstep(this.position, running);
        }

        if (running) {
          this.runNoiseTimer += delta;
          if (this.runNoiseTimer >= 0.65) {
            this.runNoiseTimer = 0;
            if (this.cb.onNoise) this.cb.onNoise('run', this.position, 14);
          }
        } else if (this.emitWalkNoise) {
          this.walkNoiseTimer += delta;
          if (this.walkNoiseTimer >= 0.72) {
            this.walkNoiseTimer = 0;
            if (this.cb.onNoise) this.cb.onNoise('walk', this.position, 4.2);
          }
        }
      } else {
        this.speed = 0;
        this.anim = 'idle';
        this.stepTimer = 0.25;
      }

      // Exhausted heavy breathing noise alerts monster!
      if (this.exhausted) {
        this.breathNoiseTimer += delta;
        if (this.breathNoiseTimer >= 1.15) {
          this.breathNoiseTimer = 0;
          if (this.cb.onNoise) this.cb.onNoise('exhausted', this.position, 11);
        }
      }
    } else {
      this.speed = 0;
      if (this.playerState === 'hiding') this.anim = 'hiding';
      else if (this.playerState === 'downed') this.anim = 'downed';
      else this.anim = 'idle';
    }

    // Update camera transform (unless jumpscare or dead spectator controls it)
    if (!jumpscareActive && this.playerState !== 'dead') {
      this.syncCameraToPlayer(delta);
    }

    // Update interactable target & hold-E revive
    if (this.playerState === 'alive' && !jumpscareActive && !this.inputBlocked) {
      this._updateTargeting(interactables, downedTeammates);
      this._updateReviveHold(delta, downedTeammates);
      this._checkClueDiscovery(clues);
    } else if (this.playerState === 'hiding') {
      this.currentTarget = null;
      if (this.cb.onInteractPrompt) this.cb.onInteractPrompt(null);
    } else {
      this.currentTarget = null;
      if (this.cb.onInteractPrompt) this.cb.onInteractPrompt(null);
    }

    return {
      moving,
      running,
      swayX: frameSwayX,
      swayY: frameSwayY,
    };
  }

  syncCameraToPlayer(dt = 0.016) {
    let eyeY = PLAYER_EYE_HEIGHT;
    if (this.playerState === 'downed') {
      eyeY = 0.62;
    } else if (this.playerState === 'hiding' && this.hidingLocker) {
      eyeY = 1.52;
    }

    if (this.playerState === 'hiding' && this.hidingLocker) {
      const lx = this.hidingLocker.lookDir?.x ?? 0;
      const lz = this.hidingLocker.lookDir?.z ?? 1;
      const targetX = this.hidingLocker.position.x + lx * 0.14;
      const targetZ = this.hidingLocker.position.z + lz * 0.14;
      const lerpFactor = Math.min(1, dt * 10);
      this.camera.position.x += (targetX - this.camera.position.x) * lerpFactor;
      this.camera.position.y += (eyeY - this.camera.position.y) * lerpFactor;
      this.camera.position.z += (targetZ - this.camera.position.z) * lerpFactor;
    } else {
      // Subtle vertical headbob while moving
      const bobOffset = this.speed > 0.2 ? Math.sin(performance.now() * (this.anim === 'run' ? 0.014 : 0.009)) * (this.anim === 'run' ? 0.045 : 0.022) : 0;
      this.camera.position.set(this.position.x, eyeY + bobOffset, this.position.z);
    }

    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);
  }

  _updateTargeting(interactables, downedTeammates) {
    this.camera.getWorldDirection(this._lookDir);
    const camPos = this.camera.position;

    // 1. Prioritize nearby downed teammate for Hold-E revive
    let bestRevive = null;
    let bestReviveDist = 2.4;
    for (const mate of downedTeammates) {
      const dist = Math.hypot(mate.x - this.position.x, mate.z - this.position.z);
      if (dist <= bestReviveDist) {
        bestReviveDist = dist;
        bestRevive = mate;
      }
    }

    if (bestRevive) {
      this.currentTarget = {
        kind: 'revive',
        id: bestRevive.id,
        name: bestRevive.name,
        label: `[Giữ E] Cứu ${bestRevive.name} (3 giây)`,
      };
      if (this.cb.onInteractPrompt) this.cb.onInteractPrompt(this.currentTarget.label);
      return;
    }

    // 2. Pick best aimed interactable in world
    let best = null;
    let bestScore = -Infinity;

    for (const item of interactables) {
      if (!item || !item.position || item.disabled) continue;
      const radius = Math.max(2.2, item.radius || 2.5);
      const dx = item.position.x - camPos.x;
      const dy = (item.position.y ?? 1.1) - camPos.y;
      const dz = item.position.z - camPos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius) continue;

      this._toTarget.set(dx, dy, dz).normalize();
      const dot = this._lookDir.dot(this._toTarget);
      // Must be generally looking toward object (generous cone for close floor items)
      const minDot = dist < 1.25 ? 0.35 : 0.68;
      if (dot < minDot) continue;

      const score = dot * 3.0 - dist * 0.45;
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }

    this.currentTarget = best;
    if (this.cb.onInteractPrompt) {
      this.cb.onInteractPrompt(best ? `[E] ${best.label}` : null);
    }
  }

  _updateReviveHold(delta, downedTeammates) {
    if (!this.holdingE || !this.currentTarget || this.currentTarget.kind !== 'revive') {
      if (this.reviveTargetId) {
        const prevTarget = this.reviveTargetId;
        this.reviveTargetId = null;
        this.reviveHeldSec = 0;
        if (this.cb.onReviveProgress) this.cb.onReviveProgress(prevTarget, false);
        if (this.cb.onReviveUI) this.cb.onReviveUI(0, '');
      }
      return;
    }

    const mate = downedTeammates.find((m) => m.id === this.currentTarget.id);
    if (!mate) {
      const prevTarget = this.reviveTargetId;
      this.reviveTargetId = null;
      this.reviveHeldSec = 0;
      if (prevTarget && this.cb.onReviveProgress) this.cb.onReviveProgress(prevTarget, false);
      if (this.cb.onReviveUI) this.cb.onReviveUI(0, '');
      return;
    }

    if (this.reviveTargetId !== mate.id) {
      this.reviveTargetId = mate.id;
      this.reviveHeldSec = 0;
      this.reviveTickTimer = 0.2; // fire immediately on start
    }

    this.reviveHeldSec += delta;
    this.reviveTickTimer += delta;

    // Prefer authoritative server reviveProgress if present, otherwise local elapsed ratio
    const localRatio = Math.min(1, this.reviveHeldSec / REVIVE_DURATION_SEC);
    const ratio = typeof mate.reviveProgress === 'number' && mate.reviveProgress > 0
      ? Math.max(mate.reviveProgress, localRatio * 0.5)
      : localRatio;
    if (this.cb.onReviveUI) this.cb.onReviveUI(ratio, mate.name);

    // Send heartbeat to server every 180ms while holding E
    if (this.reviveTickTimer >= 0.18) {
      this.reviveTickTimer = 0;
      if (this.cb.onReviveProgress) {
        this.cb.onReviveProgress(mate.id, true);
      }
    }
  }

  _checkClueDiscovery(clues) {
    if (!clues || clues.length === 0) return;
    this.camera.getWorldDirection(this._lookDir);
    const camPos = this.camera.position;

    for (const clue of clues) {
      if (!clue || this.discoveredClueIds.has(clue.id) || !clue.position) continue;
      if (clue.requiresFlashlight && (!this.flashlightOn || this.battery <= 0)) continue;

      const dx = clue.position.x - camPos.x;
      const dy = (clue.position.y ?? 1.5) - camPos.y;
      const dz = clue.position.z - camPos.z;
      const dist = Math.hypot(dx, dy, dz);
      const maxDist = clue.requiresFlashlight ? 6.5 : 3.8;
      if (dist > maxDist) continue;

      this._toTarget.set(dx, dy, dz).normalize();
      if (this._lookDir.dot(this._toTarget) > 0.88) {
        this.discoveredClueIds.add(clue.id);
        if (this.cb.onClueDiscovered) this.cb.onClueDiscovered(clue);
      }
    }
  }

  getSnapshotPayload() {
    return {
      x: Number(this.position.x.toFixed(3)),
      y: 0,
      z: Number(this.position.z.toFixed(3)),
      yaw: Number(this.yaw.toFixed(3)),
      pitch: Number(this.pitch.toFixed(3)),
      anim: this.anim,
      speed: Number(this.speed.toFixed(2)),
      flashlightOn: Boolean(this.flashlightOn && this.battery > 0),
      battery: Number(this.battery.toFixed(1)),
      stamina: Number(this.stamina.toFixed(1)),
      exhausted: Boolean(this.exhausted),
    };
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    this.domElement.removeEventListener('click', this._onCanvasClick);
  }
}
