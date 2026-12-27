import { ExerciseId } from './types';

/**
 * Complete pure Web Audio API cartoon gym SFX & formant vocal-effort synthesizer.
 * Zero external audio files required — works 100% offline in Web, Standalone HTML, and Windows EXE.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.85;
  private lastPantAt = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  getVolume(): number {
    return this.volume;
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

  getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) this.unlock();
    return this.ctx;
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
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const scaledGain = Math.max(0.0001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledGain, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private noise(
    duration: number,
    filterFreq: number,
    gainLevel = 0.09,
    delay = 0,
    q = 1.4,
    endFreq?: number,
    type: BiquadFilterType = 'bandpass'
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(64, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(60, filterFreq), now);
    if (endFreq && endFreq !== filterFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    const scaledGain = Math.max(0.0001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledGain, now + Math.min(0.02, duration * 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /**
   * Formant-filtered human vocal synthesis for expressive grunts, strains, "oofs", roars, and sighs.
   */
  private vocalEffort(opts: {
    startHz: number;
    endHz: number;
    duration: number;
    f1: number;
    f2: number;
    f1End?: number;
    gain?: number;
    breath?: number;
    delay?: number;
    vibrato?: boolean;
  }): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + (opts.delay ?? 0);
    const dur = opts.duration;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opts.startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endHz), now + dur);

    if (opts.vibrato) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(14, now);
      lfoGain.gain.setValueAtTime(opts.startHz * 0.045, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + dur + 0.03);
    }

    // Two vowel formant filters (makes it sound genuinely human/cartoon vocal!)
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(opts.f1, now);
    if (opts.f1End) {
      bp1.frequency.exponentialRampToValueAtTime(Math.max(120, opts.f1End), now + dur);
    }
    bp1.Q.setValueAtTime(4.2, now);

    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(opts.f2, now);
    bp2.Q.setValueAtTime(5.2, now);

    const env = ctx.createGain();
    const g = Math.max(0.0001, (opts.gain ?? 0.14) * this.volume);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(g, now + Math.min(0.025, dur * 0.22));
    env.gain.setValueAtTime(g * 0.86, now + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const merge = ctx.createGain();
    merge.gain.setValueAtTime(1, now);

    osc.connect(bp1);
    osc.connect(bp2);
    bp1.connect(merge);
    bp2.connect(merge);
    merge.connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + dur + 0.04);

    // Add natural breath aspiration layer
    if ((opts.breath ?? 0) > 0) {
      this.noise(dur * 0.95, opts.f2 * 0.72, opts.breath ?? 0.05, opts.delay ?? 0, 1.8);
    }
  }

  private tierPitch(tier: number): number {
    // Skinny rookie has a higher boyish voice; Golden Titan has a deep heroic rumble!
    return Math.max(92, 224 - (tier - 1) * 24);
  }

  // --- UI & NAVIGATION ---

  click(): void {
    this.tone(560, 340, 0.055, 'triangle', 0.075);
  }

  modalOpen(): void {
    this.tone(360, 560, 0.08, 'triangle', 0.07);
    this.tone(540, 740, 0.07, 'sine', 0.05, 0.03);
  }

  modalClose(): void {
    this.tone(520, 310, 0.08, 'triangle', 0.065);
  }

  errorBuzz(): void {
    this.tone(175, 130, 0.14, 'sawtooth', 0.085);
    this.tone(145, 110, 0.14, 'sawtooth', 0.075, 0.08);
  }

  startGame(): void {
    this.tone(392, 523.25, 0.12, 'triangle', 0.12, 0);
    this.tone(523.25, 659.25, 0.14, 'triangle', 0.12, 0.09);
    this.tone(659.25, 783.99, 0.24, 'triangle', 0.14, 0.18);
    this.noise(0.18, 1200, 0.05, 0.18);
  }

  // --- GYM STATIONS & WEIGHTS ---

  clank(heavy = false): void {
    const base = heavy ? 175 : 300;
    this.tone(base, base * 0.72, 0.15, 'square', heavy ? 0.09 : 0.06);
    this.tone(base * 2.41, base * 2.1, 0.13, 'triangle', 0.08, 0.012);
    this.noise(0.1, heavy ? 800 : 1450, heavy ? 0.11 : 0.065);
  }

  stationSwitch(id: ExerciseId): void {
    if (id === 'curls') {
      this.clank(false);
    } else if (id === 'cable_push' || id === 'lat_pulldown') {
      // Cable pulley zip + pin click
      this.tone(920, 1280, 0.05, 'triangle', 0.075);
      this.noise(0.12, 1600, 0.06, 0.02, 2.2, 2400);
      this.clank(id === 'lat_pulldown');
    } else if (id === 'bench' || id === 'db_bench' || id === 'pec_fly' || id === 'ohp') {
      this.clank(id !== 'db_bench');
      this.tone(id === 'pec_fly' ? 310 : id === 'ohp' ? 280 : 240, 180, 0.1, 'triangle', 0.08, 0.05);
    } else if (id === 'squat' || id === 'leg_press' || id === 'leg_ext' || id === 'calf_raise') {
      this.heavyThud(id === 'leg_press' ? 0.72 : id === 'leg_ext' ? 0.42 : 0.55);
      this.noise(0.11, id === 'leg_ext' ? 1120 : 520, 0.07, 0.03, 1.5, 900);
      this.clank(id !== 'leg_ext');
    } else if (id === 'abs' || id === 'hanging_raise') {
      // Mat slap or steel grip clang
      this.noise(0.11, id === 'hanging_raise' ? 1150 : 380, 0.11, 0, 1.1);
      this.tone(id === 'hanging_raise' ? 320 : 170, 95, 0.09, 'sine', 0.11);
    } else {
      // Treadmill startup beep & belt hum
      this.tone(880, 880, 0.06, 'sine', 0.09, 0);
      this.tone(1174, 1174, 0.08, 'sine', 0.09, 0.08);
      this.noise(0.16, 420, 0.05, 0.1, 2.0, 920);
    }
  }

  weightChange(up: boolean, level: number): void {
    const base = 170 + level * 26;
    this.tone(up ? base * 0.85 : base * 1.15, up ? base * 1.12 : base * 0.78, 0.11, 'square', 0.065);
    this.tone(base * 2.2, base * 1.9, 0.12, 'triangle', 0.075, 0.015);
    this.noise(0.09, 950 + level * 120, up ? 0.09 : 0.07);
  }

  // --- EXERCISE-SPECIFIC WORKOUT FOLEY ---

  exerciseRep(id: ExerciseId, weightLevel: number, perfect: boolean): void {
    const heavy = weightLevel >= 4;
    if (id === 'curls' || id === 'db_bench') {
      this.noise(0.13, id === 'db_bench' ? 540 : 620, 0.065, 0, 1.5, 1650);
      this.tone(perfect ? 420 : 320, perfect ? 640 : 460, 0.09, 'triangle', 0.065, 0.05);
      this.clank(id === 'db_bench' && heavy);
    } else if (id === 'cable_push' || id === 'leg_ext') {
      // Smooth pulley zip + stack click
      this.noise(0.16, id === 'leg_ext' ? 1900 : 2200, 0.08, 0, 2.0, 900);
      this.tone(id === 'leg_ext' ? 380 : 520, 240, 0.1, 'triangle', 0.075, 0.02);
      this.tone(heavy ? 190 : 280, 140, 0.08, 'square', 0.055, 0.11);
    } else if (id === 'lat_pulldown' || id === 'calf_raise') {
      // Heavy stack zip + deep kiss
      this.noise(0.18, id === 'calf_raise' ? 1300 : 1800, 0.09, 0, 1.7, 680);
      this.clank(heavy);
      this.heavyThud(id === 'calf_raise' ? 0.56 : 0.42);
    } else if (id === 'bench' || id === 'ohp') {
      this.noise(0.16, id === 'ohp' ? 580 : 480, heavy ? 0.11 : 0.08, 0, 1.2, 1300);
      this.tone(id === 'ohp' ? 195 : 160, 92, 0.14, 'triangle', heavy ? 0.14 : 0.09, 0.02);
      this.clank(heavy);
    } else if (id === 'pec_fly') {
      // Dual steel arm sweep + cable squeeze ping
      this.noise(0.15, 760, 0.08, 0, 1.6, 1750);
      this.tone(280, 440, 0.11, 'triangle', 0.075, 0.03);
      this.tone(heavy ? 210 : 310, 165, 0.08, 'square', 0.05, 0.12);
    } else if (id === 'squat') {
      this.noise(0.17, 360, 0.11, 0, 1.0, 980);
      this.heavyThud(heavy ? 0.95 : 0.58);
      this.tone(125, 210, 0.12, 'triangle', 0.08, 0.05);
    } else if (id === 'leg_press') {
      // Industrial hydraulic sled rail slide + heavy plate boom!
      this.noise(0.2, 420, 0.1, 0, 1.3, 1180);
      this.heavyThud(heavy ? 1.05 : 0.72);
      this.clank(heavy);
    } else if (id === 'abs' || id === 'hanging_raise') {
      this.noise(0.12, id === 'hanging_raise' ? 1650 : 1400, 0.085, 0, 1.8, 600);
      this.tone(id === 'hanging_raise' ? 300 : 240, 130, 0.08, 'sine', 0.1, 0.01);
      if (perfect) this.tone(660, 880, 0.08, 'triangle', 0.07, 0.04);
    } else {
      this.footstep(true);
      this.noise(0.08, 1200, 0.05, 0.02, 2.2, 2200);
    }
  }

  // --- EXPRESSIVE VOCAL EFFORT, PAIN, STRAIN & FATIGUE ---

  grunt(tier: number, strong = false): void {
    const p = this.tierPitch(tier);
    if (strong) {
      // Punchy "HUH-AHH!" power grunt
      this.vocalEffort({
        startHz: p * 1.18,
        endHz: p * 0.68,
        duration: 0.21,
        f1: 680,
        f1End: 460,
        f2: 1220,
        gain: 0.135,
        breath: 0.07,
      });
    } else {
      // Short focused "hnh" effort grunt
      this.vocalEffort({
        startHz: p * 0.95,
        endHz: p * 1.1,
        duration: 0.14,
        f1: 520,
        f1End: 610,
        f2: 1080,
        gain: 0.1,
        breath: 0.05,
      });
    }
  }

  /**
   * Strained lifting groan ("HNNNGH!") when lifting heavy weights or low energy!
   */
  strainGroan(tier: number, intensity = 0.7): void {
    const p = this.tierPitch(tier);
    this.vocalEffort({
      startHz: p * 0.88,
      endHz: p * 1.24,
      duration: 0.28 + intensity * 0.12,
      f1: 420,
      f1End: 640,
      f2: 960,
      gain: 0.11 + intensity * 0.04,
      breath: 0.065,
      vibrato: true,
    });
  }

  /**
   * Comic "OOF / OWW!" vocal struggle + bar wobble rattle on a missed rep!
   */
  oofPain(tier: number): void {
    const p = this.tierPitch(tier);
    this.vocalEffort({
      startHz: p * 1.38,
      endHz: p * 0.52,
      duration: 0.26,
      f1: 640,
      f1End: 310,
      f2: 920,
      gain: 0.15,
      breath: 0.08,
    });
    // Wobble rattle of dropped/shaky iron
    this.tone(240, 110, 0.22, 'sawtooth', 0.09, 0.02);
    this.tone(185, 86, 0.25, 'triangle', 0.08, 0.08);
    this.noise(0.14, 920, 0.08, 0.05);
  }

  /**
   * Comical knee/arm creak when a skinny rookie tries heavy iron!
   */
  boneCreak(): void {
    this.tone(640, 420, 0.055, 'square', 0.038, 0);
    this.tone(510, 740, 0.048, 'triangle', 0.04, 0.055);
  }

  /**
   * Heavy tired gasping when energy runs out ("HAH... huh...").
   */
  exhaustedGasp(tier: number): void {
    const p = this.tierPitch(tier);
    // Inhale gasp
    this.noise(0.16, 1300, 0.09, 0, 2.0, 2200);
    // Tired downward sigh "hahhh..."
    this.vocalEffort({
      startHz: p * 1.05,
      endHz: p * 0.56,
      duration: 0.34,
      f1: 690,
      f1End: 360,
      f2: 1240,
      gain: 0.1,
      breath: 0.09,
      delay: 0.14,
    });
    // Soft second pant
    this.noise(0.16, 980, 0.065, 0.48, 1.8, 520);
  }

  /**
   * Throttled ambient panting breath when energy is critically low (< 24%).
   */
  pantIfTired(tier: number): void {
    const now = Date.now();
    if (now - this.lastPantAt < 1850) return;
    this.lastPantAt = now;
    const p = this.tierPitch(tier);
    this.noise(0.14, 1180, 0.05, 0, 2.1, 700);
    this.vocalEffort({
      startHz: p * 0.85,
      endHz: p * 0.65,
      duration: 0.14,
      f1: 580,
      f1End: 390,
      f2: 1120,
      gain: 0.048,
      breath: 0.045,
      delay: 0.06,
    });
  }

  // --- COMBOS & IMPACTS ---

  perfect(combo: number): void {
    const step = Math.min(8, combo);
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5];
    const f = scale[step];
    this.tone(f, f * 1.02, 0.14, 'triangle', 0.14);
    this.tone(f * 1.5, f * 1.52, 0.16, 'sine', 0.1, 0.045);
  }

  goodRep(): void {
    this.tone(415, 520, 0.09, 'triangle', 0.11);
  }

  miss(): void {
    this.tone(240, 110, 0.22, 'sawtooth', 0.1);
    this.tone(185, 92, 0.25, 'triangle', 0.08, 0.05);
  }

  heavyThud(scale = 1): void {
    this.tone(112, 36, 0.26, 'sine', 0.2 * scale);
    this.noise(0.18, 220, 0.12 * scale);
  }

  footstep(alt: boolean): void {
    this.tone(alt ? 158 : 132, 62, 0.058, 'triangle', 0.085);
    this.noise(0.042, alt ? 720 : 540, 0.055);
    // Tiny rubber sneaker squeak on treadmill
    if (Math.random() < 0.35) {
      this.tone(alt ? 1850 : 1620, alt ? 2150 : 1890, 0.032, 'sine', 0.018, 0.01);
    }
  }

  // --- FLEX, SHIRT TOGGLE, DRINKS & REST ---

  flex(tier = 3): void {
    const p = this.tierPitch(tier);
    this.tone(330, 660, 0.14, 'sine', 0.1);
    this.tone(660, 990, 0.18, 'triangle', 0.08, 0.08);
    this.tone(1320, 1320, 0.22, 'sine', 0.065, 0.14);
    this.vocalEffort({
      startHz: p * 1.12,
      endHz: p * 0.82,
      duration: 0.22,
      f1: 620,
      f1End: 460,
      f2: 1180,
      gain: 0.095,
      breath: 0.04,
      delay: 0.04,
    });
  }

  shirtToggle(takingOff: boolean): void {
    // Crisp fabric whoosh + pop!
    if (takingOff) {
      this.noise(0.19, 920, 0.12, 0, 1.3, 2800);
      this.tone(340, 740, 0.11, 'triangle', 0.08, 0.08);
      this.tone(740, 1080, 0.1, 'sine', 0.06, 0.14);
    } else {
      this.noise(0.18, 2200, 0.1, 0, 1.4, 780);
      this.tone(540, 310, 0.1, 'triangle', 0.075, 0.06);
    }
  }

  drink(kind: 'water' | 'protein' | 'preworkout' | 'creatine' = 'water'): void {
    // Classic comic glug-glug-glug!
    this.tone(320, 560, 0.09, 'sine', 0.12, 0);
    this.tone(360, 640, 0.09, 'sine', 0.12, 0.11);
    this.tone(410, 740, 0.12, 'sine', 0.13, 0.22);

    if (kind === 'preworkout') {
      // Electric fizz & turbo charge!
      this.noise(0.32, 2400, 0.08, 0.18, 1.6, 5200);
      this.tone(260, 1040, 0.3, 'sawtooth', 0.08, 0.22);
    } else if (kind === 'protein' || kind === 'creatine') {
      // Satisfied power chime
      this.tone(587.33, 880, 0.2, 'triangle', 0.1, 0.28);
      this.tone(880, 1174.66, 0.24, 'sine', 0.09, 0.35);
    } else {
      // Refreshing "ahh!" exhale
      this.noise(0.16, 1150, 0.055, 0.3, 1.8, 650);
    }
  }

  rest(tier = 2): void {
    const p = this.tierPitch(tier);
    // Sleepy downward yawn + gentle night chord + bright morning ping!
    this.vocalEffort({
      startHz: p * 1.1,
      endHz: p * 0.58,
      duration: 0.34,
      f1: 680,
      f1End: 340,
      f2: 1120,
      gain: 0.075,
      breath: 0.06,
    });
    this.tone(392, 329.63, 0.28, 'sine', 0.09, 0.15);
    this.tone(523.25, 659.25, 0.22, 'triangle', 0.11, 0.52);
    this.tone(783.99, 1046.5, 0.28, 'sine', 0.1, 0.64);
  }

  // --- SHOP, QUESTS, EVOLUTION & STAGE SHOWS ---

  cash(): void {
    this.tone(987.77, 987.77, 0.08, 'sine', 0.12, 0);
    this.tone(1318.51, 1318.51, 0.24, 'triangle', 0.14, 0.07);
    this.noise(0.08, 4200, 0.04, 0.07, 2.5);
  }

  equip(): void {
    this.tone(480, 720, 0.09, 'triangle', 0.11);
    this.tone(720, 960, 0.12, 'sine', 0.095, 0.06);
  }

  megaPump(): void {
    // Dramatic bass drop + rising power chord + heroic roar!
    this.tone(150, 40, 0.38, 'sawtooth', 0.15);
    this.tone(261.63, 523.25, 0.35, 'triangle', 0.12, 0.05);
    this.tone(392, 783.99, 0.35, 'triangle', 0.1, 0.11);
    this.tone(523.25, 1046.5, 0.42, 'sine', 0.11, 0.18);
    this.vocalEffort({
      startHz: 118,
      endHz: 86,
      duration: 0.42,
      f1: 720,
      f1End: 520,
      f2: 1260,
      gain: 0.11,
      breath: 0.07,
      delay: 0.08,
    });
  }

  bodyEvolve(): void {
    // Smooth shimmering muscle-upgrade arpeggio!
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.18, 'triangle', 0.11, i * 0.07);
      this.tone(n * 2, n * 2, 0.15, 'sine', 0.055, i * 0.07 + 0.02);
    });
  }

  tierUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      const delay = i === 3 ? 0.34 : i * 0.1;
      const dur = i === 3 ? 0.5 : 0.13;
      this.tone(n, n, dur, 'sawtooth', 0.085, delay);
      this.tone(n * 0.5, n * 0.5, dur, 'triangle', 0.095, delay);
    });
    this.noise(0.35, 1600, 0.06, 0.36);
  }

  shutter(): void {
    this.noise(0.05, 2900, 0.14);
    this.tone(1800, 620, 0.03, 'square', 0.05, 0.02);
  }

  poseStrike(tier: number, good: boolean): void {
    this.shutter();
    if (good) {
      this.flex(tier);
    } else {
      this.oofPain(tier);
    }
  }

  crowdCheer(): void {
    this.noise(0.8, 920, 0.11, 0);
    this.noise(0.7, 1480, 0.075, 0.1);
    this.tone(392, 523.25, 0.25, 'triangle', 0.07, 0.08);
    this.tone(523.25, 659.25, 0.32, 'triangle', 0.07, 0.22);
  }

  stageFail(): void {
    this.tone(311.13, 277.18, 0.26, 'sawtooth', 0.09, 0);
    this.tone(261.63, 196, 0.44, 'triangle', 0.1, 0.22);
  }
}

export const sound = new SoundEngine();
