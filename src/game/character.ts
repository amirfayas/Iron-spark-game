import { PHYSIQUE_STAGES } from './data';
import {
  BodyMetrics,
  clamp,
  drawHand,
  drawHeroHead,
  drawIKArm,
  drawIKLeg,
  drawSeatedFrontLegs,
  drawTorso,
  easeInOutSine,
  easeOutCubic,
  getBodyMetrics,
  INK,
  lerp,
  Vec2,
} from './rig';
import { CharacterRenderState, MuscleStats } from './types';

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color = '#FFF8C9'
): void {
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

function drawTensionLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  count: number,
  intensity: number,
  color = 'rgba(255, 224, 102, 0.9)'
): void {
  if (intensity <= 0.05) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.8;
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

function drawSteelBeam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 4,
  withHoles = false,
  baseColor = '#334155'
): void {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#475569');
  g.addColorStop(0.28, baseColor);
  g.addColorStop(0.82, '#1E293B');
  g.addColorStop(1, '#0F172A');
  ctx.save();
  ctx.fillStyle = g;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();

  // Machined metallic specular edge along left face
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 2.5, y + 3, Math.max(2, w * 0.16), Math.max(2, h - 6));

  if (withHoles && h > 44) {
    ctx.fillStyle = '#0B1120';
    for (let hy = y + 14; hy < y + h - 12; hy += 18) {
      ctx.beginPath();
      ctx.arc(x + w / 2, hy, Math.min(2.6, w * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawVinylPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 8,
  color = '#2563EB'
): void {
  ctx.save();
  // Dark steel mounting plate backing underneath
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 4, w - 4, h, r);
  ctx.fill();
  ctx.stroke();

  // Cushioned leatherette gradient
  const pg = ctx.createLinearGradient(x, y, x, y + h);
  pg.addColorStop(0, '#FFFFFF');
  pg.addColorStop(0.18, color);
  pg.addColorStop(0.84, color);
  pg.addColorStop(1, '#0F172A');
  ctx.fillStyle = pg;
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Glossy vinyl top sheen
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 3, Math.max(4, w - 12), Math.max(3, h * 0.28), 3);
  ctx.fill();

  // Subtle stitched seam line
  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, Math.max(4, w - 8), Math.max(4, h - 8), Math.max(2, r - 3));
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp outer ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function drawBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 2.6): void {
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawPulleyWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 11,
  spinAngle = 0
): void {
  ctx.save();
  ctx.translate(x, y);

  // Outer machined cable groove flange
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spinning anodized wheel core
  ctx.save();
  ctx.rotate(spinAngle);
  const wg = ctx.createRadialGradient(-2, -2, 1, 0, 0, r);
  wg.addColorStop(0, '#F87171');
  wg.addColorStop(0.7, '#DC2626');
  wg.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Weight-relief cutout spokes
  ctx.strokeStyle = '#450A0A';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
    ctx.lineTo(Math.cos(a) * (r - 2.5), Math.sin(a) * (r - 2.5));
    ctx.stroke();
  }
  ctx.restore();

  // Steel axle bolt
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, r * 0.32), 0, Math.PI * 2);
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
  const plateH = 11.5;
  const gap = 2.5;
  const stackTop = bottomY - totalPlates * (plateH + gap);

  // Twin chrome guide rods + top shock absorber bushings
  for (const rodOff of [-w * 0.32, w * 0.32 - 5.5]) {
    const rg = ctx.createLinearGradient(cx + rodOff, 0, cx + rodOff + 5.5, 0);
    rg.addColorStop(0, '#94A3B8');
    rg.addColorStop(0.45, '#F8FAFC');
    rg.addColorStop(1, '#475569');
    ctx.fillStyle = rg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(cx + rodOff, stackTop - 76, 5.5, bottomY - stackTop + 76);
    ctx.strokeRect(cx + rodOff, stackTop - 76, 5.5, bottomY - stackTop + 76);
  }
  // Center selector shaft
  ctx.fillStyle = '#64748B';
  ctx.fillRect(cx - 2.2, stackTop - 76, 4.4, bottomY - stackTop + 70);

  // Rubber top header cap + floor bumper pad
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.48, stackTop - 84, w * 0.96, 8, 3);
  ctx.roundRect(cx - w * 0.56, bottomY - 4, w * 1.12, 6, 2);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < totalPlates; i++) {
    const isMoving = i >= totalPlates - selectedIdx;
    const py = bottomY - (i + 1) * (plateH + gap) - (isMoving ? liftPx : 0);
    const pg = ctx.createLinearGradient(cx - w / 2, py, cx - w / 2, py + plateH);
    pg.addColorStop(0, isMoving ? '#475569' : '#64748B');
    pg.addColorStop(0.45, isMoving ? '#1E293B' : '#334155');
    pg.addColorStop(1, '#0F172A');
    ctx.fillStyle = pg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, py, w, plateH, 2.5);
    ctx.fill();
    ctx.stroke();

    // Specular chamfer edge + tiny white KG label strip
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(cx - w / 2 + 4, py + 2, w - 8, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(cx - w / 2 + 5, py + 5.5, 7, 2.5);

    // Pin hole on each plate
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(cx, py + plateH / 2, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Yellow magnetic selector pin + hanging lanyard curl!
    if (i === totalPlates - selectedIdx) {
      ctx.fillStyle = '#F7B801';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(cx - 5, py + 3, 24, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
      // Coiled lanyard tether
      ctx.strokeStyle = '#F7B801';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + 18, py + 6);
      ctx.quadraticCurveTo(cx + 28, py + 14, cx + 22, py + 26);
      ctx.stroke();
    }
  }
}

