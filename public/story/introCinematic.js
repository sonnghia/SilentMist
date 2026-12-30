// 30-Second In-Engine 3D Cinematic Intro for Silent Mist (3 Scenes, Three.js + UI + Web Audio, 100% Vietnamese)
import * as THREE from 'three';
import { createMonsterModel } from '../models/monsterModel.js';
import { createChapterTextureSet } from '../generator/textures.js';

const INTRO_DURATION_SEC = 30.0;

const SUBTITLE_TIMELINE = [
  // Scene 1 (0–8s): Glitched 02:14 AM phone messages from Huy
  {
    start: 0.4,
    end: 3.4,
    speaker: '02:14 SÁNG • TIN NHẮN LẠ',
    text: 'Điện thoại rung dồn dập giữa đêm — tín hiệu chập chờn phát đi từ Trường THPT Sương Mù...',
  },
  {
    start: 3.5,
    end: 7.9,
    speaker: 'HUY (MẤT TÍCH)',
    text: '“Đừng báo công an... cánh cổng tự khóa rồi... nó đang nhại lại giọng tôi trong sương!”',
    urgent: true,
  },
  // Scene 2 (8–20s): 3D Camera Dolly-in through school gate into foggy corridor
  {
    start: 8.3,
    end: 13.8,
    speaker: 'DẪN CHUYỆN',
    text: 'Ngôi trường bỏ hoang bị phong tỏa từ năm 1994 chìm sâu trong màn sương lạnh ngắt...',
  },
  {
    start: 14.0,
    end: 19.7,
    speaker: 'DẪN CHUYỆN',
    text: 'Minh, Linh, Khoa và An mang theo đèn pin, bước qua cánh cổng sắt gỉ để tìm lại người bạn mất tích — Huy.',
  },
  // Scene 3 (20–30s): Gate slams shut, shadow with 2 white eyes darts across hallway, Chapter 1 title card
  {
    start: 20.1,
    end: 23.0,
    speaker: 'CẢNH BÁO',
    text: 'RẦM!! Cánh cổng sắt phía sau bất ngờ đóng sầm và tự khóa chặt!',
    urgent: true,
  },
  {
    start: 23.2,
    end: 26.2,
    speaker: 'LINH',
    text: '“Khoan đã... cuối hành lang vừa có bóng người! Hai mắt nó phát sáng trắng!”',
  },
  {
    start: 26.3,
    end: 30.0,
    speaker: '',
    text: '',
  },
];

export class IntroCinematic {
  constructor(container, audioEngine) {
    this.container = container;
    this.audio = audioEngine;
    this.active = false;
    this.rafId = null;
    this.elapsed = 0;
    this.lastTime = 0;

    this.isCoop = false;
    this.isHost = true;
    this.onSkipRequest = null;
    this.onComplete = null;
    this.completedOnce = false;

    // Audio cue triggers (fire once per playback)
    this.cuesFired = new Set();

    // Dedicated lightweight Three.js scene for Scenes 2 & 3
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.monsterRig = null;
    this.flickerLights = [];
    this.mistSprites = [];
    this.leftGatePivot = null;
    this.rightGatePivot = null;
    this.ownedGeos = [];
    this.ownedMats = [];
    this.ownedTexs = [];

    this._onKeyDown = (e) => {
      if (!this.active) return;
      if (e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        this._requestSkip();
      }
    };
    this._onResize = () => this._handleResize();
  }

  _trackGeo(g) {
    this.ownedGeos.push(g);
    return g;
  }

  _trackMat(m) {
    this.ownedMats.push(m);
    return m;
  }

  _trackTex(t) {
    this.ownedTexs.push(t);
    return t;
  }

