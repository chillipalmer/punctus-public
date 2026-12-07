/**
 * Course A, Unit 6: third species (four notes against one). Every two-voice example is judged by
 * the third-species checker, and the tests prove that each example raises exactly the findings
 * listed. All examples are original (Punctus), taken from fixtures/third-species.json; the
 * counterpoint is written with bar lines, "r" being the opening quarter rest. Rules and sources:
 * docs/rulebook-third-species.md.
 */
import type { DrillSpec, Example, Lesson } from "./content";
import type { Step } from "../music/pitch";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";

const duo3 = (
  id: string,
  caption: string,
  upper: string,
  lower: string,
  opts: {
    cantus?: "upper" | "lower";
    fragment?: boolean;
    findings?: string[];
    verdict: "good" | "faulty";
    final?: Step;
  },
): { example: Example } => {
  const cantus = opts.cantus ?? "lower";
  return {
    example: {
      id,
      caption,
      voices: [
        { notes: upper, name: cantus === "upper" ? "Cantus" : "Counterpoint" },
        { notes: lower, name: cantus === "lower" ? "Cantus" : "Counterpoint" },
      ],
      duo: { final: opts.final ?? "D", cantus, fragment: opts.fragment ?? true, species: 3 },
      findings: opts.findings ?? [],
      verdict: opts.verdict,
      showIntervals: true,
    },
  };
};

const CLASS_POOL = ["P1", "m2", "M2", "m3", "M3", "P4", "A4", "P5", "m6", "M6", "m7", "M7", "P8"];
const CLASS_BY_EAR: DrillSpec = {
  kind: "class",
  pool: CLASS_POOL,
  presentation: "harmonic",
  sense: "ear",
  questions: 10,
  title: "Hear the dissonance",
};
const MOTION_BY_EYE: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};

export const lesson61: Lesson = {
  id: "6.1",
  title: "Four notes against one",
  status: "draft",
  sections: [
    {
      body: [
        "In **third species** the counterpoint has four quarter notes against each whole note of the cantus (Fux/Mann p.50). The first quarter is the **downbeat**. The third quarter is **relatively strong**: weaker than the downbeat, stronger than the second and fourth quarters, which are **weak** (S&S p.56). The last bar holds one whole note.",
        "The quick notes let the line move further and more smoothly than before, and they bring new ways to use dissonance (Lesson 6.2).",
        duo3(
          "ex-6.1-whole",
          "A complete counterpoint above CF1. It begins after a quarter rest, every downbeat is consonant, and each dissonance moves by step or is a lower neighbour; bar 9 ends with a cambiata (Lesson 6.2) that puts the leading tone C♯5 on the last quarter. The marker at bars 7–8 is information only, as in Lesson 4.1.",
          "r A4 B4 C5 | D5 C5 A4 B4 | C5 D5 E5 D5 | E5 F5 G5 E5 | D5 C5 D5 E5 | F5 E5 C5 D5 | E5 D5 E5 B4 | C5 B4 C5 D5 | E5 D5 B4 C#5 | D5",
          CF1,
          { fragment: false, findings: ["CP1.CROSS_RELATION.TRITONE"], verdict: "good" },
        ),
      ],
    },
    {
      heading: "The beginning",
      body: [
        "As in second species, the counterpoint may begin after a rest, here of one quarter (Fux/Mann p.53, Mann's note 5; S&S p.56; Cherubini p.16). Jeppesen occasionally allows two or three quarters (p.119); the Renaissance profile follows him, the strict profile does not.",
        duo3(
          "ex-6.1-rest",
          "A rest of two quarters: longer than the strict profile allows.",
          "r r A4 B4",
          "D4",
          { findings: ["CP3.RHYTHM.REST"], verdict: "faulty" },
        ),
        "The first note that sounds is a perfect consonance, as before: a unison, fifth or octave above the cantus, a unison or octave below (Fux/Mann p.28, p.31).",
      ],
    },
    {
      heading: "The downbeat is consonant",
      body: [
        "Every downbeat must be consonant (Fux/Mann p.50; Jeppesen p.123; S&S p.56; Cherubini p.15).",
        duo3("ex-6.1-downbeat", "E4 over D4 is a second, on the downbeat.", "E4 F4 G4 A4", "D4", {
          findings: ["CP3.VERT.DOWNBEAT_DISSONANCE"],
          verdict: "faulty",
        }),
      ],
    },
    {
      heading: "Below the cantus, and the cadence",
      body: [
        "The cadence is judged on the **last quarter** of the next-to-last bar: a major sixth below the final's octave with the cantus below, a minor third with the cantus above, and the seventh raised in the D, G and A modes (Lesson 4.4). Salzer and Schachter ask for the leading tone on that fourth quarter (S&S p.68), as Fux's own examples end.",
        duo3(
          "ex-6.1-below",
          "A complete counterpoint below CF1. In bar 9 the fourth B3 on the third quarter passes between two consonances, which Fux allows and the Renaissance profile does not (Lesson 6.2); C♯4 on the last quarter is the minor third that leads to the final.",
          CF1,
          "r D3 F3 E3 | D3 E3 F3 G3 | A3 B3 C4 A3 | G3 A3 B3 C4 | D4 C4 A3 B3 | C4 D4 C4 A3 | B3 C4 E4 C4 | D4 E4 F4 D4 | C4 A3 B3 C#4 | D4",
          { cantus: "upper", fragment: false, verdict: "good" },
        ),
        "Jeppesen also allows two half notes or a whole note in the next-to-last bar (p.119). Fux and Salzer and Schachter keep quarters there (Fux/Mann Figs.53–54; S&S p.56), and so does the strict profile.",
      ],
    },
  ],
  summary: [
    "Four quarters against each cantus note; one whole note in the last bar.",
    "You may begin with a quarter rest; the first sounding note is a perfect consonance.",
    "Every downbeat is consonant; the third quarter is relatively strong.",
    "The cadence falls on the last quarter of the next-to-last bar.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "Four quarters against one: Fux/Mann p.50; the beat hierarchy: S&S p.56",
    "The opening rest: Fux/Mann p.53, Mann's note 5; S&S p.56; Cherubini p.16; Jeppesen p.119",
    "Consonant downbeats: Fux/Mann p.50; Jeppesen p.123; S&S p.56; Cherubini p.15",
    "The leading tone on the fourth quarter: S&S p.68; Fux/Mann Figs.53–54",
    "Halves or a whole note before the cadence: Jeppesen p.119",
  ],
};

