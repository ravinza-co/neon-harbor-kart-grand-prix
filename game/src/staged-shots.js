// Staged screenshot states: deterministic race moments rendered through the
// real game code (?shot=cover|boost|memory|finish). Each one labels speed,
// lap, position, item/boost, rival memory and the timer via the live HUD.

import { SEGMENT_LENGTH } from './track-harbor-course.js';
import { MAX_SPEED, BOOST_SPEED } from './kart-physics-drift.js';
import { rememberEvent } from './rival-memory-ai.js';

function place(state, kart, segmentsAhead, lane, speedFrac = 0) {
  kart.progress = state.player.progress + segmentsAhead * SEGMENT_LENGTH;
  kart.lateral = lane;
  kart.speed = MAX_SPEED * speedFrac;
}

function confettiBurst(state, count, cx, cy) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind: 'confetti',
      x: cx + (state.rng() - 0.5) * 760,
      y: cy + (state.rng() - 0.5) * 330,
      vx: (state.rng() - 0.5) * 120, vy: 40 + state.rng() * 90,
      life: 1.4, maxLife: 1.6,
      color: ['#ffe45e', '#ff2e88', '#00f5d4', '#ff9f1c', '#4cc9f0'][i % 5],
      size: 7 + state.rng() * 8, rot: state.rng() * 6.28,
    });
  }
}

export function applyStagedShot(state, shot) {
  const { course, player, rivals } = state;
  const [mira, bara, sari, dito, lala, omar, nina] = rivals;
  state.staged = true;
  state.phase = 'racing';
  state.time = 12.4;

  if (shot === 'cover') {
    // On the grid under the gantry: three rows ahead, lights lit, lap 1/3.
    player.progress = course.length - 27 * SEGMENT_LENGTH;
    player.lateral = -0.34; player.speed = 0; player.item = null;
    place(state, mira, 15, -0.38); place(state, bara, 15, 0.38);
    place(state, sari, 11.5, -0.38); place(state, dito, 11.5, 0.38);
    place(state, lala, 9.5, -0.38); place(state, omar, 9.5, 0.34);
    place(state, nina, 5.5, 0.28);
    mira.memory.mood = 'hunting'; mira.memory.overtakenBy = 1;
    // Nina shares the back row beside you, a nose ahead on the grid.
    state.phase = 'countdown';
    state.lightsLit = 3;
    state.raceTime = 0; state.bestLap = null;
    state.memoryBanner = 'RIVALS REMEMBER EVERY BUMP';
    state.message = null;
  } else if (shot === 'boost') {
    // Lap 2, sambal boost lit, item boxes and a boost pad dead ahead,
    // Bara alongside feeling the slipstream he remembers.
    player.progress = course.length + 426 * SEGMENT_LENGTH;
    player.lateral = -0.18; player.speed = BOOST_SPEED * 0.97;
    player.boostTime = 1.7; player.item = 'chili'; player.steer = 0.35;
    place(state, mira, 13, 0.32, 0.97); mira.memory.mood = 'hunting'; mira.memory.overtakenBy = 2;
    place(state, bara, 7.6, 0.50, 0.95);
    place(state, sari, -4, -0.5, 0.94);
    place(state, dito, -9, 0.4, 0.93);
    place(state, lala, -14, -0.2, 0.92);
    place(state, omar, -19, 0.55, 0.91);
    place(state, nina, -24, -0.55, 0.90);
    bara.memory.slipstreamed = 1; bara.memory.bumps = 1; bara.memory.mood = 'wary';
    state.memoryBanner = 'BARA felt your slipstream — weaving';
    state.bubble = { rival: bara, text: 'No free tow this time!' };
    state.message = '🌶 SAMBAL BOOST!';
    state.raceTime = 52.6; state.bestLap = 25.2;
    confettiBurst(state, 26, 640, 560);
  } else if (shot === 'memory') {
    // The overtake Mira saw coming: she remembers the lap-1 bump and is
    // guarding the inside line while you dive around her, shield up.
    player.progress = course.length + 1230 * SEGMENT_LENGTH;
    player.lateral = -0.02; player.speed = MAX_SPEED * 1.04;
    player.boostTime = 0.8; player.item = 'coconut'; player.shieldTime = 6;
    player.steer = -0.55; player.drifting = true; player.driftCharge = 0.72;
    mira.memory.bumps = 2; mira.memory.mood = 'furious';
    place(state, mira, 5.0, -0.48, 0.96);
    mira.guarding = true;
    place(state, bara, 11, 0.28, 0.97); bara.memory.mood = 'wary'; bara.memory.bumps = 1;
    place(state, sari, -5, 0.55, 0.94);
    place(state, dito, -10, -0.45, 0.93);
    place(state, lala, -15, 0.15, 0.92);
    place(state, omar, -20, -0.6, 0.91);
    place(state, nina, -25, 0.5, 0.90);
    const reaction = rememberEvent(mira.memory, 'MIRA', 'bump');
    state.memoryBanner = 'MIRA remembers the bump — guarding inside';
    state.bubble = { rival: mira, text: reaction.bubble };
    state.message = 'OVERTAKING MIRA FOR P2!';
    state.raceTime = 64.3; state.bestLap = 24.8;
    state.traps.push({ atProgress: player.progress + 20 * SEGMENT_LENGTH, lane: -0.3, owner: sari });
  } else if (shot === 'finish') {
    // Final lap, crossing first under the gantry: confetti, trophy call,
    // Mira second and remembering exactly how you took the lead.
    player.progress = course.length * 3 - 8 * SEGMENT_LENGTH;
    player.lateral = 0.05; player.speed = BOOST_SPEED * 0.94;
    player.boostTime = 1.2; player.item = 'kite';
    place(state, mira, -1.3, -0.74, 0.97);
    place(state, bara, -1.9, 0.80, 0.96); bara.memory.mood = 'wary'; bara.memory.bumps = 1;
    place(state, sari, -16, -0.15, 0.95);
    place(state, dito, -21, 0.6, 0.94);
    place(state, lala, -26, -0.55, 0.93);
    place(state, omar, -31, 0.2, 0.92);
    place(state, nina, -36, -0.35, 0.91);
    mira.memory.overtakenBy = 3; mira.memory.mood = 'hunting';
    state.memoryBanner = 'MIRA remembers the overtake — P2';
    state.message = '🏆 FINISH — YOU CROSS FIRST!';
    state.raceTime = 78.4; state.bestLap = 24.8;
    confettiBurst(state, 150, 640, 300);
  }
  state.bannerUntil = Infinity;
  state.bubbleUntil = Infinity;
  state.messageUntil = Infinity;
  return state;
}
