import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { cantusFixtures, firstSpecies } from "../../tests/support/oracle";
import { cantusFixtureToScore, fixtureToScore } from "../model/fixtureLoader";
import type { Clef, Score } from "../model/types";
import { ALL_MODELS, THREE_MODELS, modelScore } from "../library/models";
import { THREE_SPECIES_MODELS } from "../library/threeSpeciesModels";
import { THREE_MIXED_MODELS } from "../library/threeMixed";
import { FOUR_MODELS } from "../library/fourModels";
import { dia, parsePitch, pitch, STEPS } from "../music/pitch";
import {
  barX,
  barWidthOf,
  eventAt,
  eventBox,
  eventX,
  hitTest,
  LEAD_SPACES,
  timeX,
  xTime,
  layoutScore,
  noteX,
  pitchForY,
  yForPitch,
} from "./layout";

const CLEFS: Clef[] = ["treble", "treble-8vb", "soprano", "alto", "tenor", "bass"];

describe("staff positions", () => {
  it("puts each clef's reference pitch where the clef says", () => {
    const g = (clef: Clef) => ({ voiceId: "v", clef, staveY: 0, topLineY: 100 });
    // the middle line, two spaces (20 units) below the top line
    expect(yForPitch(g("treble"), 10, parsePitch("B4"))).toBe(120);
    expect(yForPitch(g("alto"), 10, parsePitch("C4"))).toBe(120);
    expect(yForPitch(g("bass"), 10, parsePitch("D3"))).toBe(120);
    expect(yForPitch(g("tenor"), 10, parsePitch("A3"))).toBe(120);
    expect(yForPitch(g("soprano"), 10, parsePitch("G4"))).toBe(120);
    expect(yForPitch(g("treble-8vb"), 10, parsePitch("B3"))).toBe(120);
    // accidentals do not move a notehead
    expect(yForPitch(g("treble"), 10, parsePitch("C#5"))).toBe(
      yForPitch(g("treble"), 10, parsePitch("C5")),
    );
  });

  it("maps y back to the same staff step on every clef", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CLEFS),
        fc.constantFrom(...STEPS),
        fc.integer({ min: 1, max: 6 }),
        (clef, step, octave) => {
          const g = { voiceId: "v", clef, staveY: 0, topLineY: 60 };
          const p = pitch(step, 0, octave);
          expect(pitchForY(g, 10, yForPitch(g, 10, p))).toEqual(p);
          // anything within a quarter space still reads as the same step
          expect(dia(pitchForY(g, 10, yForPitch(g, 10, p) + 2.4))).toBe(dia(p));
        },
      ),
    );
  });
});

describe("hit test (adapter round trip on fixture scores)", () => {
  const scores: [string, Score][] = [
    ...firstSpecies.map((f) => [f.id, fixtureToScore(f)] as [string, Score]),
    ...cantusFixtures.map((f) => [f.id, cantusFixtureToScore(f)] as [string, Score]),
  ];

  it.each(scores)("%s: every note's position hits that voice, bar and staff step", (_id, score) => {
    const l = layoutScore(score);
    score.voices.forEach((v, vi) => {
      const g = l.staves[vi]!;
      v.events.forEach((e, i) => {
        if (e.kind !== "note") return;
        const hit = hitTest(l, noteX(l, i), yForPitch(g, l.space, e.pitch));
        expect(hit?.voiceId).toBe(v.id);
        expect(hit?.bar).toBe(i);
        expect(hit && dia(hit.pitch)).toBe(dia(e.pitch));
      });
    });
  });

  it("finds the bar anywhere across its width, including the first bar's clef area", () => {
    const l = layoutScore(fixtureToScore(firstSpecies[0]!));
    for (let i = 0; i < l.bars; i++) {
      const y = l.staves[0]!.topLineY;
      expect(hitTest(l, barX(l, i) + 1, y)?.bar).toBe(i);
      expect(hitTest(l, barX(l, i) + barWidthOf(l, i) - 1, y)?.bar).toBe(i);
    }
    expect(hitTest(l, 0, 50)).toBeNull();
    expect(hitTest(l, l.width, 50)).toBeNull();
  });
});

