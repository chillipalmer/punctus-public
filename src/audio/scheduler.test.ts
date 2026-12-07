import { describe, expect, it } from "vitest";
import { fixtureToScore } from "../model/fixtureLoader";
import { playbackEvents, secondsPerWhole } from "./events";
import { Scheduler, type Clock, type SoundSource, type Timer } from "./scheduler";
import { gains } from "./synth";

const score = (cpt = "D5 A4 C5 B4 D5 C5 E5 D5 C#5 D5") =>
  fixtureToScore({
    id: "t",
    description: "",
    final: "D",
    cfPosition: "lower",
    cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
    cpt,
  });

/** A fake audio clock and timer: time moves only when the test says so. */
function rig() {
  let t = 10; // the audio clock does not start at zero
  let tick: (() => void) | null = null;
  const stopped: { id: string; at: number }[] = [];
  const clock: Clock = { now: () => t };
  const timer: Timer = {
    every: (_ms, fn) => {
      tick = fn;
      return () => {
        tick = null;
      };
    },
  };
  const source: SoundSource = {
    start: (e) => ({ stop: (at) => stopped.push({ id: e.eventId, at }) }),
  };
  const s = new Scheduler(clock, timer, source, { lookahead: 0.1, tickMs: 25, startDelay: 0.05 });
  /** Advances the clock in 25 ms ticks, as the browser timer would. */
  const advance = (seconds: number) => {
    const steps = Math.round(seconds / 0.025);
    for (let i = 0; i < steps; i++) {
      t = Math.round((t + 0.025) * 1e6) / 1e6;
      tick?.();
    }
  };
  /** The audio clock runs on without the timer firing (an output or main-thread stall). */
  const jump = (seconds: number) => {
    t = Math.round((t + seconds) * 1e6) / 1e6;
  };
  return { s, advance, jump, stopped, now: () => t, ticking: () => tick !== null };
}

describe("playback events", () => {
  it("time whole notes from the tempo in half-note beats", () => {
    const sc = score();
    expect(secondsPerWhole(sc, { beatsPerMinute: 120 })).toBe(1);
    const p = playbackEvents(sc, { beatsPerMinute: 60 });
    expect(p.length).toBe(20);
    expect(p.barSeconds).toBe(2);
    expect(p.events).toHaveLength(20);
    expect(p.events[2]).toMatchObject({ startSeconds: 2, durationSeconds: 2 });
  });

  it("skip empty bars and merge nothing else", () => {
    const p = playbackEvents(score("D5 _ _ _ _ _ _ _ _ _"), { beatsPerMinute: 120 });
    expect(p.events.filter((e) => e.voiceId === "cpt")).toHaveLength(1);
    expect(p.events.filter((e) => e.voiceId === "cf")).toHaveLength(10);
    expect(p.length).toBe(10);
  });
});

