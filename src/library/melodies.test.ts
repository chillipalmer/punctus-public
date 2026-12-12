// The melody exercises (library/melodies.ts): the models are the fixtures' and break no rule, the
// score adapter reads them as the checker does, and each find-the-error melody has one error.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { checkInvariants } from "../model/invariants";
import {
  MELODY_DRILLS,
  MELODY_MODELS,
  melodyAnswer,
  melodyDrill,
  melodyExercise,
} from "./melodies";

interface Fx {
  id: string;
  key: string;
  metre: string;
  melody: string;
  analysis: string;
}
const FIXTURES = (
  JSON.parse(readFileSync("fixtures/tonal-melody.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

describe("write a melody", () => {
  for (const m of MELODY_MODELS)
    it(`${m.id}: the model is the fixture's and Punctus's answer`, () => {
      const fx = FIXTURES.find((f) => f.id === `ML-${m.id.toUpperCase()}-MODEL`);
      expect(fx?.melody).toBe(m.model);
      expect(fx?.key).toBe(m.key);
      const blank = melodyExercise(m);
      expect(checkInvariants(blank)).toEqual([]);
      const empty = analyse(blank);
      expect(empty.unsupported).toBeUndefined();
      expect(empty.findings).toEqual([]);
      const answer = melodyAnswer(blank);
      expect(answer).not.toBeNull();
      expect(checkInvariants(answer!)).toEqual([]);
      const a = analyse(answer!);
      expect(a.findings.filter((f) => f.severity !== "info")).toEqual([]);
      // the numerals of the grid's beats are the checker's, the final's beat last
      const want = (fx?.analysis ?? "").split(/\s+/);
      expect(a.harmony?.slice(0, -1)).toEqual(want.slice(0, (a.harmony?.length ?? 0) - 1));
    });

  it("judges an unfinished melody as a beginning", () => {
    const m = MELODY_MODELS[0]!;
    const answer = melodyAnswer(melodyExercise(m))!;
    const voice = answer.voices[0]!;
    // the second half left empty
    const cut = Math.floor(voice.events.length / 2);
    const part = {
      ...answer,
      voices: [
        {
          ...voice,
          events: voice.events.map((e, i) =>
            i < cut
              ? e
              : {
                  id: e.id,
                  onset: e.onset,
                  duration: e.duration,
                  locked: false,
                  kind: "slot" as const,
                },
          ),
        },
      ],
    };
    const a = analyse(part);
    expect(a.findings.filter((f) => f.severity !== "info")).toEqual([]);
    expect(a.harmony?.some((x) => x === null)).toBe(true);
  });
});

describe("find the error in a melody", () => {
  MELODY_DRILLS.forEach((d, n) =>
    it(`${d[0]} note ${d[1]} to ${d[2]}`, () => {
      const r = melodyDrill(n);
      expect(r).not.toBeNull();
      const a = analyse(r!.score);
      const big = a.findings.filter((f) => f.severity !== "info");
      expect(big).toHaveLength(1);
      expect(big[0]!.bars).toEqual([d[1], d[1]]);
      expect(["error", "warning"]).toContain(r!.answer.severity);
      expect(melodyAnswer(r!.score)).not.toBeNull();
    }),
  );
});
