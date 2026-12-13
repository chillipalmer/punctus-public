// Three voices note against note (rulebook-three-voice.md): the shared fixtures, and the engine
// against tools/t3_reference.py on cases near them.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parsePitch, type Pitch, type Step } from "../../music/pitch";
import { resolveProfile, PROFILES } from "../profiles";
import { keyOf, parseKey } from "../tonal/key";
import { label } from "../tonal/harmony";
import { severityOf } from "../tonal/score";
import { analyseModal3, analyseTonal3, VOICES, type Lines } from "./engine";
import { params3v, type Voice3 } from "./params";
import { beatStrength } from "./score";
import { analyse } from "../analysis";
import { threeFixtureToScore } from "../../model/threeLoader";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_3V } from "../../feedback/three";

export interface Fx3 {
  id: string;
  description: string;
  profile: string;
  final?: string;
  key?: string;
  metre?: string;
  cf: Voice3;
  voices: Record<Voice3, string>;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  analysis?: string;
  harmony?: string;
  params?: Record<string, unknown>;
  fragment?: boolean;
}

export const FIXTURES3 = (
  JSON.parse(readFileSync("fixtures/three-voice-first.json", "utf8")) as { fixtures: Fx3[] }
).fixtures;

const PROFILE_ID: Record<string, string> = { strict: "strict-fux-2v" };
const tok = (s: string) => s.replaceAll("|", " ").split(/\s+/).filter(Boolean);
const pitches = (s: string): (Pitch | null)[] =>
  tok(s).map((x) => (x === "_" || x === "?" ? null : parsePitch(x)));
const bars = (s: string) => s.split("|").map((b) => tok(b));

export function run3(f: Fx3): { keys: string[]; analysis: string[] | null } {
  const id = PROFILE_ID[f.profile] ?? f.profile;
  const p = params3v(id, f.params ?? {});
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
  const lines = Object.fromEntries(
    VOICES.map((v) => [v, pitches(f.voices[v])]),
  ) as unknown as Lines;
  if (p.family === "modal") {
    const F = analyseModal3(f.final as Step, lines, f.cf, p, profile, f.fragment ?? false);
    return {
      keys: [...new Set(F.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort(),
      analysis: null,
    };
  }
  const key = keyOf(parseKey(f.key as string));
  const r = analyseTonal3(
    {
      key,
      strength: beatStrength(
        f.metre as string,
        bars(f.voices[f.cf]).map((b) => b.length),
      ),
      lines,
      cf: f.cf,
      pins: f.harmony ? tok(f.harmony).map((x) => (x === "_" || x === "?" ? null : x)) : [],
      fragment: f.fragment ?? false,
    },
    p,
    profile,
    severityOf(profile),
  );
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort(),
    analysis: r.reading ? r.reading.map((x) => (x ? label(x) : "?")) : null,
  };
}

describe("three-voice fixtures (fixtures/three-voice-first.json)", () => {
  for (const f of FIXTURES3)
    it(`${f.id}: ${f.description}`, () => {
      const got = run3(f);
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.analysis).toEqual(tok(f.analysis));
    });
});

