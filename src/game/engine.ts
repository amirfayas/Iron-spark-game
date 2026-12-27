import { sound } from './audio';
import { drawCharacter } from './character';
import {
  clearSave,
  createInitialSave,
  createProfile,
  DEFAULT_SETTINGS,
  deleteProfile,
  EXERCISES,
  EXERCISE_ORDER,
  generateDailyQuests,
  getActiveProfileId,
  getNextTier,
  getOverallScore,
  getPhysiqueStageInfo,
  getTierForOverall,
  listProfiles,
  loadProfileSave,
  loadSave,
  PHYSIQUE_STAGES,
  PROFILE_ACCENTS,
  QUOTES,
  setActiveProfileId,
  SHOP_ITEMS,
  STAGE_SHOWS,
  writeProfileSave,
  writeSave,
} from './data';
import { drawExerciseRoom } from './exerciseRooms';
import { CoachMood, drawGymScene } from './gymScene';
import { music, MusicMood } from './music';
import {
  AccessoryId,
  CharacterMood,
  CharacterRenderState,
  ExerciseId,
  FloatingText,
  GameScreen,
  GameSettings,
  HairStyle,
  HUDState,
  MuscleStats,
  Particle,
  PlayerSave,
  SpeechBubble,
  StageShowDef,
  StageShowState,
  TierDef,
  TopStyle,
} from './types';

