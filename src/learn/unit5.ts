/**
 * Course A, Unit 5: second species (two notes against one). Every two-voice example is judged by
 * the second-species checker, and the tests prove that each example raises exactly the findings
 * listed. All examples are original (Punctus); the counterpoint is written with bar lines, "r"
 * being the opening half rest. Rules and sources: docs/rulebook-second-species.md.
 */
import type { DrillSpec, Example, Lesson } from "./content";
import type { Step } from "../music/pitch";
import type { Voice } from "../model/types";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";

const duo2 = (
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
    /** Clefs of the upper and lower staves, where the register needs them. */
    clefs?: [Voice["clef"], Voice["clef"]];
  },
): { example: Example } => {
  const cantus = opts.cantus ?? "lower";
  return {
    example: {
      id,
      caption,
      voices: [
        {
          notes: upper,
          name: cantus === "upper" ? "Cantus" : "Counterpoint",
          ...(opts.clefs ? { clef: opts.clefs[0] } : {}),
        },
        {
          notes: lower,
          name: cantus === "lower" ? "Cantus" : "Counterpoint",
          ...(opts.clefs ? { clef: opts.clefs[1] } : {}),
        },
      ],
      duo: { final: opts.final ?? "D", cantus, fragment: opts.fragment ?? true, species: 2 },
      findings: opts.findings ?? [],
      verdict: opts.verdict,
      showIntervals: true,
    },
  };
};

/** Sorting intervals: the downbeat test is "consonant or not". */
const CLASS_POOL = ["P1", "m2", "M2", "m3", "M3", "P4", "A4", "P5", "m6", "M6", "m7", "M7", "P8"];
const CLASS_BY_EYE: DrillSpec = {
  kind: "class",
  pool: CLASS_POOL,
  presentation: "harmonic",
  sense: "score",
  questions: 10,
  title: "Consonant or dissonant?",
};
const CLASS_BY_EAR: DrillSpec = { ...CLASS_BY_EYE, sense: "ear", title: "Hear the dissonance" };
const MOTION_BY_EYE: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};

