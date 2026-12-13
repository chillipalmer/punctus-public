/**
 * Course A, Units 2 (Melody) and 3 (The cantus firmus). Every line example names the findings
 * the app's own rules give it (an empty list for a good line), and learn.test.ts proves each
 * claim with the engine. Citations follow the rulebook (§3.5, §3.7) and exercise-generation.md §3.
 */
import type { Step } from "../music/pitch";
import type { Example, Lesson, SpotLine } from "./content";

const line = (
  id: string,
  caption: string,
  kind: "melody" | "cantus",
  final: Step,
  notes: string,
  findings: string[] = [],
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [{ notes }],
    line: { kind, final },
    findings,
    verdict: findings.length ? "faulty" : "good",
  },
});

const melody = (final: Step, notes: string): SpotLine => ({ kind: "melody", final, notes });
const cantus = (final: Step, notes: string): SpotLine => ({ kind: "cantus", final, notes });

/** Lines with exactly one weak spot each, for "find the weak spot" (checked by learn.test.ts). */
const MELODY_SPOTS: SpotLine[] = [
  melody("D", "D4 B4 A4 G4 F4 E4 D4"),
  melody("D", "D4 E4 D5 C5 A4 G4 F4 E4 D4"),
  melody("D", "D4 E4 F4 B4 A4 G4 F4 E4 D4"),
  melody("D", "D4 E4 F4 E4 G4 A4 C5 E4 F4 E4 D4"),
  melody("D", "D4 F4 E4 G4 A4 D4 C4 D4 E4 F4 E4 D4"),
  melody("D", "D4 F4 A4 B4 A4 G4 F4 E4 D4"),
  melody("D", "D4 E4 G4 F4 G4 A4 B4 A4 G4 F4 E4 D4"),
  melody("D", "D4 F4 G4 C5 B4 A4 G4 F4 E4 D4"),
];

const CANTUS_SPOTS: SpotLine[] = [
  cantus("D", "D4 F4 E4 G4 F4 A4 G4 F4 E4 C4 D4"),
  cantus("D", "D4 F4 E4 F4 E4 A4 G4 F4 E4 D4"),
  cantus("D", "D4 A4 G4 F4 E4 G4 F4 E4 D4"),
  cantus("D", "D4 F4 E4 G4 G4 A4 G4 F4 E4 D4"),
  cantus("D", "D4 F4 E4 F4 B4 A4 G4 F4 E4 D4"),
];

export const lesson21: Lesson = {
  id: "2.1",
  title: "Steps and skips",
  status: "draft",
  sections: [
    {
      body: [
        "Strict counterpoint imitates singing. A voice moves most easily by **step**, so steps are the normal way to move, and skips are accents that stand out against them (Kennan p.20; Belkin p.8).",
        line(
          "ex-2.1-good",
          "Mostly steps, with one skip of a third that the line fills in afterwards.",
          "melody",
          "D",
          "D4 E4 F4 A4 G4 F4 E4 D4",
        ),
        "Only some skips are allowed in a counterpoint: the third, the perfect fourth and fifth, the octave, and the minor sixth going up. Everything else is out (Fux/Mann p.35, p.37, p.79; Mann n.1): every augmented or diminished interval, including the tritone; the major sixth; the minor sixth going down; sevenths; and anything wider than an octave. These are hard to sing in tune, and in this style they sound out of place.",
      ],
    },
    {
      heading: "Three skips that are not allowed",
      body: [
        line(
          "ex-2.1-tritone",
          "F up to B is a tritone (an augmented fourth): forbidden.",
          "melody",
          "D",
          "D4 E4 F4 B4 A4 G4 F4 E4 D4",
          ["MEL.INTERVAL.FORBIDDEN"],
        ),
        line(
          "ex-2.1-sixth",
          "D up to B is a major sixth: forbidden in the counterpoint.",
          "melody",
          "D",
          "D4 B4 A4 G4 F4 E4 D4",
          ["MEL.INTERVAL.FORBIDDEN"],
        ),
        line(
          "ex-2.1-seventh",
          "E up to D is a minor seventh: forbidden.",
          "melody",
          "D",
          "D4 E4 D5 C5 A4 G4 F4 E4 D4",
          ["MEL.INTERVAL.FORBIDDEN"],
        ),
        "Repeating a note is not a skip, but it stops the line. Use it rarely, and never three times in a row (Mann n.3 p.29).",
      ],
    },
  ],
  summary: [
    "Move mostly by step; skips are the exception.",
    "Allowed skips: thirds, the perfect fourth and fifth, the octave, the minor sixth up.",
    "Never: augmented or diminished intervals, the major sixth, the minor sixth down, sevenths, more than an octave.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: MELODY_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 6,
      title: "Find the weak spot",
    },
  ],
  sources: [
    "Allowed and forbidden skips: Fux/Mann p.35, p.37, p.79; Mann n.1 (rulebook MEL.INTERVAL.FORBIDDEN)",
    "Steps as the norm: Kennan p.20; Belkin p.8",
    "Repetition: Mann n.3 p.29",
  ],
};

