import { StageShowState } from './types';

const INK = '#1B1F2A';

export type CoachMood = 'idle' | 'cheer' | 'hype' | 'wobble' | 'tired' | 'heavy';

export interface GymSceneParams {
  w: number;
  h: number;
  time: number;
  floorY: number;
  tier: number;
  day: number;
  overall: number;
  combo: number;
  megaPump: boolean;
  gymUpgrades: string[];
  coachCheer: number; // 0..1
  coachMood?: CoachMood;
  coachCallout?: string | null;
  energyRatio?: number;
  exercise?: string;
  weightLevel?: number;
  stageShow: StageShowState | null;
}

export function drawGymScene(ctx: CanvasRenderingContext2D, p: GymSceneParams): void {
  const {
    w,
    h,
    time,
    floorY,
    tier,
    day,
    overall,
    combo,
    megaPump,
    gymUpgrades,
    coachCheer,
    coachMood = 'idle',
    coachCallout = null,
    energyRatio = 1,
    exercise = 'curls',
    weightLevel = 1,
    stageShow,
  } = p;

  const hasMirrors = gymUpgrades.includes('gym_mirrors');
  const hasGoldRack = gymUpgrades.includes('gym_rack');
  const hasLights = gymUpgrades.includes('gym_lights');
  const hasVipCoach = gymUpgrades.includes('gym_hype_crew');

  // --- ARCHITECTURAL 3-BAY GYM WALL (Brick wings + warm sunlit plaster center bay!) ---
  const leftBayW = Math.max(120, Math.min(250, w * 0.21));
  const rightBayX = w - leftBayW;

  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, hasLights ? '#FAF4DF' : '#F3EBD6');
  wallGrad.addColorStop(0.7, '#EAE4D0');
  wallGrad.addColorStop(1, '#D5DDD7');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, floorY);

  // Warm retro brick accent panels on left & right wings
  for (const bxStart of [0, rightBayX]) {
    ctx.save();
    const brickGrad = ctx.createLinearGradient(bxStart, 0, bxStart + leftBayW, floorY);
    brickGrad.addColorStop(0, '#B9614B');
    brickGrad.addColorStop(1, '#8E4234');
    ctx.fillStyle = brickGrad;
    ctx.fillRect(bxStart, 0, leftBayW, floorY);
    ctx.beginPath();
    ctx.rect(bxStart, 0, leftBayW, floorY);
    ctx.clip();
    ctx.strokeStyle = 'rgba(27,31,42,0.16)';
    ctx.lineWidth = 1.6;
    const rowH = 22;
    for (let ry = 0; ry < floorY; ry += rowH) {
      const off = (Math.floor(ry / rowH) % 2) * 26;
      ctx.beginPath();
      ctx.moveTo(bxStart, ry);
      ctx.lineTo(bxStart + leftBayW, ry);
      ctx.stroke();
      for (let rx = bxStart - 26 + off; rx < bxStart + leftBayW + 26; rx += 52) {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, ry + rowH);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Lower dark slate wainscot trim across center bay
  const wainscotY = floorY - 110;
  ctx.fillStyle = '#334155';
  ctx.fillRect(leftBayW, wainscotY, rightBayX - leftBayW, floorY - wainscotY);
  ctx.fillStyle = '#475569';
  ctx.fillRect(leftBayW, wainscotY, rightBayX - leftBayW, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, wainscotY);
  ctx.lineTo(w, wainscotY);
  ctx.stroke();

  // Steel industrial I-beam columns cleanly framing the center hero stage!
  for (const colX of [leftBayW - 14, rightBayX - 14]) {
    ctx.fillStyle = '#2B3442';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.fillRect(colX, 0, 28, floorY);
    ctx.strokeRect(colX, 0, 28, floorY);
    ctx.fillStyle = '#475569';
    ctx.fillRect(colX + 6, 0, 6, floorY);
    ctx.fillStyle = '#1E293B';
    for (let rv = 28; rv < floorY - 18; rv += 68) {
      ctx.beginPath();
      ctx.arc(colX + 14, rv, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- OVERHEAD STEEL CEILING TRUSS & HANGING INDUSTRIAL LAMPS ---
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, w, 18);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.5;
  for (let tx = 0; tx < w; tx += 44) {
    ctx.beginPath();
    ctx.moveTo(tx, 18);
    ctx.lineTo(tx + 22, 0);
    ctx.lineTo(tx + 44, 18);
    ctx.stroke();
  }

  const lampXs = [w * 0.34, w * 0.5, w * 0.66];
  for (const lx of lampXs) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 18);
    ctx.lineTo(lx, 40);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(lx - 24, 54);
    ctx.lineTo(lx - 12, 38);
    ctx.lineTo(lx + 12, 38);
    ctx.lineTo(lx + 24, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing bulb + warm soft volumetric cone down onto platform!
    ctx.fillStyle = hasLights ? '#FFF7B2' : '#FFE8A3';
    ctx.beginPath();
    ctx.ellipse(lx, 54, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const beamAlpha = hasLights ? 0.22 : 0.12;
    const beamGrad = ctx.createLinearGradient(lx, 54, lx, floorY + 24);
    beamGrad.addColorStop(0, `rgba(255, 232, 140, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(255, 232, 140, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 18, 54);
    ctx.lineTo(lx + 18, 54);
    ctx.lineTo(lx + 130, floorY + 24);
    ctx.lineTo(lx - 130, floorY + 24);
    ctx.closePath();
    ctx.fill();
  }

  // --- CLEAN ARCHED SUNLIT WINDOWS (centered inside left & right brick wings!) ---
  const winW = Math.min(116, leftBayW * 0.56);
  const winH = Math.min(200, floorY * 0.48);
  const winTop = Math.max(54, floorY * 0.14);
  const winCenters = [leftBayW * 0.52, rightBayX + leftBayW * 0.48];

  for (const wx of winCenters) {
    if (winW < 54) continue;
    const left = wx - winW / 2;
    ctx.save();
    // Thick cream plaster arch frame
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(left - 6, winTop + winH + 6);
    ctx.lineTo(left - 6, winTop + winW / 2);
    ctx.arc(wx, winTop + winW / 2, winW / 2 + 6, Math.PI, 0, false);
    ctx.lineTo(left + winW + 6, winTop + winH + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B8E4FA';
    ctx.beginPath();
    ctx.moveTo(left, winTop + winH);
    ctx.lineTo(left, winTop + winW / 2);
    ctx.arc(wx, winTop + winW / 2, winW / 2, Math.PI, 0, false);
    ctx.lineTo(left + winW, winTop + winH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.clip();
    const skyShift = (time * 10) % (winW + 70);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(left + skyShift - 18, winTop + 48, 18, 0, Math.PI * 2);
    ctx.arc(left + skyShift, winTop + 42, 24, 0, Math.PI * 2);
    ctx.arc(left + skyShift + 20, winTop + 50, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 196, 0.36)';
    ctx.fillRect(left, winTop, winW, winH);
    ctx.restore();

    // Mullions
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(wx, winTop);
    ctx.lineTo(wx, winTop + winH);
    ctx.moveTo(left, winTop + winH * 0.52);
    ctx.lineTo(left + winW, winTop + winH * 0.52);
    ctx.stroke();
    ctx.restore();
  }

  // --- HUGE CENTER GYM MIRROR (cleanly framed, zero overlap!) ---
  const centerSpan = rightBayX - leftBayW;
  const mirW = Math.min(430, Math.max(220, centerSpan * 0.62));
  const mirH = Math.min(185, floorY * 0.42);
  const mirX = w / 2 - mirW / 2;
  const mirY = floorY - mirH - 18;
  ctx.save();
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(mirX - 8, mirY - 8, mirW + 16, mirH + 16, 12);
  ctx.fill();
  ctx.stroke();

  const mirGrad = ctx.createLinearGradient(mirX, mirY, mirX + mirW, mirY + mirH);
  mirGrad.addColorStop(0, hasMirrors ? '#D4F5F0' : '#CCE1EA');
  mirGrad.addColorStop(0.5, '#EBF7FA');
  mirGrad.addColorStop(1, hasMirrors ? '#BCECE5' : '#BDD5E0');
  ctx.fillStyle = mirGrad;
  ctx.beginPath();
  ctx.roundRect(mirX, mirY, mirW, mirH, 7);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.moveTo(mirX + 34, mirY);
  ctx.lineTo(mirX + 78, mirY);
  ctx.lineTo(mirX + 12, mirY + mirH);
  ctx.lineTo(mirX - 32, mirY + mirH);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mirX + mirW - 92, mirY);
  ctx.lineTo(mirX + mirW - 64, mirY);
  ctx.lineTo(mirX + mirW - 130, mirY + mirH);
  ctx.lineTo(mirX + mirW - 158, mirY + mirH);
  ctx.closePath();
  ctx.fill();
  if (hasMirrors) {
    ctx.strokeStyle = '#16B5A3';
    ctx.lineWidth = 6;
    ctx.strokeRect(mirX + 6, mirY + 6, mirW - 12, mirH - 12);
  }
  ctx.restore();
  ctx.restore();

  // --- WALL SCOREBOARD BANNER (centered neatly ABOVE the mirror!) ---
  const boardW = Math.min(260, centerSpan * 0.52);
  const boardH = 50;
  const boardX = w / 2 - boardW / 2;
  const boardY = Math.max(66, mirY - 68);
  ctx.fillStyle = '#1B1F2A';
  ctx.strokeStyle = '#F7B801';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(boardX, boardY, boardW, boardH, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F7B801';
  ctx.font = '800 17px "Barlow Condensed", "Impact", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${day}  ·  STAGE ${tier}  ·  ${Math.round(overall)}%`, w / 2, boardY + 23);
  ctx.fillStyle = megaPump ? '#FFE066' : '#DCE4EC';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillText(
    megaPump ? 'MEGA PUMP ACTIVE!!' : combo > 1 ? `STREAK x${combo}` : 'IRON SPARK ATHLETIC CLUB',
    w / 2,
    boardY + 41
  );

  // --- CLEAN SIDE POSTERS (only when center bay has generous room — zero overlap!) ---
  if (centerSpan > mirW + 170) {
    const posterItems = [
      { x: leftBayW + (mirX - leftBayW) * 0.5, bg: '#F24E3E', l1: 'EARN', l2: 'EVERY', l3: 'REP.' },
      { x: mirX + mirW + (rightBayX - (mirX + mirW)) * 0.5, bg: '#2E86DE', l1: 'PURE', l2: 'IRON', l3: 'POWER' },
    ];
    for (const ps of posterItems) {
      ctx.save();
      ctx.translate(ps.x, mirY + 12);
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(-36, 0, 72, 92, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ps.bg;
      ctx.fillRect(-29, 7, 58, 78);
      ctx.fillStyle = '#FFFDF5';
      ctx.font = '800 15px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ps.l1, 0, 30);
      ctx.fillText(ps.l2, 0, 51);
      ctx.fillText(ps.l3, 0, 72);
      ctx.restore();
    }
  }

  // --- WALL CLOCK (cleanly positioned on left side of center bay!) ---
  const clockX = leftBayW + 48;
  const clockY = Math.max(82, boardY + 24);
  if (clockX < boardX - 36) {
    ctx.save();
    ctx.translate(clockX, clockY);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? INK : 'rgba(27,31,42,0.45)';
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.lineTo(Math.cos(a) * 18.5, Math.sin(a) * 18.5);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 0.12 - Math.PI / 2) * 9, Math.sin(time * 0.12 - Math.PI / 2) * 9);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 0.7 - Math.PI / 2) * 14, Math.sin(time * 0.7 - Math.PI / 2) * 14);
    ctx.stroke();
    ctx.strokeStyle = '#F24E3E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 3.1 - Math.PI / 2) * 16, Math.sin(time * 3.1 - Math.PI / 2) * 16);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- HANGING HEAVY BAG (far left corner, clears window cleanly!) ---
  if (w > 760) {
    const bagX = Math.max(40, leftBayW * 0.19);
    const bagSwing = Math.sin(time * 1.9) * 0.045;
    ctx.save();
    ctx.translate(bagX, 18);
    ctx.rotate(bagSwing);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 74);
    ctx.stroke();
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.roundRect(-20, 70, 40, 118, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1B1F2A';
    ctx.fillRect(-20, 102, 40, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-12, 82, 7, 94);
    ctx.restore();
  }

  // --- RICH PERSPECTIVE WOOD FLOORING ---
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#DA9E58');
  floorGrad.addColorStop(0.32, '#C27E38');
  floorGrad.addColorStop(1, '#925821');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Horizontal planks + subtle perspective board seams radiating from center horizon!
  ctx.strokeStyle = 'rgba(27,31,42,0.16)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 6; i++) {
    const py = floorY + 18 + i * 26;
    if (py > h) break;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(27,31,42,0.1)';
  for (let px = -4; px <= 4; px++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + px * 110, floorY);
    ctx.lineTo(w / 2 + px * 210, h);
    ctx.stroke();
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  // --- CENTER BEVELED RUBBER + MAPLE LIFTING PLATFORM ---
  const platW = Math.min(480, Math.max(290, centerSpan * 0.72));
  ctx.fillStyle = '#252B36';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - platW * 0.45, floorY + 4);
  ctx.lineTo(w / 2 + platW * 0.45, floorY + 4);
  ctx.lineTo(w / 2 + platW * 0.54, floorY + 62);
  ctx.lineTo(w / 2 - platW * 0.54, floorY + 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm maple center deck inlay + rubber trim speckles
  ctx.fillStyle = '#E6B25E';
  ctx.beginPath();
  ctx.moveTo(w / 2 - platW * 0.24, floorY + 10);
  ctx.lineTo(w / 2 + platW * 0.24, floorY + 10);
  ctx.lineTo(w / 2 + platW * 0.28, floorY + 54);
  ctx.lineTo(w / 2 - platW * 0.28, floorY + 54);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // --- LEFT BAY DUMBBELL RACK (neatly anchored flush on floor inside left brick bay!) ---
  const rackX = leftBayW * 0.52;
  const rackY = floorY - 2;
  ctx.save();
  ctx.translate(rackX, rackY);
  ctx.fillStyle = 'rgba(27,31,42,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 62, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-52, -56, 104, 11, 4);
  ctx.roundRect(-52, -29, 104, 11, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-46, -54, 8, 54);
  ctx.fillRect(38, -54, 8, 54);
  ctx.strokeRect(-46, -54, 8, 54);
  ctx.strokeRect(38, -54, 8, 54);
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = hasGoldRack ? '#E5A100' : '#475569';
    ctx.beginPath();
    ctx.roundRect(i * 19 - 7, -69, 14, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#F24E3E' : '#2E86DE';
    ctx.beginPath();
    ctx.roundRect(i * 19 - 8, -42, 16, 13, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // --- CHALK BOWL STAND (just left of platform, clears every machine!) ---
  if (w > 780) {
    const chX = w / 2 - platW * 0.56 - 26;
    ctx.save();
    ctx.translate(chX, floorY + 8);
    ctx.fillStyle = 'rgba(27,31,42,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -44, 8, 44);
    ctx.strokeRect(-4, -44, 8, 44);
    ctx.beginPath();
    ctx.roundRect(-14, -4, 28, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-16, -56, 32, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, -56, 12, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // --- RIGHT BAY WATER COOLER & POTTED FERN (neatly anchored in right brick wing!) ---
  if (w > 760) {
    const wcX = rightBayX + leftBayW * 0.34;
    ctx.save();
    ctx.translate(wcX, floorY - 2);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-16, -56, 32, 56, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2E86DE';
    ctx.fillRect(-8, -38, 6, 7);
    ctx.fillStyle = '#F24E3E';
    ctx.fillRect(2, -38, 6, 7);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-14, -88, 28, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    const bY = -62 - ((time * 14) % 22);
    ctx.beginPath();
    ctx.arc(-4 + Math.sin(time * 3) * 2, bY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Warm potted gym plant beside cooler for natural color contrast
    const plX = rightBayX + leftBayW * 0.72;
    ctx.save();
    ctx.translate(plX, floorY - 2);
    ctx.fillStyle = '#C2410C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.lineTo(14, -26);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#15803D';
    for (const ang of [-0.65, -0.25, 0.25, 0.65]) {
      ctx.save();
      ctx.translate(0, -26);
      ctx.rotate(ang + Math.sin(time * 1.4 + ang) * 0.04);
      ctx.beginPath();
      ctx.ellipse(0, -18, 8, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // --- EXPRESSIVE REACTIVE NPC COACH / SPOTTER ASSISTANT ("Coach Gus") ---
  const coachX = Math.min(rightBayX - 42, w / 2 + platW * 0.56 + 38);
  const coachY = floorY + 8;
  const isCheering = coachCheer > 0.14 || coachMood === 'cheer' || coachMood === 'hype' || megaPump;
  const isWobble = coachMood === 'wobble';
  const isHeavy = coachMood === 'heavy' || weightLevel >= 5;
  const isLowEn = coachMood === 'tired' || energyRatio < 0.24;
  const bounceFreq = isCheering ? 12.5 : isWobble ? 18 : 2.8;
  const bounceAmp = isCheering ? 12 : isWobble ? 5 : 2.5;
  const coachBob = Math.abs(Math.sin(time * bounceFreq)) * bounceAmp;
  const coachLean = isWobble
    ? Math.sin(time * 24) * 0.08
    : isCheering
    ? Math.sin(time * 9) * 0.05
    : isHeavy
    ? -0.05
    : Math.sin(time * 2.2) * 0.015;
  const whistleSwing = Math.sin(time * (isCheering ? 14 : 3.2)) * (isCheering ? 0.28 : 0.06);
  const blinkNow = Math.sin(time * 1.7 + 0.6) > 0.96;

  ctx.save();
  ctx.translate(coachX, coachY);

  // Grounded elliptical shadow (reacts to bounce height!)
  ctx.fillStyle = 'rgba(27,31,42,0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 30 - coachBob * 0.4, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -coachBob);
  ctx.rotate(coachLean);

  // Sneakers
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-22, -10, 18, 11, 4);
  ctx.roundRect(4, -10, 18, 11, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F24E3E';
  ctx.fillRect(-19, -4, 14, 3);
  ctx.fillRect(7, -4, 14, 3);

  // Tracksuit legs with side white stripes
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-17, -34, 13, 27, 4);
  ctx.roundRect(4, -34, 13, 27, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#FFFDF5';
  ctx.fillRect(-15, -31, 2.5, 20);
  ctx.fillRect(12.5, -31, 2.5, 20);

  // Right arm (background waving/cheering arm OR pointing!)
  const rArmAngle = isCheering
    ? -2.25 + Math.sin(time * 14) * 0.35
    : isWobble
    ? -1.6 + Math.sin(time * 20) * 0.25
    : -0.35 + Math.sin(time * 2.5) * 0.08;
  ctx.save();
  ctx.translate(19, -68);
  ctx.rotate(rArmAngle);
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#2E86DE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-6, -4, 12, 26, 6);
  ctx.fill();
  ctx.stroke();
  // Hand
  ctx.fillStyle = '#EBB28A';
  ctx.beginPath();
  ctx.arc(0, 24, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Coach torso (friendly retro athletic coach with collar & stripe!)
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#2E86DE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-24, -78, 48, 48, 16);
  ctx.fill();
  ctx.stroke();
  // Polo stripe across chest
  ctx.fillStyle = hasVipCoach ? '#1B1F2A' : '#FFFDF5';
  ctx.fillRect(-22, -56, 44, 7);
  ctx.fillStyle = hasVipCoach ? '#F24E3E' : '#F7B801';
  ctx.fillRect(-22, -49, 44, 3);
  // Collar V
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.moveTo(-10, -78);
  ctx.lineTo(0, -67);
  ctx.lineTo(10, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Swinging lanyard + gleaming silver coach whistle!
  ctx.save();
  ctx.translate(0, -77);
  ctx.rotate(whistleSwing);
  ctx.strokeStyle = '#F24E3E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(8, 0);
  ctx.stroke();
  ctx.fillStyle = '#DCE4EC';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-6, 20, 12, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-4, 24, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Head + ears
  ctx.fillStyle = '#EBB28A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-17, -96, 5, 0, Math.PI * 2);
  ctx.arc(17, -96, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -96, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive eyes (looking slightly left toward the athlete!)
  if (blinkNow) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -98);
    ctx.lineTo(-4, -98);
    ctx.moveTo(2, -98);
    ctx.lineTo(9, -98);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-7.5, -98, 4.2, 0, Math.PI * 2);
    ctx.arc(5.5, -98, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const pupilR = isWobble || isCheering ? 2.1 : 2.3;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-8.6, -98, pupilR, 0, Math.PI * 2);
    ctx.arc(4.4, -98, pupilR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows expressing mood
  ctx.strokeStyle = '#3B281E';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  if (isWobble) {
    ctx.beginPath();
    ctx.moveTo(-12, -104);
    ctx.lineTo(-4, -107);
    ctx.moveTo(1, -107);
    ctx.lineTo(9, -104);
    ctx.stroke();
  } else if (isHeavy || isCheering) {
    ctx.beginPath();
    ctx.moveTo(-12, -106);
    ctx.lineTo(-4, -104);
    ctx.moveTo(1, -104);
    ctx.lineTo(9, -106);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-12, -105);
    ctx.lineTo(-4, -105);
    ctx.moveTo(1, -105);
    ctx.lineTo(9, -105);
    ctx.stroke();
  }

  // Nose & mouth expression
  ctx.fillStyle = '#DE966E';
  ctx.beginPath();
  ctx.arc(-2, -93, 3.2, 0, Math.PI * 2);
  ctx.fill();
  if (isCheering || isWobble) {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(-1, -84, isWobble ? 4.5 : 6, isWobble ? 4.5 : 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, -87, 5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Classic handlebar mustache
  ctx.fillStyle = '#3B281E';
  ctx.beginPath();
  ctx.ellipse(-7, -88.5, 8.2, 3.8, -0.22, 0, Math.PI * 2);
  ctx.ellipse(5, -88.5, 8.2, 3.8, 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Baseball cap with curved visor & highlight
  ctx.fillStyle = hasVipCoach ? '#1B1F2A' : '#F24E3E';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -100, 19.5, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#FFFDF5';
  ctx.beginPath();
  ctx.arc(-3, -109, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hasVipCoach ? '#1B1F2A' : '#C92A2A';
  ctx.beginPath();
  ctx.roundRect(-27, -103, 29, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  // Left arm (holds wooden CLIPBOARD in idle OR raises reaction PADDLE on hits/cues!)
  const showPaddle = isCheering || combo >= 3 || isWobble || isLowEn;
  const lArmAngle = showPaddle
    ? 0.45 + Math.sin(time * (isCheering ? 15 : 6)) * 0.14
    : 0.18 + Math.sin(time * 2.5) * 0.05;
  ctx.save();
  ctx.translate(-20, -68);
  ctx.rotate(lArmAngle);
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#2E86DE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-6, -4, 12, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#EBB28A';
  ctx.beginPath();
  ctx.arc(0, 24, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (showPaddle) {
    // Score / cue reaction paddle!
    ctx.save();
    ctx.translate(-12, 24);
    ctx.rotate(-0.55);
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(-3, -16, 6, 20);
    ctx.strokeRect(-3, -16, 6, 20);
    const padBg = isWobble ? '#FEE2E2' : isLowEn ? '#DBEAFE' : megaPump ? '#FFF5B8' : '#FFFDF5';
    const padText = isWobble ? 'OOF!' : isLowEn ? 'H₂O!' : megaPump ? '11!' : combo >= 5 ? 'FIRE!' : '10!';
    const padColor = isWobble ? '#DC2626' : isLowEn ? '#2563EB' : '#F24E3E';
    ctx.fillStyle = padBg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-22, -48, 44, 34, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = padColor;
    ctx.font = '800 20px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(padText, 0, -25);
    ctx.restore();
  } else {
    // Authentic coach wooden clipboard & stopwatch checklist!
    ctx.save();
    ctx.translate(-6, 18);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#A46D3C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-12, -16, 24, 30, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(-9, -11, 18, 22);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-5, -18, 10, 5);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    for (let ly = -5; ly <= 7; ly += 5) {
      ctx.beginPath();
      ctx.moveTo(-6, ly);
      ctx.lineTo(6, ly);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Coach speech callout bubble (reacts contextually to current movement!)
  const activeTip =
    coachCallout ??
    (megaPump
      ? 'PURE POWER!!'
      : isLowEn
      ? 'Drink water!'
      : isWobble
      ? 'Tight core!'
      : isHeavy && !stageShow
      ? 'Control it!'
      : exercise === 'treadmill' && combo >= 2
      ? 'FAST FEET!'
      : null);

  if (activeTip && !stageShow) {
    ctx.save();
    ctx.rotate(-coachLean); // Keep bubble upright!
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    const tw = Math.max(66, ctx.measureText(activeTip).width + 20);
    const bx = -tw / 2 - 14;
    const by = -148;
    ctx.fillStyle = megaPump ? '#FFE066' : isWobble ? '#FEE2E2' : '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 26, 9);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, by + 25);
    ctx.lineTo(-4, by + 33);
    ctx.lineTo(2, by + 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = megaPump ? '#FFE066' : isWobble ? '#FEE2E2' : '#FFFDF5';
    ctx.fillRect(-9, by + 23, 10, 4);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(activeTip, bx + tw / 2, by + 17);
    ctx.restore();
  }

  ctx.restore();

  // --- CEILING SPOTLIGHTS (upgraded gym) ---
  if (hasLights) {
    ctx.save();
    const lBeam = ctx.createLinearGradient(w / 2, 0, w / 2, floorY);
    lBeam.addColorStop(0, 'rgba(255, 232, 130, 0.28)');
    lBeam.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.fillStyle = lBeam;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 50, 0);
    ctx.lineTo(w / 2 + 50, 0);
    ctx.lineTo(w / 2 + 210, floorY + 20);
    ctx.lineTo(w / 2 - 210, floorY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- CHAMPIONSHIP STAGE SHOW OVERLAY (Curtains + Spotlights + Audience!) ---
  if (stageShow && stageShow.curtainProgress > 0.01) {
    const c = stageShow.curtainProgress;
    ctx.save();
    // Dark glamorous theater backdrop
    ctx.globalAlpha = c;
    const stGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    stGrad.addColorStop(0, '#1B1F3B');
    stGrad.addColorStop(0.65, '#2D2152');
    stGrad.addColorStop(1, '#3D274C');
    ctx.fillStyle = stGrad;
    ctx.fillRect(0, 0, w, floorY);

    // Velvet red stage curtains framing sides
    const curW = Math.min(200, w * 0.17) * c;
    for (const side of [0, 1]) {
      ctx.fillStyle = '#9E1B32';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      const sx = side === 0 ? 0 : w - curW;
      ctx.fillRect(sx, 0, curW, floorY + 20);
      // Curtain folds
      ctx.fillStyle = '#6B1020';
      for (let f = 0; f < 4; f++) {
        ctx.fillRect(sx + (f * curW) / 4 + 8, 0, 10, floorY + 20);
      }
    }

    // Sweeping golden spotlights!
    for (const sp of [-1, 1]) {
      const sweep = Math.sin(time * 2.2 + (sp === 1 ? 1.5 : 0)) * 90;
      const g = ctx.createLinearGradient(w / 2 + sp * 220, 0, w / 2 + sweep, floorY);
      g.addColorStop(0, 'rgba(255, 224, 102, 0.44)');
      g.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(w / 2 + sp * 190, 0);
      ctx.lineTo(w / 2 + sp * 250, 0);
      ctx.lineTo(w / 2 + sweep + 140, floorY + 20);
      ctx.lineTo(w / 2 + sweep - 140, floorY + 20);
      ctx.closePath();
      ctx.fill();
    }

    // Stage floor
    const sfGrad = ctx.createLinearGradient(0, floorY, 0, h);
    sfGrad.addColorStop(0, '#3C2A4D');
    sfGrad.addColorStop(1, '#1A1328');
    ctx.fillStyle = sfGrad;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.fillStyle = '#F7B801';
    ctx.fillRect(0, floorY, w, 6);

    // Stage title banner
    ctx.fillStyle = '#F7B801';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(stageShow.def.name.toUpperCase(), w / 2, 56);
    ctx.fillText(stageShow.def.name.toUpperCase(), w / 2, 56);

    // Judge paddles during JUDGING or RESULT!
    if (stageShow.phase === 'JUDGING' || stageShow.phase === 'RESULT') {
      const startX = w / 2 - 135;
      stageShow.judgePaddles.forEach((score, i) => {
        const jx = startX + i * 90;
        const jy = floorY + 52;
        ctx.save();
        ctx.translate(jx, jy);
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.roundRect(-28, -32, 56, 46, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = score >= 9 ? '#E5A100' : score >= 7 ? '#16B5A3' : '#F24E3E';
        ctx.font = '800 32px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(score), 0, 2);
        ctx.restore();
      });
    }

    // Audience silhouettes across very bottom
    ctx.fillStyle = '#0F0B19';
    for (let ax = 20; ax < w; ax += 54) {
      const bounce = stageShow.phase === 'RESULT' && stageShow.won ? Math.abs(Math.sin(time * 9 + ax)) * 12 : Math.sin(time * 2 + ax) * 2;
      ctx.beginPath();
      ctx.arc(ax, h - 18 - bounce, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(ax, h + 10 - bounce, 28, 22, 0, Math.PI, 0, false);
      ctx.fill();
    }

    // Camera flash!
    if (stageShow.flashAlpha > 0.02) {
      ctx.fillStyle = `rgba(255,255,255,${stageShow.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  // --- FLOATING SUNLIT DUST MOTES (gym only) ---
  if (!stageShow || stageShow.curtainProgress < 0.5) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const dx = ((i * 97 + time * (8 + (i % 5) * 3)) % (w + 40)) - 20;
      const dy = ((i * 67 + Math.sin(time + i) * 18) % Math.max(100, floorY - 20)) + 10;
      ctx.fillStyle = 'rgba(255, 248, 204, 0.55)';
      ctx.beginPath();
      ctx.arc(dx, dy, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
