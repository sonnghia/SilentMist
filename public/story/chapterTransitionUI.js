// 10-Second Atmospheric Chapter Transition Cutscene Screen (After Màn 10, 20, 30, 40)
import { getChapterTransition } from './storyLore.js';

const TRANSITION_DURATION_SEC = 10.0;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class ChapterTransitionUI {
  constructor(container) {
    this.container = container;
    this.active = false;
    this.rafId = null;
    this.elapsed = 0;
    this.lastTime = 0;
    this.onContinue = null;

    this._onKeyDown = (e) => {
      if (!this.active) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        this.finish();
      }
    };
  }

  /**
   * Returns true if a transition cutscene exists for `completedLevel` and starts playing it.
   */
  show(completedLevel, onContinue) {
    const data = getChapterTransition(completedLevel);
    if (!data) {
      if (typeof onContinue === 'function') onContinue();
      return false;
    }

    this.hide();
    this.active = true;
    this.elapsed = 0;
    this.onContinue = onContinue;

    const paragraphsHtml = data.paragraphs
      .map((p, idx) => `<p class="ct-para" style="animation-delay:${(0.35 + idx * 1.1).toFixed(2)}s">${escapeHtml(p)}</p>`)
      .join('');

    this.container.innerHTML = `
      <div class="ct-backdrop" style="--ct-accent:${escapeHtml(data.accentColor)};--ct-tint:${escapeHtml(data.moodTint)};">
        <div class="ct-mist-glow"></div>
        <div class="ct-card">
          <div class="ct-badge">${escapeHtml(data.badge)}</div>
          <h1 class="ct-title">${escapeHtml(data.nextChapterTitle)}</h1>
          <div class="ct-divider"></div>
          <div class="ct-story">${paragraphsHtml}</div>
          <div class="ct-footer">
            <div class="ct-timer-wrap">
              <div class="ct-timer-label">Tự động chuyển sang Cửa Hàng sau <strong id="ct-countdown">10</strong>s</div>
              <div class="ct-timer-track"><div class="ct-timer-fill" id="ct-timer-fill"></div></div>
            </div>
            <button type="button" class="btn btn-primary btn-lg" id="ct-continue-btn">Tiếp tục [SPACE]</button>
          </div>
        </div>
      </div>
    `;

    this.countdownEl = this.container.querySelector('#ct-countdown');
    this.fillEl = this.container.querySelector('#ct-timer-fill');
    const btn = this.container.querySelector('#ct-continue-btn');
    if (btn) {
      btn.addEventListener('click', () => this.finish());
    }

    this.container.classList.remove('hidden');
    window.addEventListener('keydown', this._onKeyDown);

    this.lastTime = performance.now();
    this._tick(this.lastTime);
    return true;
  }

  finish() {
    if (!this.active) return;
    const cb = this.onContinue;
    this.hide();
    if (typeof cb === 'function') cb();
  }

  hide() {
    this.active = false;
    this.onContinue = null;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.innerHTML = '';
    }
  }

  _tick(now) {
    if (!this.active) return;
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const remaining = Math.max(0, TRANSITION_DURATION_SEC - this.elapsed);
    if (this.countdownEl) this.countdownEl.textContent = String(Math.ceil(remaining));
    if (this.fillEl) this.fillEl.style.width = `${Math.min(100, (this.elapsed / TRANSITION_DURATION_SEC) * 100).toFixed(1)}%`;

    if (this.elapsed >= TRANSITION_DURATION_SEC) {
      this.finish();
      return;
    }
    this.rafId = requestAnimationFrame((ts) => this._tick(ts));
  }
}
