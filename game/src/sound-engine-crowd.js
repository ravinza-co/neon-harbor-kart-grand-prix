// Sound with no audio files: a little WebAudio engine whose pitch follows
// speed, item chimes, a boost whoosh and a crowd that cheers near the
// grandstands and roars at the finish. Starts on the first key or click.

export function makeSound() {
  let ctx = null, engineOsc = null, engineGain = null, crowdGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    // crowd: looped filtered noise, gain follows grandstand proximity
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1100; band.Q.value = 0.6;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
    noise.connect(band).connect(crowdGain).connect(ctx.destination);
    noise.start();
    return true;
  }
  function blip(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + when;
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    engine(speedFrac, boosting) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 55 + speedFrac * 165 + (boosting ? 38 : 0);
      engineGain.gain.value = 0.028 + speedFrac * 0.05;
    },
    crowd(level) { if (crowdGain) crowdGain.gain.value = Math.min(0.14, level * 0.14); },
    pickup() { blip(880, 0.12); blip(1318, 0.18, 'sine', 0.16, 0.09); },
    boost() { blip(220, 0.4, 'sawtooth', 0.10); blip(440, 0.4, 'sawtooth', 0.08, 0.06); },
    bump() { blip(110, 0.16, 'square', 0.14); },
    spin() { blip(660, 0.5, 'triangle', 0.14); blip(440, 0.5, 'triangle', 0.12, 0.12); blip(293, 0.6, 'triangle', 0.12, 0.24); },
    count(final) { blip(final ? 1046 : 523, final ? 0.5 : 0.18, 'square', 0.12); },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => blip(f, 0.42, 'triangle', 0.16, i * 0.16)); },
  };
}
