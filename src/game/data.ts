import {
  DailyQuest,
  ExerciseDef,
  ExerciseId,
  GameSettings,
  MuscleStats,
  PhysiqueStageDef,
  PlayerProfileMeta,
  PlayerSave,
  ShopItem,
  StageShowDef,
  TierDef,
} from './types';

export const SAVE_STORAGE_KEY = 'iron_spark_save_v1';
export const PROFILES_LIST_KEY = 'iron_spark_profiles_v1';
export const ACTIVE_PROFILE_KEY = 'iron_spark_active_profile_v1';
export const PROFILE_SAVE_PREFIX = 'iron_spark_profile_save_';
export const MAX_PROFILES = 6;

export const DEFAULT_SETTINGS: GameSettings = {
  sfxVolume: 0.85,
  musicVolume: 0.65,
  screenShake: true,
  showPopups: true,
  difficulty: 'normal',
};

export const PROFILE_ACCENTS: Array<{ id: string; label: string; color: string }> = [
  { id: 'crimson', label: 'Crimson', color: '#F24E3E' },
  { id: 'cobalt', label: 'Cobalt', color: '#2E86DE' },
  { id: 'teal', label: 'Teal', color: '#16B5A3' },
  { id: 'gold', label: 'Gold', color: '#E5A100' },
  { id: 'orange', label: 'Blaze', color: '#F26419' },
  { id: 'violet', label: 'Titan', color: '#7C3AED' },
];

export const TIERS: TierDef[] = [
  {
    tier: 1,
    name: 'Twiggy Rookie',
    minOverall: 0,
    color: '#7C8594',
    quote: 'Is this dumbbell made of feathers?',
  },
  {
    tier: 2,
    name: 'Gym Curious',
    minOverall: 15,
    color: '#2E86DE',
    quote: 'Whoa... I think I found a bicep!',
  },
  {
    tier: 3,
    name: 'Toned Starter',
    minOverall: 32,
    color: '#16B5A3',
    quote: 'Okay mirror, we are talking now!',
  },
  {
    tier: 4,
    name: 'Iron Regular',
    minOverall: 52,
    color: '#F26419',
    quote: 'My shirt sleeves are filing a complaint.',
  },
  {
    tier: 5,
    name: 'Alpha Lifter',
    minOverall: 74,
    color: '#F24E3E',
    quote: 'LIGHTWEIGHT, BABY! FEEL THAT PUMP!',
  },
  {
    tier: 6,
    name: 'Golden Titan',
    minOverall: 94,
    color: '#E5A100',
    quote: 'I AM THE GYM NOW.',
  },
];

export const PHYSIQUE_STAGES: PhysiqueStageDef[] = [
  {
    index: 1,
    spriteKey: 'tier1_shirtless',
    name: 'Twiggy Rookie',
    minOverall: 0,
    color: '#7C8594',
    quote: 'Day 1! Let’s carve some real muscle.',
  },
  {
    index: 2,
    spriteKey: 'stage_slim_fit',
    name: 'First Gains',
    minOverall: 16,
    color: '#2E86DE',
    quote: 'I see shoulders & a core line coming in!',
  },
  {
    index: 3,
    spriteKey: 'tier2_shirtless',
    name: 'Toned Starter',
    minOverall: 32,
    color: '#16B5A3',
    quote: 'Hello starter 4-pack! Progress feels awesome!',
  },
  {
    index: 4,
    spriteKey: 'stage_athletic',
    name: 'Fitness Athlete',
    minOverall: 48,
    color: '#0EA5E9',
    quote: 'Crisp V-taper and solid 6-pack unlocked!',
  },
  {
    index: 5,
    spriteKey: 'tier3',
    name: 'Muscular Beast',
    minOverall: 66,
    color: '#F26419',
    quote: 'Pecs and delts are popping off the screen!',
  },
  {
    index: 6,
    spriteKey: 'stage_pro_shredded',
    name: 'Shredded Pro',
    minOverall: 82,
    color: '#F24E3E',
    quote: 'Deep striations, veins, and razor 8-pack!',
  },
  {
    index: 7,
    spriteKey: 'tier4',
    name: 'Golden Titan',
    minOverall: 95,
    color: '#E5A100',
    quote: 'PEAK HUMAN FORM! THE GOLDEN TITAN!',
  },
];

