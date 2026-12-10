// Second species: the engine reproduces every fixture of the shared contract
// (fixtures/second-species.json; rulebook-second-species.md §6), as tools/ss_reference.py does.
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
import { analyse } from "../analysis";
import { EXPLANATIONS, explain } from "../../feedback/explanations";
import { EXPLANATIONS2, MESSAGES2 } from "../../feedback/second";
import { resolveProfile } from "../profiles";
import { secondFixtureToScore } from "../../model/fixtureLoader";
import { analyse2, parseBars } from "./analyse2";
import { params2, type Params2 } from "./params";
import { nearFux, type FuxFixture } from "../../../tests/support/nearFux";

interface Fx2 {
  id: string;
  final: Step;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment?: boolean;
  profile?: string;
  params?: Partial<Params2>;
  /** Ternary 3:1 (rulebook §8) when [3, 1]. */
  ratio?: [number, number];
  expect?: { rule: string; severity: string; bar: number }[];
  deferred?: string[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/second-species.json", "utf8")) as { fixtures: Fx2[] }
).fixtures;

const line = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t === "_" || t === "?" ? null : parsePitch(t)));

describe("second-species fixtures", () => {
  it("has the 120 fixtures of the contract", () => expect(FIXTURES.length).toBe(120));

  it.each(FIXTURES.map((f) => [f.id, f] as const))("%s", (_id, fx) => {
    const { findings, deferred } = analyse2(
      fx.final,
      line(fx.cf),
      parseBars(fx.cpt),
      fx.cfPosition,
      fx.fragment ?? false,
      params2(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
      fx.ratio?.[0] === 3 ? 3 : 2,
    );
    const key = (r: string, s: string, b: number) => `${r}|${s}|${b}`;
    const got = [...new Set(findings.map((f) => key(f.rule, f.severity, f.bars[0])))].sort();
    const want = [...new Set((fx.expect ?? []).map((e) => key(e.rule, e.severity, e.bar)))].sort();
    expect(got).toEqual(want);
    for (const d of fx.deferred ?? []) expect([...deferred], d).toContain(d);
  });
});

/** Runs tools/ss_reference.py on many cases in one Python process. */
function oracle2(
  cases: {
    final: string;
    cf: string;
    cpt: string;
    cfPosition: string;
    fragment: boolean;
    profile: string;
    params: Record<string, unknown>;
    beats?: 2 | 3;
  }[],
): { keys: string[]; deferred: string[] }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('ss', 'tools/ss_reference.py')",
    "ss = importlib.util.module_from_spec(spec); spec.loader.exec_module(ss)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    prm = ss.profile_params(c['profile'], {k: (tuple(v) if isinstance(v, list) else v) for k, v in c['params'].items()})",
    "    f, d = ss.analyse2(c['final'], ss.parse_line(c['cf']), ss.parse_bars(c['cpt']), c['cfPosition'], c['fragment'], prm, c.get('beats', 2))",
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

describe("second species on the score model", () => {
  it.each(FIXTURES.filter((f) => !f.params).map((f) => [f.id, f] as const))(
    "%s: the engine reports the fixture's findings, each pointing at notes",
    (_id, fx) => {
      const score = secondFixtureToScore({ ...fx, description: fx.id });
      const r = analyse(score, { profile: resolveProfile(score.profile) });
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((f) => `${f.ruleId}|${f.severity}|${f.bars[0]}`))];
      const want = (fx.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.bar}`);
      expect(got.sort()).toEqual([...new Set(want)].sort());
      const ids = new Set(score.voices.flatMap((v) => v.events.map((e) => e.id)));
      for (const f of r.findings) {
        for (const n of f.span.notes) expect(ids).toContain(n.eventId);
        if (
          !f.ruleId.startsWith("CP2.RHYTHM") &&
          !/SHARE|AMBITUS|REPEATED|COUNT|CROSSING/.test(f.ruleId)
        )
          expect(f.span.notes.length, f.ruleId).toBeGreaterThan(0);
      }
    },
  );

  it("leaves a profile without second-species settings unsupported", () => {
    const fx = FIXTURES[0] as Fx2;
    const score = secondFixtureToScore({ ...fx, description: fx.id });
    const r = analyse({ ...score, profile: { id: "kennan-tonal-1to1", version: "1.0.0" } });
    expect(r.unsupported).toMatch(/second-species/);
  });
});

describe("second species against the reference checker", () => {
  it("reports the same findings and deferred rules on 900 random inputs (2:1 and 3:1)", () => {
    const r = rng(2026);
    const FINALS = ["D", "E", "F", "G", "A", "C"] as const;
    const walk = (start: Pitch, n: number, accidentals: boolean): Pitch[] => {
      const out = [start];
      for (let i = 1; i < n; i++) {
        const prev = out[i - 1] as Pitch;
        const move = r.chance(0.65) ? r.pick([-1, 1]) : r.pick([-5, -4, -3, -2, 0, 2, 3, 4, 5, 7]);
        let p = stepBy(pitch(prev.step, 0, prev.octave), move);
        if (accidentals && r.chance(0.08)) p = pitch(p.step, r.pick([-1, 1] as const), p.octave);
        out.push(p);
      }
      return out;
    };
    const cases = [];
    for (let c = 0; c < 900; c++) {
      const beats: 2 | 3 = c < 600 ? 2 : 3;
      const final = r.pick(FINALS);
      const n = r.int(4, 12);
      const cf = walk(pitch(final, 0, 4), n, false);
      const cfPosition = r.pick(["lower", "upper"] as const);
      const fragment = r.chance(0.2);
      const line = walk(pitch(r.pick(STEPS), 0, cfPosition === "lower" ? 4 : 3), beats * n, true);
      const bars: string[] = [];
      for (let i = 0; i < n; i++) {
        const tok = (k: number) => (r.chance(0.04) ? "_" : pitchName(line[k] as Pitch));
        if ((i === n - 1 && !fragment && r.chance(0.95)) || r.chance(0.07))
          bars.push(tok(beats * i));
        else {
          const first = i === 0 && r.chance(0.4) ? "r" : r.chance(0.01) ? "r" : tok(beats * i);
          const rest = Array.from(
            { length: beats - (beats === 3 && r.chance(0.03) ? 2 : 1) },
            (_, k) => tok(beats * i + k + 1),
          );
          bars.push([first, ...rest].join(" "));
        }
      }
      const profile = r.pick([
        "strict-fux-2v",
        "fux-literal",
        "renaissance-vocal",
        "salzer-schachter",
        "prout",
      ]);
      const params: Record<string, unknown> = r.chance(0.2)
        ? { afterbeat_perfects: "warning", consecutive_perfect_contrary: "warning" }
        : {};
      if (beats === 3 && r.chance(0.3)) params.ternary_dissonant_beats = [2, 3];
      cases.push({
        final,
        cf: cf.map(pitchName).join(" "),
        cpt: bars.join(" | "),
        cfPosition,
        fragment,
        profile,
        params,
        beats,
      });
    }
    const theirs = oracle2(cases);
    // the inputs reach most rules, so agreement means something
    const rules = new Set(theirs.flatMap((t) => t.keys.map((k) => k.split("|")[0])));
    for (const id of [
      "CP2.VERT.WEAK_DISSONANCE",
      "CP2.PERFECT.ACCENTED",
      "CP2.PERFECT.ACCENTED_DIRECT",
      "CP2.UNISON.WEAK_EXIT",
      "CP2.MEL.REPEAT",
      "CP2.RHYTHM.REST",
      "CP2.CAD.PENULT_FIFTH",
      "CP2.TERNARY.DISSONANT_BEAT",
      "CP1.PERFECT.SIMILAR",
      "MEL.LEAP.RECOVERY",
    ])
      expect(rules, id).toContain(id);
    cases.forEach((c, i) => {
      const { findings, deferred } = analyse2(
        c.final,
        line(c.cf),
        parseBars(c.cpt),
        c.cfPosition,
        c.fragment,
        params2(c.profile, c.params as Partial<Params2>),
        c.beats,
      );
      const mine = findings.map((x) => `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort();
      const label = `${c.final} | ${c.cf} | ${c.cpt} | ${c.cfPosition} ${c.profile}`;
      expect(mine, label).toEqual(theirs[i]?.keys);
      expect([...deferred].sort(), label).toEqual(theirs[i]?.deferred);
    });
  });
});

