/**
 * Pure Web Audio API cartoon gym SFX synthesizer.
 * Zero external audio files required — works offline in standalone PC HTML.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return null;
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.16,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, gainLevel = 0.09, delay = 0): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  click(): void {
    this.tone(540, 320, 0.06, 'triangle', 0.08);
  }

  clank(heavy = false): void {
    const base = heavy ? 190 : 310;
    this.tone(base, base * 0.72, 0.14, 'square', heavy ? 0.09 : 0.06);
    this.tone(base * 2.41, base * 2.1, 0.11, 'triangle', 0.07, 0.01);
    this.noise(0.09, heavy ? 850 : 1400, heavy ? 0.1 : 0.06);
  }

  grunt(tier: number, strong = false): void {
    // Voice gets deeper as player grows more muscular!
    const pitchBase = Math.max(95, 220 - tier * 20);
    const start = strong ? pitchBase * 1.15 : pitchBase * 0.95;
    const end = strong ? pitchBase * 0.65 : pitchBase * 1.18;
    this.tone(start, end, strong ? 0.19 : 0.13, 'sawtooth', strong ? 0.065 : 0.045);
    this.noise(strong ? 0.16 : 0.11, 520 + (6 - tier) * 80, 0.055);
  }

  perfect(combo: number): void {
    const step = Math.min(8, combo);
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5];
    const f = scale[step];
    this.tone(f, f * 1.02, 0.14, 'triangle', 0.16);
    this.tone(f * 1.5, f * 1.52, 0.16, 'sine', 0.11, 0.045);
  }

  goodRep(): void {
    this.tone(415, 520, 0.09, 'triangle', 0.12);
    this.clank(false);
  }

  miss(): void {
    this.tone(240, 110, 0.22, 'sawtooth', 0.11);
    this.tone(185, 92, 0.25, 'triangle', 0.09, 0.05);
  }

  heavyThud(): void {
    this.tone(110, 38, 0.26, 'sine', 0.22);
    this.noise(0.18, 220, 0.13);
  }

  footstep(alt: boolean): void {
    this.tone(alt ? 155 : 130, 62, 0.055, 'triangle', 0.075);
    this.noise(0.04, alt ? 680 : 540, 0.045);
  }

  flex(): void {
    this.tone(330, 660, 0.14, 'sine', 0.11);
    this.tone(660, 990, 0.18, 'triangle', 0.09, 0.08);
    this.tone(1320, 1320, 0.22, 'sine', 0.07, 0.14);
  }

  drink(): void {
    this.tone(320, 560, 0.09, 'sine', 0.12, 0);
    this.tone(360, 640, 0.09, 'sine', 0.12, 0.11);
    this.tone(410, 740, 0.12, 'sine', 0.13, 0.22);
  }

  cash(): void {
    this.tone(987.77, 987.77, 0.08, 'sine', 0.12, 0);
    this.tone(1318.51, 1318.51, 0.22, 'triangle', 0.14, 0.07);
  }

  megaPump(): void {
    // Dramatic bass drop + rising chord
    this.tone(150, 42, 0.36, 'sawtooth', 0.15);
    this.tone(261.63, 523.25, 0.35, 'triangle', 0.12, 0.05);
    this.tone(392, 783.99, 0.35, 'triangle', 0.1, 0.11);
    this.tone(523.25, 1046.5, 0.4, 'sine', 0.11, 0.18);
  }

  tierUp(): void {
    // Celebratory Flash brass fanfare!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      const delay = i === 3 ? 0.34 : i * 0.1;
      const dur = i === 3 ? 0.48 : 0.13;
      this.tone(n, n, dur, 'sawtooth', 0.085, delay);
      this.tone(n * 0.5, n * 0.5, dur, 'triangle', 0.09, delay);
    });
    this.noise(0.35, 1600, 0.06, 0.36);
  }

  shutter(): void {
    this.noise(0.05, 2900, 0.14);
    this.tone(1800, 620, 0.03, 'square', 0.05, 0.02);
  }

  crowdCheer(): void {
    this.noise(0.75, 920, 0.11, 0);
    this.noise(0.65, 1480, 0.07, 0.1);
    this.tone(392, 523.25, 0.25, 'triangle', 0.07, 0.08);
    this.tone(523.25, 659.25, 0.32, 'triangle', 0.07, 0.22);
  }

  rest(): void {
    this.tone(440, 392, 0.24, 'sine', 0.09, 0);
    this.tone(349.23, 261.63, 0.38, 'sine', 0.1, 0.2);
  }

  equip(): void {
    this.tone(480, 720, 0.09, 'triangle', 0.12);
    this.tone(720, 960, 0.12, 'sine', 0.1, 0.06);
  }
}

export const sound = new SoundEngine();
