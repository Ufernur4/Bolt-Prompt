let audioCtx: AudioContext | null = null;
let _muted = typeof window !== "undefined" && localStorage.getItem("xplay-muted") === "true";

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

export function isMuted(): boolean {
  return _muted;
}

export function toggleMute(): boolean {
  _muted = !_muted;
  localStorage.setItem("xplay-muted", String(_muted));
  return _muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.15,
  ramp?: { end: number; time?: number }
) {
  if (_muted) return;
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  if (ramp) {
    osc.frequency.exponentialRampToValueAtTime(ramp.end, ctx.currentTime + (ramp.time ?? duration));
  }
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration: number, volume = 0.08) {
  if (_muted) return;
  const ctx = getCtx();
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2000;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  src.stop(ctx.currentTime + duration);
}

export const SFX = {
  click() {
    playTone(800, 0.06, "sine", 0.1);
  },
  tap() {
    playTone(600, 0.04, "triangle", 0.08);
  },
  move() {
    playTone(440, 0.1, "sine", 0.08);
  },
  place() {
    playTone(520, 0.12, "triangle", 0.1);
  },
  capture() {
    playTone(300, 0.2, "sawtooth", 0.08, { end: 150 });
  },
  flip() {
    playTone(1200, 0.08, "sine", 0.06, { end: 800 });
  },
  match() {
    playTone(660, 0.1, "sine", 0.12);
    setTimeout(() => playTone(880, 0.15, "sine", 0.12), 80);
  },
  correct() {
    playTone(523, 0.08, "sine", 0.1);
    setTimeout(() => playTone(659, 0.08, "sine", 0.1), 60);
    setTimeout(() => playTone(784, 0.12, "sine", 0.1), 120);
  },
  wrong() {
    playTone(300, 0.15, "square", 0.06);
    setTimeout(() => playTone(250, 0.2, "square", 0.06), 100);
  },
  roll() {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => playNoise(0.04, 0.06), i * 40);
    }
  },
  throw() {
    playTone(400, 0.2, "sine", 0.08, { end: 200 });
    playNoise(0.1, 0.04);
  },
  hit() {
    playNoise(0.08, 0.1);
    playTone(500, 0.08, "triangle", 0.06);
  },
  strike() {
    playNoise(0.15, 0.12);
    setTimeout(() => playTone(880, 0.15, "sine", 0.1), 50);
    setTimeout(() => playTone(1100, 0.2, "sine", 0.12), 120);
  },
  spin() {
    playTone(300, 0.6, "sine", 0.05, { end: 100, time: 0.6 });
  },
  tick() {
    playTone(1000, 0.03, "sine", 0.06);
  },
  tickWarning() {
    playTone(1200, 0.05, "square", 0.08);
  },
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.2, "sine", 0.12), i * 100);
    });
    setTimeout(() => playNoise(0.3, 0.04), 300);
  },
  lose() {
    const notes = [400, 350, 300, 250];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.25, "sawtooth", 0.06), i * 120);
    });
  },
  streak() {
    playTone(880, 0.06, "sine", 0.1);
    setTimeout(() => playTone(1100, 0.06, "sine", 0.1), 50);
    setTimeout(() => playTone(1320, 0.1, "sine", 0.12), 100);
  },
  achievement() {
    const notes = [784, 988, 1175, 1568];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.15, "sine", 0.1), i * 80);
    });
    setTimeout(() => playNoise(0.2, 0.03), 250);
  },
  eat() {
    playTone(600, 0.08, "sine", 0.08, { end: 900 });
  },
  reveal() {
    playTone(700, 0.06, "triangle", 0.06);
  },
  flag() {
    playTone(500, 0.1, "square", 0.05);
  },
  explosion() {
    playNoise(0.3, 0.15);
    playTone(100, 0.3, "sawtooth", 0.08);
  },
  coinWin() {
    playTone(800, 0.08, "sine", 0.1);
    setTimeout(() => playTone(1000, 0.08, "sine", 0.1), 60);
    setTimeout(() => playTone(1200, 0.12, "sine", 0.12), 120);
  },
  coinLose() {
    playTone(500, 0.15, "triangle", 0.06, { end: 300 });
  },
};
