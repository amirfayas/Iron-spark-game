import { sound } from './audio';

export type MusicMood = 'title' | 'gym' | 'pump' | 'show' | 'paused';

interface ChordVoicing {
  bass: number; // MIDI note
  notes: number[]; // MIDI notes for Rhodes/keys
  scale: number[]; // MIDI notes for melodic motif / arp (relative octave)
}

interface SectionDef {
  id: string;
  energy: number; // 0..1 base brightness
  chords: ChordVoicing[]; // 4 bars per section
  nextWeights: Array<{ id: string; w: number }>;
}

function midiToHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/**
 * 5 complementary 4-bar chord progressions in C/F/Am (warm, sunlit, funky Flash gym feel).
 * Sections transition dynamically like a live band — no detectable start or end loop seam!
 */
const SECTIONS: Record<string, SectionDef> = {
  // Sunny welcoming funk (Fmaj7 -> G6 -> Em7 -> Am9)
  sunny: {
    id: 'sunny',
    energy: 0.65,
    chords: [
      { bass: 41, notes: [57, 60, 64, 67], scale: [69, 72, 74, 76, 79, 81] },
      { bass: 43, notes: [59, 62, 64, 67], scale: [71, 74, 76, 79, 81, 83] },
      { bass: 40, notes: [55, 59, 62, 67], scale: [67, 71, 74, 76, 79, 83] },
      { bass: 45, notes: [55, 60, 64, 71], scale: [69, 72, 74, 76, 79, 84] },
    ],
    nextWeights: [
      { id: 'drive', w: 3 },
      { id: 'heroic', w: 2 },
      { id: 'breeze', w: 2 },
    ],
  },
  // Energetic gym pump groove (Dm9 -> G13 -> Cmaj9 -> A7)
  drive: {
    id: 'drive',
    energy: 0.85,
    chords: [
      { bass: 38, notes: [57, 60, 64, 65], scale: [69, 72, 74, 76, 77, 81] },
      { bass: 43, notes: [59, 64, 65, 69], scale: [71, 74, 76, 79, 81, 83] },
      { bass: 36, notes: [55, 59, 62, 64], scale: [67, 71, 72, 74, 76, 79] },
      { bass: 45, notes: [55, 61, 64, 69], scale: [69, 73, 76, 79, 81, 85] },
    ],
    nextWeights: [
      { id: 'heroic', w: 3 },
      { id: 'bridge', w: 2 },
      { id: 'sunny', w: 2 },
    ],
  },
  // Uplifting heroic peak (Bbmaj7 -> C9 -> Am7 -> Dm9)
  heroic: {
    id: 'heroic',
    energy: 0.92,
    chords: [
      { bass: 46, notes: [58, 62, 65, 69], scale: [70, 74, 77, 79, 81, 84] },
      { bass: 36, notes: [58, 62, 64, 67], scale: [72, 74, 76, 79, 82, 84] },
      { bass: 45, notes: [57, 60, 64, 67], scale: [69, 72, 76, 79, 81, 84] },
      { bass: 38, notes: [57, 60, 64, 65], scale: [69, 74, 76, 77, 81, 84] },
    ],
    nextWeights: [
      { id: 'breeze', w: 3 },
      { id: 'sunny', w: 2 },
      { id: 'drive', w: 2 },
    ],
  },
  // Smooth cool breather (Gm9 -> C9 -> Fmaj7 -> Dm7)
  breeze: {
    id: 'breeze',
    energy: 0.52,
    chords: [
      { bass: 43, notes: [58, 62, 65, 69], scale: [67, 70, 74, 77, 79, 81] },
      { bass: 36, notes: [58, 62, 64, 67], scale: [70, 72, 76, 79, 81, 84] },
      { bass: 41, notes: [57, 60, 64, 69], scale: [69, 72, 76, 77, 81, 84] },
      { bass: 38, notes: [53, 57, 60, 64], scale: [69, 72, 74, 76, 79, 81] },
    ],
    nextWeights: [
      { id: 'sunny', w: 3 },
      { id: 'drive', w: 2 },
      { id: 'bridge', w: 1 },
    ],
  },
  // Surprising cinematic bridge (Bbmaj7 -> Bbm6 -> Am7 -> D7)
  bridge: {
    id: 'bridge',
    energy: 0.78,
    chords: [
      { bass: 46, notes: [58, 62, 65, 69], scale: [70, 74, 77, 81, 82, 86] },
      { bass: 46, notes: [58, 61, 65, 67], scale: [70, 73, 77, 79, 82, 85] },
      { bass: 45, notes: [57, 60, 64, 67], scale: [69, 72, 76, 79, 81, 84] },
      { bass: 38, notes: [54, 60, 62, 66], scale: [69, 72, 74, 78, 81, 84] },
    ],
    nextWeights: [
      { id: 'breeze', w: 2 },
      { id: 'drive', w: 3 },
      { id: 'heroic', w: 2 },
    ],
  },
};

