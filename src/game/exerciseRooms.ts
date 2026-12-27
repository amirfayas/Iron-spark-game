import { ExerciseId } from './types';

const INK = '#1B1F2A';

export interface ExerciseRoomParams {
  w: number;
  h: number;
  time: number;
  floorY: number;
  exercise: ExerciseId;
  weightLevel: number;
  pump: number;
  megaPump: boolean;
  repFlash: number;
  sprintSpeed: number; // 0..1 for treadmill scrolling
  combo: number;
  hasLights: boolean;
  hasMirrors: boolean;
  profileName: string;
}

type RoomTheme = 'arms' | 'chest' | 'upper' | 'legs' | 'core' | 'cardio';

export function getRoomTheme(ex: ExerciseId): RoomTheme {
  switch (ex) {
    case 'curls':
    case 'cable_push':
      return 'arms';
    case 'bench':
    case 'db_bench':
    case 'pec_fly':
      return 'chest';
    case 'ohp':
    case 'lat_pulldown':
      return 'upper';
    case 'squat':
    case 'leg_press':
    case 'leg_ext':
    case 'calf_raise':
      return 'legs';
    case 'abs':
    case 'hanging_raise':
      return 'core';
    case 'treadmill':
      return 'cardio';
  }
}

export function getExerciseRoomTitle(ex: ExerciseId): { studio: string; subtitle: string; color: string } {
  switch (ex) {
    case 'curls':
      return { studio: 'IRON ARM PIT', subtitle: 'Peak Bicep Isolation', color: '#F24E3E' };
    case 'cable_push':
      return { studio: 'IRON ARM PIT', subtitle: 'Cable Tricep Extension', color: '#E11D48' };
    case 'bench':
      return { studio: 'POWER PRESS STUDIO', subtitle: 'Heavy Barbell Bench', color: '#2E86DE' };
    case 'db_bench':
      return { studio: 'POWER PRESS STUDIO', subtitle: 'Free-Weight Dumbbell Press', color: '#3B82F6' };
    case 'pec_fly':
      return { studio: 'POWER PRESS STUDIO', subtitle: 'Full Chest Squeeze', color: '#0284C7' };
    case 'ohp':
      return { studio: 'TITAN STRENGTH BAY', subtitle: 'Vertical Shoulder Lockout', color: '#9333EA' };
    case 'lat_pulldown':
      return { studio: 'TITAN STRENGTH BAY', subtitle: 'Wide-Grip Back Pull', color: '#6366F1' };
    case 'squat':
      return { studio: 'HEAVY LEG VAULT', subtitle: 'Olympic Power Squat', color: '#16B5A3' };
    case 'leg_press':
      return { studio: 'HEAVY LEG VAULT', subtitle: '45° Quad Drive Sled', color: '#0D9488' };
    case 'leg_ext':
      return { studio: 'HEAVY LEG VAULT', subtitle: 'Precision Quad Isolation', color: '#14B8A6' };
    case 'calf_raise':
      return { studio: 'HEAVY LEG VAULT', subtitle: 'Explosive Calf Extension', color: '#06B6D4' };
    case 'abs':
      return { studio: 'CORE CONDITIONING STUDIO', subtitle: 'Rhythm Crunch Mat', color: '#F26419' };
    case 'hanging_raise':
      return { studio: 'CORE CONDITIONING STUDIO', subtitle: 'Power Tower Leg Raise', color: '#EA580C' };
    case 'treadmill':
      return { studio: 'TURBO SPRINT TUNNEL', subtitle: 'Velocity Track Deck', color: '#E5A100' };
  }
}

