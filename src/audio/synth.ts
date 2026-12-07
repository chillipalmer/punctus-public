/**
 * The Web Audio side: a clear, organ-like synthesised timbre (a few sine partials, soft attack and
 * release) and one gain node per voice, so volume, mute and solo change live without rescheduling.
 */
import type { PlaybackEvent } from "./events";
import type { Clock, SoundSource, Timer, Voice } from "./scheduler";

export interface VoiceMix {
  volume: number;
  muted: boolean;
  solo: boolean;
}

/** The gain each voice gets: solo wins over mute; a muted or unsoloed voice is silent (AC6). */
export function gains(mix: Record<string, VoiceMix>): Record<string, number> {
  const anySolo = Object.values(mix).some((m) => m.solo);
  return Object.fromEntries(
    Object.entries(mix).map(([id, m]) => [
      id,
      (anySolo ? m.solo : !m.muted) ? Math.max(0, Math.min(1, m.volume)) : 0,
    ]),
  );
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class WebAudioOut implements SoundSource, Clock {
  readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly buses = new Map<string, GainNode>();
  private readonly wave: PeriodicWave;

  constructor(ctx = new AudioContext()) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.25;
    this.master.connect(ctx.destination);
    // fundamental with gently falling partials: clear pitch, easy to hear intervals in
    const real = new Float32Array([0, 1, 0.45, 0.25, 0.12, 0.06]);
    this.wave = ctx.createPeriodicWave(real, new Float32Array(real.length));
  }

  now(): number {
    return this.ctx.currentTime;
  }

  /**
   * Browsers start audio only after a user gesture. Resolves once the audio clock is moving:
   * WebKit reports "running" before output starts, then its clock jumps ahead, and notes timed
   * from the still clock would land late.
   */
  async resume(): Promise<void> {
    if (this.ctx.state !== "running") await this.ctx.resume();
    const start = this.ctx.currentTime;
    const until = performance.now() + 1000;
    while (this.ctx.currentTime === start && performance.now() < until)
      await new Promise((r) => setTimeout(r, 10));
  }

  private bus(voiceId: string): GainNode {
    let g = this.buses.get(voiceId);
    if (!g) {
      g = this.ctx.createGain();
      g.connect(this.master);
      this.buses.set(voiceId, g);
    }
    return g;
  }

  setGains(values: Record<string, number>): void {
    const t = this.ctx.currentTime;
    for (const [id, v] of Object.entries(values)) this.bus(id).gain.setTargetAtTime(v, t, 0.015);
  }

  start(e: PlaybackEvent, when: number, duration: number): Voice {
    const osc = this.ctx.createOscillator();
    osc.setPeriodicWave(this.wave);
    osc.frequency.value = hz(e.midi);
    const env = this.ctx.createGain();
    const attack = 0.02;
    const release = Math.min(0.08, duration / 3);
    const peak = e.velocity * 0.6;
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak, when + attack);
    env.gain.setValueAtTime(peak, Math.max(when + attack, when + duration - release));
    env.gain.linearRampToValueAtTime(0, when + duration);
    osc.connect(env).connect(this.bus(e.voiceId));
    osc.start(when);
    osc.stop(when + duration + 0.01);
    osc.onended = () => env.disconnect();
    return {
      stop: (at: number) => {
        env.gain.cancelScheduledValues(at);
        env.gain.setValueAtTime(env.gain.value, at);
        env.gain.linearRampToValueAtTime(0, at + 0.02);
        try {
          osc.stop(at + 0.03);
        } catch {
          // already stopped
        }
      },
    };
  }
}

export const browserTimer: Timer = {
  every(ms, fn) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
};
