// 1. Lobby UI — Room Create/Join, 4 Character Cards, Save Code Panel, Level Selector, Controls Guide
import {
  CHARACTERS,
  CHARACTER_IDS,
  MAX_LEVELS,
  MAX_PLAYERS,
  getChapterForLevel,
  getLevelConfig,
} from '../engine/constants.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class LobbyUI {
  constructor(container, callbacks) {
    this.container = container;
    this.cb = callbacks;
    this.muted = false;
    this.progress = {
      maxUnlockedLevel: 1,
      coins: 0,
      flashlightLevel: 1,
      staminaLevel: 1,
      batteries: 1,
      energyDrinks: 1,
      playerName: 'Người Chơi',
      characterId: 'minh',
    };
    this.saveCode = 'SM-0000-0000';
    this.roomState = null;
    this.mySocketId = null;

    this._buildDOM();
  }

  _buildDOM() {
    this.container.innerHTML = `
      <div class="lobby-shell">
        <header class="lobby-header">
          <div class="lobby-brand">
            <h1>SILENT MIST</h1>
            <span>Sảnh Chờ Sinh Tồn • 50 Màn Chơi / 5 Chương</span>
          </div>
          <div class="lobby-header-actions">
            <button type="button" class="btn btn-ghost btn-sm" id="lobby-replay-intro-btn">🎬 Xem lại Intro</button>
            <button type="button" class="btn btn-ghost btn-sm" id="lobby-mute-btn">🔊 Âm thanh: Bật</button>
            <button type="button" class="btn btn-ghost btn-sm" id="lobby-back-title-btn">← Màn Hình Chính</button>
          </div>
        </header>

        <div class="lobby-grid">
          <!-- Left Column: Identity, Characters, Save Code -->
          <div class="lobby-col">
            <section class="panel">
              <div class="panel-title">
                <span>Hồ Sơ &amp; Chọn Nhân Vật</span>
                <span style="font-size:11px;color:var(--text-muted);font-weight:400;">4 nhân vật riêng biệt</span>
              </div>
              <label class="field-label" for="lobby-player-name">Tên người chơi</label>
              <div class="field-row">
                <input type="text" id="lobby-player-name" maxlength="18" placeholder="Nhập tên của bạn..." />
              </div>
              <div class="char-grid" id="lobby-char-grid"></div>
            </section>

            <section class="panel">
              <div class="panel-title">
                <span>Tiến Độ Chiến Dịch &amp; Mã Lưu</span>
                <span id="lobby-unlocked-badge" class="badge badge-me">Mở khóa: Màn 1 / 50</span>
              </div>

              <div class="save-summary-grid">
                <div class="stat-chip">
                  <div class="stat-chip-label">Màn cao nhất</div>
                  <div class="stat-chip-val" id="save-stat-level">Màn 1</div>
                </div>
                <div class="stat-chip">
                  <div class="stat-chip-label">Xu Sinh Tồn</div>
                  <div class="stat-chip-val" id="save-stat-coins" style="color:#f6c86e;">0 Xu</div>
                </div>
                <div class="stat-chip">
                  <div class="stat-chip-label">Đèn Pin</div>
                  <div class="stat-chip-val" id="save-stat-flash">Cấp 1/5</div>
                </div>
                <div class="stat-chip">
                  <div class="stat-chip-label">Thể Lực</div>
                  <div class="stat-chip-val" id="save-stat-stamina">Cấp 1/5</div>
                </div>
              </div>

              <label class="field-label">Mã Lưu tự động của bạn (dùng để khôi phục tiến độ ở bất kỳ đâu)</label>
              <div class="save-code-box">
                <span class="save-code-value" id="lobby-save-code">SM-0000-0000</span>
                <button type="button" class="btn btn-sm" id="lobby-copy-save-btn">Sao chép Mã Lưu</button>
              </div>

              <label class="field-label" for="lobby-save-input">Nhập Mã Lưu để khôi phục tiến độ</label>
              <div class="field-row">
                <input type="text" id="lobby-save-input" placeholder="Ví dụ: SM-XXXX-XXXX" maxlength="20" style="text-transform:uppercase;font-family:var(--font-mono);" />
                <button type="button" class="btn btn-primary" id="lobby-apply-save-btn">Áp dụng Mã Lưu</button>
              </div>
              <div class="status-msg" id="lobby-save-msg"></div>
            </section>
          </div>

          <!-- Right Column: Room Management + Controls Summary -->
          <div class="lobby-col">
            <section class="panel" id="lobby-no-room-panel">
              <div class="panel-title">
                <span>Phòng Chơi (Chơi Đơn hoặc Co-op 1–4 Người)</span>
              </div>
              <p style="font-size:13px;color:var(--text-muted);line-height:1.5;margin-bottom:14px;">
                Tạo phòng để chơi một mình hoặc gửi mã 4 ký tự cho bạn bè cùng khám phá Ngôi Trường Sương Mù.
              </p>

              <button type="button" class="btn btn-primary btn-lg" id="lobby-create-room-btn" style="width:100%;margin-bottom:16px;">
                + Tạo Phòng Mới
              </button>

              <label class="field-label" for="lobby-join-code-input">Hoặc nhập mã phòng 4 ký tự để tham gia</label>
              <div class="field-row">
                <input type="text" id="lobby-join-code-input" maxlength="4" placeholder="Mã phòng (VD: K7M4)" style="text-transform:uppercase;letter-spacing:0.2em;font-family:var(--font-mono);font-weight:700;" />
                <button type="button" class="btn" id="lobby-join-room-btn">Tham Gia Phòng</button>
              </div>
              <div class="status-msg" id="lobby-room-msg"></div>
            </section>

            <section class="panel hidden" id="lobby-in-room-panel">
              <div class="panel-title">
                <span>Phòng Chờ Hiện Tại</span>
                <span id="lobby-mode-badge" class="badge badge-me">Chơi đơn</span>
              </div>

              <div class="room-code-banner">
                <div>
                  <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">MÃ PHÒNG (GỬI CHO ĐỒNG ĐỘI)</div>
                  <div class="room-code-text" id="lobby-room-code">----</div>
                </div>
                <button type="button" class="btn btn-sm" id="lobby-copy-room-btn">Sao chép mã</button>
              </div>

              <div class="room-players-list" id="lobby-players-list"></div>

              <div style="margin-bottom:14px;">
                <label class="field-label" for="lobby-level-select">Màn chơi bắt đầu (Chủ phòng chọn từ Màn 1 đến màn đã mở khóa)</label>
                <select id="lobby-level-select" style="width:100%;"></select>
                <div id="lobby-level-note" style="font-size:12px;color:var(--text-muted);margin-top:6px;"></div>
              </div>

              <div class="field-row">
                <button type="button" class="btn btn-primary btn-lg" id="lobby-start-btn" style="flex:1;">Bắt Đầu Chơi</button>
                <button type="button" class="btn btn-danger" id="lobby-leave-btn">Rời Phòng</button>
              </div>
              <div class="status-msg" id="lobby-inroom-msg"></div>
            </section>

            <section class="panel">
              <div class="panel-title">
                <span>Hướng Dẫn Điều Khiển Nhanh</span>
              </div>
              <div class="controls-grid">
                <div class="ctrl-item"><span class="kbd">WASD</span> <span>Di chuyển</span></div>
                <div class="ctrl-item"><span class="kbd">Chuột</span> <span>Quan sát xung quanh</span></div>
                <div class="ctrl-item"><span class="kbd">Shift</span> <span>Chạy nhanh (hao thể lực)</span></div>
                <div class="ctrl-item"><span class="kbd">F</span> <span>Bật / Tắt đèn pin (Pin ∞)</span></div>
                <div class="ctrl-item"><span class="kbd">E</span> <span>Tương tác / Trốn tủ sắt</span></div>
                <div class="ctrl-item"><span class="kbd">Giữ E</span> <span>Cứu đồng đội gục (2 giây)</span></div>
                <div class="ctrl-item"><span class="kbd">G</span> <span>Đặt Ping 3D đánh dấu vị trí</span></div>
                <div class="ctrl-item"><span class="kbd">1 / 2</span> <span>Bình hồi thể lực / Tăng lực</span></div>
                <div class="ctrl-item"><span class="kbd">Tab / J</span> <span>Mở Sổ Tay Manh Mối</span></div>
                <div class="ctrl-item"><span class="kbd">Enter</span> <span>Mở khung Chat đồng đội</span></div>
              </div>
              <p style="font-size:12px;color:#a4b7c9;margin-top:12px;line-height:1.45;border-top:1px solid var(--border-subtle);padding-top:10px;">
                <strong style="color:var(--accent-mist);">Mẹo sinh tồn:</strong> Chiếu thẳng đèn pin vào mặt <strong>Bóng Đen</strong> trong 0,8 giây để làm choáng và buộc nó rút lui. Sau khi được cứu bạn có 3 giây miễn sát thương để chạy thoát!
              </p>
            </section>
          </div>
        </div>
      </div>
    `;

    this.els = {
      replayIntroBtn: this.container.querySelector('#lobby-replay-intro-btn'),
      muteBtn: this.container.querySelector('#lobby-mute-btn'),
      backTitleBtn: this.container.querySelector('#lobby-back-title-btn'),
      nameInput: this.container.querySelector('#lobby-player-name'),
      charGrid: this.container.querySelector('#lobby-char-grid'),
      unlockedBadge: this.container.querySelector('#lobby-unlocked-badge'),
      statLevel: this.container.querySelector('#save-stat-level'),
      statCoins: this.container.querySelector('#save-stat-coins'),
      statFlash: this.container.querySelector('#save-stat-flash'),
      statStamina: this.container.querySelector('#save-stat-stamina'),
      saveCodeVal: this.container.querySelector('#lobby-save-code'),
      copySaveBtn: this.container.querySelector('#lobby-copy-save-btn'),
      saveInput: this.container.querySelector('#lobby-save-input'),
      applySaveBtn: this.container.querySelector('#lobby-apply-save-btn'),
      saveMsg: this.container.querySelector('#lobby-save-msg'),
      noRoomPanel: this.container.querySelector('#lobby-no-room-panel'),
      inRoomPanel: this.container.querySelector('#lobby-in-room-panel'),
      createRoomBtn: this.container.querySelector('#lobby-create-room-btn'),
      joinInput: this.container.querySelector('#lobby-join-code-input'),
      joinRoomBtn: this.container.querySelector('#lobby-join-room-btn'),
      roomMsg: this.container.querySelector('#lobby-room-msg'),
      modeBadge: this.container.querySelector('#lobby-mode-badge'),
      roomCodeText: this.container.querySelector('#lobby-room-code'),
      copyRoomBtn: this.container.querySelector('#lobby-copy-room-btn'),
      playersList: this.container.querySelector('#lobby-players-list'),
      levelSelect: this.container.querySelector('#lobby-level-select'),
      levelNote: this.container.querySelector('#lobby-level-note'),
      startBtn: this.container.querySelector('#lobby-start-btn'),
      leaveBtn: this.container.querySelector('#lobby-leave-btn'),
      inRoomMsg: this.container.querySelector('#lobby-inroom-msg'),
    };

    this._bindEvents();
    this._renderCharacterCards();
  }

  _bindEvents() {
    if (this.els.replayIntroBtn) {
      this.els.replayIntroBtn.addEventListener('click', () => {
        if (this.cb.onReplayIntro) this.cb.onReplayIntro();
      });
    }

    this.els.muteBtn.addEventListener('click', () => {
      this.muted = !this.muted;
      this.setMuted(this.muted);
      if (this.cb.onToggleMute) this.cb.onToggleMute(this.muted);
    });

    this.els.backTitleBtn.addEventListener('click', () => {
      if (this.cb.onBackToTitle) this.cb.onBackToTitle();
    });

    this.els.nameInput.addEventListener('change', () => {
      const cleaned = this.els.nameInput.value.trim() || 'Người Chơi';
      this.progress.playerName = cleaned;
      if (this.cb.onNameChange) this.cb.onNameChange(cleaned);
    });

    this.els.copySaveBtn.addEventListener('click', () => {
      this._copyText(this.saveCode, this.els.copySaveBtn, 'Sao chép Mã Lưu');
    });

    this.els.applySaveBtn.addEventListener('click', () => {
      const code = this.els.saveInput.value.trim().toUpperCase();
      if (!code) {
        this.setSaveMessage('Vui lòng nhập Mã Lưu (ví dụ: SM-XXXX-XXXX).', true);
        return;
      }
      if (this.cb.onApplySaveCode) this.cb.onApplySaveCode(code);
    });

    this.els.createRoomBtn.addEventListener('click', () => {
      const name = this.els.nameInput.value.trim() || 'Người Chơi';
      this.progress.playerName = name;
      this.setRoomMessage('');
      if (this.cb.onCreateRoom) {
        this.cb.onCreateRoom({
          playerName: name,
          characterId: this.progress.characterId,
          progress: this.progress,
        });
      }
    });

    this.els.joinRoomBtn.addEventListener('click', () => {
      const code = this.els.joinInput.value.trim().toUpperCase();
      if (code.length < 4) {
        this.setRoomMessage('Vui lòng nhập đủ 4 ký tự mã phòng.', true);
        return;
      }
      const name = this.els.nameInput.value.trim() || 'Người Chơi';
      this.progress.playerName = name;
      this.setRoomMessage('');
      if (this.cb.onJoinRoom) {
        this.cb.onJoinRoom({
          code,
          playerName: name,
          characterId: this.progress.characterId,
          progress: this.progress,
        });
      }
    });

    this.els.joinInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.els.joinRoomBtn.click();
    });

    this.els.copyRoomBtn.addEventListener('click', () => {
      if (this.roomState?.code) {
        this._copyText(this.roomState.code, this.els.copyRoomBtn, 'Sao chép mã');
      }
    });

    this.els.levelSelect.addEventListener('change', () => {
      const level = parseInt(this.els.levelSelect.value, 10) || 1;
      this._updateLevelNote(level);
      if (this.cb.onSelectStartLevel) this.cb.onSelectStartLevel(level);
    });

    this.els.startBtn.addEventListener('click', () => {
      if (this.cb.onStartGame) this.cb.onStartGame();
    });

    this.els.leaveBtn.addEventListener('click', () => {
      if (this.cb.onLeaveRoom) this.cb.onLeaveRoom();
    });
  }

  _copyText(text, btn, defaultLabel) {
    const finish = () => {
      btn.textContent = 'Đã sao chép!';
      setTimeout(() => {
        btn.textContent = defaultLabel;
      }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(() => {
        this._fallbackCopy(text);
        finish();
      });
    } else {
      this._fallbackCopy(text);
      finish();
    }
  }

  _fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch {
      // ignore
    }
    document.body.removeChild(ta);
  }

  _renderCharacterCards() {
    const takenByOthers = new Map();
    if (this.roomState?.players) {
      for (const p of this.roomState.players) {
        if (p.id !== this.mySocketId) {
          takenByOthers.set(p.characterId, p.name);
        }
      }
    }

    this.els.charGrid.innerHTML = '';
    for (const charId of CHARACTER_IDS) {
      const ch = CHARACTERS[charId];
      const isSelected = this.progress.characterId === charId;
      const otherName = takenByOthers.get(charId);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `char-card${isSelected ? ' selected' : ''}`;
      card.innerHTML = `
        ${otherName ? `<span class="char-taken-badge">Đã chọn: ${escapeHtml(otherName)}</span>` : ''}
        <div class="char-card-top">
          <div class="char-swatch" style="background:${ch.accentColor};">${ch.name[0]}</div>
          <div>
            <div class="char-name">${escapeHtml(ch.name)}</div>
            <div class="char-role">${escapeHtml(ch.role)}</div>
          </div>
        </div>
        <div class="char-desc">${escapeHtml(ch.description)}</div>
      `;
      card.addEventListener('click', () => {
        this.progress.characterId = charId;
        this._renderCharacterCards();
        if (this.cb.onSelectCharacter) this.cb.onSelectCharacter(charId);
      });
      this.els.charGrid.appendChild(card);
    }
  }

  setProgress(progress, saveCode) {
    this.progress = { ...this.progress, ...progress };
    if (saveCode) this.saveCode = saveCode;

    if (this.els.nameInput.value !== this.progress.playerName && document.activeElement !== this.els.nameInput) {
      this.els.nameInput.value = this.progress.playerName || 'Người Chơi';
    }
    const maxLvl = Math.max(1, Math.min(MAX_LEVELS, this.progress.maxUnlockedLevel || 1));
    this.els.unlockedBadge.textContent = `Mở khóa: Màn ${maxLvl} / ${MAX_LEVELS}`;
    this.els.statLevel.textContent = `Màn ${maxLvl}`;
    this.els.statCoins.textContent = `${this.progress.coins || 0} Xu`;
    this.els.statFlash.textContent = `Cấp ${this.progress.flashlightLevel || 1}/5`;
    this.els.statStamina.textContent = `Cấp ${this.progress.staminaLevel || 1}/5`;
    this.els.saveCodeVal.textContent = this.saveCode;

    this._renderCharacterCards();
    if (this.roomState) {
      this._renderLevelSelector();
    }
  }

  setRoomState(roomState, mySocketId) {
    this.roomState = roomState;
    if (mySocketId) this.mySocketId = mySocketId;

    if (!roomState) {
      this.els.noRoomPanel.classList.remove('hidden');
      this.els.inRoomPanel.classList.add('hidden');
      this._renderCharacterCards();
      return;
    }

    this.els.noRoomPanel.classList.add('hidden');
    this.els.inRoomPanel.classList.remove('hidden');

    const players = roomState.players || [];
    const isHost = roomState.hostId === this.mySocketId;

    // Sync local selected character with authoritative room state
    const me = players.find((p) => p.id === this.mySocketId);
    if (me && me.characterId) {
      this.progress.characterId = me.characterId;
    }

    this.els.roomCodeText.textContent = roomState.code || '----';
    this.els.modeBadge.textContent = players.length <= 1
      ? 'Chơi đơn (Solo)'
      : `Co-op (${players.length}/${MAX_PLAYERS} người)`;

    this.els.playersList.innerHTML = '';
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = players[i];
      const row = document.createElement('div');
      if (p) {
        const ch = CHARACTERS[p.characterId] || CHARACTERS.minh;
        row.className = 'room-player-row';
        row.innerHTML = `
          <div class="room-player-left">
            <div class="char-swatch" style="width:24px;height:24px;font-size:11px;background:${ch.accentColor};">${ch.name[0]}</div>
            <div>
              <div style="font-size:13px;font-weight:600;">${escapeHtml(p.name)}</div>
              <div style="font-size:11px;color:var(--text-muted);">Nhân vật: ${escapeHtml(ch.name)}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            ${p.id === roomState.hostId ? '<span class="badge badge-host">Chủ phòng</span>' : ''}
            ${p.id === this.mySocketId ? '<span class="badge badge-me">Bạn</span>' : ''}
          </div>
        `;
      } else {
        row.className = 'room-player-row empty';
        row.innerHTML = `
          <div class="room-player-left">
            <span style="font-size:12px;color:var(--text-dim);">Vị trí trống ${i + 1} — Có thể chơi ngay hoặc mời thêm bạn bè</span>
          </div>
        `;
      }
      this.els.playersList.appendChild(row);
    }

    this._renderLevelSelector();
    this._renderCharacterCards();

    if (isHost) {
      this.els.startBtn.disabled = false;
      this.els.startBtn.textContent = 'Bắt Đầu Chơi';
    } else {
      this.els.startBtn.disabled = true;
      this.els.startBtn.textContent = 'Đang chờ chủ phòng bắt đầu...';
    }
  }

  _renderLevelSelector() {
    if (!this.roomState) return;
    const isHost = this.roomState.hostId === this.mySocketId;
    const roomUnlocked = this.roomState.maxUnlockedLevel || this.progress.maxUnlockedLevel || 1;
    const maxUnlocked = Math.max(1, Math.min(MAX_LEVELS, Math.max(roomUnlocked, this.progress.maxUnlockedLevel || 1)));
    const selectedLevel = Math.max(1, Math.min(maxUnlocked, this.roomState.startLevel || 1));

    this.els.levelSelect.innerHTML = '';
    for (let lvl = 1; lvl <= maxUnlocked; lvl++) {
      const ch = getChapterForLevel(lvl);
      const cfg = getLevelConfig(lvl);
      const opt = document.createElement('option');
      opt.value = String(lvl);
      const climaxTag = cfg.hasHospitalAlarm
        ? ' [BÁO ĐỘNG BỆNH VIỆN]'
        : cfg.hasTrailingBlackout
          ? ' [RƯỢT ĐUỔI TẮT ĐÈN]'
          : cfg.hasDualMineBlind
            ? ' [SONG QUÁI HẦM MỎ]'
            : cfg.isFinalNight
              ? ' [ĐÊM TẬN — MÀN KẾT]'
              : cfg.isBlackout
                ? ' [CAO TRÀO MẤT ĐIỆN]'
                : '';
      opt.textContent = `Màn ${lvl} — ${ch.shortName}${climaxTag}`;
      if (lvl === selectedLevel) opt.selected = true;
      this.els.levelSelect.appendChild(opt);
    }
    this.els.levelSelect.disabled = !isHost;
    this._updateLevelNote(selectedLevel);
  }

  _updateLevelNote(level) {
    const cfg = getLevelConfig(level);
    const ch = cfg.chapterInfo;
    if (cfg.hasHospitalAlarm) {
      this.els.levelNote.innerHTML = `<span style="color:#ff8590;font-weight:600;">Cảnh báo Màn ${level} (Báo Động Bệnh Viện):</span> Còi báo động hú vang liên tục — Kẻ Mù Băng Gạc sẽ lao tới truy lùng cực kỳ hung hãn!`;
    } else if (cfg.hasTrailingBlackout) {
      this.els.levelNote.innerHTML = `<span style="color:#ff8590;font-weight:600;">Cảnh báo Màn ${level} (Rượt Đuổi Tắt Đèn):</span> Đèn hành lang sẽ nổ tắt dần ngay sau lưng bạn khi Kẻ Giả Dạng truy đuổi tốc độ cao!`;
    } else if (cfg.hasDualMineBlind) {
      this.els.levelNote.innerHTML = `<span style="color:#ff8590;font-weight:600;">Cảnh báo Màn ${level} (Song Quái Hầm Mỏ):</span> Cả Bóng Đêm Hầm Mỏ VÀ Kẻ Mù Băng Gạc sẽ cùng săn lùng trong đường hầm chật hẹp!`;
    } else if (cfg.isFinalNight) {
      this.els.levelNote.innerHTML = `<span style="color:#ff6978;font-weight:700;">MÀN KẾT 50 — ĐÊM TẬN:</span> Khi đạt 50% tiến độ phong ấn, sương đỏ tối bao trùm cùng sự xuất hiện của Thực Thể Rừng Sương &amp; Bóng Đen Hành Lang!`;
    } else if (cfg.isBlackout) {
      this.els.levelNote.innerHTML = `<span style="color:#ff8590;font-weight:600;">Cảnh báo Màn ${level}:</span> Toàn khu vực mất điện hoàn toàn, thực thể cực kỳ hung hãn!`;
    } else if (cfg.monsterType === 'blind_bandaged') {
      this.els.levelNote.textContent = `${ch.name} — Kẻ Mù Băng Gạc không nhìn thấy nhưng cực nhạy âm thanh. Hãy bước khẽ hoặc đứng yên tắt đèn!`;
    } else if (cfg.monsterType === 'mimic') {
      this.els.levelNote.textContent = `${ch.name} — Kẻ Giả Dạng bắt chước tiếng gọi đồng đội nhưng KHÔNG BAO GIỜ có biểu tượng Ping [G]!`;
    } else if (cfg.monsterType === 'mine_stalker') {
      this.els.levelNote.textContent = `${ch.name} — Bóng Đêm Hầm Mỏ làm tắt đèn xung quanh và sẽ tăng tốc điên cuồng nếu bạn tách lẻ đi một mình!`;
    } else if (cfg.monsterType === 'mist_entity') {
      this.els.levelNote.textContent = `${ch.name} — Thực Thể Rừng Sương có thể dịch chuyển ngắn trong sương và gây nhiễu đèn pin khi lại gần!`;
    } else {
      this.els.levelNote.textContent = `${ch.name} — ${ch.subtitle}`;
    }
  }

  setSaveMessage(msg, isError = false) {
    this.els.saveMsg.textContent = msg;
    this.els.saveMsg.className = `status-msg ${msg ? (isError ? 'err' : 'ok') : ''}`;
  }

  setRoomMessage(msg, isError = false) {
    const target = this.roomState ? this.els.inRoomMsg : this.els.roomMsg;
    this.els.roomMsg.textContent = '';
    this.els.inRoomMsg.textContent = '';
    target.textContent = msg;
    target.className = `status-msg ${msg ? (isError ? 'err' : 'ok') : ''}`;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.els.muteBtn) {
      this.els.muteBtn.textContent = this.muted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật';
    }
  }

  show() {
    this.container.classList.remove('hidden');
  }

  hide() {
    this.container.classList.add('hidden');
  }
}