export const lesson22: Lesson = {
  id: "2.2",
  title: "After a leap",
  status: "draft",
  sections: [
    {
      body: [
        "A large skip leaves a gap in the line, and the ear wants it filled. After a leap of a fifth or more, **turn back**: move in the opposite direction, preferably by step (Mann n.1; Kennan p.15).",
        line(
          "ex-2.2-recovered",
          "A falls a fifth to D, then the line climbs back by step.",
          "melody",
          "D",
          "D4 F4 E4 G4 A4 D4 E4 F4 G4 F4 E4 D4",
        ),
        line(
          "ex-2.2-unrecovered",
          "The same leap, but the line keeps falling: the gap is left open.",
          "melody",
          "D",
          "D4 F4 E4 G4 A4 D4 C4 D4 E4 F4 E4 D4",
          ["MEL.LEAP.RECOVERY"],
        ),
      ],
    },
    {
      heading: "Two skips in a row",
      body: [
        "Two skips in the same direction are heard together, as one chord. They are acceptable only when they spell a major or minor triad, or split an octave into a fourth and a fifth, and then the line should turn (Gauldin 16c p.18; Kennan p.14). Other pairs, such as two fourths, are avoided (Mann n.1; S&S pp.6–7).",
        line(
          "ex-2.2-triad",
          "D–F–A outlines a D minor triad, and the line turns back down.",
          "melody",
          "D",
          "D4 F4 A4 G4 F4 E4 D4",
        ),
        line(
          "ex-2.2-noturn",
          "The same triad, but the line keeps climbing to B.",
          "melody",
          "D",
          "D4 F4 A4 B4 A4 G4 F4 E4 D4",
          ["MEL.LEAP.OUTLINE_NO_TURN"],
        ),
        line(
          "ex-2.2-fourths",
          "Two fourths in one direction: no triad, and the outer notes D–C make a seventh.",
          "melody",
          "D",
          "D4 G4 C5 B4 A4 G4 F4 E4 D4",
          ["MEL.LEAP.CONSECUTIVE_SAME_DIR", "MEL.OUTLINE.DISSONANT"],
        ),
        "Three skips in a row, in any directions, make the line jumpy; Punctus suggests breaking them up with a step (S&S p.7).",
      ],
    },
  ],
  summary: [
    "After a leap of a fifth or more, turn back, preferably by step.",
    "Two skips one way must outline a triad (or a fourth plus a fifth), and then turn.",
    "Avoid three skips in a row.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: MELODY_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 6,
      title: "Find the weak spot",
    },
  ],
  sources: [
    "Turning after a leap: Mann n.1; Kennan p.15",
    "Two skips in one direction: Mann n.1; S&S pp.6–7; Kennan p.14; Gauldin 16c p.18 (the rule as decided for Punctus is in exercise-generation.md §3.1)",
    "Three skips in a row: S&S p.7",
  ],
};

export const lesson23: Lesson = {
  id: "2.3",
  title: "Range and high point",
  status: "draft",
  sections: [
    {
      body: [
        "A good line has a shape: it rises to a **high point** (the climax) and comes back down. The high point is strongest when it is reached only once; a line that touches the same top note again loses its focus (Kennan p.7).",
        line(
          "ex-2.3-climax",
          "One high point, C, reached once near the middle.",
          "melody",
          "D",
          "D4 F4 E4 G4 A4 C5 B4 A4 G4 F4 E4 D4",
        ),
        line(
          "ex-2.3-twice",
          "The line reaches A twice, so neither one stands out.",
          "melody",
          "D",
          "D4 F4 A4 G4 A4 F4 E4 D4",
          ["MEL.CLIMAX.REPEATED"],
        ),
        "In the counterpoint this is a suggestion rather than a rule: Fux himself sometimes returns to the top note. In a cantus firmus it is a firm rule (Unit 3).",
      ],
    },
    {
      heading: "How wide",
      body: [
        "Fux keeps each voice within the five lines of its clef (Fux/Mann p.79). Punctus warns when a line spans more than a tenth and marks it as an error beyond a twelfth (Kennan p.11).",
        "Do not make the leading tone (the note a semitone below the final) the high point: the ear hears it as pulling up to the final, not as a peak (S&S p.8).",
      ],
    },
  ],
  summary: [
    "One clear high point, reached once.",
    "Keep the range within about a tenth.",
    "The leading tone makes a poor high point.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: MELODY_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 6,
      title: "Find the weak spot",
    },
  ],
  sources: [
    "One high point: Kennan p.7",
    "Range: Fux/Mann p.79; Kennan p.11 (thresholds are Punctus defaults)",
    "Leading tone as high point: S&S p.8",
  ],
};

