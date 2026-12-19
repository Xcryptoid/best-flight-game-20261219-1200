// All sound is synthesised: a puttering radial engine (two detuned saws
// through a low-pass), wind that rises with airspeed, a two-note chime when
// a ring is threaded, a soft thud for parcels and arrivals. Starts on the
// first user gesture, as browsers require; M mutes.

export function createAudioEngine() {
  let ctx = null;
  let engineOsc = null, engineOsc2 = null, engineGain = null, engineFilter = null;
  let windSource = null, windGain = null, windFilter = null;
  let master = null;
  let muted = false;

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);

    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 58;
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'square';
    engineOsc2.frequency.value = 29;
    const putter = ctx.createOscillator();
    putter.type = 'sine';
    putter.frequency.value = 13;
    const putterGain = ctx.createGain();
    putterGain.gain.value = 0.35;
    putter.connect(putterGain);
    putterGain.connect(engineGain.gain);
    engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start(); engineOsc2.start(); putter.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSource.start();
  }

  function setFlightSound(throttle, speed, engineOn) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const rpm = engineOn ? 46 + throttle * 74 : 0;
    engineOsc.frequency.setTargetAtTime(Math.max(rpm, 1), t, 0.08);
    engineOsc2.frequency.setTargetAtTime(Math.max(rpm / 2, 1), t, 0.08);
    engineFilter.frequency.setTargetAtTime(320 + throttle * 900, t, 0.1);
    engineGain.gain.setTargetAtTime(engineOn ? 0.05 + throttle * 0.11 : 0, t, 0.12);
    windGain.gain.setTargetAtTime(Math.min(0.16, speed / 620), t, 0.2);
    windFilter.frequency.setTargetAtTime(420 + speed * 9, t, 0.2);
  }

  function tone(freq, when, length, type = 'sine', volume = 0.16) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const startAt = ctx.currentTime + when;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + length);
    osc.connect(gain);
    gain.connect(master);
    osc.start(startAt);
    osc.stop(startAt + length + 0.05);
  }

  return {
    start,
    setFlightSound,
    ringChime() { tone(880, 0, 0.35); tone(1318, 0.09, 0.45); },
    parcelThud() { tone(96, 0, 0.28, 'triangle', 0.3); tone(587, 0.05, 0.3, 'sine', 0.1); },
    landingThump() { tone(72, 0, 0.4, 'triangle', 0.34); },
    stallHorn() { tone(392, 0, 0.22, 'square', 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.55)); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
  };
}