export const EXERCISES: Record<ExerciseId, ExerciseDef> = {
  curls: {
    id: 'curls',
    name: 'Dumbbell Curls',
    shortName: 'Curls',
    keyHint: '1',
    targetLabel: 'Arms',
    primaryMuscle: 'arms',
    secondaryMuscle: 'chest',
    energyCost: 6,
    baseGain: 1.55,
    baseCash: 8,
    accentColor: '#F24E3E',
    weightUnits: 'kg',
    weights: [4, 8, 14, 22, 32, 46],
    mechanicHint: 'Tap SPACE or Click inside the Gold Zone',
  },
  cable_push: {
    id: 'cable_push',
    name: 'Cable Pushdown',
    shortName: 'Triceps',
    keyHint: '2',
    targetLabel: 'Arms',
    primaryMuscle: 'arms',
    secondaryMuscle: 'core',
    energyCost: 6.2,
    baseGain: 1.65,
    baseCash: 9,
    accentColor: '#E11D48',
    weightUnits: 'kg',
    weights: [12, 22, 34, 48, 65, 88],
    mechanicHint: 'Lock the cable bar down right inside the Gold Zone',
  },
  bench: {
    id: 'bench',
    name: 'Barbell Bench Press',
    shortName: 'BB Bench',
    keyHint: '3',
    targetLabel: 'Chest',
    primaryMuscle: 'chest',
    secondaryMuscle: 'arms',
    energyCost: 8,
    baseGain: 1.75,
    baseCash: 10,
    accentColor: '#2E86DE',
    weightUnits: 'kg',
    weights: [20, 40, 65, 95, 130, 175],
    mechanicHint: 'Press the barbell right as it enters the Gold Zone',
  },
  db_bench: {
    id: 'db_bench',
    name: 'Dumbbell Bench Press',
    shortName: 'DB Bench',
    keyHint: '4',
    targetLabel: 'Chest',
    primaryMuscle: 'chest',
    secondaryMuscle: 'arms',
    energyCost: 7.2,
    baseGain: 1.78,
    baseCash: 10,
    accentColor: '#3B82F6',
    weightUnits: 'kg',
    weights: [10, 18, 28, 38, 50, 64],
    mechanicHint: 'Press both dumbbells together at peak tension in the Gold Zone',
  },
  pec_fly: {
    id: 'pec_fly',
    name: 'Pec Deck Fly',
    shortName: 'Pec Fly',
    keyHint: '5',
    targetLabel: 'Chest',
    primaryMuscle: 'chest',
    secondaryMuscle: 'arms',
    energyCost: 6.8,
    baseGain: 1.72,
    baseCash: 10,
    accentColor: '#0284C7',
    weightUnits: 'kg',
    weights: [18, 32, 48, 68, 92, 120],
    mechanicHint: 'Squeeze both fly arms together in the Gold Zone',
  },
  ohp: {
    id: 'ohp',
    name: 'Barbell Overhead Press',
    shortName: 'OHP',
    keyHint: '6',
    targetLabel: 'Shoulders',
    primaryMuscle: 'arms',
    secondaryMuscle: 'chest',
    energyCost: 7.8,
    baseGain: 1.84,
    baseCash: 11,
    accentColor: '#9333EA',
    weightUnits: 'kg',
    weights: [20, 35, 52, 72, 95, 122],
    mechanicHint: 'Drive the barbell overhead cleanly in the Gold Zone',
  },
  lat_pulldown: {
    id: 'lat_pulldown',
    name: 'Lat Pulldown',
    shortName: 'Lats',
    keyHint: '7',
    targetLabel: 'Back/Arms',
    primaryMuscle: 'arms',
    secondaryMuscle: 'chest',
    energyCost: 7.4,
    baseGain: 1.8,
    baseCash: 11,
    accentColor: '#6366F1',
    weightUnits: 'kg',
    weights: [25, 42, 62, 85, 112, 145],
    mechanicHint: 'Pull the wide overhead bar down to the Gold Zone',
  },
  squat: {
    id: 'squat',
    name: 'Power Squats',
    shortName: 'Squats',
    keyHint: '8',
    targetLabel: 'Legs',
    primaryMuscle: 'legs',
    secondaryMuscle: 'core',
    energyCost: 9,
    baseGain: 1.85,
    baseCash: 11,
    accentColor: '#16B5A3',
    weightUnits: 'kg',
    weights: [25, 50, 80, 115, 160, 220],
    mechanicHint: 'Tap at peak depth to explode upward',
  },
  leg_press: {
    id: 'leg_press',
    name: '45° Leg Press',
    shortName: 'Leg Press',
    keyHint: '9',
    targetLabel: 'Legs',
    primaryMuscle: 'legs',
    secondaryMuscle: 'core',
    energyCost: 8.6,
    baseGain: 1.95,
    baseCash: 12,
    accentColor: '#0D9488',
    weightUnits: 'kg',
    weights: [60, 100, 150, 210, 290, 380],
    mechanicHint: 'Drive the loaded sled up right in the Gold Zone',
  },
  leg_ext: {
    id: 'leg_ext',
    name: 'Leg Extension Machine',
    shortName: 'Leg Ext',
    keyHint: 'E',
    targetLabel: 'Quads',
    primaryMuscle: 'legs',
    energyCost: 6.4,
    baseGain: 1.72,
    baseCash: 9,
    accentColor: '#14B8A6',
    weightUnits: 'kg',
    weights: [20, 35, 52, 74, 100, 130],
    mechanicHint: 'Kick both shins up and lock quads in the Gold Zone',
  },
  calf_raise: {
    id: 'calf_raise',
    name: 'Calf Raise Machine',
    shortName: 'Calves',
    keyHint: 'C',
    targetLabel: 'Calves',
    primaryMuscle: 'legs',
    energyCost: 5.8,
    baseGain: 1.68,
    baseCash: 9,
    accentColor: '#06B6D4',
    weightUnits: 'kg',
    weights: [30, 55, 85, 120, 160, 210],
    mechanicHint: 'Drive onto your tiptoes cleanly in the Gold Zone',
  },
  abs: {
    id: 'abs',
    name: 'Crunch Blitz',
    shortName: 'Abs',
    keyHint: 'Q',
    targetLabel: 'Core',
    primaryMuscle: 'core',
    energyCost: 5.5,
    baseGain: 1.65,
    baseCash: 8,
    accentColor: '#F26419',
    weightUnits: 'lvl',
    weights: [1, 2, 3, 4, 5, 6],
    mechanicHint: 'Hit each shrinking rhythm ring on the beat',
  },
  hanging_raise: {
    id: 'hanging_raise',
    name: 'Power Tower',
    shortName: 'Tower',
    keyHint: 'H',
    targetLabel: 'Core',
    primaryMuscle: 'core',
    secondaryMuscle: 'arms',
    energyCost: 6.5,
    baseGain: 1.82,
    baseCash: 10,
    accentColor: '#EA580C',
    weightUnits: 'lvl',
    weights: [1, 2, 3, 4, 5, 6],
    mechanicHint: 'Hit the rhythm ring at the peak of each leg raise',
  },
  treadmill: {
    id: 'treadmill',
    name: 'Turbo Sprint',
    shortName: 'Sprint',
    keyHint: '0',
    targetLabel: 'Cardio + $',
    primaryMuscle: 'stamina',
    secondaryMuscle: 'legs',
    energyCost: 4.5,
    baseGain: 0.7,
    baseCash: 14,
    accentColor: '#E5A100',
    weightUnits: 'km/h',
    weights: [8, 11, 14, 17, 21, 26],
    mechanicHint: 'Tap A / D or Click rapidly to stay in Turbo',
  },
};

