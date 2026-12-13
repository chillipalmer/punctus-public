// Three-voice error detection (rulebook-tonal-drills.md §6): the shared fixtures through
// analyse(), and every library cantus's drills.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { checkInvariants } from "../model/invariants";
import { findCantus, libraryFor } from "./cantus";
import { KENNAN_PROFILE } from "./kennan";
import {
  changedNote,
  threeDrillBase,
  threeDrillCandidates,
  threeDrillOffered,
  threeErrorDrill,
} from "./threeDrills";

interface Fx {
  id: string;
  description: string;
  stage: "1:1" | "2:1";
  key: string;
  cf: string;
  drill: Record<string, string>;
  answer: { rule: string; severity: string; at: number };
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/three-voice-drills.json", "utf8")) as { fixtures: Fx[] }
).fixtures;
const tokens = (s: string) => s.split(/\s+/).filter((t) => t && t !== "|");

describe("three-voice drills", () => {
  const lib = libraryFor(KENNAN_PROFILE);
  it("are offered on the Kennan cantus with kept settings", () => {
    expect(lib.filter((e) => threeDrillOffered(e, 1)).length).toBe(9);
    expect(lib.filter((e) => threeDrillOffered(e, 2)).length).toBe(9);
  });
  for (const stage of [1, 2] as const)
    for (const e of lib.filter((x) => threeDrillOffered(x, stage)))
      it(`${e.id} ${stage}:1 makes a drill with one fault`, () => {
        const d = threeErrorDrill(e, stage, 7);
        expect(d).not.toBeNull();
        if (!d) return;
        expect(checkInvariants(d.score)).toEqual([]);
        const found = analyse(d.score).findings.filter(
          (f) => f.severity === "error" || f.severity === "warning",
        );
        expect(found.map((f) => f.ruleId)).toEqual([d.answer.ruleId]);
        const base = threeDrillBase(e, stage);
        expect(base && changedNote(base, d.score).length).toBe(1);
      });
  // each fixture's drill is among the app's candidates, with the same finding
  const name = (p: { step: string; alter: number; octave: number }) =>
    `${p.step}${["bb", "b", "", "#", "##"][p.alter + 2]}${p.octave}`;
  for (const f of fixtures)
    it(`${f.id} is one of the app's drills`, () => {
      const cid = `kennan-${(/^(K\d+)/.exec(f.description)?.[1] ?? "").toLowerCase()}`;
      const e = findCantus(cid);
      expect(e, cid).toBeDefined();
      if (!e) return;
      const stage = f.stage === "1:1" ? 1 : 2;
      const want = Object.fromEntries(
        Object.entries(f.drill).map(([v, s]) => [
          v,
          tokens(s)
            .filter((t) => t !== "-")
            .join(" "),
        ]),
      );
      const hit = (threeDrillCandidates(e, stage) ?? []).find((c) =>
        c.score.voices.every(
          (v) =>
            v.events.flatMap((x) => (x.kind === "note" ? [name(x.pitch)] : [])).join(" ") ===
            want[v.id],
        ),
      );
      expect(hit, f.id).toBeDefined();
      expect(hit?.answer.ruleId).toBe(f.answer.rule);
      expect(hit?.answer.severity).toBe(f.answer.severity);
      // a finding "into" a beat spans it and the beat before (the spot buttons accept either)
      expect(hit && hit.answer.bars[0] <= f.answer.at && f.answer.at <= hit.answer.bars[1]).toBe(
        true,
      );
    });
});
