// The sequence exercises (library/sequences.ts): every kept answer is clean, the start is clean,
// and the checks fire where they should.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import type { Score } from "../model/types";
import { floridAnswer } from "./kennan";
import {
  answerExercise,
  patternAnswer,
  SEQUENCE_CANTUS,
  SEQUENCE_PATTERNS,
  sequenceAnswer,
  sequenceExercise,
} from "./sequences";

const above = (s: Score, sev: string[]) =>
  analyse(s).findings.filter((f) => sev.includes(f.severity));

describe("complete the sequence", () => {
  for (const p of SEQUENCE_PATTERNS)
    it(`${p.id}: the start has no finding, the kept answer nothing but information`, () => {
      const s = sequenceExercise(p);
      expect(above(s, ["error", "warning", "suggestion"])).toEqual([]);
      const a = sequenceAnswer(s);
      expect(a).not.toBeNull();
      expect(above(a!, ["error", "warning", "suggestion"]).map((f) => f.ruleId)).toEqual([]);
      // the given statement is locked, the rest is to write
      const ev = s.voices[0]!.events;
      expect(ev[0]!.locked).toBe(true);
      expect(ev.some((e) => e.kind === "slot" && !e.locked)).toBe(true);
    });

  it("marks a note off the pattern", () => {
    const p = SEQUENCE_PATTERNS[0]!;
    const a = sequenceAnswer(sequenceExercise(p))!;
    const upper = a.voices[0]!;
    // the upper voice's final, a step away
    const i = upper.events.length - 1;
    const e = upper.events[i]!;
    if (e.kind !== "note") throw new Error("no note");
    const moved: Score = {
      ...a,
      voices: [
        {
          ...upper,
          events: upper.events.map((x, k) =>
            k === i && x.kind === "note"
              ? { ...x, pitch: { ...x.pitch, step: x.pitch.step === "B" ? "C" : "D" } }
              : x,
          ),
        },
        a.voices[1]!,
      ],
    };
    expect(analyse(moved).findings.some((f) => f.ruleId === "TSQ.PATTERN")).toBe(true);
    expect(patternAnswer(p).upper?.length).toBe((p.beats - 1) * p.pulse + 1);
  });
});

describe("answer the sequence", () => {
  const e = SEQUENCE_CANTUS[0]!;
  const s = answerExercise(e);
  const withLine = (line: string): Score => {
    const notes = line.split(" ");
    const cpt = s.voices.find((v) => v.role === "counterpoint")!;
    let k = 0;
    return {
      ...s,
      voices: s.voices.map((v) =>
        v.id !== cpt.id
          ? v
          : {
              ...v,
              events: v.events.map((x) => {
                const n = notes[k++]!;
                const [step, ...rest] = n;
                const octave = Number(rest.at(-1));
                const alter = rest.includes("#") ? 1 : rest.includes("b") ? -1 : 0;
                return {
                  id: x.id,
                  onset: x.onset,
                  duration: x.duration,
                  locked: false,
                  kind: "note" as const,
                  pitch: { step: step as "C", alter: alter as 0, octave },
                  tieToNext: false,
                };
              }),
            },
      ),
    };
  };

  it("keeps an answer that answers with a sequence, clean", () => {
    const line = floridAnswer(s)!
      .map((p) => `${p.step}${p.alter ? "#" : ""}${p.octave}`)
      .join(" ");
    expect(above(withLine(line), ["error", "warning", "suggestion"])).toEqual([]);
  });

  it("asks for a sequence when the line has none", () => {
    const fs = analyse(withLine("G3 C4 A3 G3 B3 E4 D4 C4 E4 B3 A3 G3 C4 D4 A3 G3 C4")).findings;
    expect(fs.filter((f) => f.severity !== "info").map((f) => f.ruleId)).toEqual(["TSQ.ANSWER"]);
  });
});
