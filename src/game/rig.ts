import { CharacterRenderState } from './types';

export const INK = '#161A24';

export interface Vec2 {
  x: number;
  y: number;
}

export interface IKResult {
  mid: Vec2;
  end: Vec2;
  bendRatio: number; // 0 = straight, 1 = sharply bent
}

export interface BodyMetrics {
  overallG: number;
  armsG: number;
  chestG: number;
  coreG: number;
  legsG: number;
  pumpBoost: number;

  skin: string;
  skinDark: string;
  skinDeep: string;
  skinLight: string;
  skinRim: string;
  hairColor: string;
  shortsColor: string;
  shortsShade: string;
  shortsStripe: string;
  shoeColor: string;
  shoeAccent: string;

  topStyle: 'tee' | 'red_tank' | 'gold_stringer' | 'shirtless';

  // Heroic realistic proportions (~1:7.2 head-to-body)
  torsoLen: number;
  upperArmLen: number;
  foreArmLen: number;
  thighLen: number;
  shinLen: number;
  headR: number;

  // Dynamic sculpted radii (grow individually & boldly with muscles!)
  shoulderHalfW: number;
  waistHalfW: number;
  hipHalfW: number;
  deltR: number;
  bicepR: number;
  foreR: number;
  thighR: number;
  calfR: number;
  neckHalfW: number;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

export function easeInOutSine(t: number): number {
  const c = clamp(t, 0, 1);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Analytical 2-bone Inverse Kinematics solver.
 * Connects joint `root` to `target` using segment lengths `len1`, `len2`.
 * `bendDir`: +1 or -1 determines which side the elbow/knee bends.
 */
export function solveIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendDir: 1 | -1
): IKResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 0.0001;
  const minDist = Math.abs(len1 - len2) + 2;
  const maxDist = len1 + len2 - 0.5;
  const d = clamp(rawDist, minDist, maxDist);

  const ux = dx / rawDist;
  const uy = dy / rawDist;
  const end = {
    x: root.x + ux * d,
    y: root.y + uy * d,
  };

  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const px = -uy * bendDir;
  const py = ux * bendDir;

  const mid = {
    x: root.x + (ux * cosA + px * sinA) * len1,
    y: root.y + (uy * cosA + py * sinA) * len1,
  };

  const bendRatio = clamp(1 - (d - minDist) / Math.max(1, maxDist - minDist), 0, 1);
  return { mid, end, bendRatio };
}

function resolveTopStyle(top: string): BodyMetrics['topStyle'] {
  if (top === 'shirtless' || top === 'gear_shirtless') return 'shirtless';
  if (top === 'red_tank' || top === 'gear_red_tank') return 'red_tank';
  if (top === 'gold_stringer' || top === 'gear_gold_stringer') return 'gold_stringer';
  return 'tee';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blendHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const k = clamp(t, 0, 1);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return `rgb(${r},${g},${bl})`;
}

/**
 * Computes heroic, boldly sculpted anatomical proportions driven individually by each muscle group.
 */
export function getBodyMetrics(state: CharacterRenderState): BodyMetrics {
  const { muscles, overall, pump, megaPump, equipped } = state;
  const overallG = clamp(overall / 100, 0, 1);
  const armsG = clamp(muscles.arms / 100, 0, 1);
  const chestG = clamp(muscles.chest / 100, 0, 1);
  const coreG = clamp(muscles.core / 100, 0, 1);
  const legsG = clamp(muscles.legs / 100, 0, 1);
  const pumpBoost = megaPump ? 0.16 : (pump / 100) * 0.095;

  // Healthy natural tone progressively tans into warm competition bronze!
  const skin = blendHex('#EBB48B', '#CC7F4A', overallG * 0.68);
  const skinDark = blendHex('#C27D55', '#924D27', overallG * 0.72);
  const skinDeep = blendHex('#9A5938', '#6B3418', overallG * 0.72);
  const skinLight = blendHex('#FFDCC0', '#F4B67D', overallG * 0.52);
  const skinRim = blendHex('#FFF0DE', '#FFE0A3', overallG * 0.45);

  const hasPowerKicks = equipped.accessories.includes('power_sneakers');

  return {
    overallG,
    armsG,
    chestG,
    coreG,
    legsG,
    pumpBoost,

    skin,
    skinDark,
    skinDeep,
    skinLight,
    skinRim,
    hairColor: '#241814',
    shortsColor: '#1E3A5F',
    shortsShade: '#112238',
    shortsStripe: overallG >= 0.55 ? '#F7B801' : '#38BDF8',
    shoeColor: hasPowerKicks ? '#DC2626' : '#F8FAFC',
    shoeAccent: hasPowerKicks ? '#F7B801' : '#2563EB',

    topStyle: resolveTopStyle(equipped.top),

    // Taller, stronger heroic athlete proportions
    torsoLen: lerp(84, 96, overallG),
    upperArmLen: 53,
    foreArmLen: 49,
    thighLen: 60,
    shinLen: 57,
    headR: 21.5,

    // Bold, unmistakable muscular sweep & V-taper!
    shoulderHalfW: lerp(27, 58, chestG * 0.65 + armsG * 0.35) * (1 + pumpBoost * 0.58),
    waistHalfW: lerp(18.5, 30.5, coreG * 0.52 + overallG * 0.48),
    hipHalfW: lerp(20.5, 33, legsG * 0.58 + overallG * 0.42),
    deltR: lerp(11.5, 27.5, armsG * 0.52 + chestG * 0.48) * (1 + pumpBoost),
    bicepR: lerp(8.5, 22, armsG) * (1 + pumpBoost),
    foreR: lerp(6.8, 14.8, armsG) * (1 + pumpBoost * 0.62),
    thighR: lerp(12.5, 28, legsG) * (1 + pumpBoost * 0.58),
    calfR: lerp(8.6, 18.8, legsG) * (1 + pumpBoost * 0.48),
    neckHalfW: lerp(8.8, 17.2, chestG * 0.52 + overallG * 0.48),
  };
}

/**
 * Draws a sculpted, anatomically tapered limb segment with 3D gradient shading,
 * crisp warm specular rim light, progressive muscle separation & subtle vascularity!
 */