function drawBarbellFront(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfLen: number,
  angle: number,
  weightRatio: number,
  whip = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const bend = weightRatio * 5.8 + whip * 9;
  // Steel bar ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-halfLen, bend);
  ctx.quadraticCurveTo(0, -bend * 0.28, halfLen, bend);
  ctx.stroke();

  // Chrome metallic shaft
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Knurled grip hatching zones
  ctx.strokeStyle = 'rgba(30,41,59,0.55)';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([2, 2.5]);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 24, bend * 0.02);
    ctx.lineTo(s * 76, bend * 0.28);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const plateCount = Math.max(1, Math.min(4, 1 + Math.floor(weightRatio * 3.2)));
  const colors = ['#2563EB', '#DC2626', '#0D9488', '#D97706'];

  for (const side of [-1, 1]) {
    // Inner Olympic sleeve flange collar
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(side * (halfLen - 28 - (plateCount - 1) * 12) - 4, bend - 12, 8, 24, 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < plateCount; i++) {
      const h = lerp(38, 76, Math.min(1, weightRatio + (plateCount - i) * 0.08)) - i * 8;
      const w = 13.5;
      const px = side * (halfLen - 16 - i * 12.5);
      const py = bend * (1 - i * 0.14);
      ctx.fillStyle = colors[(plateCount - 1 - i) % colors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(px - w / 2, py - h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();
      // Beveled rubber lip & sheen
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(px - 3.5, py - h * 0.38, 3.2, h * 0.76);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + 2, py - h * 0.44, 2.5, h * 0.88);
    }

    // Gold locking Olympic collar clamp
    ctx.fillStyle = '#F7B801';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(side * (halfLen - 1) - 5, bend - 10, 10, 20, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBarbellSide(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  weightRatio: number
): void {
  const plateCount = Math.max(1, Math.min(3, 1 + Math.floor(weightRatio * 2.5)));
  const outerR = lerp(24, 45, weightRatio);
  const colors = ['#2563EB', '#DC2626', '#D97706'];

  ctx.save();
  ctx.translate(x, y);
  for (let i = plateCount - 1; i >= 0; i--) {
    const r = outerR - i * 5.5;
    const pg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
    pg.addColorStop(0, colors[i % colors.length]);
    pg.addColorStop(0.76, colors[i % colors.length]);
    pg.addColorStop(1, '#0F172A');
    ctx.fillStyle = pg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Raised bumper rim recess ring
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 6.5, -Math.PI * 0.85, -Math.PI * 0.2);
    ctx.stroke();

    // Inner matte weight plate hub
    if (i === plateCount - 1 || i === 0) {
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Brushed chrome Olympic sleeve end + collar pin
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHexDumbbell(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  angle: number,
  weightRatio: number
): void {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(angle);
  const pw = lerp(9.5, 15, weightRatio);
  const ph = lerp(22, 37, weightRatio);

  // Knurled ergonomic chrome handle
  const hg = ctx.createLinearGradient(0, -4.5, 0, 4.5);
  hg.addColorStop(0, '#F8FAFC');
  hg.addColorStop(0.55, '#94A3B8');
  hg.addColorStop(1, '#475569');
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-18, -4.2, 36, 8.4, 3);
  ctx.fill();
  ctx.stroke();

  // TRUE faceted hexagonal rubber heads!
  const capCol = weightRatio >= 0.68 ? '#D97706' : weightRatio >= 0.35 ? '#2563EB' : '#DC2626';
  for (const s of [-1, 1]) {
    const cx = s * 19.5;
    const hw = pw / 2 + 1.5;
    const hh = ph / 2;
    const bev = 4;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - hw + bev, -hh);
    ctx.lineTo(cx + hw - bev, -hh);
    ctx.lineTo(cx + hw, -hh + bev * 1.4);
    ctx.lineTo(cx + hw, hh - bev * 1.4);
    ctx.lineTo(cx + hw - bev, hh);
    ctx.lineTo(cx - hw + bev, hh);
    ctx.lineTo(cx - hw, hh - bev * 1.4);
    ctx.lineTo(cx - hw, -hh + bev * 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent rubber end band
    ctx.fillStyle = capCol;
    ctx.fillRect(cx - hw + 2.5, -hh + 6, (hw - 2.5) * 2, ph - 12);
    // Top specular facet sheen
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx - hw + 3, -hh + 2.5, (hw - 3) * 2, 4);
  }
  ctx.restore();
}

function drawMusclePumpGlow(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  intensity: number,
  radius = 34
): void {
  if (intensity <= 0.03) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, radius);
  grad.addColorStop(0, `rgba(255, 206, 72, ${0.42 * intensity})`);
  grad.addColorStop(0.6, `rgba(242, 92, 54, ${0.2 * intensity})`);
  grad.addColorStop(1, 'rgba(242, 92, 54, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPumpHighlight(
  ctx: CanvasRenderingContext2D,
  group: keyof MuscleStats | undefined,
  intensity: number,
  anchors: { chest: Vec2; lArm: Vec2; rArm: Vec2; core: Vec2; legs: Vec2 }
): void {
  if (!group || intensity <= 0.04) return;
  if (group === 'arms') {
    drawMusclePumpGlow(ctx, anchors.lArm, intensity, 28);
    drawMusclePumpGlow(ctx, anchors.rArm, intensity, 28);
  } else if (group === 'chest') {
    drawMusclePumpGlow(ctx, anchors.chest, intensity, 40);
  } else if (group === 'core') {
    drawMusclePumpGlow(ctx, anchors.core, intensity, 34);
  } else if (group === 'legs') {
    drawMusclePumpGlow(ctx, anchors.legs, intensity, 40);
  }
}

function drawBenchPress(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, shakeAmount, time } = state;
  const press = easeOutCubic(phase);

  // Commercial heavy-duty steel Olympic bench frame with bolted flange feet
  drawSteelBeam(ctx, -132, -13, 248, 13, 4);
  drawSteelBeam(ctx, -104, -64, 18, 52, 3);
  drawSteelBeam(ctx, 60, -64, 18, 52, 3);
  drawSteelBeam(ctx, -104, -214, 18, 198, 4, true);

  // Welded angle support brace & bolts
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-88, -116);
  ctx.lineTo(-42, -70);
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  drawBolt(ctx, -95, -56);
  drawBolt(ctx, 69, -56);
  drawBolt(ctx, -95, -18);

  // Heavy steel J-hooks with red UHMW liner
  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-110, -162, 30, 10, 3);
  ctx.fill();
  ctx.stroke();

  // Stitched commercial blue vinyl flat bench pad
  drawVinylPad(ctx, -134, -78, 222, 22, 8, '#2563EB');

  // Natural athletic bench biomechanics: arched lower back, feet planted driving leg drive!
  const hip: Vec2 = { x: 18, y: -86 };
  const neckBase: Vec2 = { x: -68 - lerp(0, 3, press), y: -87 - press * 2.5 };
  const footFront: Vec2 = { x: 92, y: -11 };
  const footBack: Vec2 = { x: 76, y: -13 };

  // Realistic J-curve bench press bar path: touches low chest, locks out directly above shoulder joint!
  const barShake = shakeAmount * Math.sin(time * 48) * 3.0;
  const barPos: Vec2 = {
    x: lerp(-46, -64, press) + barShake,
    y: lerp(-112, -190, press),
  };

  // Back leg & back arm
  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, footBack, m, -1, 1, 0, false, 1.02);
  drawIKArm(
    ctx,
    { x: neckBase.x + 8, y: neckBase.y - 4 },
    { x: barPos.x + 4, y: barPos.y - 2 },
    m,
    1,
    'grip',
    -Math.PI / 2,
    hasWrap,
    false
  );

  // Torso resting flush on bench pad with chest expansion on press
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', press);
  // Head resting on bench pad tilted slightly toward barbell
  drawHeroHead(
    ctx,
    { x: neckBase.x - 24, y: neckBase.y - 12 },
    -Math.PI / 2 + 0.14,
    m,
    state,
    'side'
  );

  // Front leg firmly planted driving leg drive
  drawIKLeg(ctx, hip, footFront, m, -1, 1, 0, true, 1.02);

  // Heavy Olympic barbell pressed straight above chest!
  drawBarbellSide(ctx, barPos.x, barPos.y, weightRatio);

  // Front arm physically gripping the bar
  const fArm = drawIKArm(
    ctx,
    { x: neckBase.x + 12, y: neckBase.y - 2 },
    barPos,
    m,
    1,
    'grip',
    -Math.PI / 2,
    hasWrap,
    true
  );

  // Subtle bar path sheen / power lines at lockout
  if (press > 0.72) {
    drawTensionLines(ctx, barPos.x, barPos.y - 28, 0, -1, 3, (press - 0.72) * 3.2);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: fArm.mid,
    rArm: fArm.mid,
    core: { x: lerp(hip.x, neckBase.x, 0.45), y: hip.y - 6 },
    legs: { x: 56, y: -48 },
  });
}