export const lesson51: Lesson = {
  id: "5.1",
  title: "Two notes against one",
  status: "draft",
  sections: [
    {
      body: [
        "In **second species** the counterpoint has two half notes against each whole note of the cantus (Fux/Mann p.41). The first half of the bar is the **downbeat**, the second half the **weak beat**. The last bar holds one whole note, as in first species (p.42).",
        "Most of what you learned in Unit 4 still holds: the motion rules, the opening and closing intervals, and the cadence. What is new is the weak beat, which gives the line room to move and, for the first time, room for a dissonance.",
        duo2(
          "ex-5.1-whole",
          "A complete counterpoint above CF1. It begins after a half rest, every downbeat is consonant, and the four dissonances (the second half of bars 2, 3, 5 and 7) each pass by step. The marker at bars 8–9 is information only, as in Lesson 4.1.",
          "r D5 | A4 B4 | C5 D5 | E5 D5 | A4 B4 | C5 A4 | B4 C5 | D5 A4 | B4 C#5 | D5",
          CF1,
          { fragment: false, findings: ["CP1.CROSS_RELATION.TRITONE"], verdict: "good" },
        ),
      ],
    },
    {
      heading: "The beginning",
      body: [
        "The counterpoint may begin with a **half rest** in place of its first note, so that it enters on the weak beat (Fux/Mann p.45). Salzer and Schachter prefer this start (S&S p.39), and Jeppesen allows it (p.114). No source allows a rest anywhere else.",
        "The first note that sounds follows the first-species rule: a unison, fifth or octave above the cantus, a unison or octave below it (Fux/Mann p.28, p.31).",
      ],
    },
    {
      heading: "The downbeat is consonant",
      body: [
        "Every downbeat must be a consonance (Fux/Mann p.41; Jeppesen p.115; S&S p.40). The weak beat is freer. A consonant weak beat may be reached and left by step or by skip. A dissonant one has to pass by step, which is the subject of Lesson 5.2.",
        duo2(
          "ex-5.1-downbeat",
          "An augmented fourth on the downbeat of bar 2: in second species the downbeat must be consonant.",
          "D5 C5 | B4 A4 | G4 B4",
          "D4 F4 E4",
          { findings: ["CP2.VERT.DOWNBEAT_DISSONANCE"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "The cadence",
      body: [
        "Fux gives a formula for the next-to-last bar: a fifth on the downbeat, then the interval that leads to the final. With the cantus below, that is a sixth; with the cantus above, a third (Fux/Mann p.42). Bar 9 of the first example does exactly this: B4, a fifth over E4, then C♯5, the major sixth that opens to the octave.",
        "The second note of that bar is judged as the first-species cadence: a major sixth or minor third, with the seventh raised in the D, G and A modes (Lesson 4.4). Where the fifth would be diminished, Fux puts a sixth in its place (Fux/Mann p.46, Fig.37). Punctus's strict profile warns when the fifth is missing; the literal Fux profile counts it as an error.",
        "Jeppesen (p.114) and Salzer and Schachter (p.39) also allow a whole note in the next-to-last bar. The strict profile accepts it too; the literal Fux profile does not.",
        duo2(
          "ex-5.1-whole-note",
          "A counterpoint above CF1 with a whole note in bar 9: that bar ends as in first species, a major sixth to the octave.",
          "r A5 | D5 F5 | G5 F5 | E5 D5 | F5 D5 | C5 D5 | E5 D5 | A4 D5 | C#5 | D5",
          CF1,
          { fragment: false, verdict: "good" },
        ),
      ],
    },
  ],
  summary: [
    "Two half notes against each cantus note; one whole note in the last bar.",
    "You may begin with a half rest; the first sounding note is a perfect consonance.",
    "Every downbeat is consonant.",
    "Cadence: a fifth, then the sixth (cantus below) or third (cantus above), then the final.",
  ],
  drills: [CLASS_BY_EYE, CLASS_BY_EAR],
  sources: [
    "Two half notes against one: Fux/Mann p.41; the last bar: p.42, Fig.25",
    "The opening rest: Fux/Mann p.45; S&S p.39; Jeppesen p.114",
    "Consonant downbeats: Fux/Mann p.41; Jeppesen p.115; S&S p.40",
    "The cadence formula: Fux/Mann p.42, Fig.25; the diminished fifth replaced: p.46, Fig.37",
    "A whole note before the cadence: Jeppesen p.114; S&S p.39",
  ],
};

export const lesson52: Lesson = {
  id: "5.2",
  title: "Dissonance on the weak beat",
  status: "draft",
  sections: [
    {
      body: [
        "A dissonance may stand on the weak beat only as a **passing note**: it is approached by step from a consonance and left by step, in the same direction, to another consonance (Fux/Mann p.41; Jeppesen p.116; S&S p.40). In two voices a passing note fills in the space of a third.",
        duo2(
          "ex-5.2-passing",
          "C5 over D4 is a seventh, but it passes by step from D5 down to B4, both consonances.",
          "D5 C5 | B4 C5 | D5 C5",
          "D4 E4 F4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "Dissonances that do not pass",
      body: [
        "A dissonance that steps away and comes back, a **neighbour note**, is not allowed in second species. Salzer and Schachter keep it for third species (S&S p.40).",
        duo2(
          "ex-5.2-neighbour",
          "G4 over D4 is a fourth, a dissonance in two voices. It steps down from A4 and back up to A4: a neighbour note, not a passing note.",
          "A4 G4 | A4 D5 | C5 B4",
          "D4 F4 E4",
          { findings: ["CP2.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "A dissonance reached or left by a skip does not pass either.",
        duo2(
          "ex-5.2-skip",
          "C5 over D4 is a seventh, reached by a skip of a third from A4.",
          "A4 C5 | D5 A4 | G4 B4",
          "D4 F4 E4",
          { findings: ["CP2.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Consonant weak beats are free",
      body: [
        "None of this limits a consonant weak beat. It may be a neighbour note, or be left by a skip (S&S p.40).",
        duo2(
          "ex-5.2-consonant",
          "B4 over D4 is a major sixth, so the neighbour note A4–B4–A4 is fine. In bar 2, G4 is a fifth over C4, and the line may skip a fourth from it to C5.",
          "A4 B4 | A4 G4 | C5 B4",
          "D4 C4 E4",
          { verdict: "good" },
        ),
      ],
    },
  ],
  summary: [
    "A weak-beat dissonance must pass: by step in, by step out, in one direction, between two consonances.",
    "No dissonant neighbour notes and no skips to or from a dissonance.",
    "A consonant weak beat may step, skip or turn back.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "The passing note: Fux/Mann p.41; Jeppesen p.116; S&S p.40; Gauldin 16c p.30",
    "The dissonant neighbour kept for third species; consonant neighbours: S&S p.40",
  ],
};

export const lesson53: Lesson = {
  id: "5.3",
  title: "Fifths and octaves in second species",
  status: "draft",
  sections: [
    {
      body: [
        "The motion rules of first species (Lesson 4.3) now judge the move across each bar line: from the weak beat into the next downbeat. Inside a bar the cantus holds its note, so a move from downbeat to weak beat is oblique and cannot make parallels.",
        duo2(
          "ex-5.3-parallel",
          "A4 over D4 and B4 over E4 are both fifths: parallel fifths from the weak beat of bar 1 into the downbeat of bar 2.",
          "F4 A4 | B4 C5 | D5 C5",
          "D4 E4 F4",
          { findings: ["CP1.PERFECT.SIMILAR"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Fifths and octaves on successive downbeats",
      body: [
        "The ear still links one downbeat to the next. Fux counts the same perfect consonance on two downbeats in a row as faulty, because the half note between them does not hide it, and a skip of a third does not help (Fux/Mann p.43, Fig.26).",
        duo2(
          "ex-5.3-accented",
          "B4 over E4, then A4 over D4: fifths on two downbeats in a row. The skip of a third to G4 between them does not hide them.",
          "B4 G4 | A4 B4 | C5 E5",
          "E4 D4 C4",
          { findings: ["CP2.PERFECT.ACCENTED"], verdict: "faulty" },
        ),
        "A skip of a fourth or more on the weak beat does save them (Fux/Mann pp.43–44, Figs.27–30).",
        duo2(
          "ex-5.3-saved",
          "Octaves on the downbeats of bars 1 and 2, saved by the skip of a fourth from D5 down to A4.",
          "D5 A4 | B4 A4 | G4 E4",
          "D4 B3 C4",
          { verdict: "good" },
        ),
        "Later books are milder. Jeppesen asks only that they be used carefully (p.117), and Salzer and Schachter that they be avoided (pp.41–42). Punctus's strict profile follows Fux. The Renaissance profile gives a warning instead, with no saving skip, and so does the Salzer and Schachter profile unless the second perfect is reached by step in contrary motion and left by step in the same direction (S&S Ex.2-7).",
      ],
    },
    {
      heading: "Unisons and repeated notes",
      body: [
        "A unison on a downbeat is allowed only in the first and last bars (Jeppesen p.116; S&S p.41). On the weak beat it is allowed (Fux/Mann p.46; Jeppesen p.116; S&S p.41), but the voices should part cleanly: leave it by step, in the direction opposite to the one you came from.",
        duo2(
          "ex-5.3-unison",
          "F4 meets the cantus on the weak beat of bar 2, coming down from A4, and leaves by step upwards: a clean exit.",
          "F4 G4 | A4 F4 | G4 C5",
          "D4 F4 E4",
          { verdict: "good" },
        ),
        duo2(
          "ex-5.3-unison-skip",
          "The same unison left by a skip up to C5: the voices do not part cleanly (a warning).",
          "F4 G4 | A4 F4 | C5 B4",
          "D4 F4 E4",
          { findings: ["CP2.UNISON.WEAK_EXIT"], verdict: "faulty" },
        ),
        "The line should not repeat a note, within the bar or across the bar line (Jeppesen p.114; S&S p.42).",
        duo2(
          "ex-5.3-repeat",
          "A4 is repeated across the bar line from bar 1 to bar 2.",
          "F4 A4 | A4 D5 | C5 B4",
          "D4 F4 E4",
          { findings: ["CP2.MEL.REPEAT"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Parallels are judged from each weak beat into the next downbeat.",
    "The same fifth or octave on two downbeats in a row is faulty unless the weak beat skips a fourth or more.",
    "Unisons: not on an inner downbeat; on the weak beat, leave by step in the opposite direction.",
    "No repeated notes.",
  ],
  drills: [MOTION_BY_EYE],
  sources: [
    "Motion across the bar line: rulebook-second-species §3.3",
    "Fifths and octaves on successive downbeats: Fux/Mann p.43, Fig.26; saved by a skip of a fourth: pp.43–44, Figs.27–30; Jeppesen p.117; S&S pp.41–42",
    "Unisons: Fux/Mann p.46, Fig.36; Jeppesen p.116; S&S p.41",
    "Repeated notes: Jeppesen p.114; S&S p.42",
  ],
};

export const lesson54: Lesson = {
  id: "5.4",
  title: "Three notes against one (3:1)",
  status: "draft",
  sections: [
    {
      body: [
        "Fux closes his chapter on second species with **ternary time**: three half notes against each note of the cantus, in 3/2, the cantus in dotted whole notes (Fux/Mann p.49). He thought it too simple for a chapter of its own and gave one short example. The rules of two notes against one still hold; what changes is the middle of the bar.",
        'The first note of each bar is consonant. The **middle note may be dissonant**, but only as a passing note, "because all three of them move stepwise" (Fux/Mann p.49). The last note of the bar is consonant.',
        duo2(
          "ex-5.4-fux",
          "Fux's own example, Fig.46 (first two bars): A3 and C4 are a second and a fourth over the held G3, each passing by step between consonances. Fux leaves the unison at the end of bar 1 by a skip of a fifth; later writers prefer a step, so the strict profile warns.",
          "B3 A3 G3 | D4 C4 B3",
          "G3 G3",
          {
            final: "G",
            findings: ["CP2.UNISON.WEAK_EXIT"],
            verdict: "good",
            clefs: ["treble-8vb", "bass"],
          },
        ),
        duo2(
          "ex-5.4-passing",
          "C5 over D4 is a seventh and D5 over E4 another: both pass by step between consonances on the first and last notes of the bar.",
          "D5 C5 B4 | C5 D5 E5",
          "D4 E4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "What does not pass",
      body: [
        "A dissonance on the last note of the bar is not what Fux allows. Salzer and Schachter would accept a passing note there too (S&S pp.76–77); Jeppesen wants all three notes consonant (p.119). Your profile decides: the strict and Fux profiles follow Fux, and the Salzer and Schachter profile accepts it.",
        duo2(
          "ex-5.4-last",
          "C5 over D4 is a seventh on the last note of bar 1, passing up to D5.",
          "A4 B4 C5 | D5 C5 A4",
          "D4 F4",
          { findings: ["CP2.TERNARY.DISSONANT_BEAT"], verdict: "faulty" },
        ),
        "As in two notes against one, a dissonant neighbour note does not pass.",
        duo2(
          "ex-5.4-neighbour",
          "G4 over D4 is a fourth that steps down from A4 and back: a neighbour note.",
          "A4 G4 A4 | D5 C5 A4",
          "D4 F4",
          { findings: ["CP2.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "Fifths and octaves on successive downbeats are still heard. A skip of a fourth or more anywhere in the bar saves them, as in Lesson 5.3.",
        duo2(
          "ex-5.4-accented",
          "Octaves on the downbeats of bars 1 and 2, with only steps between them.",
          "D5 C5 B4 | C5 A4 G4",
          "D4 C4",
          { findings: ["CP2.PERFECT.ACCENTED"], verdict: "faulty" },
        ),
        duo2(
          "ex-5.4-saved",
          "The same octaves, saved by the skip of a fourth from D5 down to A4.",
          "D5 A4 B4 | C5 A4 G4",
          "D4 C4",
          { verdict: "good" },
        ),
      ],
    },
  ],
  summary: [
    "Three half notes against each cantus note, in 3/2.",
    "The first and last notes of the bar are consonant; the middle one may pass by step as a dissonance.",
    "The other rules of second species apply unchanged.",
  ],
  drills: [CLASS_BY_EYE],
  sources: [
    "Ternary time: Fux/Mann p.49, Fig.46",
    "Either weak beat: S&S pp.73, 76–77; every half note consonant: Jeppesen p.119",
    "Rules: rulebook-second-species §8",
  ],
};