const INK = '#1B1F2A';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class IronSparkEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (hud: HUDState) => void;
  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private hudThrottle = 0;

  private w = 1280;
  private h = 720;
  private dpr = 1;

  private save: PlayerSave;
  private activeProfileId: string | null = null;
  private hasSaveOnBoot = false;
  private screen: GameScreen = 'TITLE_MENU';
  private viewMode: 'hub' | 'station' = 'hub';
  private roomTransition = 0; // 0..1 snappy transition wipe/zoom
  private resizeObserver: ResizeObserver | null = null;

  private exercise: ExerciseId = 'curls';
  private pump = 0;
  private megaPump = false;
  private megaPumpTimer = 0;
  private combo = 0;
  private lowEnergyHint = false;
  private restingTimer = 0;
  private lastFeedback = '';

  // Character kinematics & Engine v2 spring physics
  private posePhase = 0; // 0..1
  private poseVel = 0; // spring-damper velocity for realistic inertia & bounce
  private poseDir = 1;
  private repHoldTimer = 0; // brief peak contraction squeeze after hitting a rep
  private hitstopTimer = 0; // crisp micro-freeze on heavy perfect impacts
  private poseOverride: 'flex' | 'celebrate' | 'exhausted' | null = null;
  private poseOverrideTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private squashVelX = 0;
  private squashVelY = 0;
  private camZoom = 1;
  private camZoomVel = 0;
  private camKickY = 0;
  private camKickVel = 0;
  private screenShake = 0;
  private repFlash = 0;
  private coachCheer = 0;
  private coachMood: CoachMood = 'idle';
  private coachCallout: string | null = null;
  private coachCalloutTimer = 0;
  private blinkTimer = 2.4;
  private blinkAmount = 0;
  private moodOverride: CharacterMood | null = null;
  private moodTimer = 0;
  private muscleGlowGroup: keyof MuscleStats | null = null;
  private muscleGlowIntensity = 0;
  private lastPhysiqueStageIdx = 1;

  // Timing minigame state
  private meterPos = 0.08;
  private meterDir = 1;
  private meterTrail: number[] = [];
  private ringScale = 1.85; // for abs rhythm ring
  private sprintSpeed = 0; // 0..1 for treadmill
  private lastSprintSide: 'L' | 'R' | null = null;
  private sprintRepAccum = 0;

  // Effects
  private particles: Particle[] = [];
  private shockwaves: { x: number; y: number; r: number; maxR: number; color: string; life: number; maxLife: number }[] = [];
  private motes: { x: number; y: number; vx: number; vy: number; r: number; alpha: number; phase: number }[] = [];
  private popups: FloatingText[] = [];
  private nextPopupId = 1;
  private speech: SpeechBubble | null = null;
  private tierUpBanner: { tier: TierDef; timer: number } | null = null;
  private stageShow: StageShowState | null = null;
  private saveTimer = 0;

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HUDState) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHud = onHud;

    const existingProfiles = listProfiles();
    this.activeProfileId = getActiveProfileId() ?? existingProfiles[0]?.id ?? null;
    const loaded = this.activeProfileId ? loadProfileSave(this.activeProfileId) : loadSave();
    this.hasSaveOnBoot = Boolean(loaded && existingProfiles.length > 0);
    this.save = loaded ?? createInitialSave();
    if (!this.save.settings) this.save.settings = { ...DEFAULT_SETTINGS };
    if (!this.save.avatarAccent) this.save.avatarAccent = PROFILE_ACCENTS[0].color;
    this.lastPhysiqueStageIdx = getPhysiqueStageInfo(getOverallScore(this.save.muscles)).current.index;
    this.applyAudioSettings();
    music.setMood('title');

    this.resize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointer);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    // Seed lightweight ambient studio dust motes
    this.motes = [];
    for (let i = 0; i < 18; i++) {
      this.motes.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h * 0.85,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 10,
        r: 1.2 + Math.random() * 2.2,
        alpha: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Ensure Day 1 baseline snapshot exists after first render tick
    this.emitHud();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    music.stop();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointer);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  private handleResize = (): void => {
    this.resize();
  };

  private resize(): void {
    const parent = this.canvas.parentElement;
    const rectW = parent ? parent.clientWidth : window.innerWidth;
    const rectH = parent ? parent.clientHeight : window.innerHeight;
    this.w = Math.max(320, rectW);
    this.h = Math.max(320, rectH);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
  }

  // --- PUBLIC CONTROLS ---

  startNewGame(): void {
    sound.unlock();
    music.ensureStarted();
    sound.startGame();
    clearSave();
    this.save = createInitialSave();
    this.hasSaveOnBoot = true;
    this.screen = 'PLAYING';
    this.viewMode = 'hub';
    this.exercise = 'curls';
    this.pump = 0;
    this.megaPump = false;
    this.combo = 0;
    this.stageShow = null;
    this.tierUpBanner = null;
    this.poseOverride = null;
    this.poseOverrideTimer = 0;
    this.lastPhysiqueStageIdx = 1;
    this.captureStageSnapshot(PHYSIQUE_STAGES[0].index, PHYSIQUE_STAGES[0].name, PHYSIQUE_STAGES[0].color);
    this.say(pick(QUOTES.skinny), 'normal', 2.8);
    this.persist();
    this.emitHud();
  }

  continueGame(): void {
    sound.unlock();
    music.ensureStarted();
    sound.click();
    this.screen = 'PLAYING';
    this.viewMode = 'hub';
    this.stageShow = null;
    if (this.save.snapshots.length === 0) {
      const ov = getOverallScore(this.save.muscles);
      const st = getPhysiqueStageInfo(ov).current;
      this.captureStageSnapshot(st.index, st.name, st.color);
    }
    this.lastPhysiqueStageIdx = getPhysiqueStageInfo(getOverallScore(this.save.muscles)).current.index;
    this.say('Pick a station to enter its room!', 'hype', 2.4);
    this.emitHud();
  }

  returnToTitle(): void {
    sound.click();
    this.screen = 'TITLE_MENU';
    this.viewMode = 'hub';
    this.stageShow = null;
    this.emitHud();
  }

  setPaused(paused: boolean): void {
    if (this.screen === 'STAGE_SHOW' || this.screen === 'TITLE_MENU') return;
    const nextScreen = paused ? 'PAUSED' : 'PLAYING';
    if (nextScreen !== this.screen) {
      if (paused) sound.modalOpen();
      else sound.modalClose();
    }
    this.screen = nextScreen;
    this.emitHud();
  }

  private applyAudioSettings(): void {
    const s = this.save.settings ?? DEFAULT_SETTINGS;
    sound.setMuted(this.save.muted);
    sound.setVolume(s.sfxVolume);
    music.setMasterMuted(this.save.muted);
    music.setEnabled(!this.save.musicMuted);
    music.setVolume(s.musicVolume);
  }

  createAndStartProfile(name: string, accent: string): void {
    sound.unlock();
    music.ensureStarted();
    sound.startGame();
    const created = createProfile(name, accent);
    created.save.muted = this.save.muted;
    created.save.musicMuted = this.save.musicMuted;
    created.save.settings = { ...(this.save.settings ?? DEFAULT_SETTINGS) };
    this.activeProfileId = created.id;
    this.save = created.save;
    this.hasSaveOnBoot = true;
    this.screen = 'PLAYING';
    this.exercise = 'curls';
    this.pump = 0;
    this.megaPump = false;
    this.combo = 0;
    this.stageShow = null;
    this.tierUpBanner = null;
    this.poseOverride = null;
    this.poseOverrideTimer = 0;
    this.lastPhysiqueStageIdx = 1;
    this.applyAudioSettings();
    this.captureStageSnapshot(PHYSIQUE_STAGES[0].index, PHYSIQUE_STAGES[0].name, PHYSIQUE_STAGES[0].color);
    this.say(`Let’s go, ${this.save.name}! Day 1 starts now!`, 'hype', 2.8);
    this.persist();
    this.emitHud();
  }

  switchToProfile(id: string, startPlaying = true): void {
    const loaded = loadProfileSave(id);
    if (!loaded) return;
    sound.unlock();
    music.ensureStarted();
    sound.click();
    setActiveProfileId(id);
    this.activeProfileId = id;
    this.save = loaded;
    this.hasSaveOnBoot = true;
    this.pump = 0;
    this.megaPump = false;
    this.combo = 0;
    this.stageShow = null;
    this.tierUpBanner = null;
    this.poseOverride = null;
    this.lastPhysiqueStageIdx = getPhysiqueStageInfo(getOverallScore(this.save.muscles)).current.index;
    this.applyAudioSettings();
    if (startPlaying) {
      this.screen = 'PLAYING';
      this.say(`Welcome back, ${this.save.name}!`, 'hype', 2.2);
    }
    this.persist();
    this.emitHud();
  }

  renameActiveProfile(name: string, accent?: string): void {
    const clean = name.trim().slice(0, 16);
    if (!clean) return;
    sound.unlock();
    sound.equip();
    this.save.name = clean;
    if (accent) this.save.avatarAccent = accent;
    this.persist();
    this.emitHud();
  }

  deleteProfileById(id: string): void {
    sound.unlock();
    sound.click();
    const remaining = deleteProfile(id);
    if (this.activeProfileId === id) {
      const nextId = remaining[0]?.id ?? null;
      this.activeProfileId = nextId;
      if (nextId) {
        const nextSave = loadProfileSave(nextId);
        if (nextSave) {
          this.save = nextSave;
          this.lastPhysiqueStageIdx = getPhysiqueStageInfo(getOverallScore(this.save.muscles)).current.index;
          this.applyAudioSettings();
        }
      } else {
        this.save = createInitialSave();
        this.hasSaveOnBoot = false;
        this.screen = 'TITLE_MENU';
        this.applyAudioSettings();
      }
    }
    this.emitHud();
  }

  updateSettings(patch: Partial<GameSettings>): void {
    sound.unlock();
    this.save.settings = {
      ...DEFAULT_SETTINGS,
      ...(this.save.settings ?? {}),
      ...patch,
    };
    this.applyAudioSettings();
    this.persist();
    this.emitHud();
  }

  resetCurrentProfile(): void {
    sound.unlock();
    music.ensureStarted();
    sound.startGame();
    const prevName = this.save.name;
    const prevAccent = this.save.avatarAccent || PROFILE_ACCENTS[0].color;
    const prevSettings = { ...(this.save.settings ?? DEFAULT_SETTINGS) };
    const prevMuted = this.save.muted;
    const prevMusicMuted = this.save.musicMuted;
    if (!this.activeProfileId) {
      this.createAndStartProfile(prevName, prevAccent);
      return;
    }
    clearSave();
    this.save = createInitialSave();
    this.save.name = prevName;
    this.save.avatarAccent = prevAccent;
    this.save.settings = prevSettings;
    this.save.muted = prevMuted;
    this.save.musicMuted = prevMusicMuted;
    this.hasSaveOnBoot = true;
    this.screen = 'PLAYING';
    this.exercise = 'curls';
    this.pump = 0;
    this.megaPump = false;
    this.combo = 0;
    this.stageShow = null;
    this.tierUpBanner = null;
    this.poseOverride = null;
    this.poseOverrideTimer = 0;
    this.lastPhysiqueStageIdx = 1;
    this.captureStageSnapshot(PHYSIQUE_STAGES[0].index, PHYSIQUE_STAGES[0].name, PHYSIQUE_STAGES[0].color);
    this.say(`Fresh Day 1 for ${this.save.name}!`, 'normal', 2.4);
    this.persist();
    this.emitHud();
  }

  toggleMute(): void {
    sound.unlock();
    const next = !this.save.muted;
    this.save.muted = next;
    this.applyAudioSettings();
    if (!next) {
      sound.click();
      music.ensureStarted();
    }
    this.persist();
    this.emitHud();
  }

  toggleMusic(): void {
    sound.unlock();
    const nextMuted = !this.save.musicMuted;
    this.save.musicMuted = nextMuted;
    this.applyAudioSettings();
    if (!nextMuted && !this.save.muted) {
      music.ensureStarted();
    }
    sound.click();
    this.persist();
    this.emitHud();
  }

  selectExercise(id: ExerciseId): void {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    sound.stationSwitch(id);
    this.exercise = id;
    this.viewMode = 'station';
    this.roomTransition = 1;
    this.posePhase = 0;
    this.poseVel = 0;
    this.poseDir = 1;
    this.repHoldTimer = 0;
    this.hitstopTimer = 0;
    this.camZoom = 0.965;
    this.camZoomVel = 0.28;
    this.camKickY = 0;
    this.camKickVel = 0;
    this.meterPos = 0.1;
    this.meterDir = 1;
    this.meterTrail = [];
    this.shockwaves = [];
    this.ringScale = 1.85;
    this.sprintSpeed = 0.18;
    this.lastSprintSide = null;
    this.poseOverride = null;
    this.lastFeedback = EXERCISES[id].mechanicHint;
    this.say(`${EXERCISES[id].shortName.toUpperCase()} — LET'S GO!`, 'hype', 1.6);
    this.emitHud();
  }

  exitToGym(): void {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    sound.click();
    this.viewMode = 'hub';
    this.roomTransition = 0.85;
    this.repHoldTimer = 0;
    this.hitstopTimer = 0;
    this.meterTrail = [];
    this.shockwaves = [];
    this.camZoom = 1.03;
    this.camZoomVel = -0.22;
    this.poseOverride = null;
    this.emitHud();
  }

  cycleExercise(dir: -1 | 1): void {
    const idx = EXERCISE_ORDER.indexOf(this.exercise);
    const nextIdx = (idx + dir + EXERCISE_ORDER.length) % EXERCISE_ORDER.length;
    this.selectExercise(EXERCISE_ORDER[nextIdx]);
  }

  forceResize(): void {
    this.resize();
  }

  adjustWeight(delta: number): void {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    const cur = this.save.weights[this.exercise];
    const next = clamp(cur + delta, 1, 6);
    if (next !== cur) {
      this.save.weights[this.exercise] = next;
      sound.weightChange(delta > 0, next);
      const tier = getTierForOverall(getOverallScore(this.save.muscles)).tier;
      if (next >= 5) {
        if (tier <= 2) sound.boneCreak();
        this.say(pick(QUOTES.heavy), 'pain', 1.9);
      }
      this.persist();
      this.emitHud();
    }
  }

  triggerFlex(): void {
    sound.unlock();
    const tier = getTierForOverall(getOverallScore(this.save.muscles)).tier;
    sound.flex(tier);
    this.poseOverride = 'flex';
    this.poseOverrideTimer = 1.25;
    this.moodOverride = 'confident';
    this.moodTimer = 1.25;
    this.squashX = 1.13;
    this.squashY = 0.9;
    this.squashVelX = 1.4;
    this.squashVelY = -1.2;
    this.camZoomVel += 0.22;
    this.spawnBurst(this.w / 2, this.getFloorY() - 140, '#FFE066', 10, 'spark');
    this.say(pick(QUOTES.flex), 'hype', 2.0);
    if (this.screen === 'PLAYING') {
      this.pump = clamp(this.pump + 4, 0, 100);
      this.checkMegaPump();
    }
    this.emitHud();
  }

  toggleShirt(): void {
    sound.unlock();
    const overall = getOverallScore(this.save.muscles);
    const tier = getTierForOverall(overall).tier;
    const currentlyOff = this.save.equipped.top === 'shirtless';
    sound.shirtToggle(!currentlyOff);

    if (currentlyOff) {
      this.save.equipped.top = tier >= 2 ? 'red_tank' : 'oversized_tee';
      this.say(tier >= 3 ? 'Back in the shirt... barely fits!' : 'Okay, shirt back on!', 'normal', 1.8);
      this.addPopup(this.w / 2, this.getFloorY() - 220, 'SHIRT ON', '#2E86DE', 1.05);
    } else {
      this.save.equipped.top = 'shirtless';
      if (tier <= 1) {
        this.say('Whoa... kinda chilly in this gym!', 'pain', 2.2);
      } else if (tier === 2) {
        this.say('Check out those starter abs!', 'hype', 2.1);
      } else {
        this.say('Let the guns breathe!!', 'hype', 2.2);
      }
      this.addPopup(this.w / 2, this.getFloorY() - 220, 'SHIRT OFF!', '#F7B801', 1.2, true);
      this.spawnBurst(this.w / 2, this.getFloorY() - 180, '#FFE066', 12, 'spark');
    }

    this.squashX = 1.09;
    this.squashY = 0.93;
    this.persist();
    this.emitHud();
  }

  sipWater(): void {
    sound.unlock();
    sound.drink('water');
    this.save.energy = clamp(this.save.energy + 35, 0, this.save.maxEnergy);
    this.lowEnergyHint = false;
    this.moodOverride = 'confident';
    this.moodTimer = 1.0;
    this.addPopup(this.w / 2, this.getFloorY() - 220, '+35 ENERGY', '#2E86DE', 1.15);
    this.spawnBurst(this.w / 2, this.getFloorY() - 175, '#7DD3FC', 8, 'sweat');
    this.say('Ah! Hydration hits right!', 'normal', 1.8);
    this.persist();
    this.emitHud();
  }

  restNextDay(): void {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    const tier = getTierForOverall(getOverallScore(this.save.muscles)).tier;
    sound.rest(tier);
    this.restingTimer = 1.1;
    this.save.day += 1;
    this.save.energy = this.save.maxEnergy;
    this.pump = Math.max(0, this.pump * 0.25);
    this.megaPump = false;
    this.megaPumpTimer = 0;
    this.combo = 0;
    this.lowEnergyHint = false;
    this.save.dailyQuests = generateDailyQuests(this.save.day);
    this.poseOverride = 'celebrate';
    this.poseOverrideTimer = 1.1;
    this.addPopup(this.w / 2, this.getFloorY() - 230, `DAY ${this.save.day}! FULL ENERGY`, '#16B5A3', 1.35, true);
    this.say(`Day ${this.save.day}: Fresh legs, huge dreams!`, 'hype', 2.4);
    this.persist();
    this.emitHud();
  }

  buyOrEquipItem(itemId: string): { ok: boolean; message: string } {
    sound.unlock();
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item not found.' };

    // Supplements are repeatable consumables
    if (item.category === 'supplements') {
      if (item.price > 0 && this.save.cash < item.price) {
        sound.errorBuzz();
        return { ok: false, message: 'Not enough cash!' };
      }
      this.save.cash -= item.price;
      if (item.id === 'supp_water') {
        sound.drink('water');
        this.save.energy = clamp(this.save.energy + 35, 0, this.save.maxEnergy);
        this.addPopup(this.w / 2, this.getFloorY() - 220, '+35 ENERGY', '#2E86DE', 1.2);
      } else if (item.id === 'supp_protein') {
        sound.drink('protein');
        this.save.energy = clamp(this.save.energy + 65, 0, this.save.maxEnergy);
        this.save.buffs.proteinTimer = Math.max(this.save.buffs.proteinTimer, 30);
        this.addPopup(this.w / 2, this.getFloorY() - 220, 'PROTEIN BOOST +30%!', '#16B5A3', 1.3, true);
        this.say('Tastes like chocolate gainz!', 'hype', 2.0);
      } else if (item.id === 'supp_preworkout') {
        sound.drink('preworkout');
        this.save.energy = this.save.maxEnergy;
        this.save.buffs.preWorkoutTimer = Math.max(this.save.buffs.preWorkoutTimer, 25);
        this.pump = clamp(this.pump + 55, 0, 100);
        this.checkMegaPump();
        this.addPopup(this.w / 2, this.getFloorY() - 220, 'SPARK OVERDRIVE!', '#F24E3E', 1.35, true);
        this.say('I CAN HEAR COLORS!!', 'hype', 2.2);
      } else if (item.id === 'supp_creatine') {
        sound.drink('creatine');
        this.save.buffs.creatineTimer = Math.max(this.save.buffs.creatineTimer, 50);
        this.addPopup(this.w / 2, this.getFloorY() - 220, 'CREATINE +60% GROWTH!', '#E5A100', 1.3, true);
        this.say('Muscles drinking water like sponges!', 'hype', 2.2);
      }
      this.lowEnergyHint = false;
      this.persist();
      this.emitHud();
      return { ok: true, message: `Used ${item.name}!` };
    }

    // Gym upgrades
    if (item.category === 'gym') {
      if (this.save.gymUpgrades.includes(item.id)) {
        return { ok: true, message: 'Already installed!' };
      }
      if (this.save.cash < item.price) {
        sound.errorBuzz();
        return { ok: false, message: 'Need more cash!' };
      }
      this.save.cash -= item.price;
      this.save.gymUpgrades.push(item.id);
      sound.tierUp();
      this.spawnConfetti(32);
      this.addPopup(this.w / 2, this.getFloorY() - 240, `${item.name.toUpperCase()}!`, '#E5A100', 1.35, true);
      this.persist();
      this.emitHud();
      return { ok: true, message: `Upgraded: ${item.name}!` };
    }

    // Gear & Outfits (buy once, then toggle/equip freely!)
    const unlocked = this.save.unlockedItems.includes(item.id);
    if (!unlocked) {
      if (this.save.cash < item.price) {
        sound.errorBuzz();
        return { ok: false, message: 'Need more cash!' };
      }
      this.save.cash -= item.price;
      this.save.unlockedItems.push(item.id);
      sound.cash();
    } else if (item.gearValue === 'shirtless') {
      sound.shirtToggle(true);
    } else {
      sound.equip();
    }

    if (item.gearSlot === 'hair' && item.gearValue) {
      this.save.equipped.hair = item.gearValue as HairStyle;
    } else if (item.gearSlot === 'top' && item.gearValue) {
      this.save.equipped.top = item.gearValue as TopStyle;
    } else if (item.gearSlot === 'accessory' && item.gearValue) {
      const acc = item.gearValue as AccessoryId;
      const idx = this.save.equipped.accessories.indexOf(acc);
      if (idx >= 0 && unlocked) {
        this.save.equipped.accessories.splice(idx, 1);
      } else if (idx < 0) {
        this.save.equipped.accessories.push(acc);
      }
    }

    this.poseOverride = 'flex';
    this.poseOverrideTimer = 1.0;
    this.spawnBurst(this.w / 2, this.getFloorY() - 160, '#FFE066', 12, 'spark');
    this.persist();
    this.emitHud();
    return { ok: true, message: unlocked ? `Updated ${item.name}!` : `Unlocked ${item.name}!` };
  }

  claimQuest(questId: string): void {
    const q = this.save.dailyQuests.find((d) => d.id === questId);
    if (!q || q.claimed || q.progress < q.target) return;
    sound.unlock();
    sound.cash();
    q.claimed = true;
    this.save.cash += q.rewardCash;
    this.addPopup(this.w / 2, this.getFloorY() - 250, `+$${q.rewardCash} QUEST!`, '#E5A100', 1.35, true);
    this.spawnConfetti(18);
    this.persist();
    this.emitHud();
  }

  startStageShow(showId: string): { ok: boolean; message: string } {
    sound.unlock();
    const def = STAGE_SHOWS.find((s) => s.id === showId);
    if (!def) return { ok: false, message: 'Show not found.' };
    const overall = getOverallScore(this.save.muscles);
    const tier = getTierForOverall(overall);
    if (tier.tier < def.requiredTier) {
      sound.errorBuzz();
      return { ok: false, message: `Reach Tier ${def.requiredTier} first!` };
    }
    if (this.save.cash < def.entryFee) {
      sound.errorBuzz();
      return { ok: false, message: `Need $${def.entryFee} entry fee!` };
    }
    this.save.cash -= def.entryFee;
    sound.crowdCheer();
    this.screen = 'STAGE_SHOW';
    this.stageShow = {
      def,
      phase: 'INTRO',
      phaseTimer: 1.5,
      poseIndex: 0,
      cuePos: 0.1,
      cueDir: 1,
      cueTargetStart: 0.36,
      cueTargetEnd: 0.64,
      poseScores: [],
      judgePaddles: [8, 8, 8, 8],
      finalScore: 0,
      won: false,
      curtainProgress: 0,
      flashAlpha: 0,
    };
    this.say(`Showtime: ${def.name}!`, 'hype', 2.0);
    this.emitHud();
    return { ok: true, message: 'Entered stage show!' };
  }

  exitStageShow(): void {
    sound.click();
    this.stageShow = null;
    this.screen = 'PLAYING';
    this.emitHud();
  }

  triggerAction(side?: 'L' | 'R'): void {
    sound.unlock();
    if (this.screen === 'STAGE_SHOW' && this.stageShow) {
      this.handleStageShowAction();
      return;
    }
    if (this.screen !== 'PLAYING') return;

    if (this.restingTimer > 0.1) return;

    if (this.exercise === 'treadmill') {
      this.handleSprintTap(side);
      return;
    }

    const ex = EXERCISES[this.exercise];
    if (this.save.energy < ex.energyCost) {
      this.lowEnergyHint = true;
      const tier = getTierForOverall(getOverallScore(this.save.muscles)).tier;
      sound.exhaustedGasp(tier);
      this.poseOverride = 'exhausted';
      this.poseOverrideTimer = 1.0;
      this.moodOverride = 'dizzy';
      this.moodTimer = 1.2;
      this.say(pick(QUOTES.tired), 'pain', 2.0);
      this.addPopup(this.w / 2, this.getFloorY() - 210, 'LOW ENERGY! DRINK / REST', '#F24E3E', 1.15);
      this.emitHud();
      return;
    }

    // Evaluate timing accuracy with smooth kinetic impulse + peak contraction hold (no teleport!)
    let quality: 'perfect' | 'good' | 'miss' = 'miss';
    if (this.exercise === 'abs' || this.exercise === 'hanging_raise') {
      const dist = Math.abs(this.ringScale - 1.0);
      const diff = this.save.settings?.difficulty ?? 'normal';
      const pTol = diff === 'easy' ? 0.28 : diff === 'hard' ? 0.15 : 0.21;
      const gTol = diff === 'easy' ? 0.52 : diff === 'hard' ? 0.32 : 0.42;
      if (dist < pTol) quality = 'perfect';
      else if (dist < gTol) quality = 'good';
      else quality = 'miss';
      this.ringScale = 1.92;
      this.poseVel = quality === 'miss' ? 3.5 : 10.5;
      this.repHoldTimer = quality === 'perfect' ? 0.22 : quality === 'good' ? 0.12 : 0;
    } else {
      const zone = this.getSweetSpot();
      if (this.meterPos >= zone.start && this.meterPos <= zone.end) {
        quality = 'perfect';
      } else if (this.meterPos >= zone.start - 0.12 && this.meterPos <= zone.end + 0.12) {
        quality = 'good';
      } else {
        quality = 'miss';
      }
      this.poseVel = quality === 'perfect' ? 9.5 : quality === 'good' ? 6.5 : -2.5;
      this.repHoldTimer = quality === 'perfect' ? 0.18 : quality === 'good' ? 0.09 : 0;
      this.poseDir = -1;
    }

    this.applyWorkoutResult(quality);
  }

  private handleSprintTap(side?: 'L' | 'R'): void {
    const ex = EXERCISES.treadmill;
    if (this.save.energy < 2) {
      this.lowEnergyHint = true;
      const tier = getTierForOverall(getOverallScore(this.save.muscles)).tier;
      sound.exhaustedGasp(tier);
      this.say(pick(QUOTES.tired), 'pain', 1.8);
      this.emitHud();
      return;
    }

    const alternateBonus = side && this.lastSprintSide && side !== this.lastSprintSide ? 1.25 : 1;
    if (side) this.lastSprintSide = side;
    sound.footstep(this.lastSprintSide === 'L');
    this.sprintSpeed = clamp(this.sprintSpeed + 0.16 * alternateBonus, 0, 1);
    this.save.energy = clamp(this.save.energy - 0.9, 0, this.save.maxEnergy);
    this.posePhase = (this.posePhase + 0.22) % 1;
    this.squashX = 1.05;
    this.squashY = 0.95;

    const inTurbo = this.sprintSpeed >= 0.58 && this.sprintSpeed <= 0.93;
    this.sprintRepAccum += inTurbo ? 0.55 : 0.28;
    if (this.sprintRepAccum >= 1) {
      this.sprintRepAccum -= 1;
      this.applyWorkoutResult(inTurbo ? 'perfect' : 'good');
    } else if (inTurbo) {
      this.spawnBurst(this.w / 2 - 42, this.getFloorY() - 28, '#FFE066', 4, 'spark');
    }
    this.emitHud();
  }

  private applyWorkoutResult(quality: 'perfect' | 'good' | 'miss'): void {
    const ex = EXERCISES[this.exercise];
    const weightLevel = this.save.weights[this.exercise];
    const tierBefore = getTierForOverall(getOverallScore(this.save.muscles)).tier;

    const weightMult = 1 + (weightLevel - 1) * 0.28;
    const proteinMult = this.save.buffs.proteinTimer > 0 ? 1.3 : 1;
    const creatineMult = this.save.buffs.creatineTimer > 0 ? 1.6 : 1;
    const megaMult = this.megaPump ? 2.0 : 1;
    const rackMult = this.save.gymUpgrades.includes('gym_rack') ? 1.2 : 1;
    const beltMult =
      (this.exercise === 'squat' ||
        this.exercise === 'bench' ||
        this.exercise === 'ohp') &&
      this.save.equipped.accessories.includes('lifting_belt')
        ? 1.1
        : 1;
    const sneakersMult =
      this.exercise === 'treadmill' && this.save.equipped.accessories.includes('power_sneakers') ? 1.15 : 1;
    const chainMult = this.save.equipped.accessories.includes('gold_chain') ? 1.2 : 1;
    const coachMult = this.save.gymUpgrades.includes('gym_hype_crew') ? 1.3 : 1;
    const mirrorPumpMult = this.save.gymUpgrades.includes('gym_mirrors') ? 1.25 : 1;

    if (this.exercise !== 'treadmill') {
      const energyUse = ex.energyCost * (quality === 'miss' ? 0.65 : 1);
      this.save.energy = clamp(this.save.energy - energyUse, 0, this.save.maxEnergy);
    }

    const cx = this.w / 2;
    const cy = this.getFloorY() - 180;

    if (quality === 'miss') {
      this.combo = 0;
      this.pump = Math.max(0, this.pump - 10);
      this.screenShake = Math.max(this.screenShake, 8);
      this.squashX = 1.16;
      this.squashY = 0.86;
      this.squashVelX = 1.5;
      this.squashVelY = -1.4;
      this.camKickVel += 52;
      this.moodOverride = 'strain';
      this.moodTimer = 0.65;
      this.coachMood = 'wobble';
      this.coachCallout = pick(['Tight core!', 'Breathe steady!', 'Reset form!', 'Hold tight!']);
      this.coachCalloutTimer = 1.35;
      sound.oofPain(tierBefore);
      if (tierBefore <= 2 || weightLevel >= 4) sound.boneCreak();
      this.addPopup(cx, cy - 30, 'WOBBLE!', '#F24E3E', 1.15);
      this.spawnBurst(cx, cy + 20, '#7DD3FC', 6, 'sweat');
      if (Math.random() < 0.45) this.say(pick(QUOTES.miss), 'pain', 1.6);
      this.lastFeedback = 'Missed the sweet spot — try again!';
      this.emitHud();
      return;
    }

    // HIT! (Good or Perfect) — full exercise foley + vocal effort matching weight & fatigue!
    this.save.totalReps += 1;
    const isTiredNow = this.save.energy / this.save.maxEnergy < 0.32;
    sound.exerciseRep(this.exercise, weightLevel, quality === 'perfect');

    // Realistic chalk dust puff on heavy compound lifts!
    if (
      (this.exercise === 'squat' ||
        this.exercise === 'bench' ||
        this.exercise === 'db_bench' ||
        this.exercise === 'ohp' ||
        this.exercise === 'leg_press' ||
        this.exercise === 'calf_raise' ||
        this.exercise === 'lat_pulldown') &&
      weightLevel >= 2
    ) {
      this.spawnBurst(cx, this.getFloorY() - 24, '#F1F5F9', 3 + weightLevel, 'dust');
    }

    const isHeavyCompound =
      this.exercise === 'squat' ||
      this.exercise === 'bench' ||
      this.exercise === 'db_bench' ||
      this.exercise === 'ohp' ||
      this.exercise === 'leg_press' ||
      this.exercise === 'calf_raise' ||
      this.exercise === 'lat_pulldown';

    if (quality === 'perfect') {
      this.save.perfectReps += 1;
      this.combo += 1;
      if (this.combo > this.save.bestCombo) this.save.bestCombo = this.combo;
      sound.perfect(this.combo);
      if (weightLevel >= 5 && isTiredNow) {
        sound.strainGroan(tierBefore, 0.9);
      } else {
        sound.grunt(tierBefore, true);
      }
      if (tierBefore === 1 && weightLevel >= 4) {
        sound.boneCreak();
      }
      this.repFlash = 1;
      this.coachCheer = Math.max(this.coachCheer, 1.0);
      this.coachMood = this.megaPump || this.combo >= 4 ? 'hype' : 'cheer';
      if (this.combo === 3 || this.combo % 5 === 0) {
        this.coachCallout = pick(['CLEAN REP!', 'Textbook form!', 'EXPLOSIVE!', 'YES!! GO!']);
        this.coachCalloutTimer = 1.5;
        this.spawnBurst(Math.min(this.w - 64, this.w * 0.81), this.getFloorY() - 95, '#FFE066', 6, 'spark');
      }
      this.screenShake = Math.max(this.screenShake, 4.5 + weightLevel * 1.45);
      // Impact hitstop, camera punch, floor recoil & shockwave on heavy Perfect lifts!
      this.hitstopTimer = isHeavyCompound ? 0.032 + weightLevel * 0.004 : 0.022;
      this.camZoomVel += isHeavyCompound ? 0.42 : 0.24;
      this.camKickVel += isHeavyCompound ? 82 + weightLevel * 14 : 40;
      this.spawnShockwave(cx, this.getFloorY() + 8, isHeavyCompound ? 128 + weightLevel * 16 : 92, '#FFE066');
    } else {
      this.combo = Math.max(1, this.combo);
      sound.goodRep();
      if (isTiredNow || weightLevel >= 5) {
        sound.strainGroan(tierBefore, 0.65);
      } else {
        sound.grunt(tierBefore, false);
      }
      this.coachMood = isTiredNow ? 'tired' : weightLevel >= 5 ? 'heavy' : 'cheer';
      this.coachCheer = Math.max(this.coachCheer, 0.45);
      this.screenShake = Math.max(this.screenShake, 2.8);
      this.camZoomVel += 0.14;
      this.camKickVel += 34;
    }

    const diff = this.save.settings?.difficulty ?? 'normal';
    const diffGainMult = diff === 'hard' ? 1.2 : diff === 'easy' ? 0.9 : 1.0;
    const diffCashMult = diff === 'hard' ? 1.35 : diff === 'easy' ? 0.9 : 1.0;

    const qMult = quality === 'perfect' ? 1.55 : 1.0;
    const comboMult = 1 + Math.min(10, this.combo) * 0.05;
    const totalGainMult =
      weightMult * proteinMult * creatineMult * megaMult * rackMult * beltMult * qMult * comboMult * diffGainMult;
    const gain = ex.baseGain * totalGainMult * 0.85;

    if (ex.primaryMuscle !== 'stamina') {
      this.save.muscles[ex.primaryMuscle] = Math.min(115, this.save.muscles[ex.primaryMuscle] + gain);
      this.muscleGlowGroup = ex.primaryMuscle;
      this.muscleGlowIntensity = quality === 'perfect' ? 1.0 : 0.65;
    } else {
      this.muscleGlowGroup = 'legs';
      this.muscleGlowIntensity = quality === 'perfect' ? 0.85 : 0.5;
    }
    if (ex.secondaryMuscle) {
      this.save.muscles[ex.secondaryMuscle] = Math.min(115, this.save.muscles[ex.secondaryMuscle] + gain * 0.42);
    }
    if (this.exercise === 'treadmill') {
      this.save.maxEnergy = Math.min(160, this.save.maxEnergy + (quality === 'perfect' ? 0.6 : 0.3));
    }

    // Cash reward
    const cashEarned = Math.round(
      ex.baseCash * weightMult * qMult * comboMult * sneakersMult * chainMult * coachMult * diffCashMult * (this.megaPump ? 1.5 : 1)
    );
    this.save.cash += cashEarned;

    // Pump meter
    const pumpAdd = (quality === 'perfect' ? 15 : 8) * mirrorPumpMult;
    this.pump = clamp(this.pump + pumpAdd, 0, 100);
    this.checkMegaPump();

    // Update daily quests
    this.updateQuestsOnRep(quality === 'perfect', this.exercise);

    // Expressive feedback!
    this.squashX = quality === 'perfect' ? 0.89 : 0.94;
    this.squashY = quality === 'perfect' ? 1.14 : 1.07;
    this.moodOverride = this.megaPump ? 'hyped' : quality === 'perfect' ? 'confident' : 'effort';
    this.moodTimer = 0.65;

    const label = quality === 'perfect' ? (this.combo >= 4 ? `PERFECT x${this.combo}!` : 'PERFECT!') : 'GOOD REP!';
    this.addPopup(cx, cy - 38, label, quality === 'perfect' ? '#E5A100' : '#16B5A3', quality === 'perfect' ? 1.32 : 1.05, quality === 'perfect');
    if (ex.primaryMuscle !== 'stamina') {
      this.addPopup(cx + 68, cy - 4, `+${gain.toFixed(1)} ${ex.targetLabel.toUpperCase()}`, ex.accentColor, 0.92);
    }
    this.addPopup(cx - 72, cy + 4, `+$${cashEarned}`, '#16B5A3', 0.92);

    this.spawnBurst(cx, cy + 16, '#7DD3FC', quality === 'perfect' ? 7 : 4, 'sweat');
    if (quality === 'perfect') {
      this.spawnBurst(cx, cy - 10, '#FFE066', 10, 'spark');
      if (this.megaPump || this.combo % 4 === 0) {
        this.say(pick(this.megaPump ? QUOTES.megaPump : QUOTES.perfect), 'hype', 1.8);
      }
    }

    // Check Tier Up milestone AND gradual 7-stage Physique Detail milestones!
    const newOverall = getOverallScore(this.save.muscles);
    const tierAfter = getTierForOverall(newOverall);
    const stageAfter = getPhysiqueStageInfo(newOverall).current;

    if (stageAfter.index > this.lastPhysiqueStageIdx) {
      this.lastPhysiqueStageIdx = stageAfter.index;
      this.captureStageSnapshot(stageAfter.index, stageAfter.name, stageAfter.color);
      this.spawnBurst(cx, cy, '#FFE066', 18, 'spark');
      if (tierAfter.tier <= tierBefore) {
        this.addPopup(cx, cy - 66, `BODY EVOLVED: ${stageAfter.name.toUpperCase()}!`, stageAfter.color, 1.28, true);
        this.say(stageAfter.quote, 'tier', 2.6);
        sound.bodyEvolve();
      }
    }

    if (tierAfter.tier > tierBefore) {
      this.save.highestTier = Math.max(this.save.highestTier, tierAfter.tier);
      this.tierUpBanner = { tier: tierAfter, timer: 3.4 };
      this.poseOverride = 'celebrate';
      this.poseOverrideTimer = 2.0;
      this.moodOverride = 'hyped';
      this.moodTimer = 2.2;
      this.screenShake = 14;
      sound.tierUp();
      this.spawnConfetti(52);
      this.say(tierAfter.quote, 'tier', 3.0);
    }

    this.lastFeedback = `${label}  +$${cashEarned}`;
    this.persist();
    this.emitHud();
  }

  private checkMegaPump(): void {
    if (this.pump >= 100 && !this.megaPump) {
      this.megaPump = true;
      this.megaPumpTimer = 9.0;
      sound.megaPump();
      this.screenShake = 12;
      this.hitstopTimer = 0.055;
      this.camZoomVel += 0.68;
      this.spawnShockwave(this.w / 2, this.getFloorY() + 8, 220, '#F7B801');
      this.spawnBurst(this.w / 2, this.getFloorY() - 150, '#FFE066', 24, 'spark');
      this.addPopup(this.w / 2, this.getFloorY() - 245, 'MEGA PUMP!! 2x GAINS', '#F24E3E', 1.5, true);
      this.say(pick(QUOTES.megaPump), 'hype', 2.4);
      for (const q of this.save.dailyQuests) {
        if (q.type === 'reach_pump' && q.progress < q.target) {
          q.progress = 1;
        }
      }
    }
  }

  private updateQuestsOnRep(perfect: boolean, station: ExerciseId): void {
    for (const q of this.save.dailyQuests) {
      if (q.claimed || q.progress >= q.target) continue;
      if (q.type === 'perfect_reps' && perfect) q.progress += 1;
      if (q.type === 'train_station' && q.station === station) q.progress += 1;
      if (q.type === 'total_reps') q.progress += 1;
    }
  }

  private handleStageShowAction(): void {
    const s = this.stageShow;
    if (!s || s.phase !== 'POSE_CUE') return;

    const hitCenter = (s.cueTargetStart + s.cueTargetEnd) / 2;
    const halfW = (s.cueTargetEnd - s.cueTargetStart) / 2;
    const dist = Math.abs(s.cuePos - hitCenter);
    const lightingBonus = this.save.gymUpgrades.includes('gym_lights') ? 1.25 : 1;
    const overall = getOverallScore(this.save.muscles);
    const muscleFactor = 4.5 + (overall / 100) * 5.5;

    const curTier = getTierForOverall(overall).tier;
    let timingScore = 0.5;
    if (dist <= halfW * 0.45) {
      timingScore = 1.05;
      sound.perfect(6);
      sound.poseStrike(curTier, true);
      this.addPopup(this.w / 2, this.getFloorY() - 230, 'ICONIC POSE!!', '#FFE066', 1.4, true);
    } else if (dist <= halfW) {
      timingScore = 0.9;
      sound.goodRep();
      sound.poseStrike(curTier, true);
      this.addPopup(this.w / 2, this.getFloorY() - 230, 'GREAT POSE!', '#16B5A3', 1.2);
    } else {
      timingScore = 0.62;
      sound.poseStrike(curTier, false);
      this.addPopup(this.w / 2, this.getFloorY() - 230, 'SHAKY FLEX!', '#F24E3E', 1.15);
    }
    s.flashAlpha = 0.85;
    this.squashX = 0.88;
    this.squashY = 1.15;
    this.spawnBurst(this.w / 2, this.getFloorY() - 150, '#FFE066', 16, 'spark');

    const poseScore = Math.min(10, Math.round(muscleFactor * timingScore * lightingBonus * 10) / 10);
    s.poseScores.push(poseScore);
    s.poseIndex += 1;

    if (s.poseIndex >= 3) {
      // Compute 4 judge paddles!
      const avg = s.poseScores.reduce((a, b) => a + b, 0) / 3;
      const paddles = [
        clamp(Math.round(avg + (Math.random() - 0.35)), 4, 10),
        clamp(Math.round(avg + (Math.random() - 0.4)), 4, 10),
        clamp(Math.round(avg + (Math.random() - 0.25)), 4, 10),
        clamp(Math.round(avg + (Math.random() - 0.45)), 4, 10),
      ];
      s.judgePaddles = paddles;
      s.finalScore = paddles.reduce((a, b) => a + b, 0);
      s.won = s.finalScore >= s.def.targetScore;
      s.phase = 'JUDGING';
      s.phaseTimer = 1.6;
      sound.crowdCheer();
    } else {
      // Slightly faster next pose cue
      const width = 0.26 - s.poseIndex * 0.03;
      const center = 0.35 + Math.random() * 0.3;
      s.cueTargetStart = center - width / 2;
      s.cueTargetEnd = center + width / 2;
      s.cuePos = 0.05;
      s.cueDir = 1;
    }
    this.emitHud();
  }

  private captureStageSnapshot(stageIndex: number, stageName: string, stageColor: string): void {
    try {
      const off = document.createElement('canvas');
      off.width = 160;
      off.height = 190;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.fillStyle = '#F4EBD3';
      octx.fillRect(0, 0, 160, 190);
      octx.fillStyle = stageColor;
      octx.globalAlpha = 0.22;
      octx.beginPath();
      octx.arc(80, 96, 62, 0, Math.PI * 2);
      octx.fill();
      octx.globalAlpha = 1;

      const overall = getOverallScore(this.save.muscles);
      const tier = getTierForOverall(overall).tier;
      const snapState: CharacterRenderState = {
        time: 0.4,
        muscles: { ...this.save.muscles },
        overall,
        tier,
        pose: stageIndex >= 4 ? 'flex' : 'idle',
        posePhase: 1,
        stagePoseIndex: 0,
        mood: stageIndex >= 4 ? 'confident' : 'nervous',
        pump: stageIndex >= 5 ? 55 : 0,
        megaPump: stageIndex >= 7,
        sweat: 0,
        weightRatio: 0,
        shakeAmount: 0,
        squashX: 1,
        squashY: 1,
        blinkAmount: 0,
        flush: 0,
        equipped: { ...this.save.equipped, top: 'shirtless', accessories: [...this.save.equipped.accessories] },
        hasBeltTrophy: this.save.trophies.some((t) => t.rank === 'Champion'),
      };
      drawCharacter(octx, 80, 178, 0.5, snapState);
      const dataUrl = off.toDataURL('image/png');

      const existing = this.save.snapshots.findIndex((s) => s.tier === stageIndex);
      const rec = {
        tier: stageIndex,
        tierName: stageName,
        day: this.save.day,
        overall,
        dataUrl,
      };
      if (existing >= 0) this.save.snapshots[existing] = rec;
      else this.save.snapshots.push(rec);
      this.save.snapshots.sort((a, b) => a.tier - b.tier);
    } catch {
      // Ignore offscreen canvas errors
    }
  }

  private getSweetSpot(): { start: number; end: number } {
    const wl = this.save.weights[this.exercise];
    const diff = this.save.settings?.difficulty ?? 'normal';
    const diffBonus = diff === 'easy' ? 0.075 : diff === 'hard' ? -0.045 : 0;
    const width = Math.max(0.095, Math.min(0.34, 0.24 - (wl - 1) * 0.017 + diffBonus));
    if (this.exercise === 'squat' || this.exercise === 'leg_press' || this.exercise === 'leg_ext') {
      return { start: 0.72 - width * 0.5, end: 0.72 + width * 0.5 };
    }
    if (
      this.exercise === 'bench' ||
      this.exercise === 'db_bench' ||
      this.exercise === 'ohp' ||
      this.exercise === 'lat_pulldown'
    ) {
      return { start: 0.48 - width * 0.5, end: 0.48 + width * 0.5 };
    }
    if (this.exercise === 'pec_fly' || this.exercise === 'cable_push' || this.exercise === 'calf_raise') {
      return { start: 0.68 - width * 0.5, end: 0.68 + width * 0.5 };
    }
    return { start: 0.6 - width * 0.5, end: 0.6 + width * 0.5 };
  }

  private getFloorY(): number {
    if (this.screen === 'PLAYING' && this.viewMode === 'station') {
      if (this.exercise === 'ohp' || this.exercise === 'lat_pulldown' || this.exercise === 'hanging_raise' || this.exercise === 'cable_push') {
        return Math.round(this.h * 0.855);
      }
      if (this.exercise === 'bench' || this.exercise === 'db_bench' || this.exercise === 'abs') {
        return Math.round(this.h * 0.78);
      }
      return Math.round(this.h * 0.83);
    }
    return Math.round(this.h * 0.81);
  }

  private say(text: string, tone: SpeechBubble['tone'] = 'normal', duration = 2.0): void {
    this.speech = { text, life: duration, maxLife: duration, tone };
  }

  private addPopup(x: number, y: number, text: string, color: string, scale = 1, isStarburst = false): void {
    if (this.save.settings && !this.save.settings.showPopups) return;
    this.popups.push({
      id: this.nextPopupId++,
      x: x + (Math.random() - 0.5) * 28,
      y,
      vx: (Math.random() - 0.5) * 26,
      vy: isStarburst ? -72 : -58,
      text,
      color,
      scale,
      life: isStarburst ? 1.1 : 0.88,
      maxLife: isStarburst ? 1.1 : 0.88,
      isStarburst,
    });
  }

  private spawnShockwave(x: number, y: number, maxR: number, color: string): void {
    this.shockwaves.push({
      x,
      y,
      r: 18,
      maxR,
      color,
      life: 0.42,
      maxLife: 0.42,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, kind: Particle['kind']): void {
    for (let i = 0; i < count; i++) {
      const ang = kind === 'dust' ? -Math.PI + Math.random() * Math.PI : -Math.PI + Math.random() * Math.PI * 2;
      const spd =
        kind === 'sweat'
          ? 100 + Math.random() * 145
          : kind === 'dust'
          ? 45 + Math.random() * 110
          : 120 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'sweat' ? 95 : kind === 'dust' ? 28 : 40),
        size: kind === 'sweat' ? 4.5 + Math.random() * 3.5 : kind === 'dust' ? 7 + Math.random() * 8 : 5 + Math.random() * 6,
        color,
        life: kind === 'dust' ? 0.68 + Math.random() * 0.4 : 0.48 + Math.random() * 0.32,
        maxLife: kind === 'dust' ? 1.08 : 0.8,
        kind,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 9,
      });
    }
  }

  private spawnConfetti(count: number): void {
    const colors = ['#F24E3E', '#F7B801', '#16B5A3', '#2E86DE', '#FFFDF5'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.w,
        y: -15 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 140,
        vy: 90 + Math.random() * 180,
        size: 8 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4,
        maxLife: 3.6,
        kind: 'confetti',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 12,
      });
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (this.screen === 'TITLE_MENU') {
        if (this.hasSaveOnBoot) this.continueGame();
        else this.startNewGame();
      } else if (this.screen === 'PLAYING' && this.viewMode === 'hub') {
        this.selectExercise(this.exercise);
      } else {
        this.triggerAction();
      }
      return;
    }

    if (this.screen !== 'PLAYING') return;

    if (e.code === 'Escape' && this.viewMode === 'station') {
      e.preventDefault();
      this.exitToGym();
      return;
    }

    if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      if (this.viewMode === 'station' && this.exercise === 'treadmill') this.triggerAction('L');
      else if (this.viewMode === 'station' && e.code === 'ArrowLeft') this.cycleExercise(-1);
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      if (this.viewMode === 'station' && this.exercise === 'treadmill') this.triggerAction('R');
      else if (this.viewMode === 'station' && e.code === 'ArrowRight') this.cycleExercise(1);
    } else if (e.key === '1') this.selectExercise('curls');
    else if (e.key === '2') this.selectExercise('cable_push');
    else if (e.key === '3') this.selectExercise('bench');
    else if (e.key === '4') this.selectExercise('db_bench');
    else if (e.key === '5') this.selectExercise('pec_fly');
    else if (e.key === '6') this.selectExercise('ohp');
    else if (e.key === '7') this.selectExercise('lat_pulldown');
    else if (e.key === '8') this.selectExercise('squat');
    else if (e.key === '9') this.selectExercise('leg_press');
    else if (e.code === 'KeyE') this.selectExercise('leg_ext');
    else if (e.code === 'KeyC') this.selectExercise('calf_raise');
    else if (e.code === 'KeyQ') this.selectExercise('abs');
    else if (e.code === 'KeyH') this.selectExercise('hanging_raise');
    else if (e.key === '0') this.selectExercise('treadmill');
    else if (e.code === 'KeyF') this.triggerFlex();
    else if (e.code === 'KeyT') this.toggleShirt();
    else if (e.code === 'KeyW') this.sipWater();
    else if (e.code === 'KeyR') this.restNextDay();
    else if (e.code === 'KeyM') this.toggleMute();
    else if (e.code === 'KeyB') this.toggleMusic();
  };

  private handleCanvasPointer = (e: PointerEvent): void => {
    sound.unlock();
    music.ensureStarted();
    if (this.screen === 'STAGE_SHOW') {
      this.triggerAction();
      return;
    }
    if (this.screen !== 'PLAYING') return;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (this.viewMode === 'hub') {
      this.triggerFlex();
      return;
    }
    this.triggerAction(px < this.w / 2 ? 'L' : 'R');
  };

  private persist(): void {
    if (this.activeProfileId) {
      writeProfileSave(this.activeProfileId, this.save);
    } else {
      writeSave(this.save);
    }
  }

  private buildHudState(): HUDState {
    const overall = getOverallScore(this.save.muscles);
    const tier = getTierForOverall(overall);
    const stageInfo = getPhysiqueStageInfo(overall);
    return {
      screen: this.screen,
      viewMode: this.viewMode,
      day: this.save.day,
      cash: Math.floor(this.save.cash),
      energy: Math.round(this.save.energy),
      maxEnergy: Math.round(this.save.maxEnergy),
      pump: Math.round(this.pump),
      megaPump: this.megaPump,
      combo: this.combo,
      bestCombo: this.save.bestCombo,
      muscles: { ...this.save.muscles },
      overall,
      tier,
      nextTier: getNextTier(tier.tier),
      physiqueStage: {
        index: stageInfo.current.index,
        total: PHYSIQUE_STAGES.length,
        name: stageInfo.current.name,
        nextName: stageInfo.next ? stageInfo.next.name : null,
        nextAt: stageInfo.next ? stageInfo.next.minOverall : null,
        progressPct: stageInfo.progressPct,
        color: stageInfo.current.color,
      },
      exercise: this.exercise,
      weightLevel: this.save.weights[this.exercise],
      weights: { ...this.save.weights },
      buffs: { ...this.save.buffs },
      muted: this.save.muted,
      musicMuted: Boolean(this.save.musicMuted),
      hasSave: this.hasSaveOnBoot,
      profileId: this.activeProfileId,
      profileName: this.save.name || 'Athlete',
      avatarAccent: this.save.avatarAccent || PROFILE_ACCENTS[0].color,
      profiles: listProfiles(),
      settings: { ...DEFAULT_SETTINGS, ...(this.save.settings ?? {}) },
      dailyQuests: this.save.dailyQuests.map((q) => ({ ...q })),
      totalReps: this.save.totalReps,
      perfectReps: this.save.perfectReps,
      unlockedItems: [...this.save.unlockedItems],
      equipped: { ...this.save.equipped, accessories: [...this.save.equipped.accessories] },
      gymUpgrades: [...this.save.gymUpgrades],
      trophies: [...this.save.trophies],
      snapshots: [...this.save.snapshots],
      tierUpBanner: this.tierUpBanner ? { ...this.tierUpBanner } : null,
      stageShow: this.stageShow
        ? {
            active: true,
            name: this.stageShow.def.name,
            phase: this.stageShow.phase,
            poseIndex: this.stageShow.poseIndex,
            finalScore: this.stageShow.finalScore,
            targetScore: this.stageShow.def.targetScore,
            won: this.stageShow.won,
            prizeCash: this.stageShow.def.prizeCash,
            rank: this.stageShow.def.rank,
          }
        : null,
      lowEnergyHint: this.lowEnergyHint,
      restingTimer: this.restingTimer,
      lastFeedback: this.lastFeedback,
    };
  }

  private emitHud(): void {
    this.onHud(this.buildHudState());
  }

  // --- MAIN LOOP ---

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.time += dt;

    // Smoothly adapt endless background soundtrack mood to gameplay!
    const desiredMood: MusicMood =
      this.screen === 'TITLE_MENU'
        ? 'title'
        : this.screen === 'PAUSED'
        ? 'paused'
        : this.screen === 'STAGE_SHOW'
        ? 'show'
        : this.megaPump
        ? 'pump'
        : 'gym';
    music.setMood(desiredMood);

    // Gentle blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkAmount = 1;
      this.blinkTimer = 2.2 + Math.random() * 2.8;
    } else if (this.blinkAmount > 0) {
      this.blinkAmount = Math.max(0, this.blinkAmount - dt * 8);
    }

    // Brief hitstop micro-freeze makes heavy iron lockouts feel MASSIVE!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.screenShake = Math.max(0, this.screenShake - dt * 18);
      return;
    }

    // Critically damped spring-damper Squash & Stretch (natural elastic weight!)
    const sqK = 210;
    const sqD = 16;
    this.squashVelX += ((1 - this.squashX) * sqK - this.squashVelX * sqD) * dt;
    this.squashVelY += ((1 - this.squashY) * sqK - this.squashVelY * sqD) * dt;
    this.squashX = clamp(this.squashX + this.squashVelX * dt, 0.82, 1.24);
    this.squashY = clamp(this.squashY + this.squashVelY * dt, 0.82, 1.24);

    // Dynamic camera zoom breathing & heavy vertical floor-thump recoil
    const targetZoom = this.megaPump ? 1.028 + Math.sin(this.time * 4.2) * 0.008 : 1.0;
    this.camZoomVel += ((targetZoom - this.camZoom) * 140 - this.camZoomVel * 14) * dt;
    this.camZoom = clamp(this.camZoom + this.camZoomVel * dt, 0.96, 1.09);

    this.camKickVel += (-this.camKickY * 220 - this.camKickVel * 18) * dt;
    this.camKickY = clamp(this.camKickY + this.camKickVel * dt, -14, 18);

    this.screenShake = Math.max(0, this.screenShake - dt * 36);
    this.roomTransition = Math.max(0, this.roomTransition - dt * 3.2);
    this.repFlash = Math.max(0, this.repFlash - dt * 3.8);
    this.repHoldTimer = Math.max(0, this.repHoldTimer - dt);
    this.muscleGlowIntensity = Math.max(0, this.muscleGlowIntensity - dt * 1.45);
    this.coachCheer = Math.max(0, this.coachCheer - dt * 0.9);
    if (this.coachCalloutTimer > 0) {
      this.coachCalloutTimer -= dt;
      if (this.coachCalloutTimer <= 0) {
        this.coachCallout = null;
        this.coachMood = 'idle';
      }
    } else if (this.coachCheer <= 0.05 && this.coachMood !== 'idle') {
      this.coachMood = 'idle';
    }
    this.restingTimer = Math.max(0, this.restingTimer - dt);

    if (this.poseOverrideTimer > 0) {
      this.poseOverrideTimer -= dt;
      if (this.poseOverrideTimer <= 0) this.poseOverride = null;
    }
    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) this.moodOverride = null;
    }
    if (this.speech) {
      this.speech.life -= dt;
      if (this.speech.life <= 0) this.speech = null;
    }
    if (this.tierUpBanner) {
      this.tierUpBanner.timer -= dt;
      if (this.tierUpBanner.timer <= 0) this.tierUpBanner = null;
    }

    if (this.screen === 'PLAYING') {
      // Buff timers
      this.save.buffs.proteinTimer = Math.max(0, this.save.buffs.proteinTimer - dt);
      this.save.buffs.preWorkoutTimer = Math.max(0, this.save.buffs.preWorkoutTimer - dt);
      this.save.buffs.creatineTimer = Math.max(0, this.save.buffs.creatineTimer - dt);

      // Gentle energy recovery when pre-workout is active
      if (this.save.buffs.preWorkoutTimer > 0) {
        this.save.energy = clamp(this.save.energy + dt * 4.2, 0, this.save.maxEnergy);
      }

      // Throttled tired panting sound when energy is critically low!
      if (this.save.energy / this.save.maxEnergy < 0.24) {
        sound.pantIfTired(getTierForOverall(getOverallScore(this.save.muscles)).tier);
      }

      // Mega Pump countdown
      if (this.megaPump) {
        this.megaPumpTimer -= dt;
        this.pump = Math.max(0, (this.megaPumpTimer / 9.0) * 100);
        if (this.megaPumpTimer <= 0) {
          this.megaPump = false;
          this.pump = 25;
        }
      } else {
        this.pump = Math.max(0, this.pump - dt * 2.1);
      }

      // Exercise timing progression
      const speedBoost = this.save.buffs.preWorkoutTimer > 0 ? 1.38 : 1;
      const wl = this.save.weights[this.exercise];
      const baseSpeed = (0.72 + (wl - 1) * 0.1) * speedBoost;

      if (this.exercise === 'treadmill') {
        this.sprintSpeed = Math.max(0.12, this.sprintSpeed - dt * 0.24);
        this.posePhase = (this.posePhase + dt * (1.2 + this.sprintSpeed * 3.8)) % 1;
      } else if (this.exercise === 'abs' || this.exercise === 'hanging_raise') {
        this.ringScale -= dt * (0.95 + (wl - 1) * 0.11) * speedBoost;
        if (this.repHoldTimer > 0) {
          this.posePhase += (1 - this.posePhase) * Math.min(1, dt * 18);
        } else {
          this.poseVel += (0 - this.posePhase) * 24 * dt - this.poseVel * 7.2 * dt;
          this.posePhase = clamp(this.posePhase + this.poseVel * dt, 0, 1);
        }
        if (this.ringScale <= 0.48) {
          this.ringScale = 1.9;
        }
      } else {
        // Subtle natural deceleration around turnaround peaks (feels rhythmic & organic!)
        const edgeSlow = 0.72 + 0.36 * Math.sin(this.meterPos * Math.PI);
        this.meterPos += this.meterDir * dt * baseSpeed * edgeSlow;
        if (this.meterPos >= 1) {
          this.meterPos = 1;
          this.meterDir = -1;
        } else if (this.meterPos <= 0) {
          this.meterPos = 0;
          this.meterDir = 1;
        }
        this.meterTrail.push(this.meterPos);
        if (this.meterTrail.length > 7) this.meterTrail.shift();

        // True asymmetric concentric/eccentric spring-damper physics with brief peak hold!
        const rawTarget =
          this.repHoldTimer > 0
            ? 1.0
            : this.exercise === 'bench' ||
              this.exercise === 'db_bench' ||
              this.exercise === 'ohp' ||
              this.exercise === 'lat_pulldown'
            ? 1 - this.meterPos
            : this.meterPos;
        const massDrag = 1.0 - ((wl - 1) / 5) * 0.38;
        const stiffness = (rawTarget > this.posePhase ? 148 : 78) * massDrag;
        const damping = (rawTarget > this.posePhase ? 15.5 : 13.5) * Math.sqrt(massDrag);
        const accel = (rawTarget - this.posePhase) * stiffness - this.poseVel * damping;
        this.poseVel += accel * Math.min(0.05, dt);
        this.posePhase = clamp(this.posePhase + this.poseVel * Math.min(0.05, dt), 0, 1);
      }
    }

    // Stage show updates
    if (this.stageShow) {
      const s = this.stageShow;
      s.curtainProgress = clamp(s.curtainProgress + dt * 1.9, 0, 1);
      s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.6);
      if (s.phase === 'INTRO') {
        s.phaseTimer -= dt;
        if (s.phaseTimer <= 0) {
          s.phase = 'POSE_CUE';
          this.emitHud();
        }
      } else if (s.phase === 'POSE_CUE') {
        const speed = 1.05 + s.poseIndex * 0.22;
        s.cuePos += s.cueDir * dt * speed;
        if (s.cuePos >= 1) {
          s.cuePos = 1;
          s.cueDir = -1;
        } else if (s.cuePos <= 0) {
          s.cuePos = 0;
          s.cueDir = 1;
        }
      } else if (s.phase === 'JUDGING') {
        s.phaseTimer -= dt;
        if (s.phaseTimer <= 0) {
          s.phase = 'RESULT';
          if (s.won) {
            this.save.cash += s.def.prizeCash;
            this.save.trophies.push({
              id: s.def.id,
              name: s.def.name,
              rank: s.def.rank,
              score: s.finalScore,
              day: this.save.day,
              wonAt: Date.now(),
            });
            sound.tierUp();
            this.spawnConfetti(60);
            this.say(`WE WON ${s.def.name.toUpperCase()}!!`, 'tier', 3.0);
          } else {
            sound.stageFail();
            this.say('So close! More iron and we crush next show!', 'pain', 2.6);
          }
          this.persist();
          this.emitHud();
        }
      }
    }

    // Particles (floor-aware sweat, air-drag chalk dust, velocity sparks!)
    const floorBound = this.getFloorY() + 14;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      if (p.kind === 'sweat') {
        p.vy += 490 * dt;
        if (p.y >= floorBound && p.vy > 0) {
          p.y = floorBound;
          p.vy *= -0.28;
          p.vx *= 0.55;
        }
      } else if (p.kind === 'dust') {
        p.vx *= 0.93;
        p.vy = p.vy * 0.94 - 16 * dt;
      } else if (p.kind === 'spark') {
        p.vx *= 0.95;
        p.vy += 120 * dt;
      } else if (p.kind === 'confetti') {
        p.vx += Math.sin(this.time * 6 + i) * 40 * dt;
      }
    }

    // Expanding ground impact shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      sw.r = 18 + (sw.maxR - 18) * (1 - Math.pow(1 - t, 3));
    }

    // Soft floating studio dust motes
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.time * 0.7 + m.phase) * 8) * dt;
      m.y += m.vy * dt;
      if (m.y < -8) {
        m.y = this.h * 0.84;
        m.x = Math.random() * this.w;
      }
      if (m.x < -8) m.x = this.w + 8;
      if (m.x > this.w + 8) m.x = -8;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const f = this.popups[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }

    // Periodic autosave
    this.saveTimer += dt;
    if (this.saveTimer >= 8) {
      this.saveTimer = 0;
      if (this.screen === 'PLAYING') this.persist();
    }

    // Throttled HUD update for smooth meters
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Camera micro-shake, vertical recoil thump & smooth spring zoom punch!
    const shakeOn = this.save.settings?.screenShake ?? true;
    const sx = shakeOn && this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0;
    const sy = (shakeOn && this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake : 0) + (shakeOn ? this.camKickY : 0);
    const cz = shakeOn ? this.camZoom : 1;
    ctx.translate(this.w / 2 + sx, this.h / 2 + sy);
    ctx.scale(cz, cz);
    ctx.translate(-this.w / 2, -this.h / 2);

    const floorY = this.getFloorY();
    const overall = getOverallScore(this.save.muscles);
    const tier = getTierForOverall(overall);

    const energyRatio = this.save.energy / this.save.maxEnergy;
    const wl = this.save.weights[this.exercise];
    const inStation = this.screen === 'PLAYING' && this.viewMode === 'station';

    if (inStation) {
      drawExerciseRoom(ctx, {
        w: this.w,
        h: this.h,
        time: this.time,
        floorY,
        exercise: this.exercise,
        weightLevel: wl,
        pump: this.pump,
        megaPump: this.megaPump,
        repFlash: this.repFlash,
        sprintSpeed: this.sprintSpeed,
        combo: this.combo,
        hasLights: this.save.gymUpgrades.includes('gym_lights'),
        hasMirrors: this.save.gymUpgrades.includes('gym_mirrors'),
        profileName: this.save.name || 'Athlete',
      });
    } else {
      drawGymScene(ctx, {
        w: this.w,
        h: this.h,
        time: this.time,
        floorY,
        tier: tier.tier,
        day: this.save.day,
        overall,
        combo: this.combo,
        megaPump: this.megaPump,
        gymUpgrades: this.save.gymUpgrades,
        coachCheer: this.coachCheer,
        coachMood: this.coachMood,
        coachCallout: this.coachCallout,
        energyRatio,
        exercise: this.exercise,
        weightLevel: wl,
        stageShow: this.stageShow,
      });
    }

    // Determine character pose & mood
    let pose: CharacterRenderState['pose'] = inStation ? this.exercise : 'idle';
    if (this.screen === 'TITLE_MENU') pose = tier.tier >= 3 ? 'flex' : 'idle';
    else if (this.stageShow) {
      pose = this.stageShow.phase === 'RESULT' ? (this.stageShow.won ? 'celebrate' : 'exhausted') : 'stage_pose';
    } else if (this.poseOverride) {
      pose = this.poseOverride;
    } else if (energyRatio < 0.14) {
      pose = 'exhausted';
    }

    let mood: CharacterMood = 'idle';
    if (this.moodOverride) mood = this.moodOverride;
    else if (this.megaPump) mood = 'hyped';
    else if (energyRatio < 0.18) mood = 'tired';
    else if (tier.tier <= 1 && this.screen === 'PLAYING') mood = 'nervous';
    else if (tier.tier >= 4) mood = 'confident';

    const weightRatio = (wl - 1) / 5;
    const zoomPunch = this.roomTransition > 0 ? 1 - this.roomTransition * 0.08 : 1;
    const isTallStation =
      this.exercise === 'ohp' ||
      this.exercise === 'lat_pulldown' ||
      this.exercise === 'hanging_raise' ||
      this.exercise === 'cable_push' ||
      this.exercise === 'squat';
    const isLowStation = this.exercise === 'bench' || this.exercise === 'db_bench' || this.exercise === 'abs';
    const baseScale = inStation
      ? isLowStation
        ? clamp(Math.min(this.w / 560, this.h / 350), 0.96, 1.82)
        : isTallStation
        ? clamp(Math.min(this.w / 620, this.h / 455), 0.92, 1.56)
        : clamp(Math.min(this.w / 580, this.h / 400), 0.96, 1.68)
      : clamp(Math.min(this.w / 900, this.h / 520), 0.86, 1.38);
    const charScale = baseScale * zoomPunch;

    const charState: CharacterRenderState = {
      time: this.time,
      muscles: this.save.muscles,
      overall,
      tier: tier.tier,
      pose,
      posePhase: this.posePhase,
      stagePoseIndex: this.stageShow ? this.stageShow.poseIndex % 3 : 0,
      mood,
      pump: this.pump,
      megaPump: this.megaPump,
      sweat: clamp(1 - energyRatio + (this.pump / 100) * 0.5, 0, 1),
      weightRatio,
      shakeAmount: inStation && this.exercise !== 'treadmill' && energyRatio < 0.35 ? 0.55 : inStation && wl >= 5 && this.posePhase > 0.6 ? 0.4 : 0,
      squashX: this.squashX,
      squashY: this.squashY,
      blinkAmount: this.blinkAmount,
      flush: clamp((this.pump / 100) * 0.7 + (wl >= 5 ? 0.3 : 0), 0, 1),
      equipped: this.save.equipped,
      hasBeltTrophy: this.save.trophies.some((t) => t.rank === 'Champion'),
      repFlash: this.repFlash,
      muscleGlow:
        this.muscleGlowGroup && this.muscleGlowIntensity > 0.02
          ? { group: this.muscleGlowGroup, intensity: this.muscleGlowIntensity }
          : undefined,
    };

    drawCharacter(ctx, this.w / 2, floorY + (inStation ? 10 : 18), charScale, charState);

    // Draw interactive timing meter & live Body Growth gauge
    if (this.screen === 'PLAYING') {
      if (inStation) {
        this.drawExerciseMeter(ctx, floorY, charScale);
      } else {
        this.drawPhysiqueProgressBadge(ctx, overall);
      }
    } else if (this.screen === 'STAGE_SHOW' && this.stageShow?.phase === 'POSE_CUE') {
      this.drawStageCueMeter(ctx, floorY, this.stageShow);
    }

    // Speech bubble above hero
    if (this.speech) {
      const bubbleY = Math.max(82, floorY - 310 * charScale);
      this.drawSpeechBubble(ctx, this.w / 2, bubbleY, this.speech);
    }

    // Ambient floating chalk/dust motes drifting through studio beams
    ctx.save();
    for (const m of this.motes) {
      ctx.globalAlpha = m.alpha * (0.65 + 0.35 * Math.sin(this.time * 1.6 + m.phase));
      ctx.fillStyle = this.megaPump ? '#FFE066' : '#FFF7E0';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Expanding ground shockwaves on heavy Perfect reps!
    for (const sw of this.shockwaves) {
      const a = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.72;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4.5 * a + 1;
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    this.drawParticles(ctx);

    // Subtle cinematic edge vignette focusing attention cleanly on athlete & machine
    const vig = ctx.createRadialGradient(
      this.w / 2,
      this.h * 0.52,
      Math.min(this.w, this.h) * 0.36,
      this.w / 2,
      this.h * 0.52,
      Math.max(this.w, this.h) * 0.74
    );
    vig.addColorStop(0, 'rgba(10, 14, 24, 0)');
    vig.addColorStop(1, this.megaPump ? 'rgba(66, 32, 6, 0.24)' : 'rgba(10, 14, 24, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(-20, -20, this.w + 40, this.h + 40);

    // Floating comic popups
    this.drawPopups(ctx);

    // Crisp comic flash transition when entering/switching rooms
    if (this.roomTransition > 0.02) {
      ctx.fillStyle = `rgba(255, 250, 232, ${this.roomTransition * 0.55})`;
      ctx.fillRect(-10, -10, this.w + 20, this.h + 20);
    }

    ctx.restore();
  }

  private drawExerciseMeter(ctx: CanvasRenderingContext2D, floorY: number, charScale: number): void {
    const cx = this.w / 2;

    if (this.exercise === 'abs' || this.exercise === 'hanging_raise') {
      // Shrinking Rhythm Ring above character
      const ry = Math.max(125, floorY - 205 * charScale);
      ctx.save();
      ctx.translate(cx, ry);

      const inSweet = Math.abs(this.ringScale - 1.0) < 0.21;

      // Outer alignment halo glow when inside sweet window!
      if (inSweet) {
        ctx.fillStyle = 'rgba(22, 181, 163, 0.26)';
        ctx.beginPath();
        ctx.arc(0, 0, 52 + Math.sin(this.time * 24) * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer backing disk
      ctx.fillStyle = inSweet ? 'rgba(232, 255, 250, 0.92)' : 'rgba(255,253,245,0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();

      // Target gold ring
      ctx.strokeStyle = inSweet ? '#16B5A3' : '#E5A100';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 41, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking timing ring!
      ctx.strokeStyle = inSweet ? '#FFE066' : '#F24E3E';
      ctx.lineWidth = inSweet ? 7 : 6;
      ctx.beginPath();
      ctx.arc(0, 0, 36 * this.ringScale, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = '800 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(inSweet ? 'NOW!' : 'TAP!', 0, 5);
      ctx.restore();
      return;
    }

    if (this.exercise === 'treadmill') {
      // Horizontal Turbo Speed Bar
      const bw = Math.min(340, this.w * 0.42);
      const bh = 26;
      const bx = cx - bw / 2;
      const by = Math.max(82, floorY - 340 * charScale);
      ctx.save();
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 13);
      ctx.fill();
      ctx.stroke();

      // Turbo Gold Zone (58% - 93%)
      ctx.fillStyle = '#F7B801';
      ctx.beginPath();
      ctx.roundRect(bx + bw * 0.58, by + 3, bw * 0.35, bh - 6, 8);
      ctx.fill();

      // Current speed fill
      ctx.fillStyle = this.sprintSpeed >= 0.58 ? '#16B5A3' : '#2E86DE';
      ctx.beginPath();
      ctx.roundRect(bx + 3, by + 3, Math.max(12, (bw - 6) * this.sprintSpeed), bh - 6, 10);
      ctx.fill();

      ctx.fillStyle = INK;
      ctx.font = '800 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TURBO ZONE  ·  TAP A / D OR CLICK!', cx, by - 8);
      ctx.restore();
      return;
    }

    // Vertical Sweet-Spot Bar beside character (slimmer & tucked nicely on narrow phones)
    const isNarrow = this.w < 500;
    const barW = isNarrow ? 22 : 28;
    const barH = Math.min(220, this.h * (isNarrow ? 0.3 : 0.34));
    const bx = Math.min(this.w - (isNarrow ? 38 : 58), cx + 192 * charScale);
    const by = Math.max(82, floorY - barH - 54);
    const zone = this.getSweetSpot();

    ctx.save();
    // Hard offset comic shadow
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 4, barW, barH, 14);
    ctx.fill();

    // Cream track
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 14);
    ctx.fill();
    ctx.stroke();

    // Good (Teal) wider zone
    const gStart = clamp(zone.start - 0.12, 0, 1);
    const gEnd = clamp(zone.end + 0.12, 0, 1);
    ctx.fillStyle = '#99E9E0';
    ctx.fillRect(bx + 4, by + (1 - gEnd) * barH, barW - 8, (gEnd - gStart) * barH);

    // Perfect (Gold) sweet spot with subtle glow when needle hits inside!
    const inPerf = this.meterPos >= zone.start && this.meterPos <= zone.end;
    ctx.fillStyle = inPerf ? '#FFE066' : '#F7B801';
    ctx.fillRect(bx + 4, by + (1 - zone.end) * barH, barW - 8, (zone.end - zone.start) * barH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 4, by + (1 - zone.end) * barH, barW - 8, (zone.end - zone.start) * barH);

    // Smooth needle motion trail ghost
    for (let i = 0; i < this.meterTrail.length - 1; i++) {
      const ty = by + (1 - this.meterTrail[i]) * barH;
      const frac = (i + 1) / this.meterTrail.length;
      ctx.fillStyle = `rgba(242, 78, 62, ${frac * 0.24})`;
      ctx.beginPath();
      ctx.roundRect(bx - 6, ty - 5, barW + 12, 10, 4);
      ctx.fill();
    }

    // Moving needle marker with live hit-zone pop!
    const ny = by + (1 - this.meterPos) * barH;
    const padX = inPerf ? 12 : 10;
    ctx.fillStyle = inPerf ? '#16B5A3' : '#F24E3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx - padX, ny - 8, barW + padX * 2, 16, 6);
    ctx.fill();
    ctx.stroke();

    // Label
    ctx.fillStyle = inPerf ? '#FFE066' : '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.font = '800 15px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(inPerf ? 'NOW!' : 'SPACE', bx + barW / 2, by - 12);
    ctx.fillText(inPerf ? 'NOW!' : 'SPACE', bx + barW / 2, by - 12);
    ctx.restore();
  }

  private drawPhysiqueProgressBadge(ctx: CanvasRenderingContext2D, overall: number): void {
    const info = getPhysiqueStageInfo(overall);
    const padX = 12;
    const w = Math.min(242, this.w * 0.42);
    const h = 50;
    const x = 14;
    const y = this.w < 1024 ? 42 : 14;

    ctx.save();
    // Comic hard shadow
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w, h, 12);
    ctx.fill();

    // Card surface
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    // Top row: athlete stage title & body percentage
    ctx.fillStyle = INK;
    ctx.font = '800 12px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    const shortName = (this.save.name || 'HERO').slice(0, 10).toUpperCase();
    ctx.fillText(`${shortName} · S${info.current.index}/${PHYSIQUE_STAGES.length} ${info.current.name.toUpperCase()}`, x + padX, y + 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = info.current.color;
    ctx.fillText(`${overall.toFixed(1)}%`, x + w - padX, y + 18);

    // Smooth progress bar toward next muscle detail stage
    const barX = x + padX;
    const barY = y + 25;
    const barW = w - padX * 2;
    const barH = 11;

    ctx.fillStyle = '#E8DFC5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();
    ctx.stroke();

    const fillW = Math.max(6, ((barW - 4) * info.progressPct) / 100);
    ctx.fillStyle = info.next ? info.next.color : '#E5A100';
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + 2, fillW, barH - 4, 4);
    ctx.fill();

    // Subtle next-stage label
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(27, 31, 42, 0.72)';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      info.next
        ? `Next: ${info.next.name} (${info.next.minOverall}%)`
        : 'Peak Golden Titan reached!',
      barX,
      y + 46
    );
    ctx.restore();
  }

  private drawStageCueMeter(ctx: CanvasRenderingContext2D, floorY: number, s: StageShowState): void {
    const bw = Math.min(420, this.w * 0.56);
    const bh = 30;
    const bx = this.w / 2 - bw / 2;
    const by = Math.max(76, floorY - 340);

    ctx.save();
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7B801';
    ctx.fillRect(bx + s.cueTargetStart * bw, by + 3, (s.cueTargetEnd - s.cueTargetStart) * bw, bh - 6);

    const mx = bx + s.cuePos * bw;
    ctx.fillStyle = '#F24E3E';
    ctx.beginPath();
    ctx.roundRect(mx - 8, by - 8, 16, bh + 16, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    const label = `POSE ${s.poseIndex + 1}/3  ·  STRIKE IT!`;
    ctx.strokeText(label, this.w / 2, by - 16);
    ctx.fillText(label, this.w / 2, by - 16);
    ctx.restore();
  }

  private drawSpeechBubble(ctx: CanvasRenderingContext2D, x: number, y: number, b: SpeechBubble): void {
    const alpha = Math.min(1, b.life * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(b.text).width;
    const padX = 16;
    const bw = Math.max(96, textW + padX * 2);
    const bh = 38;
    const bx = clamp(x - bw / 2, 16, this.w - bw - 16);
    const by = Math.max(18, y);

    ctx.fillStyle = b.tone === 'tier' ? '#FFE066' : b.tone === 'hype' ? '#FFF5D6' : '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // Tail triangle
    const tailX = clamp(x, bx + 20, bx + bw - 20);
    ctx.beginPath();
    ctx.moveTo(tailX - 8, by + bh - 1);
    ctx.lineTo(tailX, by + bh + 11);
    ctx.lineTo(tailX + 8, by + bh - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cover seam line
    ctx.fillStyle = b.tone === 'tier' ? '#FFE066' : b.tone === 'hype' ? '#FFF5D6' : '#FFFDF5';
    ctx.fillRect(tailX - 7, by + bh - 4, 14, 5);

    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(b.text, bx + bw / 2, by + 24);
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      if (p.kind === 'sweat') {
        // Velocity-aligned raindrop streak
        const ang = Math.atan2(p.vy, p.vx);
        const stretch = clamp(Math.hypot(p.vx, p.vy) / 170, 1, 2.2);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.55 * stretch, p.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'dust') {
        ctx.rotate(p.rotation);
        const puffScale = 1 + (1 - alpha) * 1.05;
        ctx.globalAlpha = alpha * 0.48;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65 * puffScale, 0, Math.PI * 2);
        ctx.arc(-p.size * 0.42 * puffScale, p.size * 0.14, p.size * 0.44 * puffScale, 0, Math.PI * 2);
        ctx.arc(p.size * 0.44 * puffScale, p.size * 0.1, p.size * 0.4 * puffScale, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
        ctx.strokeRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
      } else {
        // Sleek velocity-stretched impact spark
        const ang = Math.atan2(p.vy, p.vx);
        const len = clamp(Math.hypot(p.vx, p.vy) * 0.055, p.size, p.size * 2.6);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.lineTo(0, -p.size * 0.34);
        ctx.lineTo(-len * 0.6, 0);
        ctx.lineTo(0, p.size * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D): void {
    for (const f of this.popups) {
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.6);
      const pop = f.life > f.maxLife - 0.12 ? 1.2 : 1.0;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.x, f.y);
      ctx.scale(f.scale * pop, f.scale * pop);
      ctx.font = '800 26px "Barlow Condensed", "Impact", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }
}
