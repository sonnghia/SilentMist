// Main Client Orchestrator for Silent Mist (title -> lobby -> playing -> shop / gameover)
import { MAX_LEVELS, PUZZLE_TYPES, SOCKET_EVENTS } from './constants.js';
import { NetworkClient } from './networkClient.js';
import { GameEngine } from './gameEngine.js';
import { HorrorAudioEngine } from '../audio/audioEngine.js';
import {
  decodeSaveCode,
  encodeSaveCode,
  loadLocalProgress,
  saveLocalProgress,
} from '../shop/saveSystem.js';
import { ShopUI } from '../shop/shopUI.js';
import { getChapterIntro, getChapterTransition } from '../story/storyLore.js';
import { IntroCinematic } from '../story/introCinematic.js';
import { ChapterTransitionUI } from '../story/chapterTransitionUI.js';
import { TitleScreen } from '../ui/titleScreen.js';
import { LobbyUI } from '../ui/lobbyUI.js';
import { HudUI } from '../ui/hudUI.js';
import { PuzzleModals } from '../ui/puzzleModals.js';
import { ChatAndPingUI } from '../ui/chatAndPing.js';
import { EndingUI } from '../ui/endingUI.js';

class SilentMistApp {
  constructor() {
    this.screen = 'title'; // 'title' | 'lobby' | 'playing' | 'shop' | 'gameover'
    this.muted = false;
    this.roomState = null;
    this.worldState = null;
    this.levelConfig = null;
    this.latestPlayers = [];
    this.discoveredClues = [];
    this.currentShopState = null;
    this.introPlaying = false;
    this.lastTransitionLevelShown = 0;

    // Load local saved progress & ensure defaults
    const loaded = loadLocalProgress();
    this.progress = {
      ...loaded,
      playerName: loaded.playerName || 'Người Chơi',
      batteries: Math.max(1, loaded.batteries ?? 1),
      energyDrinks: Math.max(1, loaded.energyDrinks ?? 1),
    };

    // DOM containers
    this.canvasContainer = document.getElementById('game-canvas-container');
    this.titleEl = document.getElementById('title-screen');
    this.lobbyEl = document.getElementById('lobby-screen');
    this.hudEl = document.getElementById('hud-root');
    this.chatEl = document.getElementById('chat-root');
    this.modalEl = document.getElementById('modal-root');
    this.shopEl = document.getElementById('shop-overlay');
    this.chapterTransitionEl = document.getElementById('chapter-transition-overlay');
    this.endingEl = document.getElementById('ending-overlay');
    this.introEl = document.getElementById('intro-overlay');

    // Core subsystems
    this.audio = new HorrorAudioEngine();
    this.net = new NetworkClient();
    this.shopUI = new ShopUI(this.shopEl);
    this.endingUI = new EndingUI(this.endingEl);
    this.introCinematic = new IntroCinematic(this.introEl, this.audio);
    this.chapterTransitionUI = new ChapterTransitionUI(this.chapterTransitionEl);

    // UI Components
    this.titleScreen = new TitleScreen(this.titleEl, {
      onEnter: () => this._enterLobbyFromTitle(),
      onToggleMute: (m) => this._setMuted(m),
      onReplayIntro: () => this._playStandaloneIntro('title'),
    });

    this.lobbyUI = new LobbyUI(this.lobbyEl, {
      onToggleMute: (m) => this._setMuted(m),
      onBackToTitle: () => this._returnToTitle(),
      onReplayIntro: () => this._playStandaloneIntro('lobby'),
      onNameChange: (name) => {
        this.progress.playerName = name;
        this._persistLocalProgress();
      },
      onSelectCharacter: (charId) => this._handleSelectCharacter(charId),
      onApplySaveCode: (code) => this._handleApplySaveCode(code),
      onCreateRoom: (opts) => this._handleCreateRoom(opts),
      onJoinRoom: (opts) => this._handleJoinRoom(opts),
      onSelectStartLevel: (lvl) => this._handleSelectStartLevel(lvl),
      onStartGame: () => this._handleStartGame(),
      onLeaveRoom: () => this._handleLeaveRoom(),
    });

    this.hudUI = new HudUI(this.hudEl, this.modalEl, {
      onResume: () => {
        if (this.screen === 'playing') {
          this.engine.setInputBlocked(false);
          this.engine.requestPointerLock();
        }
      },
      onToggleMute: (m) => this._setMuted(m),
      onLeaveRoom: () => this._handleLeaveRoom(),
      onRetryLevel: () => this._handleRetryLevel(),
      onBackToLobby: () => this._handleLeaveRoom(),
    });

    this.puzzleModals = new PuzzleModals(this.modalEl, {
      onKeypadBeep: () => this.audio.playPuzzleSound('beep'),
      onSubmitKeypad: (puzzleId, code) => this._submitKeypad(puzzleId, code),
      onToggleColorBreaker: (puzzleId, colorId) => this._toggleColorBreaker(puzzleId, colorId),
      onPlaceRelic: (puzzleId, slotSymbolId, relicSymbolId) => this._placeRelic(puzzleId, slotSymbolId, relicSymbolId),
      onClose: () => {
        if (this.screen === 'playing' && !this.chatAndPing.isChatOpen() && !this.hudUI.pauseVisible) {
          this.engine.setInputBlocked(false);
          this.engine.requestPointerLock();
        }
      },
    });

    this.chatAndPing = new ChatAndPingUI(this.chatEl, {
      onSendChat: (text) => this.net.sendChat(text),
      onChatOpenChange: (isOpen) => {
        if (this.screen !== 'playing') return;
        this.engine.setInputBlocked(isOpen || this.puzzleModals.isOpen() || this.hudUI.pauseVisible);
        if (!isOpen && !this.puzzleModals.isOpen() && !this.hudUI.pauseVisible) {
          this.engine.requestPointerLock();
        }
      },
    });

    this.engine = new GameEngine(this.canvasContainer, {
      audio: this.audio,
      hudUI: this.hudUI,
      chatAndPing: this.chatAndPing,
      callbacks: {
        onInteract: (target) => this._handleWorldInteract(target),
        onReviveProgress: (targetId, active) => this.net.sendReviveProgress(targetId, active),
        onNoise: (kind, pos, radius) => this.net.sendNoise(kind, pos, radius),
        onFlashlightHitMonster: (active, intensity, monsterId) =>
          this.net.sendFlashlightHitMonster(active, intensity, monsterId),
        onSnatcherSpotted: (monsterId) => this.net.sendSnatcherSpotted(monsterId),
        onSendPlayerUpdate: (snap) => this.net.sendPlayerUpdate(snap),
        onUseConsumable: (itemId) => this._handleUseConsumable(itemId),
        onOpenJournal: () => this._openJournal(),
        onOpenChat: () => this.chatAndPing.openChat(),
        onSendPing: (pingPayload) => this.net.sendPing(pingPayload),
        onPointerLockChange: (locked) => this._handlePointerLockChange(locked),
        onClueDiscovered: (clue) => this._handleClueDiscovered(clue),
      },
    });

    this._bindNetworkEvents();
    this._refreshProgressUI();
    this._showScreen('title');

    // Connect Socket.io immediately so lobby is instant
    try {
      this.net.connect();
    } catch (err) {
      console.error('[Silent Mist] Không thể khởi tạo Socket.io:', err);
    }
  }

