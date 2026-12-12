/**
 * The Web Audio side: a clear, organ-like synthesised timbre (a few sine partials, soft attack and
 * release) or sampled piano or strings (samples.ts), and one gain node per voice, so volume, mute
 * and solo change live without rescheduling.
 */
import type { PlaybackEvent } from "./events";
import { INSTRUMENTS, nearestSample, sampleUrl, type SampledSound } from "./samples";
import type { Clock, SoundSource, Timer, Voice } from "./scheduler";
import { DEFAULT_SOUND, type Sound } from "./sound";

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
  /** The sound new notes start with; a sampled one plays the tone until its recordings load. */
  sound: Sound = DEFAULT_SOUND;
  /** The sound the last note started with (for tests). */
  lastSound: Sound | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loading = new Map<SampledSound, Promise<void>>();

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

  /**
   * Loads the recordings of `sound` (once; later calls share the first). Resolves when they are
   * ready, or when loading failed, in which case notes keep the plain tone.
   */
  load(sound: Sound): Promise<void> {
    if (sound === "tone") return Promise.resolve();
    let p = this.loading.get(sound);
    if (!p) {
      p = Promise.all(
        INSTRUMENTS[sound].notes.map(async (note) => {
          const res = await fetch(new URL(sampleUrl(sound, note), document.baseURI));
          if (!res.ok) throw new Error(`${res.status} ${note}`);
          const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
          this.buffers.set(`${sound}/${note}`, buf);
        }),
      ).then(
        () => undefined,
        () => {
          // offline before the first use, say: forget the attempt, so the next play tries again
          this.loading.delete(sound);
        },
      );
      this.loading.set(sound, p);
    }
    return p;
  }

  start(e: PlaybackEvent, when: number, duration: number): Voice {
    const sampled = this.sound !== "tone" ? this.sampled(this.sound, e, when, duration) : null;
    this.lastSound = sampled ? this.sound : "tone";
    return sampled ?? this.tone(e, when, duration);
  }

  private sampled(
    sound: SampledSound,
    e: PlaybackEvent,
    when: number,
    duration: number,
  ): Voice | null {
    const { note, shift } = nearestSample(sound, e.midi);
    const buffer = this.buffers.get(`${sound}/${note}`);
    if (!buffer) return null;
    const inst = INSTRUMENTS[sound];
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 2 ** (shift / 12);
    if (inst.loop && duration * src.playbackRate.value > inst.loop[1]) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = inst.loop;
    }
    const env = this.ctx.createGain();
    const release = Math.min(inst.release, duration / 3);
    const peak = e.velocity * inst.level;
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.005);
    env.gain.setValueAtTime(peak, Math.max(when + 0.005, when + duration - release));
    env.gain.linearRampToValueAtTime(0, when + duration);
    src.connect(env).connect(this.bus(e.voiceId));
    src.start(when);
    src.stop(when + duration + 0.01);
    src.onended = () => env.disconnect();
    return {
      stop: (at: number) => {
        env.gain.cancelScheduledValues(at);
        env.gain.setValueAtTime(env.gain.value, at);
        env.gain.linearRampToValueAtTime(0, at + 0.02);
        try {
          src.stop(at + 0.03);
        } catch {
          // already stopped
        }
      },
    };
  }

  private tone(e: PlaybackEvent, when: number, duration: number): Voice {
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
