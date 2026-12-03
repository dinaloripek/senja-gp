// Small WebAudio synth: an engine hum that follows speed, a soft thud
// for sand, and short chimes for the countdown and the finish. No audio
// files; everything is oscillators, started on the first user gesture.
export function makeAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, seconds, gain = 0.12, type = 'sine') {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    start() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    engine(speedRatio, drifting, running) {
      if (!ctx || !engine) return;
      const target = running ? 55 + speedRatio * 165 : 0;
      engine.frequency.setTargetAtTime(Math.max(40, target), ctx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(running ? 0.028 + speedRatio * 0.03 : 0, ctx.currentTime, 0.08);
      if (drifting) engine.frequency.setTargetAtTime(target * 1.12, ctx.currentTime, 0.03);
    },
    count(final) {
      blip(final ? 880 : 440, final ? 0.35 : 0.14, 0.14, 'square');
    },
    lap() {
      blip(660, 0.12, 0.1);
      setTimeout(() => blip(990, 0.16, 0.1), 90);
    },
    finish(won) {
      const notes = won ? [523, 659, 784, 1046] : [392, 330, 262];
      notes.forEach((f, i) => setTimeout(() => blip(f, 0.22, 0.12), i * 130));
    },
  };
}
