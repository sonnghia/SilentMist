// 5. Campaign Victory Ending UI (Displayed upon clearing Màn 50 "Đêm Tận")
import { CHARACTERS } from '../engine/constants.js';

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

const DEFAULT_EPILOGUE =
  'Cánh Cổng Chính của Khu Rừng Sương Mù bật mở trong tiếng gầm vỡ vụn của màn đêm.\n' +
  'Ngay phía sau bệ thờ cổ, Nam loạng choạng bước ra khỏi làn sương đỏ đang tan rã dần dưới những tia nắng bình minh đầu tiên. ' +
  'Từ Ngôi Trường Bỏ Hoang, Tầng Hầm Bệnh Viện 1994, Chung Cư Hoang, Hầm Mỏ Tối Đen cho tới Căn Nhà Cổ giữa rừng — ' +
  'nhóm bạn đã giữ trọn lời hứa không bỏ lại một ai phía sau.\n\n' +
  'Lời nguyền Sương Mù đã bị phá giải. Đêm Tận đã kết thúc.';

export class EndingUI {
  constructor(container) {
    this.container = container;
    this.visible = false;
    this.saveCode = 'SM-0000-0000';
    this.callbacks = {};
  }

  show({ victoryData = {}, saveCode = 'SM-0000-0000', isHost = false, onReturnToLobby = null, onReplayCampaign = null } = {}) {
    this.visible = true;
    this.saveCode = saveCode || 'SM-0000-0000';
    this.callbacks = { onReturnToLobby, onReplayCampaign };

    const team = victoryData.teamStats || {};
    const players = Array.isArray(victoryData.playerStats) ? victoryData.playerStats : [];
    const totalDuration = formatDuration(victoryData.totalDurationSec ?? team.totalDurationSec ?? 0);
    const title = victoryData.title || 'ÁNH BÌNH MINH SAU MÀN SƯƠNG';
    const subtitle = victoryData.subtitle || 'Bạn đã vượt qua Đêm Tận (Màn 50) và giải cứu thành công Nam!';
    const epilogue = victoryData.epilogue || DEFAULT_EPILOGUE;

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
      <div class="ending-shell">
        <section class="ending-hero">
          <div class="ending-badge">✦ CHIẾN THẮNG CHIẾN DỊCH 50 MÀN • SILENT MIST ✦</div>
          <h1 class="ending-title">${escapeHtml(title)}</h1>
          <div class="ending-subtitle">${escapeHtml(subtitle)}</div>
          <div class="ending-epilogue">${escapeHtml(epilogue)}</div>
        </section>

        <section class="panel">
          <div class="panel-title">
            <span>Tổng Kết Thành Tích Cả Nhóm</span>
            <span class="badge badge-host">5 Chương • 50/50 Màn</span>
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
  }

  hide() {
    this.visible = false;
    this.container.classList.add('hidden');
  }
}
