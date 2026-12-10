// Fifth species: the engine reproduces every fixture of the shared contract
// (fixtures/fifth-species.json; rulebook-fifth-species.md §6), as tools/s5_reference.py does,
// and agrees with the reference checker on random inputs.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parsePitch,
  pitch,
  pitchName,
  STEPS,
  stepBy,
  type Pitch,
  type Step,
} from "../../music/pitch";
import { analyse } from "../analysis";
import { resolveProfile } from "../profiles";
import type { Finding } from "../types";
import { checkInvariants } from "../../model/invariants";
import { fifthFixtureToScore } from "../../model/fixtureLoader";
import { EXPLANATIONS, explain } from "../../feedback/explanations";
import { EXPLANATIONS3 } from "../../feedback/third";
import { EXPLANATIONS4 } from "../../feedback/fourth";
import { EXPLANATIONS5, MESSAGES5 } from "../../feedback/fifth";
import { fifthSpeciesExercise, STARTERS, type Starter } from "../../library/exercises";
import { otherSolutions } from "../solutions";
import { counterpointLine, seeded, settled, solve, withLine } from "../solver";
import { fifthInput } from "./score";
import { fifthRhythm, withRhythm } from "./rhythms";
import { analyse5, parseBars5 } from "./analyse5";
import { DEFAULT_PARAMS5, PROFILES5, params5, type Params5 } from "./params";
import { nearFux, type FuxFixture } from "../../../tests/support/nearFux";

interface Fx5 {
  id: string;
  final: Step;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment?: boolean;
  profile?: string;
  params?: Partial<Params5>;
  expect?: { rule: string; severity: string; bar: number }[];
  deferred?: string[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/fifth-species.json", "utf8")) as { fixtures: Fx5[] }
).fixtures;

const line = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t === "_" || t === "?" ? null : parsePitch(t)));

const run = (fx: Fx5) =>
  analyse5(
    fx.final,
    line(fx.cf),
    parseBars5(fx.cpt),
    fx.cfPosition,
    fx.fragment ?? false,
    params5(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
  );

describe("fifth-species fixtures", () => {
  it("has the 133 fixtures of the contract", () => expect(FIXTURES.length).toBe(133));

  it.each(FIXTURES.map((f) => [f.id, f] as const))("%s", (_id, fx) => {
    const { findings, deferred } = run(fx);
    const key = (r: string, s: string, b: number) => `${r}|${s}|${b}`;
    const got = [...new Set(findings.map((f) => key(f.rule, f.severity, f.bars[0])))].sort();
    const want = [...new Set((fx.expect ?? []).map((e) => key(e.rule, e.severity, e.bar)))].sort();
    expect(got).toEqual(want);
    for (const d of fx.deferred ?? []) expect([...deferred], d).toContain(d);
  });

  it("points every note-level finding at counterpoint notes", () => {
    for (const fx of FIXTURES) {
      for (const f of run(fx).findings) {
        if (/RHYTHM|COUNT|SHARE|AMBITUS|REPEATED|CROSSING/.test(f.rule)) continue;
        expect(f.events.length, `${fx.id} ${f.rule}`).toBeGreaterThan(0);
        for (const e of f.events) {
          expect(e.bar + 1, `${fx.id} ${f.rule}`).toBeGreaterThanOrEqual(f.bars[0] - 1);
          expect(e.bar + 1, `${fx.id} ${f.rule}`).toBeLessThanOrEqual(f.bars[1] + 1);
        }
      }
    }
  });
});

interface Case {
  final: string;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment: boolean;
  profile: string;
  params: Record<string, unknown>;
}

const PY_PRELUDE = [
  "import importlib.util, json, sys",
  "sys.path.insert(0, 'tools')",
  "spec = importlib.util.spec_from_file_location('s5', 'tools/s5_reference.py')",
  "s5 = importlib.util.module_from_spec(spec); spec.loader.exec_module(s5)",
];

/** Runs tools/s5_reference.py on many cases in one Python process. */
function oracle5(cases: Case[]): { keys: string[]; deferred: string[] }[] {
  const script = [
    ...PY_PRELUDE,
    "out = []",
    "for c in json.load(sys.stdin):",
    "    prm = s5.profile_params(c['profile'], {k: (tuple(v) if isinstance(v, list) else v) for k, v in c['params'].items()})",
    "    f, d = s5.analyse5(c['final'], s5.parse_line(c['cf']), s5.parse_bars(c['cpt']), c['cfPosition'], c['fragment'], prm)",
    "    out.append({'keys': sorted(f'{x.rule}|{x.severity}|{x.bars[0]}|{x.bars[-1]}' for x in f), 'deferred': sorted(d)})",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as { keys: string[]; deferred: string[] }[];
}

describe("fifth-species parameters", () => {
  it("match the reference checker's defaults and profiles", () => {
    const script = [
      ...PY_PRELUDE,
      "from dataclasses import fields",
      "d = {f.name: getattr(s5.Params5(), f.name) for f in fields(s5.Params5)}",
      "print(json.dumps({'defaults': d, 'profiles': s5.PROFILES5}))",
    ].join("\n");
    const py = JSON.parse(execFileSync("python3", ["-I", "-c", script], { encoding: "utf8" })) as {
      defaults: Record<string, unknown>;
      profiles: Record<string, Record<string, unknown>>;
    };
    expect(DEFAULT_PARAMS5 as unknown as Record<string, unknown>).toEqual(py.defaults);
    expect(PROFILES5 as unknown as Record<string, unknown>).toEqual(py.profiles);
  });
});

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
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] as T,
    chance: (p: number) => next() < p,
  };
}