function drawSquat(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, shakeAmount, time } = state;
  const depth = easeInOutSine(phase);

  // Commercial bolted Olympic Power Rack with height holes, pull-up bar & spare plate pegs!
  drawSteelBeam(ctx, -134, -13, 268, 14, 5);
  drawSteelBeam(ctx, -114, -296, 20, 286, 4, true);
  drawSteelBeam(ctx, 94, -296, 20, 286, 4, true);
  drawSteelBeam(ctx, -120, -302, 240, 15, 4);

  // Rear spare bumper plates mounted on side storage pegs
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(s === -1 ? -136 : 114, -96, 22, 54, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s === -1 ? '#DC2626' : '#2563EB';
    ctx.beginPath();
    ctx.roundRect(s === -1 ? -130 : 118, -86, 12, 34, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Heavy safety spotter arms with red UHMW strip
  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-98, -142, 38, 10, 3);
  ctx.roundRect(60, -142, 38, 10, 3);
  ctx.fill();
  ctx.stroke();
  drawBolt(ctx, -104, -294);
  drawBolt(ctx, 104, -294);
  drawBolt(ctx, -104, -20);
  drawBolt(ctx, 104, -20);

  // Squat biomechanics: deeper powerful hip drop, natural athletic stance!
  const hipY = lerp(-132, -70, depth);
  const hip: Vec2 = { x: 0, y: hipY };
  const neckY = hipY - m.torsoLen * lerp(1.0, 0.85, depth);
  const neckBase: Vec2 = { x: 0, y: neckY };
  const footSpread = lerp(30, 42, m.legsG * 0.4 + 0.3);

  // Both legs flex outward realistically with 2-bone Leg IK (left=+1 left, right=-1 right)!
  const lLeg = drawIKLeg(ctx, { x: -m.hipHalfW * 0.56, y: hipY }, { x: -footSpread, y: -11 }, m, 1, -1, 0, true);
  const rLeg = drawIKLeg(ctx, { x: m.hipHalfW * 0.56, y: hipY }, { x: footSpread, y: -11 }, m, -1, 1, 0, true);

  // Torso
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', 0.25);

  // Bar rests across upper traps/shoulders behind neck
  const barY = neckBase.y + 8;
  const barAng = shakeAmount * Math.sin(time * 42) * 0.04;
  const gripX = clamp(m.shoulderHalfW + 26, 52, 82);

  drawBarbellFront(ctx, 0, barY, 152, barAng, weightRatio, shakeAmount * Math.sin(time * 32) * 0.35);

  // Black padded neck cushion centered on traps
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-22, barY - 6, 44, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Head focused forward!
  drawHeroHead(ctx, anchors.headCenter, 0, m, state, 'front');

  // BOTH hands locked firmly onto the barbell with elbows naturally tucked downward!
  const lArm = drawIKArm(ctx, anchors.leftShoulder, { x: -gripX, y: barY }, m, -1, 'grip', barAng, hasWrap, true);
  const rArm = drawIKArm(ctx, anchors.rightShoulder, { x: gripX, y: barY }, m, 1, 'grip', barAng, hasWrap, true);

  if (depth < 0.25 && phase > 0.05) {
    drawTensionLines(ctx, 0, barY - 22, 0, -1, 3, (0.25 - depth) * 3.5);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: lArm.mid,
    rArm: rArm.mid,
    core: { x: 0, y: lerp(hipY, neckY, 0.4) },
    legs: { x: 0, y: (lLeg.mid.y + rLeg.mid.y) * 0.5 },
  });
}

function drawCurls(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, time } = state;
  // Slightly staggered natural human curl timing
  const rP = easeOutCubic(phase);
  const lP = easeOutCubic(clamp(phase * 0.94 + Math.sin(time * 2) * 0.03, 0, 1));
  const lean = -Math.max(rP, lP) * weightRatio * 0.05;

  const hip: Vec2 = { x: 0, y: -124 };
  const neckBase: Vec2 = { x: Math.sin(lean) * 14, y: -124 - m.torsoLen * Math.cos(lean) };

  // Solid athletic stance (knees slightly outward, never crossed!)
  const lLeg = drawIKLeg(ctx, { x: -m.hipHalfW * 0.55, y: hip.y }, { x: -28, y: -11 }, m, 1, -1, 0, true);
  const rLeg = drawIKLeg(ctx, { x: m.hipHalfW * 0.55, y: hip.y }, { x: 28, y: -11 }, m, -1, 1, 0, true);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', 0.1);
  drawHeroHead(ctx, anchors.headCenter, lean * 0.6, m, state, 'front');

  // True semicircular curl trajectory from straight down by thighs up to shoulders!
  const lSh = anchors.leftShoulder;
  const rSh = anchors.rightShoulder;
  const lHand: Vec2 = {
    x: lSh.x - lerp(22, 6, lP),
    y: lSh.y + lerp(84, 14, lP),
  };
  const rHand: Vec2 = {
    x: rSh.x + lerp(22, 6, rP),
    y: rSh.y + lerp(84, 14, rP),
  };

  // Elbows pinned naturally at ribs curling dumbbells upward toward shoulders!
  const lArm = drawIKArm(ctx, lSh, lHand, m, -1, 'grip', lerp(0, -0.35, lP), hasWrap, true);
  const rArm = drawIKArm(ctx, rSh, rHand, m, 1, 'grip', lerp(0, 0.35, rP), hasWrap, true);

  drawHexDumbbell(ctx, lArm.end, lerp(-0.08, 0.25, lP), weightRatio);
  drawHexDumbbell(ctx, rArm.end, lerp(0.08, -0.25, rP), weightRatio);
  // Re-stamp knuckles on top of handle bar for crisp physical grip!
  drawHand(ctx, lArm.end, lerp(-0.08, 0.25, lP), m, 'grip', hasWrap);
  drawHand(ctx, rArm.end, lerp(0.08, -0.25, rP), m, 'grip', hasWrap);

  if (Math.max(rP, lP) > 0.78) {
    drawSparkle(ctx, lArm.end.x - 16, lArm.end.y - 24, 9, '#FFE066');
    drawSparkle(ctx, rArm.end.x + 16, rArm.end.y - 24, 9, '#FFE066');
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: lerpVec(lSh, lArm.mid, 0.6),
    rArm: lerpVec(rSh, rArm.mid, 0.6),
    core: { x: 0, y: -158 },
    legs: { x: 0, y: (lLeg.mid.y + rLeg.mid.y) * 0.5 },
  });
}

function lerpVec(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function drawCablePushdown(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, time } = state;
  const push = easeInOutSine(phase);
  const towerX = 112;
  const liftPx = lerp(0, 68, push);
  const pulleySpin = push * Math.PI * 2.6;
  const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
  const vib = weightRatio >= 0.5 && push > 0.25 ? Math.sin(time * 70) * weightRatio * 1.6 : 0;

  // Heavy gusseted commercial cable stack tower
  drawSteelBeam(ctx, towerX - 46, -15, 96, 16, 5);
  drawSteelBeam(ctx, towerX - 26, -322, 14, 309, 3, true);
  drawSteelBeam(ctx, towerX + 16, -322, 14, 309, 3, true);
  drawWeightStack(ctx, towerX + 2, -15, 46, 8, liftPx, selectedPlates);

  // Overhead cantilever boom with welded angle brace
  drawSteelBeam(ctx, 2, -326, towerX + 42, 16, 5);
  drawBolt(ctx, towerX - 19, -318);
  drawBolt(ctx, towerX + 23, -318);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(towerX - 18, -278);
  ctx.lineTo(towerX - 54, -310);
  ctx.stroke();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Hand target swings cleanly down from upper chest to full tricep lockout!
  const handlePos: Vec2 = {
    x: lerp(22, 16, push),
    y: lerp(-182, -104, push),
  };

  // Hero standing facing tower with slight forward lean
  const hip: Vec2 = { x: -48, y: -120 };
  const neckBase: Vec2 = { x: -34 + push * 4, y: -120 - m.torsoLen * 0.96 };

  // Staggered athletic stance (knees softly forward)
  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, { x: -64, y: -12 }, m, -1, 1, 0, false);
  drawIKArm(
    ctx,
    { x: neckBase.x + 2, y: neckBase.y + 8 },
    { x: handlePos.x + 3, y: handlePos.y - 2 },
    m,
    1,
    'grip',
    0.2,
    hasWrap,
    false
  );

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', 0.2);
  drawHeroHead(ctx, { x: neckBase.x + 4, y: neckBase.y - 24 }, 0.14, m, state, 'side');
  drawIKLeg(ctx, hip, { x: -24, y: -11 }, m, -1, 1, 0, true);

  // Taut vibrating cable + spinning pulleys
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(towerX + 2, -110 - liftPx);
  ctx.lineTo(towerX + 2, -316);
  ctx.lineTo(handlePos.x, -316);
  ctx.lineTo(handlePos.x + vib, handlePos.y - 12);
  ctx.stroke();
  drawPulleyWheel(ctx, towerX + 2, -316, 10, pulleySpin);
  drawPulleyWheel(ctx, handlePos.x, -316, 10, pulleySpin);

  // V-Bar chrome attachment + red grip handle
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(handlePos.x, handlePos.y - 12);
  ctx.lineTo(handlePos.x, handlePos.y + 3);
  ctx.stroke();
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 6;
  ctx.stroke();

  const fArm = drawIKArm(
    ctx,
    { x: neckBase.x + 2, y: neckBase.y + 10 },
    handlePos,
    m,
    1,
    'grip',
    0.25,
    hasWrap,
    true
  );

  if (push > 0.72) {
    drawTensionLines(ctx, handlePos.x, handlePos.y + 18, 0, 1, 3, (push - 0.72) * 3);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: fArm.mid,
    rArm: fArm.mid,
    core: { x: -40, y: -154 },
    legs: { x: -42, y: -64 },
  });
}

