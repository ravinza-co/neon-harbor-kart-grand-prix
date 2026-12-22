// Kart physics: throttle, steering, drift charge, slipstream and boost.
// Pure step function — the same code drives the player, the rivals and tests.

export const MAX_SPEED = 11800;        // world units per second
export const BOOST_SPEED = 15600;
export const OFFROAD_SPEED = 5200;
export const ACCEL = 6200;
export const BRAKE = 11000;
export const DRAG = 2600;

export function makeKartState(name, color, helmet) {
  return {
    name, color, helmet,
    progress: 0,          // total distance raced (never wraps)
    lateral: 0,           // -1..1 across the road, beyond = shoulder
    speed: 0,
    steer: 0,             // visual lean -1..1
    driftCharge: 0,       // 0..1 while drifting, pays out as boost
    drifting: false,
    boostTime: 0,
    shieldTime: 0,
    spinTime: 0,
    slipstream: 0,        // 0..1 charge behind a rival
    item: null,
    finished: false,
    finishTime: null,
    bumpCooldown: 0,
  };
}

export function speedKmh(kart) {
  return Math.round((kart.speed / MAX_SPEED) * 148);
}

// input: {throttle, brake, steer:-1..1, drift:boolean}
// env:   {curve, slipstreamTarget:boolean}
export function stepKart(kart, input, env, dt) {
  if (kart.spinTime > 0) {
    kart.spinTime = Math.max(0, kart.spinTime - dt);
    kart.speed = Math.max(0, kart.speed - BRAKE * 0.7 * dt);
    kart.steer = Math.sin(kart.spinTime * 22) * 0.9;
  } else {
    const boosting = kart.boostTime > 0;
    kart.boostTime = Math.max(0, kart.boostTime - dt);
    kart.shieldTime = Math.max(0, kart.shieldTime - dt);
    const offroad = Math.abs(kart.lateral) > 1.02;
    let cap = boosting ? BOOST_SPEED : MAX_SPEED;
    if (offroad && !boosting) cap = OFFROAD_SPEED;
    if (input.throttle && kart.speed < cap) kart.speed = Math.min(cap, kart.speed + ACCEL * dt * (boosting ? 1.5 : 1));
    else kart.speed -= DRAG * dt;
    if (input.brake) kart.speed -= BRAKE * dt;
    if (kart.speed > cap) kart.speed = Math.max(cap, kart.speed - DRAG * 2.2 * dt);
    if (kart.speed > BOOST_SPEED) kart.speed = BOOST_SPEED;
    kart.speed = Math.max(0, kart.speed);

    // Steering bites harder at speed; the curve throws the kart outward.
    const grip = Math.min(1, kart.speed / (MAX_SPEED * 0.55));
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && kart.speed > MAX_SPEED * 0.45;
    if (wantDrift) {
      kart.drifting = true;
      kart.driftCharge = Math.min(1, kart.driftCharge + dt * 0.55);
    } else if (kart.drifting) {
      kart.drifting = false;
      if (kart.driftCharge > 0.35) kart.boostTime = Math.max(kart.boostTime, kart.driftCharge * 1.6);
      kart.driftCharge = 0;
    }
    const steerRate = (kart.drifting ? 1.45 : 1.7) * grip;
    kart.lateral += input.steer * steerRate * dt;
    kart.lateral -= env.curve * grip * dt * 0.16;
    kart.lateral = Math.max(-1.85, Math.min(1.85, kart.lateral));
    kart.steer += ((input.steer * (kart.drifting ? 1.25 : 0.8)) - kart.steer) * Math.min(1, dt * 9);

    // Slipstream: sit in a rival's wake, charge, then slingshot past.
    if (env.slipstreamTarget && kart.speed > MAX_SPEED * 0.6) {
      kart.slipstream = Math.min(1, kart.slipstream + dt * 0.8);
      if (kart.slipstream >= 1) {
        kart.boostTime = Math.max(kart.boostTime, 1.1);
        kart.slipstream = 0;
        kart.slipstreamFired = true;
      }
    } else {
      kart.slipstream = Math.max(0, kart.slipstream - dt * 1.4);
    }
  }
  kart.bumpCooldown = Math.max(0, kart.bumpCooldown - dt);
  kart.progress += kart.speed * dt;
  return kart;
}

export function applySpin(kart) {
  if (kart.shieldTime > 0) { kart.shieldTime = 0; return 'shield-blocked'; }
  kart.spinTime = 1.15;
  kart.boostTime = 0;
  kart.driftCharge = 0;
  return 'spun';
}
