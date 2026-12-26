/* ============================================================
   القلعة — محرّك الصوت (WebAudio، بدون ملفات)
   ============================================================ */

class AudioEngine {
  constructor() {
    this.ambient = null;
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
    this.ambientOn = true;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.noiseBuf = this._noise();
    if (this.ambientOn && !this.muted) this.startAmbient();
  }

  _noise() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
    if (m) this.stopAmbient();
    else if (this.ambientOn) this.startAmbient();
  }

  setAmbient(on) {
    this.ambientOn = !!on;
    if (this.ambientOn && !this.muted) this.startAmbient();
    else this.stopAmbient();
  }

  _tone({ freq = 440, dur = 0.15, type = 'sine', gain = 0.2, slide = 0, delay = 0, attack = 0.008 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _noiseHit({ dur = 0.25, gain = 0.18, freq = 900, q = 1, delay = 0, type = 'lowpass' }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  /* موسيقى محيطة خفيفة: درون منخفض + تنفّس بطيء */
  startAmbient() {
    if (!this.ctx || this.ambient) return;
    try {
      const ctx = this.ctx;
      const master = ctx.createGain();
      master.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const o1 = ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.value = 55;
      const o2 = ctx.createOscillator();
      o2.type = 'triangle'; o2.frequency.value = 82.4; o2.detune.value = -6;
      const o3 = ctx.createOscillator();
      o3.type = 'sine'; o3.frequency.value = 110; o3.detune.value = 4;
      const g2 = ctx.createGain(); g2.gain.value = 0.35;
      const g3 = ctx.createGain(); g3.gain.value = 0.18;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine'; lfo.frequency.value = 0.06;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.012;
      lfo.connect(lfoGain).connect(master.gain);
      o1.connect(master); o2.connect(g2).connect(master); o3.connect(g3).connect(master);
      master.connect(filter).connect(ctx.destination);
      o1.start(); o2.start(); o3.start(); lfo.start();
      master.gain.setTargetAtTime(0.03, ctx.currentTime, 3);
      this.ambient = { master, nodes: [o1, o2, o3, lfo] };
    } catch (e) { /* ignore */ }
  }

  stopAmbient() {
    const a = this.ambient;
    if (!a || !this.ctx) { this.ambient = null; return; }
    try {
      a.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6);
      setTimeout(() => { a.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); }, 1200);
    } catch (e) { /* ignore */ }
    this.ambient = null;
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'tap':
        this._tone({ freq: 520, dur: 0.06, type: 'triangle', gain: 0.09 });
        break;
      case 'collect':
        this._tone({ freq: 720, dur: 0.1, type: 'triangle', gain: 0.12 });
        this._tone({ freq: 1080, dur: 0.14, type: 'triangle', gain: 0.1, delay: 0.06 });
        break;
      case 'ready':
        this._tone({ freq: 880, dur: 0.12, type: 'sine', gain: 0.08 });
        break;
      case 'build':
        this._noiseHit({ dur: 0.22, gain: 0.22, freq: 480, q: 0.8 });
        this._tone({ freq: 180, dur: 0.2, type: 'square', gain: 0.07 });
        this._tone({ freq: 260, dur: 0.14, type: 'square', gain: 0.06, delay: 0.1 });
        break;
      case 'upgrade':
        [523, 659, 784].forEach((f, i) => this._tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.1, delay: i * 0.08 }));
        break;
      case 'error':
        this._tone({ freq: 200, dur: 0.16, type: 'sawtooth', gain: 0.09 });
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) => this._tone({ freq: f, dur: 0.2, type: 'sine', gain: 0.12, delay: i * 0.09 }));
        break;
      case 'fire':
        this._noiseHit({ dur: 0.9, gain: 0.16, freq: 1400, q: 0.6 });
        this._tone({ freq: 150, dur: 1, type: 'sawtooth', gain: 0.05, slide: -60 });
        break;
      case 'alarm':
        [0, 0.28, 0.56].forEach((d) => {
          this._tone({ freq: 880, dur: 0.2, type: 'square', gain: 0.07, delay: d });
          this._tone({ freq: 660, dur: 0.2, type: 'square', gain: 0.07, delay: d + 0.13 });
        });
        break;
      case 'raid':
        this._noiseHit({ dur: 0.7, gain: 0.2, freq: 300, q: 0.7 });
        [0, 0.15].forEach((d) => this._tone({ freq: 110, dur: 0.4, type: 'sawtooth', gain: 0.1, delay: d, slide: -40 }));
        break;
      case 'shoot':
        this._noiseHit({ dur: 0.12, gain: 0.2, freq: 2400, q: 1.2, type: 'highpass' });
        this._tone({ freq: 220, dur: 0.1, type: 'square', gain: 0.08, slide: -120 });
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.11, delay: i * 0.1 }));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this._tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.12, delay: i * 0.13 }));
        break;
      case 'open':
        this._tone({ freq: 400, dur: 0.3, type: 'triangle', gain: 0.08, slide: 300 });
        break;
      case 'alert':
        this._tone({ freq: 664, dur: 0.12, type: 'sine', gain: 0.085 });
        this._tone({ freq: 498, dur: 0.2, type: 'sine', gain: 0.075, delay: 0.11 });
        break;
      case 'claim':
        this._tone({ freq: 660, dur: 0.14, type: 'square', gain: 0.08 });
        this._tone({ freq: 990, dur: 0.2, type: 'square', gain: 0.07, delay: 0.1 });
        break;
      case 'death':
        this._tone({ freq: 300, dur: 0.7, type: 'sine', gain: 0.12, slide: -180 });
        this._noiseHit({ dur: 0.5, gain: 0.1, freq: 500 });
        break;
      case 'send':
        this._tone({ freq: 300, dur: 0.32, type: 'triangle', gain: 0.1, slide: 420 });
        break;
      case 'claimCard':
        this._tone({ freq: 880, dur: 0.1, type: 'triangle', gain: 0.1 });
        break;
      default:
        break;
    }
  }
}

export const audio = new AudioEngine();