export const EXERCISE_ORDER: ExerciseId[] = [
  'curls',
  'cable_push',
  'bench',
  'db_bench',
  'pec_fly',
  'ohp',
  'lat_pulldown',
  'squat',
  'leg_press',
  'leg_ext',
  'calf_raise',
  'abs',
  'hanging_raise',
  'treadmill',
];

export const MUSCLE_EXERCISE_GROUPS: Array<{
  id: 'all' | 'arms' | 'chest' | 'shoulders' | 'legs' | 'core' | 'cardio';
  label: string;
  color: string;
  exercises: ExerciseId[];
}> = [
  { id: 'all', label: 'All', color: '#1B1F2A', exercises: EXERCISE_ORDER },
  { id: 'chest', label: 'Chest', color: '#2E86DE', exercises: ['bench', 'db_bench', 'pec_fly'] },
  { id: 'shoulders', label: 'Shoulders', color: '#9333EA', exercises: ['ohp'] },
  { id: 'arms', label: 'Arms/Back', color: '#F24E3E', exercises: ['curls', 'cable_push', 'lat_pulldown'] },
  { id: 'legs', label: 'Legs', color: '#16B5A3', exercises: ['squat', 'leg_press', 'leg_ext', 'calf_raise'] },
  { id: 'core', label: 'Core', color: '#F26419', exercises: ['abs', 'hanging_raise'] },
  { id: 'cardio', label: 'Cardio', color: '#E5A100', exercises: ['treadmill'] },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Supplements
  {
    id: 'supp_water',
    category: 'supplements',
    name: 'Cold Water Bottle',
    description: 'Instant +35 Energy. Always free at the fountain!',
    price: 0,
    accent: '#2E86DE',
  },
  {
    id: 'supp_protein',
    category: 'supplements',
    name: 'Whey Protein Shake',
    description: '+65 Energy and +30% muscle gains for 30s.',
    price: 35,
    accent: '#16B5A3',
  },
  {
    id: 'supp_preworkout',
    category: 'supplements',
    name: 'Pre-Workout Spark',
    description: 'Full Energy, +55% Pump, and Turbo speed for 25s.',
    price: 75,
    accent: '#F24E3E',
  },
  {
    id: 'supp_creatine',
    category: 'supplements',
    name: 'Creatine Mega Stack',
    description: '+60% muscle growth on every rep for 50s.',
    price: 110,
    accent: '#E5A100',
  },

  // Gear & Outfits
  {
    id: 'gear_red_tank',
    category: 'gear',
    name: 'Fitted Red Tank',
    description: 'Ditch the baggy tee and show your arm gains.',
    price: 45,
    accent: '#F24E3E',
    gearSlot: 'top',
    gearValue: 'red_tank',
  },
  {
    id: 'gear_wrist_wraps',
    category: 'gear',
    name: 'Pro Wrist Wraps',
    description: 'Snug athletic wraps for serious lifting flair.',
    price: 55,
    accent: '#2E86DE',
    gearSlot: 'accessory',
    gearValue: 'wrist_wraps',
  },
  {
    id: 'gear_spiky_hair',
    category: 'gear',
    name: 'Spiky Champ Cut',
    description: 'Instant anime gym-protagonist confidence.',
    price: 65,
    accent: '#F26419',
    gearSlot: 'hair',
    gearValue: 'spiky',
  },
  {
    id: 'gear_lifting_belt',
    category: 'gear',
    name: 'Leather Lifting Belt',
    description: 'Classic wide power belt. +10% squat & bench gains.',
    price: 95,
    accent: '#8B5A2B',
    gearSlot: 'accessory',
    gearValue: 'lifting_belt',
  },
  {
    id: 'gear_power_sneakers',
    category: 'gear',
    name: 'Turbo Sneakers',
    description: 'High-top crimson kicks. +15% sprint cash.',
    price: 120,
    accent: '#F24E3E',
    gearSlot: 'accessory',
    gearValue: 'power_sneakers',
  },
  {
    id: 'gear_gold_stringer',
    category: 'gear',
    name: 'Golden Stringer',
    description: 'Ultra-deep cut tank made for flexing mirrors.',
    price: 160,
    accent: '#E5A100',
    gearSlot: 'top',
    gearValue: 'gold_stringer',
  },
  {
    id: 'gear_slick_hair',
    category: 'gear',
    name: 'Slicked Back Hair',
    description: 'Classic golden-era bodybuilder grooming.',
    price: 140,
    accent: '#1B1F2A',
    gearSlot: 'hair',
    gearValue: 'slick',
  },
  {
    id: 'gear_sunglasses',
    category: 'gear',
    name: 'Champion Shades',
    description: 'Wear sunglasses indoors like a true legend.',
    price: 190,
    accent: '#1B1F2A',
    gearSlot: 'accessory',
    gearValue: 'sunglasses',
  },
  {
    id: 'gear_mohawk',
    category: 'gear',
    name: 'Titan Mohawk',
    description: 'Fearsome crest that radiates pure testosterone.',
    price: 240,
    accent: '#F24E3E',
    gearSlot: 'hair',
    gearValue: 'mohawk',
  },
  {
    id: 'gear_gold_chain',
    category: 'gear',
    name: 'Heavy Gold Chain',
    description: 'Extra bling. +20% cash on every workout rep.',
    price: 280,
    accent: '#E5A100',
    gearSlot: 'accessory',
    gearValue: 'gold_chain',
  },
  {
    id: 'gear_shirtless',
    category: 'gear',
    name: 'Flex Mode (No Shirt)',
    description: 'Full pecs, abs, and lats on glorious display.',
    price: 360,
    accent: '#F26419',
    gearSlot: 'top',
    gearValue: 'shirtless',
  },

  // Gym Upgrades
  {
    id: 'gym_mirrors',
    category: 'gym',
    name: 'Pro Wall Mirrors',
    description: 'Bright glossy mirrors boost Pump gain by +25%.',
    price: 150,
    accent: '#16B5A3',
  },
  {
    id: 'gym_rack',
    category: 'gym',
    name: 'Gold Plate Rack',
    description: 'Shiny iron plates in the gym. +20% workout gains.',
    price: 260,
    accent: '#E5A100',
  },
  {
    id: 'gym_lights',
    category: 'gym',
    name: 'Spotlight Ceiling',
    description: 'Anabolic lighting makes every flex hit harder. +25% Show score.',
    price: 380,
    accent: '#2E86DE',
  },
  {
    id: 'gym_hype_crew',
    category: 'gym',
    name: 'VIP Hype Coach',
    description: 'Coach cheers twice as loud. +30% Cash everywhere.',
    price: 490,
    accent: '#F24E3E',
  },
];