export const lesson62: Lesson = {
  id: "6.2",
  title: "Dissonance in quarters",
  status: "draft",
  sections: [
    {
      body: [
        "A dissonance on the second or fourth quarter must be reached by step and left by step (Fux/Mann p.50; Jeppesen p.125; S&S pp.56–58; Cherubini p.15). The **passing note**, which goes on in the same direction, is allowed by every source.",
        duo3(
          "ex-6.2-passing",
          "C5 in bar 1 (a seventh over D4) and E5 in bar 2 (a seventh over F4) each pass by step between two consonances.",
          "D5 C5 B4 A4 | D5 E5 F5 D5 | C5 B4 C5 G4",
          "D4 F4 E4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "The third quarter",
      body: [
        "The sources disagree about a dissonance on the relatively strong third quarter. Fux allows it when it passes by step and the second and fourth quarters on either side are consonant, so that it fills in a third between them (Fux/Mann pp.50–51). Jeppesen finds no such dissonance in Palestrina and wants the third quarter consonant (pp.123–124). The strict profile follows Fux; the Renaissance profile follows Jeppesen.",
        duo3(
          "ex-6.2-third-passing",
          "C5 on the third quarter is a seventh over D4. It passes from B4 to D5, both consonant: Fux's case.",
          "A4 B4 C5 D5",
          "D4",
          { verdict: "good" },
        ),
        duo3(
          "ex-6.2-third-neighbour",
          "The same C5 turns back to B4: a neighbour note on the third quarter, which no profile allows.",
          "A4 B4 C5 B4",
          "D4",
          { findings: ["CP3.VERT.THIRD_BEAT"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Neighbour notes",
      body: [
        "A dissonant **neighbour note** steps away and comes back. Fux shows none (Jeppesen p.124 notes this). Jeppesen allows the **lower** neighbour, which is very common in Palestrina, but not the upper one (pp.124–125). Salzer and Schachter allow both (S&S p.58). The strict profile follows Jeppesen.",
        duo3(
          "ex-6.2-lower",
          "G4 over D4 is a fourth, a dissonance in two voices. It is a lower neighbour of A4.",
          "A4 G4 A4 B4",
          "D4",
          { verdict: "good" },
        ),
        duo3(
          "ex-6.2-upper",
          "C5 over D4 is a seventh, an upper neighbour of B4.",
          "B4 C5 B4 A4",
          "D4",
          { findings: ["CP3.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "A dissonance reached or left by a skip is still wrong; Cherubini knew the older masters sometimes did it and rejects it in strict counterpoint (pp.15–16).",
        duo3(
          "ex-6.2-skip",
          "G4, the fourth over D4, is reached by a skip of a third from B4.",
          "B4 G4 A4 B4",
          "D4",
          { findings: ["CP3.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "The cambiata",
      body: [
        "One dissonance may be left by a skip: the **cambiata**, or changing note. From a consonance the line steps down to a dissonance on a weak quarter, skips a third further down to a consonance, then rises by step, so that the dissonance's resolution comes two notes late (Fux/Mann p.51; Jeppesen p.125; S&S pp.62–63).",
        duo3(
          "ex-6.2-cambiata",
          "D5, then C5 (a seventh over D4), a skip down to A4, then B4 and C5: a cambiata.",
          "D5 C5 A4 B4 | C5 B4 C5 G4",
          "D4 E4",
          { verdict: "good" },
        ),
        "Salzer and Schachter also accept the figure upside down, rising (S&S p.63). Fux and Jeppesen describe only the falling form, and all three profiles follow them.",
        duo3(
          "ex-6.2-cambiata-up",
          "A4, then B4 (the augmented fourth over F4), a skip up to D5, then C5 and B4: an ascending cambiata. The marker at bar 1 is information only.",
          "A4 B4 D5 C5 | B4 C5 D5 E5",
          "F4 G4",
          {
            findings: ["CP3.CAMBIATA.UP", "CP1.CROSS_RELATION.TRITONE"],
            verdict: "faulty",
            final: "F",
          },
        ),
      ],
    },
  ],
  summary: [
    "A dissonance on a weak quarter is reached and left by step.",
    "Passing notes are always allowed; the strict profile allows lower neighbours, not upper ones.",
    "A dissonant third quarter must pass between two consonances (Fux), or is not allowed at all (Jeppesen).",
    "The cambiata is the one dissonance that may be left by a skip of a third down.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "Weak-quarter dissonance: Fux/Mann p.50; Jeppesen p.125; S&S pp.56–58; Cherubini pp.15–16",
    "The third quarter: Fux/Mann pp.50–51, Figs.48–49; Jeppesen pp.123–124; S&S p.57",
    "Neighbour notes: Jeppesen pp.124–125; S&S p.58",
    "The cambiata: Fux/Mann p.51, Fig.50; Jeppesen p.125; S&S pp.62–63",
  ],
};

export const lesson63: Lesson = {
  id: "6.3",
  title: "Fifths, octaves and the line in quarters",
  status: "draft",
  sections: [
    {
      body: [
        "As in second species, the motion rules of first species judge the move across each bar line, from the last quarter into the next downbeat.",
        duo3(
          "ex-6.3-parallel",
          "A4 over D4 and B4 over E4 are both fifths: parallel fifths across the bar line.",
          "D5 C5 B4 A4 | B4 C5 B4 G4",
          "D4 E4",
          { findings: ["CP1.PERFECT.SIMILAR"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "A few notes are not enough",
      body: [
        "One or two quarters between two fifths or two octaves do not hide them. Salzer and Schachter reject the same perfect consonance from the third quarter to the next downbeat, and from the second quarter when the second consonance is reached by a skip (S&S p.64); Cherubini says that neither one nor two quarters save them (p.16). With three quarters between, on successive downbeats, they are acceptable (S&S p.64; Jeppesen p.126).",
        duo3(
          "ex-6.3-near",
          "A4 on the third quarter is a fifth over D4, and B4 on the next downbeat a fifth over E4: one quarter between them does not hide them. The skip up from A4 also earns a suggestion (below).",
          "F4 G4 A4 D5 | B4 C5 B4 G4",
          "D4 E4",
          { findings: ["CP3.PERFECT.NEAR", "CP3.MEL.SKIP_UP_FROM_ACCENTED"], verdict: "faulty" },
        ),
        duo3(
          "ex-6.3-near-ok",
          "A4 on the second quarter is a fifth, but B4 is reached by step from C5, so nothing stresses the second fifth.",
          "B4 A4 D5 C5 | B4 C5 B4 G4",
          "D4 E4",
          { verdict: "good" },
        ),
        "Salzer and Schachter also warn against the same perfect interval on more than two downbeats in a row (S&S pp.64–65).",
        duo3(
          "ex-6.3-run",
          "Fifths on the downbeats of bars 1, 2 and 3. The marker at bar 2 is information only.",
          "A4 B4 C5 D5 | C5 F4 G4 A4 | B4 C5 B4 G4",
          "D4 F4 E4",
          {
            findings: ["CP3.PERFECT.DOWNBEAT_RUN", "CP1.CROSS_RELATION.TRITONE"],
            verdict: "faulty",
          },
        ),
      ],
    },
    {
      heading: "Unisons and repeated notes",
      body: [
        "A unison is not allowed on an inner downbeat (Jeppesen pp.125–126; S&S p.63). On the other quarters it is fine.",
        duo3(
          "ex-6.3-unison",
          "E4 meets the cantus on the downbeat of bar 2.",
          "B4 A4 G4 F4 | E4 F4 G4 A4",
          "D4 E4",
          { findings: ["CP3.VERT.UNISON_DOWNBEAT"], verdict: "faulty" },
        ),
        "No source repeats a quarter, and the strict profile counts a repeated note as an error (Jeppesen p.111).",
        duo3("ex-6.3-repeat", "F4 twice at the start of the bar.", "F4 F4 E4 D4", "D4", {
          findings: ["CP3.MEL.REPEAT"],
          verdict: "faulty",
        }),
      ],
    },
    {
      heading: "A stricter line",
      body: [
        "Jeppesen asks for the melodic rules to be kept more strictly in quick notes (p.119). Punctus reports these as suggestions in the strict profile and as warnings in the Renaissance profile:",
        "**No upward skip from an accented quarter** (the first or third; Jeppesen p.120).",
        duo3("ex-6.3-skip-up", "B4 on the third quarter skips up to D5.", "B4 A4 B4 D5", "D4", {
          findings: ["CP3.MEL.SKIP_UP_FROM_ACCENTED"],
          verdict: "faulty",
        }),
        "**A skip of a third down from a weak quarter is followed by a step up** (Jeppesen p.121, note), as in the cambiata.",
        duo3(
          "ex-6.3-third-down",
          "D5 on the fourth quarter skips down to B4, and the line goes on down to A4.",
          "A4 B4 C5 D5 | B4 A4 B4 C5",
          "D4 E4",
          { findings: ["CP3.MEL.LOWER_THIRD_RECOVERY"], verdict: "faulty" },
        ),
        "**Two skips in one direction**, even when they outline a chord (Jeppesen p.119); this one is a warning.",
        duo3("ex-6.3-two-skips", "F5, D5, A4: two skips down in a row.", "F5 D5 A4 B4", "D4", {
          findings: ["MEL.LEAP.CONSECUTIVE_STRICT"],
          verdict: "faulty",
        }),
        "**No skip after a long run in the same direction** (S&S p.65).",
        duo3(
          "ex-6.3-run-skip",
          "Four notes up by step from A4 to D5, then a skip up to F5.",
          "A4 B4 C5 D5 | F5 E5 D5 C5",
          "D4 A3",
          { findings: ["CP3.MEL.LEAP_AFTER_RUN"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Parallels are judged across each bar line.",
    "The same fifth or octave a quarter or two before the next downbeat is still a parallel.",
    "No more than two downbeats in a row on the same perfect interval.",
    "No unison on an inner downbeat, and no repeated notes.",
    "In quarters: no upward skip from an accented quarter, recover a third down by a step up, and avoid two skips one way.",
  ],
  drills: [MOTION_BY_EYE],
  sources: [
    "Motion across the bar line: rulebook-third-species §3.3",
    "Fifths and octaves a few notes apart: S&S p.64; Cherubini p.16; Jeppesen p.126",
    "On successive downbeats: S&S pp.64–65",
    "Unisons: Jeppesen pp.125–126; S&S p.63",
    "Repeated notes: Jeppesen p.111",
    "The stricter line: Jeppesen pp.119–121; S&S p.65",
  ],
};
