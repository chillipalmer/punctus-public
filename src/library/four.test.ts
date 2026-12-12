// Four voices after Fux (rulebook-four-voice.md §8): every exercise offered has a kept answer or a
// setting of Fux's, every kept answer is clean under both profiles, and Fux's settings sit on the
// same cantus, in the same octave, as the exercise they are shown beside.
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import type { Voice4 } from "../counterpoint/four/params";
import type { MovingSpecies } from "../counterpoint/three/species";
import { pitchName } from "../music/pitch";
import type { Score } from "../model/types";
import { findCantus } from "./cantus";
import { fourAnswer, fourModelFor, fourOffered, fourVoiceExercise, FOUR_CANTUS } from "./four";
import { FOUR_ANSWERS } from "./fourAnswers";
import { FOUR_MODELS } from "./fourModels";

const bad = (s: Score, keep: readonly string[] = ["error", "warning"]) =>
  analyse(s)
    .findings.filter((f) => keep.includes(f.severity))
    .map((f) => `${f.ruleId}@${f.bars[0]}`);
const ID = /^(.+)-4v-(soprano|alto|tenor|bass)(?:-s([2-5])-(soprano|alto|tenor|bass))?$/;

function exerciseOf(id: string, profileId: string): Score {
  const m = ID.exec(id);
  if (!m) throw new Error(`bad id ${id}`);
  const e = findCantus(m[1] as string);
  if (!e) throw new Error(`no cantus ${m[1]}`);
  return fourVoiceExercise(
    e,
    m[2] as Voice4,
    profileId,
    (m[3] ? Number(m[3]) : 1) as 1 | MovingSpecies,
    (m[4] as Voice4 | undefined) ?? null,
  );
}

describe("four-voice exercises", () => {
  it("are offered in every species, each with an answer to show", () => {
    const seen = new Set<number>();
    let offered = 0;
    for (const profile of ["fux-literal", "strict-fux-2v"])
      for (const c of FOUR_CANTUS) {
        const e = findCantus(c);
        expect(e, c).toBeDefined();
        if (!e) continue;
        for (const { part, species, moving } of fourOffered(e, profile)) {
          offered++;
          seen.add(species);
          const ex = fourVoiceExercise(e, part, profile, species, moving);
          expect(fourAnswer(ex), ex.context?.exerciseId).not.toBeNull();
        }
      }
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(offered).toBeGreaterThan(100);
  });

  it("are not offered under a profile that does not judge four voices", () => {
    const e = findCantus("fux-d");
    expect(e).toBeDefined();
    if (e) expect(fourOffered(e, "kennan-tonal-1to1")).toEqual([]);
  });

  it("keep answers free of errors and warnings under Fux's rules and the strict ones", () => {
    for (const id of Object.keys(FOUR_ANSWERS))
      for (const profile of ["fux-literal", "strict-fux-2v"]) {
        const ex = exerciseOf(id, profile);
        const a = fourAnswer(ex);
        expect(a, id).not.toBeNull();
        if (!a) continue;
        expect(
          a.voices.every((v) => v.events.every((x) => x.kind !== "slot")),
          id,
        ).toBe(true);
        expect(bad(a), `${id} ${profile}`).toEqual([]);
      }
  });

  it("show Fux's settings on the same cantus, in the same octave", () => {
    let shown = 0;
    for (const m of FOUR_MODELS) {
      const four = m.four;
      expect(four, m.id).toBeDefined();
      if (!four || four.quarters) continue; // the species combined: fourCombined.test.ts
      const e = findCantus(m.cantusId);
      if (!e || !FOUR_CANTUS.includes(e.id)) continue;
      const species = m.species as 1 | MovingSpecies;
      const moving = (four.moving as Voice4 | undefined) ?? null;
      expect(fourModelFor(e.id, four.cf as Voice4, species, moving), m.id).not.toBeNull();
      const ex = fourVoiceExercise(e, four.cf as Voice4, "fux-literal", species, moving);
      const cf = ex.voices.find((v) => v.id === ex.context?.cantusVoiceId);
      const line = cf?.events.map((x) => (x.kind === "note" ? pitchName(x.pitch) : "")).join(" ");
      if (line !== m.cf) continue;
      shown++;
      // Fux's own setting, used as the answer where none is kept: no errors under his rules
      const a = fourAnswer(ex);
      expect(a, m.id).not.toBeNull();
      if (a) expect(bad(a, ["error"]), m.id).toEqual([]);
    }
    expect(shown).toBeGreaterThan(20);
  });
});