export const STAGE_SHOWS: StageShowDef[] = [
  {
    id: 'show_bronze',
    name: 'Local Gym Open',
    rank: 'Bronze',
    requiredTier: 1,
    prizeCash: 120,
    targetScore: 22,
    accent: '#CD7F32',
    entryFee: 0,
  },
  {
    id: 'show_silver',
    name: 'Metro Classic',
    rank: 'Silver',
    requiredTier: 2,
    prizeCash: 280,
    targetScore: 28,
    accent: '#8A96A8',
    entryFee: 30,
  },
  {
    id: 'show_gold',
    name: 'Iron Cup Finals',
    rank: 'Gold',
    requiredTier: 4,
    prizeCash: 550,
    targetScore: 34,
    accent: '#E5A100',
    entryFee: 70,
  },
  {
    id: 'show_champ',
    name: 'Mr. Iron Spark',
    rank: 'Champion',
    requiredTier: 5,
    prizeCash: 1100,
    targetScore: 37,
    accent: '#F24E3E',
    entryFee: 120,
  },
];

export const QUOTES = {
  skinny: [
    'Wait... is this the plastic prop bar?',
    'My knees just made a xylophone sound.',
    'Do I get points for sweating early?',
    'Coach says spaghetti arms are trendy.',
  ],
  perfect: [
    'BOOM! Pure form!',
    'LIGHTWEIGHT, BABY!',
    'OH YEAH, GAINZ!',
    'FEEL THAT BURN!',
    'Crisp like bacon!',
    'TEXTBOOK REP!',
  ],
  miss: [
    'Oof! Wrong tempo!',
    'Whoa, bar wobbled!',
    'Easy, noodle arms!',
    'My shoulder blinked!',
  ],
  megaPump: [
    'MY VEINS HAVE VEINS!',
    'MAXIMUM OVER-PUMP!!',
    'UNSTOPPABLE ENERGY!',
    'I CAN LIFT THE SUN!',
  ],
  tired: [
    'Need... cold water...',
    'Legs turning to pudding...',
    'Quick nap or protein?',
    'Battery at 1%...',
  ],
  flex: [
    'Ticket to the gun show!',
    'Check that peak!',
    'Hello, gorgeous triceps!',
    'Flex mode engaged!',
  ],
  heavy: [
    'HNNNGH—HEAVY!',
    'Is gravity doubled today?!',
    'BIG IRON, BIG REWARDS!',
  ],
};