describe("scheduler", () => {
  it("queues every note at its exact audio-clock time, only a look-ahead in advance", () => {
    const { s, advance } = rig();
    const p = playbackEvents(score(), { beatsPerMinute: 120 }); // 1 s per bar
    s.play(p);
    // the first bar is queued at once; bar 2 not until it is within 100 ms
    expect(s.log.map((x) => x.when)).toEqual([10.05, 10.05]);
    advance(0.925);
    expect(s.log).toHaveLength(2);
    advance(0.05); // now 10.975: bar 2 (11.05) is inside the look-ahead
    expect(s.log).toHaveLength(4);
    advance(10);
    expect(s.log.map((x) => x.when)).toEqual(
      Array.from({ length: 10 }, (_, i) => [10.05 + i, 10.05 + i]).flat(),
    );
    expect(s.log.every((x) => x.duration === 1)).toBe(true);
  });

  it("ends by itself after the last note when not looping", () => {
    const { s, advance, ticking } = rig();
    let ended = 0;
    s.onEnd = () => ended++;
    s.play(playbackEvents(score(), { beatsPerMinute: 120 }));
    advance(10.1);
    expect(ended).toBe(1);
    expect(s.playing).toBe(false);
    expect(ticking()).toBe(false);
  });

  it("stop cancels queued future notes and schedules nothing more", () => {
    const { s, advance, stopped, now } = rig();
    s.play(playbackEvents(score(), { beatsPerMinute: 120 }));
    advance(1.5); // bar 2 sounding, bar 3 not yet queued
    const queued = s.log.length;
    s.stop();
    // the two bar-2 notes are cut now; bar 1 had already ended
    expect(stopped.map((x) => x.at)).toEqual([now(), now()]);
    advance(5);
    expect(s.log).toHaveLength(queued);
    expect(s.position()).toBeNull();
  });

  it("cuts a note queued for the future at its own start, not before", () => {
    const { s, advance, stopped } = rig();
    s.play(playbackEvents(score(), { beatsPerMinute: 120 }));
    advance(1); // 11.0: bar 2 queued for 11.05
    s.stop();
    expect(stopped.filter((x) => x.id === "cpt2" || x.id === "cf2").map((x) => x.at)).toEqual([
      11.05, 11.05,
    ]);
  });

  it("loops seamlessly, a whole score length later each pass", () => {
    const { s, advance } = rig();
    s.play(playbackEvents(score(), { beatsPerMinute: 240 }), { loop: true }); // 0.5 s per bar, 5 s
    advance(12);
    const cf1 = s.log.filter((x) => x.eventId === "cf1").map((x) => x.when);
    expect(cf1).toEqual([10.05, 15.05, 20.05]);
    expect(s.position()).toBeCloseTo((22 - 10.05) % 5, 6);
  });

  it("switching the loop off finishes the current pass", () => {
    const { s, advance } = rig();
    let ended = 0;
    s.onEnd = () => ended++;
    s.play(playbackEvents(score(), { beatsPerMinute: 240 }), { loop: true });
    advance(6); // second pass
    s.loop = false;
    advance(3.9);
    expect(ended).toBe(0);
    advance(0.3);
    expect(ended).toBe(1);
    expect(s.log.filter((x) => x.eventId === "cf1")).toHaveLength(2);
  });

  it("starts from a given point", () => {
    const { s } = rig();
    s.play(playbackEvents(score(), { beatsPerMinute: 120 }), { from: 3 });
    expect(s.log.map((x) => x.eventId).sort()).toEqual(["cf4", "cpt4"]);
    expect(s.log[0]?.when).toBe(10.05);
  });

  it("swaps to another version at the same place and tempo (A/B)", () => {
    const { s, advance, stopped } = rig();
    const a = playbackEvents(score(), { beatsPerMinute: 120 });
    const b = playbackEvents(score("D5 A4 C5 B4 D5 C5 B4 D5 C#5 D5"), { beatsPerMinute: 120 });
    s.play(a);
    advance(6.5); // 16.5: bar 7 sounding (started 16.05), 0.45 s in
    s.swap(b);
    // A's sounding notes are cut now; B's bar-7 notes start now for what remains
    expect(stopped.every((x) => x.at === 16.5)).toBe(true);
    const after = s.log.filter((x) => x.when >= 16.5);
    expect(after.slice(0, 2)).toEqual([
      expect.objectContaining({ eventId: "cf7", when: 16.5 }),
      expect.objectContaining({ eventId: "cpt7", midi: 71, when: 16.5 }),
    ]);
    expect(after[0]?.duration).toBeCloseTo(0.55, 9);
    advance(1);
    expect(s.log.filter((x) => x.eventId === "cpt8").map((x) => x.when)).toEqual([17.05]);
  });

  it("keeps the bar when the tempo changes", () => {
    const { s, advance } = rig();
    s.play(playbackEvents(score(), { beatsPerMinute: 120 }));
    advance(4.55); // 14.55: half-way through bar 5
    s.swap(playbackEvents(score(), { beatsPerMinute: 60 }));
    expect(s.position()).toBeCloseTo(9, 6); // same fraction of a twice-as-long score
    advance(1);
    expect(s.log.filter((x) => x.eventId === "cf6").map((x) => x.when)).toEqual([15.55]);
  });
});

describe("voice mix", () => {
  it("mutes, solos and scales volume", () => {
    const base = { volume: 0.8, muted: false, solo: false };
    expect(gains({ cf: base, cpt: base })).toEqual({ cf: 0.8, cpt: 0.8 });
    expect(gains({ cf: { ...base, muted: true }, cpt: base })).toEqual({ cf: 0, cpt: 0.8 });
    expect(gains({ cf: base, cpt: { ...base, solo: true } })).toEqual({ cf: 0, cpt: 0.8 });
    // solo wins over mute on the same voice
    expect(gains({ cf: base, cpt: { ...base, solo: true, muted: true } })).toEqual({
      cf: 0,
      cpt: 0.8,
    });
  });
});

describe("a stalled clock", () => {
  it("starts an overdue note at once, keeps its place on the grid, and the next on time", () => {
    const { s, advance, jump } = rig();
    const p = playbackEvents(score(), { beatsPerMinute: 120 }); // 1 s a bar
    s.play(p);
    advance(0.5);
    jump(0.7); // the clock skips past bar 2's start (10.05 + 1) without a tick
    advance(1);
    const cf = s.log.filter((x) => x.voiceId === "cf");
    expect(cf.map((x) => x.due)).toEqual([10.05, 11.05, 12.05]);
    expect(cf[1]?.when).toBeCloseTo(11.225, 6); // late, started at the next tick
    expect(cf[1]?.duration).toBeCloseTo(1 - 0.175, 6); // only what remains of it
    expect(cf[2]?.when).toBe(cf[2]?.due); // and the beat goes on
    s.stop();
  });
});