  _persistLocalProgress() {
    this.progress = saveLocalProgress(this.progress);
    this._refreshProgressUI();
  }

  _refreshProgressUI() {
    const code = encodeSaveCode(this.progress);
    this.lobbyUI.setProgress(this.progress, code);
    this.hudUI.setSaveCode(code);
  }

  _setMuted(muted) {
    this.muted = Boolean(muted);
    this.audio.setMuted(this.muted);
    this.titleScreen.setMuted(this.muted);
    this.lobbyUI.setMuted(this.muted);
    this.hudUI.setMuted(this.muted);
  }

  _showScreen(name) {
    this.screen = name;

    // Reset all main overlays cleanly
    this.titleScreen.hide();
    this.lobbyUI.hide();
    this.hudUI.hide();
    this.chatAndPing.hide();
    this.puzzleModals.closeAll(false);
    this.shopUI.hide();
    this.shopEl.classList.add('hidden');
    this.chapterTransitionUI.hide();
    this.endingUI.hide();
    this.canvasContainer.classList.add('hidden');
    if (name !== 'playing') {
      this.introPlaying = false;
      this.introCinematic.stop();
    }

    if (name === 'title') {
      this.engine.clearLevel();
      this.titleScreen.show();
    } else if (name === 'lobby') {
      this.engine.clearLevel();
      this.lobbyUI.show();
    } else if (name === 'playing') {
      this.canvasContainer.classList.remove('hidden');
      this.hudUI.show();
      this.chatAndPing.show();
    } else if (name === 'shop') {
      this.engine.clearLevel();
      this.shopEl.classList.remove('hidden');
    } else if (name === 'ending') {
      this.engine.clearLevel();
      this.endingEl.classList.remove('hidden');
    } else if (name === 'gameover') {
      this.canvasContainer.classList.remove('hidden');
      this.hudUI.show();
      this.chatAndPing.show();
    }
  }

  _enterLobbyFromTitle() {
    this.audio.init();
    this._showScreen('lobby');
  }

  _playStandaloneIntro(returnToScreen) {
    this.audio.init();
    this.titleScreen.hide();
    this.lobbyUI.hide();
    this.introPlaying = true;
    this.introCinematic.play({
      isCoop: false,
      isHost: true,
      onSkipRequest: () => this.introCinematic.finish(),
      onComplete: () => {
        this.introPlaying = false;
        this.audio.setAmbientState({ active: false });
        this._showScreen(returnToScreen || 'lobby');
      },
    });
  }

  _finishIntroIntoGameplay() {
    if (!this.introPlaying) return;
    this.introPlaying = false;
    this.introCinematic.stop();
    if (this.screen === 'playing') {
      this.engine.setInputBlocked(false);
      setTimeout(() => {
        if (this.screen === 'playing' && !this.hudUI.pauseVisible) {
          this.engine.requestPointerLock();
        }
      }, 60);
    }
  }

  async _returnToTitle() {
    if (this.roomState) {
      await this.net.leaveRoom();
      this.roomState = null;
      this.lobbyUI.setRoomState(null, this.net.id);
    }
    this._showScreen('title');
  }

  // --- Lobby Handlers ---
  async _handleSelectCharacter(charId) {
    this.progress.characterId = charId;
    this._persistLocalProgress();
    if (this.roomState) {
      const res = await this.net.selectCharacter(charId);
      if (!res.ok && res.error) {
        this.lobbyUI.setRoomMessage(res.error, true);
      }
    }
  }

