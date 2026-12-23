// Neon Harbor Grand Prix — race loop, input and race direction.
// Eight karts, three laps of the sunset harbour, items, drift boost,
// slipstream slingshots and rivals who remember exactly what you did.

import { buildHarborCourse, segmentAt, lapOf, raceFinished, seededRng, SEGMENT_LENGTH } from './track-harbor-course.js';
import { makeKartState, stepKart, applySpin, MAX_SPEED } from './kart-physics-drift.js';
import { RIVAL_ROSTER, makeMemory, rememberEvent, rivalPlan, rankKarts, positionOf } from './rival-memory-ai.js';
import { rollItem, useItem, onBoostPad, trapHits, ITEMS } from './items-boost-pads.js';
import { renderRaceView, VIEW_W, VIEW_H } from './render-pseudo3d-road.js';
import { drawKart } from './render-karts-scenery.js';
import { drawHud, drawCountdownLights, drawResultCard } from './hud-race-tower.js';
import { makeSound } from './sound-engine-crowd.js';
import { applyStagedShot } from './staged-shots.js';

export function createRace(seed = 7) {
  const course = buildHarborCourse();
  const player = makeKartState('YOU', '#00c2ff', '#ffe45e');
  player.number = 8;
  const rivals = RIVAL_ROSTER.map((r, i) => {
    const kart = makeKartState(r.name, r.color, r.helmet);
    kart.number = i + 1;
    kart.pace = r.pace;
    kart.temper = r.temper;
    kart.memory = makeMemory();
    // starting grid: two karts per row, player at the back with work to do
    kart.progress = (3 - Math.floor(i / 2)) * 4 * SEGMENT_LENGTH;
    kart.lateral = i % 2 === 0 ? -0.36 : 0.36;
    return kart;
  });
  player.lateral = -0.36;
  return {
    course, player, rivals,
    karts: [player, ...rivals],
    traps: [], particles: [],
    rng: seededRng(seed),
    phase: 'countdown', countdown: 3.6, lightsLit: 0,
    raceTime: 0, lapStart: 0, bestLap: null, lastLap: 1,
    memoryBanner: null, bannerUntil: 0,
    bubble: null, bubbleUntil: 0,
    message: null, messageUntil: 0,
    time: 0, paused: false, finishedAt: null,
    prevGaps: new Map(), sound: null,
  };
}

export function announce(state, reaction, rival) {
  if (!reaction) return;
  state.memoryBanner = reaction.badge +
    (reaction.action === 'guard-inside' ? ' — guarding inside' :
     reaction.action === 'weave' ? ' — weaving to break the tow' :
     reaction.action === 'chase' ? ' — hunting you down' : ' — leaving you room');
  state.bannerUntil = state.time + 4.5;
  state.bubble = { rival, text: reaction.bubble };
  state.bubbleUntil = state.time + 3.6;
}

function say(state, text, seconds = 2.4) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

function spawnParticles(state, kind, count, x, y) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind, x: x + (state.rng() - 0.5) * 130, y: y + (state.rng() - 0.5) * 30,
      vx: (state.rng() - 0.5) * 260, vy: -60 - state.rng() * 190,
      life: 0.7 + state.rng() * 0.9, maxLife: 1.6,
      color: ['#ffe45e', '#ff2e88', '#00f5d4', '#ff9f1c', '#ffffff'][i % 5],
      size: 4 + state.rng() * 7, rot: state.rng() * 6.28,
    });
  }
}

