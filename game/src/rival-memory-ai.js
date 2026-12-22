// Rival memory: the seven harbour racers remember what you did to them.
// Bump Mira and she guards the inside line next corner; slipstream Bara and
// he weaves; gift someone a clean overtake and they leave you room. Every
// reaction is announced on screen so the system reads in a screenshot.

export const RIVAL_ROSTER = [
  { name: 'MIRA', color: '#ff4d6d', helmet: '#ffe45e', pace: 0.985, temper: 0.9 },
  { name: 'BARA', color: '#2ec4b6', helmet: '#ffffff', pace: 0.972, temper: 0.6 },
  { name: 'SARI', color: '#ffd166', helmet: '#ef476f', pace: 0.965, temper: 0.4 },
  { name: 'DITO', color: '#7b61ff', helmet: '#06d6a0', pace: 0.958, temper: 0.8 },
  { name: 'LALA', color: '#ff8fa3', helmet: '#118ab2', pace: 0.949, temper: 0.3 },
  { name: 'OMAR', color: '#f4845f', helmet: '#073b4c', pace: 0.941, temper: 0.7 },
  { name: 'NINA', color: '#7209b7', helmet: '#f72585', pace: 0.933, temper: 0.5 },
];

export function makeMemory() {
  return { bumps: 0, overtakenBy: 0, slipstreamed: 0, cleanPasses: 0, mood: 'calm', lastEvent: null };
}

// Record an event and decide the visible reaction. Returns the announcement
// the HUD shows, or null when the rival shrugs it off.
export function rememberEvent(memory, rivalName, event) {
  memory.lastEvent = event;
  if (event === 'bump') {
    memory.bumps += 1;
    memory.mood = memory.bumps >= 2 ? 'furious' : 'annoyed';
    return {
      badge: `${rivalName} remembers the bump`,
      bubble: memory.bumps >= 2 ? 'Again?! Inside line is MINE.' : 'Hey! Watch it!',
      action: 'guard-inside',
    };
  }
  if (event === 'overtaken') {
    memory.overtakenBy += 1;
    memory.mood = 'hunting';
    return {
      badge: `${rivalName} remembers the overtake`,
      bubble: 'Not for long. I am coming back.',
      action: 'chase',
    };
  }
  if (event === 'slipstreamed') {
    memory.slipstreamed += 1;
    memory.mood = 'wary';
    return {
      badge: `${rivalName} felt your slipstream`,
      bubble: 'No free tow this time!',
      action: 'weave',
    };
  }
  if (event === 'clean-pass') {
    memory.cleanPasses += 1;
    memory.mood = 'respect';
    return {
      badge: `${rivalName} respects the clean pass`,
      bubble: 'Clean move. Room is yours.',
      action: 'yield',
    };
  }
  return null;
}

// How a rival drives this tick, given what it remembers about the player.
// Returns {targetLane, paceFactor} — guarding and weaving are lane choices,
// hunting is a pace lift, yielding is a small courtesy lift-off.
export function rivalPlan(memory, rival, playerGap, time) {
  const baseLane = Math.sin(time * 0.35 + rival.progress * 0.00004) * 0.45;
  if (memory.mood === 'furious' || memory.mood === 'annoyed') {
    if (playerGap > -2600 && playerGap < 900) {
      return { targetLane: -0.62, paceFactor: 1.0, guarding: true };
    }
  }
  if (memory.mood === 'wary' && playerGap > -2200 && playerGap < 0) {
    return { targetLane: Math.sin(time * 3.1) * 0.7, paceFactor: 0.995, weaving: true };
  }
  if (memory.mood === 'hunting') return { targetLane: baseLane, paceFactor: 1.018, hunting: true };
  if (memory.mood === 'respect' && Math.abs(playerGap) < 1400) {
    return { targetLane: 0.72, paceFactor: 0.985, yielding: true };
  }
  return { targetLane: baseLane, paceFactor: 1.0 };
}

export function rankKarts(karts) {
  return [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

export function positionOf(karts, kart) {
  return rankKarts(karts).indexOf(kart) + 1;
}
