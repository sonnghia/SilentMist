// 0. Title Screen — Minimalist eerie dark opening with volumetric mist canvas

export class TitleScreen {
  constructor(container, { onEnter, onToggleMute, onReplayIntro }) {
    this.container = container;
    this.onEnter = onEnter;
    this.onToggleMute = onToggleMute;
    this.onReplayIntro = onReplayIntro;
    this.muted = false;
    this.rafId = null;
    this.visible = false;
    this.clouds = [];
    this.motes = [];

    this._buildDOM();
    this._initParticles();
    this._onResize = () => this._resizeCanvas();
    window.addEventListener('resize', this._onResize);
  }

  _buildDOM() {
    this.container.innerHTML = `
      <canvas class="title-mist-canvas"></canvas>
      <div class="title-vignette"></div>
      <button type="button" class="title-mute-btn" id="title-mute-btn">🔊 Âm thanh: Bật</button>
      <div class="title-content">
        <div class="title-logo">SILENT MIST</div>
        <div class="title-tagline">Dự Án Sương Lặng • Đừng tin giọng nói trong sương</div>
        <div class="title-actions">
          <button type="button" class="title-enter-btn" id="title-enter-btn">Vào Sảnh Chờ</button>
          <button type="button" class="title-intro-btn" id="title-replay-intro-btn">🎬 Xem lại Intro</button>
        </div>
      </div>
      <div class="title-footer-hint">Kinh dị sinh tồn góc nhìn thứ nhất • Chơi đơn hoặc Co-op 1–4 người</div>
    `;

    this.canvas = this.container.querySelector('.title-mist-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.enterBtn = this.container.querySelector('#title-enter-btn');
    this.replayIntroBtn = this.container.querySelector('#title-replay-intro-btn');
    this.muteBtn = this.container.querySelector('#title-mute-btn');

    this.enterBtn.addEventListener('click', () => {
      if (this.onEnter) this.onEnter();
    });

    if (this.replayIntroBtn) {
      this.replayIntroBtn.addEventListener('click', () => {
        if (this.onReplayIntro) this.onReplayIntro();
      });
    }

    this.muteBtn.addEventListener('click', () => {
      this.muted = !this.muted;
      this.setMuted(this.muted);
      if (this.onToggleMute) this.onToggleMute(this.muted);
    });
  }

  _initParticles() {
    this.clouds = [];
    for (let i = 0; i < 22; i++) {
      this.clouds.push({
        x: Math.random(),
        y: 0.15 + Math.random() * 0.85,
        radius: 0.18 + Math.random() * 0.28,
        vx: (Math.random() * 0.012 + 0.004) * (Math.random() < 0.5 ? 1 : -1),
        vy: (Math.random() - 0.5) * 0.003,
        alpha: 0.035 + Math.random() * 0.06,
        phase: Math.random() * Math.PI * 2,
        tint: i % 3 === 0 ? [125, 175, 182] : [155, 175, 195],
      });
    }

    this.motes = [];
    for (let i = 0; i < 42; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        size: 1 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.014,
        vy: -0.004 - Math.random() * 0.01,
        alpha: 0.12 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  _resizeCanvas() {
    if (!this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muteBtn) {
      this.muteBtn.textContent = this.muted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật';
    }
  }

  show() {
    this.visible = true;
    this.container.classList.remove('hidden');
    this._resizeCanvas();
    this._lastTime = performance.now();
    this._startLoop();
  }

  hide() {
    this.visible = false;
    this.container.classList.add('hidden');
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _startLoop() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    const tick = (now) => {
      if (!this.visible) return;
      const dt = Math.min(0.1, (now - this._lastTime) / 1000);
      this._lastTime = now;
      this._renderMist(dt, now * 0.001);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _renderMist(dt, t) {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Subtle deep atmospheric glow behind title
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.02, w * 0.5, h * 0.5, w * 0.62);
    bgGrad.addColorStop(0, 'rgba(26, 44, 54, 0.24)');
    bgGrad.addColorStop(0.55, 'rgba(10, 15, 22, 0.14)');
    bgGrad.addColorStop(1, 'rgba(2, 3, 5, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Slow drifting volumetric mist clouds
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      c.y += (c.vy + Math.sin(t * 0.35 + c.phase) * 0.002) * dt;
      if (c.x < -0.35) c.x = 1.35;
      if (c.x > 1.35) c.x = -0.35;
      if (c.y < 0.05) c.y = 0.95;
      if (c.y > 1.05) c.y = 0.1;

      const cx = c.x * w;
      const cy = c.y * h;
      const r = c.radius * Math.max(w, h);
      const pulse = 0.8 + 0.2 * Math.sin(t * 0.45 + c.phase);
      const [cr, cg, cb] = c.tint;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(c.alpha * pulse).toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(c.alpha * 0.4 * pulse).toFixed(4)})`);
      grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating dust motes
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;

      const flicker = 0.55 + 0.45 * Math.sin(t * 1.4 + m.phase);
      ctx.fillStyle = `rgba(205, 228, 236, ${(m.alpha * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  dispose() {
    this.hide();
    window.removeEventListener('resize', this._onResize);
  }
}