export function updateRace(state, input, dt) {
  const { course, player, rivals } = state;
  state.time += dt;
  if (state.bannerUntil < state.time) state.memoryBanner = null;
  if (state.bubbleUntil < state.time) state.bubble = null;
  if (state.messageUntil < state.time) state.message = null;
  for (const p of state.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.kind === 'confetti' ? 240 : 60) * dt; p.rot += dt * 7;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.paused) return;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    state.lightsLit = Math.max(0, Math.min(4, 4 - Math.ceil(state.countdown - 0.6)));
    if (state.countdown <= 0.6 && state.phase === 'countdown') {
      state.phase = 'racing';
      say(state, 'GO! GO! GO!', 1.6);
      state.sound?.count(true);
    }
    return;
  }
  if (state.phase === 'finished') {
    // roll on slowly behind the result card, crowd roaring
    player.speed = Math.max(0, player.speed - 3000 * dt);
    player.progress += player.speed * dt;
    state.sound?.crowd(1);
    return;
  }

  state.raceTime += dt;
  const playerSegment = segmentAt(course, player.progress);
  // slipstream target: a rival just ahead in nearly the same lane
  let slipTarget = null;
  for (const rival of rivals) {
    const gap = rival.progress - player.progress;
    if (gap > 500 && gap < 2500 && Math.abs(rival.lateral - player.lateral) < 0.32) slipTarget = rival;
  }
  const wasSlip = player.slipstreamFired;
  stepKart(player, input, { curve: playerSegment.curve, slipstreamTarget: !!slipTarget }, dt);
  if (player.slipstreamFired && !wasSlip && slipTarget) {
    announce(state, rememberEvent(slipTarget.memory, slipTarget.name, 'slipstreamed'), slipTarget);
    say(state, 'SLIPSTREAM SLINGSHOT!', 1.8);
    state.sound?.boost();
  }
  player.slipstreamFired = false;
  if (player.drifting) spawnParticles(state, 'spark', 2, 640 + player.lateral * 60, 668);
  if (input.useItem) {
    const effect = useItem(player);
    if (effect) {
      say(state, `${ITEMS[effect.kind === 'boost' ? 'chili' : effect.kind === 'shield' ? 'coconut' : 'kite'].icon} ${effect.label}!`, 1.8);
      if (effect.kind === 'trap') state.traps.push({ atProgress: effect.atProgress, lane: effect.lane, owner: player });
      if (effect.kind === 'boost') state.sound?.boost();
    }
  }

  // rivals drive their plan, coloured by memory and gentle rubber-banding
  for (const rival of rivals) {
    if (rival.finished) { rival.progress += rival.speed * dt; continue; }
    const gapToPlayer = player.progress - rival.progress;
    const plan = rivalPlan(rival.memory, rival, gapToPlayer, state.time);
    const rubber = Math.max(-0.035, Math.min(0.045, gapToPlayer / 260000));
    const targetSpeed = MAX_SPEED * rival.pace * plan.paceFactor * (1 + rubber);
    const seg = segmentAt(course, rival.progress);
    const steer = Math.max(-1, Math.min(1, (plan.targetLane - rival.lateral) * 1.6));
    stepKart(rival, {
      throttle: rival.speed < targetSpeed, brake: rival.speed > targetSpeed * 1.06,
      steer, drift: Math.abs(seg.curve) > 3.4 && rival.speed > MAX_SPEED * 0.8,
    }, { curve: seg.curve, slipstreamTarget: false }, dt);
    if (rival.speed > targetSpeed) rival.speed = Math.max(targetSpeed, rival.speed - 2400 * dt);
    rival.guarding = !!plan.guarding;
    rival.weaving = !!plan.weaving;
  }

  // contact: bumps are remembered, overtakes are noticed
  for (const rival of rivals) {
    const gap = rival.progress - player.progress;
    const prev = state.prevGaps.get(rival.name);
    if (prev !== undefined && prev > 0 && gap <= 0 && state.raceTime > 2) {
      const clean = player.bumpCooldown <= 0;
      announce(state, rememberEvent(rival.memory, rival.name, clean ? 'clean-pass' : 'overtaken'), rival);
      say(state, `P${positionOf(state.karts, player)} — past ${rival.name}!`, 1.8);
    }
    state.prevGaps.set(rival.name, gap);
    if (Math.abs(gap) < 420 && Math.abs(rival.lateral - player.lateral) < 0.34 &&
        player.bumpCooldown <= 0 && rival.bumpCooldown <= 0 && player.speed > 3000) {
      player.bumpCooldown = 1.4; rival.bumpCooldown = 1.4;
      player.speed *= 0.82; rival.speed *= 0.9;
      rival.lateral += rival.lateral >= player.lateral ? 0.16 : -0.16;
      announce(state, rememberEvent(rival.memory, rival.name, 'bump'), rival);
      state.sound?.bump();
      spawnParticles(state, 'spark', 10, 640, 620);
    }
  }

  // pickups, pads and traps
  const segNow = segmentAt(course, player.progress);
  if (segNow.itemBox && !player.item) {
    for (const box of segNow.itemBox) {
      if (!box.taken && Math.abs(box.lane - player.lateral) < 0.34) {
        box.taken = true;
        player.item = rollItem(state.rng, positionOf(state.karts, player));
        say(state, `${ITEMS[player.item].icon} ${ITEMS[player.item].label} — SPACE to use`, 2.2);
        state.sound?.pickup();
        setTimeout(() => { box.taken = false; }, 9000);
      }
    }
  }
  if (segNow.boostPad && Math.abs(player.lateral) < 0.5 && player.boostTime < 0.4) {
    onBoostPad(player);
    say(state, '⚡ BOOST PAD!', 1.2);
    state.sound?.boost();
  }
  for (const trap of state.traps) {
    for (const kart of state.karts) {
      if (kart === trap.owner || trap.sprung) continue;
      if (trapHits(trap, kart)) {
        trap.sprung = true;
        const result = applySpin(kart);
        if (kart === player) { say(state, result === 'spun' ? '🪁 KITE TRAP! You spin!' : '🫧 Shield blocked the kite!', 2); state.sound?.spin(); }
        else say(state, `🪁 ${kart.name} spins on a kite!`, 2);
      }
    }
  }
  state.traps = state.traps.filter((t) => !t.sprung && player.progress - t.atProgress < course.length);

  // laps and the finish
  const lap = lapOf(course, player.progress);
  if (lap !== state.lastLap) {
    const lapTime = state.raceTime - state.lapStart;
    if (state.bestLap == null || lapTime < state.bestLap) state.bestLap = lapTime;
    state.lapStart = state.raceTime;
    state.lastLap = lap;
    say(state, lap === 3 ? '🏁 FINAL LAP!' : `LAP ${lap} — ${lapTime.toFixed(1)}s`, 2.4);
    state.sound?.crowd(0.9);
  }
  for (const kart of state.karts) {
    if (!kart.finished && raceFinished(course, kart.progress)) {
      kart.finished = true;
      kart.finishTime = state.raceTime;
      if (kart === player) {
        state.phase = 'finished';
        state.finishedAt = state.raceTime;
        const lapTime = state.raceTime - state.lapStart;
        if (state.bestLap == null || lapTime < state.bestLap) state.bestLap = lapTime;
        spawnParticles(state, 'confetti', 130, 640, 300);
        state.sound?.fanfare();
        try {
          const prev = Number(localStorage.getItem('neon-harbor-best') || 0);
          if (!prev || state.raceTime < prev) localStorage.setItem('neon-harbor-best', String(state.raceTime));
        } catch { /* private mode: best time simply does not persist */ }
      }
    }
  }
  const district = segNow.district;
  state.sound?.crowd(district === 'grandstand' || district === 'gantry' ? 0.75 : 0.22);
  state.sound?.engine(Math.min(1.25, player.speed / MAX_SPEED), player.boostTime > 0);
}

