// The tonal family in the rule selector: Kennan and Bach practice compared with each other, and a
// student's changes on Kennan's profile read by every tonal engine. Kennan's profile with every
// setting moved to Bach practice's value judges the Bach practice fixtures exactly as the Bach
// practice profile does.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { PROFILES, resolveProfile } from "../profiles";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { dividedFixtureToScore, type DividedFixture } from "../../model/dividedLoader";
import { parsePitch, type Pitch } from "../../music/pitch";
import { keyOf, parseKey } from "../tonal/key";
import { severityOf } from "../tonal/score";
import { analyseTonal3, VOICES, type Lines } from "../three/engine";
import { params3v, type Voice3 } from "../three/params";
import { beatStrength } from "../three/score";
import type { Score } from "../../model/types";
import { TONAL_META } from "./meta";
import {
  baseValue,
  cleanChanges,
  compile,
  currentValue,
  familyOf,
  settingsFor,
  settingsForRule,
  scopesOf,
  type Value,
} from ".";

const K = "kennan-tonal-1to1";
const B = "bach-practice";
const tonal = () => [...settingsFor("t"), ...settingsFor("t3")];

describe("the tonal family's settings", () => {
  it("has two pages and the two tonal profiles", () => {
    expect(scopesOf(K)).toEqual(["t", "t3"]);
    expect(scopesOf(B)).toEqual(["t", "t3"]);
    expect(familyOf(B)).toEqual([K, B]);
  });

  it("lists each setting where Kennan and Bach practice disagree, and Kennan's own options", () => {
    const ids = tonal().map((s) => s.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "t:CP1.LEAP.SIMULTANEOUS",
        "t:TN.MEL.REPEAT",
        "t:CP1.VERT.UNISON_INTERIOR",
        "t:TN.CROSSING#brief",
        "t:TN.LT.RESOLUTION#inner",
        "t:MEL.RANGE.AMBITUS#wide",
        "t:TN.HARM.MEDIANT_SIX#not_passing",
        "t:TN.HARM.SIX_FOUR#held",
        "t:TN.HARM.SIX_FOUR#other",
        "t:TN.CHROM.TARGET#elsewhere",
        "t:TN.MOD.CADENCE#any_position",
        "t:TN2.HARM.SPLIT#beat",
        "t:max_parallel_imperfect_run",
        "t3:unison",
        "t3:crossing_brief",
        "t3:line_relax",
        "t3:harmonic_bass",
        "t3:repeat_middle",
      ]),
    );
    for (const s of tonal()) {
      if (TONAL_META[s.id]?.always) continue;
      expect(JSON.stringify(baseValue(K, s)), s.id).not.toBe(JSON.stringify(baseValue(B, s)));
    }
  });

  it("compiles each change so the resolved profile reads it back", () => {
    for (const s of tonal()) {
      const base = baseValue(K, s);
      const other: Value =
        JSON.stringify(baseValue(B, s)) !== JSON.stringify(base)
          ? baseValue(B, s)
          : typeof base === "boolean"
            ? String(!base)
            : base === "off"
              ? "warning"
              : "off";
      const changes = cleanChanges(K, { [s.id]: other });
      expect(Object.keys(changes), s.id).toEqual([s.id]);
      const p = resolveProfile({ id: K, version: "0.6.0", overrides: compile(changes) as never });
      expect(JSON.stringify(currentValue(p, s)), s.id).toBe(
        JSON.stringify(typeof base === "boolean" ? other === "true" : other),
      );
    }
  });

  it('offers "Change this rule" for a tonal finding', () => {
    expect(settingsForRule("TN.CROSSING", "t").map((s) => s.id)).toEqual(["t:TN.CROSSING#brief"]);
    expect(settingsForRule("T3.CROSSING", "t3").map((s) => s.id)).toEqual(["t3:crossing_brief"]);
  });
});

// ---- Kennan + every setting at Bach practice's value = Bach practice ----

interface Exp {
  rule: string;
  severity: string;
  beat?: number;
  at?: number;
  voices?: string;
}
interface Entry {
  id?: string;
  from?: string;
  fixture?: string;
  tool: "tn" | "tn2" | "tn4" | "tnd" | "t3" | "tnm";
  expect: Exp[];
  [k: string]: unknown;
}