export function getOverallScore(m: MuscleStats): number {
  const avg = (m.arms + m.chest + m.core + m.legs) / 4;
  return Math.max(0, Math.min(100, Math.round(avg * 10) / 10));
}

export function getTierForOverall(overall: number): TierDef {
  let active = TIERS[0];
  for (const t of TIERS) {
    if (overall >= t.minOverall) active = t;
  }
  return active;
}

export function getNextTier(tierNum: number): TierDef | null {
  return TIERS.find((t) => t.tier === tierNum + 1) ?? null;
}

export function getPhysiqueStageInfo(overall: number): {
  current: PhysiqueStageDef;
  next: PhysiqueStageDef | null;
  progressPct: number;
  blendToNext: number;
} {
  let idx = 0;
  for (let i = 0; i < PHYSIQUE_STAGES.length; i++) {
    if (overall >= PHYSIQUE_STAGES[i].minOverall) idx = i;
  }
  const current = PHYSIQUE_STAGES[idx];
  const next = idx + 1 < PHYSIQUE_STAGES.length ? PHYSIQUE_STAGES[idx + 1] : null;
  if (!next) {
    return { current, next: null, progressPct: 100, blendToNext: 0 };
  }
  const span = Math.max(1, next.minOverall - current.minOverall);
  const raw = Math.max(0, Math.min(1, (overall - current.minOverall) / span));
  // Smooth alpha morph begins at 52% through the current stage for gradual organic transformation
  const morphStart = 0.52;
  const rawBlend = raw <= morphStart ? 0 : (raw - morphStart) / (1 - morphStart);
  const blendToNext = rawBlend * rawBlend * (3 - 2 * rawBlend); // smoothstep ease
  return {
    current,
    next,
    progressPct: Math.round(raw * 100),
    blendToNext,
  };
}