export const lesson24: Lesson = {
  id: "2.4",
  title: "Outlines",
  status: "draft",
  sections: [
    {
      body: [
        "The ear also hears the **outline** of a line: the distance from where a run in one direction starts to where it turns. Even when every move is allowed, the outline can be a dissonance.",
        "A stepwise run from F up to B outlines a tritone. If the line turns back at B, the tritone stands out; if it carries on to C, it is absorbed (Mann n.9 p.35).",
        line(
          "ex-2.4-tritone",
          "F–G–A–B, then back: the run outlines a tritone.",
          "melody",
          "D",
          "D4 E4 G4 F4 G4 A4 B4 A4 G4 F4 E4 D4",
          ["MEL.OUTLINE.TRITONE"],
        ),
        line(
          "ex-2.4-through",
          "The same run carried on to C: the tritone passes.",
          "melody",
          "D",
          "D4 E4 G4 F4 G4 A4 B4 C5 B4 A4 G4 F4 E4 D4",
        ),
      ],
    },
    {
      heading: "Dissonant outlines with a skip",
      body: [
        "When a run that contains a skip outlines a second, a seventh, a ninth or an augmented interval, it creates a tension the simple style cannot resolve (S&S pp.7–8; Gauldin 16c p.19).",
        line(
          "ex-2.4-seventh",
          "D rises to C with a skip on the way: the run outlines a seventh.",
          "melody",
          "D",
          "D4 F4 G4 C5 B4 A4 G4 F4 E4 D4",
          ["MEL.OUTLINE.DISSONANT"],
        ),
        "Punctus does not flag the diminished fifth outline, which Fux uses himself and Gauldin calls less serious.",
      ],
    },
  ],
  summary: [
    "Check where each run starts and where it turns.",
    "A stepwise tritone should continue past its top (or bottom).",
    "A run with a skip should not outline a dissonance.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: MELODY_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 8,
      title: "Find the weak spot",
    },
  ],
  sources: ["Stepwise tritone: Mann n.9 p.35", "Dissonant outlines: S&S pp.7–8; Gauldin 16c p.19"],
};

export const lesson31: Lesson = {
  id: "3.1",
  title: "What a cantus firmus is",
  status: "draft",
  sections: [
    {
      body: [
        "A **cantus firmus** (fixed song) is a short melody in whole notes that a counterpoint is written against. In every exercise it is given and locked; your job is the other voice. Later you will also compose your own.",
        "Because it is the framework for everything else, a cantus is plainer than a counterpoint: usually 8 to 16 notes, mostly steps, with a single high point (S&S p.4).",
        line(
          "ex-3.1-cf1",
          "An original cantus in the D mode, one of the exercise cantus in Punctus.",
          "cantus",
          "D",
          "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
        ),
      ],
    },
    {
      heading: "Beginning and ending",
      body: [
        "A cantus begins and ends on the **final** of its mode, in the same octave (S&S p.9). It ends by step down from the note above the final, like a singer coming to rest, as all of Fux's cantus firmi do. The note before that is reached by step or by a third, not by a larger leap (S&S p.9).",
        line(
          "ex-3.1-endup",
          "This one ends C–D, rising to the final instead of falling to it.",
          "cantus",
          "D",
          "D4 F4 E4 G4 F4 A4 G4 F4 E4 C4 D4",
          ["CF.END.STEP_DOWN"],
        ),
        "The rising ending is left for the counterpoint: against a cantus ending 2–1, the counterpoint usually approaches the final from below, through the leading tone.",
      ],
    },
  ],
  summary: [
    "A cantus is a plain melody in whole notes, 8 to 16 notes long.",
    "It begins and ends on the final, in the same octave.",
    "It ends by step down to the final.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: CANTUS_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 5,
      title: "Find the weak spot in the cantus",
    },
  ],
  sources: [
    "Length: S&S p.4",
    "Beginning, ending and the note before the last: S&S p.9; Fux's cantus firmi (rulebook CF.ENDS.TONIC, CF.END.STEP_DOWN, CF.END.LEAP_BEFORE)",
  ],
};