describe("Fux's three-voice illustrations (fixtures/three-voice-illustrations.json)", () => {
  const ill = (
    JSON.parse(readFileSync("fixtures/three-voice-illustrations.json", "utf8")) as {
      fixtures: Fx3[];
    }
  ).fixtures;
  for (const f of ill)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(run3(f).keys).toEqual(want);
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
    chance: (q: number) => next() < q,
  };
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const PINS = ["I", "I6", "V", "V6", "IV", "ii6", "vi", "V7", "i", "iv", "VI", "vii°6"];

/** Near-misses: a fixture with one to three notes of its added voices moved, maybe pinned. */
function nearCase(seed: number): Fx3 {
  const r = rng(seed);
  const base = r.pick(FIXTURES3);
  const voices = { ...base.voices };
  const movable = VOICES.filter((v) => v !== base.cf);
  for (let k = r.int(1, 3); k > 0; k--) {
    const v = r.pick(movable);
    const bs = voices[v].split("|").map((b) => tok(b));
    const flat = bs.flat();
    const i = r.int(0, flat.length - 1);
    const x = flat[i] as string;
    if (r.chance(0.08)) flat[i] = "_";
    else if (x !== "_") {
      const letter = LETTERS.indexOf(x[0] as string);
      const oct = Number(x.slice(-1));
      const acc = x.slice(1, -1);
      const idx = letter + r.pick([-2, -1, 1, 2, 4, -3]);
      const nl = LETTERS[(idx + 7) % 7] as string;
      const accN = r.chance(0.1)
        ? r.pick(["#", "b", ""])
        : nl === x[0]
          ? acc
          : r.chance(0.3)
            ? acc
            : "";
      flat[i] = `${nl}${accN}${oct + Math.floor(idx / 7)}`;
    }
    let c = 0;
    voices[v] = bs.map((b) => b.map(() => flat[c++]).join(" ")).join(" | ");
  }
  const harmony =
    base.key && r.chance(0.3)
      ? voices[base.cf]
          .split("|")
          .map((b) =>
            tok(b)
              .map(() => (r.chance(0.15) ? r.pick(PINS) : "_"))
              .join(" "),
          )
          .join(" | ")
      : base.harmony;
  return {
    ...base,
    id: `N${seed}`,
    voices,
    ...(harmony ? { harmony } : {}),
    fragment: base.fragment ?? (r.chance(0.05) ? true : false),
  };
}

function oracle(cases: Fx3[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t3', 'tools/t3_reference.py')",
    "t3 = importlib.util.module_from_spec(spec); spec.loader.exec_module(t3)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F, an = t3.run_one(c)",
    "    out.append({'keys': sorted({f'{x.rule}|{x.severity}|{x.at}|{x.voices}' for x in F}), 'analysis': an})",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as { keys: string[]; analysis: string[] | null }[];
}

describe("three-voice engine against tools/t3_reference.py", () => {
  it("agrees on 800 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 800 }, (_, k) => nearCase(3000 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const got = run3(c);
      const w = want[k] as { keys: string[]; analysis: string[] | null };
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      expect({ id: c.id, keys: got.keys, analysis: got.analysis }).toEqual({
        id: c.id,
        keys: w.keys,
        analysis: w.analysis,
      });
    });
    expect(rules.size).toBeGreaterThan(40);
  });
});

describe("three voices on the score model", () => {
  const voicesKey = (ids: readonly string[]) =>
    ids.length === 3 ? "" : [...ids].reverse().join("-");
  for (const f of FIXTURES3)
    it(`${f.id} gives the same findings through analyse()`, () => {
      const score = threeFixtureToScore(f);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [
        ...new Set(
          r.findings.map(
            (x) => `${x.ruleId}|${x.severity}|${x.bars[0]}|${voicesKey(x.span.voices)}`,
          ),
        ),
      ].sort();
      expect(got).toEqual(run3(f).keys);
      if (f.analysis) expect(r.harmony).toEqual(tok(f.analysis));
      for (const x of r.findings) expect(x.span.notes.length).toBeGreaterThan(0);
    });

  it("says which profiles judge three voices", () => {
    const f = FIXTURES3[0] as Fx3;
    const score = {
      ...threeFixtureToScore(f),
      profile: { id: "salzer-schachter", version: "0.3.0" },
    };
    expect(analyse(score).unsupported).toMatch(/three voices/);
  });
});

describe("three-voice explanations", () => {
  it("explain every three-voice rule the engine can raise", () => {
    const src = readFileSync("src/counterpoint/three/engine.ts", "utf8");
    const ids = [...new Set(src.match(/"TN?3\.[A-Z_.]+"/g) ?? [])].map((s) => s.slice(1, -1));
    expect(ids.length).toBeGreaterThan(25);
    for (const id of ids) expect(EXPLANATIONS_3V[id], id).toBeDefined();
  });
  it("read every fixture finding in words, naming the voices", () => {
    const seen: string[] = [];
    for (const f of FIXTURES3) {
      const score = threeFixtureToScore(f);
      for (const x of analyse(score).findings) {
        const e = explain(score, x);
        expect(e.title, x.ruleId).not.toBe(x.ruleId);
        expect(e.text, x.ruleId).not.toMatch(/undefined|missing interval|NaN|\$\{/);
        seen.push(`${f.id} ${x.ruleId}: ${e.text}`);
      }
    }
    if (process.env.SHOW3) writeFileSync("/tmp/seen3.txt", seen.join("\n"));
  });
});