export function generateDailyQuests(day: number): DailyQuest[] {
  const scale = 1 + Math.min(4, Math.floor((day - 1) / 2)) * 0.25;
  const pickStations: ExerciseId[] = [
    'curls',
    'cable_push',
    'bench',
    'db_bench',
    'pec_fly',
    'ohp',
    'lat_pulldown',
    'squat',
    'leg_press',
    'leg_ext',
    'calf_raise',
    'abs',
    'hanging_raise',
  ];
  const station = pickStations[day % pickStations.length];
  const stName = EXERCISES[station].shortName;

  return [
    {
      id: `d${day}_perfect`,
      label: `Hit ${Math.round(5 + day * 1)} Perfect Reps`,
      target: Math.round(5 + day * 1),
      progress: 0,
      rewardCash: Math.round(45 * scale),
      claimed: false,
      type: 'perfect_reps',
    },
    {
      id: `d${day}_station`,
      label: `Complete ${Math.round(6 + day * 0.5)} ${stName} Reps`,
      target: Math.round(6 + day * 0.5),
      progress: 0,
      rewardCash: Math.round(55 * scale),
      claimed: false,
      type: 'train_station',
      station,
    },
    {
      id: `d${day}_pump`,
      label: 'Trigger Mega Pump (100%)',
      target: 1,
      progress: 0,
      rewardCash: Math.round(70 * scale),
      claimed: false,
      type: 'reach_pump',
    },
  ];
}

