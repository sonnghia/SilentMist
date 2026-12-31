// 2. In-Game HUD — Stamina, Battery, Coins, Hotbar, Objectives, Teammates, Prompts, Locker, Jumpscare, Pause, Game Over
import { CHARACTERS, MAX_REVIVES_PER_LEVEL } from '../engine/constants.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class HudUI {
  constructor(hudContainer, modalContainer, callbacks = {}) {
    this.hudRoot = hudContainer;
    this.modalRoot = modalContainer;
    this.cb = callbacks;
    this.muted = false;
    this.pauseVisible = false;
    this.gameOverVisible = false;
    this.bannerTimer = null;
    this.saveCode = 'SM-0000-0000';
    this._threatNodes = new Map();
    this._bloodRaf = null;
    this._bloodDrops = [];
    this._bloodActive = false;

    this._buildHUD();
    this._buildSystemModals();
  }

  _buildHUD() {
    this.hudRoot.innerHTML = `
      <!-- Atmospheric Overlays -->
      <div id="danger-overlay" class="hud-vignette-layer"></div>
      <div id="alarm-overlay" class="hud-vignette-layer"></div>
      <div id="doomsday-overlay" class="hud-vignette-layer"></div>
      <div id="exhausted-overlay" class="hud-vignette-layer"></div>
      <div id="locker-overlay" class="hidden">
        <div class="locker-banner">Đang ẩn nấp trong tủ sắt • Nhấn <span class="kbd">E</span> để bước ra</div>
      </div>
      <div id="jumpscare-overlay" class="hidden"></div>
      <canvas id="jumpscare-blood-canvas" class="hidden"></canvas>
      <div id="abduct-jumpscare-overlay" class="hidden"></div>
      <div id="abduct-fade-overlay" class="hidden"></div>
      <div id="abduct-daze-overlay" class="hidden"></div>

      <!-- Top-Left: Level & Objectives -->
      <div class="hud-top-left">
        <div class="hud-box">
          <div class="hud-level-title" id="hud-level-title">Màn 1 — Chương 1</div>
          <div class="hud-chapter-sub" id="hud-chapter-sub">Trường Học Bỏ Hoang</div>
          <div id="hud-blackout-tag" class="hud-blackout-tag hidden">⚠ MẤT ĐIỆN TOÀN KHU</div>
          <ul class="obj-list" id="hud-obj-list"></ul>
        </div>
      </div>

      <!-- Top-Right: Coins & Teammates -->
      <div class="hud-top-right">
        <div class="coins-pill">
          <span>🪙</span>
          <span id="hud-coins">0 Xu</span>
        </div>
        <div class="teammates-list" id="hud-teammates"></div>
      </div>

      <!-- Center: Crosshair, Threat Direction Ring, Interact Prompt, Revive Ring, Monster Stun -->
      <div class="threat-indicator-ring" id="threat-indicator-ring"></div>
      <div class="hud-crosshair" id="hud-crosshair"></div>
      <div class="interact-prompt hidden" id="hud-interact-prompt"></div>

      <div class="revive-ring-wrap hidden" id="hud-revive-wrap">
        <svg width="58" height="58" viewBox="0 0 58 58">
          <circle cx="29" cy="29" r="24" fill="rgba(6,10,16,0.75)" stroke="rgba(255,255,255,0.16)" stroke-width="5"></circle>
          <circle id="hud-revive-circle" cx="29" cy="29" r="24" fill="none" stroke="#58d68d" stroke-width="5"
            stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8"
            transform="rotate(-90 29 29)"></circle>
        </svg>
        <div class="revive-label" id="hud-revive-label">Đang cứu đồng đội...</div>
      </div>

      <div class="stun-meter-wrap hidden" id="hud-stun-wrap">
        <div class="stun-meter-label">
          <span>Chiếu sáng làm choáng</span>
          <span id="hud-stun-pct">0%</span>
        </div>
        <div class="stun-meter-track">
          <div class="stun-meter-fill" id="hud-stun-fill"></div>
        </div>
      </div>

      <!-- Bottom-Left: Stamina & Battery -->
      <div class="hud-bottom-left">
        <div class="meter-card">
          <div class="meter-header">
            <span id="hud-stamina-label">Thể lực (Shift)</span>
            <strong id="hud-stamina-val">100%</strong>
          </div>
          <div class="meter-track">
            <div class="meter-fill stamina" id="hud-stamina-fill"></div>
          </div>
        </div>

        <div class="meter-card flashlight-infinity-card">
          <div class="meter-header" style="margin-bottom:0;align-items:center;">
            <span id="hud-battery-label">🔦 Đèn pin [F]: BẬT</span>
            <strong id="hud-battery-val" class="infinity-badge" title="Pin không giới hạn">∞</strong>
          </div>
        </div>
      </div>

      <!-- Bottom-Right: Hotbar -->
      <div class="hud-bottom-right">
        <div class="hotbar-slot" id="hotbar-battery">
          <span class="kbd">1</span>
          <span>Hồi thể lực</span>
          <span class="hotbar-slot-count" id="hotbar-battery-cnt">x1</span>
        </div>
        <div class="hotbar-slot" id="hotbar-drink">
          <span class="kbd">2</span>
          <span>Tăng lực</span>
          <span class="hotbar-slot-count" id="hotbar-drink-cnt">x1</span>
        </div>
        <div class="hotbar-slot">
          <span class="kbd">J / Tab</span>
          <span>Sổ Manh Mối</span>
          <span class="hotbar-slot-count" id="hotbar-notes-cnt">0</span>
        </div>
        <div class="hotbar-slot">
          <span class="kbd">G</span>
          <span>Ping 3D</span>
          <span class="hotbar-slot-count" style="font-size:11px;color:var(--text-muted);">Đánh dấu</span>
        </div>
      </div>

      <!-- Banners & Toasts -->
      <div class="chapter-banner hidden" id="hud-chapter-banner">
        <h2 id="hud-banner-title"></h2>
        <p id="hud-banner-sub"></p>
      </div>

      <div class="state-banner hidden" id="hud-state-banner"></div>
      <div class="hud-toast-stack" id="hud-toast-stack"></div>
      <div id="hud-mimic-whisper-slot"></div>
      <div class="pointer-click-hint hidden" id="hud-pointer-hint">Nhấp chuột vào màn hình để khóa tâm ngắm • Nhấn ESC để mở menu tạm dừng</div>
    `;

    this.els = {
      dangerOverlay: this.hudRoot.querySelector('#danger-overlay'),
      alarmOverlay: this.hudRoot.querySelector('#alarm-overlay'),
      doomsdayOverlay: this.hudRoot.querySelector('#doomsday-overlay'),
      exhaustedOverlay: this.hudRoot.querySelector('#exhausted-overlay'),
      lockerOverlay: this.hudRoot.querySelector('#locker-overlay'),
      jumpscareOverlay: this.hudRoot.querySelector('#jumpscare-overlay'),
      bloodCanvas: this.hudRoot.querySelector('#jumpscare-blood-canvas'),
      abductJumpscareOverlay: this.hudRoot.querySelector('#abduct-jumpscare-overlay'),
      abductFadeOverlay: this.hudRoot.querySelector('#abduct-fade-overlay'),
      abductDazeOverlay: this.hudRoot.querySelector('#abduct-daze-overlay'),
      levelTitle: this.hudRoot.querySelector('#hud-level-title'),
      chapterSub: this.hudRoot.querySelector('#hud-chapter-sub'),
      blackoutTag: this.hudRoot.querySelector('#hud-blackout-tag'),
      objList: this.hudRoot.querySelector('#hud-obj-list'),
      coins: this.hudRoot.querySelector('#hud-coins'),
      teammates: this.hudRoot.querySelector('#hud-teammates'),
      crosshair: this.hudRoot.querySelector('#hud-crosshair'),
      threatRing: this.hudRoot.querySelector('#threat-indicator-ring'),
      interactPrompt: this.hudRoot.querySelector('#hud-interact-prompt'),
      reviveWrap: this.hudRoot.querySelector('#hud-revive-wrap'),
      reviveCircle: this.hudRoot.querySelector('#hud-revive-circle'),
      reviveLabel: this.hudRoot.querySelector('#hud-revive-label'),
      stunWrap: this.hudRoot.querySelector('#hud-stun-wrap'),
      stunPct: this.hudRoot.querySelector('#hud-stun-pct'),
      stunFill: this.hudRoot.querySelector('#hud-stun-fill'),
      staminaLabel: this.hudRoot.querySelector('#hud-stamina-label'),
      staminaVal: this.hudRoot.querySelector('#hud-stamina-val'),
      staminaFill: this.hudRoot.querySelector('#hud-stamina-fill'),
      batteryLabel: this.hudRoot.querySelector('#hud-battery-label'),
      batteryVal: this.hudRoot.querySelector('#hud-battery-val'),
      batterySlot: this.hudRoot.querySelector('#hotbar-battery'),
      batteryCnt: this.hudRoot.querySelector('#hotbar-battery-cnt'),
      drinkSlot: this.hudRoot.querySelector('#hotbar-drink'),
      drinkCnt: this.hudRoot.querySelector('#hotbar-drink-cnt'),
      notesCnt: this.hudRoot.querySelector('#hotbar-notes-cnt'),
      chapterBanner: this.hudRoot.querySelector('#hud-chapter-banner'),
      bannerTitle: this.hudRoot.querySelector('#hud-banner-title'),
      bannerSub: this.hudRoot.querySelector('#hud-banner-sub'),
      stateBanner: this.hudRoot.querySelector('#hud-state-banner'),
      toastStack: this.hudRoot.querySelector('#hud-toast-stack'),
      mimicWhisperSlot: this.hudRoot.querySelector('#hud-mimic-whisper-slot'),
      pointerHint: this.hudRoot.querySelector('#hud-pointer-hint'),
    };
  }

  _buildSystemModals() {
    this.pauseBackdrop = document.createElement('div');
    this.pauseBackdrop.className = 'modal-backdrop hidden';
    this.pauseBackdrop.id = 'pause-modal';
    this.pauseBackdrop.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Tạm Dừng — Silent Mist</div>
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">
          Trò chơi trực tuyến vẫn đang tiếp diễn. Hãy cẩn thận bóng tối sau lưng bạn!
        </div>
        <div class="save-code-box" style="margin-bottom:12px;">
          <div>
            <div style="font-size:10px;color:var(--text-muted);">MÃ LƯU HIỆN TẠI</div>
            <div class="save-code-value" id="pause-save-code" style="font-size:14px;">SM-0000-0000</div>
          </div>
          <button type="button" class="btn btn-sm" id="pause-copy-save-btn">Sao chép</button>
        </div>
        <div id="pause-controls-panel" class="hidden" style="margin-bottom:12px;padding:10px;border-radius:6px;background:rgba(15,22,32,0.8);border:1px solid var(--border-subtle);">
          <div class="controls-grid">
            <div class="ctrl-item"><span class="kbd">WASD</span> <span>Di chuyển</span></div>
            <div class="ctrl-item"><span class="kbd">Shift</span> <span>Chạy nhanh</span></div>
            <div class="ctrl-item"><span class="kbd">F</span> <span>Bật/tắt đèn pin</span></div>
            <div class="ctrl-item"><span class="kbd">E</span> <span>Tương tác / Tủ sắt</span></div>
            <div class="ctrl-item"><span class="kbd">Giữ E</span> <span>Cứu đồng đội (3s)</span></div>
            <div class="ctrl-item"><span class="kbd">G</span> <span>Ping 3D</span></div>
            <div class="ctrl-item"><span class="kbd">1 / 2</span> <span>Pin / Tăng lực</span></div>
            <div class="ctrl-item"><span class="kbd">Tab / J</span> <span>Nhật ký</span></div>
            <div class="ctrl-item"><span class="kbd">Enter</span> <span>Chat đồng đội</span></div>
            <div class="ctrl-item"><span class="kbd">ESC</span> <span>Menu tạm dừng</span></div>
          </div>
        </div>
        <div class="pause-actions">
          <button type="button" class="btn btn-primary btn-lg" id="pause-resume-btn">Tiếp Tục Chơi</button>
          <button type="button" class="btn" id="pause-controls-btn">Xem Hướng Dẫn Điều Khiển</button>
          <button type="button" class="btn" id="pause-mute-btn">🔊 Âm Thanh: Bật</button>
          <button type="button" class="btn btn-danger" id="pause-leave-btn">Rời Phòng &amp; Về Sảnh Chờ</button>
        </div>
      </div>
    `;

    this.gameOverBackdrop = document.createElement('div');
    this.gameOverBackdrop.className = 'modal-backdrop hidden';
    this.gameOverBackdrop.id = 'gameover-modal';
    this.gameOverBackdrop.innerHTML = `
      <div class="modal-card">
        <div class="gameover-title">CẢ NHÓM ĐÃ GỤC NGÃ</div>
        <div class="gameover-sub" id="gameover-reason">Bóng tối trong sương mù đã nuốt chửng mọi hy vọng...</div>
        <div class="gameover-stats">
          <div class="stat-chip">
            <div class="stat-chip-label">Màn chơi</div>
            <div class="stat-chip-val" id="gameover-level">Màn 1</div>
          </div>
          <div class="stat-chip">
            <div class="stat-chip-label">Câu đố đã giải</div>
            <div class="stat-chip-val" id="gameover-puzzles">0/3</div>
          </div>
          <div class="stat-chip">
            <div class="stat-chip-label">Xu hiện có</div>
            <div class="stat-chip-val" id="gameover-coins" style="color:#f6c86e;">0 Xu</div>
          </div>
        </div>
        <div class="gameover-actions">
          <button type="button" class="btn btn-primary btn-lg" id="gameover-retry-btn">Chơi lại màn này</button>
          <button type="button" class="btn btn-ghost" id="gameover-lobby-btn">Về Sảnh Chờ</button>
        </div>
      </div>
    `;

    this.modalRoot.appendChild(this.pauseBackdrop);
    this.modalRoot.appendChild(this.gameOverBackdrop);

    this.pauseEls = {
      saveCode: this.pauseBackdrop.querySelector('#pause-save-code'),
      copySaveBtn: this.pauseBackdrop.querySelector('#pause-copy-save-btn'),
      controlsPanel: this.pauseBackdrop.querySelector('#pause-controls-panel'),
      resumeBtn: this.pauseBackdrop.querySelector('#pause-resume-btn'),
      controlsBtn: this.pauseBackdrop.querySelector('#pause-controls-btn'),
      muteBtn: this.pauseBackdrop.querySelector('#pause-mute-btn'),
      leaveBtn: this.pauseBackdrop.querySelector('#pause-leave-btn'),
    };

    this.gameOverEls = {
      reason: this.gameOverBackdrop.querySelector('#gameover-reason'),
      level: this.gameOverBackdrop.querySelector('#gameover-level'),
      puzzles: this.gameOverBackdrop.querySelector('#gameover-puzzles'),
      coins: this.gameOverBackdrop.querySelector('#gameover-coins'),
      retryBtn: this.gameOverBackdrop.querySelector('#gameover-retry-btn'),
      lobbyBtn: this.gameOverBackdrop.querySelector('#gameover-lobby-btn'),
    };

    this.pauseEls.resumeBtn.addEventListener('click', () => {
      this.hidePauseMenu();
      if (this.cb.onResume) this.cb.onResume();
    });

    this.pauseEls.controlsBtn.addEventListener('click', () => {
      this.pauseEls.controlsPanel.classList.toggle('hidden');
    });

    this.pauseEls.muteBtn.addEventListener('click', () => {
      this.muted = !this.muted;
      this.setMuted(this.muted);
      if (this.cb.onToggleMute) this.cb.onToggleMute(this.muted);
    });

    this.pauseEls.copySaveBtn.addEventListener('click', () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(this.saveCode).catch(() => {});
      }
      this.pauseEls.copySaveBtn.textContent = 'Đã chép!';
      setTimeout(() => {
        this.pauseEls.copySaveBtn.textContent = 'Sao chép';
      }, 1400);
    });

    this.pauseEls.leaveBtn.addEventListener('click', () => {
      this.hidePauseMenu();
      if (this.cb.onLeaveRoom) this.cb.onLeaveRoom();
    });

    this.gameOverEls.retryBtn.addEventListener('click', () => {
      if (this.cb.onRetryLevel) this.cb.onRetryLevel();
    });

    this.gameOverEls.lobbyBtn.addEventListener('click', () => {
      this.hideGameOver();
      if (this.cb.onBackToLobby) this.cb.onBackToLobby();
    });
  }

  show() {
    this.hudRoot.classList.remove('hidden');
  }

  hide() {
    this.hudRoot.classList.add('hidden');
    this.hidePauseMenu();
    this.hideGameOver();
    this.setLockerMode(false);
    this.setJumpscareActive(false);
    this.setDoomsdayActive(false);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.pauseEls?.muteBtn) {
      this.pauseEls.muteBtn.textContent = this.muted ? '🔇 Âm Thanh: Tắt' : '🔊 Âm Thanh: Bật';
    }
  }

  setSaveCode(code) {
    this.saveCode = code || 'SM-0000-0000';
    if (this.pauseEls?.saveCode) {
      this.pauseEls.saveCode.textContent = this.saveCode;
    }
  }

  setLevelInfo(levelConfig, chapterIntro) {
    const ch = levelConfig.chapterInfo;
    this.els.levelTitle.textContent = `Màn ${levelConfig.level} — ${ch.name}`;
    this.els.chapterSub.textContent = ch.shortName;
    this.els.chapterBanner.classList.remove('doomsday');
    this.setDoomsdayActive(false);

    if (levelConfig.hasHospitalAlarm) {
      this.els.blackoutTag.textContent = '🚨 BÁO ĐỘNG BỆNH VIỆN';
      this.els.blackoutTag.classList.remove('hidden');
    } else if (levelConfig.hasTrailingBlackout) {
      this.els.blackoutTag.textContent = '⚡ RƯỢT ĐUỔI TẮT ĐÈN';
      this.els.blackoutTag.classList.remove('hidden');
    } else if (levelConfig.hasDualMineBlind) {
      this.els.blackoutTag.textContent = '⚠ SONG QUÁI HẦM MỎ';
      this.els.blackoutTag.classList.remove('hidden');
    } else if (levelConfig.isFinalNight) {
      this.els.blackoutTag.textContent = '☠️ MÀN KẾT: ĐÊM TẬN';
      this.els.blackoutTag.classList.remove('hidden');
    } else if (levelConfig.isBlackout) {
      this.els.blackoutTag.textContent = '⚠ MẤT ĐIỆN TOÀN KHU';
      this.els.blackoutTag.classList.remove('hidden');
    } else {
      this.els.blackoutTag.classList.add('hidden');
    }

    // Intro Banner
    const title = chapterIntro?.title || `Màn ${levelConfig.level}: ${ch.name}`;
    let sub = chapterIntro?.objectiveSummary || ch.subtitle;
    if (levelConfig.hasHospitalAlarm) {
      sub = `🚨 BÁO ĐỘNG BỆNH VIỆN HÚ VANG! Kẻ Mù Băng Gạc sẽ lao tới liên tục — giữ im lặng tối đa và mở Thang Máy Thoát Lên Mặt Đất!`;
    } else if (levelConfig.hasTrailingBlackout) {
      sub = `⚡ RƯỢT ĐUỔI TỐC ĐỘ CAO! Đèn hành lang sẽ tắt dần ngay sau lưng bạn — thoát nhanh xuống Lối Hầm Ngầm Sang Chương 4!`;
    } else if (levelConfig.hasDualMineBlind) {
      sub = `⚠ SONG QUÁI MÀN 40! Bóng Đêm Hầm Mỏ & Kẻ Mù Băng Gạc cùng xuất hiện — đừng tách lẻ đi một mình và giữ im lặng khi cần!`;
    } else if (levelConfig.isFinalNight) {
      sub = `☠️ MÀN KẾT 50 — ĐÊM TẬN! Thu thập Cổ Vật và hoàn thành các phong ấn để mở Cánh Cổng Chính giải cứu Nam!`;
    } else if (levelConfig.isBlackout) {
      sub = `⚠ CẢNH BÁO MẤT ĐIỆN TOÀN KHU! Đèn hành lang đã tắt hoàn toàn — hãy giữ pin cẩn thận và sống sót! ${chapterIntro?.objectiveSummary || ''}`;
    } else if (levelConfig.monsterType === 'blind_bandaged') {
      sub = `Mẹo sinh tồn: Kẻ Mù Băng Gạc không nhìn thấy và miễn nhiễm đèn pin, nhưng cực nhạy tiếng động. Đứng yên + tắt đèn để ẩn thân im lặng!`;
    } else if (levelConfig.monsterType === 'mimic') {
      sub = `Mẹo sinh tồn: Kẻ Giả Dạng bắt chước tiếng bước chân và giọng gọi đồng đội, nhưng KHÔNG BAO GIỜ có biểu tượng Ping [G] hay đèn pin!`;
    } else if (levelConfig.monsterType === 'mine_stalker') {
      sub = `Mẹo sinh tồn: Bóng Đêm Hầm Mỏ làm tắt đèn xung quanh và sẽ tăng tốc điên cuồng nếu bạn tách lẻ đi một mình! Kích hoạt Trạm Phát Điện theo đúng thứ tự #1 → #2 → #3.`;
    } else if (levelConfig.monsterType === 'mist_entity') {
      sub = `Mẹo sinh tồn: Thực Thể Rừng Sương lơ lửng trong sương, có thể dịch chuyển ngắn khi bạn quay lưng và làm nhiễu đèn pin khi lại gần!`;
    }

    this.els.bannerTitle.textContent = title;
    this.els.bannerSub.textContent = sub;
    this.els.chapterBanner.classList.remove('hidden');
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.els.chapterBanner.classList.add('hidden');
    }, 6800);
  }

  setDoomsdayActive(active, message = '') {
    if (this.els.doomsdayOverlay) {
      this.els.doomsdayOverlay.classList.toggle('active', Boolean(active));
    }
    if (active) {
      this.els.blackoutTag.textContent = '☠️ ĐÊM TẬN — SƯƠNG ĐỎ';
      this.els.blackoutTag.classList.remove('hidden');
      this.els.chapterBanner.classList.add('doomsday');
      this.els.bannerTitle.textContent = '☠️ ĐÊM TẬN ĐÃ BẮT ĐẦU';
      this.els.bannerSub.textContent =
        message ||
        'Sương đỏ nuốt chửng khu rừng! Bóng Đen Hành Lang đã trỗi dậy cùng Thực Thể Rừng Sương — mở Cánh Cổng Chính ngay lập tức!';
      this.els.chapterBanner.classList.remove('hidden');
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        this.els.chapterBanner.classList.add('hidden');
      }, 6500);
    } else if (this.els.chapterBanner) {
      this.els.chapterBanner.classList.remove('doomsday');
    }
  }

  updateObjectives(puzzles = [], exitUnlocked = false, exitLabel = 'Cửa Thoát Hiểm') {
    const items = [];
    for (const p of puzzles) {
      const done = Boolean(p.solved);
      let extra = '';
      if (!done && p.type === 'fuse' && p.data) {
        extra = ` (${p.data.installedCount || 0}/${p.data.requiredCount || 2})`;
      } else if (!done && p.type === 'symbols' && p.data) {
        const cur = p.data.currentProgress?.length || 0;
        const tot = p.data.sequence?.length || 3;
        extra = ` (${cur}/${tot})`;
      } else if (!done && p.type === 'steam_valves' && p.data) {
        const closed = p.data.closedCount || 0;
        const req = p.data.requiredCount || p.data.valves?.length || 3;
        extra = ` (${closed}/${req})`;
      } else if (!done && p.type === 'color_breaker' && p.data) {
        const cur = p.data.currentProgress?.length || 0;
        const tot = p.data.sequence?.length || 4;
        extra = ` (${cur}/${tot})`;
      } else if (!done && p.type === 'backup_generators' && p.data) {
        const act = p.data.activatedCount || 0;
        const req = p.data.requiredCount || p.data.generators?.length || 3;
        extra = ` (${act}/${req})`;
      } else if (!done && p.type === 'relic_altar' && p.data) {
        const placed = p.data.placedCount || 0;
        const req = p.data.requiredCount || p.data.slots?.length || 3;
        extra = ` (${placed}/${req})`;
      }
      items.push(`
        <li class="obj-item ${done ? 'done' : ''}">
          <span class="obj-check">${done ? '☑' : '☐'}</span>
          <span>${escapeHtml(p.title || 'Giải mã cơ chế')}${escapeHtml(extra)}</span>
        </li>
      `);
    }

    items.push(`
      <li class="obj-item ${exitUnlocked ? 'exit-ready' : ''}">
        <span class="obj-check">${exitUnlocked ? '🚪' : '🔒'}</span>
        <span>${exitUnlocked ? `Đến ${escapeHtml(exitLabel)} (ĐÃ MỞ!)` : `Mở khóa ${escapeHtml(exitLabel)}`}</span>
      </li>
    `);

    this.els.objList.innerHTML = items.join('');
  }

  updateVitals({ stamina, maxStamina, exhausted, speedBoostSec, battery, flashlightOn, coins, batteries, energyDrinks, notesCount }) {
    const stamPct = Math.max(0, Math.min(100, Math.round((stamina / Math.max(1, maxStamina)) * 100)));
    this.els.staminaVal.textContent = `${stamPct}%`;
    this.els.staminaFill.style.width = `${stamPct}%`;

    this.els.staminaFill.classList.toggle('exhausted', Boolean(exhausted));
    this.els.staminaFill.classList.toggle('boosted', speedBoostSec > 0);
    this.els.exhaustedOverlay.classList.toggle('active', Boolean(exhausted));

    if (speedBoostSec > 0) {
      this.els.staminaLabel.textContent = `Tăng tốc (${speedBoostSec.toFixed(1)}s)`;
    } else if (exhausted) {
      this.els.staminaLabel.textContent = 'Kiệt sức — Đang thở dốc!';
    } else {
      this.els.staminaLabel.textContent = 'Thể lực (Shift)';
    }

    this.els.batteryVal.textContent = '∞';
    this.els.batteryVal.classList.toggle('is-off', !flashlightOn);
    this.els.batteryLabel.textContent = `🔦 Đèn pin [F]: ${flashlightOn ? 'BẬT' : 'TẮT'}`;

    if (typeof coins === 'number') {
      this.els.coins.textContent = `${coins} Xu`;
    }
    if (typeof batteries === 'number') {
      this.els.batteryCnt.textContent = `x${batteries}`;
      this.els.batterySlot.classList.toggle('has-item', batteries > 0);
    }
    if (typeof energyDrinks === 'number') {
      this.els.drinkCnt.textContent = `x${energyDrinks}`;
      this.els.drinkSlot.classList.toggle('has-item', energyDrinks > 0);
    }
    if (typeof notesCount === 'number') {
      this.els.notesCnt.textContent = String(notesCount);
    }
  }

  updateTeammates(players = [], myId = null) {
    const html = [];
    for (const p of players) {
      const ch = CHARACTERS[p.characterId] || CHARACTERS.minh;
      const revivesLeft = Math.max(0, MAX_REVIVES_PER_LEVEL - (p.revivesUsed || 0));
      let statusLabel = 'Còn sống';
      let statusClass = 'status-alive';
      let cardClass = '';
      if (p.state === 'hiding') {
        statusLabel = 'Ẩn nấp';
        statusClass = 'status-hiding';
      } else if (p.state === 'downed') {
        statusLabel = 'Gục ngã — Cần cứu!';
        statusClass = 'status-downed';
        cardClass = 'downed';
      } else if (p.state === 'dead') {
        statusLabel = 'Đã tử nạn';
        statusClass = 'status-dead';
        cardClass = 'dead';
      }

      html.push(`
        <div class="teammate-card ${cardClass}" style="border-left-color:${ch.accentColor};">
          <div>
            <div class="teammate-name">${escapeHtml(p.name)}${p.id === myId ? ' (Bạn)' : ''}</div>
            <div class="teammate-meta">${escapeHtml(ch.name)} • Lượt cứu: ${revivesLeft}/${MAX_REVIVES_PER_LEVEL}</div>
          </div>
          <div class="teammate-status ${statusClass}">${statusLabel}</div>
        </div>
      `);
    }
    this.els.teammates.innerHTML = html.join('');
  }

  setInteractPrompt(text) {
    if (text) {
      this.els.interactPrompt.textContent = text;
      this.els.interactPrompt.classList.remove('hidden');
      this.els.crosshair.classList.add('active');
    } else {
      this.els.interactPrompt.classList.add('hidden');
      this.els.crosshair.classList.remove('active');
    }
  }

  setReviveProgress(ratio, targetName = '') {
    if (ratio > 0 && ratio < 1.05) {
      const clamped = Math.max(0, Math.min(1, ratio));
      const circumference = 150.8;
      this.els.reviveCircle.style.strokeDashoffset = String(circumference * (1 - clamped));
      this.els.reviveLabel.textContent = targetName
        ? `Đang cứu ${targetName}... ${Math.round(clamped * 100)}%`
        : `Đang cứu đồng đội... ${Math.round(clamped * 100)}%`;
      this.els.reviveWrap.classList.remove('hidden');
    } else {
      this.els.reviveWrap.classList.add('hidden');
    }
  }

  setStunProgress(ratio) {
    if (ratio > 0.02) {
      const pct = Math.min(100, Math.round(ratio * 100));
      this.els.stunPct.textContent = `${pct}%`;
      this.els.stunFill.style.width = `${pct}%`;
      this.els.stunWrap.classList.remove('hidden');
    } else {
      this.els.stunWrap.classList.add('hidden');
    }
  }

  setDangerIntensity(intensity) {
    const clamped = Math.max(0, Math.min(1, intensity));
    this.els.dangerOverlay.style.opacity = clamped.toFixed(3);
  }

  triggerHospitalAlarmPulse() {
    if (!this.els.alarmOverlay) return;
    this.els.alarmOverlay.classList.remove('pulsing');
    // Force reflow so animation restarts cleanly on every siren pulse
    void this.els.alarmOverlay.offsetWidth;
    this.els.alarmOverlay.classList.add('pulsing');
  }

  showMimicWhisper(text, directionLabel = '') {
    if (!this.els.mimicWhisperSlot || !text) return;
    this.els.mimicWhisperSlot.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'mimic-whisper';
    const dirPart = directionLabel ? ` (${directionLabel})` : '';
    // Strictly NO Ping [G] icon — faint eerie whisper only
    el.textContent = `“${text}”${dirPart}`;
    this.els.mimicWhisperSlot.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3500);
  }

  setLockerMode(inLocker) {
    this.els.lockerOverlay.classList.toggle('hidden', !inLocker);
  }

  setJumpscareActive(active) {
    const on = Boolean(active);
    this.els.jumpscareOverlay.classList.toggle('hidden', !on);
    this.els.jumpscareOverlay.classList.toggle('active', on);
    const canvasWrap = document.getElementById('game-canvas-container');
    if (canvasWrap) {
      canvasWrap.classList.toggle('jumpscare-shake', on);
      canvasWrap.classList.toggle('jumpscare-chromatic', on);
    }
    if (on) {
      this._startBloodCanvas('lethal');
    } else {
      this._stopBloodCanvas();
    }
  }

  setPlayerStateBanner(state, spectatingName = '') {
    if (state === 'downed') {
      this.els.stateBanner.textContent = 'BẠN ĐÃ BỊ HẠ GỤC! Đang chờ đồng đội đến giữ [E] 2 giây để hồi sinh...';
      this.els.stateBanner.classList.remove('hidden');
    } else if (state === 'dead') {
      const namePart = spectatingName ? ` — Đang quan sát: ${spectatingName} (Nhấn Space để đổi người)` : ' — Đang quan sát trận đấu';
      this.els.stateBanner.textContent = `BẠN ĐÃ TỬ NẠN${namePart}`;
      this.els.stateBanner.classList.remove('hidden');
    } else {
      this.els.stateBanner.classList.add('hidden');
    }
  }

  setPointerHintVisible(visible) {
    this.els.pointerHint.classList.toggle('hidden', !visible);
  }

  showToast(message, variant = 'info') {
    const el = document.createElement('div');
    el.className = `hud-toast${variant === 'warn' ? ' warn' : variant === 'danger' ? ' danger' : ''}`;
    el.textContent = message;
    this.els.toastStack.appendChild(el);
    while (this.els.toastStack.children.length > 4) {
      this.els.toastStack.removeChild(this.els.toastStack.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  showPauseMenu() {
    if (this.gameOverVisible) return;
    this.pauseVisible = true;
    this.pauseBackdrop.classList.remove('hidden');
  }

  hidePauseMenu() {
    this.pauseVisible = false;
    this.pauseBackdrop.classList.add('hidden');
  }

  showGameOver({ level, solvedCount, totalPuzzles, coins, isHost, reason }) {
    this.hidePauseMenu();
    this.gameOverVisible = true;
    this.gameOverEls.reason.textContent = reason || 'Bóng tối trong sương mù đã nuốt chửng cả nhóm...';
    this.gameOverEls.level.textContent = `Màn ${level || 1}`;
    this.gameOverEls.puzzles.textContent = `${solvedCount || 0}/${totalPuzzles || 3}`;
    this.gameOverEls.coins.textContent = `${coins || 0} Xu`;
    this.gameOverEls.retryBtn.disabled = !isHost;
    this.gameOverEls.retryBtn.textContent = isHost ? 'Chơi lại màn này' : 'Đang chờ chủ phòng chơi lại...';
    this.gameOverBackdrop.classList.remove('hidden');
  }

  hideGameOver() {
    this.gameOverVisible = false;
    this.gameOverBackdrop.classList.add('hidden');
  }

  /**
   * Renders 0..N rotating red directional threat arcs around the center crosshair.
   * Supports multiple simultaneous monsters (e.g. Màn 40 dual, Màn 50 Đêm Tận).
   */
  updateThreatIndicators(threats = [], hidden = false) {
    const ring = this.els.threatRing;
    if (!ring) return;

    if (hidden || !Array.isArray(threats) || threats.length === 0) {
      for (const node of this._threatNodes.values()) {
        node.style.opacity = '0';
      }
      return;
    }

    const nowSec = performance.now() * 0.001;
    const seen = new Set();

    for (const t of threats) {
      const id = String(t.id || 'primary');
      if (t.variant === 'snatcher') continue; // Never show directional indicator for teleporting monsters
      seen.add(id);

      let wrap = this._threatNodes.get(id);
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'threat-arc-wrap';
        wrap.innerHTML = `
          <svg class="threat-arc-svg" viewBox="0 0 210 210">
            <path class="threat-arc-outer" d="M 60 27 A 90 90 0 0 1 150 27" fill="none" stroke="rgba(255,40,56,0.95)" stroke-width="6.5" stroke-linecap="round" />
            <path class="threat-arc-inner" d="M 73 36 A 78 78 0 0 1 137 36" fill="none" stroke="rgba(255,150,158,0.65)" stroke-width="2.5" stroke-linecap="round" />
            <polygon class="threat-chevron" points="105,6 114,20 96,20" fill="#ff2a3c" />
          </svg>
        `;
        ring.appendChild(wrap);
        this._threatNodes.set(id, wrap);
      }

      const intensity = Math.max(0.15, Math.min(1, Number(t.intensity) || 0.3));
      const chasing = Boolean(t.chasing);
      const pulseFreq = chasing || t.enraged ? 9.5 + intensity * 7.5 : 3.2 + intensity * 4.5;
      const pulse = 0.72 + 0.28 * Math.sin(nowSec * pulseFreq);
      const finalOpacity = Math.max(0.12, Math.min(1, intensity * pulse));
      const scale = 0.96 + (chasing ? 0.08 : 0.04) * intensity * pulse;

      wrap.classList.toggle('is-chasing', chasing || Boolean(t.enraged));
      wrap.style.opacity = finalOpacity.toFixed(3);
      wrap.style.transform = `rotate(${t.angleDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
    }

    for (const [id, node] of this._threatNodes.entries()) {
      if (!seen.has(id)) {
        node.style.opacity = '0';
      }
    }
  }

  /**
   * Controls Kẻ Kéo Bóng (Snatcher) non-lethal abduction visual overlays:
   * 'jumpscare' (blood + strobe + chromatic) | 'fade' (0.5s dark transition) | 'daze' (2s blurred purple edges) | 'none'
   */
  setAbductionVisual(phase, dazeOpacity = 1) {
    const isJS = phase === 'jumpscare';
    this.els.abductJumpscareOverlay.classList.toggle('hidden', !isJS);
    this.els.abductFadeOverlay.classList.toggle('hidden', phase !== 'fade');
    this.els.abductDazeOverlay.classList.toggle('hidden', phase !== 'daze');
    if (phase === 'daze') {
      this.els.abductDazeOverlay.style.opacity = String(Math.max(0, Math.min(1, dazeOpacity)));
    }
    const canvasWrap = document.getElementById('game-canvas-container');
    if (canvasWrap) {
      canvasWrap.classList.toggle('jumpscare-shake', isJS);
      canvasWrap.classList.toggle('jumpscare-chromatic', isJS);
    }
    if (isJS) {
      this._startBloodCanvas('snatcher');
    } else if (!this.els.jumpscareOverlay.classList.contains('active')) {
      this._stopBloodCanvas();
    }
  }

  /**
   * Renders procedural blood splatters, dripping crimson trails & heavy horror grain on 2D canvas.
   */
  _startBloodCanvas(mode = 'lethal') {
    try {
      const canvas = this.els.bloodCanvas;
      if (!canvas) return;
      this._stopBloodCanvas();

      const w = (canvas.width = Math.max(320, Math.floor(window.innerWidth * 0.75)));
      const h = (canvas.height = Math.max(240, Math.floor(window.innerHeight * 0.75)));
      canvas.classList.remove('hidden');
      this._bloodActive = true;

      // Seed fresh crimson & dark blood splatters + downward drips
      const splatters = [];
      const count = 24;
      for (let i = 0; i < count; i++) {
        // Bias toward edges & upper screen so monster face in center stays terrifyingly visible
        const edgeBias = i < 18;
        let x = Math.random() * w;
        let y = Math.random() * h;
        if (edgeBias) {
          const side = i % 4;
          if (side === 0) y = Math.random() * h * 0.28;
          else if (side === 1) y = h * (0.72 + Math.random() * 0.28);
          else if (side === 2) x = Math.random() * w * 0.26;
          else x = w * (0.74 + Math.random() * 0.26);
        }
        const r = 10 + Math.random() * 34;
        const dark = Math.random() < 0.45;
        const droplets = [];
        const dCount = 4 + Math.floor(Math.random() * 6);
        for (let j = 0; j < dCount; j++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = r * (0.7 + Math.random() * 1.45);
          droplets.push({
            dx: Math.cos(ang) * dist,
            dy: Math.sin(ang) * dist,
            dr: 2 + Math.random() * 6.5,
          });
        }
        splatters.push({
          x,
          y,
          r,
          dripLen: 0,
          maxDrip: 35 + Math.random() * 150,
          dripSpeed: 65 + Math.random() * 165,
          dripWidth: 2.2 + Math.random() * 4.8,
          color: dark
            ? 'rgba(82, 4, 10, 0.88)'
            : mode === 'snatcher' && i % 3 === 0
              ? 'rgba(130, 8, 52, 0.82)'
              : 'rgba(178, 12, 22, 0.86)',
          droplets,
        });
      }
      this._bloodDrops = splatters;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let lastTs = performance.now();
      const render = (now) => {
        if (!this._bloodActive) return;
        const dt = Math.min(0.06, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;

        ctx.clearRect(0, 0, w, h);

        // Draw blood splatters & flowing downward drips
        for (let i = 0; i < this._bloodDrops.length; i++) {
          const s = this._bloodDrops[i];
          s.dripLen = Math.min(s.maxDrip, s.dripLen + s.dripSpeed * dt);

          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y, s.r, s.r * 0.82, (i * 0.7) % Math.PI, 0, Math.PI * 2);
          ctx.fill();

          // Satellite splatter droplets
          for (let j = 0; j < s.droplets.length; j++) {
            const d = s.droplets[j];
            ctx.beginPath();
            ctx.arc(s.x + d.dx, s.y + d.dy, d.dr, 0, Math.PI * 2);
            ctx.fill();
          }

          // Flowing blood drip streak
          if (s.dripLen > 2) {
            ctx.beginPath();
            ctx.moveTo(s.x - s.dripWidth * 0.5, s.y);
            ctx.lineTo(s.x + s.dripWidth * 0.5, s.y);
            ctx.lineTo(s.x + s.dripWidth * 0.25, s.y + s.dripLen);
            ctx.arc(s.x, s.y + s.dripLen, s.dripWidth * 0.42, 0, Math.PI);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Heavy horror static grain / scanline flash
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (let g = 0; g < 110; g++) {
          ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1.5);
        }
        if (Math.random() < 0.35) {
          ctx.fillStyle = 'rgba(220, 12, 24, 0.14)';
          ctx.fillRect(0, Math.random() * h, w, 3 + Math.random() * 14);
        }

        this._bloodRaf = requestAnimationFrame(render);
      };

      this._bloodRaf = requestAnimationFrame(render);
    } catch (err) {
      console.warn('[Silent Mist HUD] Lỗi _startBloodCanvas:', err);
    }
  }

  _stopBloodCanvas() {
    this._bloodActive = false;
    if (this._bloodRaf) {
      cancelAnimationFrame(this._bloodRaf);
      this._bloodRaf = null;
    }
    try {
      const canvas = this.els?.bloodCanvas;
      if (canvas) {
        canvas.classList.add('hidden');
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } catch {
      // ignore
    }
  }
}
