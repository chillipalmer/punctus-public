import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { cantusFixtures, firstSpecies } from "../../tests/support/oracle";
import { cantusFixtureToScore, fixtureToScore } from "../model/fixtureLoader";
import type { Clef, Score } from "../model/types";
import { dia, parsePitch, pitch, STEPS } from "../music/pitch";
import {
  barX,
  barWidthOf,
  eventAt,
  eventBox,
  eventX,
  hitTest,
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

describe("second species geometry", () => {
  const half = (n: number) => ({ onset: { n, d: 2 }, duration: { n: 1, d: 2 } });
  const whole = (n: number) => ({ onset: { n, d: 1 }, duration: { n: 1, d: 1 } });

  it("puts two half notes at a quarter and three quarters of their bar, a whole note in the middle", () => {
    const l = { left: 10, header: 70, barWidth: 120 } as Parameters<typeof eventX>[0];
    expect(eventX(l, half(2))).toBe(10 + 70 + 120 + 30);
    expect(eventX(l, half(3))).toBe(10 + 70 + 120 + 90);
    expect(eventX(l, whole(1))).toBe(10 + 70 + 120 + 60);
    expect(eventBox(l, half(3))).toEqual({ x: 10 + 70 + 180, w: 60 });
  });

  it("finds the event under a time, and counts bars in whole notes", () => {
    const events = [half(0), half(1), half(2), half(3), whole(2)];
    expect(eventAt(events, 0.2)).toBe(events[0]);
    expect(eventAt(events, 0.5)).toBe(events[1]);
    expect(eventAt(events, 1.99)).toBe(events[3]);
    expect(eventAt(events, 2.7)).toBe(events[4]);
    expect(eventAt(events, 3.2)).toBeUndefined();
  });
});
