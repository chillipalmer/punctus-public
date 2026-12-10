// Fourth species: the engine reproduces every fixture of the shared contract
// (fixtures/fourth-species.json; rulebook-fourth-species.md §6), as tools/s4_reference.py does,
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
import { analyse } from "../analysis";
import { resolveProfile } from "../profiles";
import type { Finding } from "../types";
import { checkInvariants } from "../../model/invariants";
import { fourthFixtureToScore } from "../../model/fixtureLoader";
import { EXPLANATIONS, explain } from "../../feedback/explanations";
import { EXPLANATIONS4, MESSAGES4 } from "../../feedback/fourth";
import { fourthSpeciesExercise, STARTERS, type Starter } from "../../library/exercises";
import {
  candidatePitches,
  counterpointLine,
  solve,
  tiedDomains,
  tiePositions,
  withLine,
} from "../solver";
import { otherSolutions } from "../solutions";
import { analyse4, parseBars, suspForm } from "./analyse4";
import { params4, type Params4 } from "./params";
import { nearFux, type FuxFixture } from "../../../tests/support/nearFux";

interface Fx4 {
  id: string;
  final: Step;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment?: boolean;
  profile?: string;
  params?: Partial<Params4>;
  expect?: { rule: string; severity: string; bar: number }[];
  deferred?: string[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/fourth-species.json", "utf8")) as { fixtures: Fx4[] }
).fixtures;

const line = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t === "_" || t === "?" ? null : parsePitch(t)));

