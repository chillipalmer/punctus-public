// Second species through the solver (exercise-generation.md §2): the same search, on note
// positions instead of bars, judged by the second-species checker. Repairs, the dead-end check
// and other solutions follow from it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pitchName, type Pitch } from "../../music/pitch";
import { LIBRARY } from "../../library/cantus";
import { secondSpeciesExercise, ternaryExercise } from "../../library/exercises";
import { secondFixtureToScore, type SecondSpeciesFixture } from "../../model/fixtureLoader";
import { analyse } from "../analysis";
import { corrections, deadEnd } from "../corrections";
import { otherSolutions } from "../solutions";
import {
  candidatePitches,
  counterpointLine,
  domains,
  lineBars,
  lineEvents,
  solve,
  withLine,
} from "../solver";
import { resolveProfile } from "../profiles";
import type { Score } from "../../model/types";

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/second-species.json", "utf8")) as {
    fixtures: (SecondSpeciesFixture & {
      fragment?: boolean;
      profile?: string;
      params?: object;
      expect?: { severity: string }[];
    })[];
  }
).fixtures;

/** Complete, default-profile fixtures the checker passes: known valid answers. */
const VALID = FIXTURES.filter(
  (f) =>
    !f.fragment &&
    !f.profile &&
    !f.params &&
    !/[_?]/.test(f.cpt) &&
    !(f.expect ?? []).some((e) => e.severity === "error"),
);

const errors = (s: Score) =>
  analyse(s)
    .findings.filter((f) => f.severity === "error")
    .map((f) => f.id);

describe("the solver in second species", () => {
  it("treats the opening rest as fixed, not as a note to write", () => {
    const score = secondSpeciesExercise(LIBRARY[0] as (typeof LIBRARY)[number], "above");
    const n = score.voices.find((v) => v.role === "counterpoint")?.events.length ?? 0;
    expect(counterpointLine(score)).toHaveLength(n - 1);
    expect(lineBars(score).slice(0, 3)).toEqual([0, 1, 1]);
    const r = solve({ score });
    expect(r.outcome).toBe("solved");
    if (r.outcome !== "solved") return;
    const solved = withLine(score, r.solutions[0] as Pitch[]);
    const cpt = solved.voices.find((v) => v.role === "counterpoint");
    expect(cpt?.events[0]?.kind).toBe("rest");
    expect(cpt?.events.slice(1).every((e) => e.kind === "note")).toBe(true);
  });

  it(
    "solves every library cantus above and below, and each answer checks clean of errors",
    {
      timeout: 120_000,
    },
    () => {
      for (const e of LIBRARY)
        for (const pos of ["above", "below"] as const) {
          const score = secondSpeciesExercise(e, pos);
          const r = solve({ score, maxNodes: 50_000 });
          expect(r.outcome, `${e.id} ${pos}`).toBe("solved");
          if (r.outcome === "solved")
            expect(errors(withLine(score, r.solutions[0] as Pitch[])), `${e.id} ${pos}`).toEqual(
              [],
            );
        }
    },
  );

  it(
    "solves every library cantus above and below in 3:1, and each answer checks clean of errors",
    { timeout: 120_000 },
    () => {
      for (const e of LIBRARY)
        for (const pos of ["above", "below"] as const) {
          const score = ternaryExercise(e, pos);
          expect(lineBars(score).slice(0, 3)).toEqual([0, 0, 1]); // the rest, then two notes
          const r = solve({ score, maxNodes: 50_000 });
          expect(r.outcome, `${e.id} ${pos} 3:1`).toBe("solved");
          if (r.outcome === "solved")
            expect(
              errors(withLine(score, r.solutions[0] as Pitch[])),
              `${e.id} ${pos} 3:1`,
            ).toEqual([]);
        }
    },
  );

  it("has valid fixtures to test against", () => expect(VALID.length).toBeGreaterThanOrEqual(5));

  // soundness (§2.3): pruning may never remove a known valid answer
  it.each(VALID.map((f) => [f.id, f] as const))(
    "%s: no note of a valid answer is pruned",
    { timeout: 60_000 },
    (_id, f) => {
      const score = secondFixtureToScore(f);
      const line = counterpointLine(score);
      const profile = resolveProfile(score.profile);
      const voice = score.voices.find((v) => v.role === "counterpoint");
      if (!voice) throw new Error(`${f.id}: no counterpoint voice`);
      const cands = candidatePitches(voice.range);
      const all = line.map((_, i) => i);
      const doms = domains(
        withLine(
          score,
          line.map(() => null),
        ),
        all,
        cands,
        profile,
      );
      for (const i of all)
        expect((doms.get(i) ?? []).map(pitchName), `${f.id} position ${i}`).toContain(
          pitchName(line[i] as Pitch),
        );
      for (let i = 0; i < line.length; i++) {
        // every note but one kept: the original note is an answer
        const one = solve({ score, keep: line.map((_, j) => j !== i), maxNodes: 5_000 });
        expect(one.outcome, `${f.id} free ${i}`).toBe("solved");
        // a prefix kept: the rest of the original is an answer, so never "unsolvable"
        const prefix = solve({ score, keep: line.map((_, j) => j < i), maxNodes: 2_000 });
        expect(prefix.outcome, `${f.id} prefix ${i}`).not.toBe("unsolvable");
      }
    },
  );
});

