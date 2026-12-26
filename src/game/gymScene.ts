import { StageShowState } from './types';

const INK = '#1B1F2A';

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
  stageShow: StageShowState | null;
}

export function drawGymScene(ctx: CanvasRenderingContext2D, p: GymSceneParams): void {
  const { w, h, time, floorY, tier, day, overall, combo, megaPump, gymUpgrades, coachCheer, stageShow } = p;

  const hasMirrors = gymUpgrades.includes('gym_mirrors');
  const hasGoldRack = gymUpgrades.includes('gym_rack');
  const hasLights = gymUpgrades.includes('gym_lights');
  const hasVipCoach = gymUpgrades.includes('gym_hype_crew');

  // --- WALL BACKGROUND ---
  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, hasLights ? '#FAF3DE' : '#F4EBD3');
  wallGrad.addColorStop(0.65, '#ECE7D5');
  wallGrad.addColorStop(1, '#DCE4DF');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, floorY);

  // Subtle retro wainscot panel along lower wall
  const wainscotY = floorY - 122;
  ctx.fillStyle = '#D2DED8';
  ctx.fillRect(0, wainscotY, w, floorY - wainscotY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, wainscotY);
  ctx.lineTo(w, wainscotY);
  ctx.stroke();

  // Brick/panel vertical lines
  ctx.strokeStyle = 'rgba(27,31,42,0.08)';
  ctx.lineWidth = 2;
  for (let vx = 48; vx < w; vx += 96) {
    ctx.beginPath();
    ctx.moveTo(vx, wainscotY);
    ctx.lineTo(vx, floorY);
    ctx.stroke();
  }

  // --- TALL ARCHED SUNLIT WINDOWS ---
  const winPositions = [w * 0.14, w * 0.86];
  const winW = Math.min(130, w * 0.11);
  const winH = Math.min(230, floorY * 0.56);
  const winTop = Math.max(46, floorY * 0.12);

  for (const wx of winPositions) {
    const left = wx - winW / 2;
    ctx.save();
    ctx.fillStyle = '#BEE3F8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(left, winTop + winH);
    ctx.lineTo(left, winTop + winW / 2);
    ctx.arc(wx, winTop + winW / 2, winW / 2, Math.PI, 0, false);
    ctx.lineTo(left + winW, winTop + winH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft clouds drifting outside
    ctx.save();
    ctx.clip();
    const skyShift = (time * 12) % (winW + 80);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(left + skyShift - 20, winTop + 56, 22, 0, Math.PI * 2);
    ctx.arc(left + skyShift, winTop + 48, 28, 0, Math.PI * 2);
    ctx.arc(left + skyShift + 24, winTop + 58, 20, 0, Math.PI * 2);
    ctx.fill();

    // Sunbeams slanting across window
    ctx.fillStyle = 'rgba(255, 244, 190, 0.45)';
    ctx.fillRect(left, winTop, winW, winH);
    ctx.restore();

    // Mullions
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, winTop);
    ctx.lineTo(wx, winTop + winH);
    ctx.moveTo(left, winTop + winH * 0.5);
    ctx.lineTo(left + winW, winTop + winH * 0.5);
    ctx.stroke();
    ctx.restore();

    // Warm floor sunbeam ray
    ctx.save();
    const rayGrad = ctx.createLinearGradient(wx, winTop, wx - 160, floorY + 80);
    rayGrad.addColorStop(0, 'rgba(255, 238, 165, 0.25)');
    rayGrad.addColorStop(1, 'rgba(255, 238, 165, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(left, winTop + 40);
    ctx.lineTo(left + winW, winTop + 40);
    ctx.lineTo(wx + 60, floorY + 60);
    ctx.lineTo(wx - 210, floorY + 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- HUGE WALL MIRROR ---
  const mirW = Math.min(440, w * 0.36);
  const mirH = Math.min(205, floorY * 0.46);
  const mirX = w / 2 - mirW / 2;
  const mirY = floorY - mirH - 18;
  ctx.save();
  ctx.fillStyle = hasMirrors ? '#D6F5F1' : '#CFE2E8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(mirX, mirY, mirW, mirH, 10);
  ctx.fill();
  ctx.stroke();

  // Mirror diagonal shine bands
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.moveTo(mirX + 32, mirY);
  ctx.lineTo(mirX + 86, mirY);
  ctx.lineTo(mirX + 18, mirY + mirH);
  ctx.lineTo(mirX - 36, mirY + mirH);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(mirX + mirW - 110, mirY);
  ctx.lineTo(mirX + mirW - 76, mirY);
  ctx.lineTo(mirX + mirW - 144, mirY + mirH);
  ctx.lineTo(mirX + mirW - 178, mirY + mirH);
  ctx.closePath();
  ctx.fill();

  // Pro mirror LED trim if upgraded!
  if (hasMirrors) {
    ctx.strokeStyle = '#16B5A3';
    ctx.lineWidth = 6;
    ctx.strokeRect(mirX + 6, mirY + 6, mirW - 12, mirH - 12);
  }
  ctx.restore();
  ctx.restore();

  // --- WALL SCOREBOARD BANNER ---
  const boardW = 240;
  const boardH = 54;
  const boardX = w / 2 - boardW / 2;
  const boardY = Math.max(18, mirY - 72);
  ctx.fillStyle = '#1B1F2A';
  ctx.strokeStyle = '#F7B801';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(boardX, boardY, boardW, boardH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F7B801';
  ctx.font = '800 18px "Barlow Condensed", "Impact", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${day}  ·  TIER ${tier}  ·  ${Math.round(overall)}%`, w / 2, boardY + 25);
  ctx.fillStyle = megaPump ? '#FFE066' : '#DCE4EC';
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.fillText(megaPump ? 'MEGA PUMP ACTIVE!!' : combo > 1 ? `STREAK x${combo}` : 'IRON SPARK GYM', w / 2, boardY + 44);

  // --- MOTIVATIONAL POSTERS ---
  const posters = [
    { x: w * 0.27, y: mirY + 8, bg: '#F24E3E', l1: 'EAT.', l2: 'LIFT.', l3: 'FLEX.' },
    { x: w * 0.73, y: mirY + 8, bg: '#2E86DE', l1: 'NO', l2: 'LEG DAY', l3: 'EXCUSES' },
  ];
  for (const ps of posters) {
    if (Math.abs(ps.x - w / 2) < mirW / 2 + 52) continue;
    ctx.save();
    ctx.translate(ps.x, ps.y);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-42, 0, 84, 104, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ps.bg;
    ctx.fillRect(-34, 8, 68, 88);
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '800 17px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ps.l1, 0, 34);
    ctx.fillText(ps.l2, 0, 58);
    ctx.fillText(ps.l3, 0, 82);
    ctx.restore();
  }

  // --- ANIMATED WALL CLOCK ---
  const clockX = w * 0.26;
  const clockY = Math.max(48, winTop + 26);
  ctx.save();
  ctx.translate(clockX, clockY);
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(time * 0.4) * 10, Math.sin(time * 0.4) * 10);
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(time * 2.4) * 15, Math.sin(time * 2.4) * 15);
  ctx.stroke();
  ctx.restore();

  // --- SWAYING PUNCHING BAG ---
  const bagX = w * 0.08;
  const bagSwing = Math.sin(time * 1.9) * 0.06;
  ctx.save();
  ctx.translate(bagX, 0);
  ctx.rotate(bagSwing);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 76);
  ctx.stroke();
  ctx.fillStyle = '#C92A2A';
  ctx.beginPath();
  ctx.roundRect(-24, 72, 48, 134, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1B1F2A';
  ctx.fillRect(-24, 108, 48, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-15, 84, 9, 108);
  ctx.restore();

  // --- FLOORING ---
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#DF9F54');
  floorGrad.addColorStop(0.28, '#C8843B');
  floorGrad.addColorStop(1, '#A66727');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Floorboard plank lines
  ctx.strokeStyle = 'rgba(27,31,42,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const py = floorY + 20 + i * 28;
    if (py > h) break;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Bold floor horizon line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  // --- CENTER RUBBER LIFTING PLATFORM ---
  const platW = Math.min(460, w * 0.42);
  ctx.fillStyle = '#2E3540';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - platW * 0.46, floorY + 4);
  ctx.lineTo(w / 2 + platW * 0.46, floorY + 4);
  ctx.lineTo(w / 2 + platW * 0.54, floorY + 62);
  ctx.lineTo(w / 2 - platW * 0.54, floorY + 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center wood inlay accent
  ctx.fillStyle = '#E5A100';
  ctx.fillRect(w / 2 - platW * 0.24, floorY + 12, platW * 0.48, 42);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(w / 2 - platW * 0.24, floorY + 12, platW * 0.48, 42);

  // --- WEIGHT RACK (left rear) ---
  const rackX = w * 0.2;
  const rackY = floorY - 2;
  ctx.save();
  ctx.translate(rackX, rackY);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-58, -58, 116, 12, 4);
  ctx.roundRect(-58, -30, 116, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-52, -56, 8, 56);
  ctx.fillRect(44, -56, 8, 56);
  ctx.strokeRect(-52, -56, 8, 56);
  ctx.strokeRect(44, -56, 8, 56);

  // Mini dumbbells on rack
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = hasGoldRack ? '#E5A100' : '#475569';
    ctx.beginPath();
    ctx.roundRect(i * 21 - 8, -72, 16, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#F24E3E' : '#2E86DE';
    ctx.beginPath();
    ctx.roundRect(i * 21 - 9, -44, 18, 14, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // --- REACTIVE NPC COACH (Right side!) ---
  const coachX = w * 0.81;
  const coachY = floorY + 6;
  ctx.save();
  ctx.translate(coachX, coachY - Math.abs(Math.sin(time * (coachCheer > 0.2 ? 12 : 2.5))) * (coachCheer > 0.2 ? 14 : 3));
  // Shadow
  ctx.fillStyle = 'rgba(27,31,42,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coach body (chubby friendly retro coach with whistle!)
  ctx.fillStyle = hasVipCoach ? '#F7B801' : '#2E86DE';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-22, -74, 44, 52, 16);
  ctx.fill();
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#1B1F2A';
  ctx.fillRect(-15, -26, 12, 26);
  ctx.fillRect(3, -26, 12, 26);
  // Head
  ctx.fillStyle = '#EBB28A';
  ctx.beginPath();
  ctx.arc(0, -92, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Baseball cap
  ctx.fillStyle = '#F24E3E';
  ctx.beginPath();
  ctx.arc(0, -96, 18, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-24, -99, 26, 6, 3);
  ctx.fill();
  ctx.stroke();
  // Big mustache
  ctx.fillStyle = '#3B281E';
  ctx.beginPath();
  ctx.ellipse(-6, -86, 7, 3.5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(6, -86, 7, 3.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Holding up "10!" paddle on combos/cheers!
  if (coachCheer > 0.1 || combo >= 3) {
    ctx.save();
    ctx.translate(-34, -84 - Math.sin(time * 16) * 5);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -24, 40, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F24E3E';
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(megaPump ? '11!' : '10!', 0, 1);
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