export const lesson32: Lesson = {
  id: "3.2",
  title: "The shape of a cantus",
  status: "draft",
  sections: [
    {
      body: [
        "Everything in Unit 2 applies to a cantus, a little more strictly:",
        "**One high point.** The highest note appears once (S&S p.5; Jeppesen p.110). Punctus also asks that it not come right at the beginning or the end, where it cannot shape the line.",
        line(
          "ex-3.2-twice",
          "A appears twice as the highest note.",
          "cantus",
          "D",
          "D4 F4 A4 G4 F4 A4 G4 F4 E4 D4",
          ["CF.CLIMAX.SINGLE"],
        ),
        line(
          "ex-3.2-early",
          "The high point comes on the second note, so the line has nowhere to go.",
          "cantus",
          "D",
          "D4 A4 G4 F4 E4 G4 F4 E4 D4",
          ["CF.CLIMAX.POSITION"],
        ),
        "**A few skips.** Two to four skips give the line some life without breaking it up (S&S p.6). After a leap larger than a third, change direction.",
        line(
          "ex-3.2-noskips",
          "All steps: correct, but there is nothing to remember it by.",
          "cantus",
          "D",
          "D4 E4 F4 G4 A4 G4 F4 E4 D4",
          ["CF.LEAP.COUNT"],
        ),
      ],
    },
    {
      heading: "Variety",
      body: [
        "No repeated notes, no pitch more than three times, and no back-and-forth patterns such as E–F–E–F (S&S pp.8–9; Jeppesen p.111).",
        line(
          "ex-3.2-sequence",
          "F–E–F–E rocks back and forth instead of going somewhere.",
          "cantus",
          "D",
          "D4 F4 E4 F4 E4 A4 G4 F4 E4 D4",
          ["CF.SEQUENCE"],
        ),
        "A cantus may use both sixths and the descending minor sixth, which a counterpoint may not (S&S p.4), but most good cantus firmi never need them.",
        line(
          "ex-3.2-model",
          "An original cantus in the A mode: steps, three skips, each turned, one high point.",
          "cantus",
          "A",
          "A3 C4 B3 D4 C4 E4 D4 C4 B3 A3",
        ),
      ],
    },
  ],
  summary: [
    "One high point, away from the ends.",
    "Two to four skips; turn after a large one.",
    "No repeats, no back-and-forth, no note used too often.",
  ],
  drills: [
    {
      kind: "spot",
      pool: [],
      lines: CANTUS_SPOTS,
      presentation: "melodic",
      sense: "score",
      questions: 5,
      title: "Find the weak spot in the cantus",
    },
  ],
  sources: [
    "High point: S&S p.5; Jeppesen p.110",
    "Number of skips: S&S p.6",
    "Repetition and patterns: S&S pp.8–9; Jeppesen p.111",
    "Intervals in a cantus: S&S p.4 (rulebook §3.7; exercise-generation.md §3)",
  ],
};

/** One octave of a mode as a one-voice example (lesson 3.3). */
const scale = (
  id: string,
  caption: string,
  notes: string,
  intervals: string[],
): { example: Example } => ({
  example: { id, caption, voices: [{ notes }], intervals },
});