describe("simultaneous notes line up (horizontal time)", () => {
  const ev = (n: number, d: number, dn: number, dd: number) => ({
    onset: { n, d },
    duration: { n: dn, d: dd },
  });
  const l = {
    left: 10,
    header: 70,
    barWidth: 120,
    space: 10,
    bars: 4,
  } as Parameters<typeof eventX>[0];
  const start = (bar: number) => 10 + 70 + bar * 120;

  it("puts a quarter note where the first of its four sixteenths is, not over their middle", () => {
    const quarter = ev(4, 4, 1, 4); // bar 2, beat 1
    const sixteenths = [0, 1, 2, 3].map((k) => ev(16 + k, 16, 1, 16));
    expect(eventX(l, quarter)).toBe(eventX(l, sixteenths[0]!));
    // the later sixteenths come after it, evenly
    const xs = sixteenths.map((e) => eventX(l, e));
    for (let k = 1; k < 4; k++) expect(xs[k]! - xs[k - 1]!).toBeCloseTo(xs[1]! - xs[0]!, 9);
    expect(xs[1]!).toBeGreaterThan(eventX(l, quarter));
    // a half note on beat 3 lines up with the quarter on beat 3
    expect(eventX(l, ev(6, 4, 1, 2))).toBe(eventX(l, ev(6, 4, 1, 4)));
  });

  it("stands a whole note at the start of its bar, just after the bar line, as engraved", () => {
    const whole = ev(3, 1, 1, 1);
    expect(eventX(l, whole)).toBe(start(3) + 10 * LEAD_SPACES);
    expect(eventX(l, whole)).toBe(eventX(l, ev(12, 4, 1, 4))); // the first quarter of that bar
    expect(eventX(l, whole)).toBeLessThan(start(3) + 120 / 4);
    expect(noteX(l, 3)).toBe(eventX(l, whole));
  });

  it("keeps a whole-bar rest in the middle of its bar", () => {
    expect(eventX(l, { ...ev(1, 1, 1, 1), kind: "rest" })).toBe(start(1) + 60);
    // a shorter rest starts where it starts
    expect(eventX(l, { ...ev(4, 4, 1, 4), kind: "rest" })).toBe(eventX(l, ev(4, 4, 1, 4)));
  });

  it("maps x back to the time it shows, and boxes each event's own stretch", () => {
    for (const t of [0, 0.25, 1, 1.5, 2.75, 3.0625])
      expect(xTime(l, timeX(l, t))).toBeCloseTo(t, 9);
    const half = eventBox(l, ev(3, 2, 1, 2)); // second half of bar 2
    expect(half.x).toBeLessThan(eventX(l, ev(3, 2, 1, 2)));
    expect(half.x + half.w).toBe(start(2));
    expect(eventBox(l, ev(1, 1, 1, 1))).toEqual({ x: start(1), w: 120 });
  });

  const models: [string, Score][] = [
    ...ALL_MODELS,
    ...THREE_MODELS,
    ...THREE_SPECIES_MODELS,
    ...THREE_MIXED_MODELS,
    ...FOUR_MODELS,
  ].map((m) => [m.id, modelScore(m)]);

  it("covers florid, three- and four-voice models", () => {
    const values = new Set(
      models.flatMap(([, s]) => s.voices.flatMap((v) => v.events.map((e) => e.duration.d))),
    );
    expect(values.has(4)).toBe(true); // quarters against longer notes
    expect(models.some(([, s]) => s.voices.length === 3)).toBe(true);
    expect(models.some(([, s]) => s.voices.length === 4)).toBe(true);
  });

  it.each(models)("%s: notes that start together share an x on every stave", (_id, score) => {
    const lay = layoutScore(score, { barWidth: 280 });
    const byOnset = new Map<number, Set<number>>();
    for (const v of score.voices)
      for (const e of v.events) {
        if (e.kind !== "note") continue;
        const t = e.onset.n / e.onset.d;
        byOnset.set(t, (byOnset.get(t) ?? new Set()).add(eventX(lay, e)));
      }
    for (const [t, xs] of byOnset) expect(xs.size, `onset ${t}`).toBe(1);
    // and each bar's first note stands at the start of the bar
    for (const v of score.voices)
      for (const e of v.events)
        if (e.kind === "note" && e.onset.n % e.onset.d === 0)
          expect(eventX(lay, e)).toBe(
            barX(lay, e.onset.n / e.onset.d) +
              (e.onset.n === 0 ? lay.header : 0) +
              lay.space * LEAD_SPACES,
          );
  });
});

describe("second species geometry", () => {
  const half = (n: number) => ({ onset: { n, d: 2 }, duration: { n: 1, d: 2 } });
  const whole = (n: number) => ({ onset: { n, d: 1 }, duration: { n: 1, d: 1 } });

  it("finds the event under a time, and counts bars in whole notes", () => {
    const events = [half(0), half(1), half(2), half(3), whole(2)];
    expect(eventAt(events, 0.2)).toBe(events[0]);
    expect(eventAt(events, 0.5)).toBe(events[1]);
    expect(eventAt(events, 1.99)).toBe(events[3]);
    expect(eventAt(events, 2.7)).toBe(events[4]);
    expect(eventAt(events, 3.2)).toBeUndefined();
  });
});