/** Bar rhythms: valid ones mostly, and a few that break a rule. */
const SHAPES: readonly (readonly string[])[] = [
  ["2", "2"],
  ["2", "2"],
  ["4", "4", "2"],
  ["2", "4", "4"],
  ["4", "4", "4", "4"],
  ["2.", "4"],
  ["4", "8", "8", "2"],
  ["2", "4", "8", "8"],
  ["4", "8", "8", "4", "4"],
  ["4", "8", "8", "4", "8", "8"],
  ["1"],
  ["4", "2", "4"],
  ["8", "8", "4", "2"],
  ["4.", "8", "2"],
  ["2", "4"],
];

export function randomCases5(seed: number, count: number): Case[] {
  const r = rng(seed);
  const FINALS = ["D", "E", "F", "G", "A", "C"] as const;
  const cases: Case[] = [];
  for (let c = 0; c < count; c++) {
    const final = r.pick(FINALS);
    const n = r.int(3, 10);
    const cf: Pitch[] = [pitch(final, 0, 4)];
    for (let i = 1; i < n; i++)
      cf.push(stepBy(cf[i - 1] as Pitch, r.chance(0.7) ? r.pick([-1, 1]) : r.pick([-3, -2, 2, 3])));
    const cfPosition = r.pick(["lower", "upper"] as const);
    const fragment = r.chance(0.2);
    let cur = pitch(r.pick(STEPS), 0, cfPosition === "lower" ? 4 : 3);
    const nextPitch = () => {
      cur = stepBy(cur, r.chance(0.75) ? r.pick([-1, 1]) : r.pick([-4, -3, -2, 0, 2, 3, 4]));
      let p = cur;
      if (r.chance(0.04)) p = pitch(p.step, r.pick([-1, 1] as const), p.octave);
      return r.chance(0.03) ? "_" : pitchName(p);
    };
    const bars: string[] = [];
    let prevEndsHalf = false;
    for (let i = 0; i < n; i++) {
      if (i === n - 1 && !fragment && r.chance(0.95)) {
        bars.push(`${r.chance(0.05) ? "~" : nextPitch()}/1`);
        continue;
      }
      const shape = r.pick(SHAPES);
      const toks = shape.map((d, k) => {
        if (k === 0 && i === 0 && r.chance(0.6)) return `r/${d}`;
        if (k === 0 && prevEndsHalf && r.chance(0.6)) return `~/${d}`;
        if (r.chance(0.01)) return `~/${d}`;
        if (r.chance(0.01)) return `r/${d}`;
        return `${nextPitch()}/${d}`;
      });
      prevEndsHalf = shape[shape.length - 1] === "2" && shape.length > 1;
      bars.push(toks.join(" "));
    }
    const profile = r.pick([
      "strict-fux-2v",
      "fux-literal",
      "renaissance-vocal",
      "salzer-schachter",
      "prout",
    ]);
    const params: Record<string, unknown> = {};
    if (r.chance(0.1)) params.consecutive_perfect_contrary = "warning";
    if (r.chance(0.1)) params.dissonant_neighbour = r.pick(["none", "lower"]);
    if (r.chance(0.1)) params.uniform_max = r.pick([0, 12, 16]);
    cases.push({
      final,
      cf: cf.map(pitchName).join(" "),
      cpt: bars.join(" | "),
      cfPosition,
      fragment,
      profile,
      params,
    });
  }
  return cases;
}

