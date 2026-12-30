// 5. Campaign Victory Ending UI (Màn 50 Finale — Clearing Mist & Rising Dawn Animation + Rescue of Huy + Team Stats)
import { CHARACTERS } from '../engine/constants.js';
import { STORY_EPILOGUE } from '../story/storyLore.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDuration(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}g ${String(mins).padStart(2, '0')}p ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

export class EndingUI {
  constructor(container) {
    this.container = container;
    this.visible = false;
    this.saveCode = 'SM-0000-0000';
    this.callbacks = {};
    this.rafId = null;
    this.elapsed = 0;
    this.lastTime = 0;
    this.mistClouds = [];
  }

  show({ victoryData = {}, saveCode = 'SM-0000-0000', isHost = false, onReturnToLobby = null, onReplayCampaign = null } = {}) {
    this.hide();
    this.visible = true;
    this.saveCode = saveCode || 'SM-0000-0000';
    this.callbacks = { onReturnToLobby, onReplayCampaign };
    this.elapsed = 0;

    const team = victoryData.teamStats || {};
    const players = Array.isArray(victoryData.playerStats) ? victoryData.playerStats : [];
    const totalDuration = formatDuration(victoryData.totalDurationSec ?? team.totalDurationSec ?? 0);

    // Gracefully support both structured { title, subtitle, paragraphs } and string epilogue payloads
    const epObj = victoryData.epilogue && typeof victoryData.epilogue === 'object' ? victoryData.epilogue : null;
    const title = epObj?.title || victoryData.title || STORY_EPILOGUE.title;
    const subtitle = epObj?.subtitle || victoryData.subtitle || STORY_EPILOGUE.subtitle;
    const epilogueText = epObj?.paragraphs
      ? epObj.paragraphs.join('\n\n')
      : typeof victoryData.epilogue === 'string' && victoryData.epilogue.trim()
        ? victoryData.epilogue
        : STORY_EPILOGUE.epilogueText;

    const totalCoins = team.coinsCollected ?? players.reduce((acc, p) => acc + (p.coinsCollected || p.coins || 0), 0);
    const totalPuzzles = team.puzzlesSolved ?? players.reduce((acc, p) => acc + (p.puzzlesSolved || 0), 0);
    const totalRevives = team.revivesGiven ?? players.reduce((acc, p) => acc + (p.revivesGiven || 0), 0);
    const totalStuns = team.monsterStuns ?? players.reduce((acc, p) => acc + (p.monsterStuns || 0), 0);

    const rowsHtml = players.map((p) => {
      const ch = CHARACTERS[p.characterId] || CHARACTERS.minh;
      const rank = ['S', 'A', 'B', 'C'].includes(p.rank) ? p.rank : 'A';
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="char-swatch" style="width:26px;height:26px;font-size:12px;background:${ch.accentColor};">${ch.name[0]}</div>
              <div>
                <div style="font-weight:700;color:var(--text-main);">${escapeHtml(p.name || ch.name)}</div>
                <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(ch.name)} • ${escapeHtml(ch.role)}</div>
              </div>
            </div>
          </td>
          <td style="color:#f6c86e;font-weight:700;">${p.coinsCollected ?? p.coins ?? 0} Xu</td>
          <td>${p.puzzlesSolved ?? 0}</td>
          <td>${p.revivesGiven ?? 0}</td>
          <td>${p.monsterStuns ?? 0}</td>
          <td>${p.timesDowned ?? 0}</td>
          <td><span class="rank-pill rank-${rank}">${rank}</span></td>
        </tr>
      `;
    }).join('');

    this.container.innerHTML = `
      <canvas class="ending-dawn-canvas" id="ending-dawn-canvas"></canvas>
      <div class="ending-shell" style="position:relative;z-index:2;">
        <section class="ending-hero">
          <div class="ending-badge">✦ CHIẾN THẮNG CHIẾN DỊCH 50 MÀN • DỰ ÁN SƯƠNG LẶNG ĐÃ CHẤM DỨT ✦</div>
          <h1 class="ending-title">${escapeHtml(title)}</h1>
          <div class="ending-subtitle">${escapeHtml(subtitle)}</div>
          <div class="ending-live-caption" id="ending-live-caption">${escapeHtml(STORY_EPILOGUE.subtitlesTimeline[0])}</div>
          <div class="ending-epilogue">${escapeHtml(epilogueText)}</div>
        </section>

        <section class="panel">
          <div class="panel-title">
            <span>Tổng Kết Thành Tích Co-op Cả Nhóm</span>
            <span class="badge badge-host">5 Chương • 50/50 Màn • Đã Cứu Huy</span>
          </div>
          <div class="ending-team-grid">
            <div class="stat-chip">
              <div class="stat-chip-label">Thời gian hành trình</div>
              <div class="stat-chip-val">${escapeHtml(totalDuration)}</div>
            </div>
            <div class="stat-chip">
              <div class="stat-chip-label">Tổng Xu Sinh Tồn</div>
              <div class="stat-chip-val" style="color:#f6c86e;">${totalCoins} Xu</div>
            </div>
            <div class="stat-chip">
              <div class="stat-chip-label">Câu đố đã giải</div>
              <div class="stat-chip-val">${totalPuzzles}</div>
            </div>
            <div class="stat-chip">
              <div class="stat-chip-label">Lượt cứu đồng đội</div>
              <div class="stat-chip-val" style="color:var(--accent-green);">${totalRevives}</div>
            </div>
            <div class="stat-chip">
              <div class="stat-chip-label">Lần đẩy lùi quái</div>
              <div class="stat-chip-val" style="color:var(--accent-mist);">${totalStuns}</div>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-title">
            <span>Bảng Xếp Hạng Sinh Tồn Thành Viên</span>
          </div>
          <div class="ending-table-wrap">
            <table class="ending-table">
              <thead>
                <tr>
                  <th>Người Chơi</th>
                  <th>Xu Thu Được</th>
                  <th>Câu Đố</th>
                  <th>Cứu Đồng Đội</th>
                  <th>Đẩy Lùi Quái</th>
                  <th>Số Lần Gục</th>
                  <th>Hạng</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">Hoàn thành xuất sắc toàn bộ chiến dịch!</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-title">
            <span>Mã Lưu Chiến Dịch Hoàn Chỉnh (Mở Khóa Toàn Bộ 50 Màn)</span>
          </div>
          <div class="save-code-box">
            <span class="save-code-value" id="ending-save-code">${escapeHtml(this.saveCode)}</span>
            <button type="button" class="btn btn-sm" id="ending-copy-code-btn">Sao chép Mã Lưu</button>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:flex-end;margin-top:14px;">
            ${isHost && onReplayCampaign ? '<button type="button" class="btn btn-lg" id="ending-replay-btn">Chơi Lại Từ Màn 1</button>' : ''}
            <button type="button" class="btn btn-primary btn-lg" id="ending-lobby-btn">Về Sảnh Chờ</button>
          </div>
        </section>
      </div>
    `;

    this.dawnCanvas = this.container.querySelector('#ending-dawn-canvas');
    this.dawnCtx = this.dawnCanvas ? this.dawnCanvas.getContext('2d') : null;
    this.captionEl = this.container.querySelector('#ending-live-caption');
    this._initDawnMist();
    this._resizeDawnCanvas();

    const copyBtn = this.container.querySelector('#ending-copy-code-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(this.saveCode).catch(() => {});
        }
        copyBtn.textContent = 'Đã sao chép!';
        setTimeout(() => {
          copyBtn.textContent = 'Sao chép Mã Lưu';
        }, 1600);
      });
    }

    const lobbyBtn = this.container.querySelector('#ending-lobby-btn');
    if (lobbyBtn) {
      lobbyBtn.addEventListener('click', () => {
        if (typeof this.callbacks.onReturnToLobby === 'function') {
          this.callbacks.onReturnToLobby();
        }
      });
    }

    const replayBtn = this.container.querySelector('#ending-replay-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (typeof this.callbacks.onReplayCampaign === 'function') {
          this.callbacks.onReplayCampaign();
        }
      });
    }

    this.container.classList.remove('hidden');
    this.lastTime = performance.now();
    this._tickDawn(this.lastTime);
  }

  _initDawnMist() {
    this.mistClouds = [];
    for (let i = 0; i < 20; i++) {
      this.mistClouds.push({
        x: Math.random(),
        y: 0.25 + Math.random() * 0.75,
        r: 0.16 + Math.random() * 0.24,
        vx: (Math.random() * 0.015 + 0.005) * (Math.random() < 0.5 ? 1 : -1),
        alpha: 0.14 + Math.random() * 0.14,
      });
    }
  }

  _resizeDawnCanvas() {
    if (!this.dawnCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dawnCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.dawnCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  }

  _tickDawn(now) {
    if (!this.visible) return;
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Dawn progress 0 -> 1 over first 14 seconds (dark crimson mist clears into warm golden sunrise!)
    const dawnP = Math.min(1, this.elapsed / 14.0);

    // Cycle narrative captions smoothly
    const lines = STORY_EPILOGUE.subtitlesTimeline;
    if (this.captionEl && lines.length > 0) {
      const idx = Math.min(lines.length - 1, Math.floor(this.elapsed / 5.5));
      if (this.captionEl.textContent !== lines[idx]) {
        this.captionEl.textContent = lines[idx];
      }
    }

    if (this.dawnCtx && this.dawnCanvas) {
      const ctx = this.dawnCtx;
      const w = this.dawnCanvas.width;
      const h = this.dawnCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Sky gradient shifting from dark blood-mist night into warm golden-amber dawn
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      const topR = Math.round(18 + dawnP * 28);
      const topG = Math.round(14 + dawnP * 40);
      const topB = Math.round(28 + dawnP * 58);
      const horR = Math.round(45 + dawnP * 165);
      const horG = Math.round(18 + dawnP * 112);
      const horB = Math.round(24 + dawnP * 58);
      grad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
      grad.addColorStop(0.62, `rgb(${Math.round(topR + 18)},${Math.round(topG + 18)},${Math.round(topB + 14)})`);
      grad.addColorStop(1, `rgb(${horR},${horG},${horB})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Rising dawn sun halo behind horizon
      const sunY = h * (1.06 - dawnP * 0.28);
      const sunGrad = ctx.createRadialGradient(w * 0.5, sunY, w * 0.02, w * 0.5, sunY, w * 0.52);
      sunGrad.addColorStop(0, `rgba(255, 224, 152, ${(0.08 + dawnP * 0.45).toFixed(3)})`);
      sunGrad.addColorStop(0.4, `rgba(245, 162, 92, ${(0.04 + dawnP * 0.22).toFixed(3)})`);
      sunGrad.addColorStop(1, 'rgba(245, 162, 92, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // Mist clouds dissolving away as dawn rises
      const mistRemain = Math.max(0.18, 1 - dawnP * 0.78);
      for (const c of this.mistClouds) {
        c.x += c.vx * dt;
        if (c.x > 1.25) c.x = -0.25;
        if (c.x < -0.25) c.x = 1.25;
        const cx = c.x * w;
        const cy = c.y * h;
        const cr = c.r * Math.max(w, h);
        const mg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        mg.addColorStop(0, `rgba(220, 212, 204, ${(c.alpha * mistRemain).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(220, 212, 204, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.rafId = requestAnimationFrame((ts) => this._tickDawn(ts));
  }

  hide() {
    this.visible = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.innerHTML = '';
    }
  }
}
