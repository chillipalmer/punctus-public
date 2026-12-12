// The species combined in four voices (rulebook-four-voice-combined.md §8): every arrangement
// offered has a kept answer or Fux's Fig.204, every kept answer is clean under both profiles, and
// Fig.204 sits beside its own arrangement in Fux's octave.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { isCombined4 } from "../counterpoint/four/score";
import { pitchName } from "../music/pitch";
import type { Score } from "../model/types";
import { findCantus } from "./cantus";
import { FOUR_CANTUS } from "./four";
import {
  combinedArrangements,
  fourCombinedAnswer,
  fourCombinedExercise,
  fourCombinedModelFor,
  fourCombinedOffered,
  ligaturesOf,
  type Combined4,
} from "./fourCombined";
import { FOUR_COMBINED_ANSWERS } from "./fourCombinedAnswers";

const bad = (s: Score, keep: readonly string[] = ["error", "warning"]) =>
  analyse(s)
    .findings.filter((f) => keep.includes(f.severity))
    .map((f) => `${f.ruleId}@${f.bars[0]}`);
const ID = /^(.+)-4v-(\w+)-combined-(\w+)-(\w+)$/;

function exerciseOf(id: string, profileId: string): Score {
  const m = ID.exec(id);
  if (!m) throw new Error(`bad id ${id}`);
  const e = findCantus(m[1] as string);
  if (!e) throw new Error(`no cantus ${m[1]}`);
  return fourCombinedExercise(
    e,
    { part: m[2], halves: m[3], quarters: m[4] } as Combined4,
    profileId,
  );
}

describe("the species combined in four voices", () => {
  it("has six arrangements for each place of the cantus", () => {
    const all = combinedArrangements("bass");
    expect(all).toHaveLength(6);
    expect(all.map(ligaturesOf).sort()).toEqual([
      "alto",
      "alto",
      "soprano",
      "soprano",
      "tenor",
      "tenor",
    ]);
  });

  it("makes an exercise the engine reads, with each voice in its values", () => {
    const e = findCantus("fux-d");
    expect(e).toBeDefined();
    if (!e) return;
    const ex = fourCombinedExercise(
      e,
      { part: "bass", halves: "soprano", quarters: "alto" },
      "fux-literal",
    );
    expect(isCombined4(ex)).toBe(true);
    expect(ex.context?.species).toBe(4);
    expect(ex.context?.movingVoiceId).toBe("tenor");
    const count = (id: string) => ex.voices.find((v) => v.id === id)?.events.length;
    expect([count("soprano"), count("alto"), count("tenor"), count("bass")]).toEqual([
      21, 41, 21, 11,
    ]);
    expect(analyse(ex).unsupported).toBeUndefined();
  });

  it("offers Fig.204 in Fux's octave, with his setting as its answer", () => {
    const e = findCantus("fux-d");
    if (!e) throw new Error("no fux-d");
    const c: Combined4 = { part: "bass", halves: "soprano", quarters: "alto" };
    const m = fourCombinedModelFor("fux-d", c);
    expect(m?.figure).toBe("Fig.204");
    expect(fourCombinedOffered(e, "fux-literal")).toContainEqual(c);
    const ex = fourCombinedExercise(e, c, "fux-literal");
    const cf = ex.voices.find((v) => v.id === "bass");
    expect(cf?.events.map((x) => (x.kind === "note" ? pitchName(x.pitch) : "")).join(" ")).toBe(
      m?.cf,
    );
    const a = fourCombinedAnswer(ex);
    expect(a).not.toBeNull();
    if (a) expect(bad(a)).toEqual([]);
  });

  it("is offered only where an answer can be shown, and not under other profiles", () => {
    let offered = 0;
    for (const profile of ["fux-literal", "strict-fux-2v"])
      for (const id of FOUR_CANTUS) {
        const e = findCantus(id);
        if (!e) continue;
        for (const c of fourCombinedOffered(e, profile)) {
          offered++;
          expect(fourCombinedAnswer(fourCombinedExercise(e, c, profile)), id).not.toBeNull();
        }
      }
    expect(offered).toBeGreaterThan(20);
    const e = findCantus("fux-d");
    if (e) expect(fourCombinedOffered(e, "kennan-tonal-1to1")).toEqual([]);
  });

  it("keeps answers free of errors and warnings under Fux's rules and the strict ones", () => {
    for (const id of Object.keys(FOUR_COMBINED_ANSWERS))
      for (const profile of ["fux-literal", "strict-fux-2v"]) {
        const a = fourCombinedAnswer(exerciseOf(id, profile));
        expect(a, id).not.toBeNull();
        if (!a) continue;
        expect(
          a.voices.every((v) => v.events.every((x) => x.kind !== "slot")),
          id,
        ).toBe(true);
        expect(bad(a), `${id} ${profile}`).toEqual([]);
      }
  });
});
