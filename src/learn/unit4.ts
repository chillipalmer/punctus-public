/**
 * Course A, Unit 4: first species. Two-voice examples name every finding the engine gives them
 * (including info-level ones), and the tests prove each claim. All examples are original; the
 * full exercises are the original fixtures O1, O2, O5 and O6 on the original cantus CF1.
 */
import type { Motion } from "../music/intervals";
import type { Step } from "../music/pitch";
import type { DrillSpec, Example, Lesson } from "./content";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";

const duo = (
  id: string,
  caption: string,
  upper: string,
  lower: string,
  opts: {
    cantus?: "upper" | "lower";
    fragment?: boolean;
    findings?: string[];
    verdict?: "good" | "faulty";
    motions?: Motion[];
    showIntervals?: boolean;
    showMotion?: boolean;
    final?: Step;
  } = {},
): { example: Example } => {
  const findings = opts.findings ?? [];
  const cantus = opts.cantus ?? "lower";
  return {
    example: {
      id,
      caption,
      voices: [
        { notes: upper, name: cantus === "upper" ? "Cantus" : "Counterpoint" },
        { notes: lower, name: cantus === "lower" ? "Cantus" : "Counterpoint" },
      ],
      duo: { final: opts.final ?? "D", cantus, fragment: opts.fragment ?? true },
      findings,
      verdict:
        opts.verdict ??
        (findings.some((f) => !f.startsWith("CP1.CROSS_RELATION.TRITONE")) ? "faulty" : "good"),
      ...(opts.motions ? { motions: opts.motions } : {}),
      showIntervals: opts.showIntervals ?? true,
      ...(opts.showMotion ? { showMotion: true } : {}),
    },
  };
};

const MOTION_BY_EYE: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};
const MOTION_BY_EAR: DrillSpec = { ...MOTION_BY_EYE, sense: "ear", title: "Hear the motion" };

export const lesson41: Lesson = {
  id: "4.1",
  title: "Note against note",
  status: "draft",
  sections: [
    {
      body: [
        "In **first species** the counterpoint has one whole note against each note of the cantus. It is the simplest kind of counterpoint, and every later species grows out of it.",
        "Every vertical interval must be a **consonance** (Fux/Mann p.27). Imperfect consonances, thirds and sixths, should be used more than perfect ones (p.28), and the unison only at the beginning and the end, because inside the piece the two voices would merge into one (p.38).",
        duo(
          "ex-4.1-above",
          "A counterpoint above the cantus CF1: all consonances, mostly thirds and sixths.",
          "D5 A4 C5 B4 D5 C5 E5 D5 C#5 D5",
          CF1,
          { fragment: false, findings: ["CP1.CROSS_RELATION.TRITONE"] },
        ),
        "The marker under bars 4–5 is for information only: the B in one voice and the F in the other form a tritone across the bar line, which Fux accepts in his own examples.",
      ],
    },
    {
      heading: "Beginning and end",
      body: [
        "The first interval must be perfect: a unison, fifth or octave when the counterpoint is above. Below the cantus only the unison or octave will do, because a fifth below would put the music in another mode (p.28, p.31). The last interval is an octave or a unison.",
        duo(
          "ex-4.1-below",
          "The same cantus with a counterpoint below: it starts and ends on the octave.",
          CF1,
          "D3 A2 C3 B2 D3 C3 E3 D3 C#3 D3",
          {
            cantus: "upper",
            fragment: false,
            findings: ["CP1.CROSS_RELATION.TRITONE"],
          },
        ),
      ],
    },
    {
      heading: "Two faults",
      body: [
        duo(
          "ex-4.1-dissonance",
          "A second in the last bar: a dissonance, which first species does not allow.",
          "A4 G4 F4",
          "F4 E4 E4",
          { findings: ["CP1.VERT.DISSONANCE"] },
        ),
        duo(
          "ex-4.1-unison",
          "A unison in the middle: the voices merge (and the unison is also reached by similar motion, Lesson 4.3).",
          "A4 E4 F4",
          "F4 E4 D4",
          {
            findings: ["CP1.OVERLAP", "CP1.PERFECT.SIMILAR", "CP1.VERT.UNISON_INTERIOR"],
          },
        ),
      ],
    },
  ],
  summary: [
    "One note against each cantus note; every interval consonant.",
    "More thirds and sixths than perfect consonances.",
    "Unison only at the ends; begin perfect (no fifth below), end on the octave or unison.",
  ],
  drills: [
    {
      ...MOTION_BY_EYE,
      kind: "class",
      pool: ["P1", "m3", "M3", "P4", "P5", "m6", "M6", "m7", "P8", "m10", "M10", "P12"],
      title: "Can this interval stand in first species?",
    },
  ],
  sources: [
    "Consonances only: Fux/Mann p.27",
    "More imperfect than perfect: Fux/Mann p.28",
    "Unison only at the ends: Fux/Mann p.38",
    "Opening and closing intervals: Fux/Mann p.28, p.31 (the octave-or-unison close is Punctus's default; rulebook CP1.CLOSE.INTERVAL)",
    "The tritone across the bar line: Mann n.9 p.35",
  ],
};

