// Small synthesised sounds — no audio files, nothing to download.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, length, type = "sine", gain = 0.08) {
  if (muted) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    const osc = context.createOscillator();
    const amp = context.createGain();
    const at = context.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amp).connect(context.destination);
    osc.start(at);
    osc.stop(at + length);
  } catch {
    // Sound is decoration; a silent table still plays.
  }
}

export const sounds = {
  pick: () => tone(520, 0, 0.08, "triangle", 0.05),
  play: () => { tone(330, 0, 0.12, "triangle"); tone(495, 0.07, 0.14, "triangle"); },
  flip: () => tone(740, 0, 0.09, "square", 0.03),
  clash: () => { tone(180, 0, 0.2, "sawtooth", 0.06); tone(120, 0.05, 0.25, "sawtooth", 0.05); },
  heal: () => { tone(587, 0, 0.15); tone(880, 0.1, 0.2); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.35, "triangle", 0.09)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.35, "triangle", 0.08)),
};