export function drawRace(ctx, state) {
  renderRaceView(ctx, state);
  const { player } = state;
  // speed lines while boosting sell the velocity
  if (player.boostTime > 0 || player.speed > MAX_SPEED * 0.86) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 44; i++) {
      const y = 70 + ((i * 97 + state.time * 1250) % 560);
      const side = i % 2 ? 1 : -1;
      const x = side > 0 ? VIEW_W - 26 - (i * 53) % 250 : 26 + (i * 53) % 250;
      ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.62)' : 'rgba(255,210,90,0.75)';
      ctx.lineWidth = 3 + (i % 3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - side * (92 + (i % 4) * 26), y + 20); ctx.stroke();
    }
    // radial burst streaks from the vanishing point
    for(let i=0;i<22;i++){const a=i/22*6.283+0.12;const r1=330+((i*61+state.time*900)%190);
      const cx=640+Math.cos(a)*r1*1.45, cy=370+Math.sin(a)*r1*0.78;
      ctx.strokeStyle=i%3?'rgba(255,255,255,0.5)':'rgba(125,249,255,0.65)';ctx.lineWidth=2.6+(i%3);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*86,cy+Math.sin(a)*48);ctx.stroke();}
    const vig = ctx.createRadialGradient(640, 380, 300, 640, 380, 760);
    vig.addColorStop(0, 'rgba(255,140,40,0)'); vig.addColorStop(1, 'rgba(255,110,30,0.20)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
  // the player's kart, big in the foreground, leaning with the steering
  const kartX = VIEW_W / 2 + player.lateral * 118 + player.steer * 26;
  const bounce = Math.sin(state.time * 21) * Math.min(3, player.speed / 4000);
  drawKart(ctx, kartX, 702 + bounce, 300, player, {
    number: player.number, boosting: player.boostTime > 0,
    shield: player.shieldTime > 0, time: state.time, spoilerText: 'YOU · NEON HARBOR',
  });
  if (player.drifting) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(kartX + side * 150, 690, 52, 20, 0, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.kind === 'confetti') ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.42, 0, 6.29); ctx.fill(); }
    ctx.restore();
  }
  const ranked = rankKarts(state.karts);
  drawHud(ctx, {
    player, ranked, lap: lapOf(state.course, player.progress),
    raceTime: state.raceTime, bestLap: state.bestLap,
    memoryBanner: state.memoryBanner, message: state.message,
    courseLength: state.course.length,
  });
  if (state.phase === 'countdown') drawCountdownLights(ctx, state.lightsLit, false);
  if (state.phase === 'finished' && !state.staged) {
    drawResultCard(ctx, { ranked, player, raceTime: state.raceTime, bestLap: state.bestLap });
  }
  if (!state.staged) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,38,0.55)';
    ctx.beginPath(); ctx.roundRect(372, 684, 536, 30, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('↑ drive · ←→ / mouse steer · SHIFT drift · SPACE item · P pause · R restart', 640, 700);
    ctx.restore();
  }
}

