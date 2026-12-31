// Procedural 3D Horror Audio Engine using pure Web Audio API (zero external audio files)

function isFiniteVec3(v) {
  return (
    v &&
    Number.isFinite(v.x) &&
    Number.isFinite(v.y) &&
    Number.isFinite(v.z)
  );
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.ambientBus = null;
    this.musicBus = null;
    this.sfxBus = null;

    this.muted = false;
    this.masterVolume = 0.85;
    this.initialized = false;

    // Cached procedural buffers & waveshapers
    this.noiseBuffer = null;
    this.pinkNoiseBuffer = null;
    this.distortionCurve = null;
    this.softClipCurve = null;

    // Continuous ambient / chase / breathing nodes
    this.ambientNodes = null;
    this.chaseNodes = null;
    this.chaseGain = null;
    this.breathGain = null;

    // Timers for dynamic procedural loops
    this.heartbeatTimer = null;
    this.nextHeartbeatAt = 0;
    this.chasePulseTimer = null;
    this.chaseStep = 0;
    this.creakTimer = null;
    this.dripTimer = null;
    this.breathTimer = null;
    this.nextBreathAt = 0;

    // Footstep stereo alternation for local player & tracked listener position for 3D ambient cues
    this.footSide = 1;
    this.listenerPos = { x: 0, y: 1.62, z: 0 };

    // Desired state (cached even before AudioContext unlock)
    this.ambientState = {
      active: false,
      isBlackout: false,
      isChase: false,
      monsterDist: 999,
      exhausted: false,
      hasHospitalAlarm: false,
      hasTrailingBlackout: false,
      isMine: false,
      isDoomsday: false,
    };
    this.lastChasePulseAt = 0;
  }

  /**
   * Call on first user gesture (click / keydown) to create or resume AudioContext.
   */
  init() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return false;
      }

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 8;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      this.ambientBus = this.ctx.createGain();
      this.ambientBus.gain.value = 0.85;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.9;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 1.0;

      this.ambientBus.connect(this.masterGain);
      this.musicBus.connect(this.masterGain);
      this.sfxBus.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.noiseBuffer = this._createWhiteNoiseBuffer(3.0);
      this.pinkNoiseBuffer = this._createPinkNoiseBuffer(4.0);
      this.distortionCurve = this._makeDistortionCurve(140);
      this.softClipCurve = this._makeDistortionCurve(28);

      this.initialized = true;
      this._buildContinuousLayers();
      this._startSchedulers();
      this._applyAmbientState();
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return true;
  }

  _isReady() {
    return Boolean(this.ctx && this.ctx.state !== 'closed' && this.initialized);
  }

  _ensureRunning() {
    if (!this._isReady()) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _createWhiteNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _createPinkNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  _makeDistortionCurve(amount = 50) {
    const samples = 4096;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /**
   * Create a 3D HRTF spatial PannerNode positioned in world space.
   */
  _createPanner(pos, refDistance = 1.6, maxDistance = 28, rolloffFactor = 1.35) {
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDistance;
    panner.maxDistance = maxDistance;
    panner.rolloffFactor = rolloffFactor;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;
    panner.coneOuterGain = 0;

    const px = isFiniteVec3(pos) ? pos.x : 0;
    const py = isFiniteVec3(pos) ? pos.y : 0;
    const pz = isFiniteVec3(pos) ? pos.z : 0;

    const now = this.ctx.currentTime;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(px, now);
      panner.positionY.setValueAtTime(py, now);
      panner.positionZ.setValueAtTime(pz, now);
    } else if (typeof panner.setPosition === 'function') {
      panner.setPosition(px, py, pz);
    }

    panner.connect(this.sfxBus);
    return panner;
  }

  /**
   * Update 3D AudioListener transform every frame.
   */
  updateListener(pos, forward, up) {
    if (!this._isReady()) return;
    const listener = this.ctx.listener;
    if (!listener) return;

    const now = this.ctx.currentTime;
    if (isFiniteVec3(pos)) {
      this.listenerPos.x = pos.x;
      this.listenerPos.y = pos.y;
      this.listenerPos.z = pos.z;
      if (listener.positionX) {
        listener.positionX.setTargetAtTime(pos.x, now, 0.015);
        listener.positionY.setTargetAtTime(pos.y, now, 0.015);
        listener.positionZ.setTargetAtTime(pos.z, now, 0.015);
      } else if (typeof listener.setPosition === 'function') {
        listener.setPosition(pos.x, pos.y, pos.z);
      }
    }

    if (isFiniteVec3(forward)) {
      const ux = isFiniteVec3(up) ? up.x : 0;
      const uy = isFiniteVec3(up) ? up.y : 1;
      const uz = isFiniteVec3(up) ? up.z : 0;

      if (listener.forwardX) {
        listener.forwardX.setTargetAtTime(forward.x, now, 0.015);
        listener.forwardY.setTargetAtTime(forward.y, now, 0.015);
        listener.forwardZ.setTargetAtTime(forward.z, now, 0.015);
        listener.upX.setTargetAtTime(ux, now, 0.015);
        listener.upY.setTargetAtTime(uy, now, 0.015);
        listener.upZ.setTargetAtTime(uz, now, 0.015);
      } else if (typeof listener.setOrientation === 'function') {
        listener.setOrientation(forward.x, forward.y, forward.z, ux, uy, uz);
      }
    }
  }

  /**
   * Build continuous dark ambient drone + corridor wind + chase tension layers.
   */
  _buildContinuousLayers() {
    if (!this.ctx || this.ambientNodes) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Dark Ambient Drone Layer
    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, now);
    ambientGain.connect(this.ambientBus);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(140, now);
    droneFilter.Q.setValueAtTime(2.5, now);
    droneFilter.connect(ambientGain);

    const subOsc1 = ctx.createOscillator();
    subOsc1.type = 'sine';
    subOsc1.frequency.setValueAtTime(36.7, now); // D1
    const subGain1 = ctx.createGain();
    subGain1.gain.value = 0.24;
    subOsc1.connect(subGain1);
    subGain1.connect(droneFilter);

    const subOsc2 = ctx.createOscillator();
    subOsc2.type = 'triangle';
    subOsc2.frequency.setValueAtTime(54.8, now); // detuned ~A1
    const subGain2 = ctx.createGain();
    subGain2.gain.value = 0.11;
    subOsc2.connect(subGain2);
    subGain2.connect(droneFilter);

    // Subtle beating tension harmonic (becomes darker/dissonant in blackout)
    const eerieOsc = ctx.createOscillator();
    eerieOsc.type = 'sawtooth';
    eerieOsc.frequency.setValueAtTime(77.8, now); // Eb2 tritone/minor tension
    const eerieFilter = ctx.createBiquadFilter();
    eerieFilter.type = 'bandpass';
    eerieFilter.frequency.setValueAtTime(190, now);
    eerieFilter.Q.setValueAtTime(5.0, now);
    const eerieGain = ctx.createGain();
    eerieGain.gain.setValueAtTime(0.025, now);
    eerieOsc.connect(eerieFilter);
    eerieFilter.connect(eerieGain);
    eerieGain.connect(ambientGain);

    // Slow LFO modulating drone cutoff for breathing corridor resonance
    const droneLfo = ctx.createOscillator();
    droneLfo.type = 'sine';
    droneLfo.frequency.setValueAtTime(0.11, now);
    const droneLfoGain = ctx.createGain();
    droneLfoGain.gain.value = 45;
    droneLfo.connect(droneLfoGain);
    droneLfoGain.connect(droneFilter.frequency);

    // Eerie corridor wind / hollow air loop
    const windSource = ctx.createBufferSource();
    windSource.buffer = this.pinkNoiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(340, now);
    windFilter.Q.setValueAtTime(3.2, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.07, now);
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 140;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.16, now);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientGain);

    subOsc1.start(now);
    subOsc2.start(now);
    eerieOsc.start(now);
    droneLfo.start(now);
    windSource.start(now);
    windLfo.start(now);

    this.ambientNodes = {
      ambientGain,
      droneFilter,
      subOsc1,
      subOsc2,
      eerieOsc,
      eerieGain,
      droneLfo,
      windSource,
      windFilter,
      windGain,
      windLfo,
    };

    // 2. Intense Chase Tension Layer (crossfaded during chase / blackout climax)
    this.chaseGain = ctx.createGain();
    this.chaseGain.gain.setValueAtTime(0.0001, now);
    this.chaseGain.connect(this.musicBus);

    const chaseFilter = ctx.createBiquadFilter();
    chaseFilter.type = 'bandpass';
    chaseFilter.frequency.setValueAtTime(520, now);
    chaseFilter.Q.setValueAtTime(3.8, now);

    const chaseShaper = ctx.createWaveShaper();
    chaseShaper.curve = this.softClipCurve;

    const tensionOsc1 = ctx.createOscillator();
    tensionOsc1.type = 'sawtooth';
    tensionOsc1.frequency.setValueAtTime(146.8, now); // D3
    const tensionOsc2 = ctx.createOscillator();
    tensionOsc2.type = 'sawtooth';
    tensionOsc2.frequency.setValueAtTime(155.6, now); // Eb3 dissonant minor 2nd
    const tensionOsc3 = ctx.createOscillator();
    tensionOsc3.type = 'sawtooth';
    tensionOsc3.frequency.setValueAtTime(207.7, now); // Ab3 tritone

    const tensionMix = ctx.createGain();
    tensionMix.gain.value = 0.095;

    const chaseSweepLfo = ctx.createOscillator();
    chaseSweepLfo.type = 'triangle';
    chaseSweepLfo.frequency.setValueAtTime(0.45, now);
    const chaseSweepGain = ctx.createGain();
    chaseSweepGain.gain.value = 280;
    chaseSweepLfo.connect(chaseSweepGain);
    chaseSweepGain.connect(chaseFilter.frequency);

    tensionOsc1.connect(tensionMix);
    tensionOsc2.connect(tensionMix);
    tensionOsc3.connect(tensionMix);
    tensionMix.connect(chaseShaper);
    chaseShaper.connect(chaseFilter);
    chaseFilter.connect(this.chaseGain);

    tensionOsc1.start(now);
    tensionOsc2.start(now);
    tensionOsc3.start(now);
    chaseSweepLfo.start(now);

    this.chaseNodes = {
      chaseFilter,
      tensionOsc1,
      tensionOsc2,
      tensionOsc3,
      chaseSweepLfo,
    };

    // 3. Dedicated bus for exhausted breathing
    this.breathGain = ctx.createGain();
    this.breathGain.gain.setValueAtTime(0.0001, now);
    this.breathGain.connect(this.sfxBus);
  }

  _startSchedulers() {
    if (this.heartbeatTimer) return;

    // Combined lightweight scheduler (60ms tick) for heartbeat, chase industrial pulse, and exhausted breathing
    this.heartbeatTimer = setInterval(() => {
      if (!this._isReady() || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const st = this.ambientState;
      if (!st.active) return;

      // Dynamic Heartbeat (< 18m down to 2m)
      const dist = Number.isFinite(st.monsterDist) ? st.monsterDist : 999;
      if (dist < 18) {
        const proximity = clamp((18 - dist) / 16, 0, 1); // 0 at 18m -> 1 at 2m
        const interval = 1.08 - proximity * 0.69; // 1.08s (~55 BPM) -> 0.39s (~154 BPM)
        if (now >= this.nextHeartbeatAt) {
          this._triggerHeartbeat(0.08 + proximity * 0.65, proximity);
          this.nextHeartbeatAt = now + interval;
        }
      }

      // Exhausted heavy breathing cycle
      if (st.exhausted && now >= this.nextBreathAt) {
        this._triggerExhaustedBreath();
        this.nextBreathAt = now + 1.12;
      }
    }, 60);

    // Driving industrial pulse for chase music (accelerated on Màn 30 trailing blackout & Màn 50 Đêm Tận)
    this.chasePulseTimer = setInterval(() => {
      if (!this._isReady() || this.ctx.state !== 'running') return;
      const st = this.ambientState;
      const pulseActive =
        st.active &&
        (st.isChase || st.hasTrailingBlackout || st.hasHospitalAlarm || st.isDoomsday);
      if (!pulseActive) return;

      const now = this.ctx.currentTime;
      const stepInterval = st.isDoomsday
        ? 0.135
        : st.hasTrailingBlackout
          ? (st.isChase ? 0.145 : 0.175)
          : st.hasHospitalAlarm && !st.isChase
            ? 0.23
            : 0.185;
      if (now - this.lastChasePulseAt < stepInterval) return;
      this.lastChasePulseAt = now;
      this._triggerChasePulse(this.chaseStep++);
    }, 35);

    // Occasional distant eerie metallic creak / corridor groan
    const scheduleNextCreak = () => {
      const tenseClimax =
        this.ambientState.isBlackout ||
        this.ambientState.hasHospitalAlarm ||
        this.ambientState.hasTrailingBlackout ||
        this.ambientState.isDoomsday;
      const delayMs = tenseClimax
        ? 6500 + Math.random() * 8500
        : 10000 + Math.random() * 14000;
      this.creakTimer = setTimeout(() => {
        if (this._isReady() && this.ctx.state === 'running' && this.ambientState.active) {
          this._triggerDistantCreak();
        }
        if (this.initialized) {
          scheduleNextCreak();
        }
      }, delayMs);
    };
    scheduleNextCreak();

    // Chapter 4 (Hầm Mỏ & Cống Ngầm): periodic echoing 3D cavernous water droplets
    const scheduleNextDrip = () => {
      const delayMs = 1500 + Math.random() * 2600;
      this.dripTimer = setTimeout(() => {
        if (
          this._isReady() &&
          this.ctx.state === 'running' &&
          this.ambientState.active &&
          this.ambientState.isMine
        ) {
          this._triggerMineWaterDrip();
        }
        if (this.initialized) {
          scheduleNextDrip();
        }
      }, delayMs);
    };
    scheduleNextDrip();
  }

  _applyAmbientState() {
    if (!this._isReady() || !this.ambientNodes) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const st = this.ambientState;
    const isClimax =
      st.isBlackout || st.hasHospitalAlarm || st.hasTrailingBlackout || st.isDoomsday;

    const targetAmbient = st.active ? (st.isDoomsday ? 0.98 : isClimax ? 0.92 : st.isMine ? 0.78 : 0.72) : 0.0001;
    this.ambientNodes.ambientGain.gain.setTargetAtTime(targetAmbient, now, 0.65);

    // Darker, tenser tone during blackout (Màn 10), hospital alarm (Màn 20), trailing blackout (Màn 30), mine (Ch4), or Đêm Tận (Màn 50)
    this.ambientNodes.subOsc1.frequency.setTargetAtTime(
      st.isDoomsday ? 30.87 : isClimax ? 32.7 : st.isMine ? 34.6 : 36.7,
      now,
      0.8
    );
    this.ambientNodes.subOsc2.frequency.setTargetAtTime(
      st.isDoomsday ? 43.65 : st.hasHospitalAlarm ? 49.0 : isClimax ? 46.2 : st.isMine ? 51.9 : 54.8,
      now,
      0.8
    );
    this.ambientNodes.eerieGain.gain.setTargetAtTime(
      st.isDoomsday ? 0.095 : isClimax ? 0.068 : st.isMine ? 0.032 : 0.024,
      now,
      0.8
    );
    this.ambientNodes.windGain.gain.setTargetAtTime(
      st.isDoomsday ? 0.28 : st.hasTrailingBlackout ? 0.26 : isClimax ? 0.24 : st.isMine ? 0.17 : 0.14,
      now,
      0.8
    );
    this.ambientNodes.droneFilter.frequency.setTargetAtTime(
      st.isDoomsday ? 235 : isClimax ? 195 : st.isMine ? 125 : 135,
      now,
      0.8
    );

    // Crossfade chase / climax / Đêm Tận tension layer smoothly
    let chaseLevel = 0.0001;
    if (st.active) {
      if (st.isDoomsday) {
        chaseLevel = st.isChase ? 1.0 : 0.82;
      } else if (st.isChase) {
        chaseLevel = st.hasTrailingBlackout ? 0.98 : isClimax ? 0.95 : 0.78;
      } else if (st.hasTrailingBlackout) {
        chaseLevel = 0.56;
      } else if (st.hasHospitalAlarm) {
        chaseLevel = 0.42;
      }
    }
    this.chaseGain.gain.setTargetAtTime(chaseLevel, now, st.isChase || st.isDoomsday ? 0.4 : 1.0);

    // Exhausted breathing bus fade
    const breathLevel = st.active && st.exhausted ? 0.85 : 0.0001;
    this.breathGain.gain.setTargetAtTime(breathLevel, now, 0.25);
  }

  /**
   * Update ambient/horror dynamic state each tick or whenever flags change.
   */
  setAmbientState({
    active,
    isBlackout,
    isChase,
    monsterDist,
    exhausted,
    hasHospitalAlarm,
    hasTrailingBlackout,
    isMine,
    isDoomsday,
  } = {}) {
    if (typeof active === 'boolean') this.ambientState.active = active;
    if (typeof isBlackout === 'boolean') this.ambientState.isBlackout = isBlackout;
    if (typeof isChase === 'boolean') this.ambientState.isChase = isChase;
    if (typeof monsterDist === 'number' && Number.isFinite(monsterDist)) {
      this.ambientState.monsterDist = monsterDist;
    }
    if (typeof exhausted === 'boolean') this.ambientState.exhausted = exhausted;
    if (typeof hasHospitalAlarm === 'boolean') {
      this.ambientState.hasHospitalAlarm = hasHospitalAlarm;
    }
    if (typeof hasTrailingBlackout === 'boolean') {
      this.ambientState.hasTrailingBlackout = hasTrailingBlackout;
    }
    if (typeof isMine === 'boolean') {
      this.ambientState.isMine = isMine;
    }
    if (typeof isDoomsday === 'boolean') {
      this.ambientState.isDoomsday = isDoomsday;
    }

    this._applyAmbientState();
  }

  _triggerHeartbeat(volume, proximity) {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const thump = (offset, startFreq, endFreq, gainPeak) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + 0.11);

      filter.type = 'lowpass';
      filter.frequency.value = 140 + proximity * 70;

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);

      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    };

    // Classic lub-dub double beat
    thump(0, 68 + proximity * 14, 34, volume);
    thump(0.14 - proximity * 0.03, 58 + proximity * 10, 30, volume * 0.68);
  }

  _triggerChasePulse(step) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const isAccent = step % 4 === 0;
    const isHalf = step % 2 === 0;

    // Driving industrial sub-pulse
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const baseFreq = isAccent ? 58 : isHalf ? 55 : 49;
    osc.type = isAccent ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.13);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isAccent ? 320 : 190, now);

    const peak = isAccent ? 0.42 : isHalf ? 0.25 : 0.16;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(this.chaseGain);

    osc.start(now);
    osc.stop(now + 0.17);

    // Metallic industrial percussion tick on offbeats
    if (step % 2 === 1) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = step % 4 === 3 ? 2100 : 1450;
      bp.Q.value = 6.0;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.09, now + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.chaseGain);
      noise.start(now, Math.random() * 1.5, 0.09);
    }
  }

  _triggerExhaustedBreath() {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const makePhase = (offset, duration, freq, peak) => {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, now + offset);
      bp.Q.value = 2.6;

      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(freq * 2.1, now + offset);
      bp2.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + duration * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);

      src.connect(bp);
      src.connect(bp2);
      bp.connect(g);
      bp2.connect(g);
      g.connect(this.breathGain);

      src.start(now + offset, Math.random() * 2.0, duration + 0.04);
    };

    // Heavy gasping inhale followed by strained exhale
    makePhase(0.0, 0.38, 760, 0.22);
    makePhase(0.45, 0.56, 540, 0.30);
  }

  _triggerDistantCreak() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 1.1 + Math.random() * 1.4;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const startFreq = 160 + Math.random() * 220;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * (0.65 + Math.random() * 0.25), now + dur);

    // Subtle wobble for rusted metal stress
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4 + Math.random() * 6;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 18;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 780 + Math.random() * 600;
    bp.Q.value = 12;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.connect(bp);
    bp.connect(gain);
    if (panner) {
      panner.pan.value = Math.random() * 1.6 - 0.8;
      gain.connect(panner);
      panner.connect(this.ambientBus);
    } else {
      gain.connect(this.ambientBus);
    }

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  /**
   * Chapter 4 (Hầm Mỏ & Cống Ngầm): Echoing 3D cavernous water droplet in the dark.
   */
  _triggerMineWaterDrip() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const angle = Math.random() * Math.PI * 2;
    const dist = 3.0 + Math.random() * 10.0;
    const dropPos = {
      x: this.listenerPos.x + Math.cos(angle) * dist,
      y: this.listenerPos.y - 0.6 + Math.random() * 1.6,
      z: this.listenerPos.z + Math.sin(angle) * dist,
    };

    const panner = this._createPanner(dropPos, 2.2, 26, 1.15);
    const baseFreq = 820 + Math.random() * 640;

    // Primary water bubble "plip" + 3 damp cavern reflections
    const echoes = [
      { delay: 0.0, vol: 0.22, freqScale: 1.0 },
      { delay: 0.16, vol: 0.095, freqScale: 0.96 },
      { delay: 0.34, vol: 0.045, freqScale: 0.92 },
      { delay: 0.56, vol: 0.02, freqScale: 0.88 },
    ];

    echoes.forEach((e) => {
      const t = now + e.delay;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * e.freqScale, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.92 * e.freqScale, t + 0.036);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = baseFreq * 1.35 * e.freqScale;
      bp.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(e.vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      osc.connect(bp);
      bp.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  /**
   * Player footsteps: subtle stereo for local player, 3D HRTF spatial for remote teammates.
   */
  playFootstep(pos, isRun = false, isLocal = false) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const out = !isLocal && isFiniteVec3(pos)
      ? this._createPanner(pos, 1.4, 22, 1.5)
      : (() => {
          if (ctx.createStereoPanner) {
            const sp = ctx.createStereoPanner();
            this.footSide = -this.footSide;
            sp.pan.value = this.footSide * 0.16;
            sp.connect(this.sfxBus);
            return sp;
          }
          return this.sfxBus;
        })();

    const vol = isLocal ? (isRun ? 0.22 : 0.12) : (isRun ? 0.42 : 0.24);
    const pitchJitter = 0.9 + Math.random() * 0.22;

    // Heel thud
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((isRun ? 125 : 102) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.065);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(vol, now + 0.006);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(thudGain);
    thudGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.09);

    // Tile scuff noise
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (isRun ? 1150 : 880) * pitchJitter;
    bp.Q.value = 1.6;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.01);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noise.start(now, Math.random() * 2.0, 0.08);
  }

  /**
   * Heavy 3D spatial monster footstep thud.
   */
  playMonsterFootstep(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const panner = this._createPanner(pos, 2.4, 34, 1.15);

    const jitter = 0.92 + Math.random() * 0.16;

    // Deep sub-bass stomp
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(84 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.22);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.75, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.3);

    // Gritty floor vibration + dust crunch
    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340 * jitter, now);
    lp.frequency.exponentialRampToValueAtTime(95, now + 0.2);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.45, now + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    noise.connect(lp);
    lp.connect(ng);
    ng.connect(panner);
    noise.start(now, Math.random() * 2.5, 0.25);
  }

  /**
   * 3D spatial eerie monster growl / guttural whisper.
   */
  playMonsterGrowl(pos, intensity = 0.7) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const power = clamp(intensity, 0.2, 1.0);
    const dur = 0.85 + power * 0.65;
    const panner = this._createPanner(pos, 2.2, 32, 1.2);

    // Guttural vocal cord rumble
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(72 + Math.random() * 18, now);
    osc.frequency.linearRampToValueAtTime(52, now + dur);

    // Throat rattle FM
    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.value = 24 + power * 14;
    const modG = ctx.createGain();
    modG.gain.value = 18 + power * 16;
    mod.connect(modG);
    modG.connect(osc.frequency);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(320 + power * 240, now);
    formant.frequency.exponentialRampToValueAtTime(190, now + dur);
    formant.Q.value = 3.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.35 * power, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(shaper);
    shaper.connect(formant);
    formant.connect(g);
    g.connect(panner);

    osc.start(now);
    mod.start(now);
    osc.stop(now + dur + 0.05);
    mod.stop(now + dur + 0.05);

    // Eerie hollow whisper hiss layer
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const hbp = ctx.createBiquadFilter();
    hbp.type = 'bandpass';
    hbp.frequency.setValueAtTime(1250 + power * 550, now);
    hbp.Q.value = 4.5;

    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.linearRampToValueAtTime(0.24 * power, now + 0.18);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    hiss.connect(hbp);
    hbp.connect(hg);
    hg.connect(panner);
    hiss.start(now, Math.random() * 1.0, dur + 0.05);
  }

  /**
   * Piercing 3D spatial recoil screech when monster is stunned by flashlight.
   */
  playMonsterStun(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 1.25;
    const panner = this._createPanner(pos, 3.0, 40, 1.0);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.distortionCurve;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + dur);
    bp.Q.value = 2.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const freqs = [1180, 1490, 860];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.36, now + dur);

      const fm = ctx.createOscillator();
      fm.frequency.value = 34 + idx * 13;
      const fmg = ctx.createGain();
      fmg.gain.value = 95;
      fm.connect(fmg);
      fmg.connect(osc.frequency);

      osc.connect(shaper);
      osc.start(now);
      fm.start(now);
      osc.stop(now + dur + 0.05);
      fm.stop(now + dur + 0.05);
    });

    // Harsh air shriek noise
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.85);
    noise.connect(ng);
    ng.connect(bp);
    noise.start(now, Math.random() * 1.0, dur);

    shaper.connect(bp);
    bp.connect(g);
    g.connect(panner);
  }

  /**
   * Chapter 2+: Loud 3D pressurized steam hiss burst + rusted iron wheel squeak.
   */
  playSteamValveSound(pos, closing = true) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 2.6, 38, 1.05)
      : this.sfxBus;

    // Layer 1: Rusty iron wheel turning squeak
    const squeakDur = 0.62;
    const squeakOsc = ctx.createOscillator();
    squeakOsc.type = 'sawtooth';
    squeakOsc.frequency.setValueAtTime(closing ? 560 : 410, now);
    squeakOsc.frequency.exponentialRampToValueAtTime(closing ? 310 : 620, now + squeakDur);

    const wobble = ctx.createOscillator();
    wobble.type = 'triangle';
    wobble.frequency.value = 14;
    const wobbleG = ctx.createGain();
    wobbleG.gain.value = 55;
    wobble.connect(wobbleG);
    wobbleG.connect(squeakOsc.frequency);

    const squeakBp = ctx.createBiquadFilter();
    squeakBp.type = 'bandpass';
    squeakBp.frequency.value = 1180;
    squeakBp.Q.value = 8.5;

    const squeakG = ctx.createGain();
    squeakG.gain.setValueAtTime(0.0001, now);
    squeakG.gain.linearRampToValueAtTime(0.24, now + 0.08);
    squeakG.gain.setValueAtTime(0.2, now + squeakDur * 0.7);
    squeakG.gain.exponentialRampToValueAtTime(0.0001, now + squeakDur);

    squeakOsc.connect(squeakBp);
    squeakBp.connect(squeakG);
    squeakG.connect(out);
    squeakOsc.start(now);
    wobble.start(now);
    squeakOsc.stop(now + squeakDur + 0.04);
    wobble.stop(now + squeakDur + 0.04);

    // Heavy iron stop clank when valve finishes closing
    if (closing) {
      const clankAt = now + 0.52;
      [210, 520, 980].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(freq, clankAt);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, clankAt + 0.14);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, clankAt);
        g.gain.linearRampToValueAtTime(0.28 / (idx + 1), clankAt + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, clankAt + 0.16);

        osc.connect(g);
        g.connect(out);
        osc.start(clankAt);
        osc.stop(clankAt + 0.18);
      });
    }

    // Layer 2: Loud pressurized steam burst / release hiss
    const hissDur = closing ? 1.15 : 1.45;
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1600, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(closing ? 4200 : 2100, now);
    bp.frequency.exponentialRampToValueAtTime(closing ? 1300 : 4600, now + hissDur);
    bp.Q.value = 1.2;

    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.linearRampToValueAtTime(0.62, now + 0.05);
    hg.gain.setValueAtTime(0.5, now + 0.35);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + hissDur);

    hiss.connect(hp);
    hp.connect(bp);
    bp.connect(hg);
    hg.connect(out);
    hiss.start(now, Math.random() * 1.1, hissDur + 0.05);
  }

  /**
   * Chapter 2 (Màn 20): Eerie echoing 1990s underground hospital emergency klaxon/siren pulse.
   */
  playHospitalAlarm(pos = null, intensity = 0.85) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const power = clamp(intensity, 0.25, 1.0);
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 6.0, 56, 0.7)
      : this.sfxBus;

    const triggerPulse = (offset, gainScale, cutoffHz) => {
      const t = now + offset;
      const dur = 0.62;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.softClipCurve;

      const hornBp = ctx.createBiquadFilter();
      hornBp.type = 'bandpass';
      hornBp.frequency.value = cutoffHz;
      hornBp.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28 * power * gainScale, t + 0.06);
      g.gain.setValueAtTime(0.25 * power * gainScale, t + dur * 0.68);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      // Dual slightly detuned horn oscillators for vintage analog hospital klaxon feel
      [1.0, 1.012].forEach((ratio) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(470 * ratio, t);
        osc.frequency.linearRampToValueAtTime(760 * ratio, t + 0.26);
        osc.frequency.linearRampToValueAtTime(455 * ratio, t + dur);
        osc.connect(shaper);
        osc.start(t);
        osc.stop(t + dur + 0.04);
      });

      shaper.connect(hornBp);
      hornBp.connect(g);
      g.connect(out);
    };

    // Two urgent klaxon blasts + damp concrete corridor echoes
    triggerPulse(0.0, 1.0, 1180);
    triggerPulse(0.26, 0.34, 780);
    triggerPulse(0.82, 0.92, 1150);
    triggerPulse(1.08, 0.3, 720);
    triggerPulse(1.36, 0.14, 540);
  }

  /**
   * Chapter 2 (Kẻ Mù Băng Gạc): Unsettling wet listening inhale + cervical bone-crack head tilt.
   */
  playBlindListenSound(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 2.2, 30, 1.2)
      : this.sfxBus;

    // Layer 1: Dry/wet bone-crack clicks as bandaged head tilts sharply sideways
    const cracks = [0.03, 0.13, 0.21];
    cracks.forEach((offset, idx) => {
      const t = now + offset;
      const tick = ctx.createBufferSource();
      tick.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650 + idx * 480;
      bp.Q.value = 5.5;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.42 - idx * 0.07, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

      tick.connect(bp);
      bp.connect(g);
      g.connect(out);
      tick.start(t, Math.random() * 2.2, 0.045);

      const snap = ctx.createOscillator();
      snap.type = 'triangle';
      snap.frequency.setValueAtTime(320 - idx * 40, t);
      snap.frequency.exponentialRampToValueAtTime(85, t + 0.032);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime(0.24, t + 0.003);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      snap.connect(sg);
      sg.connect(out);
      snap.start(t);
      snap.stop(t + 0.04);
    });

    // Layer 2: Wet, raspy listening sniff / breath through damp bandages
    const raspDur = 0.85;
    const breath = ctx.createBufferSource();
    breath.buffer = this.pinkNoiseBuffer;

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(520, now + 0.06);
    f1.frequency.linearRampToValueAtTime(860, now + 0.45);
    f1.frequency.linearRampToValueAtTime(420, now + raspDur);
    f1.Q.value = 4.2;

    // Subtle wet phlegm rattle modulation
    const amGain = ctx.createGain();
    amGain.gain.value = 0.55;
    const rattleLfo = ctx.createOscillator();
    rattleLfo.frequency.value = 17;
    const rattleDepth = ctx.createGain();
    rattleDepth.gain.value = 0.35;
    rattleLfo.connect(rattleDepth);
    rattleDepth.connect(amGain.gain);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now + 0.06);
    env.gain.linearRampToValueAtTime(0.46, now + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.06 + raspDur);

    breath.connect(f1);
    f1.connect(amGain);
    amGain.connect(env);
    env.connect(out);
    breath.start(now + 0.06, Math.random() * 2.0, raspDur + 0.05);
    rattleLfo.start(now + 0.06);
    rattleLfo.stop(now + 0.1 + raspDur);
  }

  /**
   * Chapter 3 (Kẻ Giả Dạng): Eerie formant-filtered whispered/distorted human-like lure call in 3D space.
   */
  playMimicVoice(pos, phraseIndex = 0) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 3.0, 40, 1.0)
      : this.sfxBus;

    // 4 uncanny cadence presets mimicking hushed Vietnamese calls ("Ở đây này...", "Nhanh lên...", "Lại đây...", "Cứu tôi...")
    const presets = [
      {
        basePitch: 178,
        syllables: [
          { at: 0.0, dur: 0.22, p: 0.92, f1: 520, f2: 1220 },
          { at: 0.26, dur: 0.26, p: 1.05, f1: 680, f2: 1750 },
          { at: 0.56, dur: 0.42, p: 0.84, f1: 610, f2: 1580 },
        ],
      },
      {
        basePitch: 204,
        syllables: [
          { at: 0.0, dur: 0.24, p: 1.08, f1: 720, f2: 1620 },
          { at: 0.28, dur: 0.36, p: 1.16, f1: 440, f2: 1980 },
          { at: 0.7, dur: 0.38, p: 0.88, f1: 540, f2: 1340 },
        ],
      },
      {
        basePitch: 156,
        syllables: [
          { at: 0.0, dur: 0.18, p: 1.12, f1: 480, f2: 1920 },
          { at: 0.24, dur: 0.25, p: 0.95, f1: 700, f2: 1450 },
          { at: 0.52, dur: 0.44, p: 0.78, f1: 580, f2: 1660 },
        ],
      },
      {
        basePitch: 192,
        syllables: [
          { at: 0.0, dur: 0.3, p: 1.18, f1: 390, f2: 1280 },
          { at: 0.36, dur: 0.46, p: 0.82, f1: 460, f2: 1080 },
        ],
      },
    ];

    const idx = Math.abs(Math.floor(Number(phraseIndex) || 0)) % presets.length;
    const preset = presets[idx];
    const jitter = 0.94 + Math.random() * 0.12;

    const triggerVoicePass = (delayOffset, gainScale, formantShift) => {
      preset.syllables.forEach((syl) => {
        const t = now + delayOffset + syl.at;
        const d = syl.dur;

        // Soft slightly unstable glottal source + breathy whisper noise
        const glottal = ctx.createOscillator();
        glottal.type = 'sawtooth';
        const startF = preset.basePitch * syl.p * jitter;
        glottal.frequency.setValueAtTime(startF, t);
        glottal.frequency.linearRampToValueAtTime(startF * 0.91, t + d);

        // Uncanny slight vocal quiver
        const vib = ctx.createOscillator();
        vib.frequency.value = 6.5 + Math.random() * 3.5;
        const vibG = ctx.createGain();
        vibG.gain.value = 5.5;
        vib.connect(vibG);
        vibG.connect(glottal.frequency);

        const glottalG = ctx.createGain();
        glottalG.gain.value = 0.24;

        const whisper = ctx.createBufferSource();
        whisper.buffer = this.pinkNoiseBuffer;
        const whisperG = ctx.createGain();
        whisperG.gain.value = 0.48;

        const mix = ctx.createGain();
        glottal.connect(glottalG);
        glottalG.connect(mix);
        whisper.connect(whisperG);
        whisperG.connect(mix);

        // Parallel vocal tract formant filters (F1, F2, F3)
        const formants = [
          { freq: syl.f1 * formantShift, q: 5.5, gain: 0.9 },
          { freq: syl.f2 * formantShift, q: 7.0, gain: 0.65 },
          { freq: 2650 * formantShift, q: 8.5, gain: 0.28 },
        ];

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.42 * gainScale, t + d * 0.28);
        env.gain.exponentialRampToValueAtTime(0.0001, t + d);

        formants.forEach((fm) => {
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = fm.freq;
          bp.Q.value = fm.q;
          const fg = ctx.createGain();
          fg.gain.value = fm.gain;
          mix.connect(bp);
          bp.connect(fg);
          fg.connect(env);
        });

        env.connect(out);
        glottal.start(t);
        vib.start(t);
        whisper.start(t, Math.random() * 2.0, d + 0.04);
        glottal.stop(t + d + 0.03);
        vib.stop(t + d + 0.03);
      });
    };

    // Main eerie whispered voice + hollow corridor slapback echo
    triggerVoicePass(0, 1.0, 1.0);
    triggerVoicePass(0.21, 0.28, 0.92);
  }

  /**
   * Chapter 3 (Màn 30): Sharp electrical fluorescent ballast buzz + glass bulb pop behind the player.
   */
  playLightPop(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 2.6, 34, 1.15)
      : this.sfxBus;

    // Layer 1: Brief fluorescent ballast electrical sputter (0 .. 0.13s)
    const buzz = ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(100, now);
    const buzzBp = ctx.createBiquadFilter();
    buzzBp.type = 'bandpass';
    buzzBp.frequency.value = 620;
    buzzBp.Q.value = 3.0;
    const buzzG = ctx.createGain();
    buzzG.gain.setValueAtTime(0.0001, now);
    buzzG.gain.linearRampToValueAtTime(0.26, now + 0.015);
    buzzG.gain.setValueAtTime(0.06, now + 0.055);
    buzzG.gain.setValueAtTime(0.32, now + 0.085);
    buzzG.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    buzz.connect(buzzBp);
    buzzBp.connect(buzzG);
    buzzG.connect(out);
    buzz.start(now);
    buzz.stop(now + 0.15);

    // Layer 2: Sharp electrical spark snap + glass bulb pop at t = 0.12s
    const popAt = now + 0.12;

    const popThump = ctx.createOscillator();
    popThump.type = 'sine';
    popThump.frequency.setValueAtTime(340, popAt);
    popThump.frequency.exponentialRampToValueAtTime(65, popAt + 0.055);
    const ptG = ctx.createGain();
    ptG.gain.setValueAtTime(0.0001, popAt);
    ptG.gain.linearRampToValueAtTime(0.62, popAt + 0.003);
    ptG.gain.exponentialRampToValueAtTime(0.0001, popAt + 0.065);
    popThump.connect(ptG);
    ptG.connect(out);
    popThump.start(popAt);
    popThump.stop(popAt + 0.075);

    const spark = ctx.createBufferSource();
    spark.buffer = this.noiseBuffer;
    const sparkHp = ctx.createBiquadFilter();
    sparkHp.type = 'highpass';
    sparkHp.frequency.value = 2600;
    const sparkG = ctx.createGain();
    sparkG.gain.setValueAtTime(0.0001, popAt);
    sparkG.gain.linearRampToValueAtTime(0.58, popAt + 0.004);
    sparkG.gain.exponentialRampToValueAtTime(0.0001, popAt + 0.11);
    spark.connect(sparkHp);
    sparkHp.connect(sparkG);
    sparkG.connect(out);
    spark.start(popAt, Math.random() * 2.0, 0.13);

    // Delicate filament/glass tinkle shards
    [3400, 4850, 6100].forEach((freq, idx) => {
      const t = popAt + 0.015 + idx * 0.022;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq + Math.random() * 450, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  /**
   * Chapter 4 (Bóng Đêm Hầm Mỏ): Harsh metallic iron-bar scraping on wet stone in 3D space.
   */
  playMineScrape(pos, intensity = 0.8) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const power = clamp(intensity, 0.25, 1.0);
    const dur = 0.65 + power * 0.35;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 2.6, 38, 1.1)
      : this.sfxBus;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    // Layer 1: Screeching inharmonic rusted iron bar partials
    const partials = [1420, 2260, 3390];
    partials.forEach((baseF, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const fStart = baseF * (0.94 + Math.random() * 0.12);
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.linearRampToValueAtTime(fStart * 1.12, now + dur * 0.55);
      osc.frequency.linearRampToValueAtTime(fStart * 0.88, now + dur);

      const jitterLfo = ctx.createOscillator();
      jitterLfo.frequency.value = 26 + idx * 13;
      const jg = ctx.createGain();
      jg.gain.value = 38 + idx * 18;
      jitterLfo.connect(jg);
      jg.connect(osc.frequency);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = baseF;
      bp.Q.value = 11.0;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((0.2 / (idx + 1)) * power, now + 0.08);
      g.gain.setValueAtTime((0.16 / (idx + 1)) * power, now + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(shaper);
      shaper.connect(bp);
      bp.connect(g);
      g.connect(out);
      osc.start(now);
      jitterLfo.start(now);
      osc.stop(now + dur + 0.04);
      jitterLfo.stop(now + dur + 0.04);
    });

    // Layer 2: Gritty stone-drag noise friction
    const grit = ctx.createBufferSource();
    grit.buffer = this.noiseBuffer;
    const gbp = ctx.createBiquadFilter();
    gbp.type = 'bandpass';
    gbp.frequency.setValueAtTime(920, now);
    gbp.frequency.linearRampToValueAtTime(1950, now + dur * 0.6);
    gbp.frequency.linearRampToValueAtTime(1100, now + dur);
    gbp.Q.value = 2.4;

    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, now);
    gg.gain.linearRampToValueAtTime(0.32 * power, now + 0.06);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    grit.connect(gbp);
    gbp.connect(gg);
    gg.connect(out);
    grit.start(now, Math.random() * 1.4, dur + 0.05);

    // Heavy iron tip knock on stone floor at onset
    const knock = ctx.createOscillator();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(145, now);
    knock.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.0001, now);
    kg.gain.linearRampToValueAtTime(0.34 * power, now + 0.008);
    kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    knock.connect(kg);
    kg.connect(out);
    knock.start(now);
    knock.stop(now + 0.14);
  }

  /**
   * Chapter 4 (Backup Generators): Heavy diesel generator crank, ignition roar, and steady hum in 3D space.
   */
  playGeneratorStart(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 3.2, 44, 0.95)
      : this.sfxBus;

    // Phase 1: 3 starter motor cranks (0.0s, 0.22s, 0.44s)
    [0.0, 0.22, 0.44].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(44 + idx * 8, t);
      osc.frequency.linearRampToValueAtTime(70 + idx * 10, t + 0.14);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 280;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.36, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    });

    // Phase 2 & 3: Diesel ignition roar (0.64s) settling into heavy industrial hum (until 2.45s)
    const ignAt = now + 0.64;
    const runDur = 1.85;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.setValueAtTime(62, ignAt);
    engine.frequency.exponentialRampToValueAtTime(118, ignAt + 0.28);
    engine.frequency.exponentialRampToValueAtTime(76, ignAt + 0.85);
    engine.frequency.setValueAtTime(76, ignAt + runDur);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(38, ignAt);
    sub.frequency.linearRampToValueAtTime(58, ignAt + 0.28);
    sub.frequency.linearRampToValueAtTime(38, ignAt + 0.85);

    // Chugging piston AM modulation
    const chugGain = ctx.createGain();
    chugGain.gain.value = 0.72;
    const chugLfo = ctx.createOscillator();
    chugLfo.frequency.setValueAtTime(12, ignAt);
    chugLfo.frequency.linearRampToValueAtTime(22, ignAt + 0.35);
    chugLfo.frequency.linearRampToValueAtTime(16, ignAt + 0.9);
    const chugDepth = ctx.createGain();
    chugDepth.gain.value = 0.22;
    chugLfo.connect(chugDepth);
    chugDepth.connect(chugGain.gain);

    const engLp = ctx.createBiquadFilter();
    engLp.type = 'lowpass';
    engLp.frequency.setValueAtTime(540, ignAt);
    engLp.frequency.exponentialRampToValueAtTime(290, ignAt + 0.9);

    const engEnv = ctx.createGain();
    engEnv.gain.setValueAtTime(0.0001, ignAt);
    engEnv.gain.linearRampToValueAtTime(0.52, ignAt + 0.08);
    engEnv.gain.setValueAtTime(0.36, ignAt + 0.95);
    engEnv.gain.exponentialRampToValueAtTime(0.0001, ignAt + runDur);

    engine.connect(shaper);
    sub.connect(shaper);
    shaper.connect(engLp);
    engLp.connect(chugGain);
    chugGain.connect(engEnv);
    engEnv.connect(out);

    engine.start(ignAt);
    sub.start(ignAt);
    chugLfo.start(ignAt);
    engine.stop(ignAt + runDur + 0.05);
    sub.stop(ignAt + runDur + 0.05);
    chugLfo.stop(ignAt + runDur + 0.05);

    // Exhaust ignition burst noise
    const exhaust = ctx.createBufferSource();
    exhaust.buffer = this.pinkNoiseBuffer;
    const exBp = ctx.createBiquadFilter();
    exBp.type = 'bandpass';
    exBp.frequency.setValueAtTime(420, ignAt);
    exBp.Q.value = 1.4;
    const exG = ctx.createGain();
    exG.gain.setValueAtTime(0.0001, ignAt);
    exG.gain.linearRampToValueAtTime(0.45, ignAt + 0.04);
    exG.gain.exponentialRampToValueAtTime(0.0001, ignAt + 0.65);
    exhaust.connect(exBp);
    exBp.connect(exG);
    exG.connect(out);
    exhaust.start(ignAt, Math.random() * 2.0, 0.7);
  }

  /**
   * Chapter 5 (Relic Altar): Deep ancient stone chime & seal harmonic (or cursed groan on wrong symbol).
   */
  playRelicPlace(pos, success = true) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 2.8, 36, 1.05)
      : this.sfxBus;

    if (!success) {
      // Eerie dissonant cursed stone rejection groan
      const dur = 0.85;
      [92, 98.5, 131].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.76, now + dur);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 340;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.24 / (idx + 1), now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      });
      return;
    }

    // Heavy stone socket thud
    const stone = ctx.createOscillator();
    stone.type = 'sine';
    stone.frequency.setValueAtTime(124, now);
    stone.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.54, now + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    stone.connect(sg);
    sg.connect(out);
    stone.start(now);
    stone.stop(now + 0.32);

    // Ancient mystical seal harmonic chord (D4 - A4 - D5 - A5)
    const freqs = [293.66, 440.0, 587.33, 880.0];
    freqs.forEach((f, idx) => {
      const t = now + 0.04 + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);

      const g = ctx.createGain();
      const peak = 0.22 / (1 + idx * 0.35);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);

      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  /**
   * Chapter 5 (Thực Thể Rừng Sương): Ghostly reverse-suction smoke whoosh + ethereal sub-drop on Blink.
   */
  playMistBlink(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 3.2, 42, 0.95)
      : this.sfxBus;

    // Layer 1: Reverse-envelope smoke suction sweep into sharp void snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.exponentialRampToValueAtTime(2450, now + 0.24);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.56);
    bp.Q.value = 3.6;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.58, now + 0.23);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(now, Math.random() * 2.0, 0.65);

    // Layer 2: Ethereal low sub-vacuum drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now + 0.16);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.52);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now + 0.16);
    sg.gain.linearRampToValueAtTime(0.52, now + 0.22);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    sub.connect(sg);
    sg.connect(out);
    sub.start(now + 0.16);
    sub.stop(now + 0.62);

    // Layer 3: Ghostly hollow harmonic shimmer
    const ghost = ctx.createOscillator();
    ghost.type = 'sine';
    ghost.frequency.setValueAtTime(740, now + 0.12);
    ghost.frequency.exponentialRampToValueAtTime(415, now + 0.62);
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, now + 0.12);
    gg.gain.linearRampToValueAtTime(0.11, now + 0.24);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    ghost.connect(gg);
    gg.connect(out);
    ghost.start(now + 0.12);
    ghost.stop(now + 0.68);
  }

  /**
   * Chapter 5 (Màn 50 "Đêm Tận"): Apocalyptic low brass / war-horn blast triggering finale climax.
   */
  playDoomsdayHorn() {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 3.4;

    // Massive cinematic sub-impact boom
    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(98, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 1.2);
    const boomG = ctx.createGain();
    boomG.gain.setValueAtTime(0.0001, now);
    boomG.gain.linearRampToValueAtTime(0.85, now + 0.03);
    boomG.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    boom.connect(boomG);
    boomG.connect(this.musicBus);
    boom.start(now);
    boom.stop(now + 1.85);

    // Apocalyptic detuned brass war-horn stack
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.softClipCurve;

    const hornLp = ctx.createBiquadFilter();
    hornLp.type = 'lowpass';
    hornLp.frequency.setValueAtTime(190, now);
    hornLp.frequency.exponentialRampToValueAtTime(940, now + 0.55);
    hornLp.frequency.exponentialRampToValueAtTime(260, now + dur);
    hornLp.Q.value = 3.0;

    const hornGain = ctx.createGain();
    hornGain.gain.setValueAtTime(0.0001, now);
    hornGain.gain.linearRampToValueAtTime(0.42, now + 0.28);
    hornGain.gain.setValueAtTime(0.38, now + 1.75);
    hornGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    // A1 + detuned A1 + E2 + A2 + dark Bb2 tension overtone
    const hornFreqs = [55.0, 55.45, 82.41, 110.0, 116.54];
    hornFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.35);
      osc.frequency.linearRampToValueAtTime(f * 0.985, now + dur);

      const g = ctx.createGain();
      g.gain.value = idx === 4 ? 0.16 : 0.34;
      osc.connect(g);
      g.connect(shaper);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    });

    shaper.connect(hornLp);
    hornLp.connect(hornGain);
    hornGain.connect(this.musicBus);
  }

  /**
   * Campaign Victory Ending: Haunting-yet-hopeful dawn chord progression (50-level finale).
   */
  playVictoryFanfare() {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Fade out dark horror layers gently before dawn theme blooms
    this.stopAll();

    // Progression: Dm9 -> Bbmaj7 -> Fmaj7 -> Dmaj9 (darkness breaking into warm sunrise)
    const chords = [
      { at: 0.0, dur: 1.5, notes: [146.83, 220.0, 261.63, 329.63, 349.23] },
      { at: 1.35, dur: 1.5, notes: [116.54, 174.61, 220.0, 293.66, 349.23] },
      { at: 2.7, dur: 1.5, notes: [174.61, 220.0, 261.63, 329.63, 440.0] },
      { at: 4.05, dur: 2.6, notes: [146.83, 220.0, 293.66, 369.99, 440.0, 587.33] },
    ];

    chords.forEach((chord) => {
      const start = now + chord.at;
      chord.notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, start);

        const g = ctx.createGain();
        const peak = idx === 0 ? 0.14 : 0.095;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + 0.32);
        g.gain.setValueAtTime(peak * 0.85, start + chord.dur * 0.65);
        g.gain.exponentialRampToValueAtTime(0.0001, start + chord.dur);

        osc.connect(lp);
        lp.connect(g);
        g.connect(this.musicBus);
        osc.start(start);
        osc.stop(start + chord.dur + 0.08);
      });
    });

    // Delicate luminous dawn bell melody over the final chords
    const bells = [
      { at: 0.4, freq: 659.25 },
      { at: 1.0, freq: 587.33 },
      { at: 1.75, freq: 587.33 },
      { at: 2.35, freq: 659.25 },
      { at: 3.1, freq: 880.0 },
      { at: 4.15, freq: 739.99 },
      { at: 4.75, freq: 880.0 },
      { at: 5.3, freq: 1174.66 },
    ];

    bells.forEach((b) => {
      const t = now + b.at;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);

      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  /**
   * 3D door creak + mechanical latch click / wood thud.
   */
  playDoorSound(pos, opening = true) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const panner = this._createPanner(pos, 1.8, 24, 1.3);

    // Latch click
    const click = ctx.createBufferSource();
    click.buffer = this.noiseBuffer;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = 1850;
    cFilter.Q.value = 4.0;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(0.35, now + 0.005);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    click.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(panner);
    click.start(now, Math.random() * 2, 0.05);

    // Hinge creak
    const dur = 0.42;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 270 : 390, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(opening ? 460 : 210, now + 0.03 + dur);

    const vib = ctx.createOscillator();
    vib.frequency.value = 18;
    const vibG = ctx.createGain();
    vibG.gain.value = 26;
    vib.connect(vibG);
    vibG.connect(osc.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 9.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now + 0.03);
    g.gain.linearRampToValueAtTime(0.16, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03 + dur);

    osc.connect(bp);
    bp.connect(g);
    g.connect(panner);
    osc.start(now + 0.03);
    vib.start(now + 0.03);
    osc.stop(now + 0.06 + dur);
    vib.stop(now + 0.06 + dur);

    // Closing wooden thud
    if (!opening) {
      const thudAt = now + 0.36;
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(115, thudAt);
      thud.frequency.exponentialRampToValueAtTime(38, thudAt + 0.11);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, thudAt);
      tg.gain.linearRampToValueAtTime(0.45, thudAt + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, thudAt + 0.13);
      thud.connect(tg);
      tg.connect(panner);
      thud.start(thudAt);
      thud.stop(thudAt + 0.14);
    }
  }

  /**
   * 3D metallic locker clank when entering or exiting a hiding locker.
   */
  playLockerSound(pos, entering = true) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const panner = this._createPanner(pos, 1.8, 24, 1.35);

    // Metallic inharmonic ring partials
    const partials = entering ? [340, 710, 1290, 2040] : [390, 820, 1460, 2280];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.28);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 10;

      const g = ctx.createGain();
      const peak = 0.22 / (idx + 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26 - idx * 0.03);

      osc.connect(bp);
      bp.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    // Hollow metal cabinet knock
    const knock = ctx.createOscillator();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(160, now + 0.08);
    knock.frequency.exponentialRampToValueAtTime(62, now + 0.2);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.0001, now + 0.08);
    kg.gain.linearRampToValueAtTime(0.32, now + 0.088);
    kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    knock.connect(kg);
    kg.connect(panner);
    knock.start(now + 0.08);
    knock.stop(now + 0.24);
  }

  /**
   * Pickup sound for coins, paper notes, fuses, keycards, items.
   */
  playPickupSound(kind = 'item') {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (kind === 'coin') {
      const notes = [1174.66, 1567.98]; // D6 -> G6 metallic coin chime
      notes.forEach((f, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.26);
      });
      return;
    }

    if (kind === 'note' || kind === 'paper') {
      // Crisp paper rustle
      [0, 0.065, 0.13].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 2600 + idx * 700;
        hp.Q.value = 1.4;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.22 - idx * 0.04, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.09);

        src.connect(hp);
        hp.connect(g);
        g.connect(this.sfxBus);
        src.start(now + offset, Math.random() * 2.0, 0.1);
      });
      return;
    }

    if (kind === 'relic') {
      // Mystical shimmering ancient relic shard pickup chime
      [587.33, 880.0, 1174.66].forEach((f, idx) => {
        const t = now + idx * 0.055;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.18 - idx * 0.03, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.58);
      });
      return;
    }

    // Fuse / keycard / generic item click + subtle confirmation tone
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.11);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Clear 3D spatial sonar chime for teammate 3D pings (G key).
   */
  playPingSound(pos) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = isFiniteVec3(pos)
      ? this._createPanner(pos, 4.0, 48, 0.85)
      : this.sfxBus;

    const triggerEcho = (delay, vol) => {
      const t = now + delay;
      [880, 1760].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol * (idx === 0 ? 1 : 0.32), t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    };

    triggerEcho(0, 0.28);
    triggerEcho(0.18, 0.11);
  }

  /**
   * Puzzle feedback sound.
   * Supports boolean (`true` = success, `false` = error) or string subtype (`'beep'`, `'switch'`, `'unlock'`, `'error'`).
   */
  playPuzzleSound(success = true, subtype = null) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const mode = typeof success === 'string'
      ? success
      : subtype || (success ? 'success' : 'error');

    if (mode === 'beep' || mode === 'keypad') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.085);
      return;
    }

    if (mode === 'switch') {
      // Heavy tactile switch click + brief mystical resonance
      const click = ctx.createOscillator();
      click.type = 'triangle';
      click.frequency.setValueAtTime(280, now);
      click.frequency.exponentialRampToValueAtTime(95, now + 0.06);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now);
      cg.gain.linearRampToValueAtTime(0.28, now + 0.006);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      click.connect(cg);
      cg.connect(this.sfxBus);
      click.start(now);
      click.stop(now + 0.09);

      const tone = ctx.createOscillator();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(440, now + 0.03);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, now + 0.03);
      tg.gain.linearRampToValueAtTime(0.14, now + 0.05);
      tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      tone.connect(tg);
      tg.connect(this.sfxBus);
      tone.start(now + 0.03);
      tone.stop(now + 0.27);
      return;
    }

    if (mode === 'error' || success === false) {
      // Harsh low double error buzz
      [0, 0.14].forEach((offset) => {
        const t = now + offset;
        [142, 134].forEach((f) => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 520;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

          osc.connect(lp);
          lp.connect(g);
          g.connect(this.sfxBus);
          osc.start(t);
          osc.stop(t + 0.12);
        });
      });
      return;
    }

    // Success / Unlock: electrical relay hum + clear ascending chime
    const notes = mode === 'unlock' ? [440, 554.37, 659.25, 880] : [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /**
   * Consumable item use sounds: battery reload click, energy drink hiss.
   */
  playItemUseSound(itemId) {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (itemId === 'stamina_flask' || itemId === 'battery') {
      // Crisp refreshing flask uncork & chime
      [0, 0.09].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = idx === 0 ? 1900 : 2600;
        bp.Q.value = 4.0;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(0.32, now + offset + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.04);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxBus);
        src.start(now + offset, Math.random() * 2, 0.05);
      });

      const charge = ctx.createOscillator();
      charge.type = 'sine';
      charge.frequency.setValueAtTime(360, now + 0.12);
      charge.frequency.exponentialRampToValueAtTime(1120, now + 0.36);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.12);
      cg.gain.linearRampToValueAtTime(0.14, now + 0.16);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      charge.connect(cg);
      cg.connect(this.sfxBus);
      charge.start(now + 0.12);
      charge.stop(now + 0.4);
      return;
    }

    if (itemId === 'energy_drink') {
      // Metallic pull-tab pop
      const pop = ctx.createOscillator();
      pop.type = 'triangle';
      pop.frequency.setValueAtTime(1450, now);
      pop.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0001, now);
      pg.gain.linearRampToValueAtTime(0.28, now + 0.004);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      pop.connect(pg);
      pg.connect(this.sfxBus);
      pop.start(now);
      pop.stop(now + 0.06);

      // Carbonated fizzy hiss
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.0001, now + 0.03);
      hg.gain.linearRampToValueAtTime(0.24, now + 0.08);
      hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      hiss.connect(hp);
      hp.connect(hg);
      hg.connect(this.sfxBus);
      hiss.start(now + 0.03, Math.random(), 0.48);

      // Adrenaline boost whoosh
      const boost = ctx.createOscillator();
      boost.type = 'sine';
      boost.frequency.setValueAtTime(220, now + 0.18);
      boost.frequency.exponentialRampToValueAtTime(520, now + 0.45);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now + 0.18);
      bg.gain.linearRampToValueAtTime(0.14, now + 0.25);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      boost.connect(bg);
      bg.connect(this.sfxBus);
      boost.start(now + 0.18);
      boost.stop(now + 0.5);
      return;
    }

    this.playPickupSound('item');
  }

  /**
   * Subtle rhythmic tick while reviving a downed teammate.
   */
  playReviveTick() {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.06);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /**
   * Warm relieving chime when teammate revive completes.
   */
  playReviveComplete() {
    if (!this._ensureRunning()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [440, 554.37, 659.25].forEach((f, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /**
   * Terrifying multi-layered Jumpscare (distorted shriek + sub-bass impact slam + noise burst).
   */
  playJumpscare() {
    try {
      if (!this._ensureRunning()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dur = 1.2;

      // Layer 1: Massive sub-bass impact slam
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(145, now);
      sub.frequency.exponentialRampToValueAtTime(22, now + 0.58);
      const subG = ctx.createGain();
      subG.gain.setValueAtTime(0.0001, now);
      subG.gain.linearRampToValueAtTime(1.0, now + 0.006);
      subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      sub.connect(subG);
      subG.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 0.8);

      // Layer 2: Visceral flesh-tear / metallic impact crunch burst
      if (this.noiseBuffer) {
        const tear = ctx.createBufferSource();
        tear.buffer = this.noiseBuffer;
        const tearFilter = ctx.createBiquadFilter();
        tearFilter.type = 'bandpass';
        tearFilter.frequency.setValueAtTime(3600, now);
        tearFilter.frequency.exponentialRampToValueAtTime(420, now + 0.34);
        tearFilter.Q.value = 1.2;
        const tearGain = ctx.createGain();
        tearGain.gain.setValueAtTime(0.0001, now);
        tearGain.gain.linearRampToValueAtTime(0.88, now + 0.008);
        tearGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        tear.connect(tearFilter);
        tearFilter.connect(tearGain);
        tearGain.connect(this.sfxBus);
        tear.start(now, Math.random() * 1.5, 0.46);
      }

      // Layer 3: Multi-oscillator high-frequency distorted shriek
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.distortionCurve;
      shaper.oversample = '2x';

      const shriekGain = ctx.createGain();
      shriekGain.gain.setValueAtTime(0.0001, now);
      shriekGain.gain.linearRampToValueAtTime(0.75, now + 0.01);
      shriekGain.gain.setValueAtTime(0.64, now + 0.28);
      shriekGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const shriekFilter = ctx.createBiquadFilter();
      shriekFilter.type = 'bandpass';
      shriekFilter.frequency.setValueAtTime(2650, now);
      shriekFilter.frequency.exponentialRampToValueAtTime(1050, now + dur);
      shriekFilter.Q.value = 1.3;

      shaper.connect(shriekFilter);
      shriekFilter.connect(shriekGain);
      shriekGain.connect(this.sfxBus);

      [520, 740, 1180, 1790].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 1.32 : 0.78), now + 0.22);
        osc.frequency.exponentialRampToValueAtTime(f * 0.52, now + dur);
        osc.connect(shaper);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      });
    } catch (err) {
      console.warn('[Silent Mist Audio] Lỗi playJumpscare:', err);
    }
  }

  /**
   * Mute / unmute all game audio cleanly.
   */
  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this._isReady() && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.masterVolume,
        now,
        0.04
      );
    }
  }

  isMuted() {
    return this.muted;
  }

  /**
   * "Kẻ Kéo Bóng" (Snatcher) non-lethal abduction Jumpscare sound:
   * eerie shriek + swirling purple vortex wind + heavy dragging pull.
   */
  playSnatcherAbduct() {
    try {
      if (!this._ensureRunning()) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      // 1. Swirling spectral vortex wind + heavy dragging pull (1.4s)
      if (this.noiseBuffer) {
        const wind = ctx.createBufferSource();
        wind.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(240, now);
        bp.frequency.exponentialRampToValueAtTime(1650, now + 0.55);
        bp.frequency.exponentialRampToValueAtTime(190, now + 1.45);
        bp.Q.value = 3.2;

        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.001, now);
        wg.gain.linearRampToValueAtTime(0.55, now + 0.12);
        wg.gain.setValueAtTime(0.45, now + 0.9);
        wg.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

        wind.connect(bp);
        bp.connect(wg);
        wg.connect(this.sfxBus);
        wind.start(now, Math.random() * 1.5, 1.6);
      }

      // 2. Eerie dissonant spectral shriek (twin detuned oscillators)
      [620, 658, 1245].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq * 0.72, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 1.18);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(i === 2 ? 0.16 : 0.2, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.22);

        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now);
        osc.stop(now + 1.25);
      });

      // 3. Sub-bass vortex suction drop
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 1.1);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.45, now + 0.05);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      sub.connect(sg);
      sg.connect(this.sfxBus);
      sub.start(now);
      sub.stop(now + 1.25);
    } catch (err) {
      console.warn('[Silent Mist Audio] Lỗi playSnatcherAbduct:', err);
    }
  }

  /**
   * 3D purple smoke vanish whoosh when Kẻ Kéo Bóng dissolves into cooldown.
   */
  playSnatcherVanish(pos) {
    try {
      if (!this._ensureRunning() || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
      bp.Q.value = 2.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

      src.connect(bp);
      bp.connect(g);

      if (pos && Number.isFinite(pos.x)) {
        const panner = this._createPanner(pos, 1.5, 22);
        g.connect(panner);
        panner.connect(this.sfxBus);
      } else {
        g.connect(this.sfxBus);
      }
      src.start(now, Math.random() * 2, 0.75);
    } catch (err) {
      console.warn('[Silent Mist Audio] Lỗi playSnatcherVanish:', err);
    }
  }

  /**
   * Silence all ongoing ambient, chase, heartbeat, and breathing layers cleanly.
   */
  stopAll() {
    this.ambientState = {
      active: false,
      isBlackout: false,
      isChase: false,
      monsterDist: 999,
      exhausted: false,
      hasHospitalAlarm: false,
      hasTrailingBlackout: false,
      isMine: false,
      isDoomsday: false,
    };
    this.nextHeartbeatAt = 0;
    this.nextBreathAt = 0;
    this.lastChasePulseAt = 0;

    if (this._isReady()) {
      const now = this.ctx.currentTime;
      if (this.ambientNodes) {
        this.ambientNodes.ambientGain.gain.setTargetAtTime(0.0001, now, 0.12);
      }
      if (this.chaseGain) {
        this.chaseGain.gain.setTargetAtTime(0.0001, now, 0.12);
      }
      if (this.breathGain) {
        this.breathGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    }
  }
}