export const lesson42: Lesson = {
  id: "4.2",
  title: "Four kinds of motion",
  status: "draft",
  sections: [
    {
      body: [
        "When the music moves from one bar to the next, the two voices move in relation to each other in one of four ways:",
        "**Contrary motion:** the voices move in opposite directions. **Similar motion:** they move the same way, and the interval between them changes. **Parallel motion:** they move the same way and keep the same interval. **Oblique motion:** one voice holds its note while the other moves.",
        duo(
          "ex-4.2-four",
          "Parallel, oblique, contrary, similar: the labels between the bars name each move.",
          "F4 G4 C5 B4 A4",
          "D4 E4 E4 G4 C4",
          { motions: ["parallel", "oblique", "contrary", "similar"], showMotion: true },
        ),
        "Fux groups similar and parallel motion together as **direct motion**, since in both the voices move the same way (Fux/Mann p.21).",
      ],
    },
    {
      heading: "Why motion matters",
      body: [
        "Counterpoint is about two independent voices. Contrary and oblique motion keep them apart, so Fux asks for them as often as possible (p.27). A string of parallel thirds or sixths sounds pleasant but makes the two lines move as one; Punctus warns after more than three in a row (Mann n.2 p.21; Kennan p.37).",
        "In first species the cantus never repeats a note, and the counterpoint rarely does, so oblique motion is uncommon. It becomes normal in second species, where the counterpoint moves while the cantus holds.",
      ],
    },
  ],
  summary: [
    "Contrary: opposite directions. Similar: same direction, new interval. Parallel: same direction, same interval. Oblique: one voice holds.",
    "Prefer contrary and oblique motion; limit runs of parallel thirds or sixths.",
  ],
  drills: [MOTION_BY_EYE, MOTION_BY_EAR],
  sources: [
    "Direct motion: Fux/Mann p.21",
    "Prefer contrary and oblique motion: Fux/Mann p.27",
    "Runs of parallel imperfect consonances: Mann n.2 p.21; Kennan p.37",
  ],
};

