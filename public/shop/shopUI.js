// Atmospheric Vietnamese Intermission Shop UI between levels
import {
  CHARACTERS,
  MAX_LEVELS,
  SHOP_ITEMS,
  getChapterForLevel,
  getFlashlightStats,
  getLevelConfig,
  getStaminaStats,
  getUpgradePrice,
} from '../engine/constants.js';
import { encodeSaveCode, saveLocalProgress } from './saveSystem.js';

const STYLE_ELEMENT_ID = 'silent-mist-shop-ui-styles';

function injectShopStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    #shop-overlay.sm-shop-root {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background:
        radial-gradient(circle at 20% 15%, rgba(46, 68, 86, 0.22), transparent 52%),
        radial-gradient(circle at 80% 85%, rgba(122, 26, 36, 0.22), transparent 50%),
        rgba(5, 7, 11, 0.92);
      backdrop-filter: blur(8px);
      color: #e6ebf2;
      font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
      overflow-y: auto;
      box-sizing: border-box;
    }

    #shop-overlay.sm-shop-root.sm-shop-visible {
      display: flex;
    }

    .sm-shop-panel {
      width: min(1040px, 100%);
      max-height: calc(100vh - 36px);
      overflow-y: auto;
      background: linear-gradient(180deg, rgba(16, 20, 28, 0.96), rgba(10, 12, 18, 0.98));
      border: 1px solid rgba(138, 162, 188, 0.22);
      border-radius: 14px;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      padding: 24px 28px;
      box-sizing: border-box;
    }

    .sm-shop-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    .sm-shop-badge {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(74, 212, 152, 0.14);
      border: 1px solid rgba(74, 212, 152, 0.38);
      color: #7df2be;
      margin-bottom: 8px;
    }

    .sm-shop-badge.is-campaign {
      background: rgba(242, 193, 78, 0.16);
      border-color: rgba(242, 193, 78, 0.45);
      color: #ffd97d;
    }

    .sm-shop-title {
      margin: 0;
      font-size: 26px;
      font-weight: 700;
      letter-spacing: 0.03em;
      color: #f3f6fb;
    }

    .sm-shop-subtitle {
      margin: 4px 0 0;
      font-size: 13px;
      color: #93a1b5;
    }

    .sm-shop-wallet {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 6px;
      background: rgba(242, 193, 78, 0.08);
      border: 1px solid rgba(242, 193, 78, 0.28);
      border-radius: 10px;
      padding: 10px 16px;
      min-width: 195px;
    }

    .sm-shop-wallet-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: #d6c38d;
    }

    .sm-shop-wallet-value {
      font-size: 26px;
      font-weight: 800;
      color: #ffd666;
      line-height: 1.1;
    }

    .sm-shop-reward {
      font-size: 12px;
      color: #7df2be;
      font-weight: 600;
    }

    .sm-shop-savebar {
      margin-top: 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(138, 162, 188, 0.16);
    }

    .sm-shop-saveinfo {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .sm-shop-savelabel {
      font-size: 12px;
      color: #9fb0c6;
      font-weight: 600;
    }

    .sm-shop-savehint {
      font-size: 11px;
      color: #718197;
    }

    .sm-shop-savecontrols {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .sm-shop-code {
      font-family: 'Cascadia Code', 'Consolas', 'Courier New', monospace;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: 0.12em;
      padding: 6px 12px;
      border-radius: 7px;
      background: rgba(4, 6, 10, 0.85);
      border: 1px solid rgba(125, 242, 190, 0.28);
      color: #a5f3fc;
      user-select: all;
    }

    .sm-shop-btn {
      appearance: none;
      border: 1px solid rgba(154, 177, 204, 0.28);
      background: rgba(34, 43, 58, 0.88);
      color: #eef3fa;
      font-size: 13px;
      font-weight: 600;
      padding: 9px 14px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease, opacity 0.15s ease;
    }

    .sm-shop-btn:hover:not(:disabled) {
      background: rgba(49, 63, 84, 0.96);
      border-color: rgba(186, 209, 235, 0.48);
    }

    .sm-shop-btn:active:not(:disabled) {
      transform: translateY(1px);
    }

    .sm-shop-btn:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    .sm-shop-btn-primary {
      background: linear-gradient(135deg, #8b1e2d, #b8293d);
      border-color: rgba(255, 130, 146, 0.42);
      color: #fff;
      padding: 11px 22px;
      font-size: 14px;
    }

    .sm-shop-btn-primary:hover:not(:disabled) {
      background: linear-gradient(135deg, #a62537, #d03349);
      border-color: rgba(255, 168, 179, 0.65);
    }

    .sm-shop-btn-ready {
      background: rgba(35, 62, 54, 0.85);
      border-color: rgba(74, 212, 152, 0.45);
      color: #a9f7d4;
      padding: 11px 18px;
      font-size: 14px;
    }

    .sm-shop-btn-ready.is-ready {
      background: rgba(34, 138, 92, 0.9);
      border-color: #7df2be;
      color: #ffffff;
    }

    .sm-shop-section-title {
      margin: 20px 0 12px;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #93a6be;
    }

    .sm-shop-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    @media (max-width: 720px) {
      .sm-shop-grid {
        grid-template-columns: 1fr;
      }
      .sm-shop-panel {
        padding: 18px;
      }
    }

    .sm-shop-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      padding: 16px;
      border-radius: 11px;
      background: linear-gradient(180deg, rgba(23, 28, 39, 0.9), rgba(15, 18, 26, 0.95));
      border: 1px solid rgba(138, 162, 188, 0.18);
      transition: border-color 0.15s ease;
    }

    .sm-shop-card:hover {
      border-color: rgba(164, 194, 224, 0.34);
    }

    .sm-shop-card-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }

    .sm-shop-card-name {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #f3f6fb;
    }

    .sm-shop-card-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(110, 145, 190, 0.16);
      border: 1px solid rgba(136, 174, 222, 0.28);
      color: #b7d3f5;
      white-space: nowrap;
    }

    .sm-shop-card-desc {
      margin: 6px 0 0;
      font-size: 12.5px;
      line-height: 1.45;
      color: #9ba9bd;
    }

    .sm-shop-stats {
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 12px;
      color: #c5d2e3;
      background: rgba(6, 9, 14, 0.55);
      border-radius: 8px;
      padding: 9px 11px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .sm-shop-stat-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .sm-shop-stat-up {
      color: #7df2be;
      font-weight: 600;
    }

    .sm-shop-pips {
      display: flex;
      gap: 5px;
      margin-top: 4px;
    }

    .sm-shop-pip {
      flex: 1;
      height: 5px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.12);
    }

    .sm-shop-pip.is-filled {
      background: linear-gradient(90deg, #42c998, #7df2be);
      box-shadow: 0 0 8px rgba(74, 212, 152, 0.45);
    }

    .sm-shop-card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: 2px;
    }

    .sm-shop-price {
      font-size: 15px;
      font-weight: 700;
      color: #ffd666;
    }

    .sm-shop-price.is-max {
      color: #7df2be;
      font-size: 13px;
    }

    .sm-shop-team-box {
      margin-top: 18px;
      padding: 14px 16px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(138, 162, 188, 0.15);
    }

    .sm-shop-team-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-size: 13px;
      color: #b7c5d8;
      font-weight: 600;
    }

    .sm-shop-team-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 8px;
    }

    .sm-shop-member {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 11px;
      border-radius: 8px;
      background: rgba(10, 14, 20, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 12.5px;
    }

    .sm-shop-member-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .sm-shop-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .sm-shop-member-name {
      font-weight: 600;
      color: #edf2f8;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sm-shop-member-char {
      font-size: 11px;
      color: #8293aa;
    }

    .sm-shop-status {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }

    .sm-shop-status.is-ready {
      background: rgba(74, 212, 152, 0.16);
      color: #7df2be;
      border: 1px solid rgba(74, 212, 152, 0.35);
    }

    .sm-shop-status.is-waiting {
      background: rgba(255, 255, 255, 0.06);
      color: #9ba9bd;
      border: 1px solid rgba(255, 255, 255, 0.12);
    }

    .sm-shop-climax-warn {
      margin-top: 12px;
      padding: 9px 13px;
      border-radius: 8px;
      background: rgba(168, 32, 46, 0.18);
      border: 1px solid rgba(235, 87, 102, 0.42);
      color: #ffb0b8;
      font-size: 12.5px;
      font-weight: 600;
    }

    .sm-shop-footer {
      margin-top: 18px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .sm-shop-footer-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-left: auto;
    }

    .sm-shop-wait-note {
      font-size: 13px;
      color: #96a7bd;
      font-style: italic;
    }

    .sm-shop-toast {
      font-size: 12.5px;
      color: #ffd666;
      min-height: 18px;
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePlayersList(roomState) {
  if (!roomState || !roomState.players) return [];
  if (Array.isArray(roomState.players)) return roomState.players;
  return Object.values(roomState.players);
}

function extractPlayerStats(playerState = {}, roomState = {}, fallbackUnlockedLevel = 1) {
  const players = normalizePlayersList(roomState);
  const matching =
    playerState?.id != null
      ? players.find((p) => p && p.id === playerState.id)
      : null;

  const src = { ...(matching || {}), ...(playerState || {}) };
  const inv = src.inventory || {};
  const upg = src.upgrades || {};

  const coins = Math.max(0, Math.floor(Number(src.coins ?? 0) || 0));
  const batteries = Math.max(0, Math.floor(Number(src.batteries ?? inv.batteries ?? 0) || 0));
  const energyDrinks = Math.max(0, Math.floor(Number(src.energyDrinks ?? inv.energyDrinks ?? 0) || 0));
  const flashlightLevel = Math.max(
    1,
    Math.min(5, Math.floor(Number(src.flashlightLevel ?? upg.flashlightLevel ?? 1) || 1))
  );
  const staminaLevel = Math.max(
    1,
    Math.min(5, Math.floor(Number(src.staminaLevel ?? upg.staminaLevel ?? 1) || 1))
  );
  const maxUnlockedLevel = Math.max(
    1,
    Math.min(
      MAX_LEVELS,
      Math.floor(
        Number(
          src.maxUnlockedLevel ??
            roomState?.maxUnlockedLevel ??
            fallbackUnlockedLevel
        ) || 1
      )
    )
  );
  const isReady = Boolean(src.shopReady ?? src.ready ?? matching?.shopReady ?? matching?.ready);

  return {
    id: src.id ?? null,
    coins,
    batteries,
    energyDrinks,
    flashlightLevel,
    staminaLevel,
    maxUnlockedLevel,
    isReady,
  };
}

export class ShopUI {
  constructor(container = null) {
    this.container = null;
    this.visible = false;
    this.state = {
      levelCompleted: 1,
      nextLevel: 2,
      isCampaignComplete: false,
      rewardCoins: 0,
      playerState: {},
      roomState: {},
      isHost: false,
    };
    this.callbacks = {
      onBuy: null,
      onReady: null,
      onNextLevel: null,
    };
    this.copyTimer = null;
    this.toastMessage = '';
    this.toastTimer = null;

    if (typeof document !== 'undefined') {
      injectShopStyles();
      if (typeof container === 'string') {
        this.container = document.querySelector(container);
      } else if (container && container.nodeType === 1) {
        this.container = container;
      } else {
        this.container = document.getElementById('shop-overlay');
      }

      if (!this.container) {
        this.container = document.createElement('div');
        this.container.id = 'shop-overlay';
        document.body.appendChild(this.container);
      }
      this.container.classList.add('sm-shop-root');
      this._bindDelegatedEvents();
    }
  }

  _bindDelegatedEvents() {
    if (!this.container) return;
    this.container.addEventListener('click', (e) => {
      const target = e.target.closest('button[data-shop-action]');
      if (!target || target.disabled) return;

      const action = target.dataset.shopAction;
      if (action === 'buy') {
        const itemId = target.dataset.itemId;
        if (itemId && typeof this.callbacks.onBuy === 'function') {
          this.callbacks.onBuy(itemId);
        }
      } else if (action === 'copy-code') {
        this._copySaveCode(target);
      } else if (action === 'toggle-ready') {
        const stats = this._getCurrentStats();
        if (typeof this.callbacks.onReady === 'function') {
          this.callbacks.onReady(!stats.isReady);
        }
      } else if (action === 'next-level') {
        if (typeof this.callbacks.onNextLevel === 'function') {
          this.callbacks.onNextLevel();
        }
      }
    });
  }

  _getCurrentStats() {
    const fallbackUnlocked = Math.min(
      MAX_LEVELS,
      Math.max(1, this.state.nextLevel || this.state.levelCompleted + 1)
    );
    return extractPlayerStats(
      this.state.playerState,
      this.state.roomState,
      fallbackUnlocked
    );
  }

  _getCurrentSaveCode() {
    const stats = this._getCurrentStats();
    return encodeSaveCode({
      maxUnlockedLevel: stats.maxUnlockedLevel,
      coins: stats.coins,
      flashlightLevel: stats.flashlightLevel,
      staminaLevel: stats.staminaLevel,
    });
  }

  _persistProgress() {
    const stats = this._getCurrentStats();
    saveLocalProgress({
      maxUnlockedLevel: stats.maxUnlockedLevel,
      coins: stats.coins,
      flashlightLevel: stats.flashlightLevel,
      staminaLevel: stats.staminaLevel,
      batteries: stats.batteries,
      energyDrinks: stats.energyDrinks,
    });
  }

  _copySaveCode(btnEl) {
    const code = this._getCurrentSaveCode();
    const markCopied = () => {
      if (btnEl) btnEl.textContent = 'Đã sao chép!';
      this._showToast(`Đã sao chép mã lưu ${code} vào bộ nhớ tạm.`);
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => {
        if (btnEl && btnEl.isConnected) {
          btnEl.textContent = 'Sao chép mã lưu';
        }
      }, 2200);
    };

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(markCopied).catch(() => {
        this._fallbackCopy(code);
        markCopied();
      });
    } else {
      this._fallbackCopy(code);
      markCopied();
    }
  }

  _fallbackCopy(text) {
    if (typeof document === 'undefined') return;
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      // Ignore fallback error
    }
  }

  _showToast(message) {
    this.toastMessage = message || '';
    const el = this.container?.querySelector('[data-shop-toast]');
    if (el) el.textContent = this.toastMessage;
    clearTimeout(this.toastTimer);
    if (this.toastMessage) {
      this.toastTimer = setTimeout(() => {
        this.toastMessage = '';
        const currentEl = this.container?.querySelector('[data-shop-toast]');
        if (currentEl) currentEl.textContent = '';
      }, 3200);
    }
  }

  /**
   * Display the Intermission Shop overlay.
   */
  show({
    levelCompleted = 1,
    nextLevel = null,
    isCampaignComplete = false,
    rewardCoins = null,
    clearRewardCoins = null,
    playerState = {},
    roomState = {},
    isHost = null,
    onBuy = null,
    onReady = null,
    onNextLevel = null,
  } = {}) {
    const lvlDone = Math.max(1, Math.min(MAX_LEVELS, Math.floor(Number(levelCompleted) || 1)));
    const computedNext = nextLevel != null ? Math.floor(Number(nextLevel)) : lvlDone + 1;
    const campaignDone = Boolean(isCampaignComplete || lvlDone >= MAX_LEVELS || computedNext > MAX_LEVELS);
    const cfg = getLevelConfig(lvlDone);
    const reward =
      rewardCoins != null
        ? Number(rewardCoins)
        : clearRewardCoins != null
          ? Number(clearRewardCoins)
          : cfg.clearRewardCoins;

    const resolvedIsHost =
      typeof isHost === 'boolean'
        ? isHost
        : Boolean(
            roomState?.hostId &&
              playerState?.id &&
              roomState.hostId === playerState.id
          );

    this.state = {
      levelCompleted: lvlDone,
      nextLevel: computedNext,
      isCampaignComplete: campaignDone,
      rewardCoins: Math.max(0, Math.floor(reward || 0)),
      playerState: playerState || {},
      roomState: roomState || {},
      isHost: resolvedIsHost,
    };
    this.callbacks = { onBuy, onReady, onNextLevel };
    this.visible = true;

    this._persistProgress();
    this._render();

    if (this.container) {
      this.container.classList.remove('hidden');
      this.container.classList.add('sm-shop-visible');
      this.container.style.display = 'flex';
    }
  }

  /**
   * Update shop UI in real time after purchases or teammate readiness changes.
   */
  update(playerState, roomState) {
    if (playerState) this.state.playerState = playerState;
    if (roomState) {
      this.state.roomState = roomState;
      if (roomState.hostId && this.state.playerState?.id) {
        this.state.isHost = roomState.hostId === this.state.playerState.id;
      }
    }
    this._persistProgress();
    if (this.visible) {
      this._render();
    }
  }

  /**
   * Hide the Intermission Shop overlay.
   */
  hide() {
    this.visible = false;
    clearTimeout(this.copyTimer);
    clearTimeout(this.toastTimer);
    if (this.container) {
      this.container.classList.remove('sm-shop-visible');
      this.container.style.display = 'none';
    }
  }

  _renderPips(current, max) {
    let html = '<div class="sm-shop-pips">';
    for (let i = 1; i <= max; i++) {
      html += `<span class="sm-shop-pip ${i <= current ? 'is-filled' : ''}"></span>`;
    }
    html += '</div>';
    return html;
  }

  _render() {
    if (!this.container) return;

    const { levelCompleted, nextLevel, isCampaignComplete, rewardCoins, roomState, isHost } = this.state;
    const stats = this._getCurrentStats();
    const saveCode = this._getCurrentSaveCode();
    const chapterDone = getChapterForLevel(levelCompleted);

    // Next level climax warning (Màn 10 blackout, Màn 20 hospital alarm, Màn 30 trailing blackout, Màn 40 dual monsters, Màn 50 Đêm Tận)
    const nextCfg = !isCampaignComplete && nextLevel <= MAX_LEVELS ? getLevelConfig(nextLevel) : null;
    let climaxWarningHtml = '';
    if (nextCfg) {
      if (nextCfg.hasHospitalAlarm) {
        climaxWarningHtml = `<div class="sm-shop-climax-warn">⚠ CẢNH BÁO MÀN ${nextLevel}: Báo động bệnh viện hú vang — Kẻ Mù Băng Gạc sẽ truy đuổi liên tục! Hãy giữ im lặng khi cần và chuẩn bị kỹ trước khi kích hoạt thang máy.</div>`;
      } else if (nextCfg.hasTrailingBlackout) {
        climaxWarningHtml = `<div class="sm-shop-climax-warn">⚠ CẢNH BÁO MÀN ${nextLevel}: Rượt đuổi tốc độ cao — Đèn hành lang sẽ tắt dần sau lưng bạn! Hãy chuẩn bị đủ Bình Hồi Thể Lực và Nước Tăng Lực để thoát khỏi Kẻ Giả Dạng.</div>`;
      } else if (nextCfg.hasDualMineBlind) {
        climaxWarningHtml = `<div class="sm-shop-climax-warn">⚠ CẢNH BÁO SONG QUÁI (MÀN ${nextLevel}): Bóng Đêm Hầm Mỏ &amp; Kẻ Mù Băng Gạc sẽ cùng rượt đuổi trong đường hầm hẹp! Tuyệt đối đừng tách lẻ và hãy giữ im lặng khi cần.</div>`;
      } else if (nextCfg.isFinalNight) {
        climaxWarningHtml = `<div class="sm-shop-climax-warn">⚠ MÀN KẾT CHIẾN DỊCH (MÀN ${nextLevel}): Chuẩn bị đối mặt "Đêm Tận" cùng Thực Thể Rừng Sương! Hãy nâng cấp tối đa Đèn Pin, Thể Lực và mang đủ Bình Hồi Thể Lực + Nước Tăng Lực.</div>`;
      } else if (nextCfg.isBlackout) {
        climaxWarningHtml = `<div class="sm-shop-climax-warn">⚠ CẢNH BÁO MÀN ${nextLevel}: Khu vực sắp bước vào trạng thái MẤT ĐIỆN TOÀN PHẦN — Bóng Đen sẽ hung hãn và nhanh hơn nhiều! Hãy nâng cấp Đèn Pin và chuẩn bị đủ vật phẩm hồi sức.</div>`;
      }
    }

    // Item calculations
    const flaskItem = SHOP_ITEMS.stamina_flask;
    const flaskFull = stats.batteries >= flaskItem.maxCarry;
    const flaskCanBuy = !flaskFull && stats.coins >= flaskItem.price;

    const drinkItem = SHOP_ITEMS.energy_drink;
    const drinkFull = stats.energyDrinks >= drinkItem.maxCarry;
    const drinkCanBuy = !drinkFull && stats.coins >= drinkItem.price;

    const flItem = SHOP_ITEMS.flashlight_upgrade;
    const flMaxed = stats.flashlightLevel >= flItem.maxLevel;
    const flPrice = flMaxed ? 0 : getUpgradePrice('flashlight_upgrade', stats.flashlightLevel);
    const flCanBuy = !flMaxed && stats.coins >= flPrice;
    const flCur = getFlashlightStats(stats.flashlightLevel);
    const flNext = flMaxed ? null : getFlashlightStats(stats.flashlightLevel + 1);

    const stItem = SHOP_ITEMS.stamina_upgrade;
    const stMaxed = stats.staminaLevel >= stItem.maxLevel;
    const stPrice = stMaxed ? 0 : getUpgradePrice('stamina_upgrade', stats.staminaLevel);
    const stCanBuy = !stMaxed && stats.coins >= stPrice;
    const stCur = getStaminaStats(stats.staminaLevel);
    const stNext = stMaxed ? null : getStaminaStats(stats.staminaLevel + 1);

    // Team readiness
    const players = normalizePlayersList(roomState);
    const readyCount = players.filter((p) => Boolean(p && (p.shopReady ?? p.ready))).length;
    const totalCount = players.length;

    const teamHtml = players.length
      ? players
          .map((p) => {
            const charInfo = CHARACTERS[p.characterId] || CHARACTERS.minh;
            const pReady = Boolean(p.shopReady ?? p.ready);
            const pIsHost = Boolean(roomState?.hostId && p.id === roomState.hostId);
            const displayName = p.name || charInfo.name;
            return `
              <div class="sm-shop-member">
                <div class="sm-shop-member-left">
                  <span class="sm-shop-dot" style="background:${escapeHtml(charInfo.accentColor)}"></span>
                  <div style="min-width:0">
                    <div class="sm-shop-member-name">${escapeHtml(displayName)}${pIsHost ? ' (Chủ phòng)' : ''}</div>
                    <div class="sm-shop-member-char">${escapeHtml(charInfo.name)} • ${escapeHtml(charInfo.role)}</div>
                  </div>
                </div>
                <span class="sm-shop-status ${pReady ? 'is-ready' : 'is-waiting'}">
                  ${pReady ? 'Đã sẵn sàng' : 'Đang mua sắm'}
                </span>
              </div>
            `;
          })
          .join('')
      : `<div class="sm-shop-member"><span class="sm-shop-member-char">Chế độ chơi đơn — Sẵn sàng tiếp tục bất cứ lúc nào.</span></div>`;

    const continueLabel = isCampaignComplete
      ? 'Hoàn Thành Chiến Dịch'
      : `Tiếp Tục Sang Màn ${nextLevel}`;

    this.container.innerHTML = `
      <div class="sm-shop-panel">
        <div class="sm-shop-header">
          <div>
            <span class="sm-shop-badge ${isCampaignComplete ? 'is-campaign' : ''}">
              ${isCampaignComplete ? 'Chinh Phục Toàn Bộ 50 Màn' : 'Cửa Hàng Trạm Nghỉ'}
            </span>
            <h2 class="sm-shop-title">
              ${isCampaignComplete ? 'Bạn Đã Thoát Khỏi Sương Mù!' : `Hoàn Thành Màn ${levelCompleted}`}
            </h2>
            <p class="sm-shop-subtitle">
              ${escapeHtml(chapterDone.name)} — Chuẩn bị trang bị trước khi bước tiếp vào bóng tối.
            </p>
          </div>
          <div class="sm-shop-wallet">
            <span class="sm-shop-wallet-label">Xu Sinh Tồn hiện có</span>
            <span class="sm-shop-wallet-value">${stats.coins.toLocaleString('vi-VN')} Xu</span>
            <span class="sm-shop-reward">+${rewardCoins.toLocaleString('vi-VN')} Xu thưởng vượt màn</span>
          </div>
        </div>

        <div class="sm-shop-savebar">
          <div class="sm-shop-saveinfo">
            <span class="sm-shop-savelabel">Mã Lưu Tiến Trình (Đã mở khóa tới Màn ${stats.maxUnlockedLevel}/${MAX_LEVELS})</span>
            <span class="sm-shop-savehint">Tự động cập nhật khi bạn mua sắm — lưu lại để chơi tiếp lần sau tại Sảnh Chờ.</span>
          </div>
          <div class="sm-shop-savecontrols">
            <span class="sm-shop-code">${escapeHtml(saveCode)}</span>
            <button type="button" class="sm-shop-btn" data-shop-action="copy-code">Sao chép mã lưu</button>
          </div>
        </div>

        <div class="sm-shop-section-title">Vật Phẩm &amp; Nâng Cấp Sinh Tồn</div>
        <div class="sm-shop-grid">
          <!-- Bình Hồi Thể Lực -->
          <div class="sm-shop-card">
            <div>
              <div class="sm-shop-card-top">
                <h3 class="sm-shop-card-name">${escapeHtml(flaskItem.name)}</h3>
                <span class="sm-shop-card-tag">Phím ${escapeHtml(flaskItem.hotkey)}</span>
              </div>
              <p class="sm-shop-card-desc">${escapeHtml(flaskItem.description)}</p>
            </div>
            <div class="sm-shop-stats">
              <div class="sm-shop-stat-row">
                <span>Đang mang theo</span>
                <span class="sm-shop-stat-up">${stats.batteries} / ${flaskItem.maxCarry} bình</span>
              </div>
              <div class="sm-shop-stat-row">
                <span>Hiệu quả</span>
                <span>Hồi ngay 100% thể lực</span>
              </div>
            </div>
            <div class="sm-shop-card-footer">
              <span class="sm-shop-price">${flaskItem.price} Xu</span>
              <button
                type="button"
                class="sm-shop-btn"
                data-shop-action="buy"
                data-item-id="stamina_flask"
                ${flaskCanBuy ? '' : 'disabled'}
              >
                ${flaskFull ? 'Đã đầy túi' : stats.coins < flaskItem.price ? 'Không đủ Xu' : 'Mua Bình Hồi Sức'}
              </button>
            </div>
          </div>

          <!-- Nước Tăng Lực -->
          <div class="sm-shop-card">
            <div>
              <div class="sm-shop-card-top">
                <h3 class="sm-shop-card-name">${escapeHtml(drinkItem.name)}</h3>
                <span class="sm-shop-card-tag">Phím ${escapeHtml(drinkItem.hotkey)}</span>
              </div>
              <p class="sm-shop-card-desc">${escapeHtml(drinkItem.description)}</p>
            </div>
            <div class="sm-shop-stats">
              <div class="sm-shop-stat-row">
                <span>Đang mang theo</span>
                <span class="sm-shop-stat-up">${stats.energyDrinks} / ${drinkItem.maxCarry} lon</span>
              </div>
              <div class="sm-shop-stat-row">
                <span>Hiệu quả</span>
                <span>Đầy thể lực + Chạy nhanh 10s</span>
              </div>
            </div>
            <div class="sm-shop-card-footer">
              <span class="sm-shop-price">${drinkItem.price} Xu</span>
              <button
                type="button"
                class="sm-shop-btn"
                data-shop-action="buy"
                data-item-id="energy_drink"
                ${drinkCanBuy ? '' : 'disabled'}
              >
                ${drinkFull ? 'Đã đầy túi' : stats.coins < drinkItem.price ? 'Không đủ Xu' : 'Mua Tăng Lực'}
              </button>
            </div>
          </div>

          <!-- Nâng Cấp Đèn Pin -->
          <div class="sm-shop-card">
            <div>
              <div class="sm-shop-card-top">
                <h3 class="sm-shop-card-name">${escapeHtml(flItem.name)}</h3>
                <span class="sm-shop-card-tag">Cấp ${stats.flashlightLevel} / ${flItem.maxLevel}</span>
              </div>
              <p class="sm-shop-card-desc">${escapeHtml(flItem.description)}</p>
              ${this._renderPips(stats.flashlightLevel, flItem.maxLevel)}
            </div>
            <div class="sm-shop-stats">
              <div class="sm-shop-stat-row">
                <span>Tầm &amp; góc chiếu</span>
                <span>${flCur.distance.toFixed(0)}m / ${Math.round((flCur.angle * 180) / Math.PI)}°${flNext ? ` <span class="sm-shop-stat-up">→ ${flNext.distance.toFixed(0)}m / ${Math.round((flNext.angle * 180) / Math.PI)}°</span>` : ' (Tối đa)'}</span>
              </div>
              <div class="sm-shop-stat-row">
                <span>Tốc độ đẩy lùi quái</span>
                <span>${(flCur.stunSpeedMultiplier || 1).toFixed(2)}x${flNext ? ` <span class="sm-shop-stat-up">→ ${(flNext.stunSpeedMultiplier || 1).toFixed(2)}x</span>` : ' (Tối đa)'}</span>
              </div>
            </div>
            <div class="sm-shop-card-footer">
              <span class="sm-shop-price ${flMaxed ? 'is-max' : ''}">
                ${flMaxed ? 'Đã đạt cấp tối đa' : `${flPrice} Xu`}
              </span>
              <button
                type="button"
                class="sm-shop-btn"
                data-shop-action="buy"
                data-item-id="flashlight_upgrade"
                ${flCanBuy ? '' : 'disabled'}
              >
                ${flMaxed ? 'Đã tối đa' : stats.coins < flPrice ? 'Không đủ Xu' : `Nâng cấp Cấp ${stats.flashlightLevel + 1}`}
              </button>
            </div>
          </div>

          <!-- Nâng Cấp Thể Lực -->
          <div class="sm-shop-card">
            <div>
              <div class="sm-shop-card-top">
                <h3 class="sm-shop-card-name">${escapeHtml(stItem.name)}</h3>
                <span class="sm-shop-card-tag">Cấp ${stats.staminaLevel} / ${stItem.maxLevel}</span>
              </div>
              <p class="sm-shop-card-desc">${escapeHtml(stItem.description)}</p>
              ${this._renderPips(stats.staminaLevel, stItem.maxLevel)}
            </div>
            <div class="sm-shop-stats">
              <div class="sm-shop-stat-row">
                <span>Thể lực tối đa</span>
                <span>${stCur.maxStamina}${stNext ? ` <span class="sm-shop-stat-up">→ ${stNext.maxStamina}</span>` : ' (Tối đa)'}</span>
              </div>
              <div class="sm-shop-stat-row">
                <span>Tốc độ hồi sức</span>
                <span>${stCur.regenPerSec.toFixed(1)}/s${stNext ? ` <span class="sm-shop-stat-up">→ ${stNext.regenPerSec.toFixed(1)}/s</span>` : ' (Tối đa)'}</span>
              </div>
            </div>
            <div class="sm-shop-card-footer">
              <span class="sm-shop-price ${stMaxed ? 'is-max' : ''}">
                ${stMaxed ? 'Đã đạt cấp tối đa' : `${stPrice} Xu`}
              </span>
              <button
                type="button"
                class="sm-shop-btn"
                data-shop-action="buy"
                data-item-id="stamina_upgrade"
                ${stCanBuy ? '' : 'disabled'}
              >
                ${stMaxed ? 'Đã tối đa' : stats.coins < stPrice ? 'Không đủ Xu' : `Nâng cấp Cấp ${stats.staminaLevel + 1}`}
              </button>
            </div>
          </div>
        </div>

        <div class="sm-shop-team-box">
          <div class="sm-shop-team-head">
            <span>Trạng Thái Nhóm Sinh Tồn</span>
            <span>${totalCount > 0 ? `Sẵn sàng: ${readyCount}/${totalCount}` : 'Chơi đơn'}</span>
          </div>
          <div class="sm-shop-team-list">
            ${teamHtml}
          </div>
        </div>

        ${climaxWarningHtml}

        <div class="sm-shop-footer">
          <div class="sm-shop-toast" data-shop-toast>${escapeHtml(this.toastMessage)}</div>
          <div class="sm-shop-footer-actions">
            <button
              type="button"
              class="sm-shop-btn sm-shop-btn-ready ${stats.isReady ? 'is-ready' : ''}"
              data-shop-action="toggle-ready"
            >
              ${stats.isReady ? '✓ Đã Sẵn Sàng (Nhấn để hủy)' : 'Sẵn Sàng'}
            </button>
            ${
              isHost
                ? `<button type="button" class="sm-shop-btn sm-shop-btn-primary" data-shop-action="next-level">${escapeHtml(continueLabel)}</button>`
                : `<span class="sm-shop-wait-note">Đang chờ chủ phòng chuyển sang ${isCampaignComplete ? 'màn kết' : `Màn ${nextLevel}`}...</span>`
            }
          </div>
        </div>
      </div>
    `;
  }
}
