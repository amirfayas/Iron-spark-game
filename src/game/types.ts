export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'STAGE_SHOW' | 'PAUSED';

export type ExerciseId =
  | 'curls'
  | 'cable_push'
  | 'bench'
  | 'db_bench'
  | 'pec_fly'
  | 'ohp'
  | 'lat_pulldown'
  | 'squat'
  | 'leg_press'
  | 'leg_ext'
  | 'calf_raise'
  | 'abs'
  | 'hanging_raise'
  | 'treadmill';

export type HairStyle = 'nerd' | 'spiky' | 'slick' | 'mohawk';
export type TopStyle = 'oversized_tee' | 'red_tank' | 'gold_stringer' | 'shirtless';
export type AccessoryId =
  | 'headband'
  | 'wrist_wraps'
  | 'lifting_belt'
  | 'sunglasses'
  | 'gold_chain'
  | 'power_sneakers';

export interface MuscleStats {
  arms: number;  // 0..100+
  chest: number; // 0..100+
  core: number;  // 0..100+
  legs: number;  // 0..100+
}

export interface BuffState {
  proteinTimer: number;     // +25% gains
  preWorkoutTimer: number;  // +50% speed + energy regen boost
  creatineTimer: number;    // +50% muscle growth
}

export interface EquippedGear {
  hair: HairStyle;
  top: TopStyle;
  accessories: AccessoryId[];
}

export interface ExerciseWeights {
  curls: number;         // level 1..6
  cable_push: number;    // level 1..6
  bench: number;         // level 1..6
  db_bench: number;      // level 1..6
  pec_fly: number;       // level 1..6
  ohp: number;           // level 1..6
  lat_pulldown: number;  // level 1..6
  squat: number;         // level 1..6
  leg_press: number;     // level 1..6
  leg_ext: number;       // level 1..6
  calf_raise: number;    // level 1..6
  abs: number;           // level 1..6
  hanging_raise: number; // level 1..6
  treadmill: number;     // level 1..6
}

export interface DailyQuest {
  id: string;
  label: string;
  target: number;
  progress: number;
  rewardCash: number;
  claimed: boolean;
  type: 'perfect_reps' | 'total_reps' | 'reach_pump' | 'train_station' | 'win_show';
  station?: ExerciseId;
}

export interface TrophyRecord {
  id: string;
  name: string;
  rank: 'Bronze' | 'Silver' | 'Gold' | 'Champion';
  score: number;
  day: number;
  wonAt: number;
}

export interface SnapshotRecord {
  tier: number;
  tierName: string;
  day: number;
  overall: number;
  dataUrl: string;
}

export type DifficultyMode = 'easy' | 'normal' | 'hard';

export interface GameSettings {
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  screenShake: boolean;
  showPopups: boolean;
  difficulty: DifficultyMode;
}

export interface PlayerProfileMeta {
  id: string;
  name: string;
  avatarAccent: string;
  day: number;
  overall: number;
  tier: number;
  stageIndex: number;
  stageName: string;
  cash: number;
  trophies: number;
  lastPlayedAt: number;
}

export interface PlayerSave {
  version: number;
  name: string;
  avatarAccent?: string;
  day: number;
  cash: number;
  energy: number;
  maxEnergy: number;
  muscles: MuscleStats;
  weights: ExerciseWeights;
  totalReps: number;
  perfectReps: number;
  bestCombo: number;
  highestTier: number;
  unlockedItems: string[];
  equipped: EquippedGear;
  gymUpgrades: string[];
  trophies: TrophyRecord[];
  snapshots: SnapshotRecord[];
  dailyQuests: DailyQuest[];
  buffs: BuffState;
  muted: boolean;
  musicMuted?: boolean;
  settings?: GameSettings;
  soundPack: number;
}

export interface TierDef {
  tier: number;
  name: string;
  minOverall: number;
  color: string;
  quote: string;
}

export interface PhysiqueStageDef {
  index: number;
  spriteKey: string;
  name: string;
  minOverall: number;
  color: string;
  quote: string;
}

export interface ExerciseDef {
  id: ExerciseId;
  name: string;
  shortName: string;
  keyHint: string;
  targetLabel: string;
  primaryMuscle: keyof MuscleStats | 'stamina';
  secondaryMuscle?: keyof MuscleStats;
  energyCost: number;
  baseGain: number;
  baseCash: number;
  accentColor: string;
  weightUnits: string;
  weights: number[]; // kg or speed level display
  mechanicHint: string;
}