function drawPecFly(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio } = state;
  const squeeze = easeInOutSine(phase);
  const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
  const liftPx = lerp(0, 60, squeeze);
  const pulleySpin = squeeze * Math.PI * 2.2;

  // Commercial Pec Deck steel frame & stitched blue vinyl upholstery
  drawSteelBeam(ctx, -90, -15, 180, 16, 5);
  drawSteelBeam(ctx, -38, -298, 76, 17, 5);
  drawSteelBeam(ctx, -16, -288, 32, 276, 5, true);
  drawWeightStack(ctx, 114, -15, 42, 8, liftPx, selectedPlates);
  drawSteelBeam(ctx, 84, -290, 58, 14, 4);
  drawBolt(ctx, 0, -289);
  drawBolt(ctx, -64, -8);
  drawBolt(ctx, 64, -8);

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(114, -110 - liftPx);
  ctx.lineTo(114, -280);
  ctx.lineTo(-24, -280);
  ctx.stroke();
  drawPulleyWheel(ctx, 114, -280, 9.5, pulleySpin);

  // Plush stitched backrest & adjustable seat
  drawVinylPad(ctx, -26, -210, 52, 126, 10, '#0284C7');
  drawVinylPad(ctx, -46, -96, 92, 24, 8, '#0284C7');

  // Seated hero
  const hip: Vec2 = { x: 0, y: -96 };
  const neckBase: Vec2 = { x: 0, y: -96 - m.torsoLen * 0.96 };

  // Natural foreshortened seated legs (knees straight forward apart, zero X crossing!)
  const seated = drawSeatedFrontLegs(ctx, hip.y + 4, m, 24, -11);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', squeeze);
  drawHeroHead(ctx, anchors.headCenter, 0, m, state, 'front');

  // Dual curved iron fly arms swinging inward!
  const spreadX = lerp(88, Math.max(26, m.shoulderHalfW * 0.88), squeeze);
  const handY = lerp(-166, -172, squeeze);
  for (const side of [-1, 1]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 24, -280);
    ctx.quadraticCurveTo(side * (spreadX + 24), -226, side * spreadX, handY);
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4.4;
    ctx.stroke();

    ctx.fillStyle = '#F7B801';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(side * spreadX - 8.5, handY - 32, 17, 52, 8);
    ctx.fill();
    ctx.stroke();
  }
  drawPulleyWheel(ctx, -24, -280, 8.5, -pulleySpin);
  drawPulleyWheel(ctx, 24, -280, 8.5, pulleySpin);

  // Natural pec-deck elbows slightly bent downward/outward — gripping upright yellow handles!
  const lHand: Vec2 = { x: -spreadX, y: handY + 4 };
  const rHand: Vec2 = { x: spreadX, y: handY + 4 };
  const lBend: 1 | -1 = lHand.x <= anchors.leftShoulder.x ? -1 : 1;
  const rBend: 1 | -1 = rHand.x >= anchors.rightShoulder.x ? 1 : -1;
  const lArm = drawIKArm(ctx, anchors.leftShoulder, lHand, m, lBend, 'grip', 0, hasWrap, true);
  const rArm = drawIKArm(ctx, anchors.rightShoulder, rHand, m, rBend, 'grip', 0, hasWrap, true);

  if (squeeze > 0.78) {
    drawSparkle(ctx, 0, -172, 13, '#FFE066');
    drawTensionLines(ctx, 0, -170, 0, -1, 2, (squeeze - 0.78) * 4);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: lArm.mid,
    rArm: rArm.mid,
    core: { x: 0, y: -130 },
    legs: { x: 0, y: (seated.leftKnee.y + seated.rightKnee.y) * 0.5 },
  });
}

function drawDumbbellBench(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, shakeAmount, time } = state;
  const press = easeOutCubic(phase);

  // Commercial heavy-duty flat dumbbell bench
  drawSteelBeam(ctx, -126, -13, 228, 13, 4);
  drawSteelBeam(ctx, -98, -64, 18, 52, 3);
  drawSteelBeam(ctx, 58, -64, 18, 52, 3);
  drawBolt(ctx, -89, -54);
  drawBolt(ctx, 67, -54);
  drawVinylPad(ctx, -134, -78, 222, 22, 8, '#2563EB');

  // Hero lying solidly on bench pressing twin faceted hex dumbbells overhead!
  const hip: Vec2 = { x: 18, y: -86 };
  const neckBase: Vec2 = { x: -68, y: -87 - press * 2.5 };
  const footFront: Vec2 = { x: 92, y: -11 };
  const footBack: Vec2 = { x: 76, y: -13 };

  const vib = shakeAmount * Math.sin(time * 46) * 2.6;
  const backHand: Vec2 = { x: -62 + lerp(10, -2, press) + vib, y: lerp(-108, -182, press) };
  const frontHand: Vec2 = { x: -56 + lerp(-4, -2, press) - vib, y: lerp(-104, -176, press) };

  // Back leg & back arm with dumbbell behind torso
  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, footBack, m, -1, 1, 0, false, 1.02);
  drawIKArm(ctx, { x: neckBase.x + 8, y: neckBase.y - 4 }, backHand, m, 1, 'grip', -Math.PI / 2, hasWrap, false);
  drawHexDumbbell(ctx, backHand, lerp(-0.18, 0.08, press), weightRatio);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', press);
  drawHeroHead(ctx, { x: neckBase.x - 24, y: neckBase.y - 12 }, -Math.PI / 2 + 0.14, m, state, 'side');

  // Front leg anchored on floor
  drawIKLeg(ctx, hip, footFront, m, -1, 1, 0, true, 1.02);

  // Front arm pressing front dumbbell cleanly upward!
  const fArm = drawIKArm(ctx, { x: neckBase.x + 12, y: neckBase.y - 2 }, frontHand, m, 1, 'grip', -Math.PI / 2, hasWrap, true);
  drawHexDumbbell(ctx, fArm.end, lerp(0.14, -0.06, press), weightRatio);
  drawHand(ctx, fArm.end, -Math.PI / 2, m, 'grip', hasWrap);

  if (press > 0.72) {
    drawSparkle(ctx, frontHand.x, frontHand.y - 24, 10, '#FFE066');
    drawTensionLines(ctx, frontHand.x, frontHand.y - 28, 0, -1, 3, (press - 0.72) * 3);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: fArm.mid,
    rArm: fArm.mid,
    core: { x: lerp(hip.x, neckBase.x, 0.45), y: hip.y - 6 },
    legs: { x: 56, y: -48 },
  });
}

function drawOverheadPress(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, shakeAmount, time } = state;
  const press = easeOutCubic(phase);

  // Braced standing athletic stance with head-through lockout!
  const hip: Vec2 = { x: 0, y: -132 };
  const lean = lerp(0.04, -0.03, press);
  const neckBase: Vec2 = { x: Math.sin(lean) * 16, y: -132 - m.torsoLen * Math.cos(lean) };

  const lLeg = drawIKLeg(ctx, { x: -m.hipHalfW * 0.58, y: hip.y }, { x: -32, y: -11 }, m, 1, -1, 0, true);
  const rLeg = drawIKLeg(ctx, { x: m.hipHalfW * 0.58, y: hip.y }, { x: 32, y: -11 }, m, -1, 1, 0, true);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', 0.4 + press * 0.5);
  // Realistic head tilt clears barbell path mid-press then locks through at top!
  const headTilt = press > 0.25 && press < 0.72 ? -0.1 : -press * 0.04;
  drawHeroHead(ctx, anchors.headCenter, headTilt, m, state, 'front');

  // Olympic barbell driven cleanly from collarbone UP to straight overhead lockout!
  const barY = lerp(neckBase.y + 8, neckBase.y - 86, press);
  const barAng = shakeAmount * Math.sin(time * 42) * 0.04;
  const gripX = clamp(m.shoulderHalfW + 18, 46, 68);

  const lArm = drawIKArm(ctx, anchors.leftShoulder, { x: -gripX, y: barY }, m, -1, 'grip', barAng, hasWrap, true, 1.04);
  const rArm = drawIKArm(ctx, anchors.rightShoulder, { x: gripX, y: barY }, m, 1, 'grip', barAng, hasWrap, true, 1.04);

  drawBarbellFront(ctx, 0, barY, 148, barAng, weightRatio, shakeAmount * Math.sin(time * 34) * 0.3);
  // Knuckles clasped tightly over barbell shaft
  drawHand(ctx, lArm.end, barAng, m, 'grip', hasWrap);
  drawHand(ctx, rArm.end, barAng, m, 'grip', hasWrap);

  if (press > 0.74) {
    drawTensionLines(ctx, 0, barY - 26, 0, -1, 3, (press - 0.74) * 3.4);
    drawSparkle(ctx, -gripX - 24, barY - 12, 9, '#FFE066');
    drawSparkle(ctx, gripX + 24, barY - 12, 9, '#FFE066');
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: anchors.leftShoulder,
    rArm: anchors.rightShoulder,
    core: { x: 0, y: -158 },
    legs: { x: 0, y: (lLeg.mid.y + rLeg.mid.y) * 0.5 },
  });
}