  async _handleApplySaveCode(code) {
    const decoded = decodeSaveCode(code);
    if (!decoded.valid || !decoded.data) {
      this.lobbyUI.setSaveMessage(decoded.error || 'Mã Lưu không hợp lệ!', true);
      return;
    }

    this.progress = saveLocalProgress({
      ...this.progress,
      maxUnlockedLevel: Math.max(this.progress.maxUnlockedLevel, decoded.data.maxUnlockedLevel),
      coins: Math.max(this.progress.coins, decoded.data.coins),
      flashlightLevel: Math.max(this.progress.flashlightLevel, decoded.data.flashlightLevel),
      staminaLevel: Math.max(this.progress.staminaLevel, decoded.data.staminaLevel),
    });
    this._refreshProgressUI();

    if (this.roomState) {
      const res = await this.net.applySaveCode(code);
      if (res.ok) {
        this.lobbyUI.setSaveMessage(res.message || 'Đã áp dụng Mã Lưu cho phòng!', false);
      } else {
        this.lobbyUI.setSaveMessage(res.error || 'Không thể đồng bộ Mã Lưu lên phòng.', true);
      }
    } else {
      this.lobbyUI.setSaveMessage(
        `Đã khôi phục tiến độ thành công! Mở khóa tới Màn ${this.progress.maxUnlockedLevel} (${this.progress.coins} Xu).`,
        false
      );
    }
  }

  async _handleCreateRoom({ playerName, characterId, progress }) {
    this.audio.init();
    this.progress.playerName = playerName;
    this.progress.characterId = characterId;
    this._persistLocalProgress();

    const res = await this.net.createRoom({
      playerName,
      characterId,
      progress,
      startLevel: 1,
    });
    if (!res.ok) {
      this.lobbyUI.setRoomMessage(res.error || 'Không thể tạo phòng lúc này.', true);
      return;
    }
    this.roomState = res.room;
    this.lobbyUI.setRoomState(res.room, this.net.id);
    this.lobbyUI.setRoomMessage(`Đã tạo phòng ${res.code}! Nhấn "Bắt Đầu Chơi" hoặc mời thêm bạn bè.`, false);
  }

  async _handleJoinRoom({ code, playerName, characterId, progress }) {
    this.audio.init();
    this.progress.playerName = playerName;
    this.progress.characterId = characterId;
    this._persistLocalProgress();

    const res = await this.net.joinRoom({ code, playerName, characterId, progress });
    if (!res.ok) {
      this.lobbyUI.setRoomMessage(res.error || 'Không thể tham gia phòng.', true);
      return;
    }
    this.roomState = res.room;
    this.lobbyUI.setRoomState(res.room, this.net.id);
    this.lobbyUI.setRoomMessage(`Đã tham gia phòng ${res.code}!`, false);
  }

  async _handleSelectStartLevel(level) {
    if (!this.roomState) return;
    const res = await this.net.setStartLevel(level);
    if (!res.ok && res.error) {
      this.lobbyUI.setRoomMessage(res.error, true);
    }
  }

  async _handleStartGame() {
    this.audio.init();
    const res = await this.net.startGame();
    if (!res.ok && res.error) {
      this.lobbyUI.setRoomMessage(res.error, true);
    }
  }

  async _handleRetryLevel() {
    const res = await this.net.retryLevel();
    if (!res.ok && res.error) {
      this.hudUI.showToast(res.error, 'warn');
    }
  }

  async _handleLeaveRoom() {
    await this.net.leaveRoom();
    this.roomState = null;
    this.currentShopState = null;
    this.lobbyUI.setRoomState(null, this.net.id);
    this._showScreen('lobby');
  }

