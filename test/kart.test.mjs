// Unit tests for the pure race logic: physics, drift, ranking, items,
// rival memory and finish detection. Run: node --test test/kart.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHarborCourse, lapOf, raceFinished, seededRng, TOTAL_LAPS } from '../game/src/track-harbor-course.js';
import { makeKartState, stepKart, applySpin, MAX_SPEED, BOOST_SPEED } from '../game/src/kart-physics-drift.js';
import { makeMemory, rememberEvent, rivalPlan, rankKarts, positionOf } from '../game/src/rival-memory-ai.js';
import { rollItem, useItem, onBoostPad, trapHits } from '../game/src/items-boost-pads.js';

const drive = (kart, input, env = { curve: 0, slipstreamTarget: false }, seconds = 1) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepKart(kart, input, env, 1 / 60);
};

test('course is a closed harbour loop with boxes, pads and a finish line', () => {
  const course = buildHarborCourse();
  assert.ok(course.count > 200);
  assert.equal(course.length, course.count * 200);
  assert.ok(course.segments.some((s) => s.itemBox && s.itemBox.length === 3));
  assert.ok(course.segments.some((s) => s.boostPad));
  assert.ok(course.segments[0].finishLine);
  assert.ok(course.segments.some((s) => Math.abs(s.curve) > 3));
});

test('throttle accelerates toward top speed, brake and drag slow the kart', () => {
  const kart = makeKartState('T', '#fff', '#000');
  drive(kart, { throttle: true, steer: 0 }, undefined, 4);
  assert.ok(kart.speed > MAX_SPEED * 0.9 && kart.speed <= MAX_SPEED + 1);
  const fast = kart.speed;
  drive(kart, { brake: true, steer: 0 }, undefined, 1);
  assert.ok(kart.speed < fast * 0.4);
});

test('offroad shoulder caps speed well below road pace', () => {
  const kart = makeKartState('T', '#fff', '#000');
  kart.lateral = 1.6; kart.speed = MAX_SPEED;
  drive(kart, { throttle: true, steer: 0 }, undefined, 2);
  assert.ok(kart.speed < MAX_SPEED * 0.55);
});

test('holding a drift charges, releasing pays out boost', () => {
  const kart = makeKartState('T', '#fff', '#000');
  kart.speed = MAX_SPEED * 0.9;
  drive(kart, { throttle: true, steer: 1, drift: true }, undefined, 1.2);
  assert.ok(kart.drifting && kart.driftCharge > 0.35);
  stepKart(kart, { throttle: true, steer: 0, drift: false }, { curve: 0, slipstreamTarget: false }, 1 / 60);
  assert.ok(kart.boostTime > 0.4);
  drive(kart, { throttle: true, steer: 0 }, undefined, 1);
  assert.ok(kart.speed > MAX_SPEED);
  assert.ok(kart.speed <= BOOST_SPEED + 1);
});

test('slipstream charge fires a slingshot boost', () => {
  const kart = makeKartState('T', '#fff', '#000');
  kart.speed = MAX_SPEED * 0.95;
  drive(kart, { throttle: true, steer: 0 }, { curve: 0, slipstreamTarget: true }, 1.6);
  assert.ok(kart.boostTime > 0);
});

test('curve throws the kart outward unless the driver steers in', () => {
  const kart = makeKartState('T', '#fff', '#000');
  kart.speed = MAX_SPEED;
  drive(kart, { throttle: true, steer: 0 }, { curve: 4, slipstreamTarget: false }, 1);
  assert.ok(kart.lateral < -0.2);
});

test('ranking orders by progress, finished karts by finish time', () => {
  const a = makeKartState('A', '#fff', '#000'); a.progress = 5000;
  const b = makeKartState('B', '#fff', '#000'); b.progress = 9000;
  const c = makeKartState('C', '#fff', '#000'); c.progress = 100; c.finished = true; c.finishTime = 120;
  const d = makeKartState('D', '#fff', '#000'); d.progress = 100; d.finished = true; d.finishTime = 118;
  const karts = [a, b, c, d];
  assert.deepEqual(rankKarts(karts).map((k) => k.name), ['D', 'C', 'B', 'A']);
  assert.equal(positionOf(karts, b), 3);
});