function load(e: Entry): Entry & { id: string } {
  if (!e.from) return e as Entry & { id: string };
  const src = (
    JSON.parse(readFileSync(`fixtures/${e.from}`, "utf8")) as {
      fixtures: Record<string, unknown>[];
    }
  ).fixtures.find((f) => f.id === e.fixture);
  if (!src) throw new Error(`${e.from} has no fixture ${e.fixture}`);
  const rest: Record<string, unknown> = { ...e };
  delete rest.from;
  delete rest.fixture;
  return { ...src, ...rest } as Entry & { id: string };
}

const tok = (s: string) => s.replaceAll("|", " ").split(/\s+/).filter(Boolean);

function judged(f: Entry, id: string, overrides?: unknown): string[] {
  const ref = {
    id,
    version: PROFILES[id]?.version ?? "",
    ...(overrides ? { overrides: overrides as Record<string, unknown> } : {}),
  };
  if (f.tool === "t3") {
    const voices = f.voices as Record<Voice3, string>;
    const cf = f.cf as Voice3;
    const lines = Object.fromEntries(
      VOICES.map((v) => [
        v,
        tok(voices[v]).map((x): Pitch | null => (x === "_" ? null : parsePitch(x))),
      ]),
    ) as unknown as Lines;
    const profile = resolveProfile(ref);
    const r = analyseTonal3(
      {
        key: keyOf(parseKey(f.key as string)),
        strength: beatStrength(
          f.metre as string,
          voices[cf].split("|").map((b) => tok(b).length),
        ),
        lines,
        cf,
        pins: [],
        fragment: (f.fragment as boolean | undefined) ?? false,
      },
      params3v(id, profile.species["3v"] ?? {}),
      profile,
      severityOf(profile),
    );
    return [
      ...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`)),
    ].sort();
  }
  const score: Score =
    f.tool === "tnd"
      ? dividedFixtureToScore(f as unknown as DividedFixture)
      : tonalFixtureToScore({ ...(f as unknown as TonalFixture), sync: f.tool === "tn4" });
  const r = analyse({ ...score, profile: ref });
  expect(r.unsupported).toBeUndefined();
  return [
    ...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars.join("-")}`)),
  ].sort();
}

describe("Kennan with Bach practice's settings judges as Bach practice", () => {
  const toBach = Object.fromEntries(tonal().map((s) => [s.id, baseValue(B, s)]));
  const overrides = compile(cleanChanges(K, toBach));
  const entries = ["bach-practice.json", "bach-harmony.json"].flatMap(
    (name) =>
      (JSON.parse(readFileSync(`fixtures/${name}`, "utf8")) as { fixtures: Entry[] }).fixtures,
  );
  for (const e of entries) {
    const f = load(e);
    it(f.id, () => expect(judged(f, K, overrides)).toEqual(judged(f, B)));
  }
});

describe("a case switched off silences that case alone", () => {
  const entries = (
    JSON.parse(readFileSync("fixtures/bach-practice.json", "utf8")) as { fixtures: Entry[] }
  ).fixtures.map(load);
  it("a one-beat crossing off: no TN.CROSSING or T3.CROSSING where Bach practice has a suggestion", () => {
    const off = compile(
      cleanChanges(K, { "t:TN.CROSSING#brief": "off", "t3:crossing_brief": "off" }),
    );
    let seen = 0;
    for (const f of entries) {
      const bach = judged(f, B).filter((k) => /CROSSING\|suggestion/.test(k));
      if (!bach.length) continue;
      seen++;
      expect(
        judged(f, K, off).filter((k) => k.includes("CROSSING|") && !/error/.test(k)),
        f.id,
      ).toEqual([]);
      const kept = judged(f, K, off).filter((k) => k.includes("CROSSING|"));
      expect(kept.length, f.id).toBeLessThan(
        judged(f, K).filter((k) => k.includes("CROSSING|")).length,
      );
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("a mid-phrase leading tone off: those TN.LT.RESOLUTION findings go", () => {
    const off = compile(cleanChanges(K, { "t:TN.LT.RESOLUTION#inner": "off" }));
    let seen = 0;
    for (const f of entries) {
      const freed = judged(f, B).filter((k) => k.startsWith("TN.LT.RESOLUTION|suggestion"));
      if (!freed.length) continue;
      seen++;
      expect(judged(f, K, off).filter((k) => k.startsWith("TN.LT.RESOLUTION|")).length, f.id).toBe(
        judged(f, K).filter((k) => k.startsWith("TN.LT.RESOLUTION|")).length - freed.length,
      );
    }
    expect(seen).toBeGreaterThan(0);
  });
});