export function createInitialSave(name = 'Athlete', avatarAccent = PROFILE_ACCENTS[0].color): PlayerSave {
  return {
    version: 1,
    name: name.trim().slice(0, 16) || 'Athlete',
    avatarAccent,
    day: 1,
    cash: 50,
    energy: 100,
    maxEnergy: 100,
    muscles: {
      arms: 3,
      chest: 2,
      core: 4,
      legs: 3,
    },
    weights: {
      curls: 1,
      cable_push: 1,
      bench: 1,
      db_bench: 1,
      pec_fly: 1,
      ohp: 1,
      lat_pulldown: 1,
      squat: 1,
      leg_press: 1,
      leg_ext: 1,
      calf_raise: 1,
      abs: 1,
      hanging_raise: 1,
      treadmill: 1,
    },
    totalReps: 0,
    perfectReps: 0,
    bestCombo: 0,
    highestTier: 1,
    unlockedItems: ['gear_headband'],
    equipped: {
      hair: 'nerd',
      top: 'shirtless',
      accessories: ['headband'],
    },
    gymUpgrades: [],
    trophies: [],
    snapshots: [],
    dailyQuests: generateDailyQuests(1),
    buffs: {
      proteinTimer: 0,
      preWorkoutTimer: 0,
      creatineTimer: 0,
    },
    muted: false,
    musicMuted: false,
    settings: { ...DEFAULT_SETTINGS },
    soundPack: 1,
  };
}

function hydrateSave(raw: string | null): PlayerSave | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    if (!parsed || typeof parsed.day !== 'number' || !parsed.muscles) return null;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      name: (parsed.name || base.name).trim().slice(0, 16) || 'Athlete',
      avatarAccent: parsed.avatarAccent || base.avatarAccent,
      muscles: { ...base.muscles, ...parsed.muscles },
      weights: { ...base.weights, ...parsed.weights },
      equipped: { ...base.equipped, ...parsed.equipped },
      buffs: { ...base.buffs, ...parsed.buffs },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      unlockedItems: Array.isArray(parsed.unlockedItems)
        ? parsed.unlockedItems
        : base.unlockedItems,
      gymUpgrades: Array.isArray(parsed.gymUpgrades) ? parsed.gymUpgrades : [],
      trophies: Array.isArray(parsed.trophies) ? parsed.trophies : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
      dailyQuests:
        Array.isArray(parsed.dailyQuests) && parsed.dailyQuests.length > 0
          ? parsed.dailyQuests
          : base.dailyQuests,
    };
  } catch {
    return null;
  }
}