function drawLegExtension(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio } = state;
  const kick = easeOutCubic(phase);
  const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
  const liftPx = lerp(0, 62, kick);
  const pulleySpin = kick * Math.PI * 2.1;

  // Rear commercial weight stack tower (LEFT side)
  const towerX = -114;
  drawSteelBeam(ctx, towerX - 44, -15, 198, 16, 5);
  drawSteelBeam(ctx, towerX - 22, -244, 14, 232, 3, true);
  drawSteelBeam(ctx, towerX + 14, -244, 14, 232, 3, true);
  drawWeightStack(ctx, towerX + 3, -15, 42, 8, liftPx, selectedPlates);

  // Heavy angled seat pedestal + plush teal vinyl cushions
  drawSteelBeam(ctx, -26, -86, 32, 74, 4, true);
  drawVinylPad(ctx, -46, -106, 94, 24, 8, '#14B8A6');
  ctx.save();
  ctx.translate(-44, -104);
  ctx.rotate(-0.2);
  drawVinylPad(ctx, -18, -98, 24, 104, 8, '#14B8A6');
  ctx.restore();
  drawBolt(ctx, -10, -88);
  drawBolt(ctx, -10, -24);

  // Taut cable from weight stack to knee pivot cam
  const pivot: Vec2 = { x: 46, y: -96 };
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(towerX + 3, -110 - liftPx);
  ctx.lineTo(towerX + 3, -234);
  ctx.lineTo(pivot.x - 10, -118);
  ctx.lineTo(pivot.x, pivot.y);
  ctx.stroke();
  drawPulleyWheel(ctx, towerX + 3, -234, 9, pulleySpin);
  drawPulleyWheel(ctx, pivot.x, pivot.y, 11, -pulleySpin);

  // Athlete seated upright gripping side handles!
  const hip: Vec2 = { x: -16, y: -110 };
  const neckBase: Vec2 = { x: -34, y: -110 - m.torsoLen * 0.94 };
  const sideHandle: Vec2 = { x: -14, y: -102 };

  // Shin swings cleanly from vertical down (kick=0) up to full horizontal quad extension (kick=1)!
  const swingAng = lerp(Math.PI * 0.56, 0.04, kick);
  const footPos: Vec2 = {
    x: pivot.x + Math.cos(swingAng) * 58,
    y: pivot.y + Math.sin(swingAng) * 58,
  };

  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, { x: footPos.x - 4, y: footPos.y - 3 }, m, -1, 1, swingAng - Math.PI / 2, false, 1.04);
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', 0.15);
  drawHeroHead(ctx, { x: neckBase.x + 2, y: neckBase.y - 24 }, 0.06, m, state, 'side');

  // Front leg driving the ankle roller!
  const fLeg = drawIKLeg(ctx, hip, footPos, m, -1, 1, swingAng - Math.PI / 2, true, 1.04);

  // Swinging steel lever arm + yellow foam ankle roller locked against shins!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pivot.x, pivot.y);
  ctx.lineTo(footPos.x + Math.cos(swingAng) * 6, footPos.y + Math.sin(swingAng) * 6);
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  ctx.fillStyle = '#F7B801';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(footPos.x + 4, footPos.y - 2, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hand gripping machine side handle
  drawIKArm(ctx, { x: neckBase.x + 6, y: neckBase.y + 8 }, sideHandle, m, 1, 'grip', 0, hasWrap, true);

  if (kick > 0.72) {
    drawSparkle(ctx, footPos.x + 18, footPos.y - 16, 11, '#FFE066');
    drawTensionLines(ctx, footPos.x + 12, footPos.y - 18, 0.7, -0.7, 2, (kick - 0.72) * 3.2);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: neckBase,
    rArm: neckBase,
    core: { x: -24, y: -146 },
    legs: fLeg.mid,
  });
}

function drawCalfRaise(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio } = state;
  const rise = easeOutCubic(phase);
  const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
  const heelLift = lerp(0, 26, rise);
  const liftPx = lerp(0, 56, rise);

  // Commercial welded standing calf raise tower + diamond-tread non-slip foot block!
  const towerX = -98;
  drawSteelBeam(ctx, towerX - 42, -15, 224, 16, 5);
  drawSteelBeam(ctx, towerX - 22, -298, 16, 286, 3, true);
  drawSteelBeam(ctx, towerX + 16, -298, 16, 286, 3, true);
  drawWeightStack(ctx, towerX + 5, -15, 42, 8, liftPx, selectedPlates);

  // Raised steel/rubber calf step block with non-slip cyan tread
  drawSteelBeam(ctx, 2, -36, 94, 24, 5, false, '#1E293B');
  ctx.fillStyle = '#06B6D4';
  ctx.fillRect(8, -36, 82, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.6;
  for (let tx = 14; tx < 86; tx += 10) {
    ctx.beginPath();
    ctx.moveTo(tx, -35);
    ctx.lineTo(tx + 4, -30);
    ctx.stroke();
  }
  drawBolt(ctx, 12, -22);
  drawBolt(ctx, 84, -22);

  // Hero standing with balls of feet on edge, driving powerfully onto tiptoes!
  const hip: Vec2 = { x: 26, y: -148 - heelLift };
  const neckBase: Vec2 = { x: 26, y: -148 - heelLift - m.torsoLen };
  const footPos: Vec2 = { x: 34, y: -38 - heelLift * 0.52 };
  const shoeAng = lerp(0.14, -0.34, rise);

  // Rear leg + front leg rising dramatically onto toes (knees softly forward)!
  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, { x: footPos.x - 8, y: footPos.y }, m, -1, 1, shoeAng, false);
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', 0.25);
  drawHeroHead(ctx, { x: neckBase.x + 2, y: neckBase.y - 24 }, 0.04, m, state, 'side');
  const fLeg = drawIKLeg(ctx, hip, footPos, m, -1, 1, shoeAng, true);

  // Heavy hinged shoulder yoke lever arm resting squarely on hero's traps!
  const yokeY = neckBase.y + 2;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(towerX + 10, -252 - liftPx * 0.15);
  ctx.lineTo(neckBase.x + 24, yokeY);
  ctx.stroke();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Padded cyan shoulder pad cushion + front grip handle
  ctx.fillStyle = '#06B6D4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(neckBase.x - 16, yokeY - 12, 46, 18, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#F24E3E';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(neckBase.x + 24, yokeY);
  ctx.lineTo(neckBase.x + 42, yokeY + 26);
  ctx.stroke();

  // Arm reaching up gripping the yoke handle!
  drawIKArm(ctx, { x: neckBase.x + 6, y: neckBase.y + 10 }, { x: neckBase.x + 38, y: yokeY + 20 }, m, 1, 'grip', 0.3, hasWrap, true);

  if (rise > 0.72) {
    drawSparkle(ctx, footPos.x - 12, footPos.y - 36, 10, '#FFE066');
    drawTensionLines(ctx, neckBase.x, yokeY - 24, 0, -1, 3, (rise - 0.72) * 3.2);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: neckBase,
    rArm: neckBase,
    core: { x: 26, y: hip.y - 38 },
    legs: { x: footPos.x - 4, y: lerp(fLeg.mid.y, footPos.y, 0.55) },
  });
}

