// Sound, all synthesized with Web Audio (no files): an engine rumble that follows the throttle,
// a rising scan tone, a chime per discovery, a choir chord for a song shard, and soft pings.
// Audio starts on the first key press, as browsers require, and M-key style muting is N.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let scanTone = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    engine = makeEngine();
    scanTone = makeScanTone();
    return true;
  }

  function makeEngine() {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown noise: Math.random is fine for sound only
      data[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return { gain, filter };
  }

  function makeScanTone() {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 330;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    osc.connect(gain).connect(master);
    osc.start();
    return { osc, gain };
  }

  function note(freq, start, length, type = 'sine', volume = 0.25) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  function play(event) {
    const t = ctx.currentTime;
    switch (event.type) {
      case 'ping': note(880, t, 0.35, 'sine', 0.12); note(1320, t + 0.08, 0.3, 'sine', 0.08); break;
      case 'discovery': [523, 659, 784].forEach((f, i) => note(f, t + i * 0.09, 0.6, 'triangle', 0.18)); break;
      case 'dock': [392, 523].forEach((f, i) => note(f, t + i * 0.12, 0.5, 'sine', 0.2)); break;
      case 'upgrade': note(660, t, 0.25, 'square', 0.08); note(990, t + 0.1, 0.3, 'square', 0.06); break;
      case 'impact': note(90, t, 0.3, 'sawtooth', 0.25); break;
      case 'lost': [220, 185, 147].forEach((f, i) => note(f, t + i * 0.3, 0.9, 'sawtooth', 0.12)); break;
      case 'won': [392, 494, 587, 784, 988].forEach((f, i) => note(f, t + i * 0.18, 1.6, 'triangle', 0.15)); break;
      default: break;
    }
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },
    /** Called once per rendered frame with the step's state and events. */
    update(state, events) {
      if (!ctx) return;
      const ship = state.ship;
      const flying = state.screen === 'flight';
      engine.gain.gain.setTargetAtTime(flying && ship.thrusting ? 0.5 : ship.braking && flying ? 0.22 : 0, ctx.currentTime, 0.05);
      engine.filter.frequency.setTargetAtTime(ship.thrusting ? 520 : 300, ctx.currentTime, 0.1);
      const target = state.scan.target ? state.sector.sites.find((s) => s.id === state.scan.target) : null;
      const scanning = flying && state.scan.active && target;
      scanTone.gain.gain.setTargetAtTime(scanning ? 0.06 : 0, ctx.currentTime, 0.05);
      if (scanning) scanTone.osc.frequency.setTargetAtTime(300 + target.progress * 500, ctx.currentTime, 0.05);
      for (const e of events) {
        if (e.type === 'discovery' && e.entry.gains.some((g) => g.color === 'shard')) play({ type: 'won' });
        else play(e);
      }
    },
  };
}
