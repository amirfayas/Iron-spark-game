import { getPhysiqueStageInfo, PHYSIQUE_STAGES } from './data';
import { SPRITE_URIS } from './spriteData';
import { CharacterRenderState, MuscleStats } from './types';

const INK = '#181C26';

// Preload all inline transparent WebP Flash cartoon sprites immediately
const spriteCache: Record<string, HTMLImageElement> = {};
if (typeof Image !== 'undefined') {
  for (const [key, uri] of Object.entries(SPRITE_URIS)) {
    const img = new Image();
    img.src = uri;
    spriteCache[key] = img;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getReadySprite(key: string): HTMLImageElement | null {
  const img = spriteCache[key];
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color = '#FFF8C9'): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBarbell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfLen: number,
  angle: number,
  weightRatio: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const bend = weightRatio * 5.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-halfLen, bend);
  ctx.quadraticCurveTo(0, -bend * 0.25, halfLen, bend);
  ctx.stroke();

  ctx.strokeStyle = '#DCE4EC';
  ctx.lineWidth = 5;
  ctx.stroke();

  const plateCount = Math.max(1, Math.min(4, 1 + Math.floor(weightRatio * 3.2)));
  const colors = ['#2E86DE', '#F24E3E', '#16B5A3', '#E5A100'];

  for (const side of [-1, 1]) {
    for (let i = 0; i < plateCount; i++) {
      const h = lerp(38, 76, Math.min(1, weightRatio + (plateCount - i) * 0.08)) - i * 8;
      const w = 13;
      const px = side * (halfLen - 16 - i * 12);
      const py = bend * (1 - i * 0.14);
      ctx.fillStyle = colors[(plateCount - 1 - i) % colors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(px - w / 2, py - h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(px - 3, py - h * 0.36, 3.5, h * 0.72);
    }
    ctx.fillStyle = '#E5A100';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(side * (halfLen - 2) - 4, bend - 9, 8, 18, 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

interface MorphLayer {
  key: string;
  alpha: number;
  isPrimary: boolean;
}

/**
 * Resolves the gradual 7-stage sprite morph stack.
 * Smoothly blends stage i -> stage i+1 so muscle definition grows organically rather than popping!
 */
function resolveMorphLayers(
  overall: number,
  tier: number,
  isShirtless: boolean,
  pose: CharacterRenderState['pose'],
  posePhase: number,
  stagePoseIndex: number
): { layers: MorphLayer[]; primaryKey: string; stageProgress: number } {
  const info = getPhysiqueStageInfo(overall);
  const stageProgress = info.progressPct / 100;

  // Clothed curl animation uses the 3-frame red tank dumbbell sprite once past rookie
  if (pose === 'curls' && !isShirtless && overall >= 18) {
    let curlKey = 'curl1';
    if (posePhase >= 0.72) curlKey = 'curl3';
    else if (posePhase >= 0.34) curlKey = 'curl2';
    return {
      layers: [{ key: curlKey, alpha: 1, isPrimary: true }],
      primaryKey: curlKey,
      stageProgress,
    };
  }

  // Dedicated high-energy flex pose once the hero has built visible muscle (keeps skinny rookie authentic!)
  const wantsFlex =
    pose === 'flex' || pose === 'celebrate' || (pose === 'stage_pose' && stagePoseIndex <= 2);
  if (wantsFlex && overall >= 44) {
    const flexKey =
      pose === 'stage_pose' && stagePoseIndex === 2 && overall >= 62
        ? 'tier4'
        : overall >= 90 || tier >= 6
        ? 'tier4'
        : overall >= 76
        ? 'stage_pro_shredded'
        : 'flex';
    return {
      layers: [{ key: flexKey, alpha: 1, isPrimary: true }],
      primaryKey: flexKey,
      stageProgress,
    };
  }

  // Map stage keys for shirtless (all 7 distinct stages!) vs clothed
  if (!isShirtless) {
    if (overall < 16) {
      const blend = clamp((overall - 8) / 8, 0, 1);
      const ease = blend * blend * (3 - 2 * blend);
      return ease > 0.02
        ? {
            layers: [
              { key: 'tier1', alpha: 1, isPrimary: ease < 0.5 },
              { key: 'tier2', alpha: ease, isPrimary: ease >= 0.5 },
            ],
            primaryKey: ease >= 0.5 ? 'tier2' : 'tier1',
            stageProgress,
          }
        : { layers: [{ key: 'tier1', alpha: 1, isPrimary: true }], primaryKey: 'tier1', stageProgress };
    }
    if (overall < 46) {
      const blend = clamp((overall - 34) / 12, 0, 1);
      const ease = blend * blend * (3 - 2 * blend);
      return ease > 0.02
        ? {
            layers: [
              { key: 'tier2', alpha: 1, isPrimary: ease < 0.5 },
              { key: 'stage_athletic', alpha: ease, isPrimary: ease >= 0.5 },
            ],
            primaryKey: ease >= 0.5 ? 'stage_athletic' : 'tier2',
            stageProgress,
          }
        : { layers: [{ key: 'tier2', alpha: 1, isPrimary: true }], primaryKey: 'tier2', stageProgress };
    }
    // High tiers naturally burst out into full shirtless stages
  }

  const curKey = info.current.spriteKey;
  if (info.next && info.blendToNext > 0.02) {
    const nextKey = info.next.spriteKey;
    const b = info.blendToNext;
    return {
      layers: [
        // Fade base down slightly as next stage takes over so outlines stay super clean
        { key: curKey, alpha: 1 - b * 0.42, isPrimary: b < 0.5 },
        { key: nextKey, alpha: b, isPrimary: b >= 0.5 },
      ],
      primaryKey: b >= 0.5 ? nextKey : curKey,
      stageProgress,
    };
  }

  return {
    layers: [{ key: curKey, alpha: 1, isPrimary: true }],
    primaryKey: curKey,
    stageProgress,
  };
}

function drawGroundedSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetH: number,
  extraScaleX = 1,
  extraScaleY = 1,
  offsetY = 0,
  alpha = 1
): { w: number; h: number } {
  const aspect = img.naturalWidth / img.naturalHeight;
  const drawH = targetH * extraScaleY;
  const drawW = targetH * aspect * extraScaleX;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, -drawW / 2, -drawH + offsetY, drawW, drawH);
  ctx.restore();
  return { w: drawW, h: drawH };
}

/**
 * Renders a smooth cross-faded morph stack of sprites with micro-growth scaling.
 */
function drawMorphCharacter(
  ctx: CanvasRenderingContext2D,
  layers: MorphLayer[],
  targetH: number,
  scaleX: number,
  scaleY: number,
  offsetY: number
): { w: number; h: number } {
  let primaryDims = { w: targetH * 0.6, h: targetH };
  for (const layer of layers) {
    const img = getReadySprite(layer.key) ?? getReadySprite('tier1_shirtless') ?? getReadySprite('tier1');
    if (!img) continue;
    const dims = drawGroundedSprite(ctx, img, targetH, scaleX, scaleY, offsetY, layer.alpha);
    if (layer.isPrimary) primaryDims = dims;
  }
  return primaryDims;
}

/**
 * Subtle warm pump glow right over the muscle group just trained!
 */
function drawMusclePumpGlow(
  ctx: CanvasRenderingContext2D,
  group: keyof MuscleStats,
  intensity: number,
  drawH: number,
  overall: number
): void {
  if (intensity <= 0.02) return;
  const growth = clamp(overall / 100, 0, 1);
  const spread = lerp(0.75, 1.38, growth);

  const spots: Array<{ x: number; y: number; rx: number; ry: number }> = [];
  if (group === 'arms') {
    const armX = drawH * 0.165 * spread;
    spots.push(
      { x: -armX, y: -drawH * 0.62, rx: 22 * spread, ry: 28 * spread },
      { x: armX, y: -drawH * 0.62, rx: 22 * spread, ry: 28 * spread }
    );
  } else if (group === 'chest') {
    spots.push({ x: 0, y: -drawH * 0.66, rx: 38 * spread, ry: 22 * spread });
  } else if (group === 'core') {
    spots.push({ x: 0, y: -drawH * 0.54, rx: 25 * spread, ry: 30 * spread });
  } else if (group === 'legs') {
    const legX = drawH * 0.08 * spread;
    spots.push(
      { x: -legX, y: -drawH * 0.28, rx: 20 * spread, ry: 32 * spread },
      { x: legX, y: -drawH * 0.28, rx: 20 * spread, ry: 32 * spread }
    );
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of spots) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(1, s.ry / Math.max(1, s.rx));
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, s.rx);
    grad.addColorStop(0, `rgba(255, 198, 64, ${0.46 * intensity})`);
    grad.addColorStop(0.55, `rgba(242, 96, 58, ${0.26 * intensity})`);
    grad.addColorStop(1, 'rgba(242, 96, 58, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, s.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draws shop accessories (sunglasses / gold chain) aligned cleanly on top of any sprite!
 */
function drawOverlayAccessories(
  ctx: CanvasRenderingContext2D,
  spriteKey: string,
  drawH: number,
  state: CharacterRenderState
): void {
  const { equipped } = state;
  const hasShades = equipped.accessories.includes('sunglasses');
  const hasChain = equipped.accessories.includes('gold_chain');

  if (!hasShades && !hasChain) return;

  // Eye & chest positions calibrated per illustrated sprite
  let eyeY = -drawH * 0.875;
  let eyeSpread = drawH * 0.082;
  let neckY = -drawH * 0.74;
  let neckR = drawH * 0.068;

  if (spriteKey === 'tier4') {
    eyeY = -drawH * 0.885;
    eyeSpread = drawH * 0.072;
    neckY = -drawH * 0.75;
    neckR = drawH * 0.084;
  } else if (spriteKey === 'stage_pro_shredded') {
    eyeY = -drawH * 0.882;
    eyeSpread = drawH * 0.076;
    neckY = -drawH * 0.75;
    neckR = drawH * 0.08;
  } else if (spriteKey === 'tier3' || spriteKey === 'flex') {
    eyeY = -drawH * 0.88;
    eyeSpread = drawH * 0.08;
    neckY = -drawH * 0.75;
    neckR = drawH * 0.076;
  } else if (spriteKey === 'stage_athletic') {
    eyeY = -drawH * 0.878;
    eyeSpread = drawH * 0.078;
    neckY = -drawH * 0.74;
    neckR = drawH * 0.072;
  } else if (spriteKey === 'tier2_shirtless') {
    eyeY = -drawH * 0.875;
    eyeSpread = drawH * 0.08;
    neckY = -drawH * 0.73;
    neckR = drawH * 0.07;
  } else if (spriteKey === 'stage_slim_fit') {
    eyeY = -drawH * 0.874;
    eyeSpread = drawH * 0.082;
    neckY = -drawH * 0.73;
    neckR = drawH * 0.066;
  } else if (spriteKey === 'tier1_shirtless') {
    eyeY = -drawH * 0.87;
    eyeSpread = drawH * 0.088;
    neckY = -drawH * 0.725;
    neckR = drawH * 0.064;
  } else if (spriteKey === 'curl1' || spriteKey === 'curl2' || spriteKey === 'curl3') {
    eyeY = -drawH * 0.88;
    eyeSpread = drawH * 0.075;
    neckY = -drawH * 0.75;
    neckR = drawH * 0.062;
  }

  if (hasShades) {
    ctx.save();
    ctx.translate(0, eyeY);
    ctx.fillStyle = '#141720';
    ctx.strokeStyle = '#F7B801';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-eyeSpread - 2, -6, eyeSpread - 1, 13, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(3, -6, eyeSpread - 1, 13, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#F7B801';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-3, -1);
    ctx.lineTo(3, -1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-eyeSpread + 2, -4);
    ctx.lineTo(-eyeSpread + 7, 4);
    ctx.moveTo(7, -4);
    ctx.lineTo(12, 4);
    ctx.stroke();
    ctx.restore();
  }

  if (hasChain) {
    ctx.save();
    ctx.translate(0, neckY);
    ctx.strokeStyle = '#E5A100';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, neckR, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#F7B801';
    ctx.beginPath();
    ctx.arc(0, neckR + 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, 0, neckR + 2, 4.5, '#FFFDF5');
    ctx.restore();
  }
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  state: CharacterRenderState
): void {
  const { time, overall, tier, pose, posePhase, mood, pump, megaPump, weightRatio, shakeAmount } =
    state;

  const isShirtless = state.equipped.top === 'shirtless';
  const morph = resolveMorphLayers(
    overall,
    tier,
    isShirtless,
    pose,
    posePhase,
    state.stagePoseIndex
  );

  // Subtle cartoon vibration under heavy weight / exhaustion
  const jitterX = shakeAmount > 0 ? Math.sin(time * 74) * shakeAmount * 4.5 : 0;
  const jitterY = shakeAmount > 0 ? Math.cos(time * 68) * shakeAmount * 2.2 : 0;

  // Continuous micro-growth inside EVERY stage + live Pump swell!
  // Every single rep subtly widens the frame and builds momentum toward the next stage!
  const overallGrowth = clamp(overall / 100, 0, 1);
  const microWidth = morph.stageProgress * 0.052;
  const microHeight = overallGrowth * 0.032;
  const pumpSwell = megaPump ? 0.06 : (pump / 100) * 0.032;
  const breath = Math.sin(time * (mood === 'tired' ? 6.2 : 2.9));
  const breathScaleY = 1 + breath * (mood === 'tired' ? 0.018 : 0.009);
  const breathScaleX = 1 - breath * (mood === 'tired' ? 0.012 : 0.005);

  ctx.save();
  ctx.translate(x + jitterX, groundY + jitterY);
  ctx.scale(scale * (state.facing ?? 1), scale);

  // --- MEGA PUMP GOLDEN AURA BEHIND CHARACTER ---
  if (megaPump) {
    const pulse = 1 + Math.sin(time * 12) * 0.07;
    ctx.save();
    ctx.translate(0, -155);
    ctx.scale(pulse, pulse);
    const grad = ctx.createRadialGradient(0, 0, 24, 0, 0, 174);
    grad.addColorStop(0, 'rgba(247, 184, 1, 0.56)');
    grad.addColorStop(0.55, 'rgba(242, 78, 62, 0.24)');
    grad.addColorStop(1, 'rgba(247, 184, 1, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 174, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 102, 0.88)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + time * 1.4;
      const r1 = 96 + Math.sin(time * 14 + i) * 10;
      const r2 = 152 + Math.cos(time * 10 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ground contact shadow grows smoothly with overall muscle mass
  ctx.fillStyle = 'rgba(24, 28, 38, 0.25)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    4,
    pose === 'abs' ? 112 : lerp(52, 96, overallGrowth),
    12,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const targetH = 308 * (1 + microHeight);

  if (pose === 'bench') {
    // --- BENCH PRESS EQUIPMENT & HERO ---
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-92, -46, 18, 48, 4);
    ctx.roundRect(74, -46, 18, 48, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2E86DE';
    ctx.beginPath();
    ctx.roundRect(-114, -58, 228, 24, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-24, -220, 14, 168, 4);
    ctx.roundRect(10, -220, 14, 168, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    const sx = state.squashX * (1 + pumpSwell + microWidth);
    const sy = state.squashY * breathScaleY;
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.92, sx, sy, -6);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    const barY = lerp(-136, -252, posePhase);
    drawBarbell(ctx, 0, barY, 142, shakeAmount * Math.sin(time * 40) * 0.04, weightRatio);
  } else if (pose === 'abs') {
    // --- CRUNCH BLITZ ON GYM MAT ---
    ctx.fillStyle = '#16B5A3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-138, -14, 276, 20, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-124, -10, 248, 5);

    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(lerp(-0.18, 0.14, posePhase));
    const sx = state.squashX * (1 + posePhase * 0.04 + microWidth + pumpSwell * 0.6);
    const sy = state.squashY * lerp(0.95, 1.02, posePhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.92, sx, sy, 0);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    if (posePhase > 0.72) {
      drawSparkle(ctx, -46, -155, 12, '#FFE066');
      drawSparkle(ctx, 48, -140, 10, '#FFFDF5');
    }
  } else if (pose === 'treadmill') {
    // --- TURBO TREADMILL SPRINT ---
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-118, -8);
    ctx.lineTo(116, -8);
    ctx.lineTo(104, -34);
    ctx.lineTo(-108, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.clip();
    const beltOffset = (time * lerp(200, 440, weightRatio)) % 34;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    for (let bx = -140; bx < 140; bx += 34) {
      ctx.beginPath();
      ctx.moveTo(bx - beltOffset, -34);
      ctx.lineTo(bx - beltOffset - 12, -8);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(86, -30);
    ctx.lineTo(112, -162);
    ctx.lineTo(128, -160);
    ctx.lineTo(102, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(82, -184, 56, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16B5A3';
    ctx.fillRect(90, -175, 38, 13);

    const bob = Math.abs(Math.sin(posePhase * Math.PI * 2)) * 16;
    const tilt = Math.sin(posePhase * Math.PI * 2) * 0.045 + 0.04;
    ctx.save();
    ctx.translate(-8, -26 - bob);
    ctx.rotate(tilt);
    const dims = drawMorphCharacter(
      ctx,
      morph.layers,
      targetH * 0.9,
      state.squashX * (1 + microWidth * 0.6),
      state.squashY,
      0
    );
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const ly = -210 + i * 44;
      const lx = -100 - ((time * 400 + i * 65) % 88);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 34, ly);
      ctx.stroke();
    }
  } else {
    // --- STANDING / CURLS / SQUAT / FLEX / CELEBRATE / EXHAUSTED / STAGE POSE ---
    const isSquat = pose === 'squat';
    const isCurls = pose === 'curls';
    const isFlex = pose === 'flex' || pose === 'stage_pose';
    const isCeleb = pose === 'celebrate';
    const isTired = pose === 'exhausted';

    const squatScaleY = isSquat ? lerp(1, 0.84, posePhase) : isTired ? 0.95 : 1;
    const squatScaleX = isSquat ? lerp(1, 1.07, posePhase) : 1;
    const curlBob = isCurls && isShirtless ? -Math.sin(posePhase * Math.PI) * 5 : 0;
    const bounceY = isCeleb ? -Math.abs(Math.sin(time * 9)) * 18 : curlBob;
    const tilt = isTired
      ? Math.sin(time * 4) * 0.03
      : isFlex
      ? Math.sin(time * 3) * 0.02
      : Math.sin(time * 2) * 0.008;

    const curlSwell = isCurls && isShirtless ? posePhase * 0.025 : 0;
    const totalScaleX =
      state.squashX * breathScaleX * squatScaleX * (1 + pumpSwell + microWidth + curlSwell);
    const totalScaleY = state.squashY * breathScaleY * squatScaleY;

    ctx.save();
    ctx.translate(0, bounceY);
    ctx.rotate(tilt);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH, totalScaleX, totalScaleY, 0);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Small twin comic dumbbells beside the hands when curling shirtless!
    if (isCurls && isShirtless) {
      const dbY = lerp(-102, -182, posePhase) + curlBob;
      const handX = lerp(52, 86, overallGrowth);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * handX, dbY);
        ctx.rotate(side * lerp(-0.1, 0.25, posePhase));
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-16, -4, 32, 8, 3);
        ctx.fill();
        ctx.stroke();
        const pw = lerp(8, 13, weightRatio);
        const ph = lerp(20, 34, weightRatio);
        ctx.fillStyle = weightRatio >= 0.6 ? '#E5A100' : '#F24E3E';
        ctx.beginPath();
        ctx.roundRect(-18 - pw / 2, -ph / 2, pw, ph, 3);
        ctx.roundRect(18 - pw / 2, -ph / 2, pw, ph, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Loaded Olympic barbell for Power Squats!
    if (isSquat) {
      const barY = lerp(-236, -196, posePhase) + breath * 1.5;
      drawBarbell(ctx, 0, barY, 148, shakeAmount * Math.sin(time * 38) * 0.035, weightRatio);
    }

    // Subtle sparkle on morph transitions or big flexes
    if (isFlex || isCeleb || megaPump) {
      const spPulse = 0.85 + Math.sin(time * 10) * 0.25;
      drawSparkle(ctx, -96, -238, 12 * spPulse, '#FFE066');
      drawSparkle(ctx, 98, -248, 14 * spPulse, '#FFFDF5');
      if (overall >= 58 || megaPump) {
        drawSparkle(ctx, -78, -165, 9 * spPulse, '#FFE066');
        drawSparkle(ctx, 84, -172, 10 * spPulse, '#FFE066');
      }
    }

    if (isTired) {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + (i * Math.PI * 2) / 3;
        drawSparkle(ctx, Math.cos(a) * 34, -targetH - 4 + Math.sin(a) * 9, 7, '#FFE066');
      }
    }
  }

  // Hit flash ring on Perfect rep!
  if (state.repFlash && state.repFlash > 0.02) {
    ctx.strokeStyle = `rgba(255, 224, 102, ${state.repFlash})`;
    ctx.lineWidth = 6 * state.repFlash;
    ctx.beginPath();
    ctx.ellipse(
      0,
      -155,
      114 + (1 - state.repFlash) * 42,
      162 + (1 - state.repFlash) * 42,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.restore();
}

export { PHYSIQUE_STAGES };