export interface ShopItem {
  id: string;
  category: 'supplements' | 'gear' | 'gym';
  name: string;
  description: string;
  price: number;
  accent: string;
  gearSlot?: 'hair' | 'top' | 'accessory';
  gearValue?: string;
}

export interface StageShowDef {
  id: string;
  name: string;
  rank: 'Bronze' | 'Silver' | 'Gold' | 'Champion';
  requiredTier: number;
  prizeCash: number;
  targetScore: number;
  accent: string;
  entryFee: number;
}

export type CharacterMood =
  | 'nervous'
  | 'idle'
  | 'effort'
  | 'strain'
  | 'confident'
  | 'hyped'
  | 'tired'
  | 'dizzy';

export interface CharacterRenderState {
  time: number;
  muscles: MuscleStats;
  overall: number;
  tier: number;
  pose:
    | 'idle'
    | ExerciseId
    | 'flex'
    | 'celebrate'
    | 'exhausted'
    | 'stage_pose';
  posePhase: number; // 0..1 continuous animation progress
  stagePoseIndex: number; // 0..2
  mood: CharacterMood;
  pump: number; // 0..100
  megaPump: boolean;
  sweat: number; // 0..1
  weightRatio: number; // 0..1 for visual plate size & shake
  shakeAmount: number; // 0..1
  squashX: number;
  squashY: number;
  blinkAmount: number; // 0 open, 1 closed
  flush: number; // 0..1 blush/effort red face
  equipped: EquippedGear;
  hasBeltTrophy: boolean;
  facing?: number; // 1 or -1
  repFlash?: number; // 0..1 flash on hit
  muscleGlow?: { group: keyof MuscleStats; intensity: number };
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  isStarburst?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'sweat' | 'spark' | 'confetti' | 'steam' | 'dust' | 'flash';
  rotation: number;
  vRot: number;
}

export interface SpeechBubble {
  text: string;
  life: number;
  maxLife: number;
  tone: 'normal' | 'hype' | 'pain' | 'tier';
}

export interface StageShowState {
  def: StageShowDef;
  phase: 'INTRO' | 'POSE_CUE' | 'JUDGING' | 'RESULT';
  phaseTimer: number;
  poseIndex: number; // 0, 1, 2
  cuePos: number; // 0..1 sweeping needle
  cueDir: number;
  cueTargetStart: number;
  cueTargetEnd: number;
  poseScores: number[];
  judgePaddles: number[]; // 4 judges
  finalScore: number;
  won: boolean;
  curtainProgress: number; // 0 open gym, 1 full stage
  flashAlpha: number;
}

export interface HUDState {
  screen: GameScreen;
  viewMode: 'hub' | 'station';
  day: number;
  cash: number;
  energy: number;
  maxEnergy: number;
  pump: number;
  megaPump: boolean;
  combo: number;
  bestCombo: number;
  muscles: MuscleStats;
  overall: number;
  tier: TierDef;
  nextTier: TierDef | null;
  physiqueStage: {
    index: number;
    total: number;
    name: string;
    nextName: string | null;
    nextAt: number | null;
    progressPct: number;
    color: string;
  };
  exercise: ExerciseId;
  weightLevel: number;
  weights: ExerciseWeights;
  buffs: BuffState;
  muted: boolean;
  musicMuted: boolean;
  hasSave: boolean;
  profileId: string | null;
  profileName: string;
  avatarAccent: string;
  profiles: PlayerProfileMeta[];
  settings: GameSettings;
  dailyQuests: DailyQuest[];
  totalReps: number;
  perfectReps: number;
  unlockedItems: string[];
  equipped: EquippedGear;
  gymUpgrades: string[];
  trophies: TrophyRecord[];
  snapshots: SnapshotRecord[];
  tierUpBanner: { tier: TierDef; timer: number } | null;
  stageShow: {
    active: boolean;
    name: string;
    phase: StageShowState['phase'];
    poseIndex: number;
    finalScore: number;
    targetScore: number;
    won: boolean;
    prizeCash: number;
    rank: StageShowDef['rank'];
  } | null;
  lowEnergyHint: boolean;
  restingTimer: number;
  lastFeedback: string;
}
