// Neon Harbor course: a sunset loop around the docks, built from segments.
// Each segment carries a curve, a hill height and the scenery planted beside it,
// so the renderer can project a pseudo-3D road with real depth.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2100;
export const RUMBLE = 3;
export const TOTAL_LAPS = 3;

export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const COURSE_PLAN = [
  // [segments, curve, hill, district] — the lap story: gantry straight, palm
  // sweep past the marina, crane canyon, lighthouse climb, ferris esses,
  // grandstand run home.
  [26, 0, 0, 'gantry'],
  [30, 1.6, 8, 'palms'],
  [24, 3.2, 26, 'marina'],
  [20, -2.4, 40, 'cranes'],
  [26, -4.2, 90, 'lighthouse'],
  [22, 2.8, 60, 'ferris'],
  [24, 4.6, 18, 'ferris'],
  [20, -3.4, 0, 'grandstand'],
  [28, -1.2, -12, 'grandstand'],
  [24, 0.8, 0, 'gantry'],
];

export function buildHarborCourse() {
  const segments = [];
  let y = 0;
  for (const [planCount, curve, hill, district] of COURSE_PLAN) {
    const count = planCount * 6; // six segments per plan step: a ~35s lap
    const startY = y;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const eased = t * t * (3 - 2 * t);
      segments.push({
        index: segments.length,
        curve: curve * Math.sin(Math.PI * Math.min(1, t * 1.15)),
        y: startY + (hill - startY) * eased,
        district,
        sprites: [],
        itemBox: null,
        boostPad: false,
        finishLine: false,
      });
    }
    y = hill;
  }
  const total = segments.length;
  const rng = seededRng(20261222);
  for (const seg of segments) {
    const i = seg.index;
    if (i % 4 === 0) seg.sprites.push({ kind: 'palm', side: -1, offset: -2.6 - rng() * 1.4, scale: 0.9 + rng() * 0.5 });
    if (i % 4 === 2) seg.sprites.push({ kind: 'lamp', side: 1, offset: 1.55, scale: 1 });
    if (seg.district === 'marina' && i % 7 === 3) seg.sprites.push({ kind: 'boat', side: 1, offset: 4.5 + rng() * 3, scale: 1.1 + rng() });
    if (seg.district === 'cranes' && i % 11 === 5) seg.sprites.push({ kind: 'crane', side: i % 22 < 11 ? -1 : 1, offset: 5.5, scale: 2.6 });
    if ((seg.district === 'grandstand' || seg.district === 'gantry') && i % 6 === 0) seg.sprites.push({ kind: 'stand', side: -1, offset: -4.2, scale: 1.6 });
    if ((seg.district === 'grandstand' || seg.district === 'gantry') && i % 6 === 3) seg.sprites.push({ kind: 'stand', side: 1, offset: 4.2, scale: 1.6 });
    if (i % 17 === 9) seg.sprites.push({ kind: 'balloon', side: rng() > 0.5 ? 1 : -1, offset: 6 + rng() * 4, scale: 1.4 });
    if (i % 23 === 12) seg.sprites.push({ kind: 'billboard', side: -1, offset: -2.2, scale: 1 });
  }
  // Item boxes float in three lanes at readable moments of the lap.
  for (const at of [8, 204, 444, 684, 924, 1164, 1404]) {
    for (const lane of [-0.55, 0, 0.55]) {
      segments[at % total].itemBox = segments[at % total].itemBox || [];
      segments[at % total].itemBox.push({ lane, taken: false, spin: rng() * 6.28 });
    }
  }
  for (const at of [312, 576, 840, 1104, 1368]) segments[at % total].boostPad = true;
  segments[0].finishLine = true;
  segments[1].finishLine = true;
  return { segments, length: total * SEGMENT_LENGTH, count: total };
}

export function segmentAt(course, z) {
  const wrapped = ((z % course.length) + course.length) % course.length;
  return course.segments[Math.floor(wrapped / SEGMENT_LENGTH) % course.count];
}

export function lapOf(course, progress) {
  return Math.min(TOTAL_LAPS, Math.floor(Math.max(0, progress) / course.length) + 1);
}

export function raceFinished(course, progress) {
  return progress >= course.length * TOTAL_LAPS;
}