function drawLatPulldown(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, time } = state;
  const pull = easeInOutSine(phase);
  const towerX = -124;
  const selectedPlates = Math.max(2, Math.min(8, 2 + Math.round(weightRatio * 6)));
  const liftPx = lerp(0, 68, pull);
  const barY = lerp(-284, -178, pull);
  const pulleySpin = pull * Math.PI * 2.5;
  const vib = weightRatio >= 0.5 && pull > 0.35 ? Math.sin(time * 66) * weightRatio * 1.4 : 0;

  // Heavy commercial lat pulldown tower
  drawSteelBeam(ctx, towerX - 44, -15, 88, 16, 5);
  drawSteelBeam(ctx, towerX - 26, -328, 14, 316, 3, true);
  drawSteelBeam(ctx, towerX + 12, -328, 14, 316, 3, true);
  drawWeightStack(ctx, towerX, -15, 44, 8, liftPx, selectedPlates);
  drawSteelBeam(ctx, towerX - 30, -334, 184, 16, 5);
  drawBolt(ctx, towerX - 18, -326);
  drawBolt(ctx, towerX + 18, -326);

  // Stitched indigo seat pad
  drawVinylPad(ctx, -46, -96, 92, 24, 8, '#6366F1');

  // Hero seated with knees locked under red rollers, slight lean back on pull!
  const hip: Vec2 = { x: 0, y: -96 };
  const neckBase: Vec2 = { x: 0, y: -96 - m.torsoLen * lerp(0.98, 0.92, pull) };

  const seated = drawSeatedFrontLegs(ctx, hip.y + 4, m, 24, -11);

  // Red foam thigh rollers locking hero securely down!
  ctx.fillStyle = '#F24E3E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-46, -110, 36, 16, 7);
  ctx.roundRect(10, -110, 36, 16, 7);
  ctx.fill();
  ctx.stroke();

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', pull * 0.65);
  drawHeroHead(ctx, anchors.headCenter, -pull * 0.05, m, state, 'front');

  // Cable & pulleys
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(towerX, -110 - liftPx);
  ctx.lineTo(towerX, -324);
  ctx.lineTo(0, -324);
  ctx.lineTo(vib, barY - 4);
  ctx.stroke();
  drawPulleyWheel(ctx, towerX, -324, 9.5, pulleySpin);
  drawPulleyWheel(ctx, 0, -324, 9.5, pulleySpin);

  // Wide bent lat bar
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-98, barY + 20);
  ctx.lineTo(-64, barY);
  ctx.lineTo(64, barY);
  ctx.lineTo(98, barY + 20);
  ctx.stroke();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  // BOTH articulated IK arms reach UP and pull wide bar DOWN (elbows wide & out!)
  const gripX = lerp(74, 80, m.overallG);
  const lArm = drawIKArm(ctx, anchors.leftShoulder, { x: -gripX, y: barY + 10 }, m, -1, 'grip', -0.45, hasWrap, true, 1.06);
  const rArm = drawIKArm(ctx, anchors.rightShoulder, { x: gripX, y: barY + 10 }, m, 1, 'grip', 0.45, hasWrap, true, 1.06);

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: lArm.mid,
    rArm: rArm.mid,
    core: { x: 0, y: -130 },
    legs: { x: 0, y: (seated.leftKnee.y + seated.rightKnee.y) * 0.5 },
  });
}

function drawLegPress(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio } = state;
  const push = easeOutCubic(phase);
  const sledDist = lerp(0, 56, push);
  const footCenter: Vec2 = {
    x: 42 + sledDist * 0.72,
    y: -128 - sledDist * 0.62,
  };

  // Heavy commercial bolted 45° Leg Press structural frame & chrome guide rails!
  drawSteelBeam(ctx, -138, -15, 272, 16, 5);
  drawSteelBeam(ctx, 100, -188, 26, 176, 5, true);
  drawBolt(ctx, 113, -172);
  drawBolt(ctx, 113, -34);

  // Twin parallel chrome guide rails with steel end stops
  for (const rOff of [-10, 10]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6 + rOff * 0.6, -54 - rOff * 0.4);
    ctx.lineTo(142 + rOff * 0.6, -232 - rOff * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4.8;
    ctx.stroke();
  }

  // Reclined stitched teal backrest & contoured headrest
  ctx.save();
  ctx.translate(-74, -108);
  ctx.rotate(-0.62);
  drawVinylPad(ctx, -58, -14, 118, 24, 9, '#0D9488');
  ctx.restore();

  // Athlete reclined cleanly into the seat!
  const hip: Vec2 = { x: -46, y: -76 };
  const neckBase: Vec2 = { x: -94, y: -146 };
  const safetyHandle: Vec2 = { x: -46, y: -92 };

  // Back leg & arm pushing the exact footplate angle!
  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y - 4 }, { x: footCenter.x - 6, y: footCenter.y - 10 }, m, -1, 1, -0.62, false, 1.15);
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', 0.15);
  drawHeroHead(ctx, { x: neckBase.x - 16, y: neckBase.y - 22 }, -0.45, m, state, 'side');

  // Gripping side safety handle with arm
  drawIKArm(ctx, { x: neckBase.x + 8, y: neckBase.y + 8 }, safetyHandle, m, 1, 'grip', 0, hasWrap, true);

  // Front leg driving explosively onto the sled plate!
  const fLeg = drawIKLeg(ctx, hip, { x: footCenter.x - 2, y: footCenter.y + 4 }, m, -1, 1, -0.62, true, 1.15);

  // Heavy sliding diamond-steel footplate with dynamic colored bumper plates
  ctx.save();
  ctx.translate(footCenter.x + 14, footCenter.y - 10);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-50, -14, 100, 26, 6);
  ctx.fill();
  ctx.stroke();

  const plateCount = Math.max(1, Math.min(4, 1 + Math.floor(weightRatio * 3.4)));
  const pColors = ['#2E86DE', '#F24E3E', '#16B5A3', '#E5A100'];
  for (let i = 0; i < plateCount; i++) {
    ctx.fillStyle = pColors[i % pColors.length];
    ctx.beginPath();
    ctx.roundRect(-36 + i * 2, -26 - i * 11, 72 - i * 4, 11, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (push > 0.7) {
    drawTensionLines(ctx, footCenter.x + 36, footCenter.y - 42, 0.72, -0.68, 3, (push - 0.7) * 3);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: neckBase,
    rArm: neckBase,
    core: { x: -64, y: -108 },
    legs: fLeg.mid,
  });
}

function drawHangingRaise(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { time } = state;
  const tuck = easeOutCubic(phase);
  const sway = Math.sin(time * 2.2) * (1 - tuck * 0.6) * 0.03;

  // Commercial bolted Captain's Chair / Power Tower
  drawSteelBeam(ctx, -108, -15, 216, 16, 5);
  drawSteelBeam(ctx, -82, -328, 18, 316, 4, true);
  drawSteelBeam(ctx, 64, -328, 18, 316, 4, true);
  drawSteelBeam(ctx, -100, -334, 200, 15, 6);
  drawBolt(ctx, -73, -326);
  drawBolt(ctx, 73, -326);

  // Stitched dark lumbar back cushion & orange forearm dip pads
  drawVinylPad(ctx, -32, -246, 36, 90, 9, '#334155');
  drawVinylPad(ctx, -4, -198, 58, 18, 7, '#EA580C');

  // Athlete suspended rigidly from dip pads, curling legs up into an L-sit tuck!
  ctx.save();
  ctx.translate(6, -198);
  ctx.rotate(sway);

  const neckBase: Vec2 = { x: 0, y: -18 };
  const hip: Vec2 = { x: lerp(0, 6, tuck), y: lerp(64, 58, tuck) };
  const footTarget: Vec2 = {
    x: lerp(4, 72, tuck),
    y: lerp(156, 62, tuck),
  };

  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, { x: footTarget.x - 6, y: footTarget.y - 4 }, m, -1, 1, lerp(0.3, -0.1, tuck), false);
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', tuck * 0.8);
  drawHeroHead(ctx, { x: neckBase.x + 2, y: neckBase.y - 26 }, 0.08 + tuck * 0.12, m, state, 'side');
  drawIKLeg(ctx, hip, footTarget, m, -1, 1, lerp(0.3, -0.1, tuck), true);

  // Forearm resting squarely on the orange pad gripping the front post!
  const arm = drawIKArm(ctx, { x: neckBase.x + 2, y: neckBase.y + 8 }, { x: 42, y: -4 }, m, 1, 'grip', 0, hasWrap, true);

  if (tuck > 0.72) {
    drawSparkle(ctx, hip.x + 28, hip.y - 28, 11, '#FFE066');
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: arm.mid,
    rArm: arm.mid,
    core: { x: hip.x + 6, y: lerp(hip.y, neckBase.y, 0.45) },
    legs: { x: lerp(hip.x, footTarget.x, 0.5), y: lerp(hip.y, footTarget.y, 0.5) },
  });
  ctx.restore();
}