describe("second-species feedback", () => {
  const emitted = [
    ...new Set(
      [
        ...readFileSync("src/counterpoint/second/analyse2.ts", "utf8").matchAll(
          /"((?:CP1|CP2|MEL)\.[A-Z_.]+)"/g,
        ),
      ].map((m) => m[1] as string),
    ),
  ];

  it("explains every rule the analysis can report", () => {
    expect(emitted.length).toBeGreaterThan(40);
    for (const id of emitted) {
      expect(MESSAGES2[id], id).toBeDefined();
      const ex = EXPLANATIONS[id] ?? EXPLANATIONS2[id];
      expect(ex?.sources.length, id).toBeGreaterThan(0);
    }
    for (const id of Object.keys(EXPLANATIONS2)) expect(id.startsWith("CP2.")).toBe(true);
  });

  it.each(FIXTURES.filter((f) => !f.params).map((f) => [f.id, f] as const))(
    "%s: every message names real notes and reads naturally",
    (_id, fx) => {
      const score = secondFixtureToScore({ ...fx, description: fx.id });
      for (const f of analyse(score).findings) {
        const { title, text } = explain(score, f);
        expect(title, f.id).not.toBe(f.ruleId);
        expect(text, f.id).not.toMatch(
          /undefined|NaN|this note|\binterval\b(?! before)|\b[aA] [aeio]/,
        );
        expect(text.length, f.id).toBeGreaterThan(20);
      }
    },
  );
});

// Reliability pass (2026-12-08): Fux's own figures with notes moved, emptied or cut off, as a
// student's work on the same exercise would be. Both checkers must agree on each; and a figure
// only partly entered must raise no error that the whole figure does not.
describe("second species near Fux's own figures", () => {
  // 2:1 figures only: Fig.46's 3:1 fragments are covered by the random 3:1 cases above
  const figures = FIXTURES.filter(
    (f) => f.id.startsWith("X-FUX") && !("ratio" in f),
  ) as unknown as FuxFixture[];
  const cases = nearFux(figures, 2002, 30);
  const mine = (c: (typeof cases)[number]) =>
    analyse2(
      c.final as Step,
      line(c.cf),
      parseBars(c.cpt),
      c.cfPosition,
      c.fragment,
      params2(c.profile, c.params as Partial<Params2>),
    );
  const key = (x: { rule: string; severity: string; bars: readonly number[] }) =>
    `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[x.bars.length - 1]}`;

  it("agrees with the reference checker", () => {
    expect(cases.length).toBeGreaterThan(100);
    const theirs = oracle2(cases);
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
