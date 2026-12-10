// Differential test against the reference checker (testing-strategy.md §4; mvp-plan M2 exit):
// the engine and tools/fs_reference.py must report exactly the same findings (rule, severity,
// first and last bar) and the same deferred rules on every input.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { engine, engineCantus, oracle, type OracleCase } from "../../tests/support/oracle";
import { RULES } from "./rules";
import { solve } from "./solver";
import { STARTERS, starterScore } from "../library/exercises";
import {
  parsePitch,
  pitch,
  pitchName,
  STEPS,
  stepBy,
  type Alter,
  type Pitch,
} from "../music/pitch";

/** Small seeded PRNG (mulberry32), so a failure can be replayed. */
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] as T,
    chance: (p: number) => next() < p,
  };
}
type Rng = ReturnType<typeof rng>;

const FINALS = ["D", "E", "F", "G", "A", "C"] as const;
const accidental = (r: Rng, p: Pitch): Pitch => {
  if (!r.chance(0.12)) return p;
  const alter = r.pick([-1, 1, 1, -2, 2] as Alter[]);
  return pitch(p.step, alter, p.octave);
};

function randomLine(r: Rng, n: number, start: Pitch): Pitch[] {
  const line = [start];
  for (let i = 1; i < n; i++) {
    const prev = line[i - 1] as Pitch;
    const move = r.chance(0.6) ? r.pick([-1, 1]) : r.pick([-7, -5, -4, -3, -2, 0, 2, 3, 4, 5, 7]);
    line.push(accidental(r, stepBy(pitch(prev.step, 0, prev.octave), move)));
  }
  return line;
}

const PARAM_CHOICES: Record<string, unknown>[] = [
  {},
  { consecutive_perfect_contrary: "error" },
  { consecutive_perfect_contrary: "info" },
  { spacing_max_twelfth: "warning" },
  { double_leap_strict: "suggestion" },
  { overlap: "off" },
  { outline_dissonant: "off" },
  { closing_classes: ["1", "5", "8"] },
  {
    max_parallel_imperfect_run: 2,
    leap_recovery_min_semis: 4,
    ambitus_warn_semis: 12,
    crossing_suggest_bars: 1,
  },
  {
    spacing_suggest_notes: 1,
    similar_share_suggest: 0.3,
    leap_share_suggest: 0.3,
    max_repetitions_total: 0,
  },
  // the prout profile's first-species settings
  {
    minor_sixth_down: "off",
    major_sixth_down: "warning",
    dim_leap_return: true,
    open_tonic_chord: true,
    key_raised_degrees: true,
    cantus_lt_close: true,
    cadence_bass_dominant: true,
  },
];

function randomExercise(r: Rng): OracleCase {
  const final = r.pick(FINALS);
  const n = r.int(4, 14);
  const cf = randomLine(r, n, pitch(final, 0, r.int(3, 4)));
  cf[n - 1] = pitch(final, 0, (cf[0] as Pitch).octave); // most cantus end where they start
  const cfPosition = r.pick(["lower", "upper"] as const);
  const full = r.chance(0.6);
  const sign = cfPosition === "lower" ? 1 : -1;
  const cpt = cf.map((c) => {
    if (!full && r.chance(0.2)) return "_";
    const steps = r.chance(0.75) ? r.pick([0, 2, 4, 5, 7, 9, 11]) : r.int(-3, 12);
    return pitchName(accidental(r, stepBy(pitch(c.step, 0, c.octave), sign * steps)));
  });
  // the cadential raise, often, so the cadence rules see both spellings
  if (r.chance(0.4) && cpt[n - 2] !== "_") {
    const p = stepBy(pitch(final, 0, 4), -1);
    cpt[n - 2] = pitchName(
      pitch(p.step, 1, (cf[n - 2] as Pitch).octave + (cfPosition === "lower" ? 1 : -1)),
    );
  }
  return {
    final,
    cf: cf.map(pitchName).join(" "),
    cpt: cpt.join(" "),
    cfPosition,
    fragment: r.chance(0.15),
    params: r.chance(0.3) ? r.pick(PARAM_CHOICES) : {},
  };
}

function compare(
  cases: OracleCase[],
  ours: (c: OracleCase) => { keys: string[]; deferred: string[] },
) {
  const theirs = oracle(cases);
  const diffs: string[] = [];
  cases.forEach((c, i) => {
    const a = ours(c);
    const b = theirs[i] as { keys: string[]; deferred: string[] };
    if (
      JSON.stringify(a.keys) !== JSON.stringify(b.keys) ||
      JSON.stringify(a.deferred) !== JSON.stringify(b.deferred)
    ) {
      const only = (x: string[], y: string[]) => x.filter((k) => !y.includes(k));
      diffs.push(
        `${JSON.stringify(c)}\n  engine only: ${only(a.keys, b.keys).join(", ")}\n  oracle only: ${only(b.keys, a.keys).join(", ")}` +
          `\n  deferred: ${a.deferred.join(",")} vs ${b.deferred.join(",")}`,
      );
    }
  });
  return diffs;
}