export function drawExerciseRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const theme = getRoomTheme(p.exercise);
  ctx.save();

  switch (theme) {
    case 'arms':
      drawArmsRoom(ctx, p);
      break;
    case 'chest':
      drawChestRoom(ctx, p);
      break;
    case 'upper':
      drawUpperRoom(ctx, p);
      break;
    case 'legs':
      drawLegsRoom(ctx, p);
      break;
    case 'core':
      drawCoreRoom(ctx, p);
      break;
    case 'cardio':
      drawCardioTunnel(ctx, p);
      break;
  }

  // Reactive rep flash & mega-pump edge aura so the whole room feels ALIVE on big reps!
  if (p.repFlash > 0.04) {
    const cx = p.w / 2;
    const cy = p.floorY * 0.56;
    const rad = Math.max(p.w, p.h) * 0.58;
    const fg = ctx.createRadialGradient(cx, cy, 40, cx, cy, rad);
    fg.addColorStop(0, `rgba(255, 240, 170, ${p.repFlash * 0.24})`);
    fg.addColorStop(1, 'rgba(255, 240, 170, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, p.w, p.h);
  }

  if (p.megaPump) {
    const pulse = 0.14 + Math.sin(p.time * 8) * 0.06;
    const edge = ctx.createRadialGradient(
      p.w / 2,
      p.floorY * 0.52,
      Math.min(p.w, p.h) * 0.26,
      p.w / 2,
      p.floorY * 0.52,
      Math.max(p.w, p.h) * 0.65
    );
    edge.addColorStop(0, 'rgba(255, 214, 10, 0)');
    edge.addColorStop(1, `rgba(255, 190, 11, ${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, p.w, p.h);
  }

  // Floating sunlit dust motes / chalk particles for depth & atmosphere
  for (let i = 0; i < 18; i++) {
    const speed = theme === 'cardio' ? 120 + p.sprintSpeed * 320 : 10 + (i % 5) * 4;
    const dx = theme === 'cardio'
      ? p.w - (((i * 113 + p.time * speed) % (p.w + 80)) - 40)
      : ((i * 97 + p.time * speed) % (p.w + 40)) - 20;
    const dy = ((i * 71 + Math.sin(p.time * 1.4 + i) * 14) % Math.max(90, p.floorY - 30)) + 18;
    ctx.fillStyle = p.megaPump ? 'rgba(255, 224, 102, 0.72)' : 'rgba(255, 248, 220, 0.42)';
    ctx.beginPath();
    ctx.arc(dx, dy, 1.8 + (i % 2) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---------- SHARED ARCHITECTURAL HELPERS ----------

function drawSteelTruss(ctx: CanvasRenderingContext2D, w: number, y: number, h: number, color = '#1F2633'): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  const step = 48;
  for (let x = 0; x < w + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + step / 2, y);
    ctx.lineTo(x + step, y + h);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, y + h);
  ctx.lineTo(w, y + h);
  ctx.stroke();
}

function drawSpotlightCone(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  bottomY: number,
  topW: number,
  botW: number,
  rgbaTop: string
): void {
  const g = ctx.createLinearGradient(x, topY, x, bottomY);
  g.addColorStop(0, rgbaTop);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - topW / 2, topY);
  ctx.lineTo(x + topW / 2, topY);
  ctx.lineTo(x + botW / 2, bottomY);
  ctx.lineTo(x - botW / 2, bottomY);
  ctx.closePath();
  ctx.fill();
}

function drawHangingLamp(ctx: CanvasRenderingContext2D, x: number, ceilingY: number, dropY: number, glowColor: string): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x, ceilingY);
  ctx.lineTo(x, dropY);
  ctx.stroke();

  // Shade
  ctx.fillStyle = '#2B3442';
  ctx.beginPath();
  ctx.moveTo(x - 16, dropY);
  ctx.lineTo(x + 16, dropY);
  ctx.lineTo(x + 42, dropY + 18);
  ctx.lineTo(x - 42, dropY + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bulb glow
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.ellipse(x, dropY + 18, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPerspectiveFloor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  topColor: string,
  botColor: string,
  lineColor: string,
  accentEdge?: string
): void {
  const g = ctx.createLinearGradient(0, floorY, 0, h);
  g.addColorStop(0, topColor);
  g.addColorStop(1, botColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Subtle radiating perspective planks / seams
  const vpX = w / 2;
  const vpY = floorY - (h - floorY) * 2.2;
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.6;
  const count = 14;
  for (let i = 0; i <= count; i++) {
    const bx = (w / count) * i;
    const tx = vpX + (bx - vpX) * 0.62;
    ctx.beginPath();
    ctx.moveTo(tx, floorY);
    ctx.lineTo(bx, h);
    ctx.stroke();
  }

  // Horizon wall-floor trim
  ctx.fillStyle = accentEdge ?? INK;
  ctx.fillRect(0, floorY - 3, w, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();
}

function drawPlateTree(ctx: CanvasRenderingContext2D, x: number, floorY: number, scale: number, accent: string): void {
  ctx.save();
  ctx.translate(x, floorY);
  ctx.scale(scale, scale);

  // Base
  ctx.fillStyle = '#252B37';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-34, -12, 68, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Upright post
  ctx.fillStyle = '#3B4454';
  ctx.fillRect(-7, -155, 14, 146);
  ctx.strokeRect(-7, -155, 14, 146);

  // Loaded Olympic plates
  const tiers = [
    { y: -44, r: 30, col: '#1F2937' },
    { y: -96, r: 23, col: accent },
    { y: -136, r: 17, col: '#CBD5E1' },
  ];
  for (const t of tiers) {
    // Peg bar
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-46, t.y - 4, 92, 8);
    ctx.strokeRect(-46, t.y - 4, 92, 8);
    for (const side of [-1, 1]) {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.roundRect(side * 34 - 8, t.y - t.r, 16, t.r * 2, 4);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDumbbellTower(ctx: CanvasRenderingContext2D, x: number, floorY: number, scale: number): void {
  ctx.save();
  ctx.translate(x, floorY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  // A-frame rack
  ctx.fillStyle = '#262E3D';
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.lineTo(-14, -172);
  ctx.lineTo(14, -172);
  ctx.lineTo(36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 4 pairs of chrome hex dumbbells
  for (let i = 0; i < 4; i++) {
    const ry = -32 - i * 36;
    const hw = 28 - i * 2.5;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-hw + 4, ry - 4, (hw - 4) * 2, 8);
    ctx.strokeRect(-hw + 4, ry - 4, (hw - 4) * 2, 8);
    for (const side of [-1, 1]) {
      ctx.fillStyle = i === 0 ? '#111827' : i === 1 ? '#334155' : '#475569';
      ctx.beginPath();
      ctx.roundRect(side * hw - 9, ry - 12, 18, 24, 4);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawChalkBucket(ctx: CanvasRenderingContext2D, x: number, floorY: number, scale: number): void {
  ctx.save();
  ctx.translate(x, floorY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  // Stand leg
  ctx.fillStyle = '#334155';
  ctx.fillRect(-4, -68, 8, 68);
  ctx.strokeRect(-4, -68, 8, 68);
  ctx.fillRect(-18, -8, 36, 8);
  ctx.strokeRect(-18, -8, 36, 8);

  // Bowl
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(-22, -92);
  ctx.lineTo(22, -92);
  ctx.lineTo(16, -68);
  ctx.lineTo(-16, -68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chalk mound
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -92, 14, Math.PI, 0, false);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWallBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  title: string,
  accent: string,
  maxW: number
): void {
  const bw = Math.min(maxW, Math.max(220, title.length * 19 + 46));
  ctx.save();
  ctx.translate(x, y);
  // Subtle recessed backing plaque
  ctx.fillStyle = 'rgba(20, 24, 34, 0.36)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -20, bw, 40, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 253, 245, 0.88)';
  ctx.font = '800 22px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 0, 1);
  ctx.restore();
}

function drawCenterStageMat(
  ctx: CanvasRenderingContext2D,
  w: number,
  floorY: number,
  deckW: number,
  accent: string,
  base = '#2A303C'
): void {
  const x = (w - deckW) / 2;
  ctx.save();
  ctx.fillStyle = base;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x + 28, floorY + 2);
  ctx.lineTo(x + deckW - 28, floorY + 2);
  ctx.lineTo(x + deckW, floorY + 46);
  ctx.lineTo(x, floorY + 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent inlay stripe along front edge
  ctx.fillStyle = accent;
  ctx.fillRect(x + 12, floorY + 38, deckW - 24, 5);
  ctx.restore();
}

// ---------- 1. IRON ARM PIT (Curls & Cable Pushdown) ----------

function drawArmsRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY } = p;
  // Warm crimson brick studio
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#5B2229');
  bg.addColorStop(0.6, '#7E2E35');
  bg.addColorStop(1, '#3D171C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Subtle brick pattern
  ctx.strokeStyle = 'rgba(20,10,12,0.22)';
  ctx.lineWidth = 1.6;
  for (let ry = 24; ry < floorY; ry += 26) {
    const off = (Math.floor(ry / 26) % 2) * 32;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
    ctx.stroke();
    for (let rx = -32 + off; rx < w + 32; rx += 64) {
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, ry + 26);
      ctx.stroke();
    }
  }

  // Dark steel wainscot
  ctx.fillStyle = '#251D22';
  ctx.fillRect(0, floorY - 96, w, 96);
  ctx.fillStyle = '#F24E3E';
  ctx.fillRect(0, floorY - 98, w, 4);

  // Giant floor-to-ceiling beveled center posing mirror!
  const mw = Math.min(w * 0.56, 620);
  const mx = (w - mw) / 2;
  const my = Math.max(54, floorY - Math.min(430, floorY * 0.78));
  const mh = floorY - my - 8;

  ctx.fillStyle = INK;
  ctx.fillRect(mx - 10, my - 10, mw + 20, mh + 20);
  const mg = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
  mg.addColorStop(0, p.hasMirrors ? '#E6F7FF' : '#CFE2EE');
  mg.addColorStop(0.5, '#A9C4D6');
  mg.addColorStop(1, '#7593A8');
  ctx.fillStyle = mg;
  ctx.fillRect(mx, my, mw, mh);

  // Diagonal glossy mirror reflections
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(mx + mw * 0.14, my);
  ctx.lineTo(mx + mw * 0.34, my);
  ctx.lineTo(mx + mw * 0.08, my + mh);
  ctx.lineTo(mx - mw * 0.08, my + mh);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx + mw * 0.68, my);
  ctx.lineTo(mx + mw * 0.76, my);
  ctx.lineTo(mx + mw * 0.52, my + mh);
  ctx.lineTo(mx + mw * 0.44, my + mh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Mirror frame accent LEDs
  ctx.strokeStyle = p.megaPump ? '#FFE066' : '#F24E3E';
  ctx.lineWidth = p.megaPump ? 5 : 3;
  ctx.strokeRect(mx - 4, my - 4, mw + 8, mh + 8);

  // Ceiling truss & warm spotlights
  drawSteelTruss(ctx, w, 0, 22, '#1A1519');
  const lampY = 58;
  for (const lx of [w * 0.25, w * 0.5, w * 0.75]) {
    drawSpotlightCone(ctx, lx, lampY + 18, floorY + 25, 34, w * 0.28, 'rgba(255, 210, 140, 0.24)');
    drawHangingLamp(ctx, lx, 22, lampY, '#FFE0A3');
  }

  // Wall stencil above mirror
  if (my > 58) {
    drawWallBanner(ctx, w / 2, my - 30, 'IRON ARM PIT', '#F24E3E', w * 0.5);
  }

  // Perspective dark gym floor + flanking dumbbell towers
  drawPerspectiveFloor(ctx, w, h, floorY, '#2F262A', '#1B1618', 'rgba(255,255,255,0.06)', '#F24E3E');
  drawCenterStageMat(ctx, w, floorY, Math.min(w * 0.56, 560), '#F24E3E', '#222631');

  const propScale = Math.max(0.75, Math.min(1.15, w / 960));
  if (w > 640) {
    drawDumbbellTower(ctx, Math.max(66, mx * 0.48), floorY, propScale);
    drawDumbbellTower(ctx, Math.min(w - 66, w - mx * 0.48), floorY, propScale);
  }
}

// ---------- 2. POWER PRESS STUDIO (Bench, DB Bench, Pec Fly) ----------

function drawChestRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY } = p;
  // Deep cobalt steel studio
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#132645');
  bg.addColorStop(0.65, '#1D3A66');
  bg.addColorStop(1, '#11223B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Diagonal acoustic steel panels
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2.2;
  for (let x = -floorY; x < w + floorY; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + floorY * 0.45, floorY);
    ctx.stroke();
  }

  // Symmetrical steel vertical ribs framing center press stage
  const centerW = Math.min(w * 0.58, 660);
  const leftRib = (w - centerW) / 2;
  const rightRib = leftRib + centerW;
  for (const rx of [leftRib, rightRib]) {
    ctx.fillStyle = '#0F1B30';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(rx - 12, 20, 24, floorY - 20);
    ctx.strokeRect(rx - 12, 20, 24, floorY - 20);
    ctx.fillStyle = p.megaPump ? '#FFE066' : '#3B82F6';
    ctx.fillRect(rx - 2, 24, 4, floorY - 30);
  }

  // Subtle recessed center panel + bold neon chevron motif behind bench
  ctx.fillStyle = 'rgba(10, 20, 38, 0.38)';
  ctx.fillRect(leftRib + 12, 60, centerW - 24, floorY - 120);
  ctx.save();
  ctx.strokeStyle = p.megaPump ? 'rgba(255,224,102,0.28)' : 'rgba(59,130,246,0.22)';
  ctx.lineWidth = 6;
  const chevY = floorY * 0.44;
  for (let i = 0; i < 3; i++) {
    const oy = chevY - i * 32;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 120, oy + 36);
    ctx.lineTo(w / 2, oy);
    ctx.lineTo(w / 2 + 120, oy + 36);
    ctx.stroke();
  }
  ctx.restore();

  // Ceiling truss & linear LED studio bars
  drawSteelTruss(ctx, w, 0, 22, '#0B1324');
  for (const lx of [w * 0.32, w * 0.5, w * 0.68]) {
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(lx - 48, 34, 96, 12, 6);
    ctx.fill();
    ctx.stroke();
    drawSpotlightCone(ctx, lx, 46, floorY + 20, 92, w * 0.32, 'rgba(147, 197, 253, 0.2)');
  }

  drawWallBanner(ctx, w / 2, 86, 'POWER PRESS STUDIO', '#3B82F6', w * 0.56);

  // Dark rubber press floor & maple center platform
  drawPerspectiveFloor(ctx, w, h, floorY, '#243145', '#111827', 'rgba(255,255,255,0.06)', '#3B82F6');
  drawCenterStageMat(ctx, w, floorY, Math.min(w * 0.62, 620), '#3B82F6', '#9C6F44');

  const propScale = Math.max(0.75, Math.min(1.12, w / 980));
  if (w > 640) {
    drawPlateTree(ctx, Math.max(76, leftRib * 0.5), floorY, propScale, '#2E86DE');
    drawPlateTree(ctx, Math.min(w - 76, rightRib + (w - rightRib) * 0.5), floorY, propScale, '#2E86DE');
    drawChalkBucket(ctx, Math.max(135, leftRib + 42), floorY, propScale * 0.9);
  }
}

// ---------- 3. TITAN STRENGTH BAY (Overhead Press & Lat Pulldown) ----------

function drawUpperRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY } = p;
  // Tall royal violet / concrete architectural bay
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#221A40');
  bg.addColorStop(0.55, '#35275E');
  bg.addColorStop(1, '#1A1430');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Concrete architectural blocks
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  const bw = 120;
  const bh = 64;
  for (let y = 24; y < floorY; y += bh) {
    const off = (Math.floor(y / bh) % 2) * (bw / 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    for (let x = -bw + off; x < w + bw; x += bw) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + bh);
      ctx.stroke();
    }
  }

  // Height / lockout measurement scale along the right-center pillar so overhead lifts feel HUGE
  const gaugeX = w * 0.5 + Math.min(250, w * 0.24);
  ctx.fillStyle = 'rgba(15, 12, 28, 0.45)';
  ctx.fillRect(gaugeX, 56, 48, floorY - 70);
  ctx.strokeStyle = '#9333EA';
  ctx.lineWidth = 2;
  ctx.strokeRect(gaugeX, 56, 48, floorY - 70);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 10px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  const marks = ['2.6m', '2.3m', '2.0m', '1.7m', '1.4m', '1.0m'];
  marks.forEach((m, i) => {
    const my = 76 + (i * (floorY - 120)) / (marks.length - 1);
    ctx.fillRect(gaugeX, my, 12, 2);
    ctx.fillText(m, gaugeX + 28, my + 4);
  });

  // Steel box truss & high-bay violet/gold lamps
  drawSteelTruss(ctx, w, 0, 24, '#16112B');
  drawSpotlightCone(ctx, w / 2, 24, floorY + 25, 120, w * 0.48, 'rgba(196, 181, 253, 0.24)');
  for (const lx of [w * 0.28, w * 0.72]) {
    drawHangingLamp(ctx, lx, 24, 52, '#DDD6FE');
    drawSpotlightCone(ctx, lx, 70, floorY + 20, 34, w * 0.22, 'rgba(167, 139, 250, 0.16)');
  }

  drawWallBanner(ctx, w / 2, 68, 'TITAN STRENGTH BAY', '#A855F7', w * 0.56);

  // Dark steel lifting deck
  drawPerspectiveFloor(ctx, w, h, floorY, '#261E40', '#120E21', 'rgba(255,255,255,0.06)', '#9333EA');
  drawCenterStageMat(ctx, w, floorY, Math.min(w * 0.56, 580), '#9333EA', '#2E2647');

  const propScale = Math.max(0.74, Math.min(1.1, w / 980));
  if (w > 640) {
    drawPlateTree(ctx, Math.max(76, w * 0.12), floorY, propScale, '#9333EA');
    drawChalkBucket(ctx, Math.min(w - 76, w * 0.88), floorY, propScale);
  }
}

// ---------- 4. HEAVY LEG VAULT (Squat, Leg Press, Leg Ext, Calf Raise) ----------

function drawLegsRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY } = p;
  // Industrial teal/slate reinforced bunker
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#0F2E32');
  bg.addColorStop(0.62, '#17484E');
  bg.addColorStop(1, '#0C2326');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Riveted vault bulkhead panels
  const panelCount = 6;
  const pw = w / panelCount;
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= panelCount; i++) {
    const x = i * pw;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, floorY);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    for (let ry = 46; ry < floorY - 30; ry += 86) {
      ctx.beginPath();
      ctx.arc(x + 12, ry, 2.5, 0, Math.PI * 2);
      ctx.arc(x - 12, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hazard caution stripe band running cleanly along base of vault wall
  const stripeY = floorY - 26;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, stripeY, w, 26);
  ctx.clip();
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(0, stripeY, w, 26);
  ctx.fillStyle = '#18181B';
  for (let sx = -30; sx < w + 40; sx += 44) {
    ctx.beginPath();
    ctx.moveTo(sx, stripeY + 26);
    ctx.lineTo(sx + 20, stripeY);
    ctx.lineTo(sx + 38, stripeY);
    ctx.lineTo(sx + 18, stripeY + 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, stripeY);
  ctx.lineTo(w, stripeY);
  ctx.stroke();

  // Giant circular teal vault ring behind the lifter
  ctx.save();
  ctx.strokeStyle = p.megaPump ? 'rgba(255,224,102,0.34)' : 'rgba(45, 212, 191, 0.2)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(w / 2, floorY * 0.56, Math.min(w * 0.26, floorY * 0.44), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawSteelTruss(ctx, w, 0, 22, '#0A1C1F');
  for (const lx of [w * 0.28, w * 0.5, w * 0.72]) {
    drawSpotlightCone(ctx, lx, 62, floorY + 25, 40, w * 0.28, 'rgba(153, 246, 228, 0.22)');
    drawHangingLamp(ctx, lx, 22, 46, '#CCFBF1');
  }

  drawWallBanner(ctx, w / 2, 78, 'HEAVY LEG VAULT', '#14B8A6', w * 0.52);

  drawPerspectiveFloor(ctx, w, h, floorY, '#1E3133', '#0D1718', 'rgba(255,255,255,0.06)', '#14B8A6');
  drawCenterStageMat(ctx, w, floorY, Math.min(w * 0.64, 640), '#14B8A6', '#263438');

  const propScale = Math.max(0.76, Math.min(1.12, w / 980));
  if (w > 640) {
    drawPlateTree(ctx, Math.max(76, w * 0.11), floorY, propScale, '#14B8A6');
    drawPlateTree(ctx, Math.min(w - 76, w * 0.89), floorY, propScale, '#0D9488');
  }
}

// ---------- 5. CORE CONDITIONING STUDIO (Abs & Power Tower) ----------

function drawCoreRoom(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY, time } = p;
  // Warm charcoal + burnt orange wood-slat studio
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#331F16');
  bg.addColorStop(0.65, '#4A2B1D');
  bg.addColorStop(1, '#261711');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Vertical warm timber slats on side wings
  const wingW = Math.max(90, w * 0.22);
  for (const startX of [0, w - wingW]) {
    ctx.fillStyle = '#2B1B13';
    ctx.fillRect(startX, 0, wingW, floorY);
    for (let sx = startX + 8; sx < startX + wingW; sx += 24) {
      ctx.fillStyle = '#9A4E24';
      ctx.fillRect(sx, 22, 12, floorY - 22);
      ctx.fillStyle = '#C26A34';
      ctx.fillRect(sx + 2, 22, 3, floorY - 22);
    }
  }

  // Pulsing concentric rhythm pulse rings behind hero synced to beat!
  const cx = w / 2;
  const cy = floorY * 0.5;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const ph = ((time * 0.8 + i * 0.25) % 1);
    const r = 65 + ph * Math.min(w * 0.28, 250);
    ctx.strokeStyle = p.megaPump
      ? `rgba(255, 224, 102, ${(1 - ph) * 0.34})`
      : `rgba(242, 100, 25, ${(1 - ph) * 0.32})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  drawSteelTruss(ctx, w, 0, 22, '#1E1410');
  drawSpotlightCone(ctx, w / 2, 22, floorY + 25, 90, w * 0.44, 'rgba(253, 186, 116, 0.22)');
  drawHangingLamp(ctx, w / 2, 22, 42, '#FED7AA');

  drawWallBanner(ctx, w / 2, 74, 'CORE CONDITIONING STUDIO', '#F26419', w * 0.58);

  drawPerspectiveFloor(ctx, w, h, floorY, '#422B20', '#1F140E', 'rgba(255,255,255,0.06)', '#F26419');
  drawCenterStageMat(ctx, w, floorY, Math.min(w * 0.58, 560), '#F26419', '#31231B');

  // Side medicine balls rack silhouettes on wide viewports
  if (w > 640) {
    for (const bx of [w * 0.11, w * 0.89]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.fillStyle = '#252B37';
      ctx.fillRect(bx - 16, floorY - 126, 32, 126);
      ctx.strokeRect(bx - 16, floorY - 126, 32, 126);
      const colors = ['#F26419', '#EAB308', '#EF4444'];
      colors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(bx, floorY - 24 - idx * 40, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }
}

// ---------- 6. TURBO SPRINT TUNNEL (Treadmill) ----------

function drawCardioTunnel(ctx: CanvasRenderingContext2D, p: ExerciseRoomParams): void {
  const { w, h, floorY, time, sprintSpeed } = p;
  const scroll = time * (110 + sprintSpeed * 420);

  // Electric midnight-amber speed tunnel
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#141B2D');
  bg.addColorStop(0.58, '#1E2A45');
  bg.addColorStop(1, '#2D2418');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Scrolling stadium sky windows along top half!
  const winW = 140;
  const winGap = 180;
  const winY = Math.max(66, floorY * 0.2);
  const winH = Math.min(180, floorY * 0.42);
  const offset = scroll % winGap;
  for (let x = -offset - winW; x < w + winGap; x += winGap) {
    const wg = ctx.createLinearGradient(0, winY, 0, winY + winH);
    wg.addColorStop(0, '#0F172A');
    wg.addColorStop(0.65, '#334155');
    wg.addColorStop(1, sprintSpeed > 0.65 ? '#F59E0B' : '#F97316');
    ctx.fillStyle = wg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x, winY, winW, winH, 14);
    ctx.fill();
    ctx.stroke();

    // Window pane crossbar
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + winW / 2, winY);
    ctx.lineTo(x + winW / 2, winY + winH);
    ctx.stroke();
  }

  // Horizontal kinetic speed lines rushing past!
  if (sprintSpeed > 0.12) {
    const lineCount = Math.round(4 + sprintSpeed * 14);
    ctx.save();
    for (let i = 0; i < lineCount; i++) {
      const ly = ((i * 59 + 37) % Math.max(80, floorY - 40)) + 20;
      const lw = 50 + sprintSpeed * 140 + (i % 3) * 35;
      const lx = w - (((i * 193 + scroll * 1.45) % (w + lw + 120)) - 60);
      ctx.fillStyle = sprintSpeed >= 0.58 ? 'rgba(255, 224, 102, 0.34)' : 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(lx, ly, lw, 3);
    }
    ctx.restore();
  }

  // Ceiling truss & amber sprint chevron lights
  drawSteelTruss(ctx, w, 0, 22, '#0B1120');
  drawSpotlightCone(ctx, w / 2, 22, floorY + 25, 110, w * 0.48, 'rgba(253, 224, 71, 0.2)');

  // Live speed readout banner built right into the tunnel ceiling!
  const kmh = (8 + sprintSpeed * 18).toFixed(1);
  drawWallBanner(ctx, w / 2, 54, `TURBO SPRINT TUNNEL · ${kmh} KM/H`, '#F7B801', w * 0.62);

  // Track floor with scrolling amber lane chevrons!
  drawPerspectiveFloor(ctx, w, h, floorY, '#262933', '#12141C', 'rgba(255,255,255,0.06)', '#F7B801');
  const laneOff = scroll % 96;
  ctx.save();
  ctx.fillStyle = sprintSpeed >= 0.58 ? 'rgba(255, 224, 102, 0.55)' : 'rgba(247, 184, 1, 0.32)';
  for (let x = -laneOff; x < w + 96; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x + 26, floorY + 12);
    ctx.lineTo(x + 42, floorY + 12);
    ctx.lineTo(x + 20, floorY + 34);
    ctx.lineTo(x + 4, floorY + 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