export const lesson33: Lesson = {
  id: "3.3",
  title: "The modes",
  status: "draft",
  sections: [
    {
      body: [
        "Every cantus in Course A belongs to a **mode**. Fux defines a mode as an octave set apart from the others by where its semitones fall (Fux 1725 p.143). On the white keys the semitones are always E–F and B–C; start the octave on another note and they come at other places in it, so the scale sounds different.",
        "The note a mode starts from is its **final**. A melody in the mode ends there, which is why a cantus begins and ends on the final (Lesson 3.1).",
      ],
    },
    {
      heading: "Six modes",
      body: [
        "Fux counts six modes, on D, E, F, G, A and C, and no more (pp.143–144, 222). Count the steps up from the final and note where the two semitones fall: that is what tells the modes apart.",
        scale(
          "ex-3.3-d",
          "The D mode: semitones between 2–3 (E–F) and 6–7 (B–C).",
          "D4 E4 F4 G4 A4 B4 C5 D5",
          ["M2", "m2", "M2", "M2", "M2", "m2", "M2"],
        ),
        scale(
          "ex-3.3-e",
          "The E mode: semitones between 1–2 (E–F) and 5–6 (B–C).",
          "E4 F4 G4 A4 B4 C5 D5 E5",
          ["m2", "M2", "M2", "M2", "m2", "M2", "M2"],
        ),
        scale(
          "ex-3.3-f",
          "The F mode: semitones between 4–5 (B–C) and 7–8 (E–F).",
          "F4 G4 A4 B4 C5 D5 E5 F5",
          ["M2", "M2", "M2", "m2", "M2", "M2", "m2"],
        ),
        scale(
          "ex-3.3-g",
          "The G mode: semitones between 3–4 (B–C) and 6–7 (E–F).",
          "G3 A3 B3 C4 D4 E4 F4 G4",
          ["M2", "M2", "m2", "M2", "M2", "m2", "M2"],
        ),
        scale(
          "ex-3.3-a",
          "The A mode: semitones between 2–3 (B–C) and 5–6 (E–F).",
          "A3 B3 C4 D4 E4 F4 G4 A4",
          ["M2", "m2", "M2", "M2", "m2", "M2", "M2"],
        ),
        scale(
          "ex-3.3-c",
          "The C mode: semitones between 3–4 (E–F) and 7–8 (B–C).",
          "C4 D4 E4 F4 G4 A4 B4 C5",
          ["M2", "M2", "m2", "M2", "M2", "M2", "m2"],
        ),
        "Fux mostly calls the modes by their letters. The Greek names were applied differently by different authors, and he says the order and the names matter little (p.231). The customary names, which his translator Mizler gives (1742), are D Dorian, E Phrygian, F Lydian, G Mixolydian, A Aeolian and C Ionian; Punctus uses the letters and gives these names alongside.",
      ],
    },
    {
      heading: "A fifth and a fourth",
      body: [
        "Each mode's octave is made of a fifth from the final with a fourth above it: D–A and A–D in the D mode (p.144). The fifth above the final is the mode's other main note. In a fugue the answer keeps to these bounds, a matter for later, and Fux makes a fugue's first cadence on the fifth (p.149).",
        "The E mode is the exception. Its fifth, B, makes a poor place to rest: a cadence there would need D♯, which is too foreign to the mode, so Fux puts the first cadence of an E-mode fugue on the sixth, C (p.149). Its final cadence is unusual too, as you will see in first species.",
      ],
    },
    {
      heading: "Transposed modes",
      body: [
        "A mode can be moved to another final, as long as a signature keeps its semitones in the same places. Fux lists such **transpositions** for each mode, written with sharps or flats in the signature: the D mode on G with one flat, on A with one sharp, on E with two sharps, and so on (pp.222–226). A transposed mode is the same mode in another place, not a new one (p.223).",
        scale(
          "ex-3.3-d-on-g",
          "The D mode on G: with B♭ the semitones fall between 2–3 (A–B♭) and 6–7 (E–F), just as in the D mode.",
          "G4 A4 Bb4 C5 D5 E5 F5 G5",
          ["M2", "m2", "M2", "M2", "M2", "m2", "M2"],
        ),
        "So to name the mode of a melody, find its final (its last note), read the signature, and count up from the final to where the semitones fall.",
      ],
    },
    {
      heading: "Authentic and plagal",
      body: [
        "Many older authors count twelve modes: each of the six as an **authentic** mode, its fifth below its fourth, and again as a **plagal** mode, the fourth below the fifth, so that the melody lies around the final rather than above it (pp.221, 226–227). The authors did not agree on what really sets a plagal mode apart, and Fux notes that even Palestrina cared little for the distinction (pp.227–230).",
        "His advice, given as counsel rather than a rule, is to set the plagal modes aside and work with the six modes and their transpositions (p.230). Punctus does the same: it checks the final, the cadence and that the notes belong to the mode, not whether a line is authentic or plagal.",
      ],
    },
  ],
  summary: [
    "A mode is an octave told apart by where its two semitones fall.",
    "Fux's six modes are on D, E, F, G, A and C.",
    "The octave is a fifth from the final plus a fourth above it.",
    "A transposed mode keeps its semitones in place with a signature.",
    "Fux sets the plagal modes aside.",
  ],
  drills: [
    {
      kind: "mode",
      pool: [],
      presentation: "melodic",
      sense: "score",
      questions: 8,
      title: "Name the mode",
    },
  ],
  sources: [
    "What a mode is, the six modes, fifth and fourth: Fux 1725 pp.143–145",
    "Transpositions, authentic and plagal, Fux's advice, order and names: Fux 1725 pp.221–231 (De Modis)",
    "E-mode first cadence on the sixth: Fux 1725 p.149",
    "The customary names: Mizler 1742, footnote to the modes chapter",
  ],
};