  // --- Gameplay Interaction Handlers ---
  async _handleWorldInteract(target) {
    if (!target || this.screen !== 'playing') return;

    if (target.kind === 'door') {
      const res = await this.net.toggleDoor(target.id);
      if (!res.ok && res.error) this.hudUI.showToast(res.error, 'warn');
    } else if (target.kind === 'locker') {
      const res = await this.net.toggleLocker(target.id);
      if (!res.ok && res.error) this.hudUI.showToast(res.error, 'warn');
    } else if (target.kind === 'collectible') {
      const res = await this.net.pickupItem(target.id);
      if (!res.ok && res.error) {
        this.hudUI.showToast(res.error, 'warn');
      } else if (res.ok) {
        if (res.kind === 'note' && res.noteData) {
          this.engine.setInputBlocked(true);
          this.puzzleModals.openNote(res.noteData);
        } else {
          if (res.kind === 'stamina_flask' && res.message && res.message.includes('100%')) {
            this.engine.controller.stamina = this.engine.controller.maxStamina;
            this.engine.controller.exhausted = false;
          }
          if (res.message) {
            this.hudUI.showToast(res.message);
          }
        }
      }
    } else if (target.kind === 'puzzle') {
      const puzzle = target.data;
      if (!puzzle) return;
      if (puzzle.type === PUZZLE_TYPES.KEYPAD) {
        this.engine.setInputBlocked(true);
        this.puzzleModals.openKeypad(puzzle, this.discoveredClues);
      } else {
        const res = await this.net.sendPuzzleAction({ puzzleId: puzzle.id });
        if (!res.ok) {
          this.audio.playPuzzleSound(false);
          this.hudUI.showToast(res.error || res.message || 'Chưa thể kích hoạt cơ chế này!', 'warn');
        } else if (res.message) {
          this.hudUI.showToast(res.message);
        }
      }
    } else if (target.kind === 'symbol_switch') {
      const { puzzle, switchObj } = target.data || {};
      if (!puzzle || !switchObj) return;
      const res = await this.net.sendPuzzleAction({
        puzzleId: puzzle.id,
        switchId: switchObj.id,
        symbolId: switchObj.symbolId,
      });
      if (!res.ok) {
        this.audio.playPuzzleSound(false);
        this.hudUI.showToast(res.error || res.message || 'Sai thứ tự biểu tượng!', 'warn');
      } else {
        this.audio.playPuzzleSound(res.solved ? 'unlock' : 'switch');
        if (res.message) this.hudUI.showToast(res.message);
      }
    } else if (target.kind === 'steam_valve') {
      const { puzzleId, valveId, valve } = target.data || {};
      if (!puzzleId || !valveId) return;
      const res = await this.net.sendPuzzleAction({
        puzzleId,
        action: 'turn_valve',
        valveId,
      });
      if (!res.ok) {
        this.audio.playPuzzleSound(false);
        this.hudUI.showToast(res.error || res.message || 'Không thể khóa van hơi nước!', 'warn');
      } else {
        if (typeof this.audio.playSteamValveSound === 'function') {
          this.audio.playSteamValveSound(valve?.position || target.position, true);
        } else {
          this.audio.playPuzzleSound(res.solved ? 'unlock' : 'switch');
        }
        if (res.message) this.hudUI.showToast(res.message);
      }
    } else if (target.kind === 'puzzle_color_breaker') {
      const puzzle = target.data;
      if (!puzzle) return;
      this.engine.setInputBlocked(true);
      this.puzzleModals.openColorBreaker(puzzle, this.discoveredClues);
    } else if (target.kind === 'backup_generator') {
      const { puzzleId, generatorId, generator } = target.data || {};
      if (!puzzleId || !generatorId) return;
      const res = await this.net.sendPuzzleAction({
        puzzleId,
        action: 'activate_generator',
        generatorId,
      });
      if (!res.ok) {
        this.audio.playPuzzleSound(false);
        this.hudUI.showToast(res.error || res.message || 'Chưa thể kích hoạt trạm phát điện này!', 'warn');
      } else {
        if (typeof this.audio.playGeneratorStart === 'function') {
          this.audio.playGeneratorStart(generator?.position || target.position);
        } else {
          this.audio.playPuzzleSound('unlock');
        }
        if (res.message) this.hudUI.showToast(res.message);
      }
    } else if (target.kind === 'puzzle_relic_altar') {
      const puzzle = target.data;
      if (!puzzle) return;
      const me = this.latestPlayers.find((p) => p.id === this.net.id);
      this.engine.setInputBlocked(true);
      this.puzzleModals.openRelicAltar(puzzle, me?.inventory?.relics || []);
    } else if (target.kind === 'clue') {
      const clue = target.data;
      if (clue) {
        if (!this.discoveredClues.some((c) => c.id === clue.id)) {
          this.discoveredClues.push(clue);
        }
        this.audio.playPickupSound('note');
        this.hudUI.showToast(`${clue.text || clue.shortLabel} (Đã lưu vào Nhật ký [Tab])`);
      }
    } else if (target.kind === 'exit') {
      const res = await this.net.reachExit();
      if (!res.ok && res.error) {
        this.audio.playPuzzleSound(false);
        this.hudUI.showToast(res.error, 'warn');
      } else if (res.waitingForTeam && res.message) {
        this.hudUI.showToast(res.message);
      }
    }
  }

  async _submitKeypad(puzzleId, code) {
    const res = await this.net.sendPuzzleAction({ puzzleId, code });
    if (res.ok && res.solved) {
      this.audio.playPuzzleSound('unlock');
      this.puzzleModals.setKeypadFeedback(res.message || 'Mật mã chính xác! Đã mở khóa!', true);
    } else {
      this.audio.playPuzzleSound(false);
      this.puzzleModals.setKeypadFeedback(res.error || res.message || 'Mật mã không chính xác!', false);
    }
  }

  async _toggleColorBreaker(puzzleId, colorId) {
    const res = await this.net.sendPuzzleAction({
      puzzleId,
      action: 'toggle_color',
      colorId,
    });
    if (res.ok) {
      this.audio.playPuzzleSound(res.solved ? 'unlock' : 'switch');
      this.puzzleModals.updateColorBreaker(res.puzzle, res.message || 'Chính xác!', true);
      if (res.solved && res.message) {
        this.hudUI.showToast(res.message);
      }
    } else {
      this.audio.playPuzzleSound(false);
      this.puzzleModals.updateColorBreaker(
        res.puzzle,
        res.error || res.message || 'Sai thứ tự màu! Công tắc đã chập điện và đặt lại!',
        false
      );
    }
  }

  async _placeRelic(puzzleId, slotSymbolId, relicSymbolId) {
    const res = await this.net.sendPuzzleAction({
      puzzleId,
      action: 'place_relic',
      slotSymbolId,
      relicSymbolId,
    });
    const altarPos = res.puzzle?.position || this.puzzleModals.currentAltarPuzzle?.position;
    if (typeof this.audio.playRelicPlace === 'function') {
      this.audio.playRelicPlace(altarPos, Boolean(res.ok));
    } else {
      this.audio.playPuzzleSound(res.ok ? (res.solved ? 'unlock' : 'switch') : false);
    }

    const me = this.latestPlayers.find((p) => p.id === this.net.id);
    const updatedRelics = Array.isArray(res.relics) ? res.relics : (me?.inventory?.relics || []);
    this.puzzleModals.updateRelicAltar(
      res.puzzle,
      updatedRelics,
      res.ok ? (res.message || 'Đã đặt Cổ Vật lên bệ thờ!') : (res.error || res.message || 'Ký hiệu cổ vật không khớp với ô khắc đá!'),
      Boolean(res.ok)
    );
    if (res.ok && res.solved && res.message) {
      this.hudUI.showToast(res.message);
    }
  }

