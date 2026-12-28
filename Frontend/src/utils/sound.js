// Sounds are generated with the Web Audio API, so no audio files are needed.
const AudioCtx = () => window.AudioContext || window.webkitAudioContext;

export function startAmbient(kind) {
  if (kind === "off" || !AudioCtx()) return () => {};
  const ctx = new (AudioCtx())();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = kind === "rain" ? white * 0.5 : last * 3.5;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = { rain: 2500, waves: 700, deep: 500 }[kind];
  const gain = ctx.createGain();
  gain.gain.value = 0.15;
  source.connect(filter).connect(gain).connect(ctx.destination);
  if (kind === "waves") {
    // A slow swell in volume.
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.12;
    depth.gain.value = 0.11;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
  }
  source.start();
  ctx.resume().catch(() => {});
  return () => ctx.close().catch(() => {});
}

export function chime() {
  if (!AudioCtx()) return;
  const ctx = new (AudioCtx())();
  [660, 880, 1100].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = ctx.currentTime + i * 0.25;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.6);
  });
  setTimeout(() => ctx.close().catch(() => {}), 1500);
}
