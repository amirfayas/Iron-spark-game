import { CharacterRenderState } from './types';

const INK = '#1B1F2A';
const SKIN = '#F6C197';
const SKIN_SHADE = '#DF9A6F';
const SKIN_HIGH = '#FFE2C7';
const HAIR = '#3B281E';
const HAIR_HIGH = '#624130';
const SHORTS = '#263859';
const SHORTS_STRIPE = '#F24E3E';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function drawCapsuleLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  fill: string,
  shade: string,
  lineWidth = 3.2,
  bulgeMid = 0
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const midR = Math.max(r1, r2) * 0.55 + (r1 + r2) * 0.22 + bulgeMid;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.quadraticCurveTo(mx + nx * midR, my + ny * midR, x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.quadraticCurveTo(mx - nx * midR, my - ny * midR, x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();

  // Cel shade stripe along lower/outer side
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x1 - nx * (r1 * 0.15), y1 - ny * (r1 * 0.15));
  ctx.quadraticCurveTo(mx - nx * (midR * 0.15), my - ny * (midR * 0.15), x2 - nx * (r2 * 0.15), y2 - ny * (r2 * 0.15));
  ctx.lineTo(x2 - nx * r2 * 2, y2 - ny * r2 * 2);
  ctx.lineTo(x1 - nx * r1 * 2, y1 - ny * r1 * 2);
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawDumbbell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  weightRatio: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const plateH = lerp(18, 38, weightRatio);
  const plateW = lerp(7, 15, weightRatio);
  const barLen = lerp(34, 52, weightRatio);
  const plateColor =
    weightRatio > 0.78 ? '#E5A100' : weightRatio > 0.45 ? '#F24E3E' : weightRatio > 0.2 ? '#2E86DE' : '#64748B';

  // Bar
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-barLen / 2, -4, barLen, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Plates left & right (double stacked when heavy)
  const stacks = weightRatio > 0.55 ? 2 : 1;
  for (const dir of [-1, 1]) {
    for (let s = 0; s < stacks; s++) {
      const px = dir * (barLen / 2 - 4 - s * (plateW * 0.72));
      const h = s === 0 ? plateH : plateH * 0.82;
      ctx.fillStyle = s === 0 ? plateColor : '#334155';
      ctx.beginPath();
      ctx.roundRect(dir === 1 ? px - plateW * 0.5 : px - plateW * 0.5, -h / 2, plateW, h, 4);
      ctx.fill();
      ctx.stroke();

      // Highlight stripe
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(px - plateW * 0.25, -h * 0.36, plateW * 0.25, h * 0.72);
    }
  }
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

  // Subtle bar bend under heavy load
  const bend = weightRatio * 7;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-halfLen, bend);
  ctx.quadraticCurveTo(0, -bend * 0.35, halfLen, bend);
  ctx.stroke();

  ctx.strokeStyle = '#DCE4EC';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Knurling marks
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(-16, 0);
  ctx.moveTo(16, 0);
  ctx.lineTo(36, 0);
  ctx.stroke();

  const plateCount = Math.max(1, Math.min(4, 1 + Math.floor(weightRatio * 3.2)));
  const colors = ['#2E86DE', '#F24E3E', '#16B5A3', '#E5A100'];

  for (const side of [-1, 1]) {
    for (let i = 0; i < plateCount; i++) {
      const h = lerp(34, 72, Math.min(1, weightRatio + (plateCount - i) * 0.08)) - i * 8;
      const w = 13;
      const px = side * (halfLen - 16 - i * 11.5);
      const py = bend * (1 - i * 0.14);
      ctx.fillStyle = colors[(plateCount - 1 - i) % colors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px - w / 2, py - h / 2, w, h, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(px - 3, py - h * 0.36, 3.5, h * 0.72);
    }
    // Collar
    ctx.fillStyle = '#E5A100';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(side * (halfLen - 2) - 4, bend - 9, 8, 18, 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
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

function drawShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  isPro: boolean,
  tilt = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(facing, 1);

  const mainColor = isPro ? '#F24E3E' : '#475569';
  const soleColor = '#FFFDF5';

  ctx.fillStyle = mainColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -12);
  ctx.lineTo(6, -12);
  ctx.quadraticCurveTo(22, -8, 24, 2);
  ctx.lineTo(-14, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sole
  ctx.fillStyle = soleColor;
  ctx.beginPath();
  ctx.roundRect(-15, 0, 41, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Accent stripe
  ctx.fillStyle = isPro ? '#F7B801' : '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(-2, -9);
  ctx.lineTo(10, -2);
  ctx.lineTo(4, -2);
  ctx.lineTo(-7, -9);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: CharacterRenderState,
  chestNorm: number,
  tilt = 0
): void {
  const { mood, blinkAmount, flush, equipped, time, megaPump } = state;
  const jawScale = lerp(0.84, 1.12, chestNorm);
  const headR = lerp(26, 28.5, chestNorm);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Ears
  for (const s of [-1, 1]) {
    ctx.fillStyle = SKIN;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(s * (headR * 0.9), 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = SKIN_SHADE;
    ctx.beginPath();
    ctx.arc(s * (headR * 0.88), 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head shape (morphs from narrow egg-shape to square heroic jaw!)
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-headR * 0.86, -headR * 0.2);
  ctx.quadraticCurveTo(-headR * 0.88, -headR * 1.05, 0, -headR * 1.05);
  ctx.quadraticCurveTo(headR * 0.88, -headR * 1.05, headR * 0.86, -headR * 0.2);
  ctx.quadraticCurveTo(headR * 0.84 * jawScale, headR * 0.78, 0, headR * 0.92);
  ctx.quadraticCurveTo(-headR * 0.84 * jawScale, headR * 0.78, -headR * 0.86, -headR * 0.2);
  ctx.closePath();
  ctx.fill();

  // Flush redness when straining/hyped
  if (flush > 0.05) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = `rgba(242, 78, 62, ${flush * 0.36})`;
    ctx.fillRect(-headR, -headR * 0.3, headR * 2, headR * 1.3);
    ctx.restore();
  }

  // Side cheek cel shadow
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SKIN_SHADE;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(headR * 0.72, headR * 0.15, headR * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outline again cleanly
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-headR * 0.86, -headR * 0.2);
  ctx.quadraticCurveTo(-headR * 0.88, -headR * 1.05, 0, -headR * 1.05);
  ctx.quadraticCurveTo(headR * 0.88, -headR * 1.05, headR * 0.86, -headR * 0.2);
  ctx.quadraticCurveTo(headR * 0.84 * jawScale, headR * 0.78, 0, headR * 0.92);
  ctx.quadraticCurveTo(-headR * 0.84 * jawScale, headR * 0.78, -headR * 0.86, -headR * 0.2);
  ctx.closePath();
  ctx.stroke();

  // Effort vein pop on forehead
  if (mood === 'strain' || megaPump) {
    ctx.save();
    ctx.translate(10, -14);
    const pulse = 1 + Math.sin(time * 24) * 0.14;
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#E03131';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-1, -1, -2, -5);
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(1, -1, 2, -5);
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(-1, 1, -2, 5);
    ctx.moveTo(4, 2);
    ctx.quadraticCurveTo(1, 1, 2, 5);
    ctx.stroke();
    ctx.restore();
  }

  // Hair styles
  ctx.fillStyle = HAIR;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (equipped.hair === 'nerd') {
    ctx.moveTo(-headR * 0.92, -6);
    ctx.quadraticCurveTo(-headR * 1.0, -headR * 1.15, -4, -headR * 1.12);
    ctx.quadraticCurveTo(18, -headR * 1.24, headR * 0.95, -headR * 0.55);
    ctx.lineTo(headR * 0.85, -8);
    ctx.lineTo(14, -15);
    ctx.lineTo(2, -10);
    ctx.lineTo(-11, -17);
    ctx.lineTo(-headR * 0.82, -5);
    ctx.closePath();
  } else if (equipped.hair === 'spiky') {
    ctx.moveTo(-headR * 0.9, -8);
    ctx.lineTo(-headR * 0.98, -26);
    ctx.lineTo(-14, -21);
    ctx.lineTo(-10, -40);
    ctx.lineTo(2, -26);
    ctx.lineTo(12, -43);
    ctx.lineTo(18, -24);
    ctx.lineTo(headR * 1.06, -30);
    ctx.lineTo(headR * 0.86, -8);
    ctx.lineTo(8, -14);
    ctx.lineTo(-8, -14);
    ctx.closePath();
  } else if (equipped.hair === 'slick') {
    ctx.moveTo(-headR * 0.92, -6);
    ctx.quadraticCurveTo(-headR * 0.95, -headR * 1.22, -2, -headR * 1.15);
    ctx.quadraticCurveTo(headR * 0.98, -headR * 1.26, headR * 1.05, -headR * 0.65);
    ctx.quadraticCurveTo(headR * 0.9, -12, headR * 0.65, -13);
    ctx.quadraticCurveTo(0, -18, -headR * 0.82, -6);
    ctx.closePath();
  } else {
    // Mohawk!
    ctx.fillStyle = '#F24E3E';
    ctx.moveTo(-10, -18);
    ctx.lineTo(-14, -44);
    ctx.lineTo(-2, -34);
    ctx.lineTo(3, -50);
    ctx.lineTo(12, -32);
    ctx.lineTo(16, -20);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Hair shine arc
  ctx.strokeStyle = equipped.hair === 'mohawk' ? '#FF877A' : HAIR_HIGH;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -headR * 0.55, headR * 0.42, Math.PI * 1.15, Math.PI * 1.65);
  ctx.stroke();

  // Headband accessory
  if (equipped.accessories.includes('headband')) {
    ctx.fillStyle = megaPump ? '#F7B801' : '#F24E3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.92, -16, headR * 1.84, 9, 4);
    ctx.fill();
    ctx.stroke();
    // Little stripe
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(-headR * 0.82, -12.5, headR * 1.64, 2.2);

    // Floppy tail swaying behind ear
    const wave = Math.sin(time * 9) * 5;
    ctx.fillStyle = megaPump ? '#F7B801' : '#F24E3E';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.86, -13);
    ctx.quadraticCurveTo(-headR - 14, -10 + wave, -headR - 18, -2 + wave);
    ctx.lineTo(-headR - 10, 4 + wave);
    ctx.quadraticCurveTo(-headR - 8, -4 + wave, -headR * 0.86, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes / sunglasses
  if (equipped.accessories.includes('sunglasses')) {
    ctx.fillStyle = '#1B1F2A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    // Left lens
    ctx.beginPath();
    ctx.roundRect(-19, -5, 16, 11, 3);
    ctx.fill();
    ctx.stroke();
    // Right lens
    ctx.beginPath();
    ctx.roundRect(3, -5, 16, 11, 3);
    ctx.fill();
    ctx.stroke();
    // Bridge
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.lineTo(3, -2);
    ctx.stroke();
    // Glint
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.lineTo(-10, 4);
    ctx.moveTo(7, -3);
    ctx.lineTo(12, 4);
    ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      const ex = s * 9.5;
      const ey = -1;
      if (mood === 'strain') {
        // Squeezed > < eyes!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - s * 4, ey - 3.5);
        ctx.lineTo(ex + s * 3.5, ey);
        ctx.lineTo(ex - s * 4, ey + 3.5);
        ctx.stroke();
      } else if (mood === 'dizzy') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let t = 0; t < Math.PI * 3.5; t += 0.3) {
          const sr = t * 0.65;
          const sx = ex + Math.cos(t + time * 5) * sr;
          const sy = ey + Math.sin(t + time * 5) * sr;
          if (t === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      } else if (blinkAmount > 0.7) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(ex - 5, ey + 1);
        ctx.quadraticCurveTo(ex, ey + 3, ex + 5, ey + 1);
        ctx.stroke();
      } else {
        const eyeH = mood === 'hyped' || mood === 'nervous' ? 8.5 : 7;
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 6, eyeH * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pupil (golden glow during Mega Pump!)
        const pupilR = mood === 'nervous' ? 2.1 : 3.1;
        ctx.fillStyle = megaPump ? '#F7B801' : INK;
        ctx.beginPath();
        ctx.arc(ex + (mood === 'confident' ? 0.5 : 0), ey + 0.5, pupilR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 1, ey - 1.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Eyebrows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const bx = s * 9.5;
    let dyOuter = -8;
    let dyInner = -8;
    if (mood === 'nervous' || mood === 'tired') {
      dyOuter = -6;
      dyInner = -10.5;
    } else if (mood === 'effort' || mood === 'strain' || mood === 'hyped') {
      dyOuter = -11;
      dyInner = -5.5;
    } else if (mood === 'confident') {
      dyOuter = -9.5;
      dyInner = -7.5;
    }
    ctx.beginPath();
    ctx.moveTo(bx + s * 6, dyOuter);
    ctx.lineTo(bx - s * 5.5, dyInner);
    ctx.stroke();
  }

  // Nose
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(3, 6.5, -1, 7.5);
  ctx.stroke();

  // Mouth
  ctx.save();
  ctx.translate(0, 14.5);
  if (mood === 'strain') {
    // Clenched grit teeth!
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-10, -4.5, 20, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(-3.5, -4.5);
    ctx.lineTo(-3.5, 4.5);
    ctx.moveTo(3.5, -4.5);
    ctx.lineTo(3.5, 4.5);
    ctx.stroke();
  } else if (mood === 'hyped') {
    // Roaring victory shout!
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -1, 9.5, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(-7, -1, 14, 3);
    ctx.fillStyle = '#F24E3E';
    ctx.beginPath();
    ctx.ellipse(0, 5.5, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'confident') {
    // Smug grin
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(2, 6, 11, -3);
    ctx.stroke();
    // Little cheek dimple
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -5);
    ctx.lineTo(12.5, -2.5);
    ctx.stroke();
  } else if (mood === 'nervous') {
    // Wobbly nervous mouth
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(-4, -2, 0, 2);
    ctx.quadraticCurveTo(4, 6, 8, 1);
    ctx.stroke();
  } else if (mood === 'tired' || mood === 'dizzy') {
    // Panting mouth with tongue out
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 1, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.ellipse(2, 5.5, 4, 4.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Friendly smile
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.quadraticCurveTo(0, 5.5, 7, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Sweat bead sliding down temple
  if (state.sweat > 0.25) {
    const sy = -12 + ((time * 32) % 24);
    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.68, sy - 5);
    ctx.quadraticCurveTo(-headR * 0.68 + 4.5, sy + 2, -headR * 0.68, sy + 5);
    ctx.quadraticCurveTo(-headR * 0.68 - 4.5, sy + 2, -headR * 0.68, sy - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  hipY: number,
  shoulderY: number,
  shoulderHalf: number,
  waistHalf: number,
  state: CharacterRenderState,
  chestNorm: number,
  coreNorm: number
): void {
  const { equipped, hasBeltTrophy, megaPump } = state;

  // Neck & Traps morphing!
  const neckHalf = lerp(8.5, 19, chestNorm);
  const trapLift = lerp(0, 14, chestNorm);
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-shoulderHalf * 0.62, shoulderY + 6);
  ctx.quadraticCurveTo(-neckHalf * 1.15, shoulderY - trapLift, -neckHalf * 0.85, shoulderY - 22 - trapLift * 0.3);
  ctx.lineTo(neckHalf * 0.85, shoulderY - 22 - trapLift * 0.3);
  ctx.quadraticCurveTo(neckHalf * 1.15, shoulderY - trapLift, shoulderHalf * 0.62, shoulderY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main torso polygon (skin base)
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.moveTo(-shoulderHalf, shoulderY + 4);
  ctx.quadraticCurveTo(-shoulderHalf * 1.05, lerp(shoulderY, hipY, 0.36), -waistHalf, hipY);
  ctx.lineTo(waistHalf, hipY);
  ctx.quadraticCurveTo(shoulderHalf * 1.05, lerp(shoulderY, hipY, 0.36), shoulderHalf, shoulderY + 4);
  ctx.quadraticCurveTo(0, shoulderY - 12, -shoulderHalf, shoulderY + 4);
  ctx.closePath();
  ctx.fill();

  // Cel shading on right/lower side of torso
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SKIN_SHADE;
  ctx.globalAlpha = 0.34;
  ctx.fillRect(waistHalf * 0.32, shoulderY - 20, shoulderHalf, hipY - shoulderY + 30);
  // Highlight on left pec
  ctx.fillStyle = SKIN_HIGH;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(-shoulderHalf * 0.32, shoulderY + 18, shoulderHalf * 0.32, 16, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outline torso
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-shoulderHalf, shoulderY + 4);
  ctx.quadraticCurveTo(-shoulderHalf * 1.05, lerp(shoulderY, hipY, 0.36), -waistHalf, hipY);
  ctx.lineTo(waistHalf, hipY);
  ctx.quadraticCurveTo(shoulderHalf * 1.05, lerp(shoulderY, hipY, 0.36), shoulderHalf, shoulderY + 4);
  ctx.quadraticCurveTo(0, shoulderY - 12, -shoulderHalf, shoulderY + 4);
  ctx.closePath();
  ctx.stroke();

  // Shirt / Tank overlay
  if (equipped.top !== 'shirtless') {
    const isOversized = equipped.top === 'oversized_tee';
    const isGold = equipped.top === 'gold_stringer';
    ctx.fillStyle = isOversized ? '#CBD5E1' : isGold ? '#F7B801' : '#F24E3E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    ctx.beginPath();
    if (isOversized) {
      const extraW = lerp(12, 2, chestNorm);
      ctx.moveTo(-shoulderHalf - extraW, shoulderY + 6);
      ctx.lineTo(-waistHalf - extraW * 0.85, hipY + 2);
      ctx.lineTo(waistHalf + extraW * 0.85, hipY + 2);
      ctx.lineTo(shoulderHalf + extraW, shoulderY + 6);
      ctx.lineTo(shoulderHalf * 0.48, shoulderY - 6);
      ctx.quadraticCurveTo(0, shoulderY + 10, -shoulderHalf * 0.48, shoulderY - 6);
      ctx.closePath();
    } else if (isGold) {
      // Deep stringer tank showing chest/lats!
      ctx.moveTo(-shoulderHalf * 0.42, shoulderY - 3);
      ctx.quadraticCurveTo(-waistHalf * 0.88, shoulderY + 34, -waistHalf, hipY);
      ctx.lineTo(waistHalf, hipY);
      ctx.quadraticCurveTo(waistHalf * 0.88, shoulderY + 34, shoulderHalf * 0.42, shoulderY - 3);
      ctx.lineTo(shoulderHalf * 0.25, shoulderY - 3);
      ctx.quadraticCurveTo(0, shoulderY + 30, -shoulderHalf * 0.25, shoulderY - 3);
      ctx.closePath();
    } else {
      // Fitted red tank
      ctx.moveTo(-shoulderHalf * 0.65, shoulderY - 3);
      ctx.quadraticCurveTo(-waistHalf * 1.08, shoulderY + 24, -waistHalf * 1.01, hipY);
      ctx.lineTo(waistHalf * 1.01, hipY);
      ctx.quadraticCurveTo(waistHalf * 1.08, shoulderY + 24, shoulderHalf * 0.65, shoulderY - 3);
      ctx.lineTo(shoulderHalf * 0.36, shoulderY - 4);
      ctx.quadraticCurveTo(0, shoulderY + 16, -shoulderHalf * 0.36, shoulderY - 4);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Subtle graphic lightning bolt on tank
    if (!isOversized) {
      ctx.fillStyle = isGold ? '#1B1F2A' : '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(4, shoulderY + 28);
      ctx.lineTo(-5, shoulderY + 46);
      ctx.lineTo(1, shoulderY + 46);
      ctx.lineTo(-4, shoulderY + 64);
      ctx.lineTo(8, shoulderY + 42);
      ctx.lineTo(2, shoulderY + 42);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Pectorals (visible when shirtless or gold stringer!)
  const showChestLines = equipped.top === 'shirtless' || equipped.top === 'gold_stringer';
  if (showChestLines) {
    const pecY = shoulderY + lerp(20, 34, chestNorm);
    const pecW = lerp(10, shoulderHalf * 0.72, chestNorm);
    ctx.strokeStyle = INK;
    ctx.lineWidth = lerp(1.5, 3, chestNorm);
    ctx.lineCap = 'round';
    if (chestNorm < 0.16 && equipped.top === 'shirtless') {
      // Funny skinny ribs!
      ctx.globalAlpha = 0.4;
      for (let r = 0; r < 3; r++) {
        const ry = shoulderY + 36 + r * 11;
        ctx.beginPath();
        ctx.moveTo(-14, ry);
        ctx.lineTo(-4, ry + 2);
        ctx.moveTo(14, ry);
        ctx.lineTo(4, ry + 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (chestNorm >= 0.12) {
      ctx.beginPath();
      ctx.moveTo(0, shoulderY + 12);
      ctx.lineTo(0, pecY + 3);
      ctx.moveTo(-pecW, pecY - 6);
      ctx.quadraticCurveTo(-pecW * 0.5, pecY + lerp(3, 10, chestNorm), -1, pecY + 2);
      ctx.moveTo(pecW, pecY - 6);
      ctx.quadraticCurveTo(pecW * 0.5, pecY + lerp(3, 10, chestNorm), 1, pecY + 2);
      ctx.stroke();
    }
  }

  // Abs (visible when shirtless & coreNorm > 0.18!)
  if (equipped.top === 'shirtless' && coreNorm > 0.18) {
    const rows = coreNorm > 0.72 ? 3 : coreNorm > 0.4 ? 2 : 1;
    const abTop = shoulderY + lerp(36, 48, chestNorm);
    const abW = lerp(8, 15, coreNorm);
    ctx.strokeStyle = INK;
    ctx.globalAlpha = clamp((coreNorm - 0.14) * 1.4, 0.25, 0.92);
    ctx.lineWidth = lerp(1.5, 2.5, coreNorm);
    // Center line
    ctx.beginPath();
    ctx.moveTo(0, abTop);
    ctx.lineTo(0, Math.min(hipY - 8, abTop + rows * 16));
    ctx.stroke();
    for (let r = 0; r < rows; r++) {
      const ry = abTop + r * 15;
      if (ry > hipY - 12) break;
      ctx.beginPath();
      ctx.roundRect(-abW, ry, abW - 2, 11, 4);
      ctx.roundRect(2, ry, abW - 2, 11, 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Gold chain accessory
  if (equipped.accessories.includes('gold_chain')) {
    ctx.strokeStyle = '#E5A100';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, shoulderY - 4, lerp(16, 26, chestNorm), Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Pendant
    ctx.fillStyle = '#F7B801';
    ctx.beginPath();
    ctx.arc(0, shoulderY + lerp(16, 26, chestNorm), 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Lifting Belt / Championship Belt
  if (hasBeltTrophy) {
    ctx.fillStyle = '#2B2D42';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-waistHalf - 3, hipY - 13, (waistHalf + 3) * 2, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7B801';
    ctx.beginPath();
    ctx.ellipse(0, hipY - 5.5, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, 0, hipY - 5.5, 6, '#FFFDF5');
  } else if (equipped.accessories.includes('lifting_belt')) {
    ctx.fillStyle = '#7C4A22';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-waistHalf - 2, hipY - 12, (waistHalf + 2) * 2, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(-9, hipY - 10, 18, 9, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Shorts
  ctx.fillStyle = SHORTS;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-waistHalf - 1, hipY - 1);
  ctx.lineTo(waistHalf + 1, hipY - 1);
  ctx.lineTo(waistHalf + 8, hipY + 30);
  ctx.lineTo(4, hipY + 30);
  ctx.lineTo(0, hipY + 14);
  ctx.lineTo(-4, hipY + 30);
  ctx.lineTo(-waistHalf - 8, hipY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shorts athletic side stripes
  ctx.fillStyle = megaPump ? '#F7B801' : SHORTS_STRIPE;
  ctx.fillRect(-waistHalf - 2, hipY + 2, 5, 25);
  ctx.fillRect(waistHalf - 3, hipY + 2, 5, 25);
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  hx: number,
  hy: number,
  armNorm: number,
  pumpBoost: number,
  hasWraps: boolean,
  flexPeak = 0,
  showVein = false
): void {
  const deltR = lerp(8.5, 25, armNorm) + pumpBoost * 3.5;
  const upperR1 = lerp(6.5, 21, armNorm) + pumpBoost * 3;
  const upperR2 = lerp(5.5, 16, armNorm) + pumpBoost * 1.5;
  const foreR1 = lerp(5.5, 14.5, armNorm) + pumpBoost * 1.5;
  const foreR2 = lerp(4.5, 10, armNorm);

  // Upper arm with dynamic bicep bulge!
  drawCapsuleLimb(
    ctx,
    sx,
    sy,
    ex,
    ey,
    upperR1,
    upperR2,
    SKIN,
    SKIN_SHADE,
    3.2,
    lerp(0.5, 8.5, armNorm) + flexPeak * lerp(1, 10, armNorm) + pumpBoost * 3
  );

  // Rounded shoulder deltoid cap
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(sx, sy + 2, deltR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = SKIN_HIGH;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(sx - deltR * 0.25, sy - deltR * 0.22, deltR * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Forearm
  drawCapsuleLimb(ctx, ex, ey, hx, hy, foreR1, foreR2, SKIN, SKIN_SHADE, 3.1, lerp(0, 3, armNorm));

  // Popping vascular vein at high tier / pump!
  if (showVein && armNorm > 0.35) {
    ctx.strokeStyle = '#C94A4A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const mx = (sx + ex) * 0.5;
    const my = (sy + ey) * 0.5;
    ctx.moveTo(mx - 3, my - 4);
    ctx.lineTo(mx + 2, my + 1);
    ctx.lineTo(mx - 1, my + 5);
    ctx.stroke();
  }

  // Wrist wrap
  if (hasWraps) {
    const dx = hx - ex;
    const dy = hy - ey;
    const len = Math.hypot(dx, dy) || 1;
    const wx = hx - (dx / len) * 9;
    const wy = hy - (dy / len) * 9;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = '#2E86DE';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-5, -(foreR2 + 2), 10, (foreR2 + 2) * 2, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Hand fist
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(hx, hy, lerp(6.5, 11, armNorm), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  state: CharacterRenderState
): void {
  const { time, muscles, pose, posePhase, mood, pump, megaPump, weightRatio, shakeAmount, equipped } =
    state;

  const pumpBoost = megaPump ? 1.15 : (pump / 100) * 0.55;
  const armNorm = clamp(muscles.arms / 100, 0, 1);
  const chestNorm = clamp(muscles.chest / 100, 0, 1);
  const coreNorm = clamp(muscles.core / 100, 0, 1);
  const legNorm = clamp(muscles.legs / 100, 0, 1);
  const hasWraps = equipped.accessories.includes('wrist_wraps');
  const hasProShoes = equipped.accessories.includes('power_sneakers');

  // Subtle cartoon vibration when lifting super heavy
  const jitterX = shakeAmount > 0 ? Math.sin(time * 72) * shakeAmount * 5.5 : 0;
  const jitterY = shakeAmount > 0 ? Math.cos(time * 66) * shakeAmount * 2.5 : 0;

  ctx.save();
  ctx.translate(x + jitterX, groundY + jitterY);
  ctx.scale(scale * (state.facing ?? 1), scale);

  // Mega Pump golden aura behind character!
  if (megaPump) {
    const auraPulse = 1 + Math.sin(time * 12) * 0.08;
    ctx.save();
    ctx.translate(0, -135);
    ctx.scale(auraPulse, auraPulse);
    const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, 145);
    grad.addColorStop(0, 'rgba(247, 184, 1, 0.52)');
    grad.addColorStop(0.55, 'rgba(242, 78, 62, 0.24)');
    grad.addColorStop(1, 'rgba(247, 184, 1, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 145, 0, Math.PI * 2);
    ctx.fill();

    // Electric cartoon rays
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + time * 1.4;
      const r1 = 86 + Math.sin(time * 14 + i) * 10;
      const r2 = 128 + Math.cos(time * 10 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ground drop shadow
  ctx.fillStyle = 'rgba(27, 31, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, pose === 'abs' ? 92 : lerp(42, 72, chestNorm), 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Squash & Stretch pivot at feet
  ctx.scale(state.squashX, state.squashY);

  // Dimensions morph continuously with muscle stats!
  const shoulderHalf = lerp(24, 58, chestNorm) + pumpBoost * 5.5;
  const waistHalf = lerp(19, 32, coreNorm * 0.65 + chestNorm * 0.35);
  const thighR1 = lerp(8.5, 24, legNorm) + pumpBoost * 2.5;
  const thighR2 = lerp(6.8, 17.5, legNorm);
  const calfR1 = lerp(6.8, 17, legNorm);
  const calfR2 = lerp(5, 10.5, legNorm);
  const breath = Math.sin(time * (mood === 'tired' ? 6 : 3.2)) * (mood === 'tired' ? 4.5 : 2.5);

  if (pose === 'bench') {
    // --- BENCH PRESS SCENE (Side-angled dynamic Flash view) ---
    // Bench frame
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-84, -44, 16, 48, 4);
    ctx.roundRect(68, -44, 16, 48, 4);
    ctx.fill();
    ctx.stroke();

    // Padded bench seat
    ctx.fillStyle = '#2E86DE';
    ctx.beginPath();
    ctx.roundRect(-105, -56, 210, 22, 8);
    ctx.fill();
    ctx.stroke();

    // Bench rack uprights
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-24, -182, 14, 134, 4);
    ctx.roundRect(10, -182, 14, 134, 4);
    ctx.fill();
    ctx.stroke();

    // Character legs planted on floor
    drawCapsuleLimb(ctx, -38, -56, -54, -46, thighR1, thighR2, SKIN, SKIN_SHADE, 3.2);
    drawCapsuleLimb(ctx, -54, -46, -56, -6, calfR1, calfR2, SKIN, SKIN_SHADE, 3.1);
    drawShoe(ctx, -58, -4, -1, hasProShoes);

    drawCapsuleLimb(ctx, 38, -56, 54, -46, thighR1, thighR2, SKIN, SKIN_SHADE, 3.2);
    drawCapsuleLimb(ctx, 54, -46, 56, -6, calfR1, calfR2, SKIN, SKIN_SHADE, 3.1);
    drawShoe(ctx, 58, -4, 1, hasProShoes);

    // Torso lying across bench, viewed slightly from head-on perspective
    drawTorso(ctx, -64, -124 + breath * 0.4, shoulderHalf * 0.92, waistHalf * 0.92, state, chestNorm, coreNorm);
    drawHead(ctx, 0, -152 + breath * 0.4, state, chestNorm, Math.sin(time * 2) * 0.03);

    // Barbell vertical press height from posePhase (0 = chest, 1 = locked out high!)
    const barY = lerp(-96, -218, posePhase);
    const elbowDrop = lerp(24, 6, posePhase);
    for (const s of [-1, 1]) {
      const sx = s * shoulderHalf * 0.92;
      const sy = -114 + breath * 0.4;
      const hx = s * lerp(48, 56, chestNorm);
      const hy = barY;
      const ex = s * (shoulderHalf * 0.95 + elbowDrop * 0.65);
      const ey = lerp(sy, hy, 0.5) + elbowDrop * 0.6;
      drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost, hasWraps, 0.4 + posePhase * 0.5, megaPump || pump > 50);
    }

    drawBarbell(ctx, 0, barY, 128, shakeAmount * Math.sin(time * 40) * 0.05, weightRatio);
  } else if (pose === 'abs') {
    // --- CRUNCH BLITZ ON GYM MAT ---
    // Teal mat
    ctx.fillStyle = '#16B5A3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-125, -14, 250, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-114, -10, 228, 5);

    const crunchAngle = lerp(-0.18, -1.08, posePhase);
    const hipX = -6;
    const hipY = -20;

    // Bent knees on right side
    const kneeX = 48;
    const kneeY = -88 + posePhase * 8;
    const footX = 88;
    const footY = -14;

    drawCapsuleLimb(ctx, hipX, hipY, kneeX, kneeY, thighR1, thighR2, SKIN, SKIN_SHADE, 3.2);
    drawCapsuleLimb(ctx, kneeX, kneeY, footX, footY, calfR1, calfR2, SKIN, SKIN_SHADE, 3.1);
    drawShoe(ctx, footX + 2, -12, 1, hasProShoes);

    // Rotating torso crunch!
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(crunchAngle);
    drawTorso(ctx, 0, -78, shoulderHalf * 0.72, waistHalf * 0.85, state, chestNorm, coreNorm);
    drawHead(ctx, 0, -108, state, chestNorm, 0.35 + posePhase * 0.25);

    // Hands behind head
    drawArm(ctx, -shoulderHalf * 0.65, -72, -shoulderHalf * 0.9, -98, -22, -110, armNorm, pumpBoost, hasWraps, 0.6, megaPump);
    drawArm(ctx, shoulderHalf * 0.65, -72, shoulderHalf * 0.9, -98, 22, -110, armNorm, pumpBoost, hasWraps, 0.6, megaPump);
    ctx.restore();

    // Comic ab sparkle when peaking!
    if (posePhase > 0.72) {
      drawSparkle(ctx, -18, -56, 12, '#FFE066');
      drawSparkle(ctx, 10, -40, 8, '#FFFDF5');
    }
  } else if (pose === 'treadmill') {
    // --- TURBO TREADMILL SPRINT ---
    const stride = posePhase * Math.PI * 2;

    // Treadmill base & console
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-108, -10);
    ctx.lineTo(106, -10);
    ctx.lineTo(96, -34);
    ctx.lineTo(-98, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Moving belt stripes!
    ctx.save();
    ctx.clip();
    const beltOffset = (time * lerp(180, 420, weightRatio)) % 34;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    for (let bx = -130; bx < 130; bx += 34) {
      ctx.beginPath();
      ctx.moveTo(bx - beltOffset, -34);
      ctx.lineTo(bx - beltOffset - 12, -10);
      ctx.stroke();
    }
    ctx.restore();

    // Front console pillar
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(74, -30);
    ctx.lineTo(98, -148);
    ctx.lineTo(116, -146);
    ctx.lineTo(92, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing screen
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(72, -172, 54, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16B5A3';
    ctx.fillRect(80, -162, 34, 14);

    // Runner body (leaning forward slightly!)
    const bob = Math.abs(Math.sin(stride)) * 11;
    const hipX = -10;
    const hipY = -106 - bob;

    const legA = Math.sin(stride);
    const legB = Math.sin(stride + Math.PI);

    // Back leg
    drawCapsuleLimb(ctx, hipX, hipY, hipX + legB * 34, hipY + 42, thighR1, thighR2, SKIN_SHADE, SKIN_SHADE, 3.1);
    drawCapsuleLimb(ctx, hipX + legB * 34, hipY + 42, hipX + legB * 48 - 10, -34 - Math.max(0, -legB) * 16, calfR1, calfR2, SKIN_SHADE, SKIN_SHADE, 3);
    drawShoe(ctx, hipX + legB * 48 - 10, -34 - Math.max(0, -legB) * 16, 1, hasProShoes, -legB * 0.28);

    // Torso
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(0.18);
    drawTorso(ctx, 0, -76, shoulderHalf * 0.78, waistHalf * 0.85, state, chestNorm, coreNorm);
    drawHead(ctx, 4, -108, state, chestNorm, 0.08);
    // Back arm
    drawArm(ctx, 10, -68, 10 + legA * 28, -38, 22 + legA * 34, -56, armNorm, pumpBoost, hasWraps, 0.3);
    ctx.restore();

    // Front leg
    drawCapsuleLimb(ctx, hipX, hipY, hipX + legA * 38, hipY + 42, thighR1, thighR2, SKIN, SKIN_SHADE, 3.2);
    drawCapsuleLimb(ctx, hipX + legA * 38, hipY + 42, hipX + legA * 52 - 8, -34 - Math.max(0, -legA) * 18, calfR1, calfR2, SKIN, SKIN_SHADE, 3.1);
    drawShoe(ctx, hipX + legA * 52 - 8, -34 - Math.max(0, -legA) * 18, 1, hasProShoes, -legA * 0.28);

    // Front arm
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(0.18);
    drawArm(ctx, -10, -68, -10 + legB * 30, -38, 4 + legB * 36, -54, armNorm, pumpBoost, hasWraps, 0.4, megaPump);
    ctx.restore();

    // Speed lines
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const ly = -170 + i * 38;
      const lx = -90 - ((time * 380 + i * 65) % 85);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 32, ly);
      ctx.stroke();
    }
  } else {
    // --- STANDING POSES (idle, curls, squat, flex, celebrate, exhausted, stage_pose) ---
    const squatDrop = pose === 'squat' ? posePhase * 52 : pose === 'exhausted' ? 18 : 0;
    const kneeBendOut = pose === 'squat' ? posePhase * 28 : pose === 'exhausted' ? 8 : 0;
    const hipY = -98 + squatDrop + breath * 0.4;
    const shoulderY = hipY - 78 + (pose === 'exhausted' ? 14 : 0);
    const stanceHalf = lerp(21, 36, legNorm) + (pose === 'squat' ? 10 : 0);

    // Legs
    for (const s of [-1, 1]) {
      const footX = s * (stanceHalf + 4);
      const kneeX = s * (stanceHalf * 0.92 + kneeBendOut);
      const kneeY = lerp(hipY, -10, 0.52) + squatDrop * 0.25;
      drawCapsuleLimb(ctx, s * (waistHalf * 0.56), hipY + 12, kneeX, kneeY, thighR1, thighR2, SKIN, SKIN_SHADE, 3.2, lerp(0, 6, legNorm));
      drawCapsuleLimb(ctx, kneeX, kneeY, footX, -8, calfR1, calfR2, SKIN, SKIN_SHADE, 3.1, lerp(0, 4, legNorm));
      drawShoe(ctx, footX, -6, s, hasProShoes);
    }

    // Torso
    const slouch = (1 - chestNorm) * (pose === 'idle' ? 3 : 0) + (pose === 'exhausted' ? 14 : 0);
    drawTorso(ctx, hipY, shoulderY + slouch, shoulderHalf, waistHalf, state, chestNorm, coreNorm);

    // Head
    drawHead(
      ctx,
      pose === 'exhausted' ? Math.sin(time * 4) * 3 : 0,
      shoulderY - 34 + slouch * 0.8 + breath * 0.35,
      state,
      chestNorm,
      pose === 'exhausted' ? 0.14 : pose === 'flex' ? -0.05 : Math.sin(time * 2.1) * 0.025
    );

    const veinVisible = megaPump || pump > 58 || state.tier >= 5;

    if (pose === 'curls') {
      // Alternating or synchronized big bicep curl!
      const curlL = posePhase;
      const curlR = Math.max(0, Math.min(1, posePhase * 1.02));
      for (const [s, curl] of [
        [-1, curlL],
        [1, curlR],
      ] as [number, number][]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 4 + slouch;
        const ex = s * (shoulderHalf + lerp(8, 18, armNorm));
        const ey = sy + 44;
        const hx = s * (shoulderHalf + lerp(12, 22, armNorm) - curl * 12);
        const hy = ey + lerp(44, -40, curl);
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost, hasWraps, curl, veinVisible);
        drawDumbbell(ctx, hx, hy, s * (0.2 - curl * 0.2), weightRatio);
      }
    } else if (pose === 'squat') {
      // Barbell across shoulders & hands gripping wide!
      const barY = shoulderY + 2 + slouch;
      drawBarbell(ctx, 0, barY, 134, shakeAmount * Math.sin(time * 38) * 0.04, weightRatio);
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 5 + slouch;
        const ex = s * (shoulderHalf + 26);
        const ey = sy + 32;
        const hx = s * (shoulderHalf + 42);
        const hy = barY;
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost, hasWraps, 0.55, veinVisible);
      }
    } else if (pose === 'flex' || (pose === 'stage_pose' && state.stagePoseIndex === 0)) {
      // Classic DOUBLE BICEPS FRONT POSE!
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 2;
        const ex = s * (shoulderHalf + 46);
        const ey = sy - 6;
        const hx = s * (shoulderHalf + 26);
        const hy = sy - 58;
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost + 0.15, hasWraps, 1.0, veinVisible);
      }
      if (state.tier >= 2 || megaPump) {
        drawSparkle(ctx, -shoulderHalf - 46, shoulderY - 36, 12);
        drawSparkle(ctx, shoulderHalf + 44, shoulderY - 40, 14, '#FFE066');
      }
    } else if (pose === 'stage_pose' && state.stagePoseIndex === 1) {
      // MOST MUSCULAR CRAB POSE!
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 4;
        const ex = s * (shoulderHalf + 38);
        const ey = sy + 24;
        const hx = s * 18;
        const hy = hipY - 12;
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost + 0.25, hasWraps, 1.0, true);
      }
      drawSparkle(ctx, 0, shoulderY - 2, 16, '#FFE066');
    } else if (pose === 'celebrate' || (pose === 'stage_pose' && state.stagePoseIndex === 2)) {
      // Arms raised triumphant!
      const wave = Math.sin(time * 10) * 6;
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 2;
        const ex = s * (shoulderHalf + 28);
        const ey = sy - 38;
        const hx = s * (shoulderHalf + 18);
        const hy = sy - 92 + wave;
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost + 0.1, hasWraps, 0.9, veinVisible);
      }
      drawSparkle(ctx, -shoulderHalf - 22, shoulderY - 82, 13, '#FFE066');
      drawSparkle(ctx, shoulderHalf + 22, shoulderY - 94, 15, '#FFFDF5');
    } else if (pose === 'exhausted') {
      // Hands resting slumped on knees
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 12 + slouch;
        const ex = s * (shoulderHalf + 12);
        const ey = sy + 36;
        const hx = s * (stanceHalf * 0.95);
        const hy = lerp(hipY, -10, 0.5);
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, 0, hasWraps, 0.1, false);
      }
    } else {
      // Relaxed confident idle
      const sway = Math.sin(time * 2.5) * 4;
      for (const s of [-1, 1]) {
        const sx = s * shoulderHalf;
        const sy = shoulderY + 4 + slouch;
        const out = lerp(10, 26, armNorm);
        const ex = s * (shoulderHalf + out);
        const ey = sy + 42;
        const hx = s * (shoulderHalf + out * 0.85 + sway * 0.3);
        const hy = ey + 40 + breath * 0.35;
        drawArm(ctx, sx, sy, ex, ey, hx, hy, armNorm, pumpBoost * 0.7, hasWraps, chestNorm * 0.35, veinVisible);
      }
    }
  }

  // Hit flash ring around character on perfect rep
  if (state.repFlash && state.repFlash > 0.02) {
    ctx.strokeStyle = `rgba(255, 224, 102, ${state.repFlash})`;
    ctx.lineWidth = 6 * state.repFlash;
    ctx.beginPath();
    ctx.ellipse(0, -135, 110 + (1 - state.repFlash) * 40, 145 + (1 - state.repFlash) * 40, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
