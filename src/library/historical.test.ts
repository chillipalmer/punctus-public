// Tonal historical examples (docs/historical-examples.md): Cherubini's model lessons, the tonal
// library cantus they sit on, and the rule that each profile offers only its own style.
import { KENNAN_SIDES } from "./kennan";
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
  ALBRECHTSBERGER_MODELS,
  ALL_MODELS,
  authorOf,
  BELLERMANN_MODELS,
  CHERUBINI_MODELS,
  DUBOIS_MODELS,
  KITSON_MODELS,
  MODELS,
  modelCitation,
  PROUT_MODELS,
  SCHENKER_MODELS,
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
  ratio?: [number, number];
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
    // the tonal stage offers its own metred cantus and the tonal ones with a Kennan solution
    expect(
      libraryFor("kennan-tonal-1to1")
        .filter((e) => !e.metre)
        .map((e) => e.id),
    ).toEqual(TONAL_LIBRARY.filter((e) => KENNAN_SIDES[e.id]).map((e) => e.id));
    expect(libraryFor("salzer-schachter")).toEqual(ALL_CANTUS);
    expect(LIBRARY.every((e) => e.style === "modal")).toBe(true);
    expect(TONAL_LIBRARY.every((e) => e.style === "tonal" && e.key)).toBe(true);
    expect(findCantus("cherubini-s2")?.key).toBe("C major");
  });

  it("every fixture of a tonal example is judged by a major/minor profile", () => {
    const tonal = [...FIXTURES.values()].filter((f) => f.style === "tonal");
    // Cherubini's ten, Prout's settings shown as models and the twelve on his first minor subject,
    // Dubois's eighteen (three on modulating subjects are fixtures only), Lehmann's five, and
    // Schenker's seven in major and minor (his four on Fux's D cantus are modal), and Kitson's
    // nineteen (eight are fixtures only), and six of Prout's judged by salzer-schachter (PROUT-OFF-*)
    expect(tonal.length).toBe(
      CHERUBINI_MODELS.length + PROUT_MODELS.length + 12 + 6 + 18 + 5 + 7 + 19,
    );
    for (const f of tonal)
      expect(
        f.profile === "salzer-schachter" ||
          f.profile === "prout" ||
          f.params?.consecutive_perfect_contrary === "error",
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

describe("the tonal library cantus under the prout profile", () => {
  it.each(TONAL_LIBRARY.map((e) => [e.id, e] as const))(
    "%s can be solved above and below",
    { timeout: 60_000 },
    (_id, e) => {
      for (const pos of ["above", "below"] as const) {
        const score = {
          ...counterpointExercise(e, pos),
          profile: { id: "prout", version: "0.1.0" },
        };
        expect(solve({ score, maxNodes: 50_000 }).outcome, `${e.id} ${pos}`).toBe("solved");
      }
    },
  );
});

describe("Cherubini's model lessons", () => {
  it("cover the five orders, subject above and below", () => {
    expect(CHERUBINI_MODELS.length).toBe(10);
    expect(ALL_MODELS.length).toBe(
      MODELS.length +
        10 +
        PROUT_MODELS.length +
        DUBOIS_MODELS.length +
        SCHENKER_MODELS.length +
        KITSON_MODELS.length +
        ALBRECHTSBERGER_MODELS.length +
        BELLERMANN_MODELS.length,
    );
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
      ratio: m.ratio,
    }).toEqual({
      final: f?.final,
      cf: f?.cf,
      cpt: f?.cpt,
      species: f?.species,
      cfPosition: f?.cfPosition,
      ratio: f?.ratio,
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

describe("Prout's worked examples", () => {
  it("cover his first, second (2:1 and 3:1) and fourth species and two of the third, on four library subjects", () => {
    expect(PROUT_MODELS.length).toBe(38);
    expect(PROUT_MODELS.filter((m) => m.ratio).map((m) => m.figure)).toEqual([
      "§239",
      "§240",
      "§241",
      "§242",
    ]);
    expect(new Set(PROUT_MODELS.map((m) => m.cantusId))).toEqual(
      new Set(["prout-major-1", "prout-major-2", "prout-minor-2", "prout-minor-3"]),
    );
    // the settings of his first minor subject are fixtures only
    const minor1 = [...FIXTURES.values()].filter(
      (f) => f.id.startsWith("X-PROUT-") && !PROUT_MODELS.some((m) => m.id === f.id),
    );
    expect(minor1.map((f) => f.id).sort()).toEqual(
      [148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159].map((n) => `X-PROUT-${n}`),
    );
    expect(findCantus("prout-minor-1")).toBeUndefined();
  });

  it.each(PROUT_MODELS.map((m) => [m.id, m] as const))("%s matches its fixture", (_id, m) => {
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

  it.each(PROUT_MODELS.map((m) => [m.id, m] as const))(
    "%s sits on its tonal library cantus, and the app shows the fixture's errors under the prout profile",
    (_id, m) => {
      const cantus = findCantus(m.cantusId);
      expect(cantus?.style).toBe("tonal");
      expect(pcs(m.cf)).toEqual(pcs(cantus?.cf ?? ""));
      expect(authorOf(m)).toBe("Prout");
      const score = modelScore(m);
      expect(score.profile.id).toBe("prout");
      expect(score.context?.provenance.sourceCitation).toBe(modelCitation(m));
      const f = FIXTURES.get(m.id);
      // a fixture lists a rule once per bar, as the reference does
      const got = [
        ...new Set(
          analyse(score)
            .findings.filter((x) => x.severity === "error")
            .map((x) => `${x.ruleId} ${x.bars[0]}`),
        ),
      ].sort();
      const want = (f?.expect ?? [])
        .filter((x) => x.severity === "error")
        .map((x) => `${x.rule} ${x.bar}`)
        .sort();
      expect(got).toEqual(want);
    },
  );

  it("are offered beside the matching exercise", () => {
    expect(modelsFor("prout-major-1", 1, "below").map((m) => m.figure)).toEqual([
      "§134",
      "§135",
      "§136",
      "§138",
      "§139",
      "§142",
    ]);
    expect(modelsFor("prout-major-2", 2, "above").map((m) => m.figure)).toEqual(["§190", "§193"]);
    expect(modelsFor("prout-minor-2", 2, "below").map((m) => m.figure)).toEqual(["§195", "§196"]);
    expect(modelsFor("prout-major-1", 3, "above").map((m) => m.figure)).toEqual(["§233"]);
    expect(modelsFor("prout-major-2", 4, "above").map((m) => m.figure)).toEqual(["§268", "§269"]);
    expect(modelsFor("prout-major-2", 4, "below").map((m) => m.figure)).toEqual(["§270", "§271"]);
    expect(modelsFor("prout-minor-3", 4, "above").map((m) => m.figure)).toEqual(["§274", "§275"]);
    expect(modelsFor("prout-minor-3", 4, "below").map((m) => m.figure)).toEqual(["§276", "§277"]);
    expect(modelsFor("prout-major-2", 5, "above").map((m) => m.figure)).toEqual(["§312"]);
    expect(modelsFor("prout-major-2", 5, "below").map((m) => m.figure)).toEqual(["§314"]);
    expect(modelsFor("prout-minor-3", 5, "above").map((m) => m.figure)).toEqual(["§315"]);
    expect(modelsFor("prout-minor-3", 5, "below").map((m) => m.figure)).toEqual(["§316"]);
    // 3:1 settings go beside 3:1 exercises only
    expect(modelsFor("prout-major-1", 2, "below").map((m) => m.figure)).toEqual([]);
    expect(modelsFor("prout-major-1", 2, "below", true).map((m) => m.figure)).toEqual(["§239"]);
    expect(modelsFor("prout-major-1", 2, "above", true).map((m) => m.figure)).toEqual(["§240"]);
    expect(modelsFor("prout-minor-2", 2, "below", true).map((m) => m.figure)).toEqual(["§241"]);
    expect(modelsFor("prout-minor-2", 2, "above", true).map((m) => m.figure)).toEqual(["§242"]);
    expect(modelsFor("prout-minor-2", 2, "below").map((m) => m.figure)).toEqual(["§195", "§196"]);
    expect(modelScore(modelsFor("prout-minor-2", 2, "below", true)[0]!).context?.ratio).toEqual([
      3, 1,
    ]);
    expect(modelCitation(modelsFor("prout-minor-2", 2, "above")[0]!)).toBe(
      "Prout, Counterpoint: Strict and Free (1890), §197, p.84; transposed to A minor.",
    );
  });
});

describe("Dubois's worked examples", () => {
  it("cover the five species on library subjects, his first-species subject being Cherubini's", () => {
    expect(DUBOIS_MODELS.length).toBe(15);
    expect(modelsFor("cherubini-s2", 1, "above").map((m) => m.figure)).toContain("Ex.1A");
    expect(modelsFor("cherubini-s2", 1, "below").map((m) => m.figure)).toEqual([
      "Ex.1D",
      "Ex.1E",
      "Ex.1F",
    ]);
    expect(modelsFor("dubois-minor-1", 3, "below").map((m) => m.figure)).toEqual(["Ex.3D"]);
    expect(modelsFor("dubois-major-2", 5, "below").map((m) => m.figure)).toEqual(["Ex.5B"]);
    const fixturesOnly = [...FIXTURES.values()].filter(
      (f) => f.id.startsWith("X-DUBOIS-") && !DUBOIS_MODELS.some((m) => m.id === f.id),
    );
    expect(fixturesOnly.map((f) => f.id).sort()).toEqual([
      "X-DUBOIS-2A",
      "X-DUBOIS-3A",
      "X-DUBOIS-3B",
    ]);
  });

  it.each(DUBOIS_MODELS.map((m) => [m.id, m] as const))(
    "%s matches its fixture, sits on its tonal cantus, and the app shows the fixture's errors",
    (_id, m) => {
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
      const cantus = findCantus(m.cantusId);
      expect(cantus?.style).toBe("tonal");
      expect(pcs(m.cf)).toEqual(pcs(cantus?.cf ?? ""));
      expect(authorOf(m)).toBe("Dubois");
      const score = modelScore(m);
      expect(score.profile.id).toBe("salzer-schachter");
      expect(score.context?.provenance.sourceCitation).toBe(modelCitation(m));
      const got = [
        ...new Set(
          analyse(score)
            .findings.filter((x) => x.severity === "error")
            .map((x) => `${x.ruleId} ${x.bars[0]}`),
        ),
      ].sort();
      const want = (f?.expect ?? [])
        .filter((x) => x.severity === "error")
        .map((x) => `${x.rule} ${x.bar}`)
        .sort();
      expect(got).toEqual(want);
    },
  );
});

describe("Schenker's own settings", () => {
  it("sit on his C cantus and on Fux's D cantus", () => {
    expect(SCHENKER_MODELS.length).toBe(10);
    expect(modelsFor("schenker-major-1", 4, "above").map((m) => m.figure)).toEqual(["task 12"]);
    expect(modelsFor("fux-d", 2, "below").map((m) => authorOf(m))).toContain("Schenker");
    // the 3:1 setting on his D-minor cantus is a fixture only
    expect(FIXTURES.get("X-SCHENKER-2-20")?.ratio).toEqual([3, 1]);
    expect(SCHENKER_MODELS.some((m) => m.id === "X-SCHENKER-2-20")).toBe(false);
  });

  it.each(SCHENKER_MODELS.map((m) => [m.id, m] as const))(
    "%s matches its fixture, and the app shows the fixture's errors",
    (_id, m) => {
      const f = FIXTURES.get(m.id);
      expect(f, `no fixture ${m.id}`).toBeDefined();
      expect({ final: m.final, cf: m.cf, cpt: m.cpt, species: m.species }).toEqual({
        final: f?.final,
        cf: f?.cf,
        cpt: f?.cpt,
        species: f?.species,
      });
      expect(pcs(m.cf)).toEqual(pcs(findCantus(m.cantusId)?.cf ?? ""));
      const score = modelScore(m);
      expect(score.profile.id).toBe("salzer-schachter");
      const got = [
        ...new Set(
          analyse(score)
            .findings.filter((x) => x.severity === "error")
            .map((x) => `${x.ruleId} ${x.bars[0]}`),
        ),
      ].sort();
      const want = (f?.expect ?? [])
        .filter((x) => x.severity === "error")
        .map((x) => `${x.rule} ${x.bar}`)
        .sort();
      expect(got).toEqual(want);
    },
  );
});

describe("Albrechtsberger's and Bellermann's settings", () => {
  it("sit on Albrechtsberger's C cantus and Fux's D cantus; the E-minor ones are fixtures only", () => {
    expect(ALBRECHTSBERGER_MODELS.length).toBe(8);
    expect(BELLERMANN_MODELS.length).toBe(4);
    expect(findCantus("albrechtsberger-c")?.style).toBe("modal");
    expect(modelsFor("albrechtsberger-c", 2, "above", true).map((m) => m.figure)).toEqual(["S.70"]);
    expect(modelsFor("fux-d", 4, "below").map((m) => authorOf(m))).toContain("Bellermann");
    const eMinor = [...FIXTURES.values()].filter(
      (f) => f.id.startsWith("X-ALBRECHTSBERGER-") && !ALL_MODELS.some((m) => m.id === f.id),
    );
    expect(eMinor.map((f) => f.id).sort()).toEqual(
      ["32A", "32B", "43A", "43B", "63A", "63B"].map((n) => `X-ALBRECHTSBERGER-${n}`),
    );
  });

  it.each([...ALBRECHTSBERGER_MODELS, ...BELLERMANN_MODELS].map((m) => [m.id, m] as const))(
    "%s matches its fixture, is judged by strict, and the app shows the fixture's errors",
    (_id, m) => {
      const f = FIXTURES.get(m.id);
      expect(f, `no fixture ${m.id}`).toBeDefined();
      expect({ final: m.final, cf: m.cf, cpt: m.cpt, species: m.species, ratio: m.ratio }).toEqual({
        final: f?.final,
        cf: f?.cf,
        cpt: f?.cpt,
        species: f?.species,
        ratio: f?.ratio,
      });
      expect(f?.style).toBeUndefined();
      expect(pcs(m.cf)).toEqual(pcs(findCantus(m.cantusId)?.cf ?? ""));
      const score = modelScore(m);
      expect(score.profile.id).toBe("strict-fux-2v");
      expect(score.context?.provenance.sourceCitation).toBe(modelCitation(m));
      const got = [
        ...new Set(
          analyse(score)
            .findings.filter((x) => x.severity === "error")
            .map((x) => `${x.ruleId} ${x.bars[0]}`),
        ),
      ].sort();
      const want = (f?.expect ?? [])
        .filter((x) => x.severity === "error")
        .map((x) => `${x.rule} ${x.bar}`)
        .sort();
      expect(got).toEqual(want);
    },
  );
});