// Multiple rotating 16-step funk bass patterns (velocity 0..1, -1 = rest, 12 = octave pop!)
const BASS_PATTERNS: Array<Array<{ vel: number; oct: number; len: number }>> = [
  // Classic disco-funk bounce
  [
    { vel: 0.95, oct: 0, len: 2 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.65, oct: 12, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.85, oct: 0, len: 2 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.55, oct: 7, len: 1 }, { vel: 0.7, oct: 0, len: 1 },
    { vel: 0.9, oct: 0, len: 2 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.72, oct: 12, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.75, oct: 7, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.68, oct: 10, len: 1 }, { vel: 0, oct: 0, len: 0 },
  ],
  // Syncopated pocket groove
  [
    { vel: 0.95, oct: 0, len: 3 }, { vel: 0, oct: 0, len: 0 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.72, oct: 0, len: 1 },
    { vel: 0, oct: 0, len: 0 }, { vel: 0.8, oct: 12, len: 1 }, { vel: 0.6, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.9, oct: 0, len: 2 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.72, oct: 7, len: 2 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.65, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.7, oct: 12, len: 1 }, { vel: 0, oct: 0, len: 0 },
  ],
  // Driving pumping eighths
  [
    { vel: 0.92, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.68, oct: 12, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.85, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.7, oct: 12, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.88, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.7, oct: 7, len: 1 }, { vel: 0, oct: 0, len: 0 },
    { vel: 0.82, oct: 0, len: 1 }, { vel: 0, oct: 0, len: 0 }, { vel: 0.72, oct: 12, len: 1 }, { vel: 0.5, oct: 7, len: 1 },
  ],
];

// Comping chord stab rhythms (indices within 16 steps)
const COMP_PATTERNS = [
  [0, 6, 10, 14],
  [0, 3, 8, 13],
  [0, 6, 12],
  [2, 6, 10, 14],
];

/**
 * Endless procedural Web Audio soundtrack engine (~10 KB, ZERO external MP3 files!).
 * Dynamically weaves 5 evolving harmonic sections, live drum fills, funk bass variations,
 * electric piano comping, and airy melodic motifs — completely seamless forever.
 */