describe("repairs in second species", () => {
  it("repairs a planted error, naming the half of the bar it changes", () => {
    let checked = 0;
    for (const e of LIBRARY.slice(0, 6)) {
      const score = secondSpeciesExercise(e, "above");
      const r = solve({ score });
      if (r.outcome !== "solved") continue;
      const good = r.solutions[0] as Pitch[];
      const bars = lineBars(score);
      // move one weak-beat note to each pitch in turn until it raises an error
      for (let i = 1; i < good.length - 2 && checked < 4; i++) {
        if (bars[i] === bars[i - 1] || bars[i] !== bars[i + 1]) continue; // want a first half
        const bad = good.slice();
        const cands = candidatePitches(
          score.voices.find((v) => v.role === "counterpoint")?.range ?? {
            low: good[0] as Pitch,
            high: good[0] as Pitch,
          },
        );
        const wrong = cands.find((c) => {
          bad[i] = c;
          return errors(withLine(score, bad)).length > 0;
        });
        if (!wrong) continue;
        bad[i] = wrong;
        const s = withLine(score, bad);
        const target = analyse(s).findings.find((f) => f.severity === "error");
        if (!target) continue;
        const fixes = corrections(s, target, { max: 3 });
        expect(fixes.length, `${e.id} position ${i}`).toBeGreaterThan(0);
        for (const c of fixes) {
          expect(errors(c.score).filter((id) => id.startsWith(target.ruleId))).toEqual([]);
          for (const ch of c.changes) {
            const ev = lineEvents(score).find((x) => x.id === ch.eventId);
            expect(ev, ch.eventId).toBeTruthy();
            expect(Math.floor((ev?.onset.n ?? 0) / (ev?.onset.d ?? 1))).toBe(ch.bar);
            expect(ch.half === undefined).toBe(ev?.duration.n === ev?.duration.d);
          }
        }
        checked++;
        break;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("the dead-end check in second species", () => {
  it("finds a cadence that cannot close, and names the half", { timeout: 60_000 }, () => {
    const e = LIBRARY[0] as (typeof LIBRARY)[number];
    const score = secondSpeciesExercise(e, "above");
    const r = solve({ score });
    expect(r.outcome).toBe("solved");
    if (r.outcome !== "solved") return;
    const good: (Pitch | null)[] = (r.solutions[0] as Pitch[]).slice();
    const n = good.length;
    good[n - 1] = null; // the last bar still to write
    expect(deadEnd(withLine(score, good))).toBeNull();
    const voice = score.voices.find((v) => v.role === "counterpoint");
    const cands = candidatePitches(
      voice?.range ?? { low: good[0] as Pitch, high: good[0] as Pitch },
    );
    let found = false;
    for (const c of cands) {
      const trial = good.slice();
      trial[n - 2] = c;
      const s = withLine(score, trial);
      if (errors(s).length > 0) continue;
      const d = deadEnd(s);
      if (!d) continue;
      // the leading note of the cadence, or an earlier note, is where it went wrong
      expect(d.bar).toBeLessThanOrEqual(lineBars(score)[n - 2] as number);
      if (d.bar === lineBars(score)[n - 2]) expect(d.half).toBe("second");
      found = true;
      break;
    }
    expect(found).toBe(true);
  });
});

describe("other solutions in second species", () => {
  it("offers several valid lines that differ from the student's", { timeout: 60_000 }, () => {
    const e = LIBRARY[0] as (typeof LIBRARY)[number];
    const score = secondSpeciesExercise(e, "below");
    const r = solve({ score });
    expect(r.outcome).toBe("solved");
    if (r.outcome !== "solved") return;
    const own = withLine(score, r.solutions[0] as Pitch[]);
    const list = otherSolutions(own, { count: 3 });
    expect(list.length).toBeGreaterThan(0);
    for (const s of list) {
      expect(s.line).toHaveLength(counterpointLine(score).length);
      expect(errors(withLine(score, s.line))).toEqual([]);
    }
  });
});