  async _handleUseConsumable(itemId) {
    if (this.screen !== 'playing') return;
    const res = await this.net.useConsumable(itemId);
    if (!res.ok) {
      this.hudUI.showToast(res.error || 'Không thể sử dụng vật phẩm này!', 'warn');
      return;
    }
    this.engine.controller.applyConsumableEffect(res.itemId || itemId);
    this.audio.playItemUseSound(res.itemId || itemId);
    if (res.message) this.hudUI.showToast(res.message);
  }

  _openJournal() {
    if (this.screen !== 'playing' || this.hudUI.pauseVisible || this.hudUI.gameOverVisible) return;
    if (this.puzzleModals.isOpen()) {
      this.puzzleModals.closeAll();
      return;
    }
    const me = this.latestPlayers.find((p) => p.id === this.net.id);
    this.engine.setInputBlocked(true);
    this.puzzleModals.openJournal({
      notes: me?.inventory?.notes || [],
      clues: this.discoveredClues,
      puzzles: this.worldState?.puzzles || [],
      inventory: me?.inventory || {},
    });
  }

  _handleClueDiscovered(clue) {
    if (!this.discoveredClues.some((c) => c.id === clue.id)) {
      this.discoveredClues.push(clue);
      this.audio.playPickupSound('note');
      this.hudUI.showToast(`Đã ghi nhận manh mối: ${clue.shortLabel || clue.text} (Xem trong Nhật ký [Tab])`);
    }
  }

  _handlePointerLockChange(locked) {
    if (this.screen !== 'playing') return;
    if (locked) {
      this.hudUI.hidePauseMenu();
      this.hudUI.setPointerHintVisible(false);
      this.engine.setInputBlocked(false);
    } else {
      // If pointer lock was released via ESC (not during intro/modal/chat/gameover), show Pause menu!
      if (!this.introPlaying && !this.puzzleModals.isOpen() && !this.chatAndPing.isChatOpen() && !this.hudUI.gameOverVisible) {
        this.engine.setInputBlocked(true);
        this.hudUI.showPauseMenu();
        this.hudUI.setPointerHintVisible(true);
      }
    }
  }