test('lap counter and finish detection over three laps', () => {
  const course = buildHarborCourse();
  assert.equal(lapOf(course, 0), 1);
  assert.equal(lapOf(course, course.length + 10), 2);
  assert.equal(lapOf(course, course.length * 2 + 10), TOTAL_LAPS);
  assert.equal(raceFinished(course, course.length * 3 - 1), false);
  assert.equal(raceFinished(course, course.length * 3), true);
});

test('items: chili boosts, coconut shields one spin, kite drops a trap', () => {
  const kart = makeKartState('T', '#fff', '#000');
  kart.item = 'chili';
  assert.equal(useItem(kart).kind, 'boost');
  assert.ok(kart.boostTime >= 2 && kart.item === null);
  kart.item = 'coconut';
  assert.equal(useItem(kart).kind, 'shield');
  assert.equal(applySpin(kart), 'shield-blocked');
  assert.equal(kart.spinTime, 0);
  assert.equal(applySpin(kart), 'spun');
  assert.ok(kart.spinTime > 0);
  kart.item = 'kite'; kart.progress = 10000; kart.lateral = 0.3;
  const trap = useItem(kart);
  assert.equal(trap.kind, 'trap');
  const victim = makeKartState('V', '#fff', '#000');
  victim.progress = trap.atProgress + 100; victim.lateral = 0.35; victim.speed = 6000;
  assert.ok(trapHits(trap, victim));
  victim.lateral = -0.8;
  assert.equal(trapHits(trap, victim), false);
});

test('item roll favours defence for leaders and fire for chasers', () => {
  const rng = seededRng(42);
  let leaderChili = 0, chaserChili = 0;
  for (let i = 0; i < 400; i++) if (rollItem(rng, 1) === 'chili') leaderChili++;
  for (let i = 0; i < 400; i++) if (rollItem(rng, 8) === 'chili') chaserChili++;
  assert.ok(chaserChili > leaderChili * 2);
});

test('boost pad grants a short boost', () => {
  const kart = makeKartState('T', '#fff', '#000');
  onBoostPad(kart);
  assert.ok(kart.boostTime > 1);
});

test('rival memory: bumps make Mira guard the inside line', () => {
  const memory = makeMemory();
  const rival = { progress: 10000 };
  const first = rememberEvent(memory, 'MIRA', 'bump');
  assert.match(first.badge, /MIRA remembers the bump/);
  assert.equal(first.action, 'guard-inside');
  const plan = rivalPlan(memory, rival, -1200, 5);
  assert.equal(plan.guarding, true);
  assert.ok(plan.targetLane < -0.5);
  rememberEvent(memory, 'MIRA', 'bump');
  assert.equal(memory.mood, 'furious');
});

test('rival memory: slipstream makes them weave, clean pass earns room', () => {
  const wary = makeMemory();
  rememberEvent(wary, 'BARA', 'slipstreamed');
  assert.equal(rivalPlan(wary, { progress: 0 }, -1000, 1).weaving, true);
  const respect = makeMemory();
  const reaction = rememberEvent(respect, 'SARI', 'clean-pass');
  assert.equal(reaction.action, 'yield');
  const plan = rivalPlan(respect, { progress: 0 }, 600, 1);
  assert.equal(plan.yielding, true);
  assert.ok(plan.targetLane > 0.5);
});

test('rival memory: being overtaken turns into a hunt with extra pace', () => {
  const memory = makeMemory();
  rememberEvent(memory, 'DITO', 'overtaken');
  const plan = rivalPlan(memory, { progress: 0 }, 800, 1);
  assert.equal(plan.hunting, true);
  assert.ok(plan.paceFactor > 1);
});
