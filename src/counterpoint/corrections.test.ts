// Corrections and the dead-end check (testing-strategy.md §3.5 and §5).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fixtureToScore, REGISTER_RANGES } from "../model/fixtureLoader";
import type { MusicEvent, Score } from "../model/types";
import { placeOf } from "../model/place";
import { pitchName, stepBy, type Pitch } from "../music/pitch";
import { LIBRARY } from "../library/cantus";
import { speciesExercise } from "../library/exercises";
import { hintLevels } from "../feedback/hints";
import { analyse } from "./analysis";
import { corrections, deadEnd } from "./corrections";
import { otherSolutions } from "./solutions";
import { counterpointIndex, counterpointLine, lineEvents, solve, withLine } from "./solver";

interface CorrectionCase {
  id: string;
  description: string;
  final: string;
  cfPosition: string;
  cf: string;
  cpt: string;
  fragment?: boolean;
  register?: "soprano" | "alto" | "tenor" | "bass";
  target?: string;
  expect: { notes?: number; bars?: number[]; includes?: string; deadEnd?: number };
}
const cases = (
  JSON.parse(readFileSync("fixtures/corrections.json", "utf8")) as { cases: CorrectionCase[] }
).cases;

function exercise(c: CorrectionCase): Score {
  const s = fixtureToScore({ ...c, cpt: c.cpt });
  if (!c.register) return s;
  const r = REGISTER_RANGES[c.register];
  const ci = counterpointIndex(s);
  return {
    ...s,
    voices: s.voices.map((v, i) =>
      i === ci
        ? { ...v, register: c.register as "soprano", range: { low: r.low, high: r.high } }
        : v,
    ),
  };
}

const line = (s: Score) =>
  counterpointLine(s)
    .map((p) => (p ? pitchName(p) : "_"))
    .join(" ");
const errorIds = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error")
    .map((f) => f.id);

describe("fixtures/corrections.json", () => {
  for (const c of cases) {
    it(`${c.id}: ${c.description}`, () => {
      const score = exercise(c);
      if (c.expect.deadEnd !== undefined) {
        expect(errorIds(score)).toEqual([]);
        expect(deadEnd(score)).toEqual({ bar: c.expect.deadEnd - 1 });
        return;
      }
      const target = analyse(score).findings.find((f) => f.id === c.target);
      if (!target) throw new Error(`${c.id}: no finding ${c.target}`);
      expect(corrections(score, target, { maxNotes: (c.expect.notes ?? 1) - 1 })).toEqual([]);
      const found = corrections(score, target, { max: 50 });
      expect(found.length).toBeGreaterThan(0);
      const before = new Set(errorIds(score));
      for (const k of found) {
        expect(k.changes.length).toBe(c.expect.notes);
        // the target is gone, no new error appears, and the cantus is untouched
        expect(
          k.analysis.findings.some(
            (f) =>
              f.ruleId === target.ruleId &&
              f.bars[0] <= target.bars[1] &&
              target.bars[0] <= f.bars[1],
          ),
        ).toBe(false);
        for (const id of errorIds(k.score)) expect(before.has(id)).toBe(true);
        const cantus = (s: Score) => s.voices.find((v) => v.role === "cantus");
        expect(cantus(k.score)).toEqual(cantus(score));
        if (c.expect.bars) expect(k.changes.map((x) => x.bar + 1)).toEqual(c.expect.bars);
      }
      if (c.expect.includes) expect(found.map((k) => line(k.score))).toContain(c.expect.includes);
    });
  }

  it("the hint ladder on F01", () => {
    const c = cases.find((x) => x.id === "C1") as CorrectionCase;
    const score = exercise(c);
    const f = analyse(score).findings[0];
    if (!f) throw new Error("no finding");
    const fix = corrections(score, f)[0];
    if (!fix) throw new Error("no correction");
    const levels = hintLevels(score, f, 5, { changes: fix.changes });
    expect(levels).toHaveLength(5);
    expect(levels[0]).toBe("Look at bars 1–2.");
    expect(levels[2]).toMatch(/perfect fifth to a perfect fifth/);
    expect(levels[4]).toMatch(/^Change bar \d from [A-G]/);
    expect(hintLevels(score, f, 2)).toHaveLength(2);
    expect(hintLevels(score, f, 5, { changes: null })[4]).toMatch(/No change of up to three notes/);
  });
});