function drawCrunchAbs(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const crunch = easeOutCubic(phase);

  // Ribbed teal gym mat
  ctx.fillStyle = '#16B5A3';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-142, -16, 284, 20, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0D9488';
  ctx.beginPath();
  ctx.ellipse(-138, -6, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hip pinned to mat; spine curls smoothly up toward bent knees!
  const hip: Vec2 = { x: -4, y: -26 };
  const spineAng = lerp(-Math.PI / 2 - 0.06, -Math.PI / 2 + 0.88, crunch);
  const neckBase: Vec2 = {
    x: hip.x + Math.sin(spineAng) * m.torsoLen,
    y: hip.y - Math.cos(spineAng) * m.torsoLen,
  };
  const feet: Vec2 = { x: 96, y: -22 };

  drawIKLeg(ctx, { x: hip.x - 4, y: hip.y }, { x: feet.x - 8, y: feet.y }, m, -1, 1, 0, false);
  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', crunch);
  const headPos: Vec2 = {
    x: neckBase.x + Math.sin(spineAng + 0.25) * 26,
    y: neckBase.y - Math.cos(spineAng + 0.25) * 26,
  };
  drawHeroHead(ctx, headPos, spineAng + 0.35, m, state, 'side');
  drawIKLeg(ctx, hip, feet, m, -1, 1, 0, true);

  // Hands tucked cleanly behind head via IK!
  const fArm = drawIKArm(
    ctx,
    { x: neckBase.x + 2, y: neckBase.y + 4 },
    { x: headPos.x - 10, y: headPos.y - 6 },
    m,
    1,
    'open',
    spineAng,
    hasWrap,
    true
  );

  if (crunch > 0.72) {
    drawSparkle(ctx, hip.x + 12, hip.y - 54, 12, '#FFE066');
    drawTensionLines(ctx, headPos.x + 18, headPos.y - 16, 0.7, -0.7, 2, (crunch - 0.72) * 3);
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: fArm.mid,
    rArm: fArm.mid,
    core: { x: lerp(hip.x, neckBase.x, 0.45), y: lerp(hip.y, neckBase.y, 0.45) },
    legs: { x: 48, y: -56 },
  });
}

function drawTreadmill(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  phase: number,
  hasWrap: boolean
): void {
  const { weightRatio, time } = state;

  // Deck base
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-124, -8);
  ctx.lineTo(122, -8);
  ctx.lineTo(110, -34);
  ctx.lineTo(-114, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  const beltSpeed = lerp(240, 560, weightRatio);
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

  drawPulleyWheel(ctx, -108, -20, 9.5, -time * 13);
  drawPulleyWheel(ctx, 108, -20, 9.5, -time * 13);

  // Upright + handrail + live ECG LED console
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(86, -30);
  ctx.lineTo(114, -172);
  ctx.lineTo(130, -170);
  ctx.lineTo(102, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(52, -132);
  ctx.lineTo(108, -148);
  ctx.stroke();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(80, -198, 64, 36, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(87, -190, 50, 18);
  ctx.strokeStyle = '#5EEAD4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let ex = 0; ex <= 46; ex += 2) {
    const ph = (ex * 0.22 + time * 8) % (Math.PI * 2);
    const spike = ph > 2.6 && ph < 3.2 ? -6.5 : ph > 3.2 && ph < 3.6 ? 4 : 0;
    const ey = -181 + spike;
    if (ex === 0) ctx.moveTo(89 + ex, ey);
    else ctx.lineTo(89 + ex, ey);
  }
  ctx.stroke();

  // REAL articulated opposite-arm / opposite-leg sprint gait!
  const cyc = phase * Math.PI * 2;
  const bob = Math.abs(Math.sin(cyc)) * 12;
  const hip: Vec2 = { x: -10, y: -140 - bob };
  const neckBase: Vec2 = { x: 8, y: -140 - bob - m.torsoLen * 0.94 };

  const footCycle = (ang: number): { pos: Vec2; shoeAng: number } => {
    const sx = Math.cos(ang) * 44;
    const lift = Math.max(0, Math.sin(ang)) * 32;
    return {
      pos: { x: -8 + sx, y: -42 - lift },
      shoeAng: Math.sin(ang) > 0 ? 0.35 : -0.1,
    };
  };

  const backFoot = footCycle(cyc + Math.PI);
  const frontFoot = footCycle(cyc);

  const armSwing = (ang: number): Vec2 => ({
    x: neckBase.x + Math.sin(ang) * 34 + 6,
    y: neckBase.y + 42 - Math.cos(ang) * 14,
  });

  // Back leg & back arm (knees drive forward -1, elbows bend back +1!)
  drawIKLeg(ctx, hip, backFoot.pos, m, -1, 1, backFoot.shoeAng, false);
  drawIKArm(ctx, { x: neckBase.x, y: neckBase.y + 8 }, armSwing(cyc), m, 1, 'fist', 0, hasWrap, false);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'side', 0.15);
  drawHeroHead(ctx, { x: neckBase.x + 8, y: neckBase.y - 24 }, 0.16, m, state, 'side');

  // Front leg & front arm pumping in natural opposite sync!
  const fLeg = drawIKLeg(ctx, hip, frontFoot.pos, m, -1, 1, frontFoot.shoeAng, true);
  const fArm = drawIKArm(ctx, { x: neckBase.x, y: neckBase.y + 10 }, armSwing(cyc + Math.PI), m, 1, 'fist', 0, hasWrap, true);

  // Wind speed lines!
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ly = -215 + i * 44;
    const lx = -96 - ((time * (380 + weightRatio * 180) + i * 62) % 92);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx - 36, ly);
    ctx.stroke();
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: fArm.mid,
    rArm: fArm.mid,
    core: { x: -2, y: -172 },
    legs: fLeg.mid,
  });
}