const counterpointCase = (c: OracleCase) =>
  engine({
    id: "x",
    description: "",
    final: c.final,
    cf: c.cf,
    cpt: c.cpt ?? "",
    cfPosition: c.cfPosition ?? "lower",
    fragment: c.fragment ?? false,
    ...(c.params ? { params: c.params } : {}),
  });

describe("engine agrees with tools/fs_reference.py", () => {
  it("on 10,000 random first-species exercises", { timeout: 120_000 }, () => {
    const r = rng(20261203);
    const cases = Array.from({ length: 10_000 }, () => randomExercise(r));
    expect(compare(cases, counterpointCase).slice(0, 5)).toEqual([]);
    // the random inputs must actually reach the rules: every counterpoint rule fires somewhere
    const fired = new Set(
      cases.flatMap((c) => counterpointCase(c).result.findings.map((f) => f.ruleId)),
    );
    const silent = RULES.filter(
      (x) => x.scope.includes("counterpoint") && x.origin === "style" && !fired.has(x.id),
    ).map((x) => x.id);
    expect(silent).toEqual([]);
  });

  it("on clean solutions found by the reference checker's search (fixtures/solver-solutions.json)", () => {
    const { cases } = JSON.parse(readFileSync("fixtures/solver-solutions.json", "utf8")) as {
      cases: OracleCase[];
    };
    expect(cases.length).toBeGreaterThanOrEqual(300);
    expect(compare(cases, counterpointCase)).toEqual([]);
    // "clean" means nothing above info (the checker's search allows info findings)
    for (const c of cases)
      expect(counterpointCase(c).result.findings.filter((f) => f.severity !== "info")).toEqual([]);
  });

  it(
    "on answers from the TypeScript solver (seeded, every starter cantus, both positions)",
    { timeout: 60_000 },
    () => {
      const cases: OracleCase[] = [];
      for (const st of STARTERS)
        for (const position of ["above", "below"] as const) {
          const score = starterScore(st, position);
          for (let seed = 1; seed <= 8; seed++) {
            const r = solve({ score, seed, maxNodes: 20_000 });
            if (r.outcome !== "solved") continue;
            for (const line of r.solutions)
              cases.push({
                final: st.final,
                cf: st.cf,
                cpt: line.map(pitchName).join(" "),
                cfPosition: position === "above" ? "lower" : "upper",
              });
          }
        }
      expect(cases.length).toBeGreaterThanOrEqual(50);
      expect(compare(cases, counterpointCase)).toEqual([]);
      for (const c of cases)
        expect(counterpointCase(c).result.findings.filter((f) => f.severity === "error")).toEqual(
          [],
        );
    },
  );

  it(
    "on near misses: checker solutions with one or two notes changed, and their prefixes",
    { timeout: 60_000 },
    () => {
      const { cases: solutions } = JSON.parse(
        readFileSync("fixtures/solver-solutions.json", "utf8"),
      ) as { cases: OracleCase[] };
      const r = rng(42);
      const cases: OracleCase[] = [];
      for (const s of solutions) {
        for (let m = 0; m < 4; m++) {
          const cpt = (s.cpt ?? "").split(" ");
          for (let k = r.int(1, 2); k > 0; k--) {
            const i = r.int(0, cpt.length - 1);
            const p = parsePitch(cpt[i] as string);
            cpt[i] = pitchName(
              accidental(r, stepBy(pitch(p.step, 0, p.octave), r.pick([-3, -2, -1, 1, 2, 3]))),
            );
          }
          // every other case is cut off part-way, as a student's unfinished exercise
          if (m % 2 === 1) for (let i = r.int(1, cpt.length - 1); i < cpt.length; i++) cpt[i] = "_";
          cases.push({ ...s, cpt: cpt.join(" ") });
        }
      }
      expect(compare(cases, counterpointCase).slice(0, 5)).toEqual([]);
    },
  );

  it("on 3,000 random cantus lines, some incomplete", { timeout: 60_000 }, () => {
    const r = rng(7);
    const cases: OracleCase[] = Array.from({ length: 3000 }, () => {
      const final = r.pick(FINALS);
      const n = r.int(3, 16);
      const line = randomLine(r, n, pitch(final, 0, r.int(3, 4))).map(pitchName);
      if (r.chance(0.5)) line[n - 1] = line[0] as string;
      if (r.chance(0.1)) line[r.int(0, n - 1)] = "_";
      return { final, cf: line.join(" ") };
    });
    expect(
      compare(cases, (c) =>
        engineCantus({ id: "x", description: "", final: c.final, cf: c.cf }),
      ).slice(0, 5),
    ).toEqual([]);
  });
});

// keep the step list referenced for readers: the generator covers every letter
void STEPS;