  play({ isCoop = false, isHost = true, onSkipRequest = null, onComplete = null } = {}) {
    this.stop();

    this.active = true;
    this.completedOnce = false;
    this.elapsed = 0;
    this.cuesFired.clear();
    this.isCoop = Boolean(isCoop);
    this.isHost = Boolean(isHost);
    this.onSkipRequest = onSkipRequest;
    this.onComplete = onComplete;

    if (this.audio) {
      this.audio.init();
    }

    this._buildDOM();
    this._build3DScene();

    this.container.classList.remove('hidden');
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('resize', this._onResize);

    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  /**
   * Called by host skip / Co-op server INTRO_END broadcast / replay exit.
   */
  finish() {
    if (!this.active || this.completedOnce) return;
    this.completedOnce = true;
    const cb = this.onComplete;
    this.stop();
    if (typeof cb === 'function') cb();
  }

  stop() {
    this.active = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('resize', this._onResize);

    this._dispose3DScene();
    if (this.container) {
      this.container.classList.add('hidden');
      this.container.innerHTML = '';
    }
  }

  _requestSkip() {
    if (!this.active) return;
    if (this.isCoop && !this.isHost) {
      // Only host skips for everyone in Co-op
      if (this.els?.skipHint) {
        this.els.skipHint.textContent = 'Chỉ Chủ phòng mới có thể bỏ qua cho cả đội...';
      }
      return;
    }
    if (typeof this.onSkipRequest === 'function') {
      this.onSkipRequest();
    } else {
      this.finish();
    }
  }

  _buildDOM() {
    const canSkip = !this.isCoop || this.isHost;
    const skipLabel = canSkip ? 'Bỏ qua [SPACE]' : 'Đang phát Intro • Chờ chủ phòng...';

    this.container.innerHTML = `
      <div class="intro-stage" id="intro-stage">
        <div class="intro-3d-mount" id="intro-3d-mount"></div>
        <div class="intro-letterbox top"></div>
        <div class="intro-letterbox bottom"></div>
        <div class="intro-scanlines"></div>

        <!-- Scene 1 (0–8s): Glitched 02:14 AM Smartphone Overlay -->
        <div class="intro-phone-layer" id="intro-phone-layer">
          <div class="intro-phone-device" id="intro-phone-device">
            <div class="intro-phone-statusbar">
              <span>02:14</span>
              <span class="intro-phone-signal">▂▁✕ KHÔNG DỊCH VỤ • 14.7Hz</span>
              <span>🔋 4%</span>
            </div>
            <div class="intro-phone-contact">
              <div class="intro-phone-avatar">H</div>
              <div>
                <div class="intro-phone-name">Huy</div>
                <div class="intro-phone-status">Đang kết nối lại... • Trường THPT Sương Mù</div>
              </div>
            </div>
            <div class="intro-phone-chat">
              <div class="intro-sms" id="intro-sms-1">
                <div class="intro-sms-time">02:12</div>
                <div class="intro-sms-bubble">Tụi mày còn thức không? Tao vào trường quay tư liệu vụ 1994 rồi...</div>
              </div>
              <div class="intro-sms hidden" id="intro-sms-2">
                <div class="intro-sms-time">02:14</div>
                <div class="intro-sms-bubble urgent">Đừng báo công an... cánh cổng tự khóa rồi...</div>
              </div>
              <div class="intro-sms hidden" id="intro-sms-3">
                <div class="intro-sms-time">02:14</div>
                <div class="intro-sms-bubble urgent glitch-text">NÓ ĐANG NHẠI LẠI GIỌNG TÔI TRONG SƯƠNG!!</div>
              </div>
              <div class="intro-sms-typing hidden" id="intro-sms-4">
                <span>Huy đang nhập tin nhắn... [NHIỄU SÓNG RADIO]</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Scene 3 (26–30s): Chapter 1 Title Card -->
        <div class="intro-title-card hidden" id="intro-title-card">
          <div class="intro-title-kicker">DỰ ÁN SƯƠNG LẶNG • HỒ SƠ MỞ ĐẦU</div>
          <h1 class="intro-title-main">SILENT MIST</h1>
          <div class="intro-title-chapter">CHƯƠNG 1: DƯ ÂM LỚP HỌC</div>
        </div>

        <!-- Flash & Fade Overlay -->
        <div class="intro-fade-overlay" id="intro-fade-overlay"></div>

        <!-- Bottom Subtitles -->
        <div class="intro-subtitle-wrap" id="intro-subtitle-wrap">
          <div class="intro-subtitle-speaker" id="intro-sub-speaker"></div>
          <div class="intro-subtitle-text" id="intro-sub-text"></div>
        </div>

        <!-- Top-Left Progress & Bottom-Right Skip -->
        <div class="intro-progress-wrap">
          <div class="intro-progress-bar"><div class="intro-progress-fill" id="intro-progress-fill"></div></div>
        </div>

        <div class="intro-skip-wrap">
          <span class="intro-skip-hint" id="intro-skip-hint"></span>
          <button type="button" class="intro-skip-btn" id="intro-skip-btn" ${canSkip ? '' : 'disabled'}>
            ${skipLabel}
          </button>
        </div>
      </div>
    `;

    this.els = {
      stage: this.container.querySelector('#intro-stage'),
      mount3D: this.container.querySelector('#intro-3d-mount'),
      phoneLayer: this.container.querySelector('#intro-phone-layer'),
      phoneDevice: this.container.querySelector('#intro-phone-device'),
      sms2: this.container.querySelector('#intro-sms-2'),
      sms3: this.container.querySelector('#intro-sms-3'),
      sms4: this.container.querySelector('#intro-sms-4'),
      titleCard: this.container.querySelector('#intro-title-card'),
      fadeOverlay: this.container.querySelector('#intro-fade-overlay'),
      subWrap: this.container.querySelector('#intro-subtitle-wrap'),
      subSpeaker: this.container.querySelector('#intro-sub-speaker'),
      subText: this.container.querySelector('#intro-sub-text'),
      progressFill: this.container.querySelector('#intro-progress-fill'),
      skipBtn: this.container.querySelector('#intro-skip-btn'),
      skipHint: this.container.querySelector('#intro-skip-hint'),
    };

    this.els.skipBtn.addEventListener('click', () => this._requestSkip());
  }

  _build3DScene() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.els.mount3D.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161c26);
    this.scene.fog = new THREE.FogExp2(0x1b2330, 0.048);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
    this.camera.position.set(0, 1.65, 16.5);
    this.camera.lookAt(0, 1.55, -20);

