// audio.js — tiny synthesised sounds for Dewdrop Acres.
// No audio files: every blip is an oscillator or a burst of filtered
// noise made with the Web Audio API, so the game ships zero assets.
export class GardenSounds {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  tone(freq, dur, type, vol, when) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, vol) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.08;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  click() {
    this.tone(660, 0.07, 'triangle', 0.08);
  }

  plant() {
    this.tone(320, 0.12, 'sine', 0.12);
    this.tone(480, 0.14, 'sine', 0.1, 0.07);
  }

  water() {
    this.noiseBurst(0.28, 0.07);
    this.tone(220, 0.2, 'sine', 0.05, 0.05);
  }

  harvest() {
    this.tone(523, 0.12, 'triangle', 0.12);
    this.tone(659, 0.12, 'triangle', 0.12, 0.09);
    this.tone(784, 0.2, 'triangle', 0.12, 0.18);
  }

  coin() {
    this.tone(988, 0.1, 'square', 0.05);
    this.tone(1319, 0.16, 'square', 0.05, 0.08);
  }

  daybreak() {
    this.tone(392, 0.14, 'sine', 0.1);
    this.tone(523, 0.14, 'sine', 0.1, 0.12);
    this.tone(659, 0.22, 'sine', 0.1, 0.24);
  }

  error() {
    this.tone(180, 0.14, 'sawtooth', 0.05);
  }
}