  // --- Network Event Listeners ---
  _bindNetworkEvents() {
    this.net.on('connect', () => {
      if (this.roomState) {
        this.lobbyUI.setRoomState(this.roomState, this.net.id);
      }
    });

    this.net.on('disconnect', () => {
      if (this.screen === 'playing') {
        this.hudUI.showToast('Mất kết nối tới máy chủ! Đang thử kết nối lại...', 'danger');
      } else if (this.screen === 'lobby') {
        this.lobbyUI.setRoomMessage('Mất kết nối máy chủ. Đang thử kết nối lại...', true);
      }
    });

    this.net.on(SOCKET_EVENTS.ROOM_STATE, (room) => {
      this.roomState = room;
      this.lobbyUI.setRoomState(room, this.net.id);

      // Sync our local progress from room member record
      const me = room?.players?.find((p) => p.id === this.net.id);
      if (me) {
        this.progress = saveLocalProgress({
          ...this.progress,
          coins: me.coins ?? this.progress.coins,
          flashlightLevel: me.flashlightLevel ?? this.progress.flashlightLevel,
          staminaLevel: me.staminaLevel ?? this.progress.staminaLevel,
          batteries: me.batteries ?? this.progress.batteries,
          energyDrinks: me.energyDrinks ?? this.progress.energyDrinks,
          maxUnlockedLevel: Math.max(this.progress.maxUnlockedLevel, me.maxUnlockedLevel || 1),
        });
        this._refreshProgressUI();
      }

      // If room returned to lobby after completing level 50
      if (room?.phase === 'lobby' && (this.screen === 'shop' || this.screen === 'gameover')) {
        this._showScreen('lobby');
      }
    });

    this.net.on(SOCKET_EVENTS.GAME_INIT, (data) => {
      this.audio.init();
      this.levelConfig = data.config;
      this.worldState = data.worldState;
      this.latestPlayers = data.players || [];
      this.discoveredClues = [];
      if (data.room) this.roomState = data.room;

      this._showScreen('playing');
      this.chatAndPing.clearMessages();

      const intro = getChapterIntro(data.level);
      this.hudUI.setLevelInfo(data.config, intro);
      this.hudUI.updateObjectives(
        data.worldState?.puzzles || [],
        Boolean(data.worldState?.exitDoor?.unlocked),
        data.worldState?.exitDoor?.label
      );
      this.hudUI.updateTeammates(this.latestPlayers, this.net.id);
      this.hudUI.setPointerHintVisible(true);

      this.engine.loadLevel({
        myId: this.net.id,
        mapData: data.mapData,
        config: data.config,
        worldState: data.worldState,
        players: data.players,
        monster: data.monster,
      });

      if (data.playIntro) {
        // Launch synced 30s 3D Cinematic Intro on Màn 1!
        const roomPlayers = this.roomState?.players || data.players || [];
        const isCoop = roomPlayers.length > 1;
        const isHost = (this.roomState?.hostId || data.room?.hostId) === this.net.id;
        this.introPlaying = true;
        this.engine.setInputBlocked(true);
        this.engine.exitPointerLock();
        this.introCinematic.play({
          isCoop,
          isHost,
          onSkipRequest: () => {
            this.net.sendIntroSkip();
          },
          onComplete: () => {
            if (!isCoop || isHost) {
              this.net.sendIntroSkip();
            }
            this._finishIntroIntoGameplay();
          },
        });
      } else {
        // Attempt pointer lock smoothly (user may click canvas if browser requires fresh gesture)
        setTimeout(() => {
          if (this.screen === 'playing' && !this.hudUI.pauseVisible) {
            this.engine.requestPointerLock();
          }
        }, 60);
      }
    });

    this.net.on(SOCKET_EVENTS.INTRO_END, () => {
      this._finishIntroIntoGameplay();
    });

    this.net.on(SOCKET_EVENTS.PLAYERS_SNAPSHOT, (data) => {
      if (this.screen !== 'playing' && this.screen !== 'gameover') return;
      const players = data?.players || [];
      this.latestPlayers = players;
      this.engine.applyPlayersSnapshot(players);
      this.hudUI.updateTeammates(players, this.net.id);
      if (this.puzzleModals.activeModal === 'relic_altar') {
        const me = players.find((p) => p.id === this.net.id);
        if (me?.inventory?.relics) {
          this.puzzleModals.updateRelicAltar(null, me.inventory.relics);
        }
      }
    });

    this.net.on(SOCKET_EVENTS.MONSTER_SNAPSHOT, (data) => {
      if (this.screen !== 'playing' && this.screen !== 'gameover') return;
      this.engine.applyMonsterSnapshot(data);
    });

    this.net.on(SOCKET_EVENTS.WORLD_STATE, (ws) => {
      this.worldState = ws;
      this.engine.applyWorldState(ws);
      this.hudUI.updateObjectives(
        ws?.puzzles || [],
        Boolean(ws?.exitDoor?.unlocked),
        ws?.exitDoor?.label
      );
      if (this.puzzleModals.activeModal === 'color_breaker' && this.puzzleModals.currentBreakerPuzzle) {
        const updated = ws?.puzzles?.find((p) => p.id === this.puzzleModals.currentBreakerPuzzle.id);
        if (updated) this.puzzleModals.updateColorBreaker(updated);
      }
      if (this.puzzleModals.activeModal === 'relic_altar' && this.puzzleModals.currentAltarPuzzle) {
        const updated = ws?.puzzles?.find((p) => p.id === this.puzzleModals.currentAltarPuzzle.id);
        if (updated) this.puzzleModals.updateRelicAltar(updated);
      }
      if (ws?.doomsdayActive && !this.engine.doomsdayActive) {
        this.engine.activateDoomsday();
        this.hudUI.setDoomsdayActive(true);
      }
    });

    this.net.on(SOCKET_EVENTS.DOOR_TOGGLE, (data) => {
      if (data?.position) {
        this.audio.playDoorSound(data.position, Boolean(data.open));
      }
    });

    this.net.on(SOCKET_EVENTS.LOCKER_TOGGLE, (data) => {
      if (data?.position) {
        this.audio.playLockerSound(data.position, Boolean(data.entering));
      }
      if (data?.playerId === this.net.id) {
        if (data.entering) {
          const locker = this.worldState?.lockers?.find((l) => l.id === data.lockerId) || {
            id: data.lockerId,
            position: data.position,
            lookDir: data.lookDir,
            yaw: data.yaw,
          };
          this.engine.controller.setPlayerState('hiding', locker);
          this.hudUI.setLockerMode(true);
        } else {
          this.engine.controller.setPlayerState('alive');
          this.hudUI.setLockerMode(false);
        }
      }
    });

    this.net.on(SOCKET_EVENTS.PICKUP_ITEM, (data) => {
      if (data?.byPlayerId === this.net.id) {
        this.audio.playPickupSound(data.kind || 'item');
      }
    });

    this.net.on(SOCKET_EVENTS.PUZZLE_ACTION, (data) => {
      if (data?.puzzle?.type === PUZZLE_TYPES.STEAM_VALVES && data?.byPlayerId !== this.net.id && data?.position) {
        if (typeof this.audio.playSteamValveSound === 'function') {
          this.audio.playSteamValveSound(data.position, true);
        }
      }
      if (data?.exitJustUnlocked) {
        this.audio.playPuzzleSound('unlock');
        this.hudUI.showToast('CỬA THOÁT HIỂM ĐÃ MỞ KHÓA! Hãy nhanh chóng tập hợp thoát ra!', 'info');
      } else if (data?.solved) {
        this.audio.playPuzzleSound('unlock');
      }
    });

    this.net.on(SOCKET_EVENTS.MONSTER_AUDIO_CUE, (cue) => {
      if (this.screen !== 'playing' || !cue) return;
      const pos = cue.position || { x: cue.x ?? 0, y: cue.y ?? 1.4, z: cue.z ?? 0 };
      if (cue.kind === 'hospital_alarm') {
        if (typeof this.audio.playHospitalAlarm === 'function') {
          this.audio.playHospitalAlarm(pos, cue.intensity ?? 0.9);
        }
        this.hudUI.triggerHospitalAlarmPulse();
      } else if (cue.kind === 'blind_listen') {
        if (typeof this.audio.playBlindListenSound === 'function') {
          this.audio.playBlindListenSound(pos);
        }
      } else if (cue.kind === 'mimic_footstep') {
        // Fake teammate footstep in 3D space — strictly ZERO Ping marker!
        this.audio.playFootstep(pos, Boolean(cue.isRun), false);
      } else if (cue.kind === 'mimic_voice') {
        if (typeof this.audio.playMimicVoice === 'function') {
          this.audio.playMimicVoice(pos, cue.phraseIndex);
        }
        if (cue.text) {
          const dirLabel = this.engine.getRelativeDirectionLabel(pos);
          this.hudUI.showMimicWhisper(cue.text, dirLabel);
        }
      } else if (cue.kind === 'mimic_door') {
        this.audio.playDoorSound(pos, true);
      } else if (cue.kind === 'mist_blink') {
        if (typeof this.audio.playMistBlink === 'function') {
          this.audio.playMistBlink(pos);
        }
        this.engine.spawnBlinkSmokeBurst(pos);
      } else if (cue.kind === 'mine_scrape') {
        if (typeof this.audio.playMineScrape === 'function') {
          this.audio.playMineScrape(pos, cue.intensity ?? 0.8);
        }
      } else if (cue.kind === 'generator_start') {
        if (typeof this.audio.playGeneratorStart === 'function') {
          this.audio.playGeneratorStart(pos);
        }
      } else if (cue.kind === 'snatcher_vanish') {
        if (typeof this.audio.playSnatcherVanish === 'function') {
          this.audio.playSnatcherVanish(pos);
        }
        this.engine.spawnBlinkSmokeBurst(pos);
      }
    });

    this.net.on(SOCKET_EVENTS.DOOMSDAY_TRIGGER, (data) => {
      if (this.screen !== 'playing') return;
      this.engine.activateDoomsday();
      if (typeof this.audio.playDoomsdayHorn === 'function') {
        this.audio.playDoomsdayHorn();
      }
      this.hudUI.setDoomsdayActive(true, data?.message);
    });

    this.net.on(SOCKET_EVENTS.CAMPAIGN_VICTORY, (victoryData) => {
      this.engine.exitPointerLock();
      this.puzzleModals.closeAll(false);
      this.chatAndPing.closeChat(false);
      this.hudUI.setJumpscareActive(false);

      const finalData = victoryData?.finalSaveCodeData || {};
      const myStat = Array.isArray(victoryData?.playerStats)
        ? victoryData.playerStats.find((p) => p.id === this.net.id)
        : null;

      this.progress = saveLocalProgress({
        ...this.progress,
        maxUnlockedLevel: MAX_LEVELS,
        coins: myStat?.coins ?? finalData.coins ?? this.progress.coins,
        flashlightLevel: finalData.flashlightLevel ?? this.progress.flashlightLevel,
        staminaLevel: finalData.staminaLevel ?? this.progress.staminaLevel,
      });
      const finalSaveCode = encodeSaveCode(this.progress);
      this._refreshProgressUI();

      if (typeof this.audio.playVictoryFanfare === 'function') {
        this.audio.playVictoryFanfare();
      }

      const isHost = (victoryData?.hostId || this.roomState?.hostId) === this.net.id;
      this._showScreen('ending');
      this.endingUI.show({
        victoryData,
        saveCode: finalSaveCode,
        isHost,
        onReturnToLobby: () => this._handleLeaveRoom(),
        onReplayCampaign: async () => {
          if (this.roomState) {
            await this.net.setStartLevel(1);
            await this.net.startGame();
          } else {
            this._showScreen('lobby');
          }
        },
      });
    });

    this.net.on(SOCKET_EVENTS.PLAYER_ABDUCTED, (data) => {
      if (this.screen !== 'playing') return;
      if (data?.playerId === this.net.id) {
        this.puzzleModals.closeAll(false);
        this.chatAndPing.closeChat(false);
        this.hudUI.hidePauseMenu();
        this.engine.triggerLocalAbduction(data.monsterPos, data.teleportPos, data.monsterId);
      } else if (data?.playerName) {
        this.hudUI.showToast(`🟣 ${data.playerName} vừa bị Kẻ Kéo Bóng kéo đi nơi khác!`, 'warn');
      }
    });

    this.net.on(SOCKET_EVENTS.PLAYER_DOWNED, (data) => {
      if (data?.playerId === this.net.id) {
        this.puzzleModals.closeAll(false);
        this.chatAndPing.closeChat(false);
        this.hudUI.hidePauseMenu();
        this.engine.triggerLocalJumpscare('downed', data.monsterPos, data.monsterId);
      } else {
        const victim = this.latestPlayers.find((p) => p.id === data?.playerId);
        this.hudUI.showToast(`Đồng đội ${victim?.name || ''} đã bị hạ gục! Hãy đến giữ [E] 2 giây để cứu!`, 'danger');
      }
    });

    this.net.on(SOCKET_EVENTS.PLAYER_DEAD, (data) => {
      if (data?.playerId === this.net.id) {
        this.puzzleModals.closeAll(false);
        this.chatAndPing.closeChat(false);
        this.hudUI.hidePauseMenu();
        this.engine.triggerLocalJumpscare('dead', data.monsterPos, data.monsterId);
      } else {
        const victim = this.latestPlayers.find((p) => p.id === data?.playerId);
        this.hudUI.showToast(`${victim?.name || 'Đồng đội'} đã hết lượt hồi sinh và tử nạn!`, 'danger');
      }
    });

    this.net.on(SOCKET_EVENTS.PLAYER_REVIVED, (data) => {
      this.audio.playReviveComplete();
      this.hudUI.setReviveProgress(0, '');
      if (data?.playerId === this.net.id) {
        this.engine.controller.setPlayerState('alive');
        this.hudUI.setPlayerStateBanner('alive');
        const invSec = data?.invulnerableSec || 3;
        this.hudUI.showToast(`🛡️ Bạn đã được hồi sinh! Miễn sát thương trong ${invSec} giây — hãy chạy thoát ngay!`, 'info');
      }
    });

    this.net.on(SOCKET_EVENTS.GAME_OVER, (data) => {
      this.screen = 'gameover';
      this.engine.setInputBlocked(true);
      this.engine.exitPointerLock();
      this.puzzleModals.closeAll(false);
      this.chatAndPing.closeChat(false);
      this.hudUI.setJumpscareActive(false);

      const me = this.latestPlayers.find((p) => p.id === this.net.id);
      const isHost = (data?.hostId || this.roomState?.hostId) === this.net.id;
      this.hudUI.showGameOver({
        level: data?.level || this.levelConfig?.level || 1,
        solvedCount: this.worldState?.solvedPuzzles || 0,
        totalPuzzles: this.worldState?.totalPuzzles || 3,
        coins: me?.coins ?? this.progress.coins,
        isHost,
        reason: data?.reason,
      });
    });

    this.net.on(SOCKET_EVENTS.LEVEL_COMPLETE, (data) => {
      this.audio.playPuzzleSound('unlock');
      const nextUnlocked = Math.min(MAX_LEVELS, data?.nextLevel || (this.levelConfig?.level || 1) + 1);
      this.progress = saveLocalProgress({
        ...this.progress,
        maxUnlockedLevel: Math.max(this.progress.maxUnlockedLevel, nextUnlocked),
      });
      this._refreshProgressUI();
    });

    this.net.on(SOCKET_EVENTS.SHOP_STATE, (shopState) => {
      this.currentShopState = shopState;
      const myPlayerState = (shopState?.players || []).find((p) => p.id === this.net.id) || {
        id: this.net.id,
        ...this.progress,
      };
      const isHost = (shopState?.hostId || this.roomState?.hostId) === this.net.id;

      // Save updated coins & upgrades locally
      this.progress = saveLocalProgress({
        ...this.progress,
        coins: myPlayerState.coins ?? this.progress.coins,
        flashlightLevel: myPlayerState.flashlightLevel ?? this.progress.flashlightLevel,
        staminaLevel: myPlayerState.staminaLevel ?? this.progress.staminaLevel,
        batteries: myPlayerState.batteries ?? this.progress.batteries,
        energyDrinks: myPlayerState.energyDrinks ?? this.progress.energyDrinks,
        maxUnlockedLevel: Math.max(
          this.progress.maxUnlockedLevel,
          myPlayerState.maxUnlockedLevel || shopState?.nextLevel || 1
        ),
      });
      this._refreshProgressUI();

      const openShopNow = () => {
        const latestShop = this.currentShopState || shopState;
        const latestMe = (latestShop?.players || []).find((p) => p.id === this.net.id) || myPlayerState;
        const latestHost = (latestShop?.hostId || this.roomState?.hostId) === this.net.id;
        this._showScreen('shop');
        this.shopUI.show({
          levelCompleted: latestShop.levelCompleted,
          nextLevel: latestShop.nextLevel,
          isCampaignComplete: latestShop.isCampaignComplete,
          rewardCoins: latestShop.rewardCoins,
          playerState: latestMe,
          roomState: latestShop,
          isHost: latestHost,
          onBuy: async (itemId) => {
            const res = await this.net.shopBuy(itemId);
            if (res.ok) {
              this.audio.playPickupSound('coin');
            } else if (res.error) {
              this.shopUI._showToast?.(res.error);
            }
          },
          onReady: async (ready) => {
            await this.net.shopReady(ready);
          },
          onNextLevel: async () => {
            const res = await this.net.nextLevel();
            if (!res.ok && res.error) {
              this.shopUI._showToast?.(res.error);
            }
          },
        });
      };

      if (this.screen !== 'shop' && !this.chapterTransitionUI.active) {
        const completedLvl = Number(shopState?.levelCompleted) || 0;
        const hasTransition = Boolean(getChapterTransition(completedLvl)) && this.lastTransitionLevelShown !== completedLvl;
        if (hasTransition) {
          this.lastTransitionLevelShown = completedLvl;
          this.engine.exitPointerLock();
          this.engine.clearLevel();
          this.hudUI.hide();
          this.chatAndPing.hide();
          this.puzzleModals.closeAll(false);
          this.canvasContainer.classList.add('hidden');
          this.chapterTransitionUI.show(completedLvl, () => openShopNow());
        } else {
          openShopNow();
        }
      } else if (this.screen === 'shop') {
        this.shopUI.update(myPlayerState, shopState);
      }
    });

    this.net.on(SOCKET_EVENTS.CHAT_MESSAGE, (msg) => {
      this.chatAndPing.addMessage({
        senderName: msg.senderName,
        characterId: msg.characterId,
        text: msg.text,
        system: Boolean(msg.isSystem),
      });
    });

    this.net.on(SOCKET_EVENTS.PING_BROADCAST, (ping) => {
      if (this.screen !== 'playing') return;
      const pos = ping.position || { x: ping.x, y: ping.y, z: ping.z };
      this.chatAndPing.addPing({
        senderName: ping.senderName,
        characterId: ping.characterId,
        position: pos,
        label: ping.label,
      });
      this.audio.playPingSound(pos);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__silentMistApp = new SilentMistApp();
});