    // Base lighting + cold moonlight + corridor flashlight glow
    this.scene.add(new THREE.AmbientLight(0x526582, 0.95));
    this.scene.add(new THREE.HemisphereLight(0x88a4cc, 0x1b212c, 0.75));

    const camFlash = new THREE.SpotLight(0xfff1d6, 9.5, 42, 0.56, 0.35, 0.65);
    camFlash.position.set(0.25, -0.15, 0);
    const camTarget = new THREE.Object3D();
    camTarget.position.set(0, -0.05, -14);
    this.camera.add(camFlash);
    this.camera.add(camTarget);
    camFlash.target = camTarget;
    this.scene.add(this.camera);

    const texSet = createChapterTextureSet(1);
    for (const k of Object.keys(texSet)) {
      if (texSet[k] && typeof texSet[k].dispose === 'function') {
        this._trackTex(texSet[k]);
      }
    }

    const wallMat = this._trackMat(
      new THREE.MeshStandardMaterial({ map: texSet.wall, roughness: 0.85, metalness: 0.08 })
    );
    const floorMat = this._trackMat(
      new THREE.MeshStandardMaterial({ map: texSet.floor, roughness: 0.82, metalness: 0.1 })
    );
    const ceilMat = this._trackMat(
      new THREE.MeshStandardMaterial({ map: texSet.ceiling, roughness: 0.92 })
    );
    const ironMat = this._trackMat(
      new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.55, metalness: 0.75 })
    );
    const lockerMat = this._trackMat(
      new THREE.MeshStandardMaterial({ map: texSet.locker, roughness: 0.62, metalness: 0.45 })
    );
    const doorMat = this._trackMat(
      new THREE.MeshStandardMaterial({ map: texSet.door, roughness: 0.75, metalness: 0.1 })
    );

    // Courtyard ground + long school corridor floor & ceiling (z from +20 to -32)
    const floor = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(14, 56)), floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, 0, -6);
    this.scene.add(floor);

    const ceiling = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(5.6, 40)), ceilMat);
    ceiling.rotation.x = Math.PI * 0.5;
    ceiling.position.set(0, 3.6, -12);
    this.scene.add(ceiling);

    // Corridor left & right walls (z from +8 to -30)
    const sideWallGeo = this._trackGeo(new THREE.BoxGeometry(0.3, 3.6, 38));
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.position.set(-2.7, 1.8, -11);
    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.position.set(2.7, 1.8, -11);
    this.scene.add(leftWall, rightWall);

    // Far end cross-hallway wall (creates T-intersection where Shadow darts across at z = -22!)
    const backWall = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(16, 3.6, 0.4)), wallMat);
    backWall.position.set(0, 1.8, -25.5);
    this.scene.add(backWall);

    // Entrance school archway & Rusted Iron Gate at z = +8.5
    const pillarGeo = this._trackGeo(new THREE.BoxGeometry(0.75, 4.1, 0.75));
    const pillarL = new THREE.Mesh(pillarGeo, wallMat);
    pillarL.position.set(-2.6, 2.05, 8.5);
    const pillarR = new THREE.Mesh(pillarGeo, wallMat);
    pillarR.position.set(2.6, 2.05, 8.5);
    const archBeam = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(6.0, 0.65, 0.85)), wallMat);
    archBeam.position.set(0, 3.85, 8.5);
    this.scene.add(pillarL, pillarR, archBeam);

    // Animated two-wing iron school gate (starts ajar so camera dollies through, then slams shut at 20s!)
    const buildGateWing = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 2.2, 0, 8.5);
      const frameTop = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.15, 0.1, 0.08)), ironMat);
      frameTop.position.set(-side * 1.08, 3.1, 0);
      const frameBot = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.15, 0.12, 0.08)), ironMat);
      frameBot.position.set(-side * 1.08, 0.25, 0);
      pivot.add(frameTop, frameBot);

      const barGeo = this._trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 3.05, 6));
      for (let b = 0; b < 7; b++) {
        const bar = new THREE.Mesh(barGeo, ironMat);
        bar.position.set(-side * (0.18 + b * 0.3), 1.68, 0);
        pivot.add(bar);
      }
      this.scene.add(pivot);
      return pivot;
    };

    this.leftGatePivot = buildGateWing(-1);
    this.rightGatePivot = buildGateWing(1);
    // Start gates wide open so camera passes cleanly through
    this.leftGatePivot.rotation.y = 1.25;
    this.rightGatePivot.rotation.y = -1.25;

    // School lockers & classroom doors lining the corridor
    const lockerGeo = this._trackGeo(new THREE.BoxGeometry(0.55, 2.05, 0.85));
    const doorGeo = this._trackGeo(new THREE.BoxGeometry(0.1, 2.4, 1.35));
    for (let z = 4; z >= -18; z -= 4.5) {
      const lk = new THREE.Mesh(lockerGeo, lockerMat);
      lk.position.set(-2.28, 1.025, z);
      this.scene.add(lk);

      const dr = new THREE.Mesh(doorGeo, doorMat);
      dr.position.set(2.52, 1.2, z - 1.2);
      this.scene.add(dr);
    }

    // Flickering fluorescent ceiling lights
    this.flickerLights = [];
    const tubeGeo = this._trackGeo(new THREE.BoxGeometry(0.16, 0.06, 1.35));
    for (let i = 0; i < 6; i++) {
      const z = 5 - i * 5.2;
      const tubeMat = this._trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd8ebff,
          emissive: 0xcbe4ff,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        })
      );
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.set(0, 3.52, z);
      this.scene.add(tube);

      const pl = new THREE.PointLight(0xc8e0ff, 2.8, 14, 1.15);
      pl.position.set(0, 3.25, z);
      this.scene.add(pl);

      this.flickerLights.push({
        tubeMat,
        light: pl,
        phase: i * 1.9 + 0.7,
        flickerHeavy: i % 2 === 1,
      });
    }

    // Floating mist billboards drifting slowly through the hallway
    this.mistSprites = [];
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 128;
    mistCanvas.height = 128;
    const mctx = mistCanvas.getContext('2d');
    const mg = mctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    mg.addColorStop(0, 'rgba(185, 205, 224, 0.26)');
    mg.addColorStop(0.55, 'rgba(145, 168, 192, 0.10)');
    mg.addColorStop(1, 'rgba(120, 140, 165, 0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 128, 128);
    const mistTex = this._trackTex(new THREE.CanvasTexture(mistCanvas));
    const mistMat = this._trackMat(
      new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    for (let i = 0; i < 18; i++) {
      const sp = new THREE.Sprite(mistMat);
      sp.position.set((Math.random() - 0.5) * 4.4, 0.7 + Math.random() * 2.0, 12 - i * 2.0);
      const s = 2.8 + Math.random() * 2.4;
      sp.scale.set(s, s * 0.65, 1);
      this.scene.add(sp);
      this.mistSprites.push({
        sprite: sp,
        baseX: sp.position.x,
        speed: 0.35 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Chapter 1 "Bóng Đen Hành Lang" with 2 dimly glowing white eyes for Scene 3 silhouette pass!
    this.monsterRig = createMonsterModel('shadow');
    this.monsterRig.group.position.set(-5.8, 0, -21.5);
    this.monsterRig.group.rotation.y = Math.PI * 0.5;
    this.monsterRig.group.visible = false;
    this.scene.add(this.monsterRig.group);
  }

  _dispose3DScene() {
    if (this.monsterRig && typeof this.monsterRig.dispose === 'function') {
      this.monsterRig.dispose();
    }
    this.monsterRig = null;

    for (const g of this.ownedGeos) g.dispose();
    for (const m of this.ownedMats) m.dispose();
    for (const t of this.ownedTexs) t.dispose();
    this.ownedGeos = [];
    this.ownedMats = [];
    this.ownedTexs = [];
    this.flickerLights = [];
    this.mistSprites = [];

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
  }

  _handleResize() {
    if (!this.renderer || !this.camera) return;
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _fireOnce(key, fn) {
    if (this.cuesFired.has(key)) return;
    this.cuesFired.add(key);
    try {
      fn();
    } catch {
      // Ignore audio errors before unlock
    }
  }

  _playPhoneBuzz() {
    const a = this.audio;
    if (!a || !a._ensureRunning || !a._ensureRunning()) return;
    const ctx = a.ctx;
    const now = ctx.currentTime;
    // Double phone vibration + brief radio static burst
    [0, 0.24].forEach((offset) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, now + offset);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(0.16, now + offset + 0.02);
      g.gain.setValueAtTime(0.14, now + offset + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(lp);
      lp.connect(g);
      g.connect(a.sfxBus);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  _playRadioStatic(duration = 0.45, gainLevel = 0.18) {
    const a = this.audio;
    if (!a || !a._ensureRunning || !a._ensureRunning() || !a.noiseBuffer) return;
    const ctx = a.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = a.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.linearRampToValueAtTime(2800, now + duration);
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainLevel, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(bp);
    bp.connect(g);
    g.connect(a.sfxBus);
    src.start(now, Math.random() * 2, duration + 0.05);
  }

  _playGateSlam() {
    const a = this.audio;
    if (!a || !a._ensureRunning || !a._ensureRunning()) return;
    const ctx = a.ctx;
    const now = ctx.currentTime;

    // Deep sub-bass iron impact slam
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.65, now + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    sub.connect(sg);
    sg.connect(a.sfxBus);
    sub.start(now);
    sub.stop(now + 0.68);

    // Metallic clank rattle
    if (a.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = a.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 920;
      bp.Q.value = 3.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.45, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(a.sfxBus);
      src.start(now, 0.2, 0.5);
    }
  }

  _playStingerChord() {
    const a = this.audio;
    if (!a || !a._ensureRunning || !a._ensureRunning()) return;
    const ctx = a.ctx;
    const now = ctx.currentTime;
    // Eerie dissonant horror violin/synth sting when Shadow glides across hallway
    [146.8, 155.6, 293.7, 311.1].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, now + 2.4);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(320, now + 2.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.095, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      osc.connect(lp);
      lp.connect(g);
      g.connect(a.sfxBus);
      osc.start(now);
      osc.stop(now + 2.7);
    });
  }

  _updateSubtitles(t) {
    let activeSub = null;
    for (const s of SUBTITLE_TIMELINE) {
      if (t >= s.start && t <= s.end) {
        activeSub = s;
        break;
      }
    }
    if (activeSub && activeSub.text) {
      this.els.subWrap.classList.remove('hidden');
      this.els.subSpeaker.textContent = activeSub.speaker || '';
      this.els.subText.textContent = activeSub.text;
      this.els.subText.classList.toggle('is-urgent', Boolean(activeSub.urgent));
    } else {
      this.els.subWrap.classList.add('hidden');
    }
  }

  _loop(now) {
    if (!this.active) return;
    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const t = this.elapsed;
    if (t >= INTRO_DURATION_SEC) {
      this.finish();
      return;
    }

    // Progress bar
    this.els.progressFill.style.width = `${Math.min(100, (t / INTRO_DURATION_SEC) * 100).toFixed(2)}%`;
    this._updateSubtitles(t);

    // Subtle dark ambient bed throughout intro
    if (this.audio) {
      this.audio.setAmbientState({ active: true, isBlackout: false, isChase: t >= 20 && t < 26.5, monsterDist: t >= 21 ? 8 : 30 });
    }

    // =========================================================================
    // SCENE 1 (0–8s): Glitched 02:14 AM Phone UI + Radio Static + Buzz
    // =========================================================================
    if (t < 8.0) {
      this.els.phoneLayer.style.opacity = t > 7.1 ? String(Math.max(0, 1 - (t - 7.1) / 0.9)) : '1';
      this.els.phoneLayer.classList.remove('hidden');
      this.els.titleCard.classList.add('hidden');

      this._fireOnce('buzz1', () => this._playPhoneBuzz());
      if (t >= 2.2) {
        this.els.sms2.classList.remove('hidden');
        this._fireOnce('buzz2', () => {
          this._playPhoneBuzz();
          this._playRadioStatic(0.32, 0.14);
        });
      }
      if (t >= 4.2) {
        this.els.sms3.classList.remove('hidden');
        this._fireOnce('static3', () => {
          this._playPhoneBuzz();
          this._playRadioStatic(0.55, 0.22);
        });
      }
      if (t >= 5.8) {
        this.els.sms4.classList.remove('hidden');
        this._fireOnce('static4', () => this._playRadioStatic(0.42, 0.16));
      }

      // Glitch micro-jitter on phone
      const glitching = (t > 3.9 && t < 4.5) || (t > 6.2 && t < 6.8);
      this.els.phoneDevice.classList.toggle('is-glitching', glitching);
    } else {
      this.els.phoneLayer.classList.add('hidden');
    }

    // =========================================================================
    // SCENE 2 (8–20s): 3D Camera Dolly-in through Iron Gate into School Hallway
    // =========================================================================
    let shakeX = 0;
    let shakeY = 0;

    if (t < 20.0) {
      const p = Math.max(0, Math.min(1, (t - 8.0) / 12.0));
      // Smooth ease-in-out dolly from courtyard (z=15.5) through gate (z=8.5) deep into corridor (z=-3.5)
      const smoothP = p * p * (3 - 2 * p);
      const camZ = 15.5 - smoothP * 19.0;
      const walkBob = Math.sin(t * 2.6) * 0.045;
      const swayX = Math.sin(t * 1.1) * 0.12;
      this.camera.position.set(swayX, 1.62 + walkBob, camZ);
      this.camera.lookAt(Math.sin(t * 0.55) * 0.35, 1.52 + Math.cos(t * 0.8) * 0.05, camZ - 12);

      // Keep iron gates open until 20s
      if (this.leftGatePivot) this.leftGatePivot.rotation.y = 1.25;
      if (this.rightGatePivot) this.rightGatePivot.rotation.y = -1.25;

      // Subtle eerie radio static crackle at scene transition
      if (t >= 8.0) {
        this._fireOnce('scene2-enter', () => this._playRadioStatic(0.35, 0.12));
      }
    } else {
      // =========================================================================
      // SCENE 3 (20–30s): Gate Slams Behind + Shake + Shadow Glides + Title Card
      // =========================================================================
      const s3 = t - 20.0;

      // 20.0s: Slam iron gate shut + camera shake
      this._fireOnce('gate-slam', () => this._playGateSlam());
      if (this.leftGatePivot) {
        this.leftGatePivot.rotation.y = Math.max(0, 1.25 - s3 * 6.5);
      }
      if (this.rightGatePivot) {
        this.rightGatePivot.rotation.y = Math.min(0, -1.25 + s3 * 6.5);
      }

      if (s3 < 0.75) {
        const mag = (1 - s3 / 0.75) * 0.16;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }

      const camZ = -3.5 - Math.min(3.2, s3 * 0.45);
      this.camera.position.set(shakeX, 1.62 + shakeY, camZ);
      this.camera.lookAt(shakeX * 0.5, 1.58 + shakeY * 0.5, -23.0);

      // 22.0s–25.6s: Shadow Monster with 2 glowing white eyes glides swiftly across far hallway!
      if (this.monsterRig) {
        if (s3 >= 2.0 && s3 <= 5.6) {
          this._fireOnce('shadow-stinger', () => this._playStingerChord());
          this.monsterRig.group.visible = true;
          const mFrac = (s3 - 2.0) / 3.4;
          // Emerges from left corridor wall, pauses 0.3s staring straight at camera, then darts right & vanishes!
          let mx = -4.2 + mFrac * 8.8;
          let rotY = Math.PI * 0.5;
          if (mFrac > 0.38 && mFrac < 0.58) {
            // Brief spine-chilling glance toward camera showing 2 white glowing eyes!
            mx = -0.35 + (mFrac - 0.38) * 1.4;
            rotY = 0; // face +Z straight toward camera!
          }
          this.monsterRig.group.position.set(mx, 0, -21.2);
          this.monsterRig.group.rotation.y = rotY;
          this.monsterRig.update(dt, { state: 'chase', speed: 4.5, stunProgress: 0 });
        } else {
          this.monsterRig.group.visible = false;
        }
      }

      // 25.8s–30.0s: Show dramatic Title Card "SILENT MIST - CHƯƠNG 1: DƯ ÂM LỚP HỌC"
      if (s3 >= 5.8) {
        this.els.titleCard.classList.remove('hidden');
        const cardAlpha = Math.min(1, (s3 - 5.8) / 0.85);
        this.els.titleCard.style.opacity = String(cardAlpha);
      }
    }

    // Fade in/out transitions
    let fade = 0;
    if (t < 0.6) fade = 1 - t / 0.6;
    else if (t > 7.6 && t < 8.4) fade = 1 - Math.abs(t - 8.0) / 0.4;
    else if (t > 28.8) fade = (t - 28.8) / 1.2;
    this.els.fadeOverlay.style.opacity = String(Math.max(0, Math.min(1, fade)));

    // Animate ceiling fluorescent lights flickering
    for (const fl of this.flickerLights) {
      const wave = Math.sin(t * 7.5 + fl.phase) * Math.sin(t * 19.3 + fl.phase);
      const dip = fl.flickerHeavy && wave > 0.55 ? 0.15 : 1.0;
      const slamBlackout = t >= 20.0 && t < 20.4 ? 0.1 : 1.0;
      const factor = dip * slamBlackout;
      fl.light.intensity = 2.8 * factor;
      fl.tubeMat.emissiveIntensity = 1.5 * factor;
    }

    // Animate drifting mist sprites
    for (const ms of this.mistSprites) {
      ms.sprite.position.x = ms.baseX + Math.sin(t * ms.speed + ms.phase) * 0.55;
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }
}
