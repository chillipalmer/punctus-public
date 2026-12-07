/**
 * A look-ahead scheduler on the audio clock (architecture.md §6): every tick (about 25 ms) it
 * queues the notes that start within the next ~100 ms at exact audio-clock times, so timing never
 * depends on when a UI timer happens to fire. The clock, the timer and the sound source are
 * injected, so tests drive it with a fake clock and check scheduled times exactly.
 */
import type { PlaybackEvent, PlaybackScore } from "./events";

export interface Clock {
  /** Audio-clock time in seconds. */
  now(): number;
}

export interface Voice {
  stop(when: number): void;
}

export interface SoundSource {
  /** Starts a note at `when` for `duration` seconds and returns a handle that can cut it short. */
  start(e: PlaybackEvent, when: number, duration: number): Voice;
}

export interface Timer {
  /** Calls `fn` every `ms` milliseconds until the returned function is called. */
  every(ms: number, fn: () => void): () => void;
}

export interface Scheduled {
  eventId: string;
  voiceId: string;
  midi: number;
  when: number;
  duration: number;
  /** Where the note belongs on the beat grid. Equal to `when` unless it was queued late. */
  due: number;
}

export interface SchedulerOptions {
  lookahead?: number;
  tickMs?: number;
  /** Delay before the first note, so the first tick can queue it in time. */
  startDelay?: number;
}

interface Pending {
  handle: Voice;
  start: number;
  end: number;
}

export class Scheduler {
  private readonly lookahead: number;
  private readonly tickMs: number;
  private readonly startDelay: number;
  private score: PlaybackScore | null = null;
  /** Audio time at which the score's 0 s would sound in the first pass. */
  private t0 = 0;
  private pass = 0;
  private next = 0;
  private cancel: (() => void) | null = null;
  private sounding: Pending[] = [];
  loop = false;
  /** Every note queued since the last `play`, in order (for tests and the debug hook). */
  readonly log: Scheduled[] = [];
  onEnd: (() => void) | null = null;

  constructor(
    private readonly clock: Clock,
    private readonly timer: Timer,
    private readonly source: SoundSource,
    opts: SchedulerOptions = {},
  ) {
    // 250 ms ahead: a main thread busy for up to that long (engraving, a slow device) still
    // leaves every note on the grid. Stop and A/B switches cut queued notes, so a longer
    // lookahead does not delay them.
    this.lookahead = opts.lookahead ?? 0.25;
    this.tickMs = opts.tickMs ?? 25;
    this.startDelay = opts.startDelay ?? 0.05;
  }

  get playing(): boolean {
    return this.score !== null;
  }

  /** Starts playing from `from` seconds into the score. */
  play(score: PlaybackScore, opts: { loop?: boolean; from?: number } = {}): void {
    this.halt(this.clock.now());
    this.log.length = 0;
    this.loop = opts.loop ?? this.loop;
    this.begin(score, opts.from ?? 0, this.clock.now() + this.startDelay);
    this.cancel = this.timer.every(this.tickMs, () => this.tick());
    this.tick();
  }

  /** Stops at once: notes already queued for the future are cancelled, sounding notes are cut. */
  stop(): void {
    this.halt(this.clock.now());
  }

  /**
   * Replaces what is playing without losing the place (A/B comparison, a tempo change). The
   * position is carried over as a fraction of the score, so a new tempo keeps the bar.
   */
  swap(score: PlaybackScore): void {
    const cur = this.score;
    if (!cur) return;
    const now = this.clock.now();
    const pos = this.position() ?? 0;
    const fraction = cur.length > 0 ? pos / cur.length : 0;
    this.cutFrom(now);
    this.begin(score, fraction * score.length, now);
    // notes that would already be sounding at this point start now, for what remains of them
    const at = fraction * score.length;
    for (const e of score.events) {
      const end = e.startSeconds + e.durationSeconds;
      if (e.startSeconds < at && end > at) this.queue(e, now, end - at);
    }
    this.tick();
  }

  /** Seconds into the score at the audio clock's now (wrapped when looping), or null if stopped. */
  position(): number | null {
    const s = this.score;
    if (!s) return null;
    const t = this.clock.now() - this.t0;
    if (t < 0) return 0;
    return this.loop && s.length > 0 ? t % s.length : Math.min(t, s.length);
  }

  /** Queues every note that starts before now + lookahead. Public so tests can step it. */
  tick(): void {
    const s = this.score;
    if (!s) return;
    const now = this.clock.now();
    const horizon = now + this.lookahead;
    this.sounding = this.sounding.filter((p) => p.end > now);
    for (;;) {
      if (this.next >= s.events.length) {
        if (!this.loop || s.length <= 0) break;
        this.pass++;
        this.next = 0;
      }
      const e = s.events[this.next];
      if (!e) break;
      const when = this.t0 + this.pass * s.length + e.startSeconds;
      if (when >= horizon) break;
      this.next++;
      // a loop switched off part-way stops at the end of the current pass
      // A note already due is started at once for what remains of it. That happens only when the
      // audio clock ran on further than the lookahead between two ticks (an output stall).
      this.queue(e, Math.max(when, now), e.durationSeconds - Math.max(0, now - when), when);
    }
    if (
      !this.loop &&
      this.next >= s.events.length &&
      now >= this.t0 + this.pass * s.length + s.length
    ) {
      this.halt(now);
      this.onEnd?.();
    }
  }

  private begin(score: PlaybackScore, from: number, startAt: number): void {
    this.score = score;
    this.t0 = startAt - from;
    this.pass = 0;
    this.next = score.events.findIndex((e) => e.startSeconds >= from - 1e-9);
    if (this.next < 0) this.next = score.events.length;
  }

  private queue(e: PlaybackEvent, when: number, duration: number, due = when): void {
    if (duration <= 0) return;
    const handle = this.source.start(e, when, duration);
    this.sounding.push({ handle, start: when, end: when + duration });
    this.log.push({ eventId: e.eventId, voiceId: e.voiceId, midi: e.midi, when, duration, due });
  }

  private cutFrom(now: number): void {
    for (const p of this.sounding) if (p.end > now) p.handle.stop(Math.max(now, p.start));
    this.sounding = [];
  }

  private halt(now: number): void {
    this.cancel?.();
    this.cancel = null;
    this.cutFrom(now);
    this.score = null;
  }
}
