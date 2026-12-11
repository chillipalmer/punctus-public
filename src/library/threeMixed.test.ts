// Fux's mixed values in three voices (rulebook-three-voice-mixed.md §8): every exercise offered
// has a kept answer or Fig.134, every kept answer is clean, and Fig.134 is the model.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import type { Voice3 } from "../counterpoint/three/params";
import type { Score } from "../model/types";
import { findCantus, libraryFor } from "./cantus";
import { modelScore } from "./models";
import {
  halvesPart,
  threeMixedAnswer,
  threeMixedExercise,
  threeMixedModelFor,
  threeMixedOffered,
  THREE_MIXED_MODELS,
} from "./threeMixed";
import { THREE_MIXED_ANSWERS } from "./threeMixedAnswers";

const bad = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error" || f.severity === "warning")
    .map((f) => `${f.ruleId}@${f.bars[0]}`);
const under = (s: Score, id: string): Score => ({ ...s, profile: { id, version: "" } });
const PARTS: Voice3[] = ["upper", "middle", "lower"];

describe("three-voice exercises with mixed values", () => {
  it("are offered only where they can be solved, with the quarters in every part", () => {
    const seen = new Set<Voice3>();
    let offered = 0;
    for (const profile of ["fux-literal", "strict-fux-2v"])
      for (const e of libraryFor(profile))
        for (const part of PARTS)
          for (const q of threeMixedOffered(e, part, profile)) {
            offered++;
            seen.add(q);
            const id = `${e.id}-3v-${part}-mixed-q${q}`;
            expect(
              THREE_MIXED_ANSWERS[id] !== undefined || threeMixedModelFor(e.id, part, q) !== null,
              id,
            ).toBe(true);
          }
    expect([...seen].sort()).toEqual(["lower", "middle", "upper"]);
    expect(offered).toBeGreaterThan(100);
  });

  it("keep answers free of errors and warnings under Fux's rules and the strict ones", () => {
    for (const id of Object.keys(THREE_MIXED_ANSWERS)) {
      const m = /^(.+)-3v-(upper|middle|lower)-mixed-q(upper|middle|lower)$/.exec(id);
      expect(m, id).not.toBeNull();
      if (!m) continue;
      const e = findCantus(m[1] as string);
      expect(e, id).toBeDefined();
      if (!e) continue;
      const ex = threeMixedExercise(e, m[2] as Voice3, m[3] as Voice3, "fux-literal");
      const answer = threeMixedAnswer(ex);
      expect(answer, id).not.toBeNull();
      for (const p of ["fux-literal", "strict-fux-2v"])
        expect(bad(under(answer as Score, p)), `${id} ${p}`).toEqual([]);
      const cf = (answer as Score).voices.find((v) => v.role === "cantus");
      expect(
        cf?.events.every((x) => x.kind === "note" && x.locked),
        id,
      ).toBe(true);
    }
  });

  it("show Fig.134 as the model of its exercise, the notes of the fixture, clean under fux-literal", () => {
    expect(THREE_MIXED_MODELS).toHaveLength(1);
    const m = THREE_MIXED_MODELS[0];
    if (!m?.three) throw new Error("Fig.134");
    const fx = (
      JSON.parse(readFileSync("fixtures/three-voice-mixed.json", "utf8")) as {
        fixtures: { id: string; voices: Record<Voice3, string> }[];
      }
    ).fixtures.find((f) => f.id === "X-FUX3-FIG134");
    for (const v of PARTS) expect(m.three[v], v).toBe(fx?.voices[v]);
    expect(threeMixedModelFor("fux-d", "lower", "upper")).toBe(m);
    const score = modelScore(m);
    expect(score.context?.halvesVoiceId).toBe("middle");
    expect(bad(score)).toEqual([]);
  });

  it("start both moving voices empty, after a rest, with a whole note at the end", () => {
    const e = findCantus("fux-d");
    if (!e) throw new Error("fux-d");
    const ex = threeMixedExercise(e, "lower", "upper", "fux-literal");
    expect(halvesPart("lower", "upper")).toBe("middle");
    expect(ex.context?.movingVoiceId).toBe("upper");
    expect(ex.context?.halvesVoiceId).toBe("middle");
    const [upper, middle] = ex.voices;
    expect(upper?.events[0]?.kind).toBe("rest");
    expect(upper?.events.filter((x) => x.kind === "slot")).toHaveLength(40);
    expect(middle?.events[0]?.kind).toBe("rest");
    expect(middle?.events.filter((x) => x.kind === "slot")).toHaveLength(20);
    expect(analyse(ex).unsupported).toBeUndefined();
    expect(bad(ex)).toEqual([]);
  });
});