const run = (fx: Fx4) =>
  analyse4(
    fx.final,
    line(fx.cf),
    parseBars(fx.cpt),
    fx.cfPosition,
    fx.fragment ?? false,
    params4(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
  );

describe("fourth-species fixtures", () => {
  it("has the 100 fixtures of the contract", () => expect(FIXTURES.length).toBe(100));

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
        if (/RHYTHM|SHARE|AMBITUS|REPEATED|COUNT|CROSSING/.test(f.rule)) continue;
        expect(f.events.length, `${fx.id} ${f.rule}`).toBeGreaterThan(0);
        for (const e of f.events) {
          expect(e.bar + 1, `${fx.id} ${f.rule}`).toBeGreaterThanOrEqual(f.bars[0] - 1);
          expect(e.bar + 1, `${fx.id} ${f.rule}`).toBeLessThanOrEqual(f.bars[1] + 1);
        }
      }
    }
  });

  it("names the suspension forms by the voice that holds the suspension", () => {
    const p = parsePitch;
    expect(suspForm(p("D5"), p("E4"))).toBe("7-6");
    expect(suspForm(p("A5"), p("E4"))).toBe("4-3");
    expect(suspForm(p("F5"), p("E4"))).toBe("9-8");
    expect(suspForm(p("E4"), p("D4"))).toBe("2-1");
    expect(suspForm(p("D4"), p("E4"))).toBe("2-3");
    expect(suspForm(p("G3"), p("A4"))).toBe("9-10");
    expect(suspForm(p("E4"), p("A4"))).toBe("4-5");
    expect(suspForm(p("B3"), p("A4"))).toBe("7-8");
    expect(suspForm(p("B3"), p("F4"))).toBe("5-6");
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

/** Runs tools/s4_reference.py on many cases in one Python process. */
function oracle4(cases: Case[]): { keys: string[]; deferred: string[] }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('s4', 'tools/s4_reference.py')",
    "s4 = importlib.util.module_from_spec(spec); spec.loader.exec_module(s4)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    prm = s4.profile_params(c['profile'], {k: (tuple(v) if isinstance(v, list) else v) for k, v in c['params'].items()})",
    "    f, d = s4.analyse4(c['final'], s4.parse_line(c['cf']), s4.parse_bars(c['cpt']), c['cfPosition'], c['fragment'], prm)",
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

export function randomCases4(seed: number, count: number): Case[] {
  const r = rng(seed);
  const FINALS = ["D", "E", "F", "G", "A", "C"] as const;
  const walk = (start: Pitch, n: number, accidentals: boolean, steps: number): Pitch[] => {
    const out = [start];
    for (let i = 1; i < n; i++) {
      const prev = out[i - 1] as Pitch;
      const move = r.chance(steps) ? r.pick([-1, 1]) : r.pick([-4, -3, -2, 0, 2, 3, 4, 5, 7]);
      let p = stepBy(pitch(prev.step, 0, prev.octave), move);
      if (accidentals && r.chance(0.05)) p = pitch(p.step, r.pick([-1, 1] as const), p.octave);
      out.push(p);
    }
    return out;
  };
  const cases: Case[] = [];
  for (let c = 0; c < count; c++) {
    const final = r.pick(FINALS);
    const n = r.int(3, 11);
    // a few cases are a chain of 7-6 suspensions over a falling cantus, so CP4.SUSP.CHAIN is reached
    const chain = r.chance(0.08);
    const cf = chain
      ? Array.from({ length: n }, (_, i) => stepBy(pitch(final, 0, 4), -i))
      : walk(pitch(final, 0, 4), n, false, 0.6);
    const cfPosition = chain ? "lower" : r.pick(["lower", "upper"] as const);
    const fragment = r.chance(0.2);
    // the struck notes; most bars tie the previous note over, as a fourth-species line does
    const notes = chain
      ? cf.flatMap((p) => [stepBy(p, 6), stepBy(p, 5)])
      : walk(pitch(r.pick(STEPS), 0, cfPosition === "lower" ? 4 : 3), 2 * n, true, 0.7);
    const tok = (k: number) => (r.chance(0.03) ? "_" : pitchName(notes[k] as Pitch));
    const bars: string[] = [];
    for (let i = 0; i < n; i++) {
      const second = tok(2 * i + 1);
      if (i === n - 1 && !fragment && r.chance(0.95)) bars.push(r.chance(0.05) ? "~" : tok(2 * i));
      else if (i === n - 2 && r.chance(0.1)) bars.push(r.chance(0.5) ? tok(2 * i) : "~");
      else if (i === 0)
        bars.push(`${r.chance(0.8) ? "r" : r.chance(0.9) ? tok(0) : "~"} ${second}`);
      else if (r.chance(0.02)) bars.push(`r ${second}`);
      else if (r.chance(0.01)) bars.push(`${tok(2 * i)} ${second} ${tok(2 * i)}`);
      else bars.push(`${r.chance(0.75) ? "~" : tok(2 * i)} ${r.chance(0.02) ? "~" : second}`);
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
    if (r.chance(0.1)) params.weak_perfect_run = r.pick([0, 2, 3]);
    if (r.chance(0.1)) params.susp_altered = "suggestion";
    if (r.chance(0.1)) params.susp_chain_max = r.pick([1, 2]);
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

describe("fourth species against the reference checker", () => {
  it("reports the same findings and deferred rules on 1,000 random inputs", () => {
    const cases = randomCases4(2029, 1000);
    const theirs = oracle4(cases);
    // the inputs reach most rules, so agreement means something
    const rules = new Set(theirs.flatMap((t) => t.keys.map((k) => k.split("|")[0])));
    for (const id of [
      "CP4.SUSP.UNPREPARED",
      "CP4.SUSP.RESOLUTION",
      "CP4.SUSP.KIND",
      "CP4.SUSP.ALTERED",
      "CP4.SUSP.CHAIN",
      "CP4.VERT.WEAK_DISSONANCE",
      "CP4.VERT.UNISON_STRUCK",
      "CP4.PERFECT.SUSPENDED",
      "CP4.PERFECT.WEAK_RUN",
      "CP4.SYNC.BROKEN_RUN",
      "CP4.SYNC.SHARE",
      "CP4.SYNC.CONSONANT_SHARE",
      "CP4.CAD.SUSPENSION",
      "CP4.MEL.REPEAT",
      "CP4.RHYTHM.REST",
      "CP4.RHYTHM.BAR",
      "CP4.RHYTHM.OPEN_REST",
      "CP4.RHYTHM.LAST_BAR",
      "CP4.OPEN.INTERVAL",
      "CP1.PERFECT.SIMILAR",
      "CP1.CROSS_RELATION.CHROMATIC",
    ])
      expect(rules, id).toContain(id);
    cases.forEach((c, i) => {
      const { findings, deferred } = analyse4(
        c.final as Step,
        line(c.cf),
        parseBars(c.cpt),
        c.cfPosition,
        c.fragment,
        params4(c.profile, c.params as Partial<Params4>),
      );
      const mine = findings.map((x) => `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort();
      const label = `${c.final} | ${c.cf} | ${c.cpt} | ${c.cfPosition} ${c.profile} ${JSON.stringify(c.params)}${c.fragment ? " fragment" : ""}`;
      expect(mine, label).toEqual(theirs[i]?.keys);
      expect([...deferred].sort(), label).toEqual(theirs[i]?.deferred);
    });
  });
});

const scoreOf = (fx: Fx4) => fourthFixtureToScore({ ...fx, description: fx.id });

describe("fourth species on the score model", () => {
  const held = FIXTURES.filter((f) => !f.params && scoreOf(f));
  it("holds nearly every fixture", () => {
    expect(held.length).toBeGreaterThan(40);
  });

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
        if (
          !f.ruleId.startsWith("CP4.RHYTHM") &&
          !/SHARE|AMBITUS|REPEATED|COUNT|CROSSING|CHAIN|WEAK_RUN|BROKEN_RUN|SUSPENDED|CAD.SUSPENSION/.test(
            f.ruleId,
          )
        )
          expect(f.span.notes.length, f.ruleId).toBeGreaterThan(0);
      }
    },
  );

  it("leaves a profile without fourth-species settings unsupported", () => {
    const score = scoreOf(FIXTURES[0] as Fx4);
    if (!score) throw new Error("not held");
    const r = analyse({ ...score, profile: { id: "kennan-tonal-1to1", version: "1.0.0" } });
    expect(r.unsupported).toMatch(/fourth-species/);
  });
});

describe("fourth-species feedback", () => {
  const emitted = [
    ...new Set(
      [
        ...readFileSync("src/counterpoint/fourth/analyse4.ts", "utf8").matchAll(
          /"((?:CP1|CP4|MEL)\.[A-Z_.]+)"/g,
        ),
        ...readFileSync("src/counterpoint/second/analyse2.ts", "utf8").matchAll(
          /"(MEL\.[A-Z_.]+)"/g,
        ),
      ].map((m) => m[1] as string),
    ),
  ];

  it("explains every rule the analysis can report", () => {
    expect(emitted.length).toBeGreaterThan(40);
    for (const id of emitted) {
      expect(MESSAGES4[id], id).toBeDefined();
      const ex = EXPLANATIONS[id] ?? EXPLANATIONS4[id];
      expect(ex?.sources.length, id).toBeGreaterThan(0);
    }
    for (const id of Object.keys(EXPLANATIONS4)) expect(id.startsWith("CP4.")).toBe(true);
    for (const id of Object.keys(MESSAGES4)) expect(id.startsWith("CP2."), id).toBe(false);
  });

  it.each(FIXTURES.filter((f) => scoreOf(f)).map((f) => [f.id, f] as const))(
    "%s: every message names real notes and reads naturally",
    (_id, fx) => {
      const score = scoreOf(fx);
      if (!score) throw new Error("not held");
      const r = analyse4(
        fx.final,
        line(fx.cf),
        parseBars(fx.cpt),
        fx.cfPosition,
        fx.fragment ?? false,
        params4(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
      );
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
                    Math.round(((x.onset.n % x.onset.d) / x.onset.d) * 2) === e.beat,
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
});

describe("fourth-species solver", () => {
  it(
    "solves every starter above and below with ties and no errors, and offers other solutions",
    { timeout: 120_000 },
    () => {
      for (const s of STARTERS)
        for (const pos of ["above", "below"] as const) {
          const score = fourthSpeciesExercise(s, pos);
          const r = solve({ score, maxNodes: 4_000 });
          expect(r.outcome, `${s.id} ${pos}`).toBe("solved");
          if (r.outcome !== "solved") continue;
          const done = withLine(score, r.solutions[0] as Pitch[]);
          const a = analyse(done);
          expect(
            a.findings.filter((f) => f.severity === "error").map((f) => f.id),
            `${s.id} ${pos}`,
          ).toEqual([]);
          const cpt = done.voices.find((v) => v.role === "counterpoint");
          expect(cpt?.events.some((e) => e.kind === "note" && e.tieToNext)).toBe(true);
          expect(checkInvariants(done)).toEqual([]);
        }
      const score = fourthSpeciesExercise(STARTERS[0] as Starter, "above");
      const others = otherSolutions(score, { count: 3, tries: 6 });
      expect(others.length).toBeGreaterThan(0);
      for (const o of others)
        expect(analyse(withLine(score, o.line)).findings.some((f) => f.severity === "error")).toBe(
          false,
        );
    },
  );
});

describe("fourth-species solver pruning", () => {
  // soundness (exercise-generation.md §2.3): the tied-search pruning may never remove a note of
  // a known valid answer that ties every downbeat
  const valid = FIXTURES.filter(
    (f) =>
      !f.params &&
      !f.fragment &&
      !(f.expect ?? []).some((e) => e.severity === "error") &&
      !f.cpt
        .split("|")
        .slice(1, -1)
        .some((b) => !b.trim().startsWith("~")),
  );
  it("has valid tied answers to test against", () => expect(valid.length).toBeGreaterThan(3));

  it.each(valid.map((f) => [f.id, f] as const))(
    "%s: no note of a valid answer is pruned, and the answer is found again",
    { timeout: 60_000 },
    (_id, f) => {
      const score = scoreOf(f);
      if (!score) throw new Error("not held");
      const line = counterpointLine(score);
      const profile = resolveProfile(score.profile);
      const voice = score.voices.find((v) => v.role === "counterpoint");
      if (!voice) throw new Error("no counterpoint");
      const blank = withLine(
        score,
        line.map(() => null),
      );
      const all = line.map((_, i) => i);
      const doms = tiedDomains(
        blank,
        all,
        candidatePitches(voice.range),
        profile,
        tiePositions(blank),
      );
      for (const [i, dom] of doms)
        expect(dom.map(pitchName), `${f.id} position ${i}`).toContain(pitchName(line[i] as Pitch));
      for (let i = 0; i < line.length; i++) {
        const one = solve({ score, keep: line.map((_, j) => j !== i), maxNodes: 5_000 });
        expect(one.outcome, `${f.id} free ${i}`).toBe("solved");
        const prefix = solve({ score, keep: line.map((_, j) => j < i), maxNodes: 2_000 });
        expect(prefix.outcome, `${f.id} prefix ${i}`).not.toBe("unsolvable");
      }
    },
  );
});

// Reliability pass (2026-12-08): Fux's own figures with notes moved, emptied or cut off, as a
// student's work on the same exercise would be. Both checkers must agree on each; and a figure
// only partly entered must raise no error that the whole figure does not.
describe("fourth species near Fux's own figures", () => {
  const figures = FIXTURES.filter((f) => f.id.startsWith("X-FUX")) as unknown as FuxFixture[];
  const cases = nearFux(figures, 2004, 30);
  const mine = (c: (typeof cases)[number]) =>
    analyse4(
      c.final as Step,
      line(c.cf),
      parseBars(c.cpt),
      c.cfPosition,
      c.fragment,
      params4(c.profile, c.params as Partial<Params4>),
    );
  const key = (x: { rule: string; severity: string; bars: readonly number[] }) =>
    `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[x.bars.length - 1]}`;

  it("agrees with the reference checker", () => {
    expect(cases.length).toBeGreaterThan(100);
    const theirs = oracle4(cases);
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
