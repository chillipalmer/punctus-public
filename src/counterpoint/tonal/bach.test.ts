// Bach practice (docs/rulebook-bach-practice.md): the shared fixtures, judged by Kennan's profile
// (expectKennan) and by Bach practice (expect), through the same engines as every tonal stage.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { PROFILES } from "../profiles";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { dividedFixtureToScore, type DividedFixture } from "../../model/dividedLoader";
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
  tool: "tn" | "tn2" | "tn4" | "tnd" | "t3";
  expect: Exp[];
  expectKennan: Exp[];
  [k: string]: unknown;
}

const entries = (
  JSON.parse(readFileSync("fixtures/bach-practice.json", "utf8")) as { fixtures: Entry[] }
).fixtures;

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

function keys(f: Entry, profileId: string): string[] {
  if (f.tool === "t3") return keys3(f, profileId);
  const score: Score =
    f.tool === "tnd"
      ? dividedFixtureToScore(f as unknown as DividedFixture)
      : tonalFixtureToScore({ ...(f as unknown as TonalFixture), sync: f.tool === "tn4" });
  const s: Score = {
    ...score,
    profile: { id: profileId, version: PROFILES[profileId]?.version ?? "" },
  };
  const r = analyse(s);
  expect(r.unsupported).toBeUndefined();
  const at = (x: { bars: readonly [number, number] }) => (f.tool === "tn" ? x.bars[0] : x.bars[1]);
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

describe("Bach practice fixtures (fixtures/bach-practice.json)", () => {
  for (const e of entries) {
    const f = load(e);
    it(`${f.id}: Kennan`, () =>
      expect(keys(f, "kennan-tonal-1to1")).toEqual(want(f, f.expectKennan)));
    it(`${f.id}: Bach practice`, () => expect(keys(f, "bach-practice")).toEqual(want(f, f.expect)));
  }
});
