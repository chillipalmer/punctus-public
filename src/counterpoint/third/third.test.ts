// Third species: the engine reproduces every fixture of the shared contract
// (fixtures/third-species.json; rulebook-third-species.md §6), as tools/ts_reference.py does,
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
import { thirdFixtureToScore } from "../../model/fixtureLoader";
import { EXPLANATIONS, explain } from "../../feedback/explanations";
import { EXPLANATIONS3, MESSAGES3 } from "../../feedback/third";
import { counterpointLine, settled, withLine } from "../solver";
import { analyse3, parseBars } from "./analyse3";
import { params3, type Params3 } from "./params";
import { nearFux, type FuxFixture } from "../../../tests/support/nearFux";

interface Fx3 {
  id: string;
  final: Step;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment?: boolean;
  profile?: string;
  params?: Partial<Params3>;
  expect?: { rule: string; severity: string; bar: number }[];
  deferred?: string[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/third-species.json", "utf8")) as { fixtures: Fx3[] }
).fixtures;

const line = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t === "_" || t === "?" ? null : parsePitch(t)));

describe("third-species fixtures", () => {
  it("has the 92 fixtures of the contract", () => expect(FIXTURES.length).toBe(92));

  it.each(FIXTURES.map((f) => [f.id, f] as const))("%s", (_id, fx) => {
    const { findings, deferred } = analyse3(
      fx.final,
      line(fx.cf),
      parseBars(fx.cpt),
      fx.cfPosition,
      fx.fragment ?? false,
      params3(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
    );
    const key = (r: string, s: string, b: number) => `${r}|${s}|${b}`;
    const got = [...new Set(findings.map((f) => key(f.rule, f.severity, f.bars[0])))].sort();
    const want = [...new Set((fx.expect ?? []).map((e) => key(e.rule, e.severity, e.bar)))].sort();
    expect(got).toEqual(want);
    for (const d of fx.deferred ?? []) expect([...deferred], d).toContain(d);
  });

  it("points every note-level finding at counterpoint notes", () => {
    for (const fx of FIXTURES) {
      const { findings } = analyse3(
        fx.final,
        line(fx.cf),
        parseBars(fx.cpt),
        fx.cfPosition,
        fx.fragment ?? false,
        params3(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
      );
      for (const f of findings) {
        if (f.rule.startsWith("CP3.RHYTHM") || /SHARE|AMBITUS|REPEATED|COUNT|CROSSING/.test(f.rule))
          continue;
        expect(f.events.length, `${fx.id} ${f.rule}`).toBeGreaterThan(0);
        // the notes lie in the finding's bars, or next to them (a neighbour note's resolution)
        const inside = f.events.filter((e) => e.bar + 1 >= f.bars[0] && e.bar + 1 <= f.bars[1]);
        expect(inside.length, `${fx.id} ${f.rule}`).toBeGreaterThan(0);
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

/** Runs tools/ts_reference.py on many cases in one Python process. */
function oracle3(cases: Case[]): { keys: string[]; deferred: string[] }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('ts', 'tools/ts_reference.py')",
    "ts = importlib.util.module_from_spec(spec); spec.loader.exec_module(ts)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    prm = ts.profile_params(c['profile'], {k: (tuple(v) if isinstance(v, list) else v) for k, v in c['params'].items()})",
    "    f, d = ts.analyse3(c['final'], ts.parse_line(c['cf']), ts.parse_bars(c['cpt']), c['cfPosition'], c['fragment'], prm)",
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

describe("third species against the reference checker", () => {
  it("reports the same findings and deferred rules on 800 random inputs", () => {
    const r = rng(2027);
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
    for (let c = 0; c < 800; c++) {
      const final = r.pick(FINALS);
      const n = r.int(4, 11);
      const cf = walk(pitch(final, 0, 4), n, false, 0.6);
      const cfPosition = r.pick(["lower", "upper"] as const);
      const fragment = r.chance(0.2);
      const notes = walk(
        pitch(r.pick(STEPS), 0, cfPosition === "lower" ? 4 : 3),
        4 * n,
        true,
        0.75,
      );
      const tok = (k: number) => (r.chance(0.03) ? "_" : pitchName(notes[k] as Pitch));
      const bars: string[] = [];
      for (let i = 0; i < n; i++) {
        const q = [0, 1, 2, 3].map((j) => tok(4 * i + j));
        if (i === n - 1 && !fragment && r.chance(0.95)) bars.push(tok(4 * i));
        else if (i === n - 2 && r.chance(0.2)) bars.push(r.chance(0.5) ? q[0]! : `${q[0]} ${q[2]}`);
        else if (r.chance(0.02)) bars.push(`${q[0]} ${q[1]}`);
        else {
          if (i === 0 && r.chance(0.4)) {
            const lead = r.pick([1, 1, 1, 2, 3]);
            for (let j = 0; j < lead; j++) q[j] = "r";
          } else if (r.chance(0.01)) q[r.int(0, 3)] = "r";
          bars.push(q.join(" "));
        }
      }
      const profile = r.pick([
        "strict-fux-2v",
        "fux-literal",
        "renaissance-vocal",
        "salzer-schachter",
        "prout",
      ]);
      const params: Record<string, unknown> = {};
      if (r.chance(0.15)) params.dissonant_neighbour = r.pick(["none", "lower", "both"]);
      if (r.chance(0.15)) params.cambiata_up = r.pick(["off", "warning"]);
      if (r.chance(0.15)) params.double_passing = r.chance(0.5);
      if (r.chance(0.15)) params.cadence_lt_leap = r.chance(0.5);
      if (r.chance(0.1)) params.consecutive_perfect_contrary = "warning";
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
    const theirs = oracle3(cases);
    // the inputs reach most rules, so agreement means something
    const rules = new Set(theirs.flatMap((t) => t.keys.map((k) => k.split("|")[0])));
    for (const id of [
      "CP3.VERT.DOWNBEAT_DISSONANCE",
      "CP3.VERT.THIRD_BEAT",
      "CP3.VERT.WEAK_DISSONANCE",
      "CP3.CAMBIATA.UP",
      "CP3.PERFECT.NEAR",
      "CP3.PERFECT.DOWNBEAT_RUN",
      "CP3.MEL.REPEAT",
      "CP3.MEL.SKIP_UP_FROM_ACCENTED",
      "CP3.MEL.LOWER_THIRD_RECOVERY",
      "CP3.MEL.LEAP_AFTER_RUN",
      "CP3.RHYTHM.REST",
      "CP3.RHYTHM.BAR",
      "CP1.PERFECT.SIMILAR",
      "MEL.LEAP.CONSECUTIVE_STRICT",
    ])
      expect(rules, id).toContain(id);
    cases.forEach((c, i) => {
      const { findings, deferred } = analyse3(
        c.final as Step,
        line(c.cf),
        parseBars(c.cpt),
        c.cfPosition,
        c.fragment,
        params3(c.profile, c.params as Partial<Params3>),
      );
      const mine = findings.map((x) => `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort();
      const label = `${c.final} | ${c.cf} | ${c.cpt} | ${c.cfPosition} ${c.profile} ${JSON.stringify(c.params)}${c.fragment ? " fragment" : ""}`;
      expect(mine, label).toEqual(theirs[i]?.keys);
      expect([...deferred].sort(), label).toEqual(theirs[i]?.deferred);
    });
  });
});

describe("third species on the score model", () => {
  it.each(FIXTURES.filter((f) => !f.params).map((f) => [f.id, f] as const))(
    "%s: the engine reports the fixture's findings, each pointing at notes",
    (_id, fx) => {
      const score = thirdFixtureToScore({ ...fx, description: fx.id });
      expect(checkInvariants(score)).toEqual([]);
      const r = analyse(score, { profile: resolveProfile(score.profile) });
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((f) => `${f.ruleId}|${f.severity}|${f.bars[0]}`))];
      const want = (fx.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.bar}`);
      expect(got.sort()).toEqual([...new Set(want)].sort());
      const ids = new Set(score.voices.flatMap((v) => v.events.map((e) => e.id)));
      for (const f of r.findings) {
        for (const n of f.span.notes) expect(ids).toContain(n.eventId);
        if (
          !f.ruleId.startsWith("CP3.RHYTHM") &&
          !/SHARE|AMBITUS|REPEATED|COUNT|CROSSING/.test(f.ruleId)
        )
          expect(f.span.notes.length, f.ruleId).toBeGreaterThan(0);
      }
    },
  );

  it("leaves a profile without third-species settings unsupported", () => {
    const fx = FIXTURES[0] as Fx3;
    const score = thirdFixtureToScore({ ...fx, description: fx.id });
    const r = analyse({ ...score, profile: { id: "kennan-tonal-1to1", version: "1.0.0" } });
    expect(r.unsupported).toMatch(/third-species/);
  });
});

describe("third-species feedback", () => {
  const emitted = [
    ...new Set(
      [
        ...readFileSync("src/counterpoint/third/analyse3.ts", "utf8").matchAll(
          /"((?:CP1|CP3|MEL)\.[A-Z_.]+)"/g,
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
      expect(MESSAGES3[id], id).toBeDefined();
      const ex = EXPLANATIONS[id] ?? EXPLANATIONS3[id];
      expect(ex?.sources.length, id).toBeGreaterThan(0);
    }
    for (const id of Object.keys(EXPLANATIONS3)) expect(id.startsWith("CP3.")).toBe(true);
    for (const id of Object.keys(MESSAGES3)) expect(id.startsWith("CP2."), id).toBe(false);
  });

  it.each(FIXTURES.map((f) => [f.id, f] as const))(
    "%s: every message names real notes and reads naturally",
    (_id, fx) => {
      const score = thirdFixtureToScore({ ...fx, description: fx.id });
      const r = analyse3(
        fx.final,
        line(fx.cf),
        parseBars(fx.cpt),
        fx.cfPosition,
        fx.fragment ?? false,
        params3(fx.profile ?? "strict-fux-2v", fx.params ?? {}),
      );
      // fixtures with their own params are judged by the engine directly; their findings still
      // go through the score model's message path
      const findings = fx.params
        ? r.findings.map((f) => ({
            id: f.rule,
            ruleId: f.rule,
            severity: f.severity,
            bars: f.bars,
            span: {
              notes: f.events.flatMap((e) => {
                const ev = score.voices
                  .flatMap((v) => (v.role === "counterpoint" ? v.events : []))
                  .find(
                    (x) =>
                      Math.floor(x.onset.n / x.onset.d) === e.bar &&
                      Math.round(((x.onset.n % x.onset.d) / x.onset.d) * 4) === e.beat,
                  );
                const cpt = score.voices.find((v) => v.role === "counterpoint");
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

describe("third-species solver pruning", () => {
  it("prunes only on findings that every completion keeps", { timeout: 30_000 }, () => {
    // random complete lines: every error the solver would prune on inside a prefix (settled)
    // must still be there when the line is finished, whatever the finish
    const r = rng(77);
    const fx = FIXTURES.find((f) => f.id === "O3-01") as Fx3;
    let checked = 0;
    for (let c = 0; c < 120; c++) {
      const notes: string[] = [];
      let p = pitch(r.pick(["G", "A", "B", "C", "D"] as const), 0, r.pick([4, 5]));
      for (let k = 0; k < 36; k++) {
        notes.push(pitchName(p));
        p = stepBy(p, r.chance(0.7) ? r.pick([-1, 1]) : r.pick([-4, -3, -2, 2, 3, 4]));
        if (r.chance(0.04)) p = pitch(p.step, r.pick([-1, 1] as const), p.octave);
        else p = pitch(p.step, 0, p.octave);
      }
      const bars = ["r " + notes.slice(0, 3).join(" ")];
      for (let b = 0; b < 8; b++) bars.push(notes.slice(3 + 4 * b, 7 + 4 * b).join(" "));
      bars.push(notes[35] as string);
      const full = thirdFixtureToScore({ ...fx, cpt: bars.join(" | "), description: "x" });
      const line = counterpointLine(full);
      const keys = new Set(
        analyse(full).findings.map((f) => `${f.ruleId}|${f.severity}|${f.bars[0]}|${f.bars[1]}`),
      );
      for (let k = 1; k < line.length; k++) {
        const prefix = withLine(
          full,
          line.map((q, i) => (i < k ? q : null)),
        );
        for (const f of analyse(prefix).findings) {
          if (f.severity !== "error" || !settled(prefix, f, k)) continue;
          checked++;
          expect(keys, `${bars.join(" | ")} prefix ${k}`).toContain(
            `${f.ruleId}|${f.severity}|${f.bars[0]}|${f.bars[1]}`,
          );
        }
      }
    }
    expect(checked).toBeGreaterThan(200);
  });
});

// Reliability pass (2026-12-08): Fux's own figures with notes moved, emptied or cut off, as a
// student's work on the same exercise would be. Both checkers must agree on each; and a figure
// only partly entered must raise no error that the whole figure does not.
describe("third species near Fux's own figures", () => {
  const figures = FIXTURES.filter((f) => f.id.startsWith("X-FUX")) as unknown as FuxFixture[];
  const cases = nearFux(figures, 2003, 30);
  const mine = (c: (typeof cases)[number]) =>
    analyse3(
      c.final as Step,
      line(c.cf),
      parseBars(c.cpt),
      c.cfPosition,
      c.fragment,
      params3(c.profile, c.params as Partial<Params3>),
    );
  const key = (x: { rule: string; severity: string; bars: readonly number[] }) =>
    `${x.rule}|${x.severity}|${x.bars[0]}|${x.bars[x.bars.length - 1]}`;

  it("agrees with the reference checker", () => {
    expect(cases.length).toBeGreaterThan(100);
    const theirs = oracle3(cases);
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