function buildProfileMeta(id: string, save: PlayerSave): PlayerProfileMeta {
  const overall = getOverallScore(save.muscles);
  const tier = getTierForOverall(overall).tier;
  const stage = getPhysiqueStageInfo(overall).current;
  return {
    id,
    name: save.name || 'Athlete',
    avatarAccent: save.avatarAccent || PROFILE_ACCENTS[0].color,
    day: save.day,
    overall,
    tier,
    stageIndex: stage.index,
    stageName: stage.name,
    cash: Math.floor(save.cash),
    trophies: save.trophies.length,
    lastPlayedAt: Date.now(),
  };
}

function writeProfilesList(list: PlayerProfileMeta[]): void {
  try {
    window.localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota issues
  }
}

function migrateLegacySaveIfNeeded(): void {
  try {
    const existingRaw = window.localStorage.getItem(PROFILES_LIST_KEY);
    if (existingRaw) return;
    const legacy = hydrateSave(window.localStorage.getItem(SAVE_STORAGE_KEY));
    if (!legacy) return;
    const id = 'p_legacy_1';
    window.localStorage.setItem(`${PROFILE_SAVE_PREFIX}${id}`, JSON.stringify(legacy));
    writeProfilesList([buildProfileMeta(id, legacy)]);
    window.localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  } catch {
    // Ignore storage issues
  }
}

export function listProfiles(): PlayerProfileMeta[] {
  try {
    migrateLegacySaveIfNeeded();
    const raw = window.localStorage.getItem(PROFILES_LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PlayerProfileMeta[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0));
  } catch {
    return [];
  }
}

export function getActiveProfileId(): string | null {
  try {
    migrateLegacySaveIfNeeded();
    return window.localStorage.getItem(ACTIVE_PROFILE_KEY);
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadProfileSave(id: string): PlayerSave | null {
  try {
    return hydrateSave(window.localStorage.getItem(`${PROFILE_SAVE_PREFIX}${id}`));
  } catch {
    return null;
  }
}

export function writeProfileSave(id: string, save: PlayerSave): void {
  try {
    window.localStorage.setItem(`${PROFILE_SAVE_PREFIX}${id}`, JSON.stringify(save));
    const list = listProfiles();
    const meta = buildProfileMeta(id, save);
    const idx = list.findIndex((p) => p.id === id);
    if (idx >= 0) list[idx] = meta;
    else list.push(meta);
    writeProfilesList(list);
    setActiveProfileId(id);
  } catch {
    // Ignore quota issues gracefully
  }
}

export function createProfile(
  name: string,
  avatarAccent = PROFILE_ACCENTS[0].color
): { id: string; save: PlayerSave; meta: PlayerProfileMeta } {
  const cleanName = name.trim().slice(0, 16) || 'Athlete';
  const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const save = createInitialSave(cleanName, avatarAccent);
  const meta = buildProfileMeta(id, save);
  writeProfileSave(id, save);
  return { id, save, meta };
}

export function deleteProfile(id: string): PlayerProfileMeta[] {
  try {
    window.localStorage.removeItem(`${PROFILE_SAVE_PREFIX}${id}`);
    const next = listProfiles().filter((p) => p.id !== id);
    writeProfilesList(next);
    if (getActiveProfileId() === id) {
      if (next[0]) setActiveProfileId(next[0].id);
      else window.localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
    return next;
  } catch {
    return [];
  }
}

export function loadSave(): PlayerSave | null {
  const activeId = getActiveProfileId();
  if (activeId) {
    const profileSave = loadProfileSave(activeId);
    if (profileSave) return profileSave;
  }
  try {
    return hydrateSave(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeSave(save: PlayerSave): void {
  const activeId = getActiveProfileId();
  if (activeId) {
    writeProfileSave(activeId, save);
    return;
  }
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function clearSave(): void {
  const activeId = getActiveProfileId();
  try {
    if (activeId) {
      window.localStorage.removeItem(`${PROFILE_SAVE_PREFIX}${activeId}`);
    } else {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}
