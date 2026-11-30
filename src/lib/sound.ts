"use client";

const MUTE_KEY = "blipfist_muted";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(MUTE_KEY) === "true";
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MUTE_KEY, muted ? "true" : "false");
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = "square",
  gainPeak = 0.05,
  delayMs = 0
): void {
  if (isSoundMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const start = ctx.currentTime + delayMs / 1000;
  const stop = start + durationMs / 1000;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, stop);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(stop);
}

export function playClick(): void {
  playTone(540, 45, "square", 0.03);
}

export function playTierPop(tier: string): void {
  const freqs: Record<string, number> = {
    S: 880,
    A: 740,
    B: 622,
    C: 523,
    D: 415,
    F: 311,
  };
  const base = freqs[tier] ?? 523;
  playTone(base, 70, "square", 0.04);
  playTone(base * 1.25, 95, "triangle", 0.04, 55);
}

export function playLike(): void {
  playTone(660, 50, "triangle", 0.04);
  playTone(990, 80, "triangle", 0.04, 45);
}

export function playCoinSpin(): void {
  playTone(987.77, 70, "square", 0.045, 0);
  playTone(1318.51, 180, "square", 0.045, 70);
}