export const lesson43: Lesson = {
  id: "4.3",
  title: "Parallel and hidden fifths and octaves",
  status: "draft",
  sections: [
    {
      body: [
        "The central rule of motion: a **perfect consonance** (unison, fifth or octave) must be reached by contrary or oblique motion, never by similar or parallel motion (Fux 1725 p.42; Mann pp.30, 32).",
        "**Parallel fifths and octaves** are the clearest case. When both voices move the same way from one fifth to another, the two lines sound for a moment like one voice doubled, and their independence is lost (Mann n.2 p.21).",
        duo("ex-4.3-par5", "Parallel fifths: C–G moves up to D–A.", "G4 A4", "C4 D4", {
          findings: ["CP1.PERFECT.SIMILAR"],
        }),
        duo(
          "ex-4.3-fixed",
          "The repair: the counterpoint moves down instead, and the fifth becomes a third by contrary motion.",
          "G4 F4",
          "C4 D4",
        ),
        duo(
          "ex-4.3-par8",
          "Parallel octaves: the voices simply double each other.",
          "D5 E5",
          "D4 E4",
          {
            findings: ["CP1.PERFECT.SIMILAR"],
          },
        ),
      ],
    },
    {
      heading: "Hidden fifths and octaves",
      body: [
        "A perfect consonance reached by similar motion from a different interval is a **hidden** (or direct) fifth or octave. Fux forbids these too: the ear fills in the parallel that the voices skip over (Fux/Mann pp.32–33, Figs.7–8).",
        duo(
          "ex-4.3-hidden",
          "A third moves up into a fifth, both voices rising: a hidden fifth.",
          "A4 D5",
          "F4 G4",
          { findings: ["CP1.PERFECT.SIMILAR"] },
        ),
        duo(
          "ex-4.3-contrary",
          "Reaching the octave by contrary motion is correct.",
          "B4 D5",
          "G4 D4",
        ),
      ],
    },
  ],
  summary: [
    "Reach a unison, fifth or octave only by contrary or oblique motion.",
    "Parallel fifths and octaves: forbidden.",
    "Hidden fifths and octaves (similar motion into them): also forbidden in strict counterpoint.",
  ],
  drills: [MOTION_BY_EYE, MOTION_BY_EAR],
  sources: [
    "Rules of motion: Fux 1725 p.42; Mann pp.30, 32",
    "Why parallels are avoided: Mann n.2 p.21",
    "Hidden fifths and octaves: Fux/Mann pp.32–33, Figs.7–8",
  ],
};

export const lesson44: Lesson = {
  id: "4.4",
  title: "The cadence",
  status: "draft",
  sections: [
    {
      body: [
        "The end of a first-species exercise follows a formula. The cantus ends by step down to the final (Unit 3). The counterpoint answers by step up: with the counterpoint above, the second-last interval is a **major sixth** opening to the octave; below, it is a **minor third** (or tenth) closing to the unison (or octave) (Fux/Mann p.28).",
        "In the D, G and A modes this needs a raised seventh, the **leading tone**: C♯ in D, F♯ in G, G♯ in A (Mann n.2 p.28). In the E, F and C modes nothing is raised.",
        duo(
          "ex-4.4-good",
          "C♯ against E makes the major sixth, which opens to the octave on D.",
          "D5 A4 C5 B4 D5 C5 E5 D5 C#5 D5",
          CF1,
          { fragment: false, findings: ["CP1.CROSS_RELATION.TRITONE"] },
        ),
        duo(
          "ex-4.4-natural",
          "With C natural the sixth is minor and there is no leading tone.",
          "D5 A4 C5 B4 D5 C5 E5 D5 C5 D5",
          CF1,
          {
            fragment: false,
            findings: [
              "CP1.CAD.LEADING_TONE",
              "CP1.CAD.PENULT_INTERVAL",
              "CP1.CROSS_RELATION.TRITONE",
            ],
          },
        ),
        duo(
          "ex-4.4-fifth",
          "Ending on a fifth, reached by a skip and by similar motion: three faults at once.",
          "D5 A4 C5 B4 D5 C5 E5 D5 C#5 A4",
          CF1,
          {
            fragment: false,
            findings: [
              "CP1.CAD.APPROACH",
              "CP1.CLOSE.INTERVAL",
              "CP1.CROSS_RELATION.TRITONE",
              "CP1.PERFECT.SIMILAR",
              "MEL.STEPWISE.SHARE",
            ],
          },
        ),
      ],
    },
  ],
  summary: [
    "Counterpoint above: major sixth to octave. Below: minor third to unison.",
    "Raise the seventh in the D, G and A modes.",
    "Approach the final by step.",
  ],
  drills: [MOTION_BY_EAR],
  sources: [
    "The cadence intervals: Fux/Mann p.28",
    "The raised seventh: Mann n.2 p.28",
    "Approach by step: rulebook CP1.CAD.APPROACH",
  ],
};