// Browser boot: keyboard + mouse, fixed-step updates, staged screenshot mode.
export function bootGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  let state = createRace(Number(params.get('seed') || 7));
  state.sound = makeSound();
  const shot = params.get('shot');
  if (shot) {
    applyStagedShot(state, shot);
    drawRace(ctx, state);
    document.title = `Neon Harbor Grand Prix — ${shot}`;
    return state;
  }
  const keys = {};
  let mouseSteer = 0, mouseDown = false;
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    state.sound.unlock();
    if (e.code === 'KeyP') state.paused = !state.paused;
    if (e.code === 'KeyR') { const s = state.sound; state = createRace(7); state.sound = s; }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseSteer = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2.4));
  });
  canvas.addEventListener('pointerdown', () => { mouseDown = true; state.sound.unlock(); });
  addEventListener('pointerup', () => { mouseDown = false; });
  let last = performance.now(), itemQueued = false;
  addEventListener('keydown', (e) => { if (e.code === 'Space') itemQueued = true; });
  canvas.addEventListener('click', () => { itemQueued = true; });
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const keySteer = (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0);
    updateRace(state, {
      throttle: !!(keys.ArrowUp || keys.KeyW || mouseDown),
      brake: !!(keys.ArrowDown || keys.KeyS),
      steer: keySteer !== 0 ? keySteer : mouseSteer,
      drift: !!(keys.ShiftLeft || keys.ShiftRight),
      useItem: itemQueued,
    }, dt);
    itemQueued = false;
    drawRace(ctx, state);
    if (state.paused) {
      ctx.fillStyle = 'rgba(8,8,30,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#fff'; ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('PAUSED — P to resume', 640, 360);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return state;
}
