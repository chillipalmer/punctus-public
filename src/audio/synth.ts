/**
 * The Web Audio side: a clear, organ-like synthesised timbre (a few sine partials, soft attack and
 * release) or sampled piano or strings (samples.ts), and one gain node per voice, so volume, mute
 * and solo change live without rescheduling. Each voice then passes a stereo panner, and the mix
 * a small room (a convolution reverb from a generated impulse); how much of each the listener
 * hears depends on the sound (the strings use both, the piano and tone neither).
 */
import type { PlaybackEvent } from "./events";
import { INSTRUMENTS, nearestSample, sampleUrl, voicePans, type SampledSound } from "./samples";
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

/**
 * A small hall's impulse response: decaying noise (about 1.8 s to fall 60 dB), softened at the
 * top and with its first 12 ms empty (the direct sound is the dry signal), each channel scaled to
 * unit energy. Deterministic, so every visit hears the same room; nothing is downloaded.
 */
export function roomImpulse(sampleRate: number, seconds = 2.2, rt60 = 1.8): Float32Array[] {
  const n = Math.round(seconds * sampleRate);
  let seed = 12345;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 31 - 1;
  };
  return [0, 1].map(() => {
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) raw[i] = noise() * Math.exp((-6.9 * i) / sampleRate / rt60);
    // a 4 ms moving average darkens the tail; a little of the raw noise keeps the early part airy
    const k = Math.max(1, Math.round(0.004 * sampleRate));
    const out = new Float32Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      acc += raw[i] as number;
      if (i >= k) acc -= raw[i - k] as number;
      out[i] = (acc / k) * 0.6 + (raw[i] as number) * 0.4 * Math.exp((-3 * i) / sampleRate);
    }
    out.fill(0, 0, Math.round(0.012 * sampleRate));
    let energy = 0;
    for (const v of out) energy += v * v;
    const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0;
    for (let i = 0; i < n; i++) out[i] = (out[i] as number) * scale;
    return out;
  });
}

/** The dry and reverberant gains for a room amount (0 to 1). */
export const roomGains = (room: number): { dry: number; wet: number } => ({
  dry: 1 - room * 0.5,
  wet: room * 1.2,
});

export class WebAudioOut implements SoundSource, Clock {
  readonly ctx: AudioContext;
  private readonly master: GainNode;
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private readonly buses = new Map<string, { gain: GainNode; pan: StereoPannerNode }>();
  /** The voices in notated order, for their stereo places. */
  private order: string[] = [];
  /** The sound whose room and spread are set now. */
  private placed: Sound | null = null;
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
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.master.connect(this.dry).connect(ctx.destination);
    const room = ctx.createConvolver();
    const ir = roomImpulse(ctx.sampleRate);
    const buf = ctx.createBuffer(2, (ir[0] as Float32Array).length, ctx.sampleRate);
    ir.forEach((ch, i) => buf.copyToChannel(ch as Float32Array<ArrayBuffer>, i));
    room.normalize = false;
    room.buffer = buf;
    this.master.connect(room).connect(this.wet).connect(ctx.destination);
    this.wet.gain.value = 0;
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
    let b = this.buses.get(voiceId);
    if (!b) {
      b = { gain: this.ctx.createGain(), pan: this.ctx.createStereoPanner() };
      b.gain.connect(b.pan).connect(this.master);
      this.buses.set(voiceId, b);
    }
    return b.gain;
  }

  /** `values` lists the voices in notated order (top staff first); that order sets their places. */
  setGains(values: Record<string, number>): void {
    const t = this.ctx.currentTime;
    for (const [id, v] of Object.entries(values)) this.bus(id).gain.setTargetAtTime(v, t, 0.015);
    const order = Object.keys(values);
    if (order.join("\n") !== this.order.join("\n")) {
      this.order = order;
      this.placed = null;
    }
  }

  /** Sets the room and the voices' stereo places for the sound now playing, when it changed. */
  private place(): void {
    if (this.placed === this.sound) return;
    this.placed = this.sound;
    const inst = this.sound === "tone" ? null : INSTRUMENTS[this.sound];
    const t = this.ctx.currentTime;
    const { dry, wet } = roomGains(inst?.room ?? 0);
    this.dry.gain.setTargetAtTime(dry, t, 0.05);
    this.wet.gain.setTargetAtTime(wet, t, 0.05);
    const pans = voicePans(this.order.length);
    this.order.forEach((id, i) => {
      this.bus(id);
      const b = this.buses.get(id);
      b?.pan.pan.setTargetAtTime((pans[i] ?? 0) * (inst?.spread ?? 0), t, 0.05);
    });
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
    this.place();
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
    // legato: the note holds to its end and the bow's release rings on into the next one
    const tail = inst.legato ? inst.release : 0;
    if (inst.loop && (duration + tail) * src.playbackRate.value > inst.loop[1]) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = inst.loop;
    }
    const env = this.ctx.createGain();
    const release = inst.legato ? inst.release : Math.min(inst.release, duration / 3);
    const end = when + duration + tail;
    const peak = e.velocity * inst.level;
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.005);
    env.gain.setValueAtTime(peak, Math.max(when + 0.005, end - release));
    env.gain.linearRampToValueAtTime(0, end);
    src.connect(env).connect(this.bus(e.voiceId));
    src.start(when);
    src.stop(end + 0.01);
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
