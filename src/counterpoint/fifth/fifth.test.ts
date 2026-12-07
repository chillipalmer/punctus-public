// Fifth species: the engine reproduces every fixture of the shared contract
// (fixtures/fifth-species.json; rulebook-fifth-species.md §6), as tools/s5_reference.py does,
// and agrees with the reference checker on random inputs.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
import { analyse5, parseBars5 } from "./analyse5";
import { DEFAULT_PARAMS5, PROFILES5, params5, type Params5 } from "./params";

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
  it("has the 85 fixtures of the contract", () => expect(FIXTURES.length).toBe(85));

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
    const profile = r.pick(["strict-fux-2v", "fux-literal", "renaissance-vocal"]);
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
