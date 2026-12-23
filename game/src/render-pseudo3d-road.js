// Pseudo-3D road renderer: segmented curves and hills projected from a
// chase camera, over a layered sunset harbour — sun, sea, cranes, a
// lighthouse, a turning ferris wheel and the city skyline behind it all.

import { SEGMENT_LENGTH, ROAD_WIDTH, RUMBLE } from './track-harbor-course.js';
import { drawKart, drawProp, drawItemBox, drawKiteTrap, drawSpeechBubble } from './render-karts-scenery.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const CAMERA_HEIGHT = 1180;
const CAMERA_DEPTH = 0.84;
const DRAW_DISTANCE = 92;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(worldX, worldY, worldZ, cameraX, cameraY, cameraZ) {
  const dz = worldZ - cameraZ;
  const scale = CAMERA_DEPTH / Math.max(1, dz);
  return {
    scale,
    x: VIEW_W / 2 + (scale * (worldX - cameraX) * VIEW_W) / 2,
    y: VIEW_H / 2 - (scale * (worldY - cameraY) * VIEW_H) / 2,
    w: (scale * ROAD_WIDTH * VIEW_W) / 2,
  };
}

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawHarborBackdrop(ctx, parallax, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.38, '#7597de');
  sky.addColorStop(0.62, '#ff7e5f');
  sky.addColorStop(0.85, '#feb47b');
  sky.addColorStop(1, '#ffd98e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 440);
  // low sun with a halo, drifting against the curves
  const sunX = 880 - parallax * 0.35;
  const halo = ctx.createRadialGradient(sunX, 330, 10, sunX, 330, 230);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.35, 'rgba(255,170,90,0.55)');
  halo.addColorStop(1, 'rgba(255,140,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 240, 90, 480, 480);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, 330, 62, 0, 6.29); ctx.fill();
  // early stars + harbour birds
  ctx.fillStyle='rgba(255,255,255,0.85)';
  for(let i=0;i<46;i++){const sx=(i*173)%1280,sy=18+(i*61)%150;ctx.globalAlpha=0.25+((i*37)%60)/100;ctx.fillRect(sx,sy,2.4,2.4);}
  ctx.globalAlpha=1;ctx.strokeStyle='rgba(30,24,70,0.75)';ctx.lineWidth=2.6;ctx.lineCap='round';
  for(let i=0;i<7;i++){const bx=((i*211-parallax*0.7-time*14)%1400+1400)%1400-60,by=96+(i%3)*34+Math.sin(time*2+i)*4,fl=Math.sin(time*7+i*1.7)*5;
    ctx.beginPath();ctx.moveTo(bx-13,by+fl);ctx.quadraticCurveTo(bx-4,by-6,bx,by);ctx.quadraticCurveTo(bx+4,by-6,bx+13,by+fl);ctx.stroke();}
  // cloud bands
  ctx.fillStyle = 'rgba(255,190,170,0.55)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 310 - parallax * (0.5 + i * 0.12)) % 1500 + 1500) % 1500 - 110;
    const cy = 58 + i * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 17, 0, 0, 6.29);
    ctx.ellipse(cx + 80, cy + 8, 90, 13, 0, 0, 6.29);
    ctx.fill();
  }
  // distant skyline + cranes silhouette
  ctx.fillStyle = 'rgba(43,32,92,0.72)';
  const skyOff = -parallax * 0.8;
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 118 + skyOff) % 1500 + 1500) % 1500 - 110;
    const bh = 42 + ((i * 53) % 72);
    ctx.fillRect(bx, 402 - bh, 74, bh);
    ctx.fillStyle = 'rgba(255,228,140,0.9)';
    for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++) {
      if ((i + wy + wx) % 3) ctx.fillRect(bx + 10 + wx * 20, 402 - bh + 12 + wy * 24, 8, 10);
    }
    ctx.fillStyle = 'rgba(43,32,92,0.85)';
  }
  // neon signs on the skyline
  const signs=['GP','#ff2e88','BAR','#00f5d4','PIER','#ffe45e','CAFE','#ff9f1c'];
  ctx.font='900 17px system-ui,sans-serif';ctx.textAlign='center';
  for(let i=0;i<4;i++){const sx=((i*347+150-parallax*0.8)%1500+1500)%1500-110;
    ctx.fillStyle='rgba(10,10,36,0.85)';ctx.fillRect(sx-34,318,68,26);
    ctx.fillStyle=signs[i*2+1];ctx.fillText(signs[i*2],sx,336);}
  // ferris wheel, turning slowly over the marina
  const fx = 335 - parallax * 1.1, fy = 268, fr = 104;
  ctx.strokeStyle = 'rgba(30,24,80,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(fx - 52, 410); ctx.lineTo(fx, fy); ctx.lineTo(fx + 52, 410); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.29); ctx.stroke();
  const cabinColors = ['#ff5d73', '#ffd166', '#4cc9f0', '#06d6a0'];
  for (let i = 0; i < 10; i++) {
    const a = time * 0.12 + (i / 10) * Math.PI * 2;
    const cx = fx + Math.cos(a) * fr, cy = fy + Math.sin(a) * fr;
    ctx.strokeStyle = 'rgba(30,24,80,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(cx, cy); ctx.stroke();
    ctx.fillStyle = cabinColors[i % 4];
    ctx.beginPath(); ctx.arc(cx, cy + 8, 11, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.arc(fx, fy, 12, 0, 6.29); ctx.fill();
  // lighthouse on the point, beam sweeping
  const lx = 1135 - parallax * 1.3;
  ctx.fillStyle = '#f4f1de';
  ctx.beginPath();
  ctx.moveTo(lx - 24, 412); ctx.lineTo(lx - 14, 252); ctx.lineTo(lx + 14, 252); ctx.lineTo(lx + 24, 412);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(lx - 19, 300, 38, 30);
  ctx.fillRect(lx - 22, 356, 44, 30);
  ctx.fillStyle = '#23233d'; ctx.fillRect(lx - 16, 228, 32, 26);
  const beamA = Math.sin(time * 0.5) * 0.5 - 2.6;
  const beam = ctx.createLinearGradient(lx, 240, lx + Math.cos(beamA) * 340, 240 + Math.sin(beamA) * 340);
  beam.addColorStop(0, 'rgba(255,246,190,0.55)'); beam.addColorStop(1, 'rgba(255,246,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx, 240);
  ctx.lineTo(lx + Math.cos(beamA - 0.09) * 340, 240 + Math.sin(beamA - 0.09) * 340);
  ctx.lineTo(lx + Math.cos(beamA + 0.09) * 340, 240 + Math.sin(beamA + 0.09) * 340);
  ctx.closePath(); ctx.fill();
  // sea strip with sun glitter
  const sea = ctx.createLinearGradient(0, 400, 0, 470);
  sea.addColorStop(0, '#ff9e7d'); sea.addColorStop(0.4, '#7a5ea8'); sea.addColorStop(1, '#2b3a7a');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 400, VIEW_W, 74);
  ctx.fillStyle = 'rgba(255,240,190,0.75)';
  for (let i = 0; i < 42; i++) {
    const gx = sunX + Math.sin(i * 12.9898) * (30 + i * 2.4);
    ctx.fillRect(gx, 406 + i * 1.55, 16 + (i % 5) * 7, 2.4);
  }
}

const GROUND = {
  gantry: ['#3d348b', '#463c99'], palms: ['#2a9d8f', '#35b3a2'],
  marina: ['#38618c', '#41729f'], cranes: ['#5c5470', '#6a6280'],
  lighthouse: ['#40916c', '#4ba579'], ferris: ['#7b5ea7', '#8a6db8'],
  grandstand: ['#4361ee', '#4f6ef2'],
};

export function renderRaceView(ctx, state) {
  const { course, player, rivals, traps, time } = state;
  const position = player.progress % course.length;
  const baseIndex = Math.floor(position / SEGMENT_LENGTH);
  const basePercent = (position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = course.segments[baseIndex % course.count];
  const playerY = playerSegment.y + (course.segments[(baseIndex + 1) % course.count].y - playerSegment.y) * basePercent;
  const cameraX = player.lateral * ROAD_WIDTH;
  const cameraY = CAMERA_HEIGHT + playerY;
  const cameraZ = position - PLAYER_Z;

  let parallax = 0;
  for (let n = 0; n < 40; n++) parallax += course.segments[(baseIndex + n) % course.count].curve;
  drawHarborBackdrop(ctx, parallax * 6 + player.lateral * 26, time);

  // project the visible strip
  const drawn = [];
  let x = 0, dx = -(playerSegment.curve * basePercent);
  let maxY = VIEW_H;
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = course.segments[(baseIndex + n) % course.count];
    const looped = baseIndex + n >= course.count;
    const segZ = seg.index * SEGMENT_LENGTH + (looped ? course.length : 0);
    const p1 = project(0, seg.y * 22, segZ, cameraX - x, cameraY, cameraZ);
    const p2 = project(0, course.segments[(seg.index + 1) % course.count].y * 22,
      segZ + SEGMENT_LENGTH, cameraX - x - dx, cameraY, cameraZ);
    x += dx;
    dx += seg.curve;
    seg.clip = maxY;
    seg.p1 = p1; seg.p2 = p2;
    seg.looped = looped;
    if (p1.y <= p2.y || p2.y >= maxY) { drawn.push(null); continue; }
    drawn.push(seg);
    maxY = p1.y;
  }

  // paint far to near
  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const seg = drawn[n];
    if (!seg) continue;
    const { p1, p2 } = seg;
    const band = Math.floor(seg.index / RUMBLE) % 2 === 0;
    const ground = (GROUND[seg.district] || GROUND.gantry)[band ? 0 : 1];
    ctx.fillStyle = ground;
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
    const r1 = p1.w / 7, r2 = p2.w / 7;
    poly(ctx, p1.x - p1.w - r1 * 3.4, p1.y, p1.x - p1.w - r1, p1.y, p2.x - p2.w - r2, p2.y, p2.x - p2.w - r2 * 3.4, p2.y, band ? '#e8c39e' : '#dfb58c');
    poly(ctx, p1.x + p1.w + r1 * 3.4, p1.y, p1.x + p1.w + r1, p1.y, p2.x + p2.w + r2, p2.y, p2.x + p2.w + r2 * 3.4, p2.y, band ? '#e8c39e' : '#dfb58c');
    poly(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, band ? '#e63946' : '#f4f1de');
    poly(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, band ? '#e63946' : '#f4f1de');
    poly(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      seg.finishLine ? '#2b2d42' : band ? '#3a3f5c' : '#343a56');
    // neon edge strips — the harbour at dusk
    const e1 = Math.max(1.5, p1.w * 0.018), e2 = Math.max(1, p2.w * 0.018);
    poly(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1 * 2, p1.y, p2.x - p2.w + e2 * 2, p2.y, p2.x - p2.w, p2.y, '#00f5d4');
    poly(ctx, p1.x + p1.w - e1 * 2, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2 * 2, p2.y, '#ff2e88');
    if (seg.finishLine) {
      const cells = 10;
      for (let c = 0; c < cells; c++) {
        if ((c + seg.index) % 2) continue;
        const fx1 = p1.x - p1.w + (2 * p1.w * c) / cells;
        const fx2 = p1.x - p1.w + (2 * p1.w * (c + 1)) / cells;
        const gx1 = p2.x - p2.w + (2 * p2.w * c) / cells;
        const gx2 = p2.x - p2.w + (2 * p2.w * (c + 1)) / cells;
        poly(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y, '#ffffff');
      }
    } else if (band) {
      for (const lane of [-0.34, 0.34]) {
        const lw1 = p1.w * 0.016, lw2 = p2.w * 0.016;
        poly(ctx, p1.x + lane * p1.w - lw1, p1.y, p1.x + lane * p1.w + lw1, p1.y,
          p2.x + lane * p2.w + lw2, p2.y, p2.x + lane * p2.w - lw2, p2.y, 'rgba(255,255,255,0.75)');
      }
    }
    if(band){ctx.fillStyle='rgba(12,12,30,0.30)';
      for(const lane of[-0.20,0.20])poly(ctx,p1.x+lane*p1.w-p1.w*0.045,p1.y,p1.x+lane*p1.w+p1.w*0.045,p1.y,p2.x+lane*p2.w+p2.w*0.045,p2.y,p2.x+lane*p2.w-p2.w*0.045,p2.y,'rgba(12,12,30,0.30)');}
    if (seg.boostPad) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 9);
      ctx.fillStyle = `rgba(255,190,40,${pulse})`;
      const bw1 = p1.w * 0.42, bw2 = p2.w * 0.42;
      poly(ctx, p1.x - bw1, p1.y, p1.x, p1.y - (p1.y - p2.y) * 0.8, p2.x, p2.y, p2.x - bw2, p2.y, ctx.fillStyle);
      poly(ctx, p1.x + bw1, p1.y, p1.x, p1.y - (p1.y - p2.y) * 0.8, p2.x, p2.y, p2.x + bw2, p2.y, ctx.fillStyle);
    }
  }

  // start gantry straddling the finish line when it is in view
  const gantryRel = ((course.length - position) % course.length + course.length) % course.length;
  if (gantryRel < DRAW_DISTANCE * SEGMENT_LENGTH) {
    const gIndex = Math.floor(((position + gantryRel) % course.length) / SEGMENT_LENGTH);
    const seg = drawn.find((s) => s && s.index === gIndex % course.count);
    if (seg && seg.p1.w > 30) {
      const { p1 } = seg;
      const postH = p1.w * 1.5;
      ctx.fillStyle = '#14142b';
      ctx.fillRect(p1.x - p1.w * 1.18, p1.y - postH, p1.w * 0.07, postH);
      ctx.fillRect(p1.x + p1.w * 1.11, p1.y - postH, p1.w * 0.07, postH);
      const bannerGrad = ctx.createLinearGradient(p1.x - p1.w, 0, p1.x + p1.w, 0);
      bannerGrad.addColorStop(0, '#ff2e88'); bannerGrad.addColorStop(0.5, '#7b2ff7'); bannerGrad.addColorStop(1, '#00c2ff');
      ctx.fillStyle = bannerGrad;
      const bh = p1.w * 0.30;
      ctx.fillRect(p1.x - p1.w * 1.18, p1.y - postH, p1.w * 2.36, bh);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(bh * 0.62)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★ NEON HARBOR GRAND PRIX ★', p1.x, p1.y - postH + bh / 2);
      // chequered flags on the posts
      for (const side of [-1, 1]) {
        const fx = p1.x + side * p1.w * 1.18;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#14142b' : '#ffffff';
          ctx.fillRect(fx + side * c * p1.w * 0.055, p1.y - postH - p1.w * 0.16 + r * p1.w * 0.055, p1.w * 0.055, p1.w * 0.055);
        }
      }
    }
  }

  // props, item boxes, traps and rival karts, far to near, clipped by hills
  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const seg = drawn[n];
    if (!seg) continue;
    const { p1 } = seg;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VIEW_W, seg.clip); ctx.clip();
    for (const sprite of seg.sprites) {
      const sx = p1.x + sprite.offset * p1.w;
      const scale = p1.scale * VIEW_W * 0.0016 * sprite.scale;
      if (scale > 0.02) drawProp(ctx, sprite.kind, sx, p1.y, scale, seg.index);
    }
    if (seg.itemBox) {
      for (const box of seg.itemBox) {
        if (box.taken) continue;
        const bx = p1.x + box.lane * p1.w;
        const size = Math.max(6, p1.w * 0.30);
        drawItemBox(ctx, bx, p1.y - size * 0.85, size, box.spin, time);
      }
    }
    for (const trap of traps) {
      const trapSeg = Math.floor(((trap.atProgress % course.length) + course.length) % course.length / SEGMENT_LENGTH);
      if (trapSeg === seg.index) {
        drawKiteTrap(ctx, p1.x + trap.lane * p1.w, p1.y, Math.max(8, p1.w * 0.22), time);
      }
    }
    for (const rival of rivals) {
      const rel = rival.progress - player.progress;
      if (rel < -PLAYER_Z * 0.4 || rel > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
      const rivalSegIndex = Math.floor((((rival.progress % course.length) + course.length) % course.length) / SEGMENT_LENGTH);
      if (rivalSegIndex !== seg.index) continue;
      const percent = ((rival.progress % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;
      const rx = p1.x + (seg.p2.x - p1.x) * percent + rival.lateral * (p1.w + (seg.p2.w - p1.w) * percent);
      const ry = p1.y + (seg.p2.y - p1.y) * percent;
      const kartW = Math.max(14, (p1.w + (seg.p2.w - p1.w) * percent) * 0.52);
      drawKart(ctx, rx, ry, kartW, rival, {
        number: rival.number, boosting: rival.boostTime > 0, shield: rival.shieldTime > 0,
        time, nameTag: kartW > 62 ? rival.name : null, spoilerText: rival.name,
      });
      if (state.bubble && state.bubble.rival === rival && kartW > 70) {
        drawSpeechBubble(ctx, rx, ry - kartW * 1.18, state.bubble.text);
      }
    }
    ctx.restore();
  }

  return { playerSegment };
}
