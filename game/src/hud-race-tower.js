// Race HUD: position and lap top-left, timer top-right, the live position
// tower down the right edge, item slot and drift meter bottom-left, speed
// bottom-right, a harbour minimap, and the rival-memory banner up top.
// Every screenshot therefore labels speed, lap, position, item, memory, time.

import { ITEMS } from './items-boost-pads.js';
import { speedKmh } from './kart-physics-drift.js';
import { TOTAL_LAPS } from './track-harbor-course.js';

function panel(ctx, x, y, w, h, fill = 'rgba(10,12,38,0.72)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function drawHud(ctx, state) {
  const { player, ranked, lap, raceTime, bestLap, memoryBanner, message } = state;
  const position = ranked.indexOf(player) + 1;
  ctx.save();
  ctx.textBaseline = 'middle';

  // position + lap, top-left
  panel(ctx, 22, 20, 252, 104);
  ctx.fillStyle = '#ffe45e';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ORDINAL[position - 1], 40, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(`LAP ${lap}/${TOTAL_LAPS}`, 150, 48);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = lap === TOTAL_LAPS ? '#ff8fa3' : '#bde0fe';
  ctx.fillText(lap === TOTAL_LAPS ? 'FINAL LAP!' : 'NEON HARBOR', 150, 82);

  // timer + best lap, top-right
  panel(ctx, 1006, 20, 252, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(formatTime(raceTime), 1240, 56);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#bde0fe';
  ctx.fillText(`BEST LAP ${formatTime(bestLap)}`, 1240, 96);

  // rival-memory banner, top centre — Variant B: dramatic revenge headline
  if (memoryBanner) {
    ctx.font = '900 27px system-ui, sans-serif';
    const label = `🧠 ${memoryBanner}`;
    const tw = ctx.measureText(label).width + 64;
    const grad = ctx.createLinearGradient(640 - tw / 2, 0, 640 + tw / 2, 0);
    grad.addColorStop(0, 'rgba(120,4,52,0.95)'); grad.addColorStop(0.5, 'rgba(190,10,80,0.95)'); grad.addColorStop(1, 'rgba(120,4,52,0.95)');
    panel(ctx, 640 - tw / 2, 16, tw, 58, grad);
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(640 - tw / 2, 16, tw, 58, 14); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 640, 46);
  }

  // position tower, right edge — Variant B: alive with mood + grudge heat
  const MOOD_ICON = { furious: '🔥', annoyed: '😤', wary: '👀', hunting: '🎯', respect: '🤝' };
  panel(ctx, 1092, 146, 166, 8 * 38 + 48);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe45e';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('POSITION', 1108, 171);
  ctx.fillStyle = '#ff8fa3';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('🧠', 1236, 171);
  ranked.forEach((kart, i) => {
    const y = 204 + i * 38;
    const mem = kart.memory || {};
    const grudge = (mem.bumps || 0) + (mem.overtakenBy || 0);
    const hot = kart !== player && grudge > 0 && mem.mood !== 'calm';
    if (kart === player) {
      ctx.fillStyle = 'rgba(255,228,94,0.32)';
      ctx.beginPath(); ctx.roundRect(1100, y - 17, 150, 34, 8); ctx.fill();
      ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 2; ctx.stroke();
    } else if (hot) {
      ctx.fillStyle = 'rgba(255,46,88,0.30)';
      ctx.beginPath(); ctx.roundRect(1100, y - 17, 150, 34, 8); ctx.fill();
      ctx.strokeStyle = '#ff2e58'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(1118, y, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = kart === player || hot ? '900 20px system-ui, sans-serif' : '700 19px system-ui, sans-serif';
    ctx.fillText(`${i + 1} ${kart === player ? 'YOU' : kart.name}`, 1136, y + 1);
    if (kart !== player && MOOD_ICON[mem.mood]) {
      ctx.font = '19px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(MOOD_ICON[mem.mood], 1244, y + 1);
      ctx.textAlign = 'left';
    }
  });

  // minimap: harbour loop outline with every kart as a dot
  panel(ctx, 22, 140, 168, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(106, 204, 62, 42, -0.25, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOR LOOP', 106, 156);
  for (const kart of ranked) {
    const frac = ((kart.progress / state.courseLength) % 1 + 1) % 1;
    const a = frac * Math.PI * 2 - Math.PI / 2 - 0.25;
    const mx = 106 + Math.cos(a) * 62, my = 204 + Math.sin(a) * 42;
    ctx.fillStyle = kart === player ? '#ffe45e' : kart.color;
    ctx.beginPath(); ctx.arc(mx, my, kart === player ? 8 : 6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#14142b'; ctx.lineWidth = 2; ctx.stroke();
  }

  // item slot + drift/boost meters, bottom-left
  panel(ctx, 22, 556, 300, 142);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bde0fe';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('ITEM  [SPACE]', 42, 582);
  if (player.item) {
    const item = ITEMS[player.item];
    ctx.font = '44px system-ui, sans-serif';
    ctx.fillText(item.icon, 42, 632);
    ctx.fillStyle = '#ffe45e';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(item.label, 102, 620);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(item.blurb, 102, 648);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.setLineDash([6, 6]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(42, 602, 54, 54, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('grab a ? box', 110, 630);
  }
  // drift charge / boost state bar
  const meterLabel = player.boostTime > 0 ? 'BOOSTING!' :
    player.drifting ? 'DRIFT CHARGE' : player.slipstream > 0.05 ? 'SLIPSTREAM' : 'DRIFT [SHIFT]';
  const meterValue = player.boostTime > 0 ? Math.min(1, player.boostTime / 2.2) :
    player.drifting ? player.driftCharge : player.slipstream;
  ctx.fillStyle = '#bde0fe';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(meterLabel, 42, 676);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(170, 666, 132, 18, 9); ctx.fill();
  ctx.fillStyle = player.boostTime > 0 ? '#ff9f1c' : '#00f5d4';
  if (meterValue > 0.02) {
    ctx.beginPath(); ctx.roundRect(170, 666, 132 * Math.min(1, meterValue), 18, 9); ctx.fill();
  }
  if (player.shieldTime > 0) {
    ctx.fillStyle = '#8cf0ff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText('🫧 SHIELD UP', 42, 540);
  }

  // speedometer, bottom-right
  panel(ctx, 1018, 556, 240, 142);
  ctx.textAlign = 'center';
  ctx.fillStyle = player.boostTime > 0 ? '#ff9f1c' : '#ffffff';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(String(speedKmh(player)), 1138, 622);
  ctx.fillStyle = '#bde0fe';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('km/h', 1138, 672);

  // centre message (countdown, lap calls, item pickups)
  if (message) {
    ctx.font = '900 44px system-ui, sans-serif';
    const tw = ctx.measureText(message).width + 64;
    panel(ctx, 640 - tw / 2, 118, tw, 66, 'rgba(10,12,38,0.78)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(message, 640, 152);
  }
  ctx.restore();
}

export function drawCountdownLights(ctx, litCount, go) {
  ctx.save();
  const w = 300, x = 640 - w / 2, y = 226;
  panel(ctx, x, y, w, 78, 'rgba(8,8,28,0.88)');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = go ? '#06d6a0' : i < litCount ? '#e63946' : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x + 54 + i * 64, y + 39, 23, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

export function drawResultCard(ctx, state) {
  const { ranked, player, raceTime, bestLap } = state;
  const position = ranked.indexOf(player) + 1;
  ctx.save();
  panel(ctx, 330, 150, 620, 400, 'rgba(10,12,44,0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe45e';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(position === 1 ? '🏆 YOU WIN!' : `FINISHED ${ORDINAL[position - 1]}`, 640, 222);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`Neon Harbor Grand Prix — ${formatTime(raceTime)}  ·  best lap ${formatTime(bestLap)}`, 640, 268);
  ranked.forEach((kart, i) => {
    const y = 316 + i * 30;
    ctx.fillStyle = kart === player ? '#ffe45e' : '#ffffff';
    ctx.font = kart === player ? '900 23px system-ui, sans-serif' : '700 22px system-ui, sans-serif';
    ctx.fillText(`${i + 1}.  ${kart === player ? 'YOU' : kart.name}${kart.finishTime ? `   ${formatTime(kart.finishTime)}` : ''}`, 640, y);
  });
  ctx.fillStyle = '#bde0fe';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('Press R to race again', 640, 530);
  ctx.restore();
}
