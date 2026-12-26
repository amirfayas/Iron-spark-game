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

function easeInOutSine(t: number): number {
  const c = clamp(t, 0, 1);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

function drawGripHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle = 0,
  scale = 1,
  skinColor = '#EBB28A'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Forearm stub cuff hint
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-9, -7, 18, 14, 6);
  ctx.fill();
  ctx.stroke();
  // Wrapped knuckle creases
  ctx.strokeStyle = 'rgba(24,28,38,0.45)';
  ctx.lineWidth = 1.6;
  for (const kx of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(kx, -5);
    ctx.lineTo(kx, 5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTensionLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  count: number,
  intensity: number,
  color = 'rgba(255, 253, 245, 0.85)'
): void {
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.globalAlpha = clamp(intensity, 0, 1);
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 16;
    const ox = x + spread * (Math.abs(dirY) > 0.5 ? 1 : 0.25);
    const oy = y + spread * (Math.abs(dirX) > 0.5 ? 1 : 0.25);
    const len = 14 + intensity * 18;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + dirX * len, oy + dirY * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffortFlushAndSweat(
  ctx: CanvasRenderingContext2D,
  drawH: number,
  flush: number,
  sweat: number,
  time: number
): void {
  if (flush > 0.18) {
    ctx.save();
    ctx.fillStyle = `rgba(242, 78, 62, ${clamp(flush * 0.22, 0, 0.24)})`;
    ctx.beginPath();
    ctx.ellipse(-drawH * 0.045, -drawH * 0.84, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(drawH * 0.045, -drawH * 0.84, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (sweat > 0.32) {
    ctx.save();
    const drops = sweat > 0.72 ? 3 : 2;
    for (let i = 0; i < drops; i++) {
      const cyc = (time * (1.8 + i * 0.45) + i * 0.37) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const sx = side * (drawH * 0.08 + cyc * 14);
      const sy = -drawH * 0.88 + cyc * cyc * 34;
      ctx.globalAlpha = (1 - cyc) * clamp(sweat, 0, 1);
      ctx.fillStyle = '#7DD3FC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPulleyWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 10,
  spinAngle = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spinAngle);
  ctx.fillStyle = '#F24E3E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Rotating spokes so pulley genuinely spins with every rep!
  ctx.strokeStyle = '#991B1B';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWeightStack(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  w: number,
  totalPlates: number,
  liftPx: number,
  selectedIdx: number
): void {
  const plateH = 12;
  const gap = 2.5;
  const stackTop = bottomY - totalPlates * (plateH + gap);

  // Top shock-absorbing rubber cap + chrome guide rods with specular sheen
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(cx - w * 0.32, stackTop - 72, 5.5, bottomY - stackTop + 72);
  ctx.fillRect(cx + w * 0.32 - 5.5, stackTop - 72, 5.5, bottomY - stackTop + 72);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.42, stackTop - 78, w * 0.84, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Floor rubber bumper pad
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(cx - w * 0.56, bottomY - 3, w * 1.12, 5);

  for (let i = 0; i < totalPlates; i++) {
    const isMoving = i >= totalPlates - selectedIdx;
    const py = bottomY - (i + 1) * (plateH + gap) - (isMoving ? liftPx : 0);
    ctx.fillStyle = isMoving ? '#334155' : '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, py, w, plateH, 2.5);
    ctx.fill();
    ctx.stroke();

    // Metallic bevel line
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(cx - w / 2 + 4, py + 2.5, w - 8, 2.5);

    // Subtle kg stencil tick marks
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(cx - w / 2 + 6, py + 6.5, 6, 2);

    // Bright yellow selector pin + lanyard tether on bottom moving plate
    if (i === totalPlates - selectedIdx) {
      ctx.fillStyle = '#F7B801';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 5, py + 3, 22, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#F7B801';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx + 18, py + 9, 4, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
  }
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

  const easedPhase = easeInOutSine(posePhase);
  const driveEnergy = clamp((posePhase - 0.15) * 1.4, 0, 1);
  const cableVib = weightRatio >= 0.55 && posePhase > 0.35 ? Math.sin(time * 68) * weightRatio * 1.4 : 0;

  if (pose === 'cable_push') {
    // --- CABLE TRICEP PUSHDOWN TOWER ---
    const towerX = 112;
    const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
    const liftPx = lerp(0, 62, easedPhase);
    const barY = lerp(-210, -108, easedPhase);
    const pulleySpin = easedPhase * Math.PI * 2.4;

    // Heavy grounded base feet + bolted uprights
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(towerX - 46, -14, 92, 16, 5);
    ctx.roundRect(towerX - 28, -328, 12, 316, 3);
    ctx.roundRect(towerX + 16, -328, 12, 316, 3);
    ctx.fill();
    ctx.stroke();

    drawWeightStack(ctx, towerX, -14, 48, 8, liftPx, selectedPlates);

    // Overhead cantilever boom with diagonal gusset brace
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-10, -334, towerX + 46, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(towerX - 22, -288);
    ctx.lineTo(towerX - 58, -320);
    ctx.stroke();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hero stands with athletic slight forward hinge pushing triceps straight down
    ctx.save();
    ctx.rotate(lerp(0.015, 0.055, easedPhase));
    const sx = state.squashX * (1 + pumpSwell + microWidth + easedPhase * 0.02);
    const sy = state.squashY * breathScaleY * lerp(1, 0.955, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH, sx, sy, 0);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Taut steel cable (micro-vibrates under heavy weight!) + spinning pulleys
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(towerX, -120 - liftPx);
    ctx.lineTo(towerX, -326);
    ctx.lineTo(0, -326);
    ctx.lineTo(cableVib, barY - 2);
    ctx.stroke();
    drawPulleyWheel(ctx, towerX, -326, 10, pulleySpin);
    drawPulleyWheel(ctx, 0, -326, 10, pulleySpin);

    // Chrome V-bar attachment + crimson rubber grips + realistic gripping hands!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, barY + 13);
    ctx.lineTo(0, barY - 2);
    ctx.lineTo(42, barY + 13);
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-42, barY + 13);
    ctx.lineTo(-22, barY + 6);
    ctx.moveTo(22, barY + 6);
    ctx.lineTo(42, barY + 13);
    ctx.stroke();
    drawGripHand(ctx, -30, barY + 9, -0.34, 0.95);
    drawGripHand(ctx, 30, barY + 9, 0.34, 0.95);
    drawPulleyWheel(ctx, 0, barY - 2, 5, -pulleySpin);

    if (easedPhase > 0.65) {
      drawTensionLines(ctx, 0, barY + 24, 0, 1, 3, (easedPhase - 0.65) * 2.5, 'rgba(255,224,102,0.85)');
    }
  } else if (pose === 'pec_fly') {
    // --- PEC DECK / CABLE CHEST FLY MACHINE ---
    const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
    const liftPx = lerp(0, 56, easedPhase);
    const pulleySpin = easedPhase * Math.PI * 2.1;

    // Rear central frame column + weight stack
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-84, -14, 168, 16, 5);
    ctx.roundRect(-36, -304, 72, 16, 5);
    ctx.roundRect(-14, -296, 28, 284, 5);
    ctx.fill();
    ctx.stroke();

    drawWeightStack(ctx, 98, -14, 40, 8, liftPx, selectedPlates);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(74, -296, 48, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Overhead cable routing between central cams and weight stack
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(98, -110 - liftPx);
    ctx.lineTo(98, -288);
    ctx.lineTo(-24, -288);
    ctx.stroke();
    drawPulleyWheel(ctx, 98, -288, 9, pulleySpin);

    // Blue padded backrest & seat with subtle stitched trim highlight
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(-24, -210, 48, 138, 10);
    ctx.roundRect(-38, -86, 76, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-16, -200, 10, 118);

    // Hero centered against the backrest with subtle chest squeeze expansion!
    ctx.save();
    const sx = state.squashX * (1 + pumpSwell + microWidth + easedPhase * 0.032);
    const sy = state.squashY * breathScaleY * lerp(1, 1.015, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.94, sx, sy, -8);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Overhead pivot cams & dual curved swinging iron fly arms with realistic arc & hands!
    const armSpread = lerp(112, 24, easedPhase);
    for (const side of [-1, 1]) {
      const handY = lerp(-158, -166, easedPhase);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 24, -288);
      ctx.quadraticCurveTo(side * (armSpread + 28), -230, side * armSpread, handY);
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Padded forearm grip roller with seam highlight
      ctx.fillStyle = '#F7B801';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(side * armSpread - 9.5, handY - 38, 19, 64, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(side * armSpread - 4, handY - 30, 4, 48);

      // Athlete gripping handles wrapping around each arm!
      drawGripHand(ctx, side * (armSpread - 6), handY + 12, side * 0.1, 0.94);
    }
    drawPulleyWheel(ctx, -24, -288, 8.5, -pulleySpin);
    drawPulleyWheel(ctx, 24, -288, 8.5, pulleySpin);

    if (easedPhase > 0.78) {
      drawSparkle(ctx, 0, -178, 13, '#FFE066');
      drawTensionLines(ctx, 0, -172, 0, -1, 2, (easedPhase - 0.78) * 4, '#FFE066');
    }
  } else if (pose === 'lat_pulldown') {
    // --- WIDE-GRIP LAT PULLDOWN MACHINE ---
    const towerX = -114;
    const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
    const liftPx = lerp(0, 68, easedPhase);
    const barY = lerp(-300, -192, easedPhase);
    const pulleySpin = easedPhase * Math.PI * 2.5;

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(towerX - 42, -14, 84, 16, 5);
    ctx.roundRect(towerX - 24, -334, 12, 322, 3);
    ctx.roundRect(towerX + 12, -334, 12, 322, 3);
    ctx.fill();
    ctx.stroke();

    drawWeightStack(ctx, towerX, -14, 46, 8, liftPx, selectedPlates);

    // Overhead boom + diagonal brace
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(towerX - 30, -340, 162, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(towerX + 20, -290);
    ctx.lineTo(towerX + 56, -326);
    ctx.stroke();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Indigo padded bench seat
    ctx.fillStyle = '#6366F1';
    ctx.beginPath();
    ctx.roundRect(-42, -84, 84, 20, 7);
    ctx.fill();
    ctx.stroke();

    // Hero seated with natural slight lean-back on peak pull!
    ctx.save();
    ctx.rotate(lerp(0.0, -0.09, easedPhase));
    const sx = state.squashX * (1 + pumpSwell + microWidth + easedPhase * 0.025);
    const sy = state.squashY * breathScaleY * lerp(1, 0.955, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.94, sx, sy, -8);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Red foam thigh rollers locking legs down!
    ctx.fillStyle = '#F24E3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-44, -108, 34, 16, 7);
    ctx.roundRect(10, -108, 34, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-38, -105, 22, 4);
    ctx.fillRect(16, -105, 22, 4);

    // Cable + spinning pulley wheels + chrome carabiner clip
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(towerX, -110 - liftPx);
    ctx.lineTo(towerX, -332);
    ctx.lineTo(0, -332);
    ctx.lineTo(cableVib, barY - 4);
    ctx.stroke();
    drawPulleyWheel(ctx, towerX, -332, 9.5, pulleySpin);
    drawPulleyWheel(ctx, 0, -332, 9.5, pulleySpin);

    // Wide bent-end steel lat bar + black knurled grips + athlete hands!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-102, barY + 22);
    ctx.lineTo(-68, barY);
    ctx.lineTo(68, barY);
    ctx.lineTo(102, barY + 22);
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4.8;
    ctx.stroke();
    ctx.strokeStyle = '#1B1F2A';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-100, barY + 20);
    ctx.lineTo(-78, barY + 6);
    ctx.moveTo(78, barY + 6);
    ctx.lineTo(100, barY + 20);
    ctx.stroke();
    drawGripHand(ctx, -84, barY + 10, -0.52, 0.96);
    drawGripHand(ctx, 84, barY + 10, 0.52, 0.96);
  } else if (pose === 'leg_press') {
    // --- 45° INDUSTRIAL LEG PRESS SLED ---
    const slide = lerp(0, 68, easeOutCubic(posePhase));
    const sledX = 56 + slide * 0.72;
    const sledY = -126 - slide * 0.62;

    // Structural frame + rubber stabilizer feet
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-132, -14, 264, 16, 5);
    ctx.roundRect(102, -172, 22, 160, 5);
    ctx.fill();
    ctx.stroke();

    // Twin parallel chrome guide rails with upper bumper stops!
    for (const rOff of [-10, 10]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 + rOff * 0.6, -56 - rOff * 0.4);
      ctx.lineTo(132 + rOff * 0.6, -238 - rOff * 0.4);
      ctx.stroke();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    // Red safety lock handle
    ctx.strokeStyle = '#F24E3E';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, -72);
    ctx.lineTo(easedPhase > 0.2 ? 32 : 4, -96);
    ctx.stroke();

    // Angled teal backrest & seat cushion with grab handles
    ctx.save();
    ctx.translate(-56, -86);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#0D9488';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-62, -14, 118, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-52, -10, 96, 6);
    ctx.restore();

    // Hero braced into the angled seat driving explosively upward
    ctx.save();
    ctx.translate(-34 + easedPhase * 4, -8 - easedPhase * 3);
    ctx.rotate(-0.2 + easedPhase * 0.09);
    const sx = state.squashX * (1 + pumpSwell + microWidth);
    const sy = state.squashY * lerp(0.91, 1.01, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.88, sx, sy, 0);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Sliding diamond-steel footplate with bearing carriage + dynamic bumper plates!
    ctx.save();
    ctx.translate(sledX, sledY);
    ctx.rotate(-0.62);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-24, 10, 48, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-50, -14, 100, 26, 6);
    ctx.fill();
    ctx.stroke();

    // Grip tread stripes
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    for (let tx = -38; tx <= 38; tx += 12) {
      ctx.beginPath();
      ctx.moveTo(tx, -8);
      ctx.lineTo(tx + 4, 6);
      ctx.stroke();
    }

    // Dynamic bumper plates loaded onto the sled horns
    const plateCount = Math.max(1, Math.min(4, 1 + Math.floor(weightRatio * 3.4)));
    const pColors = ['#2E86DE', '#F24E3E', '#16B5A3', '#E5A100'];
    for (let i = 0; i < plateCount; i++) {
      ctx.fillStyle = pColors[i % pColors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-36 + i * 2, -26 - i * 11, 72 - i * 4, 11, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (easedPhase > 0.65) {
      drawTensionLines(ctx, sledX + 26, sledY - 26, 0.72, -0.68, 3, (easedPhase - 0.65) * 2.6, '#FFE066');
    }
  } else if (pose === 'hanging_raise') {
    // --- POWER TOWER / HANGING LEG RAISE & DIP STATION ---
    const liftY = lerp(0, -38, easeOutCubic(posePhase));
    const sway = Math.sin(time * 2.2) * (1 - easedPhase * 0.6) * 0.025;

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-108, -14, 216, 16, 5);
    ctx.roundRect(-84, -334, 16, 322, 5);
    ctx.roundRect(68, -334, 16, 322, 5);
    ctx.fill();
    ctx.stroke();

    // Gusset brackets at base
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-84, -14);
    ctx.lineTo(-106, -14);
    ctx.lineTo(-84, -42);
    ctx.closePath();
    ctx.moveTo(84, -14);
    ctx.lineTo(106, -14);
    ctx.lineTo(84, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Overhead pull-up bar with orange knurled grips
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-104, -338, 208, 14, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.roundRect(-94, -340, 32, 18, 5);
    ctx.roundRect(62, -340, 32, 18, 5);
    ctx.fill();
    ctx.stroke();

    // Contoured lumbar back cushion
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-36, -220, 72, 78, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(-26, -210, 12, 58);

    // Hero suspended with realistic pelvic tuck lift & subtle pendulum sway!
    ctx.save();
    ctx.translate(0, -34 + liftY);
    ctx.rotate(sway);
    const sx = state.squashX * (1 + pumpSwell + microWidth);
    const sy = state.squashY * lerp(1, 0.89, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.9, sx, sy, 0);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Orange forearm dip pads + athlete grip hands!
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-92, -182, 44, 16, 6);
    ctx.roundRect(48, -182, 44, 16, 6);
    ctx.fill();
    ctx.stroke();
    drawGripHand(ctx, -64, -182, 0.05, 0.92);
    drawGripHand(ctx, 64, -182, -0.05, 0.92);

    if (easedPhase > 0.72) {
      drawSparkle(ctx, -46, -186, 11, '#FFE066');
      drawSparkle(ctx, 48, -162, 10, '#FFFDF5');
    }
  } else if (pose === 'bench') {
    // --- BENCH PRESS RACK WITH J-HOOKS, SAFETY ARMS & SPOTTER BARBELL ---
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    // Wide base feet + bench legs
    ctx.beginPath();
    ctx.roundRect(-102, -12, 204, 12, 4);
    ctx.roundRect(-92, -50, 18, 42, 4);
    ctx.roundRect(74, -50, 18, 42, 4);
    ctx.fill();
    ctx.stroke();

    // Twin vertical squat/bench uprights with height pin holes
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-48, -242, 14, 232, 4);
    ctx.roundRect(34, -242, 14, 232, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    for (let hy = -224; hy <= -120; hy += 22) {
      ctx.beginPath();
      ctx.arc(-41, hy, 2.2, 0, Math.PI * 2);
      ctx.arc(41, hy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red J-hooks cradling bar
    ctx.fillStyle = '#F24E3E';
    ctx.beginPath();
    ctx.roundRect(-50, -186, 18, 9, 3);
    ctx.roundRect(32, -186, 18, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Padded blue Olympic bench with vinyl highlight
    ctx.fillStyle = '#2E86DE';
    ctx.beginPath();
    ctx.roundRect(-114, -58, 228, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.fillRect(-102, -54, 204, 6);

    // Hero driving chest up smoothly with press
    ctx.save();
    const sx = state.squashX * (1 + pumpSwell + microWidth + easedPhase * 0.025);
    const sy = state.squashY * breathScaleY * lerp(0.985, 1.02, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.92, sx, sy, -6);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    const barY = lerp(-136, -258, easeOutCubic(posePhase));
    const barAngle = shakeAmount * Math.sin(time * 40) * 0.045;
    drawBarbell(ctx, 0, barY, 146, barAngle, weightRatio);
    // Gripping hands wrapping the knurled barbell!
    drawGripHand(ctx, -56, barY, barAngle, 0.98);
    drawGripHand(ctx, 56, barY, barAngle, 0.98);

    if (easedPhase > 0.68) {
      drawTensionLines(ctx, 0, barY - 22, 0, -1, 3, (easedPhase - 0.68) * 2.8, 'rgba(255,224,102,0.88)');
    }
  } else if (pose === 'abs') {
    // --- CRUNCH BLITZ ON RIBBED GYM MAT ---
    ctx.fillStyle = '#16B5A3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-142, -14, 284, 20, 9);
    ctx.fill();
    ctx.stroke();
    // Rolled mat end cylinder + glossy highlight
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.ellipse(-138, -4, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-124, -10, 248, 5);

    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(lerp(-0.22, 0.16, easeOutCubic(posePhase)));
    const sx = state.squashX * (1 + easedPhase * 0.045 + microWidth + pumpSwell * 0.6);
    const sy = state.squashY * lerp(0.93, 1.03, easedPhase);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH * 0.92, sx, sy, 0);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    if (easedPhase > 0.72) {
      drawSparkle(ctx, -46, -155, 12, '#FFE066');
      drawSparkle(ctx, 48, -140, 10, '#FFFDF5');
      drawTensionLines(ctx, 22, -198, 0.6, -0.8, 2, (easedPhase - 0.72) * 3, '#FFE066');
    }
  } else if (pose === 'treadmill') {
    // --- TURBO TREADMILL SPRINT (detailed deck, rollers & live LED pulse console!) ---
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-120, -8);
    ctx.lineTo(118, -8);
    ctx.lineTo(106, -34);
    ctx.lineTo(-110, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.clip();
    const beltSpeed = lerp(220, 520, weightRatio);
    const beltOffset = (time * beltSpeed) % 34;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    for (let bx = -140; bx < 140; bx += 34) {
      ctx.beginPath();
      ctx.moveTo(bx - beltOffset, -34);
      ctx.lineTo(bx - beltOffset - 12, -8);
      ctx.stroke();
    }
    ctx.restore();

    // Front & rear rotating steel belt rollers
    drawPulleyWheel(ctx, -104, -20, 9.5, -time * 12);
    drawPulleyWheel(ctx, 104, -20, 9.5, -time * 12);

    // Side upright handrail + console arm
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(86, -30);
    ctx.lineTo(112, -164);
    ctx.lineTo(128, -162);
    ctx.lineTo(102, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Chrome handrail bar
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(46, -124);
    ctx.lineTo(104, -142);
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // LED Console with animated heart-rate ECG line!
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(78, -190, 64, 36, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(85, -182, 50, 18);
    ctx.strokeStyle = '#5EEAD4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let ex = 0; ex <= 46; ex += 2) {
      const ph = ((ex * 0.22 + time * 8) % (Math.PI * 2));
      const spike = ph > 2.6 && ph < 3.2 ? -6.5 : ph > 3.2 && ph < 3.6 ? 4 : 0;
      const ey = -173 + spike;
      if (ex === 0) ctx.moveTo(87 + ex, ey);
      else ctx.lineTo(87 + ex, ey);
    }
    ctx.stroke();

    const strideCycle = posePhase * Math.PI * 2;
    const bob = Math.abs(Math.sin(strideCycle)) * 18;
    const tilt = Math.sin(strideCycle) * 0.05 + 0.055;
    ctx.save();
    ctx.translate(-8 + Math.cos(strideCycle) * 4, -26 - bob);
    ctx.rotate(tilt);
    const dims = drawMorphCharacter(
      ctx,
      morph.layers,
      targetH * 0.9,
      state.squashX * (1 + microWidth * 0.6),
      state.squashY,
      0
    );
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Dynamic wind streak speed lines
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const ly = -220 + i * 42;
      const lx = -96 - ((time * (380 + weightRatio * 180) + i * 62) % 96);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 38, ly);
      ctx.stroke();
    }
  } else {
    // --- STANDING / CURLS / SQUAT / FLEX / CELEBRATE / EXHAUSTED / STAGE POSE ---
    const isSquat = pose === 'squat';
    const isCurls = pose === 'curls';
    const isFlex = pose === 'flex' || pose === 'stage_pose';
    const isCeleb = pose === 'celebrate';
    const isTired = pose === 'exhausted';

    // Real Olympic squat rack uprights framing Power Squats!
    if (isSquat) {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(-108, -14, 216, 16, 5);
      ctx.roundRect(-94, -278, 16, 266, 4);
      ctx.roundRect(78, -278, 16, 266, 4);
      ctx.fill();
      ctx.stroke();
      // Safety spotter arms
      ctx.fillStyle = '#F24E3E';
      ctx.beginPath();
      ctx.roundRect(-94, -144, 34, 10, 3);
      ctx.roundRect(60, -144, 34, 10, 3);
      ctx.fill();
      ctx.stroke();
    }

    const squatScaleY = isSquat ? lerp(1, 0.81, easedPhase) : isTired ? 0.94 : 1;
    const squatScaleX = isSquat ? lerp(1, 1.09, easedPhase) : 1;
    const curlLean = isCurls ? -easedPhase * weightRatio * 0.045 : 0;
    const curlBob = isCurls && isShirtless ? -Math.sin(easedPhase * Math.PI) * 5.5 : 0;
    const bounceY = isCeleb ? -Math.abs(Math.sin(time * 9)) * 18 : curlBob;
    const tilt = isTired
      ? Math.sin(time * 4) * 0.036
      : isFlex
      ? Math.sin(time * 3) * 0.02
      : isCurls
      ? curlLean
      : Math.sin(time * 2) * 0.008;

    const curlSwell = isCurls && isShirtless ? easedPhase * 0.032 : 0;
    const totalScaleX =
      state.squashX * breathScaleX * squatScaleX * (1 + pumpSwell + microWidth + curlSwell);
    const totalScaleY = state.squashY * breathScaleY * squatScaleY;

    ctx.save();
    ctx.translate(0, bounceY);
    ctx.rotate(tilt);
    const dims = drawMorphCharacter(ctx, morph.layers, targetH, totalScaleX, totalScaleY, 0);
    drawEffortFlushAndSweat(ctx, dims.h, state.flush, state.sweat, time);
    if (state.muscleGlow) {
      drawMusclePumpGlow(ctx, state.muscleGlow.group, state.muscleGlow.intensity, dims.h, overall);
    }
    drawOverlayAccessories(ctx, morph.primaryKey, dims.h, state);
    ctx.restore();

    // Realistic twin hex dumbbells with knurled handles & gripping hands when curling shirtless!
    if (isCurls && isShirtless) {
      const dbY = lerp(-102, -186, easeOutCubic(posePhase)) + curlBob;
      const handX = lerp(52, 86, overallGrowth);
      for (const side of [-1, 1]) {
        const altPhase = side === 1 ? posePhase : clamp(posePhase * 0.94 + 0.04, 0, 1);
        const sideY = lerp(-102, -186, easeOutCubic(altPhase)) + curlBob;
        ctx.save();
        ctx.translate(side * handX, sideY);
        ctx.rotate(side * lerp(-0.12, 0.28, easeOutCubic(altPhase)));
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-18, -4, 36, 8, 3);
        ctx.fill();
        ctx.stroke();
        const pw = lerp(9, 14, weightRatio);
        const ph = lerp(22, 36, weightRatio);
        ctx.fillStyle = weightRatio >= 0.6 ? '#E5A100' : '#F24E3E';
        ctx.beginPath();
        ctx.roundRect(-20 - pw / 2, -ph / 2, pw, ph, 4);
        ctx.roundRect(20 - pw / 2, -ph / 2, pw, ph, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(-20 - pw / 2 + 2, -ph / 2 + 4, 3, ph - 8);
        ctx.fillRect(20 - pw / 2 + 2, -ph / 2 + 4, 3, ph - 8);
        drawGripHand(ctx, 0, 0, 0, 0.88);
        ctx.restore();
      }
      if (easedPhase > 0.72) {
        drawSparkle(ctx, -handX, dbY - 22, 9, '#FFE066');
        drawSparkle(ctx, handX, dbY - 22, 9, '#FFE066');
      }
    }

    // Loaded Olympic barbell with padded collar & gripping hands for Power Squats!
    if (isSquat) {
      const barY = lerp(-236, -184, easeOutCubic(posePhase)) + breath * 1.5;
      const barAng = shakeAmount * Math.sin(time * 38) * 0.04;
      drawBarbell(ctx, 0, barY, 150, barAng, weightRatio);
      // Black foam neck pad centered on shoulders
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-22, barY - 6, 44, 12, 5);
      ctx.fill();
      ctx.stroke();
      drawGripHand(ctx, -62, barY, barAng, 0.96);
      drawGripHand(ctx, 62, barY, barAng, 0.96);
      if (driveEnergy > 0.6) {
        drawTensionLines(ctx, 0, barY - 20, 0, -1, 3, driveEnergy * 0.85, '#FFE066');
      }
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