export function drawMuscleSegment(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  rStart: number,
  rEnd: number,
  bulge: number,
  bulgeSide: 1 | -1,
  color: string,
  shadeColor: string,
  highlightColor: string,
  lineWidth = 2.6,
  sleeveFrac = 0,
  sleeveColor?: string,
  definition = 0,
  showVeins = false
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  // Clamp bulge relative to bone length so short/foreshortened segments never spike into sharp fins!
  const safeBulge = Math.min(bulge, len * 0.145);
  const maxR = Math.max(rStart, rEnd);
  const bulgeFront = safeBulge * (bulgeSide === 1 ? 1.0 : 0.45);
  const bulgeBack = safeBulge * (bulgeSide === -1 ? 1.0 : 0.45);

  const p0x = a.x + nx * rStart;
  const p0y = a.y + ny * rStart;
  const p1x = b.x + nx * rEnd;
  const p1y = b.y + ny * rEnd;

  const q0x = a.x - nx * rStart;
  const q0y = a.y - ny * rStart;
  const q1x = b.x - nx * rEnd;
  const q1y = b.y - ny * rEnd;

  const tMid = 0.46;
  const mx = a.x + dx * tMid;
  const my = a.y + dy * tMid;

  const rMidF = lerp(rStart, rEnd, 0.46) + bulgeFront;
  const rMidB = lerp(rStart, rEnd, 0.46) + bulgeBack;

  const cF1x = a.x + dx * 0.24 + nx * rMidF;
  const cF1y = a.y + dy * 0.24 + ny * rMidF;
  const cF2x = a.x + dx * 0.68 + nx * (lerp(rStart, rEnd, 0.68) + bulgeFront * 0.55);
  const cF2y = a.y + dy * 0.68 + ny * (lerp(rStart, rEnd, 0.68) + bulgeFront * 0.55);

  const cB1x = a.x + dx * 0.68 - nx * (lerp(rStart, rEnd, 0.68) + bulgeBack * 0.55);
  const cB1y = a.y + dy * 0.68 - ny * (lerp(rStart, rEnd, 0.68) + bulgeBack * 0.55);
  const cB2x = a.x + dx * 0.24 - nx * rMidB;
  const cB2y = a.y + dy * 0.24 - ny * rMidB;

  const angPos = Math.atan2(ny, nx);
  const angNeg = Math.atan2(-ny, -nx);

  // Use Path2D so clip/fill/stroke ALWAYS target the exact outer limb contour (zero stray lines!)
  const shape = new Path2D();
  shape.moveTo(p0x, p0y);
  shape.bezierCurveTo(cF1x, cF1y, cF2x, cF2y, p1x, p1y);
  shape.arc(b.x, b.y, rEnd, angPos, angNeg, false);
  shape.bezierCurveTo(cB1x, cB1y, cB2x, cB2y, q0x, q0y);
  shape.arc(a.x, a.y, rStart, angNeg, angPos, false);
  shape.closePath();

  ctx.save();
  // Smooth 3D cylindrical cross-gradient
  const wSpan = maxR + safeBulge;
  const volGrad = ctx.createLinearGradient(
    mx + nx * wSpan * 0.9,
    my + ny * wSpan * 0.9,
    mx - nx * wSpan * 0.9,
    my - ny * wSpan * 0.9
  );
  volGrad.addColorStop(0, highlightColor);
  volGrad.addColorStop(0.3, color);
  volGrad.addColorStop(0.76, color);
  volGrad.addColorStop(1, shadeColor);
  ctx.fillStyle = volGrad;
  ctx.fill(shape);

  ctx.save();
  ctx.clip(shape);

  // Subtle ambient shadow ribbon along back edge
  ctx.strokeStyle = 'rgba(24, 18, 28, 0.20)';
  ctx.lineWidth = Math.max(3.5, (rStart + rEnd) * 0.26);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(q0x, q0y);
  ctx.bezierCurveTo(cB2x, cB2y, cB1x, cB1y, q1x, q1y);
  ctx.stroke();

  // Soft warm highlight along front muscle ridge
  ctx.strokeStyle = 'rgba(255, 248, 234, 0.42)';
  ctx.lineWidth = Math.max(2, (rStart + rEnd) * 0.13);
  ctx.beginPath();
  ctx.moveTo(a.x + dx * 0.16 + nx * (rStart * 0.48), a.y + dy * 0.16 + ny * (rStart * 0.48));
  ctx.quadraticCurveTo(
    mx + nx * (lerp(rStart, rEnd, 0.5) * 0.52 + bulgeFront * 0.35),
    my + ny * (lerp(rStart, rEnd, 0.5) * 0.52 + bulgeFront * 0.35),
    a.x + dx * 0.78 + nx * (rEnd * 0.45),
    a.y + dy * 0.78 + ny * (rEnd * 0.45)
  );
  ctx.stroke();

  // Soft anatomical separation groove between muscle heads (only as muscle develops)
  if (definition > 0.3) {
    const alpha = clamp((definition - 0.3) * 0.55, 0, 0.36);
    ctx.strokeStyle = `rgba(92, 42, 20, ${alpha})`;
    ctx.lineWidth = lerp(1.1, 1.8, definition);
    ctx.beginPath();
    ctx.moveTo(
      a.x + dx * 0.2 + nx * bulgeSide * rStart * 0.08,
      a.y + dy * 0.2 + ny * bulgeSide * rStart * 0.08
    );
    ctx.quadraticCurveTo(
      mx + nx * bulgeSide * (safeBulge * 0.36),
      my + ny * bulgeSide * (safeBulge * 0.36),
      a.x + dx * 0.78 + nx * bulgeSide * rEnd * 0.06,
      a.y + dy * 0.78 + ny * bulgeSide * rEnd * 0.06
    );
    ctx.stroke();
  }

  // Very subtle vascularity at high muscularity
  if (showVeins && definition > 0.65) {
    ctx.strokeStyle = `rgba(88, 52, 42, ${clamp((definition - 0.62) * 0.45, 0, 0.26)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(a.x + dx * 0.24 + nx * bulgeSide * rStart * 0.34, a.y + dy * 0.24 + ny * bulgeSide * rStart * 0.34);
    ctx.quadraticCurveTo(
      mx + nx * bulgeSide * (rStart * 0.25 + safeBulge * 0.2),
      my + ny * bulgeSide * (rStart * 0.25 + safeBulge * 0.2),
      a.x + dx * 0.76 + nx * bulgeSide * rEnd * 0.2,
      a.y + dy * 0.76 + ny * bulgeSide * rEnd * 0.2
    );
    ctx.stroke();
  }

  // Optional sleeve / athletic shorts hem (stays 100% clipped inside the limb!)
  if (sleeveFrac > 0.02 && sleeveColor) {
    const sx = a.x + dx * sleeveFrac;
    const sy = a.y + dy * sleeveFrac;
    const reach = Math.max(rStart, rEnd) + safeBulge + 22;
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.moveTo(a.x - ux * 18 - nx * reach, a.y - uy * 18 - ny * reach);
    ctx.lineTo(a.x - ux * 18 + nx * reach, a.y - uy * 18 + ny * reach);
    ctx.lineTo(sx + nx * reach, sy + ny * reach);
    ctx.lineTo(sx - nx * reach, sy - ny * reach);
    ctx.closePath();
    ctx.fill();

    // Subtle fabric highlight stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - ux * 4 - nx * reach, sy - uy * 4 - ny * reach);
    ctx.lineTo(sx - ux * 4 + nx * reach, sy - uy * 4 + ny * reach);
    ctx.stroke();

    // Clean hem ink line (clipped inside the limb!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - nx * reach, sy - ny * reach);
    ctx.lineTo(sx + nx * reach, sy + ny * reach);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp comic ink outline tracing the EXACT outer limb contour!
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.stroke(shape);
  ctx.restore();
}

/**
 * Draws a sculpted gripping hand with 4 segmented wrapped fingers & thumb!
 */
export function drawHand(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  angle: number,
  m: BodyMetrics,
  mode: 'grip' | 'fist' | 'open' = 'grip',
  hasWrap = false
): void {
  const s = lerp(0.95, 1.22, m.armsG);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(angle);
  ctx.scale(s, s);

  if (hasWrap) {
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13.5, -7.8, 9.5, 15.6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#F7B801';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -6.5);
    ctx.lineTo(-9, 6.5);
    ctx.stroke();
  }

  // Palm base
  ctx.fillStyle = m.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-8, -7.2, mode === 'open' ? 17.5 : 15.5, 14.4, 5.5);
  ctx.fill();
  ctx.stroke();

  // Four distinct curled fingers with knuckle shading
  const fYs = [-5.4, -1.8, 1.8, 5.0];
  for (let i = 0; i < 4; i++) {
    const fw = i === 1 || i === 2 ? 9.5 : 8.2;
    ctx.fillStyle = i === 3 ? m.skinDark : m.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(mode === 'open' ? 2 : -1, fYs[i] - 1.9, fw, 3.8, 1.8);
    ctx.fill();
    ctx.stroke();
  }

  // Locked wrapping thumb on top
  ctx.fillStyle = m.skinLight;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-4.5, -10.8, 9.5, 6.2, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a detailed commercial lifting sneaker with heel cup, wedge midsole, rubber tread & laces!
 */
export function drawShoe(
  ctx: CanvasRenderingContext2D,
  ankle: Vec2,
  angle: number,
  m: BodyMetrics,
  dir: 1 | -1 = 1
): void {
  const s = lerp(0.98, 1.15, m.legsG);
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.rotate(angle);
  ctx.scale(dir * s, s);

  // Dark rubber outsole tread
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-14, 4, 41, 6, 3);
  ctx.fill();
  ctx.stroke();

  // Sculpted white wedge midsole
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(-13, 5);
  ctx.lineTo(-12, -1);
  ctx.lineTo(25, 0);
  ctx.lineTo(27, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Athletic shoe upper
  ctx.fillStyle = m.shoeColor;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-11, -13);
  ctx.lineTo(-3, -13);
  ctx.lineTo(5, -11);
  ctx.quadraticCurveTo(21, -9, 26, 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heel stabilizer clip
  ctx.fillStyle = m.shoeAccent;
  ctx.beginPath();
  ctx.roundRect(-12.5, -10, 6.5, 10, 2);
  ctx.fill();
  ctx.stroke();

  // Dynamic side flash stripe
  ctx.strokeStyle = m.shoeAccent;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(15, -1.8);
  ctx.stroke();

  // Crisp laces
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  for (const lx of [1, 5, 9, 13]) {
    ctx.beginPath();
    ctx.moveTo(lx, -9.2 + lx * 0.14);
    ctx.lineTo(lx + 2, -5.2 + lx * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a full articulated 2-bone IK arm with deltoid cap, flexing bicep/tricep,
 * elbow bevel, forearm vascularity & segmented gripping hand.
 */
export function drawIKArm(
  ctx: CanvasRenderingContext2D,
  shoulder: Vec2,
  handTarget: Vec2,
  m: BodyMetrics,
  bendDir: 1 | -1,
  handMode: 'grip' | 'fist' | 'open',
  handAngle: number | null,
  hasWrap: boolean,
  isFront = true,
  lenScale = 1
): IKResult {
  const l1 = m.upperArmLen * lenScale;
  const l2 = m.foreArmLen * lenScale;
  const ik = solveIK(shoulder, handTarget, l1, l2, bendDir);

  const skinBase = isFront ? m.skin : blendHex(m.skin, '#181C26', 0.16);
  const skinShade = isFront ? m.skinDark : blendHex(m.skinDark, '#181C26', 0.18);
  const sleeveCol =
    m.topStyle === 'tee'
      ? '#2E86DE'
      : m.topStyle === 'red_tank'
      ? '#E11D48'
      : m.topStyle === 'gold_stringer'
      ? '#F7B801'
      : undefined;
  const sleeveFrac = m.topStyle === 'tee' ? 0.4 : 0;

  // Smooth, proportionate bicep & forearm volumes (no pointy shark fins!)
  const upperR0 = Math.max(m.bicepR * 0.92, m.deltR * 0.68);
  const elbowR = lerp(m.foreR * 0.88, m.bicepR * 0.72, 0.5);
  const bicepBulge = lerp(1.8, 9.2, m.armsG) * (0.65 + ik.bendRatio * 0.65) * (1 + m.pumpBoost * 0.7);
  const foreBulge = lerp(1.2, 5.2, m.armsG) * (1 + m.pumpBoost * 0.45);

  // Upper arm
  drawMuscleSegment(
    ctx,
    shoulder,
    ik.mid,
    upperR0,
    elbowR,
    bicepBulge,
    bendDir === 1 ? -1 : 1,
    skinBase,
    skinShade,
    m.skinLight,
    2.4,
    sleeveFrac,
    sleeveCol,
    m.armsG,
    true
  );

  // Forearm smoothly joined from elbow to wrist
  drawMuscleSegment(
    ctx,
    ik.mid,
    ik.end,
    elbowR * 0.96,
    m.foreR * 0.6,
    foreBulge,
    bendDir === 1 ? -1 : 1,
    skinBase,
    skinShade,
    m.skinLight,
    2.3,
    0,
    undefined,
    m.armsG * 0.9,
    true
  );

  // Organic integrated deltoid cap (NO full 360-degree inner ball outline cutting across the chest!)
  ctx.save();
  const dR = m.deltR * 0.8;
  const armAng = Math.atan2(ik.mid.y - shoulder.y, ik.mid.x - shoulder.x);
  const dGrad = ctx.createRadialGradient(
    shoulder.x - dR * 0.25,
    shoulder.y - dR * 0.35,
    dR * 0.12,
    shoulder.x,
    shoulder.y,
    dR * 1.15
  );
  if (sleeveFrac > 0 && sleeveCol) {
    dGrad.addColorStop(0, blendHex(sleeveCol, '#FFFFFF', 0.22));
    dGrad.addColorStop(1, blendHex(sleeveCol, '#0F172A', 0.22));
  } else {
    dGrad.addColorStop(0, m.skinLight);
    dGrad.addColorStop(0.55, skinBase);
    dGrad.addColorStop(1, skinShade);
  }
  ctx.fillStyle = dGrad;
  ctx.beginPath();
  ctx.ellipse(shoulder.x, shoulder.y, dR, dR * 0.98, armAng * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Stroke ONLY the outer top shoulder dome arc — keeps torso-to-arm flow completely human & organic!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(shoulder.x, shoulder.y, dR, -Math.PI * 0.96, -Math.PI * 0.04, false);
  ctx.stroke();

  // Subtle front-delt contour line only when shoulders are notably muscular
  if (sleeveFrac === 0 && m.armsG > 0.45) {
    ctx.strokeStyle = `rgba(92, 42, 20, ${clamp((m.armsG - 0.45) * 0.65, 0, 0.38)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(shoulder.x, shoulder.y + 1, dR * 0.68, -Math.PI * 0.62, -Math.PI * 0.12);
    ctx.stroke();
  }
  ctx.restore();

  const fAng = handAngle ?? Math.atan2(ik.end.y - ik.mid.y, ik.end.x - ik.mid.x);
  drawHand(ctx, ik.end, fAng, m, handMode, hasWrap);
  return ik;
}

/**
 * Draws a full articulated 2-bone IK leg with sweeping quads, kneecap,
 * diamond calves, athletic crew socks & sculpted sneakers.
 */
export function drawIKLeg(
  ctx: CanvasRenderingContext2D,
  hip: Vec2,
  ankleTarget: Vec2,
  m: BodyMetrics,
  bendDir: 1 | -1,
  shoeDir: 1 | -1 = 1,
  shoeAngle = 0,
  isFront = true,
  lenScale = 1
): IKResult {
  const l1 = m.thighLen * lenScale;
  const l2 = m.shinLen * lenScale;
  const ik = solveIK(hip, ankleTarget, l1, l2, bendDir);

  const skinBase = isFront ? m.skin : blendHex(m.skin, '#181C26', 0.16);
  const skinShade = isFront ? m.skinDark : blendHex(m.skinDark, '#181C26', 0.18);
  const shortsCol = isFront ? m.shortsColor : m.shortsShade;

  // Dynamic quad sweep & calf peak bulge!
  const quadBulge = lerp(3.2, 13.5, m.legsG) * (0.76 + ik.bendRatio * 0.5) * (1 + m.pumpBoost * 0.62);
  const calfBulge = lerp(2.6, 10.6, m.legsG) * (1 + m.pumpBoost * 0.48);

  // Thigh (upper ~54% covered by athletic gym shorts)
  drawMuscleSegment(
    ctx,
    hip,
    ik.mid,
    m.thighR,
    m.thighR * 0.72,
    quadBulge,
    bendDir,
    skinBase,
    skinShade,
    m.skinLight,
    2.7,
    0.54,
    shortsCol,
    m.legsG,
    true
  );

  // Shin + sculpted diamond calf
  drawMuscleSegment(
    ctx,
    ik.mid,
    ik.end,
    m.calfR * 0.9,
    m.calfR * 0.5,
    calfBulge,
    (bendDir * -1) as 1 | -1,
    skinBase,
    skinShade,
    m.skinLight,
    2.6,
    0,
    undefined,
    m.legsG,
    true
  );

  // Sculpted kneecap bevel hint (gives real jointed realism!)
  if (isFront) {
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 42, 20, 0.36)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ik.mid.x, ik.mid.y, lerp(6, 9, m.legsG), -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  // Crew sock with athletic double stripe
  const sockX = lerp(ik.mid.x, ik.end.x, 0.76);
  const sockY = lerp(ik.mid.y, ik.end.y, 0.76);
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(9, m.calfR * 0.98) + 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sockX, sockY);
  ctx.lineTo(ik.end.x, ik.end.y);
  ctx.stroke();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = Math.max(9, m.calfR * 0.98) - 1;
  ctx.stroke();
  ctx.strokeStyle = m.shortsStripe;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const sNx = -(ik.end.y - ik.mid.y) / (Math.hypot(ik.end.x - ik.mid.x, ik.end.y - ik.mid.y) || 1);
  const sNy = (ik.end.x - ik.mid.x) / (Math.hypot(ik.end.x - ik.mid.x, ik.end.y - ik.mid.y) || 1);
  const hw = m.calfR * 0.48;
  ctx.moveTo(sockX + sNx * hw, sockY + sNy * hw);
  ctx.lineTo(sockX - sNx * hw, sockY - sNy * hw);
  ctx.stroke();
  ctx.restore();

  drawShoe(ctx, ik.end, shoeAngle, m, shoeDir);
  return ik;
}

/**
 * Draws realistic foreshortened front-view seated legs (knees pointing forward over the seat edge,
 * shins straight down, sneakers planted flat on the floor — zero X-crossing!).
 */
export function drawSeatedFrontLegs(
  ctx: CanvasRenderingContext2D,
  hipY: number,
  m: BodyMetrics,
  spreadX = 24,
  floorAnkleY = -11
): { leftKnee: Vec2; rightKnee: Vec2 } {
  const kneeY = hipY + 26;
  const lk: Vec2 = { x: -spreadX, y: kneeY };
  const rk: Vec2 = { x: spreadX, y: kneeY };

  const drawOne = (side: -1 | 1, knee: Vec2) => {
    const hipX = side * m.hipHalfW * 0.56;
    const footX = knee.x + side * 4;
    const ankle: Vec2 = { x: footX, y: floorAnkleY };

    // Vertical shin dropping straight down from knee cap to ankle
    drawMuscleSegment(
      ctx,
      knee,
      ankle,
      m.calfR * 0.88,
      m.calfR * 0.54,
      lerp(2, 6.2, m.legsG),
      side,
      m.skin,
      m.skinDark,
      m.skinLight,
      2.4,
      0,
      undefined,
      m.legsG,
      false
    );

    // Crew sock with athletic stripe
    const sockY = lerp(knee.y, ankle.y, 0.72);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(9, m.calfR * 0.96) + 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(knee.x, ankle.x, 0.72), sockY);
    ctx.lineTo(ankle.x, ankle.y);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = Math.max(9, m.calfR * 0.96) - 1;
    ctx.stroke();
    ctx.strokeStyle = m.shortsStripe;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const hw = m.calfR * 0.45;
    ctx.moveTo(lerp(knee.x, ankle.x, 0.72) - hw, sockY);
    ctx.lineTo(lerp(knee.x, ankle.x, 0.72) + hw, sockY);
    ctx.stroke();
    ctx.restore();

    // Sneaker planted flat on floor
    drawShoe(ctx, ankle, 0, m, side);

    // Foreshortened seated quad resting on seat (shorts + exposed rounded knee!)
    const thighR = lerp(12, 20.5, m.legsG);
    const kneeR = lerp(10.5, 16, m.legsG);

    // Shorts leg covering top half of thigh
    ctx.save();
    ctx.fillStyle = m.shortsColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(lerp(hipX, knee.x, 0.45), hipY + 8, thighR * 1.06, 17, side * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Exposed rounded bare kneecap sitting cleanly forward over shorts hem
    const kGrad = ctx.createRadialGradient(knee.x - 3, knee.y - 5, 2, knee.x, knee.y, kneeR * 1.1);
    kGrad.addColorStop(0, m.skinLight);
    kGrad.addColorStop(0.55, m.skin);
    kGrad.addColorStop(1, m.skinDark);
    ctx.fillStyle = kGrad;
    ctx.beginPath();
    ctx.ellipse(knee.x, knee.y - 2, kneeR * 0.96, kneeR * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft kneecap crease
    ctx.strokeStyle = 'rgba(92,42,20,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(knee.x, knee.y - 1, kneeR * 0.56, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    ctx.restore();
  };

  drawOne(-1, lk);
  drawOne(1, rk);
  return { leftKnee: lk, rightKnee: rk };
}

/**
 * Draws the expressive heroic head with sharper jawline, sculpted nose/brow,
 * blinking eyes, mood mouth, hair, headband, and sweat drops!
 */
export function drawHeroHead(
  ctx: CanvasRenderingContext2D,
  center: Vec2,
  angle: number,
  m: BodyMetrics,
  state: CharacterRenderState,
  view: 'front' | 'side' = 'front'
): void {
  const { mood, blinkAmount, flush, sweat, time, equipped, shakeAmount } = state;
  const isEffort = mood === 'effort' || mood === 'strain' || shakeAmount > 0.25;
  const isTired = mood === 'tired' || mood === 'dizzy';
  const isHyped = mood === 'hyped' || state.megaPump;
  const hasShades = equipped.accessories.includes('sunglasses');

  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(angle);

  const r = m.headR;

  // Muscular neck rooted deeply behind jaw with tendon shading
  const nGrad = ctx.createLinearGradient(-m.neckHalfW, 0, m.neckHalfW, 0);
  nGrad.addColorStop(0, m.skinDark);
  nGrad.addColorStop(0.5, m.skin);
  nGrad.addColorStop(1, m.skinDark);
  ctx.fillStyle = nGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-m.neckHalfW, r * 0.42, m.neckHalfW * 2, 22, 6);
  ctx.fill();
  ctx.stroke();

  if (view === 'front') {
    ctx.fillStyle = m.skin;
    ctx.beginPath();
    ctx.arc(-r + 1, 2, 5.5, 0, Math.PI * 2);
    ctx.arc(r - 1, 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Heroic sculpted head & defined jawline
  const jawW = lerp(r * 0.72, r * 0.94, m.overallG);
  const fGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.35, 3, 0, 0, r * 1.25);
  fGrad.addColorStop(0, m.skinLight);
  fGrad.addColorStop(0.6, m.skin);
  fGrad.addColorStop(1, m.skinDark);
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  if (view === 'side') {
    ctx.moveTo(-r * 0.78, -r * 0.65);
    ctx.quadraticCurveTo(0, -r * 1.15, r * 0.8, -r * 0.56);
    ctx.lineTo(r * 0.76, -r * 0.1);
    ctx.lineTo(r * 1.06, r * 0.16); // realistic sculpted nose bridge
    ctx.lineTo(r * 0.78, r * 0.3);
    ctx.lineTo(r * 0.84, r * 0.84); // strong heroic chin
    ctx.quadraticCurveTo(-r * 0.15, r * 1.05, -r * 0.84, r * 0.52);
    ctx.closePath();
  } else {
    ctx.moveTo(-r * 0.92, -r * 0.25);
    ctx.arc(0, -r * 0.22, r * 0.94, Math.PI, 0, false);
    ctx.lineTo(jawW, r * 0.52);
    ctx.quadraticCurveTo(0, r * 1.14, -jawW, r * 0.52);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  if (view === 'side') {
    ctx.fillStyle = m.skin;
    ctx.beginPath();
    ctx.arc(-r * 0.44, 3, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Inner ear line
    ctx.strokeStyle = 'rgba(92,42,20,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-r * 0.42, 3, 2.8, Math.PI * 0.2, Math.PI * 1.3);
    ctx.stroke();
  } else {
    // Subtle front nose bridge shadow
    ctx.strokeStyle = 'rgba(110, 56, 30, 0.36)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-1.5, 5.5);
    ctx.lineTo(1.5, 5.8);
    ctx.stroke();
  }

  // Effort cheek flush
  if (flush > 0.18 || isEffort) {
    ctx.fillStyle = `rgba(242, 78, 62, ${clamp(Math.max(flush * 0.32, isEffort ? 0.24 : 0), 0, 0.35)})`;
    if (view === 'side') {
      ctx.beginPath();
      ctx.ellipse(r * 0.34, 6, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-r * 0.48, 6, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.48, 6, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hair style (from equipped shop item)
  ctx.fillStyle = m.hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (equipped.hair === 'mohawk') {
    ctx.moveTo(-r * 0.45, -r * 0.72);
    ctx.lineTo(-r * 0.3, -r * 1.52);
    ctx.lineTo(r * 0.08, -r * 1.18);
    ctx.lineTo(r * 0.48, -r * 1.58);
    ctx.lineTo(r * 0.72, -r * 0.75);
    ctx.closePath();
  } else if (equipped.hair === 'spiky') {
    ctx.moveTo(-r * 0.98, -r * 0.12);
    ctx.lineTo(-r * 1.05, -r * 0.85);
    ctx.lineTo(-r * 0.45, -r * 0.85);
    ctx.lineTo(-r * 0.22, -r * 1.44);
    ctx.lineTo(r * 0.15, -r * 1.0);
    ctx.lineTo(r * 0.56, -r * 1.4);
    ctx.lineTo(r * 0.95, -r * 0.72);
    ctx.lineTo(r * 0.92, -r * 0.22);
    ctx.closePath();
  } else {
    ctx.arc(view === 'side' ? -r * 0.1 : 0, -r * 0.36, r * 0.98, Math.PI * 0.92, Math.PI * 0.02, false);
    ctx.lineTo(r * 0.84, -r * 0.48);
    ctx.quadraticCurveTo(r * 0.2, -r * 0.92, -r * 0.55, -r * 0.44);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -r * 0.46, r * 0.65, -Math.PI * 0.78, -Math.PI * 0.38);
  ctx.stroke();

  // Iconic athletic headband
  ctx.fillStyle = state.megaPump ? '#F7B801' : '#E11D48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(-r * 0.94, -r * 0.58, r * 1.88, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Eyes / Sunglasses
  const eyeY = -1.5;
  const isBlinking = blinkAmount > 0.65;
  if (hasShades) {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#F7B801';
    ctx.lineWidth = 2;
    if (view === 'side') {
      ctx.beginPath();
      ctx.roundRect(0.5, eyeY - 5.5, r * 0.78, 10.5, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(-15, eyeY - 5.5, 12.5, 10, 3);
      ctx.roundRect(2.5, eyeY - 5.5, 12.5, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2.5, eyeY - 1);
      ctx.lineTo(2.5, eyeY - 1);
      ctx.stroke();
    }
  } else if (isBlinking) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(4, eyeY);
      ctx.lineTo(13, eyeY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-11, eyeY);
      ctx.lineTo(-4, eyeY);
      ctx.moveTo(4, eyeY);
      ctx.lineTo(11, eyeY);
      ctx.stroke();
    }
  } else {
    // Natural confident athletic eyes (relaxed upper lid, warm iris — never bug-eyed!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    if (view === 'side') {
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.ellipse(r * 0.36, eyeY, 4.1, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2B1F1B';
      ctx.beginPath();
      ctx.arc(r * 0.44, eyeY + 0.2, 1.85, 0, Math.PI * 2);
      ctx.fill();
      // Crisp upper lash line
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.16, eyeY - 2.3);
      ctx.lineTo(r * 0.58, eyeY - 2.0);
      ctx.stroke();
    } else {
      for (const ex of [-7.4, 7.4]) {
        ctx.fillStyle = '#FFFDF5';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 3.9, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#2B1F1B';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 0.2, 1.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFDF5';
        ctx.beginPath();
        ctx.arc(ex - 0.7, eyeY - 0.6, 0.75, 0, Math.PI * 2);
        ctx.fill();
        // Confident upper eyelid line
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 4.2, eyeY - 1.9);
        ctx.quadraticCurveTo(ex, eyeY - 3.6, ex + 4.2, eyeY - 1.9);
        ctx.stroke();
      }
    }
  }

  // Intense focused eyebrows
  ctx.strokeStyle = m.hairColor;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  if (view === 'side') {
    ctx.beginPath();
    ctx.moveTo(r * 0.14, eyeY - (isEffort ? 6.0 : 7.2));
    ctx.lineTo(r * 0.62, eyeY - (isEffort ? 4.2 : 6.8));
    ctx.stroke();
  } else {
    const tilt = isEffort ? 2.4 : isHyped ? -1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(-12.4, eyeY - 6.8 - tilt * 0.45);
    ctx.lineTo(-3.4, eyeY - 6.8 + tilt);
    ctx.moveTo(3.4, eyeY - 6.8 + tilt);
    ctx.lineTo(12.4, eyeY - 6.8 - tilt * 0.45);
    ctx.stroke();
  }

  // Expressive natural mouth
  const mx = view === 'side' ? r * 0.42 : 0;
  const my = r * 0.46;
  if (isEffort && shakeAmount > 0.35) {
    // Only grimace showing teeth under real heavy strain!
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(mx - (view === 'side' ? 5 : 6.8), my - 2.6, view === 'side' ? 10 : 13.6, 5.4, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - (view === 'side' ? 4 : 5.5), my + 0.1);
    ctx.lineTo(mx + (view === 'side' ? 4 : 5.5), my + 0.1);
    ctx.stroke();
  } else if (isEffort) {
    // Focused determined set jaw mouth
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 5.5, my + 0.8);
    ctx.quadraticCurveTo(mx, my - 1.2, mx + 5.5, my + 0.8);
    ctx.stroke();
  } else if (isHyped) {
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(mx, my, 7.0, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isTired) {
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(mx, my + 1, 4.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Relaxed confident athletic smirk
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 5.8, my - 0.5);
    ctx.quadraticCurveTo(mx, my + 3.4, mx + 6.2, my - 1.4);
    ctx.stroke();
  }

  // Sweat droplets flying off temples
  if (sweat > 0.34) {
    const drops = sweat > 0.7 ? 3 : 2;
    for (let i = 0; i < drops; i++) {
      const cyc = (time * (2.2 + i * 0.5) + i * 0.33) % 1;
      const sx = (view === 'side' ? -6 : i % 2 === 0 ? -r - 3 : r + 3) + (i % 2 === 0 ? -1 : 1) * cyc * 14;
      const sy = -r * 0.4 + cyc * cyc * 28;
      ctx.save();
      ctx.globalAlpha = (1 - cyc) * clamp(sweat, 0, 1);
      ctx.fillStyle = '#7DD3FC';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Draws the powerfully sculpted V-taper torso with 3D lighting, collarbone,
 * deep shadowed pecs, individual rounded ab tiles, obliques, serratus & belt!
 */
export function drawTorso(
  ctx: CanvasRenderingContext2D,
  pelvis: Vec2,
  neckBase: Vec2,
  m: BodyMetrics,
  state: CharacterRenderState,
  view: 'front' | 'side' = 'front',
  chestFlex = 0
): { leftShoulder: Vec2; rightShoulder: Vec2; headCenter: Vec2; chestCenter: Vec2 } {
  const dx = neckBase.x - pelvis.x;
  const dy = neckBase.y - pelvis.y;
  const len = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx) + Math.PI / 2;

  const isShirtless = m.topStyle === 'shirtless';
  const topColor =
    m.topStyle === 'red_tank'
      ? '#E11D48'
      : m.topStyle === 'gold_stringer'
      ? '#F7B801'
      : '#2E86DE';
  const topShade =
    m.topStyle === 'red_tank'
      ? '#9F1239'
      : m.topStyle === 'gold_stringer'
      ? '#B45309'
      : '#1E40AF';

  const wTop =
    view === 'side' ? lerp(18.5, 33, m.chestG * 0.68 + m.overallG * 0.32) * (1 + m.pumpBoost * 0.52) : m.shoulderHalfW;
  const wBot = view === 'side' ? lerp(14.5, 22.5, m.overallG * 0.58 + m.coreG * 0.42) : m.waistHalfW;
  const pecDepth = lerp(2.5, 14.5, m.chestG) * (1 + chestFlex * 0.38 + m.pumpBoost * 0.65);

  ctx.save();
  ctx.translate(pelvis.x, pelvis.y);
  ctx.rotate(angle);

  // Athletic shorts waistband & sculpted hip frame
  ctx.fillStyle = m.shortsColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-wBot - 2, -14, (wBot + 2) * 2, 26, 9);
  ctx.fill();
  ctx.stroke();

  // Rising muscular trapezius muscles (huge & proud!)
  if (view === 'front' && (isShirtless || m.topStyle === 'gold_stringer' || m.topStyle === 'red_tank')) {
    const trapH = lerp(7, 21, m.chestG * 0.48 + m.armsG * 0.52);
    const tGrad = ctx.createLinearGradient(-wTop * 0.6, -len - trapH, wTop * 0.6, -len);
    tGrad.addColorStop(0, m.skinLight);
    tGrad.addColorStop(0.5, m.skin);
    tGrad.addColorStop(1, m.skinDark);
    ctx.fillStyle = tGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.78, -len + 6);
    ctx.quadraticCurveTo(-wTop * 0.34, -len - trapH * 0.85, -m.neckHalfW, -len - trapH);
    ctx.lineTo(m.neckHalfW, -len - trapH);
    ctx.quadraticCurveTo(wTop * 0.34, -len - trapH * 0.85, wTop * 0.78, -len + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main dramatic V-taper torso path stored in Path2D (NEVER loses outer contour after clip!)
  const torsoPath = new Path2D();
  if (view === 'side') {
    torsoPath.moveTo(-wBot * 0.85, -4);
    torsoPath.quadraticCurveTo(-wBot * 1.18, -len * 0.46, -wTop * 0.88, -len);
    torsoPath.lineTo(wTop * 0.82, -len);
    torsoPath.quadraticCurveTo(wTop * 0.96 + pecDepth, -len * 0.72, wTop * 0.72 + pecDepth * 0.42, -len * 0.48);
    torsoPath.quadraticCurveTo(wBot * 0.98, -len * 0.2, wBot * 0.94, -4);
    torsoPath.closePath();
  } else {
    torsoPath.moveTo(-wBot, -4);
    torsoPath.quadraticCurveTo(-lerp(wBot, wTop, 0.52), -len * 0.54, -wTop, -len + 4);
    torsoPath.quadraticCurveTo(0, -len - 9, wTop, -len + 4);
    torsoPath.quadraticCurveTo(lerp(wBot, wTop, 0.52), -len * 0.54, wBot, -4);
    torsoPath.closePath();
  }

  // 3D directional studio gradient across torso
  const bodyGrad = ctx.createLinearGradient(-wTop, -len, wTop, -4);
  if (isShirtless) {
    bodyGrad.addColorStop(0, m.skinLight);
    bodyGrad.addColorStop(0.32, m.skin);
    bodyGrad.addColorStop(0.75, m.skin);
    bodyGrad.addColorStop(1, m.skinDark);
  } else {
    bodyGrad.addColorStop(0, blendHex(topColor, '#FFFFFF', 0.16));
    bodyGrad.addColorStop(0.45, topColor);
    bodyGrad.addColorStop(1, topShade);
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill(torsoPath);

  // Clipped sculpted anatomy!
  ctx.save();
  ctx.clip(torsoPath);

  if (isShirtless) {
    // Deep lat-wing contour shadows on left & right sides
    if (view === 'front') {
      ctx.fillStyle = m.skinDark;
      ctx.globalAlpha = lerp(0.14, 0.42, m.overallG);
      ctx.beginPath();
      ctx.moveTo(-wTop, -len);
      ctx.quadraticCurveTo(-wTop * 0.58, -len * 0.56, -wBot * 0.85, -4);
      ctx.lineTo(-wTop - 12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(wTop, -len);
      ctx.quadraticCurveTo(wTop * 0.58, -len * 0.56, wBot * 0.85, -4);
      ctx.lineTo(wTop + 12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Subtle clavicle collarbones
      ctx.strokeStyle = 'rgba(105, 48, 22, 0.36)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.58, -len + 12);
      ctx.quadraticCurveTo(-wTop * 0.25, -len + 16, -4, -len + 13);
      ctx.moveTo(wTop * 0.58, -len + 12);
      ctx.quadraticCurveTo(wTop * 0.25, -len + 16, 4, -len + 13);
      ctx.stroke();

      // --- 3D SCULPTED PECS ---
      const pecY = -len * 0.67;
      const pecW = wTop * 0.46;
      const pecH = lerp(10, 19, m.chestG);

      if (m.chestG > 0.14) {
        ctx.fillStyle = 'rgba(110, 50, 24, 0.22)';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * pecW, pecY + 1);
          ctx.quadraticCurveTo(s * pecW * 0.48, pecY + pecH + 4, s * 2, pecY + pecH * 0.6 + 3);
          ctx.quadraticCurveTo(s * pecW * 0.5, pecY + pecH * 0.5, s * pecW, pecY - 2);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.fillStyle = m.skinRim;
      ctx.globalAlpha = lerp(0.22, 0.46, m.chestG);
      ctx.beginPath();
      ctx.ellipse(-pecW * 0.48, pecY - 5, pecW * 0.52, pecH * 0.32, -0.08, 0, Math.PI * 2);
      ctx.ellipse(pecW * 0.48, pecY - 5, pecW * 0.52, pecH * 0.32, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (m.chestG > 0.16) {
        ctx.strokeStyle = 'rgba(92, 40, 18, 0.55)';
        ctx.lineWidth = lerp(1.4, 2.5, m.chestG);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-pecW, pecY);
        ctx.quadraticCurveTo(-pecW * 0.45, pecY + pecH * 0.92, -2.5, pecY + pecH * 0.55);
        ctx.moveTo(pecW, pecY);
        ctx.quadraticCurveTo(pecW * 0.45, pecY + pecH * 0.92, 2.5, pecY + pecH * 0.55);
        ctx.stroke();

        if (m.chestG > 0.36) {
          ctx.beginPath();
          ctx.moveTo(0, -len * 0.85);
          ctx.lineTo(0, pecY + pecH * 0.48);
          ctx.stroke();
        }
        if (m.chestG > 0.66) {
          ctx.strokeStyle = 'rgba(105, 48, 22, 0.28)';
          ctx.lineWidth = 1.2;
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * pecW * 0.84, pecY - 7);
            ctx.lineTo(s * pecW * 0.22, pecY - 3);
            ctx.moveTo(s * pecW * 0.8, pecY - 1);
            ctx.lineTo(s * pecW * 0.24, pecY + 3);
            ctx.stroke();
          }
        }
      }

      // --- NATURAL SOFTLY SHADED ABS (no boxy black O outlines!) ---
      const abAlpha = clamp((m.coreG - 0.18) * 0.95, 0, 0.52);
      if (abAlpha > 0.04) {
        const rows = m.coreG > 0.64 ? 3 : m.coreG > 0.38 ? 2 : 1;
        const abW = wBot * 0.46;
        const tileH = 10.2;

        // Vertical subtle centerline (linea alba)
        ctx.strokeStyle = `rgba(96, 44, 20, ${abAlpha * 0.65})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -len * 0.52);
        ctx.lineTo(0, -len * 0.52 + rows * (tileH + 2.4) - 2);
        ctx.stroke();

        for (let i = 0; i < rows; i++) {
          const ay = -len * 0.48 + i * (tileH + 2.4);
          for (const s of [-1, 1]) {
            // Soft warm highlight oval
            ctx.fillStyle = m.skinLight;
            ctx.globalAlpha = abAlpha * 0.42;
            ctx.beginPath();
            ctx.ellipse(s * (abW * 0.52), ay - 1, abW * 0.38, tileH * 0.34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;

            // Gentle curved bottom shadow crease only
            ctx.strokeStyle = `rgba(96, 44, 20, ${abAlpha * 0.72})`;
            ctx.lineWidth = lerp(1.1, 1.8, m.coreG);
            ctx.beginPath();
            ctx.moveTo(s * 2.5, ay + tileH * 0.32);
            ctx.quadraticCurveTo(s * (abW * 0.52), ay + tileH * 0.5, s * (abW - 1), ay + tileH * 0.25);
            ctx.stroke();
          }
        }

        // Subtle oblique V-cuts at high core
        if (m.coreG > 0.55) {
          ctx.strokeStyle = `rgba(96, 44, 20, ${clamp((m.coreG - 0.55) * 0.65, 0, 0.42)})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-wBot * 0.8, -28);
          ctx.lineTo(-wBot * 0.3, -10);
          ctx.moveTo(wBot * 0.8, -28);
          ctx.lineTo(wBot * 0.3, -10);
          ctx.stroke();
        }
      }
      // Subtle natural navel hint
      ctx.strokeStyle = 'rgba(92, 42, 20, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -18, 2.1, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      // Side profile sculpted back, pec shelf & abs
      ctx.fillStyle = m.skinLight;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(wTop * 0.36 + pecDepth * 0.38, -len * 0.72, 11, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (m.chestG > 0.2) {
        ctx.strokeStyle = 'rgba(92, 40, 18, 0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(wTop * 0.2, -len * 0.64);
        ctx.quadraticCurveTo(wTop * 0.68 + pecDepth * 0.5, -len * 0.6, wTop * 0.78 + pecDepth * 0.6, -len * 0.64);
        ctx.stroke();
      }
      if (m.coreG > 0.28) {
        ctx.strokeStyle = `rgba(92, 40, 18, ${clamp(m.coreG * 0.52, 0, 0.48)})`;
        ctx.lineWidth = 1.7;
        for (let i = 0; i < 3; i++) {
          const ay = -len * 0.48 + i * 12;
          ctx.beginPath();
          ctx.moveTo(wBot * 0.16, ay);
          ctx.lineTo(wBot * 0.72, ay + 1.2);
          ctx.stroke();
        }
      }
    }
  } else {
    // Shirt graphic stripe + lightning bolt
    ctx.fillStyle = m.topStyle === 'gold_stringer' ? '#1B1F2A' : '#FFFDF5';
    ctx.globalAlpha = m.topStyle === 'tee' ? 0.92 : 0.85;
    if (view === 'front') {
      ctx.fillRect(-wTop * 0.44, -len * 0.66, wTop * 0.88, 7.5);
      ctx.fillStyle = '#F7B801';
      ctx.beginPath();
      ctx.moveTo(2, -len * 0.81);
      ctx.lineTo(-5.5, -len * 0.69);
      ctx.lineTo(0, -len * 0.69);
      ctx.lineTo(-3, -len * 0.55);
      ctx.lineTo(6.5, -len * 0.71);
      ctx.lineTo(1, -len * 0.71);
      ctx.closePath();
      ctx.fill();
      if (m.chestG > 0.4) {
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-wTop * 0.5, -len * 0.56);
        ctx.quadraticCurveTo(0, -len * 0.51, wTop * 0.5, -len * 0.56);
        ctx.stroke();
      }
    } else {
      ctx.fillRect(0, -len * 0.66, wTop + 16, 6);
    }
    ctx.globalAlpha = 1;
    if (m.topStyle !== 'tee' && view === 'front') {
      ctx.fillStyle = m.skin;
      ctx.beginPath();
      ctx.ellipse(0, -len + 2, m.neckHalfW + 8, 17, 0, 0, Math.PI, false);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Bold comic torso outline tracing the EXACT outer torso contour!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.7;
  ctx.lineJoin = 'round';
  ctx.stroke(torsoPath);

  // Heavy leather lifting belt (or Champion Gold Belt!)
  if (state.equipped.accessories.includes('lifting_belt') || state.hasBeltTrophy) {
    const beltCol = state.hasBeltTrophy ? '#F7B801' : '#1E293B';
    ctx.fillStyle = beltCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-wBot - 3, -20, (wBot + 3) * 2, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(-7.5, -18.5, 15, 9);
    ctx.strokeRect(-7.5, -18.5, 15, 9);
  }

  // Gold chain resting cleanly over chest
  if (state.equipped.accessories.includes('gold_chain') && view === 'front') {
    ctx.strokeStyle = '#E5A100';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, -len + 5, lerp(14, 21, m.chestG), Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#F7B801';
    ctx.beginPath();
    ctx.arc(0, -len + 5 + lerp(14, 21, m.chestG) + 2, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const toWorld = (lx: number, ly: number): Vec2 => ({
    x: pelvis.x + lx * cosA - ly * sinA,
    y: pelvis.y + lx * sinA + ly * cosA,
  });

  return {
    leftShoulder: toWorld(view === 'side' ? 4 : -wTop + 4, -len + 10),
    rightShoulder: toWorld(view === 'side' ? 4 : wTop - 4, -len + 10),
    headCenter: toWorld(0, -len - 25),
    chestCenter: toWorld(view === 'side' ? 9 : 0, -len * 0.68),
  };
}