function drawStandingPose(
  ctx: CanvasRenderingContext2D,
  m: BodyMetrics,
  state: CharacterRenderState,
  hasWrap: boolean
): void {
  const { pose, time, stagePoseIndex, mood } = state;
  const isFlex = pose === 'flex' || pose === 'stage_pose';
  const isCeleb = pose === 'celebrate';
  const isTired = pose === 'exhausted' || mood === 'tired';
  const breath = Math.sin(time * (isTired ? 6.2 : 2.8));

  const bounce = isCeleb ? -Math.abs(Math.sin(time * 9)) * 18 : 0;
  const hipY = (isTired ? -114 : -126) + bounce;
  const hip: Vec2 = { x: 0, y: hipY };
  const neckBase: Vec2 = {
    x: Math.sin(time * 1.8) * (isTired ? 5 : 1.5),
    y: hipY - m.torsoLen * (isTired ? 0.9 : 1) + breath * 2.2,
  };

  // Athletic stance (knees softly outward, never crossed!)
  const lLeg = drawIKLeg(ctx, { x: -m.hipHalfW * 0.56, y: hipY }, { x: -30, y: -11 + bounce }, m, 1, -1, 0, true);
  const rLeg = drawIKLeg(ctx, { x: m.hipHalfW * 0.56, y: hipY }, { x: 30, y: -11 + bounce }, m, -1, 1, 0, true);

  const anchors = drawTorso(ctx, hip, neckBase, m, state, 'front', isFlex ? 1 : 0.2);
  drawHeroHead(ctx, anchors.headCenter, isTired ? 0.14 : Math.sin(time * 2) * 0.03, m, state, 'front');

  const lSh = anchors.leftShoulder;
  const rSh = anchors.rightShoulder;

  let lHand: Vec2 = { x: lSh.x - 18, y: hipY - 4 };
  let rHand: Vec2 = { x: rSh.x + 18, y: hipY - 4 };
  let lBend: 1 | -1 = 1;
  let rBend: 1 | -1 = -1;

  if (isCeleb) {
    lHand = { x: lSh.x - 36, y: lSh.y - 72 + Math.sin(time * 12) * 8 };
    rHand = { x: rSh.x + 36, y: rSh.y - 72 + Math.cos(time * 12) * 8 };
    lBend = -1;
    rBend = 1;
  } else if (isFlex) {
    const mode = pose === 'stage_pose' ? stagePoseIndex % 3 : 0;
    if (mode === 1) {
      // High victory V-pose
      lHand = { x: lSh.x - 42, y: lSh.y - 68 };
      rHand = { x: rSh.x + 42, y: rSh.y - 68 };
      lBend = -1;
      rBend = 1;
    } else if (mode === 2) {
      // Most Muscular crab flex
      lHand = { x: -16, y: hipY - 12 };
      rHand = { x: 16, y: hipY - 12 };
      lBend = 1;
      rBend = -1;
    } else {
      // Classic Front Double Biceps! (elbows open wide left/right!)
      lHand = { x: lSh.x - 28, y: lSh.y - 38 + Math.sin(time * 4) * 3 };
      rHand = { x: rSh.x + 28, y: rSh.y - 38 + Math.sin(time * 4) * 3 };
      lBend = -1;
      rBend = 1;
    }
  } else if (isTired) {
    lHand = { x: lLeg.mid.x, y: lLeg.mid.y - 6 };
    rHand = { x: rLeg.mid.x, y: rLeg.mid.y - 6 };
  }

  const lArm = drawIKArm(ctx, lSh, lHand, m, lBend, 'fist', null, hasWrap, true);
  const rArm = drawIKArm(ctx, rSh, rHand, m, rBend, 'fist', null, hasWrap, true);

  if (isFlex || isCeleb || state.megaPump) {
    const spPulse = 0.85 + Math.sin(time * 10) * 0.25;
    drawSparkle(ctx, lArm.mid.x - 16, lArm.mid.y - 26, 12 * spPulse, '#FFE066');
    drawSparkle(ctx, rArm.mid.x + 16, rArm.mid.y - 26, 13 * spPulse, '#FFFDF5');
  }

  if (isTired) {
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i * Math.PI * 2) / 3;
      drawSparkle(ctx, anchors.headCenter.x + Math.cos(a) * 32, anchors.headCenter.y - 34 + Math.sin(a) * 8, 7, '#FFE066');
    }
  }

  drawPumpHighlight(ctx, state.muscleGlow?.group, state.muscleGlow?.intensity ?? 0, {
    chest: anchors.chestCenter,
    lArm: lArm.mid,
    rArm: rArm.mid,
    core: { x: 0, y: hipY - 36 },
    legs: { x: 0, y: (lLeg.mid.y + rLeg.mid.y) * 0.5 },
  });
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  state: CharacterRenderState
): void {
  const { time, pose, posePhase, megaPump, shakeAmount } = state;
  const m = getBodyMetrics(state);
  const hasWrap = state.equipped.accessories.includes('wrist_wraps');

  const jitterX = shakeAmount > 0 ? Math.sin(time * 74) * shakeAmount * 3.2 : 0;
  const jitterY = shakeAmount > 0 ? Math.cos(time * 68) * shakeAmount * 1.4 : 0;

  // Natural living breathing subtly scaled by fatigue/sweat (faster heavy breaths when tired!)
  const breathRate = lerp(2.2, 5.2, clamp(state.sweat, 0, 1));
  const breathAmp = pose === 'treadmill' ? 0.008 : lerp(0.01, 0.022, clamp(state.sweat, 0, 1));
  const breath = Math.sin(time * breathRate) * breathAmp;

  const sx = clamp(state.squashX || 1, 0.82, 1.24) * (1 - breath * 0.45);
  const sy = clamp(state.squashY || 1, 0.82, 1.24) * (1 + breath);

  ctx.save();
  ctx.translate(x + jitterX, groundY + jitterY);
  ctx.scale(scale * (state.facing ?? 1) * sx, scale * sy);

  // Warm soft rim glow rising with muscle pump even before Mega Pump!
  if (!megaPump && state.pump > 25) {
    const pRatio = clamp((state.pump - 25) / 75, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rGrad = ctx.createRadialGradient(0, -145, 20, 0, -145, 138);
    rGrad.addColorStop(0, `rgba(255, 208, 92, ${pRatio * 0.16})`);
    rGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.arc(0, -145, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Mega Pump golden aura behind the articulated hero!
  if (megaPump) {
    const pulse = 1 + Math.sin(time * 12) * 0.08;
    ctx.save();
    ctx.translate(0, -148);
    ctx.scale(pulse, pulse);
    const grad = ctx.createRadialGradient(0, 0, 22, 0, 0, 178);
    grad.addColorStop(0, 'rgba(247, 184, 1, 0.54)');
    grad.addColorStop(0.55, 'rgba(242, 78, 62, 0.24)');
    grad.addColorStop(1, 'rgba(247, 184, 1, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 178, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 102, 0.88)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + time * 1.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 96, Math.sin(ang) * 96);
      ctx.lineTo(Math.cos(ang) * 150, Math.sin(ang) * 150);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ground contact shadow scaled cleanly to each station!
  const shadowRx =
    pose === 'abs' || pose === 'bench' || pose === 'db_bench' || pose === 'leg_press'
      ? 124
      : pose === 'treadmill'
      ? 120
      : lerp(54, 92, m.overallG);
  ctx.fillStyle = 'rgba(24, 28, 38, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 3, shadowRx, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (pose) {
    case 'bench':
      drawBenchPress(ctx, m, state, posePhase, hasWrap);
      break;
    case 'db_bench':
      drawDumbbellBench(ctx, m, state, posePhase, hasWrap);
      break;
    case 'squat':
      drawSquat(ctx, m, state, posePhase, hasWrap);
      break;
    case 'curls':
      drawCurls(ctx, m, state, posePhase, hasWrap);
      break;
    case 'cable_push':
      drawCablePushdown(ctx, m, state, posePhase, hasWrap);
      break;
    case 'pec_fly':
      drawPecFly(ctx, m, state, posePhase, hasWrap);
      break;
    case 'ohp':
      drawOverheadPress(ctx, m, state, posePhase, hasWrap);
      break;
    case 'lat_pulldown':
      drawLatPulldown(ctx, m, state, posePhase, hasWrap);
      break;
    case 'leg_press':
      drawLegPress(ctx, m, state, posePhase, hasWrap);
      break;
    case 'leg_ext':
      drawLegExtension(ctx, m, state, posePhase, hasWrap);
      break;
    case 'calf_raise':
      drawCalfRaise(ctx, m, state, posePhase, hasWrap);
      break;
    case 'hanging_raise':
      drawHangingRaise(ctx, m, state, posePhase, hasWrap);
      break;
    case 'abs':
      drawCrunchAbs(ctx, m, state, posePhase, hasWrap);
      break;
    case 'treadmill':
      drawTreadmill(ctx, m, state, posePhase, hasWrap);
      break;
    default:
      drawStandingPose(ctx, m, state, hasWrap);
      break;
  }

  // Crisp gold impact ring on Perfect reps!
  if (state.repFlash && state.repFlash > 0.02) {
    ctx.strokeStyle = `rgba(255, 224, 102, ${state.repFlash})`;
    ctx.lineWidth = 6 * state.repFlash;
    ctx.beginPath();
    ctx.ellipse(
      0,
      -145,
      118 + (1 - state.repFlash) * 44,
      154 + (1 - state.repFlash) * 44,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.restore();
}

export { PHYSIQUE_STAGES };
