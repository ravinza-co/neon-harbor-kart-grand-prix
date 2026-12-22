// Items you pick up on the harbour loop. Each one reads at a glance:
// a red sambal chili (boost), a coconut bubble (shield), a paper kite
// dropped behind you as a trap. Boost pads are painted on the tarmac.

export const ITEMS = {
  chili: {
    id: 'chili', label: 'SAMBAL BOOST', icon: '🌶',
    blurb: 'Chili fire: 2.2s of boost',
  },
  coconut: {
    id: 'coconut', label: 'COCONUT SHIELD', icon: '🥥',
    blurb: 'Bubble shield: blocks one spin',
  },
  kite: {
    id: 'kite', label: 'KITE TRAP', icon: '🪁',
    blurb: 'Drop a kite: rivals spin on it',
  },
};

export function rollItem(rng, position) {
  // Leaders get defence, chasers get fire — the classic kart balance.
  const roll = rng();
  if (position <= 2) return roll < 0.55 ? 'coconut' : roll < 0.85 ? 'kite' : 'chili';
  if (position >= 6) return roll < 0.6 ? 'chili' : roll < 0.85 ? 'coconut' : 'kite';
  return roll < 0.4 ? 'chili' : roll < 0.72 ? 'coconut' : 'kite';
}

// Use the held item. Returns an effect descriptor the loop applies and
// announces; traps are placed by the caller at the kart's position.
export function useItem(kart) {
  if (!kart.item) return null;
  const item = ITEMS[kart.item];
  kart.item = null;
  if (item.id === 'chili') {
    kart.boostTime = Math.max(kart.boostTime, 2.2);
    return { kind: 'boost', label: item.label, seconds: 2.2 };
  }
  if (item.id === 'coconut') {
    kart.shieldTime = 9;
    return { kind: 'shield', label: item.label, seconds: 9 };
  }
  return { kind: 'trap', label: item.label, atProgress: kart.progress - 500, lane: kart.lateral };
}

export function onBoostPad(kart) {
  kart.boostTime = Math.max(kart.boostTime, 1.15);
  return { kind: 'pad-boost', label: 'BOOST PAD', seconds: 1.15 };
}

export function trapHits(trap, kart) {
  return Math.abs(kart.progress - trap.atProgress) < 260 &&
    Math.abs(kart.lateral - trap.lane) < 0.34 && kart.speed > 2000;
}
