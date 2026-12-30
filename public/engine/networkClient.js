// Clean Socket.io Network Client Wrapper for Silent Mist
import { SOCKET_EVENTS } from './constants.js';

export class NetworkClient {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.handlers = new Map();
  }

  get id() {
    return this.socket?.id || null;
  }

  connect() {
    if (this.socket) return this.socket;
    if (typeof window === 'undefined' || typeof window.io !== 'function') {
      throw new Error('Không thể tải thư viện kết nối Socket.io.');
    }

    this.socket = window.io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this._dispatch('connect', { id: this.socket.id });
    });

    this.socket.on('disconnect', (reason) => {
      this.connected = false;
      this._dispatch('disconnect', { reason });
    });

    this.socket.on('connect_error', (err) => {
      this._dispatch('connect_error', { message: err?.message || 'Lỗi kết nối máy chủ.' });
    });

    // Forward all defined game socket events
    const inboundEvents = [
      SOCKET_EVENTS.ROOM_STATE,
      SOCKET_EVENTS.GAME_INIT,
      SOCKET_EVENTS.INTRO_END,
      SOCKET_EVENTS.PLAYERS_SNAPSHOT,
      SOCKET_EVENTS.MONSTER_SNAPSHOT,
      SOCKET_EVENTS.WORLD_STATE,
      SOCKET_EVENTS.DOOR_TOGGLE,
      SOCKET_EVENTS.LOCKER_TOGGLE,
      SOCKET_EVENTS.PICKUP_ITEM,
      SOCKET_EVENTS.PUZZLE_ACTION,
      SOCKET_EVENTS.PLAYER_DOWNED,
      SOCKET_EVENTS.PLAYER_REVIVED,
      SOCKET_EVENTS.PLAYER_DEAD,
      SOCKET_EVENTS.PLAYER_ABDUCTED,
      SOCKET_EVENTS.GAME_OVER,
      SOCKET_EVENTS.LEVEL_COMPLETE,
      SOCKET_EVENTS.DOOMSDAY_TRIGGER,
      SOCKET_EVENTS.CAMPAIGN_VICTORY,
      SOCKET_EVENTS.SHOP_STATE,
      SOCKET_EVENTS.USE_CONSUMABLE,
      SOCKET_EVENTS.MONSTER_AUDIO_CUE,
      SOCKET_EVENTS.CHAT_MESSAGE,
      SOCKET_EVENTS.PING_BROADCAST,
    ];

    for (const evt of inboundEvents) {
      this.socket.on(evt, (data) => this._dispatch(evt, data));
    }

    return this.socket;
  }

  on(eventName, fn) {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, new Set());
    }
    this.handlers.get(eventName).add(fn);
    return () => this.off(eventName, fn);
  }

  off(eventName, fn) {
    const set = this.handlers.get(eventName);
    if (set) set.delete(fn);
  }

  _dispatch(eventName, data) {
    const set = this.handlers.get(eventName);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(data);
      } catch (err) {
        console.error(`[Silent Mist] Lỗi xử lý sự kiện ${eventName}:`, err);
      }
    }
  }

  _emitAck(eventName, payload = {}) {
    return new Promise((resolve) => {
      if (!this.socket || !this.connected) {
        resolve({ ok: false, error: 'Mất kết nối tới máy chủ. Vui lòng thử lại!' });
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: 'Máy chủ phản hồi quá chậm. Vui lòng thử lại!' });
        }
      }, 6500);

      this.socket.emit(eventName, payload, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res || { ok: true });
      });
    });
  }

  // --- Lobby & Room Actions ---
  createRoom({ playerName, characterId, progress, startLevel }) {
    return this._emitAck(SOCKET_EVENTS.CREATE_ROOM, { playerName, characterId, progress, startLevel });
  }

  joinRoom({ code, playerName, characterId, progress }) {
    return this._emitAck(SOCKET_EVENTS.JOIN_ROOM, { code, playerName, characterId, progress });
  }

  leaveRoom() {
    return this._emitAck(SOCKET_EVENTS.LEAVE_ROOM, {});
  }

  selectCharacter(characterId) {
    return this._emitAck(SOCKET_EVENTS.SELECT_CHARACTER, { characterId });
  }

  setStartLevel(level) {
    return this._emitAck(SOCKET_EVENTS.SET_START_LEVEL, { level });
  }

  applySaveCode(codeOrPayload) {
    const payload = typeof codeOrPayload === 'string' ? { code: codeOrPayload } : codeOrPayload;
    return this._emitAck(SOCKET_EVENTS.APPLY_SAVE_CODE, payload);
  }

  startGame() {
    return this._emitAck(SOCKET_EVENTS.START_GAME, {});
  }

  sendIntroSkip() {
    return this._emitAck(SOCKET_EVENTS.INTRO_SKIP, {});
  }

  retryLevel() {
    return this._emitAck(SOCKET_EVENTS.RETRY_LEVEL, {});
  }

  nextLevel() {
    return this._emitAck(SOCKET_EVENTS.NEXT_LEVEL, {});
  }

  // --- Gameplay Actions ---
  sendPlayerUpdate(snapshot) {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.PLAYER_UPDATE, snapshot);
    }
  }

  toggleDoor(doorId) {
    return this._emitAck(SOCKET_EVENTS.DOOR_TOGGLE, { doorId });
  }

  toggleLocker(lockerId) {
    return this._emitAck(SOCKET_EVENTS.LOCKER_TOGGLE, { lockerId });
  }

  pickupItem(itemId) {
    return this._emitAck(SOCKET_EVENTS.PICKUP_ITEM, { itemId });
  }

  sendPuzzleAction(payload) {
    return this._emitAck(SOCKET_EVENTS.PUZZLE_ACTION, payload);
  }

  reachExit() {
    return this._emitAck(SOCKET_EVENTS.EXIT_REACH, {});
  }

  sendNoise(kind, pos, radius) {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.NOISE_EVENT, {
        kind,
        x: pos?.x,
        z: pos?.z,
        radius,
      });
    }
  }

  sendFlashlightHitMonster(active = true, intensity = 1.0, monsterId = null) {
    if (this.socket && this.connected) {
      const payload = { active, intensity };
      if (monsterId) payload.monsterId = monsterId;
      this.socket.emit(SOCKET_EVENTS.FLASHLIGHT_HIT_MONSTER, payload);
    }
  }

  sendSnatcherSpotted(monsterId = 'snatcher') {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.SNATCHER_SPOTTED, { monsterId });
    }
  }

  sendReviveProgress(targetId, active = true) {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.REVIVE_PROGRESS, { targetId, active });
    }
  }

  useConsumable(itemId) {
    return this._emitAck(SOCKET_EVENTS.USE_CONSUMABLE, { itemId });
  }

  // --- Shop ---
  shopBuy(itemId) {
    return this._emitAck(SOCKET_EVENTS.SHOP_BUY, { itemId });
  }

  shopReady(ready) {
    return this._emitAck(SOCKET_EVENTS.SHOP_READY, { ready });
  }

  // --- Chat & 3D Ping ---
  sendChat(text) {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.CHAT_SEND, { text });
    }
  }

  sendPing({ x, y, z, label }) {
    if (this.socket && this.connected) {
      this.socket.emit(SOCKET_EVENTS.PING_SEND, { x, y, z, label });
    }
  }
}