describe("fifth species against the reference checker", () => {
  it("agrees on 1,500 random lines", () => {
    const cases = randomCases5(5005, 1500);
    const theirs = oracle5(cases);
    const rules = new Set(theirs.flatMap((t) => t.keys.map((k) => k.split("|")[0])));
    for (const id of [
      "CP5.RHYTHM.VALUE",
      "CP5.RHYTHM.BAR",
      "CP5.RHYTHM.PLACE",
      "CP5.RHYTHM.REST",
      "CP5.RHYTHM.LAST_BAR",
      "CP5.RHYTHM.WHOLE",
      "CP5.RHYTHM.SHORT_LONG",
      "CP5.RHYTHM.UNIFORM",
      "CP5.RHYTHM.REPEAT",
      "CP5.TIE.VALUE",
      "CP5.EIGHTH.COUNT",
      "CP5.EIGHTH.MOTION",
      "CP5.SUSP.RESOLUTION",
      "CP5.SUSP.DECORATION",
      "CP5.SUSP.EARLY_RESOLUTION",
      "CP4.SUSP.KIND",
      "CP5.VERT.DOWNBEAT_DISSONANCE",
      "CP5.VERT.WEAK_DISSONANCE",
      "CP5.VERT.THIRD_QUARTER",
      "CP5.VERT.UNISON",
      "CP5.PERFECT.ACCENTED",
      "CP3.PERFECT.NEAR",
      "CP5.MEL.REPEAT",
      "CP5.MEL.LEAP_FROM_QUARTER",
      "CP5.CAD.SUSPENSION",
      "CP5.OPEN.INTERVAL",
      "CP1.PERFECT.SIMILAR",
    ])
      expect(rules, id).toContain(id);
    cases.forEach((c, i) => {
      const { findings, deferred } = analyse5(
        c.final as Step,
        line(c.cf),
        parseBars5(c.cpt),
        c.cfPosition,
        c.fragment,
        params5(c.profile, c.params as Partial<Params5>),
      );
      const mine = findings.map((x) => `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort();
      const label = `${c.final} | ${c.cf} | ${c.cpt} | ${c.cfPosition} ${c.profile} ${JSON.stringify(c.params)}${c.fragment ? " fragment" : ""}`;
      expect(mine, label).toEqual(theirs[i]?.keys);
      expect([...deferred].sort(), label).toEqual(theirs[i]?.deferred);
    });
  });
});

const scoreOf = (fx: Fx5) =>
  fifthFixtureToScore({
    id: fx.id,
    final: fx.final,
    cf: fx.cf,
    cpt: fx.cpt,
    cfPosition: fx.cfPosition,
    ...(fx.fragment ? { fragment: true } : {}),
    ...(fx.profile ? { profile: fx.profile } : {}),
  } as Parameters<typeof fifthFixtureToScore>[0]);

describe("fifth species on the score model", () => {
  const held = FIXTURES.filter((f) => !f.params && scoreOf(f));
  it("holds nearly every fixture", () => expect(held.length).toBeGreaterThan(70));

  it.each(held.map((f) => [f.id, f] as const))(
    "%s: the engine reports the fixture's findings, each pointing at notes",
    (_id, fx) => {
      const score = scoreOf(fx);
      if (!score) throw new Error("not held");
      expect(checkInvariants(score)).toEqual([]);
      const r = analyse(score, { profile: resolveProfile(score.profile) });
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((f) => `${f.ruleId}|${f.severity}|${f.bars[0]}`))];
      const want = (fx.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.bar}`);
      expect(got.sort()).toEqual([...new Set(want)].sort());
      expect(r.deferred.map((d) => d.ruleId).sort()).toEqual(
        expect.arrayContaining([...(fx.deferred ?? [])].sort()),
      );
      const ids = new Set(score.voices.flatMap((v) => v.events.map((e) => e.id)));
      for (const f of r.findings) {
        for (const n of f.span.notes) expect(ids).toContain(n.eventId);
        if (!/RHYTHM|COUNT|SHARE|AMBITUS|REPEATED|CROSSING|SUSPENDED|CAD.SUSPENSION/.test(f.ruleId))
          expect(f.span.notes.length, f.ruleId).toBeGreaterThan(0);
      }
    },
  );

  it("leaves a profile without fifth-species settings unsupported", () => {
    const score = scoreOf(FIXTURES[0] as Fx5);
    if (!score) throw new Error("not held");
    const r = analyse({ ...score, profile: { id: "kennan-tonal-1to1", version: "1.0.0" } });
    expect(r.unsupported).toMatch(/fifth-species/);
  });
});

describe("fifth-species feedback", () => {
  const emitted = [
    ...new Set(
      [
        ...readFileSync("src/counterpoint/fifth/analyse5.ts", "utf8").matchAll(
          /"((?:CP1|CP3|CP4|CP5|MEL)\.[A-Z_.]+)"/g,
        ),
        ...readFileSync("src/counterpoint/second/analyse2.ts", "utf8").matchAll(
          /"(MEL\.[A-Z_.]+)"/g,
        ),
      ].map((m) => m[1] as string),
    ),
  ];

  it("explains every rule the analysis can report", () => {
    expect(emitted.length).toBeGreaterThan(50);
    for (const id of emitted) {
      expect(MESSAGES5[id], id).toBeDefined();
      const ex = EXPLANATIONS[id] ?? EXPLANATIONS5[id] ?? EXPLANATIONS4[id] ?? EXPLANATIONS3[id];
      expect(ex?.sources.length, id).toBeGreaterThan(0);
    }
    for (const id of Object.keys(EXPLANATIONS5)) expect(id.startsWith("CP5.")).toBe(true);
  });

  it.each(FIXTURES.filter((f) => scoreOf(f)).map((f) => [f.id, f] as const))(
    "%s: every message names real notes and reads naturally",
    (_id, fx) => {
      const score = scoreOf(fx);
      if (!score) throw new Error("not held");
      const r = run(fx);
      const cpt = score.voices.find((v) => v.role === "counterpoint");
      const findings = fx.params
        ? r.findings.map((f) => ({
            id: f.rule,
            ruleId: f.rule,
            severity: f.severity,
            bars: f.bars,
            span: {
              notes: f.events.flatMap((e) => {
                const ev = cpt?.events.find(
                  (x) =>
                    Math.floor(x.onset.n / x.onset.d) === e.bar &&
                    Math.round(((x.onset.n % x.onset.d) / x.onset.d) * 8) === e.pos,
                );
                return ev && cpt ? [{ voiceId: cpt.id, eventId: ev.id }] : [];
              }),
            },
            message: { key: f.rule, args: { detail: f.detail } },
          }))
        : analyse(score).findings;
      for (const f of findings) {
        const { title, text } = explain(score, f as Finding);
        expect(title, f.id).not.toBe(f.ruleId);
        expect(text, f.id).not.toMatch(
          /undefined|NaN|this note|\binterval\b(?! before)|\b[aA] [aeio]|half of the (bar|second)/,
        );
        expect(text.length, f.id).toBeGreaterThan(20);
      }
    },
  );

  it("prints a sample of messages", () => {
    const out: string[] = [];
    for (const fx of FIXTURES.filter((f) => !f.params)) {
      const score = scoreOf(fx);
      if (!score) continue;
      for (const f of analyse(score).findings)
        out.push(`${fx.id} ${f.ruleId}: ${explain(score, f).text}`);
    }
    if (process.env.PRINT5) writeFileSync(process.env.PRINT5, out.join("\n"));
    expect(out.length).toBeGreaterThan(40);
  });
});

describe("fifth-species solver", () => {
  const RANK = ["error", "warning", "suggestion", "info"];

  it("prunes no prefix whose line could still be valid", () => {
    // a settled finding in a prefix must leave a finding at least as severe in the whole line
    const lines = [
      ...FIXTURES.filter((f) => !f.params),
      ...randomCases5(77, 600)
        .filter((c) => Object.keys(c.params).length === 0)
        .map((c, i) => ({ ...c, id: `r${i}` }) as unknown as Fx5),
    ];
    const bad: string[] = [];
    for (const fx of lines) {
      const score = scoreOf(fx);
      if (!score) continue;
      const profile = resolveProfile(score.profile);
      const line = counterpointLine(score);
      const worst = Math.min(
        9,
        ...analyse(score, { profile }).findings.map((f) => RANK.indexOf(f.severity)),
      );
      for (let k = 0; k < line.length && line[k] !== null; k++) {
        const trial = line.map((p, i) => (i <= k ? p : null));
        for (const f of analyse(withLine(score, trial), { profile }).findings)
          if (settled(score, f, k + 1) && worst > RANK.indexOf(f.severity))
            bad.push(`${fx.id} after ${k + 1} notes: ${f.ruleId} ${f.bars.join("-")}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("completes a clean line it is given most of", () => {
    for (const id of ["O5-01", "O5-02"]) {
      const fx = FIXTURES.find((f) => f.id === id) as Fx5;
      const score = scoreOf(fx);
      if (!score) throw new Error("not held");
      const n = counterpointLine(score).length;
      const r = solve({ score, keep: counterpointLine(score).map((_, i) => i < n - 6) });
      expect(r.outcome, id).toBe("solved");
    }
  });

  it("finds other answers, each with its own rhythm and free of errors", () => {
    const ex = fifthSpeciesExercise(STARTERS[0] as Starter, "above");
    const sols = otherSolutions(ex, { count: 3, tries: 8 });
    expect(sols.length).toBeGreaterThanOrEqual(3);
    const rhythms = new Set<string>();
    for (const s of sols) {
      if (!s.score) throw new Error("no score");
      expect(checkInvariants(s.score)).toEqual([]);
      const a = analyse(s.score);
      expect(a.findings.filter((f) => f.severity === "error")).toEqual([]);
      expect(s.bars?.length).toBe(s.line.length);
      const read = fifthInput(s.score);
      if (!read.ok) throw new Error(read.problem);
      expect(read.input.bars[0]?.[0]).toBe("r/2");
      expect(read.input.bars[read.input.bars.length - 1]).toEqual([
        `${pitchName(s.line[s.line.length - 1] as Pitch)}/1`,
      ]);
      rhythms.add(read.input.bars.map((b) => b.map((t) => t.split("/")[1]).join(" ")).join("|"));
    }
    expect(rhythms.size).toBeGreaterThan(1);
  }, 60_000);

  it("builds rhythms that follow the rules of rhythm", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const ex = fifthSpeciesExercise(STARTERS[seed % STARTERS.length] as Starter, "above");
      const ci = ex.voices.findIndex((v) => v.role === "counterpoint");
      const bars = ex.voices[1 - ci]?.events.length ?? 0;
      const rhythm = fifthRhythm(bars, seeded(seed));
      expect(rhythm.length).toBe(bars);
      const blank = withRhythm(ex, ci, rhythm);
      expect(checkInvariants(blank)).toEqual([]);
      const ids = analyse(blank).findings.map((f) => f.ruleId);
      for (const id of ids)
        expect(id.startsWith("CP5.RHYTHM") || id.startsWith("CP5.TIE")).toBe(false);
    }
  });
});

// Reliability pass (2026-12-08): Fux's own figures with notes moved, emptied or cut off, as a
// student's work on the same exercise would be. Both checkers must agree on each; and a figure
// only partly entered must raise no error that the whole figure does not.
describe("fifth species near Fux's own figures", () => {
  const figures = FIXTURES.filter((f) => f.id.startsWith("X-FUX")) as unknown as FuxFixture[];
  const cases = nearFux(figures, 2005, 30);
  const mine = (c: (typeof cases)[number]) =>
    analyse5(
      c.final as Step,
      line(c.cf),
      parseBars5(c.cpt),
      c.cfPosition,
      c.fragment,
      params5(c.profile, c.params as Partial<Params5>),
    );
  const key = (x: { rule: string; severity: string; bars: readonly number[] }) =>
    `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[x.bars.length - 1]}`;

  it("agrees with the reference checker", () => {
    expect(cases.length).toBeGreaterThan(100);
    const theirs = oracle5(cases);
    cases.forEach((c, i) => {
      const { findings, deferred } = mine(c);
      const label = `${c.final} | ${c.cf} | ${c.cpt} | ${c.cfPosition} ${c.profile}`;
      expect(findings.map(key).sort(), label).toEqual(theirs[i]?.keys);
      expect([...deferred].sort(), label).toEqual(theirs[i]?.deferred);
    });
  });

  it("raises no error on a figure partly entered that the whole figure does not raise", () => {
    const whole = new Map(
      figures.map((f) => [
        f.id,
        new Set(
          mine({ ...f, fragment: false, profile: f.profile ?? "strict-fux-2v", params: {} })
            .findings.filter((x) => x.severity === "error")
            .map((x) => x.rule),
        ),
      ]),
    );
    for (const c of cases) {
      // only the variants that move no note: every written note is Fux's
      const fig = figures.find(
        (f) =>
          f.cf === c.cf && (f.profile ?? "strict-fux-2v") === c.profile && sameNotes(f.cpt, c.cpt),
      );
      if (!fig) continue;
      const allowed = whole.get(fig.id) ?? new Set();
      const extra = mine(c)
        .findings.filter((x) => x.severity === "error" && !allowed.has(x.rule))
        .map(key);
      expect(extra, `${fig.id} ${c.cpt}`).toEqual([]);
    }
  });
});

/** Is every pitch written in `part` the one in Fux's line at the same place? */
function sameNotes(fux: string, part: string): boolean {
  const a = fux.split(/\s+/);
  const b = part.split(/\s+/);
  if (a.length !== b.length) return false;
  let held = "";
  return a.every((t, k) => {
    const x = t.split("/")[0] as string;
    if (x !== "~" && x !== "|") held = x;
    const y = (b[k] as string).split("/")[0] as string;
    return y === "_" || y === x || (x === "~" && y === held) || t === b[k];
  });
}
