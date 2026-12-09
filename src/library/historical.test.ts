// Tonal historical examples (docs/historical-examples.md): Cherubini's model lessons, the tonal
// library cantus they sit on, and the rule that each profile offers only its own style.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyse } from "../counterpoint/analysis";
import { solve } from "../counterpoint/solver";
import { parsePitch } from "../music/pitch";
import {
  ALL_CANTUS,
  defaultProfileFor,
  findCantus,
  LIBRARY,
  libraryFor,
  profileStyles,
  TONAL_LIBRARY,
} from "./cantus";
import { counterpointExercise } from "./exercises";
import {
  ALL_MODELS,
  authorOf,
  CHERUBINI_MODELS,
  MODELS,
  modelCitation,
  modelScore,
  modelsFor,
} from "./models";

interface Fx {
  id: string;
  final: string;
  cfPosition: string;
  cf: string;
  cpt: string;
  style?: string;
  profile?: string;
  params?: Record<string, unknown>;
  expect: { rule: string; severity: string; bar: number }[];
}
const FIXTURES = new Map(
  ["first", "second", "third", "fourth", "fifth"].flatMap((s, i) =>
    (
      JSON.parse(readFileSync(`fixtures/${s}-species.json`, "utf8")) as { fixtures: Fx[] }
    ).fixtures.map((f) => [f.id, { ...f, species: i + 1 }] as const),
  ),
);

/** Step and alteration of each note, ignoring the octave the cantus is written in. */
const pcs = (line: string) =>
  line.split(" ").map((t) => {
    const p = parsePitch(t);
    return `${p.step}${p.alter}`;
  });

describe("styles and profiles", () => {
  it("each profile offers only the cantus of its style", () => {
    expect(profileStyles("strict-fux-2v")).toEqual(["modal"]);
    expect(profileStyles("fux-literal")).toEqual(["modal"]);
    expect(profileStyles("renaissance-vocal")).toEqual(["modal"]);
    expect(profileStyles("salzer-schachter")).toEqual(["modal", "tonal"]);
    expect(profileStyles("kennan-tonal-1to1")).toEqual(["tonal"]);
    expect(libraryFor("strict-fux-2v")).toEqual(LIBRARY);
    expect(libraryFor("kennan-tonal-1to1")).toEqual(TONAL_LIBRARY);
    expect(libraryFor("salzer-schachter")).toEqual(ALL_CANTUS);
    expect(LIBRARY.every((e) => e.style === "modal")).toBe(true);
    expect(TONAL_LIBRARY.every((e) => e.style === "tonal" && e.key)).toBe(true);
    expect(findCantus("cherubini-s2")?.key).toBe("C major");
  });

  it("every fixture of a tonal example is judged by a major/minor profile", () => {
    const tonal = [...FIXTURES.values()].filter((f) => f.style === "tonal");
    expect(tonal.length).toBe(CHERUBINI_MODELS.length);
    for (const f of tonal)
      expect(
        f.profile === "salzer-schachter" || f.params?.consecutive_perfect_contrary === "error",
        f.id,
      ).toBe(true);
  });
});

describe("the tonal library cantus", () => {
  it.each(TONAL_LIBRARY.map((e) => [e.id, e] as const))(
    "%s can be solved above and below under its profile",
    { timeout: 60_000 },
    (_id, e) => {
      for (const pos of ["above", "below"] as const) {
        const score = {
          ...counterpointExercise(e, pos),
          profile: { id: defaultProfileFor(e), version: "0.1.0" },
        };
        expect(solve({ score, maxNodes: 50_000 }).outcome, `${e.id} ${pos}`).toBe("solved");
      }
    },
  );
});

describe("Cherubini's model lessons", () => {
  it("cover the five orders, subject above and below", () => {
    expect(CHERUBINI_MODELS.length).toBe(10);
    expect(ALL_MODELS.length).toBe(MODELS.length + 10);
    for (const sp of [1, 2, 3, 4, 5])
      for (const pos of ["above", "below"])
        expect(CHERUBINI_MODELS.filter((m) => m.species === sp && m.position === pos).length).toBe(
          1,
        );
  });

  it.each(CHERUBINI_MODELS.map((m) => [m.id, m] as const))("%s matches its fixture", (_id, m) => {
    const f = FIXTURES.get(m.id);
    expect(f, `no fixture ${m.id}`).toBeDefined();
    expect({
      final: m.final,
      cf: m.cf,
      cpt: m.cpt,
      species: m.species,
      cfPosition: m.position === "above" ? "lower" : "upper",
    }).toEqual({
      final: f?.final,
      cf: f?.cf,
      cpt: f?.cpt,
      species: f?.species,
      cfPosition: f?.cfPosition,
    });
  });

  it.each(CHERUBINI_MODELS.map((m) => [m.id, m] as const))(
    "%s sits on a tonal library cantus and is judged by salzer-schachter",
    (_id, m) => {
      const cantus = findCantus(m.cantusId);
      expect(cantus?.style).toBe("tonal");
      const lib = pcs(cantus?.cf ?? "");
      const own = pcs(m.cf);
      expect(own.length).toBe(lib.length);
      const differ = own.flatMap((p, i) => (p === lib[i] ? [] : [i + 1]));
      expect(differ).toEqual(m.cfAltered ?? []);
      expect(authorOf(m)).toBe("Cherubini");
      const score = modelScore(m);
      expect(score.profile.id).toBe("salzer-schachter");
      expect(score.context?.provenance.sourceCitation).toBe(modelCitation(m));
      // the app shows the same findings the fixture records
      const f = FIXTURES.get(m.id);
      const got = analyse(score)
        .findings.filter((x) => x.severity === "error")
        .map((x) => `${x.ruleId} ${x.bars[0]}`)
        .sort();
      const want = (f?.expect ?? [])
        .filter((x) => x.severity === "error")
        .map((x) => `${x.rule} ${x.bar}`)
        .sort();
      expect(got).toEqual(want);
    },
  );

  it("are offered beside the matching exercise", () => {
    expect(modelsFor("cherubini-s2", 2, "above").map((m) => m.figure)).toEqual(["Ex.48"]);
    expect(modelsFor("cherubini-s2", 3, "below").map((m) => m.figure)).toEqual(["Ex.61"]);
    expect(modelsFor("cherubini-s1", 1, "below").map((m) => m.id)).toEqual(["X-CHE-EX29B"]);
    expect(modelsFor("cherubini-s4", 5, "above").map((m) => m.id)).toEqual(["X-CHE-EX80A"]);
    expect(modelsFor("cherubini-s1", 2, "above")).toEqual([]);
  });
});
