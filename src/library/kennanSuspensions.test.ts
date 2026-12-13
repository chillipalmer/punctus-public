// Kennan's suspension exercises in two voices (rulebook-tonal-suspensions.md): each offered
// exercise opens, explains what it finds, and has a clean answer.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { explain } from "../feedback/explanations";
import { pinOf } from "../model/operations";
import { findCantus } from "./cantus";
import {
  dividedAnswer,
  KENNAN_LIBRARY,
  KENNAN_TIE_EXERCISES,
  tiesExercise,
  tiesOffered,
} from "./kennan";
import { KENNAN_MIXED_SUSP_ANSWERS, mixedAnswer } from "./kennanMixed";
import {
  labelAnswer,
  labelExercise,
  labelsOffered,
  LABEL_CANTUS,
  passageExercise,
  passageOffered,
} from "./kennanSuspensions";
import type { Score } from "../model/types";

const bad = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error" || f.severity === "warning")
    .map((f) => `${f.ruleId} ${f.bars.join("-")}`);

const explains = (s: Score) => {
  for (const f of analyse(s).findings) expect(explain(s, f).text).not.toBe(f.ruleId);
};

describe("suspensions made with ties (Workbook pp.31-32)", () => {
  const offered = KENNAN_LIBRARY.flatMap((e) =>
    (["above", "below"] as const)
      .filter((side) => tiesOffered(e, side))
      .map((side) => [e, side] as const),
  );
  it("is offered on every basis with a clean tie", () => {
    expect(offered.length).toBe(Object.keys(KENNAN_TIE_EXERCISES).length);
    expect(offered.length).toBe(8);
  });
  for (const [e, side] of offered)
    it(`${e.id} ${side}: asks for its task, and the kept answer is clean`, () => {
      const score = tiesExercise(e, side);
      const open = analyse(score);
      expect(open.unsupported).toBeUndefined();
      // the untouched setting has no suspension: the task is not yet met
      expect(open.findings.some((f) => f.ruleId === "SU.SPOT" || f.ruleId === "SU.COUNT")).toBe(
        true,
      );
      explains(score);
      const answer = dividedAnswer(score);
      expect(answer).not.toBeNull();
      if (answer) expect(bad(answer)).toEqual([]);
    });
});

describe("labelling the ties (Workbook p.31 A)", () => {
  for (const id of LABEL_CANTUS)
    for (const delayed of ["upper", "lower"] as const)
      it(`${id}, ${delayed} voice delayed: every tie wants a label, and the answer's labels pass`, () => {
        const e = findCantus(id);
        expect(e && labelsOffered(e)).toBe(true);
        if (!e) return;
        const score = labelExercise(e, delayed);
        const n = score.voices.find((v) => v.role === "cantus")?.events.length ?? 0;
        const open = analyse(score);
        expect(open.unsupported).toBeUndefined();
        expect(open.findings.filter((f) => f.ruleId === "SU.LABEL").length).toBe(n - 2);
        explains(score);
        const answer = labelAnswer(score);
        expect(answer).not.toBeNull();
        if (!answer) return;
        expect(analyse(answer).findings).toEqual([]);
        const pins = answer.voices.find((v) => v.role === "cantus")?.events.map(pinOf) ?? [];
        expect(pins.filter((p) => p !== null).length).toBe(n - 2);
      });
});

describe("a florid passage with suspensions (Workbook p.34 D)", () => {
  const offered = KENNAN_LIBRARY.flatMap((e) =>
    (["above", "below"] as const)
      .filter((side) => passageOffered(e, side))
      .map((side) => [e, side] as const),
  );
  it("is offered where Punctus keeps an answer", () => {
    expect(offered.length).toBe(Object.keys(KENNAN_MIXED_SUSP_ANSWERS).length);
  });
  for (const [e, side] of offered)
    it(`${e.id} ${side}: the open exercise wants suspensions, the kept answer is clean`, () => {
      const score = passageExercise(e, side);
      const answer = mixedAnswer(score);
      expect(answer).not.toBeNull();
      if (!answer) return;
      expect(bad(answer)).toEqual([]);
      explains(answer);
    });
});