describe("correction properties", () => {
  // Near misses from solver answers: every correction removes its target, adds no error and keeps
  // the cantus and locked notes (testing-strategy.md §5).
  it("holds on seeded near misses", { timeout: 60_000 }, () => {
    const base = exercise({
      id: "P",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
      cpt: "_ _ _ _ _ _ _ _ _ _",
      register: "soprano",
      expect: {},
    });
    let checked = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const r = solve({ score: base, seed });
      if (r.outcome !== "solved") continue;
      const good = r.solutions[0] as Pitch[];
      const k = seed % 8;
      const bad = good.slice();
      bad[k + 1] = good[k] as Pitch; // a repeated note often creates a parallel or a fourth
      const s = withLine(base, bad);
      const before = new Set(errorIds(s));
      for (const f of analyse(s).findings.filter((x) => x.severity === "error")) {
        for (const fix of corrections(s, f)) {
          checked++;
          expect(
            fix.analysis.findings.some(
              (x) => x.ruleId === f.ruleId && x.bars[0] <= f.bars[1] && f.bars[0] <= x.bars[1],
            ),
          ).toBe(false);
          for (const id of errorIds(fix.score)) expect(before.has(id)).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
});

describe("repairs in species 2 to 5 (reliability pass)", () => {
  // Near misses of the app's own answers on library exercises: each repair the hint ladder
  // offers names the notes it changes by their place and old pitch, those changes are the whole
  // repair, the cantus stays, the target goes and no new error comes.
  it("say exactly what they change, and change nothing else", { timeout: 240_000 }, () => {
    const cantus = LIBRARY.filter((e) => e.id === "fux-d" || e.id === "punctus-g1");
    let checked = 0;
    for (const e of cantus)
      for (const species of [2, 3, 4, 5] as const)
        for (const pos of ["above", "below"] as const) {
          const ex = speciesExercise(e, pos, species);
          const answer = otherSolutions(ex, { count: 1, tries: 4 })[0];
          if (!answer) continue;
          const base = answer.score ?? withLine(ex, answer.line);
          const good = counterpointLine(base);
          const k = 2 + ((species * 3 + (pos === "above" ? 1 : 0)) % (good.length - 4));
          const bad = good.slice();
          bad[k] = stepBy(good[k] as Pitch, species % 2 ? 2 : -3);
          const s = withLine(base, bad);
          const ci = counterpointIndex(s);
          const before = new Set(
            analyse(s)
              .findings.filter((f) => f.severity === "error")
              .map((f) => `${f.ruleId}@${f.bars.join("-")}`),
          );
          const f = analyse(s).findings.find((x) => x.severity === "error");
          if (!f) continue;
          for (const fix of corrections(s, f)) {
            checked++;
            const events = lineEvents(s);
            const applied = counterpointLine(s);
            for (const ch of fix.changes) {
              const i = events.findIndex((x) => x.id === ch.eventId);
              const ev = events[i];
              expect(ev?.kind === "note" && pitchName(ev.pitch)).toBe(pitchName(ch.from));
              expect(placeOf(ev as MusicEvent)).toEqual(
                Object.fromEntries(
                  Object.entries({
                    bar: ch.bar,
                    half: ch.half,
                    quarter: ch.quarter,
                    eighth: ch.eighth,
                  }).filter(([, v]) => v !== undefined),
                ),
              );
              applied[i] = ch.to;
            }
            expect(counterpointLine(fix.score).map((p) => p && pitchName(p))).toEqual(
              applied.map((p) => p && pitchName(p)),
            );
            expect(fix.score.voices[1 - ci]).toEqual(s.voices[1 - ci]);
            const after = analyse(fix.score).findings;
            expect(
              after.some(
                (x) => x.ruleId === f.ruleId && x.bars[0] <= f.bars[1] && f.bars[0] <= x.bars[1],
              ),
            ).toBe(false);
            for (const x of after.filter((y) => y.severity === "error"))
              expect(before.has(`${x.ruleId}@${x.bars.join("-")}`)).toBe(true);
            expect(hintLevels(s, f, 5, { changes: fix.changes })[4]).not.toMatch(
              /undefined|NaN|null/,
            );
          }
        }
    expect(checked).toBeGreaterThan(10);
  });
});