class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: number | null = null;
  private isRunning = false;
  private enabled = true;
  private masterMuted = false;
  private volume = 0.65;
  private mood: MusicMood = 'title';

  // Musical clock state
  private bpm = 118;
  private nextStepTime = 0;
  private stepInBar = 0; // 0..15
  private barInSection = 0; // 0..3
  private totalBars = 0;
  private section: SectionDef = SECTIONS.sunny;
  private sectionCycles = 0;
  private bassPatternIdx = 0;
  private compPatternIdx = 0;
  private leadNoteIdx = 2;
  private leadRestingBars = 0;

  setMood(next: MusicMood): void {
    if (this.mood === next) return;
    this.mood = next;
    this.applyMoodMix();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyMoodMix();
    if (enabled && !this.masterMuted) {
      this.ensureStarted();
    }
  }

  setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.applyMoodMix();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyMoodMix();
  }

  getVolume(): number {
    return this.volume;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Call on any user gesture to unlock and start the seamless background soundtrack.
   */
  ensureStarted(): void {
    if (typeof window === 'undefined') return;
    const ctx = sound.getAudioContext();
    if (!ctx) return;

    if (!this.ctx || this.ctx !== ctx) {
      this.ctx = ctx;
      this.setupBuses(ctx);
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (!this.isRunning) {
      this.isRunning = true;
      this.nextStepTime = ctx.currentTime + 0.08;
      this.timerId = window.setInterval(() => this.scheduler(), 60);
    }
    this.applyMoodMix();
  }

  stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isRunning = false;
  }

  private setupBuses(ctx: AudioContext): void {
    // Shared master filter (smoothly muffles music when opening menus/modals!)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(14000, ctx.currentTime);
    filter.Q.setValueAtTime(0.8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Subtle lush slapback/eighth-note warm delay for depth (makes chords & melodies feel studio-mixed!)
    const delaySend = ctx.createGain();
    delaySend.gain.setValueAtTime(0.28, ctx.currentTime);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime((60 / this.bpm) * 0.75, ctx.currentTime); // dotted 8th

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(2400, ctx.currentTime);

    const delayFb = ctx.createGain();
    delayFb.gain.setValueAtTime(0.32, ctx.currentTime);

    delaySend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFb);
    delayFb.connect(delay);
    delayFilter.connect(filter);

    filter.connect(gain);
    gain.connect(ctx.destination);

    this.masterFilter = filter;
    this.masterGain = gain;
    this.delaySend = delaySend;

    // Reusable short white-noise buffer for drums/percussion (super lightweight!)
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  private applyMoodMix(): void {
    if (!this.ctx || !this.masterGain || !this.masterFilter) return;
    const now = this.ctx.currentTime;
    const silent = this.masterMuted || !this.enabled || this.volume <= 0.001;
    const volScale = this.volume / 0.65;

    let targetGain = 0.24;
    let targetCutoff = 14000;

    if (silent) {
      targetGain = 0.0001;
      targetCutoff = 450;
    } else if (this.mood === 'title') {
      targetGain = 0.2 * volScale;
      targetCutoff = 4200;
    } else if (this.mood === 'paused') {
      targetGain = 0.14 * volScale;
      targetCutoff = 760; // Smooth muffled door-closed vibe!
    } else if (this.mood === 'pump') {
      targetGain = 0.28 * volScale;
      targetCutoff = 16500;
    } else if (this.mood === 'show') {
      targetGain = 0.29 * volScale;
      targetCutoff = 16500;
    } else {
      targetGain = 0.24 * volScale;
    }

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, targetGain), now, 0.18);
    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(targetCutoff, now, 0.22);
  }

  private scheduler(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const lookAhead = 0.22;
    while (this.nextStepTime < ctx.currentTime + lookAhead) {
      // Subtle 16th-note swing for human bounce
      const secPer16th = 60 / (this.bpm * 4);
      const isOff16th = this.stepInBar % 2 === 1;
      const swingOffset = isOff16th ? secPer16th * 0.14 : 0;

      if (!this.masterMuted && this.enabled) {
        this.scheduleStep(this.nextStepTime + swingOffset, this.stepInBar, secPer16th);
      }

      this.nextStepTime += secPer16th;
      this.stepInBar += 1;
      if (this.stepInBar >= 16) {
        this.stepInBar = 0;
        this.advanceBar();
      }
    }
  }

  private advanceBar(): void {
    this.totalBars += 1;
    this.barInSection += 1;
    if (this.barInSection >= 4) {
      this.barInSection = 0;
      this.sectionCycles += 1;

      // Smoothly pivot to a complementary harmonic section using weighted flow!
      const weights = this.section.nextWeights;
      const total = weights.reduce((s, item) => s + item.w, 0);
      let r = Math.random() * total;
      let picked = weights[0].id;
      for (const item of weights) {
        r -= item.w;
        if (r <= 0) {
          picked = item.id;
          break;
        }
      }
      this.section = SECTIONS[picked] ?? SECTIONS.sunny;

      // Subtly vary rhythm patterns across sections so ears stay fresh
      if (this.sectionCycles % 2 === 0 || Math.random() < 0.45) {
        this.bassPatternIdx = (this.bassPatternIdx + 1 + Math.floor(Math.random() * 2)) % BASS_PATTERNS.length;
      }
      if (Math.random() < 0.55) {
        this.compPatternIdx = Math.floor(Math.random() * COMP_PATTERNS.length);
      }

      // Breathe naturally — occasionally rest the lead synth for 1–2 bars!
      this.leadRestingBars = this.section.id === 'breeze' || Math.random() < 0.3 ? 1 : 0;
    } else if (this.leadRestingBars > 0) {
      this.leadRestingBars -= 1;
    }
  }

  private scheduleStep(t: number, step: number, s16: number): void {
    const chord = this.section.chords[this.barInSection];
    const isTransitionBar = this.barInSection === 3;
    const isTitle = this.mood === 'title';
    const isPump = this.mood === 'pump';
    const isShow = this.mood === 'show';

    // Gentle section crash shimmer on bar 0 when switching sections
    if (step === 0 && this.barInSection === 0 && this.totalBars > 0 && !isTitle) {
      this.playCymbalShimmer(t, isPump || isShow ? 0.14 : 0.08);
    }

    // --- DRUMS ---
    // Kick (4-on-the-floor funk pulse with subtle ghost kick on high energy!)
    const kickHit =
      step === 0 ||
      step === 4 ||
      step === 8 ||
      step === 12 ||
      (!isTitle && (isPump || isShow) && step === 14 && this.barInSection % 2 === 1);
    if (kickHit) {
      const kickVel = isTitle ? 0.48 : step === 0 ? 0.88 : step === 14 ? 0.52 : 0.78;
      this.playKick(t, kickVel);
    }

    // Snare / Clap on 2 & 4 + playful drum pickup fill before a new section!
    if (step === 4 || step === 12) {
      if (!isTitle) this.playClapSnare(t, isPump || isShow ? 0.72 : 0.56);
      else this.playSoftRim(t, 0.28);
    } else if (isTransitionBar && !isTitle && (step === 14 || step === 15) && Math.random() < 0.72) {
      this.playTomFill(t, step === 14 ? 190 : 145, 0.28);
    }

    // Hi-hats / Shaker (bouncy 16th-note swing with velocity humanization!)
    const human = 0.82 + Math.random() * 0.3;
    if (step % 2 === 0) {
      const openLift = step === 2 || step === 6 || step === 10 || step === 14;
      this.playHat(t, (openLift ? 0.28 : 0.16) * human * (isTitle ? 0.55 : 1), openLift && !isTitle && (isPump || isShow));
    } else if (!isTitle && (isPump || isShow || this.section.energy > 0.7)) {
      this.playHat(t, 0.11 * human, false);
    }

    // --- ELECTRIC FUNK BASS ---
    const bPat = BASS_PATTERNS[this.bassPatternIdx];
    const bHit = bPat[step];
    if (bHit.vel > 0) {
      // Extra octave sparkle on Mega Pump!
      const note = chord.bass + (isPump && step === 10 ? 12 : bHit.oct);
      const dur = Math.max(0.09, bHit.len * s16 * 0.92);
      const bassGain = bHit.vel * (isTitle ? 0.55 : isPump ? 1.12 : 0.92);
      this.playBass(t, midiToHz(note), dur, bassGain, isPump || isShow);
    }

    // --- WARM RHODES / KEYS CHORDS ---
    if (isTitle || this.mood === 'paused' || this.section.id === 'breeze') {
      // Lush sustained electric piano pad at the top of each bar
      if (step === 0) {
        this.playPadChord(t, chord.notes, s16 * 15.2, isTitle ? 0.48 : 0.4);
      }
    } else {
      // Funky bouncy comping stabs
      const cPat = COMP_PATTERNS[this.compPatternIdx];
      if (cPat.includes(step)) {
        const dur = step === 0 ? s16 * 3.1 : s16 * 1.9;
        this.playKeysStab(t, chord.notes, dur, isPump || isShow ? 0.48 : 0.36);
      }
    }

    // --- PLAYFUL MELODIC LEAD / ARPEGGIO (breathes naturally so it never loops robotically!) ---
    if (!isTitle && this.leadRestingBars === 0) {
      const wantArp = isPump || isShow;
      if (wantArp && step % 2 === 0) {
        // Shimmering energetic synth arpeggio during Mega Pump & Stage Shows!
        const idx = (step / 2 + this.barInSection) % chord.scale.length;
        const n = chord.scale[idx];
        this.playLeadNote(t, midiToHz(n), s16 * 1.45, 0.24, true);
      } else if (step === 0 || step === 3 || step === 6 || step === 8 || step === 11 || step === 14) {
        // Spontaneous melodic phrasing with breathing rests
        const playProb = step === 0 ? 0.72 : 0.44;
        if (Math.random() < playProb) {
          // Stepwise contour walk so it genuinely sounds composed!
          const delta = Math.random() < 0.35 ? 0 : Math.random() < 0.5 ? 1 : -1;
          this.leadNoteIdx = Math.max(0, Math.min(chord.scale.length - 1, this.leadNoteIdx + delta));
          const n = chord.scale[this.leadNoteIdx] + (Math.random() < 0.14 ? 12 : 0);
          const dur = (step === 0 || step === 8 ? 2.6 : 1.7) * s16;
          this.playLeadNote(t, midiToHz(n), dur, 0.21, false);
        }
      }
    }
  }

  // --- SYNTH INSTRUMENTS ---

  private playKick(t: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.12);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.46 * vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);

    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  private playClapSnare(t: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter || !this.noiseBuffer) return;

    // Crisp filtered clap noise
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, t);
    bp.Q.setValueAtTime(1.1, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterFilter);
    if (this.delaySend) g.connect(this.delaySend);
    src.start(t);
    src.stop(t + 0.18);

    // Subtle snappy body thump
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.06);
    bg.gain.setValueAtTime(0.14 * vel, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    body.connect(bg);
    bg.connect(this.masterFilter);
    body.start(t);
    body.stop(t + 0.09);
  }

  private playSoftRim(t: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.03);
    g.gain.setValueAtTime(0.18 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  private playTomFill(t: number, hz: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(hz * 0.56, t + 0.14);
    g.gain.setValueAtTime(0.32 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  private playHat(t: number, vel: number, open: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(open ? 6200 : 7800, t);

    const g = ctx.createGain();
    const dur = open ? 0.14 : 0.042;
    g.gain.setValueAtTime(0.17 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterFilter);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  private playCymbalShimmer(t: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.setValueAtTime(5200, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24 * vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterFilter);
    if (this.delaySend) g.connect(this.delaySend);
    src.start(t);
    src.stop(t + 0.44);
  }

  private playBass(t: number, hz: number, dur: number, vel: number, bright: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(hz, t);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(hz * 0.5, t); // warm sub-body!

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(bright ? 1280 : 880, t);
    lp.frequency.exponentialRampToValueAtTime(210, t + dur);
    lp.Q.setValueAtTime(3.2, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.23 * vel, t + 0.01);
    g.gain.setValueAtTime(0.18 * vel, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(this.masterFilter);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.06);
    osc2.stop(t + dur + 0.06);
  }

  private playKeysStab(t: number, midiNotes: number[], dur: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, t);
    chordGain.gain.linearRampToValueAtTime((0.16 * vel) / Math.max(1, midiNotes.length * 0.55), t + 0.012);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(980, t + dur);

    lp.connect(chordGain);
    chordGain.connect(this.masterFilter);
    if (this.delaySend) chordGain.connect(this.delaySend);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      // Tiny detune warmth!
      osc.frequency.setValueAtTime(midiToHz(midiNotes[i]) * (i === 1 ? 1.002 : i === 2 ? 0.998 : 1), t);
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  }

  private playPadChord(t: number, midiNotes: number[], dur: number, vel: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.13 * vel) / Math.max(1, midiNotes.length * 0.55), t + 0.14);
    g.gain.setValueAtTime((0.11 * vel) / Math.max(1, midiNotes.length * 0.55), t + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, t);
    lp.connect(g);
    g.connect(this.masterFilter);
    if (this.delaySend) g.connect(this.delaySend);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(midiNotes[i]), t);
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.22);
    }
  }

  private playLeadNote(t: number, hz: number, dur: number, vel: number, bright: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterFilter) return;

    const osc = ctx.createOscillator();
    osc.type = bright ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(hz, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16 * vel, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);

    osc.connect(g);
    g.connect(this.masterFilter);
    if (this.delaySend) g.connect(this.delaySend);
    osc.start(t);
    osc.stop(t + dur + 0.12);
  }
}

export const music = new MusicEngine();
