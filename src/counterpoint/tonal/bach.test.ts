// Bach practice (docs/rulebook-bach-practice.md): the shared fixtures, judged by Kennan's profile
// (expectKennan) and by Bach practice (expect), through the same engines as every tonal stage.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { PROFILES } from "../profiles";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { dividedFixtureToScore, type DividedFixture } from "../../model/dividedLoader";
import { libraryFor } from "../../library/cantus";
import { parsePitch, type Pitch } from "../../music/pitch";
import { resolveProfile } from "../profiles";
import { keyOf, parseKey } from "./key";
import { severityOf } from "./score";
import { analyseTonal3, VOICES, type Lines } from "../three/engine";
import { params3v, type Voice3 } from "../three/params";
import { beatStrength } from "../three/score";
import type { Score } from "../../model/types";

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
  expectKennan: Exp[];
  /** Which profile offers the key plan. */
  offered?: { kennan: boolean; bach: boolean };
  [k: string]: unknown;
}

const FILES = ["bach-practice.json", "bach-harmony.json"];
const entriesOf = (name: string) =>
  (JSON.parse(readFileSync(`fixtures/${name}`, "utf8")) as { fixtures: Entry[] }).fixtures;

/** A fixture written out, or taken from another file by id with this entry's fields on top. */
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

/** Three voices, as three.test.ts runs Kennan's fixtures. */
function keys3(f: Entry, id: string): string[] {
  const voices = f.voices as Record<Voice3, string>;
  const cf = f.cf as Voice3;
  const lines = Object.fromEntries(
    VOICES.map((v) => [
      v,
      tok(voices[v]).map((x): Pitch | null => (x === "_" ? null : parsePitch(x))),
    ]),
  ) as unknown as Lines;
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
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
    params3v(id),
    profile,
    severityOf(profile),
  );
  return [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort();
}

function scoreOf(f: Entry, profileId: string): Score {
  const score: Score =
    f.tool === "tnd"
      ? dividedFixtureToScore(f as unknown as DividedFixture)
      : tonalFixtureToScore({ ...(f as unknown as TonalFixture), sync: f.tool === "tn4" });
  return { ...score, profile: { id: profileId, version: PROFILES[profileId]?.version ?? "" } };
}

function keys(f: Entry, profileId: string): string[] {
  if (f.tool === "t3") return keys3(f, profileId);
  const r = analyse(scoreOf(f, profileId));
  expect(r.unsupported).toBeUndefined();
  const at = (x: { bars: readonly [number, number] }) =>
    f.tool === "tn" || f.tool === "tnm" ? x.bars[0] : x.bars[1];
  return [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${at(x)}`))].sort();
}

const want = (f: Entry, es: Exp[]) =>
  [
    ...new Set(
      es.map((e) =>
        f.tool === "t3"
          ? `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`
          : `${e.rule}|${e.severity}|${e.beat}`,
      ),
    ),
  ].sort();

for (const name of FILES)
  describe(`Bach practice fixtures (fixtures/${name})`, () => {
    for (const e of entriesOf(name)) {
      const f = load(e);
      it(`${f.id}: Kennan`, () =>
        expect(keys(f, "kennan-tonal-1to1")).toEqual(want(f, f.expectKennan)));
      it(`${f.id}: Bach practice`, () =>
        expect(keys(f, "bach-practice")).toEqual(want(f, f.expect)));
      if (f.offered)
        it(`${f.id}: the key plan is offered as stated`, () => {
          const offers = (id: string) =>
            libraryFor(id).some((c) => c.keys?.join(">") === f.keys && c.cf === f.cf);
          expect({ kennan: offers("kennan-tonal-1to1"), bach: offers("bach-practice") }).toEqual(
            f.offered,
          );
        });
    }
  });

describe("the harmony settings keep Kennan's reading (Q132)", () => {
  it("reads every fixture's chords alike under both profiles", () => {
    for (const e of FILES.flatMap(entriesOf)) {
      const f = load(e);
      if (f.tool === "t3") continue;
      const read = (id: string) => analyse(scoreOf(f, id)).harmony;
      expect(read("bach-practice"), f.id).toEqual(read("kennan-tonal-1to1"));
    }
  });
});

/** The models with one to three counterpoint notes moved a step or two (a seeded generator). */
function nearMisses(models: Entry[], count: number): Entry[] {
  let a = 2027;
  const next = (n: number) => {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    return (a >> 8) % n;
  };
  const letters = "CDEFGAB";
  return Array.from({ length: count }, (_, k) => {
    const m = models[k % models.length] as Entry;
    const bars = (m.cpt as string).split("|").map((b) => tok(b));
    for (let j = next(3) + 1; j > 0; j--) {
      const bar = bars[next(bars.length)] as string[];
      const i = next(bar.length);
      const p = bar[i] as string;
      const to = letters.indexOf(p[0] as string) + ([-2, -1, 1, 2][next(4)] as number);
      bar[i] = `${letters[(to + 7) % 7]}${Number(p.slice(-1)) + Math.floor(to / 7)}`;
    }
    const near: Entry = {
      ...m,
      id: `N${k}`,
      cpt: bars.map((b) => b.join(" ")).join(" | "),
    };
    delete near.harmony;
    return near;
  });
}

describe("Bach practice against the reference checker", () => {
  it("agrees on 240 near-misses of the one-to-one and modulating fixtures", () => {
    const of = (name: string, tool: "tn" | "tnm") =>
      entriesOf(name).map((f) => ({ ...load(f), tool }));
    const models = [
      ...of("tonal-modulation.json", "tnm"),
      ...entriesOf("bach-harmony.json")
        .map(load)
        .filter((f) => f.tool === "tn" || f.tool === "tnm"),
    ];
    const cases = nearMisses(models, 240);
    const script = [
      "import json, sys",
      "sys.path.insert(0, 'tools')",
      "import bach_reference as b",
      "out = []",
      "for c in json.load(sys.stdin):",
      "    out.append(sorted({'|'.join(map(str, b.key_of(c['tool'], f))) for f in b.bach_findings(c['tool'], c, True)}))",
      "print(json.dumps(out))",
    ].join("\n");
    const raw = execFileSync("python3", ["-I", "-c", script], {
      input: JSON.stringify(cases),
      encoding: "utf8",
      maxBuffer: 64 << 20,
    });
    const wanted = JSON.parse(raw) as string[][];
    const kennan = new Set<string>();
    cases.forEach((c, k) => {
      const got = keys(c, "bach-practice");
      expect({ cpt: c.cpt, got }).toEqual({ cpt: c.cpt, got: wanted[k] });
      // the rules that Bach practice judged otherwise than Kennan somewhere in the sample
      for (const x of keys(c, "kennan-tonal-1to1"))
        if (!got.includes(x)) kennan.add(x.split("|")[0] as string);
    });
    for (const r of [
      "TN.HARM.MEDIANT_SIX",
      "TN.HARM.SIX_FOUR",
      "TN.CHROM.TARGET",
      "TN.MOD.CADENCE",
    ])
      expect(kennan).toContain(r);
  }, 120_000);
});
