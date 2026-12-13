/**
 * The Learn section's lessons (Brief §4 Learn, §5 Course A). Plain data: prose, short musical
 * examples and a drill per lesson. Every example states what it shows (interval names or
 * consonance classes), and learn.test.ts checks each statement against the theory layer, so a
 * lesson can never teach something the checker would contradict.
 *
 * Text is original, paraphrasing the sources; citations follow docs/source-review.md §1.
 * A lesson stays `draft` until the maintainer has reviewed it (roadmap decision 2, 2026-12-07).
 */
import type { Clef } from "../model/types";
import type { ConsonanceClass, Motion } from "../music/intervals";
import type { Step } from "../music/pitch";
import { lesson41, lesson42, lesson43, lesson44 } from "./unit4";
import { lesson51, lesson52, lesson53, lesson54 } from "./unit5";
import { lesson61, lesson62, lesson63 } from "./unit6";
import { lesson71, lesson72, lesson73 } from "./unit7";
import { lesson81, lesson82, lesson83 } from "./unit8";
import { lesson91, lesson92 } from "./unit9";
import {
  lesson101,
  lesson102,
  lesson103,
  lesson104,
  lesson105,
  lesson106,
  lesson107,
} from "./unit10";
import { lesson161, lesson162, lesson163 } from "./unit16";
import { lesson111, lesson112, lesson113, lesson114, lesson115, lesson116 } from "./unit11";
import { lesson121, lesson122, lesson123, lesson124, lesson125, lesson126 } from "./unit12";
import {
  lesson131,
  lesson132,
  lesson133,
  lesson134,
  lesson135,
  lesson136,
  lesson141,
  lesson142,
  lesson143,
  lesson144,
  lesson145,
  lesson146,
} from "./unit13";
import { lesson151, lesson152, lesson153, lesson154, lesson155, lesson156 } from "./unit15";
import { lesson21, lesson22, lesson23, lesson24, lesson31, lesson32, lesson33 } from "./units23";

export type LessonStatus = "draft" | "reviewed";

/** One paragraph. `**bold**` marks a term where it is defined. */
export type Paragraph = string;

export interface ExampleVoice {
  /**
   * Space-separated spelled pitches, one whole note per bar ("C4 E4"); or bars separated by "|",
   * each one whole note or two half notes, with "r" for the opening half rest ("r A4 | D5 C5").
   */
  notes: string;
  clef?: Clef;
  name?: string;
}

export interface Example {
  id: string;
  caption: string;
  /** Top voice first. One voice shows melodic intervals; two voices show harmonic ones. */
  voices: ExampleVoice[];
  /**
   * What the example shows, one entry per interval: per bar for two voices (upper against
   * lower), per move for one voice. Checked by learn.test.ts.
   */
  intervals?: string[];
  classes?: ConsonanceClass[];
  /** Show interval numbers under the score (two voices only). */
  showIntervals?: boolean;
  /**
   * A single line judged by the rules: as a counterpoint melody (melodic rules only) or as a
   * cantus. `findings` lists every rule it breaks (empty for a good line); checked by the tests.
   */
  line?: { kind: "melody" | "cantus"; final: Step };
  findings?: string[];
  verdict?: "good" | "faulty";
  /**
   * Two voices judged with every rule of their species (`findings` as above; default first
   * species). `cantus` says which voice is the cantus; a fragment skips the opening, cadence and
   * whole-line rules.
   */
  duo?: { final: Step; cantus: "upper" | "lower"; fragment: boolean; species?: 1 | 2 | 3 | 4 | 5 };
  /**
   * Linking the species (Unit 9): the duo is judged as an exercise that keeps this first-species
   * frame, or as the frame of this florid passage (its counterpoint in the fixture notation of
   * its species), so `findings` includes the LINK.* checks.
   */
  link?: { frame: string } | { passage: { species: 2 | 3 | 4 | 5; cpt: string } };
  /**
   * Course B: two voices in a key, judged by the Kennan profile. The voices are written as in
   * the tonal fixtures (one note per beat, bars separated by "|", an incomplete first bar is an
   * anacrusis). `harmony` is the reading Punctus shows under the staves, one numeral per beat
   * ("?" for a beat no chord explains), checked by the tests; `pins` the student's numerals
   * ("_" for none).
   */
  tonal?: {
    key: string;
    metre: string;
    cantus: "upper" | "lower";
    fragment?: boolean;
    pins?: string;
    harmony?: string;
    /** Florid counterpoint: the counterpoint's notes per cantus beat (2, 3 or 4). */
    ratio?: 2 | 3 | 4;
    /** Fourth species: the counterpoint's entering notes, each tied over the beat (Kennan p.65). */
    sync?: boolean;
    /** A chromatic exercise (rulebook-tonal-chromatic.md): applied chords are read. */
    chromatic?: boolean;
    /** A modulating exercise (rulebook-tonal-modulation.md): the key plan, "C major>G major". */
    keys?: string;
    /** Interior phrase ends, 1-based cantus notes (rulebook-tonal-harmonic-rhythm.md). */
    phrases?: number[];
    /**
     * Divided activity (rulebook-tonal-divided.md): the voices are written one token per pulse
     * ("-" holds, "r" an opening rest), on this 1:1 basis (one note per beat, bars by "|").
     */
    divided?: { pulse: 2 | 3 | 4; upper: string; lower: string };
    /**
     * Freer rhythm (rulebook-tonal-rhythm.md): both voices are written one token per pulse, at
     * `ratio` pulses a beat ("-" holds, "r" an opening rest), as in fixtures/tonal-rhythm.json.
     */
    rhythm?: boolean;
    /**
     * A mixed-ratio florid line (rulebook-tonal-mixed.md): both voices in beat notation, as
     * fixtures/tonal-mixed.json ("C4:2+D4+E4" an eighth and two sixteenths, "-" holds).
     */
    figures?: boolean;
    /**
     * A single melodic line (rulebook-tonal-melody.md): one voice in the format of
     * fixtures/tonal-melody.json (one token a pulse, "-" holds, the final's bar held to its end).
     * `cantus` is ignored.
     */
    melody?: boolean;
    /**
     * A sequence exercise (rulebook-tonal-sequence.md): the statement length in beats, so that
     * the sequential licence applies (§3).
     */
    sequence?: number;
  };
  /**
   * Three voices (rulebook-three-voice.md), top first, written as in fixtures/three-voice-first.json:
   * modal settings give a final (one whole note per bar), tonal ones a key and a metre (one note
   * per beat, bars by "|"). `profile` judges it; `harmony` and `pins` as for `tonal`.
   */
  three?: {
    cantus: "upper" | "middle" | "lower";
    profile: "fux-literal" | "strict-fux-2v" | "kennan-tonal-1to1";
    final?: Step;
    key?: string;
    metre?: string;
    fragment?: boolean;
    pins?: string;
    harmony?: string;
    /** Species 2-5: one voice moves, written "x/d" by bar (fixtures/three-voice-species.json). */
    species?: 2 | 3 | 4 | 5;
    /**
     * Kennan's later exercises (rulebook-three-voice-kennan.md): the voices one token per pulse
     * ("-" holds), as in fixtures/three-voice-kennan.json; `basis` the given 1:1 setting
     * (suspension, convert), `numerals` the given chords (middle).
     */
    kennan?: {
      kind: "suspension" | "convert" | "middle" | "below";
      pulse: 2 | 3 | 4;
      basis?: { upper: string; middle: string; lower: string };
      numerals?: string;
      edit?: ("upper" | "middle" | "lower")[];
    };
  };
  /**
   * Four voices after Fux (rulebook-four-voice.md), soprano first, written as in
   * fixtures/four-voice.json: one whole note per bar, the moving voice "x/d" by bar.
   */
  four?: {
    cantus: "soprano" | "alto" | "tenor" | "bass";
    profile: "fux-literal" | "strict-fux-2v";
    final: Step;
    species?: 2 | 3 | 4 | 5;
    moving?: "soprano" | "alto" | "tenor" | "bass";
    /** The species combined (Fig.204): the half-note and quarter parts; `moving` holds the
     * ligatures. */
    halves?: "soprano" | "alto" | "tenor" | "bass";
    quarters?: "soprano" | "alto" | "tenor" | "bass";
    fragment?: boolean;
  };
  /** The motion between each pair of bars (two voices). Checked by the tests. */
  motions?: Motion[];
  /** Show motion labels between the bars. */
  showMotion?: boolean;
}

/** A line for "find the weak spot": the rules find exactly one place to point at. */
export interface SpotLine {
  kind: "melody" | "cantus";
  final: Step;
  notes: string;
}

export type DrillKind =
  /** Name the generic number: second, third … */
  | "number"
  /** Name number and quality: major third, perfect fifth … */
  | "name"
  /** Perfect consonance, imperfect consonance or dissonance. */
  | "class"
  /** Point at the weak spot in a line (uses `lines`, not `pool`). */
  | "spot"
  /** Contrary, similar, parallel or oblique, between two bars in two voices. */
  | "motion"
  /** Pick the note that carries a florid bar's frame (Fux's figures; uses no `pool`). */
  | "frame"
  /** Name the mode of a scale or cantus, perhaps transposed (lesson 3.3; uses no `pool`). */
  | "mode"
  /** A self-test: text questions, multiple choice (docs/self-tests.md; uses `quiz`, no `pool`). */
  | "quiz";

export interface DrillSpec {
  kind: DrillKind;
  /** The intervals the drill may ask, by name ("M3", "P12"). */
  pool: string[];
  /** Harmonic (together), melodic (one after the other) or a mix. */
  presentation: "harmonic" | "melodic" | "mixed";
  /** "score": see and hear it; "ear": hear it only, the score appears after answering. */
  sense: "score" | "ear";
  questions: number;
  title: string;
  lines?: SpotLine[];
  /** "Find the frame": the species of Fux's figures to ask about (default all). */
  species?: (2 | 3 | 4 | 5)[];
  /** "quiz": the self-test to ask (fixtures/self-tests.json, e.g. "ST-K3"). */
  quiz?: string;
}

export interface Lesson {
  id: string;
  title: string;
  status: LessonStatus;
  /** Sections in order: a heading, then paragraphs and examples. */
  sections: { heading?: string; body: (Paragraph | { example: Example })[] }[];
  summary: string[];
  drills: DrillSpec[];
  sources: string[];
}

export interface Unit {
  id: number;
  /** Course A (species counterpoint, modal) or B (tonal counterpoint, Kennan). Default A. */
  course?: "A" | "B";
  title: string;
  blurb: string;
  lessons: Lesson[];
}

const SIMPLE_POOL = [
  "P1",
  "m2",
  "M2",
  "m3",
  "M3",
  "P4",
  "A4",
  "d5",
  "P5",
  "m6",
  "M6",
  "m7",
  "M7",
  "P8",
];
const CONSONANT_EAR_POOL = [
  "P1",
  "m3",
  "M3",
  "P5",
  "m6",
  "M6",
  "P8",
  "m2",
  "M2",
  "P4",
  "A4",
  "m7",
  "M7",
];

const lesson11: Lesson = {
  id: "1.1",
  title: "Counting intervals",
  status: "draft",
  sections: [
    {
      body: [
        "An **interval** is the distance between two notes. Counterpoint is mostly about intervals: the ones each voice moves by, and the ones the voices make against each other.",
        "To find the **number** of an interval, count the letter names from one note to the other, counting both ends. From C up to E you pass C, D and E: three letters, so the interval is a **third**. From C up to G is a fifth.",
        {
          example: {
            id: "ex-1.1-count",
            caption: "C to E, a third; C to G, a fifth; C to C, an octave.",
            voices: [{ notes: "E4 G4 C5" }, { notes: "C4 C4 C4" }],
            intervals: ["M3", "P5", "P8"],
            showIntervals: true,
          },
        },
        "Two notes on the same letter and in the same octave make a **unison** (1). Eight letters, C up to the next C, make an **octave** (8). In between are the second, third, fourth, fifth, sixth and seventh.",
      ],
    },
    {
      heading: "Together or one after the other",
      body: [
        "When two voices sound at the same time, the interval between them is **harmonic** (a vertical interval). When one voice moves from one note to the next, the distance it moves is **melodic**. Both are counted the same way.",
        {
          example: {
            id: "ex-1.1-melodic",
            caption: "One voice moving: up a second, up a third, down a fifth.",
            voices: [{ notes: "D4 E4 G4 C4" }],
            intervals: ["M2", "m3", "P5"],
          },
        },
        "The direction does not change the number. A down to D and D up to A are both fifths. When it matters, say which way: a fifth down, a step up.",
        "A melodic second is called a **step**. Anything larger is a **skip** or **leap**. Strict counterpoint is built mostly from steps, with skips used carefully (Unit 2).",
      ],
    },
  ],
  summary: [
    "Count letter names, including both ends: C–E is a third.",
    "Same letter: unison. Eight letters: octave.",
    "Harmonic intervals sound together; melodic intervals follow each other in one voice.",
    "A second is a step; a third or more is a skip.",
  ],
  drills: [
    {
      kind: "number",
      pool: SIMPLE_POOL,
      presentation: "mixed",
      sense: "score",
      questions: 8,
      title: "Count the interval",
    },
  ],
  sources: ["General music theory; no single source."],
};

const lesson12: Lesson = {
  id: "1.2",
  title: "Major, minor and perfect",
  status: "draft",
  sections: [
    {
      body: [
        "The number counts letters. The **quality** counts semitones, and it tells two thirds apart: C–E spans four semitones and is a **major third**; D–F spans three and is a **minor third**.",
        {
          example: {
            id: "ex-1.2-thirds",
            caption: "A major third, then two minor thirds.",
            voices: [{ notes: "E4 F4 Eb4" }, { notes: "C4 D4 C4" }],
            intervals: ["M3", "m3", "m3"],
            showIntervals: true,
          },
        },
        "Intervals fall into two families. Unisons, fourths, fifths and octaves are **perfect** in their normal size. Seconds, thirds, sixths and sevenths come in a **major** (larger) and a **minor** (smaller) size.",
        "A perfect or major interval made one semitone larger is **augmented**. A perfect or minor interval made one semitone smaller is **diminished**.",
      ],
    },
    {
      heading: "Semitones in each interval",
      body: [
        "Unison 0. Minor second 1, major second 2. Minor third 3, major third 4. Perfect fourth 5. Augmented fourth or diminished fifth 6. Perfect fifth 7. Minor sixth 8, major sixth 9. Minor seventh 10, major seventh 11. Octave 12.",
        "Between natural notes (the white keys), every fourth and fifth is perfect except one pair. F up to B is an **augmented fourth**, and B up to F is a **diminished fifth**. Both span six semitones, three whole tones, so the pair is called the **tritone**. Strict counterpoint treats it with great care.",
        {
          example: {
            id: "ex-1.2-tritone",
            caption: "A perfect fifth, then the two tritones: F–B and B–F.",
            voices: [{ notes: "A4 B4 F5" }, { notes: "D4 F4 B4" }],
            intervals: ["P5", "A4", "d5"],
            showIntervals: true,
          },
        },
      ],
    },
    {
      heading: "Spelling matters",
      body: [
        "On a keyboard C–E and C–F♭ are the same two keys. As written they are different intervals: C–E is a major third, while C–F♭ is a diminished fourth, because it spans four letters. Counterpoint judges intervals as written, so Punctus always reads the spelling, never just the sound.",
        {
          example: {
            id: "ex-1.2-spelling",
            caption: "The same sound spelled two ways: a major third and a diminished fourth.",
            voices: [{ notes: "E4 Fb4" }, { notes: "C4 C4" }],
            intervals: ["M3", "d4"],
            classes: ["imperfect", "dissonant"],
          },
        },
      ],
    },
  ],
  summary: [
    "Quality counts semitones: major, minor, perfect, augmented, diminished.",
    "1, 4, 5 and 8 are perfect; 2, 3, 6 and 7 are major or minor.",
    "F–B (augmented fourth) and B–F (diminished fifth) are the tritone.",
    "Intervals are named by their spelling, not only by their sound.",
  ],
  drills: [
    {
      kind: "name",
      pool: SIMPLE_POOL,
      presentation: "harmonic",
      sense: "score",
      questions: 8,
      title: "Name the interval",
    },
    {
      kind: "name",
      pool: ["m2", "M2", "m3", "M3", "P4", "P5", "m6", "M6", "P8"],
      presentation: "melodic",
      sense: "ear",
      questions: 8,
      title: "Name it by ear",
    },
  ],
  sources: [
    "General music theory; no single source.",
    "The tritone as a dissonance: Fux/Mann p.20, p.34.",
  ],
};

const lesson13: Lesson = {
  id: "1.3",
  title: "Compound intervals and inversion",
  status: "draft",
  sections: [
    {
      body: [
        "Intervals larger than an octave are **compound**. A ninth is a second plus an octave, a **tenth** is a third plus an octave, and a **twelfth** is a fifth plus an octave. To reduce one, take away 7 from the number: 10 − 7 = 3.",
        {
          example: {
            id: "ex-1.3-compound",
            caption: "A tenth and a twelfth: a third and a fifth with an octave added.",
            voices: [{ notes: "E5 G5" }, { notes: "C4 C4" }],
            intervals: ["M10", "P12"],
            showIntervals: true,
          },
        },
        "In two-voice counterpoint, a compound interval behaves like its simple form: a tenth is treated as a third, a twelfth as a fifth. That is why Punctus reports “consecutive fifths” for a fifth followed by a twelfth.",
      ],
    },
    {
      heading: "Inversion",
      body: [
        "To **invert** an interval, move the lower note up an octave (or the upper note down one). The two numbers always add up to 9: a third becomes a sixth, a second a seventh, a fourth a fifth.",
        "The quality flips too: major becomes minor and minor becomes major, augmented becomes diminished, and perfect stays perfect.",
        {
          example: {
            id: "ex-1.3-inversion",
            caption: "C–E is a major third; move the C up an octave and E–C is a minor sixth.",
            voices: [{ notes: "E4 C5" }, { notes: "C4 E4" }],
            intervals: ["M3", "m6"],
            showIntervals: true,
          },
        },
        "Inversion matters later, when a counterpoint written above a cantus is moved below it (invertible counterpoint), and it explains why thirds and sixths behave alike.",
      ],
    },
  ],
  summary: [
    "Beyond the octave, intervals are compound: take away 7 to reduce them.",
    "In two voices a compound interval acts like its simple form.",
    "Inverted numbers add to 9; major ↔ minor, augmented ↔ diminished, perfect stays perfect.",
  ],
  drills: [
    {
      kind: "name",
      pool: ["m3", "M3", "P5", "m6", "M6", "P8", "m10", "M10", "P12", "m13", "M13", "P15"],
      presentation: "harmonic",
      sense: "score",
      questions: 8,
      title: "Name the interval, compounds included",
    },
  ],
  sources: [
    "General music theory; no single source.",
    "Compound intervals treated as their simple forms: rulebook T.CONSONANCE.",
  ],
};

const lesson14: Lesson = {
  id: "1.4",
  title: "Consonance and dissonance",
  status: "draft",
  sections: [
    {
      body: [
        "Some intervals sound stable and blend; others sound tense and want to move. Strict counterpoint sorts every harmonic interval into three groups (Fux/Mann p.20).",
        "**Perfect consonances:** the unison, the perfect fifth and the octave, with their compounds. They are the most stable and the most hollow.",
        "**Imperfect consonances:** major and minor thirds and sixths, with their compounds. They are stable but fuller, and they give a line its warmth.",
        "**Dissonances:** everything else: seconds, sevenths, all augmented and diminished intervals, and the perfect fourth.",
        {
          example: {
            id: "ex-1.4-classes",
            caption: "Perfect, imperfect, dissonant: an octave, a sixth, a seventh.",
            voices: [{ notes: "D5 B4 C5" }, { notes: "D4 D4 D4" }],
            intervals: ["P8", "M6", "m7"],
            classes: ["perfect", "imperfect", "dissonant"],
            showIntervals: true,
          },
        },
      ],
    },
    {
      heading: "Why the fourth is a dissonance",
      body: [
        "The fourth surprises many students: it is the inversion of the fifth, and it sounds smooth on its own. In music for two voices, though, a fourth between the lowest voice and the voice above it was treated as a dissonance (Mann n.1 p.20; Kennan p.32). Between upper voices in larger textures it can be consonant, which is a matter for three-voice writing later.",
        {
          example: {
            id: "ex-1.4-fourth",
            caption: "A fifth and a fourth over the same bass note.",
            voices: [{ notes: "A4 G4" }, { notes: "D4 D4" }],
            intervals: ["P5", "P4"],
            classes: ["perfect", "dissonant"],
            showIntervals: true,
          },
        },
      ],
    },
    {
      heading: "What this means for the exercises",
      body: [
        "In first species, every harmonic interval must be a consonance. Later species let dissonance in, but only in controlled ways: passing on a weak beat in second species, prepared and resolved in fourth.",
        "Using consonances is not enough on its own. A line made only of perfect consonances sounds empty, and the rules in Unit 4 limit how they may follow each other. Imperfect consonances should be the majority.",
      ],
    },
  ],
  summary: [
    "Perfect consonances: unison, fifth, octave (and compounds).",
    "Imperfect consonances: thirds and sixths, major or minor (and compounds).",
    "Dissonances: seconds, sevenths, augmented and diminished intervals, and the fourth in two voices.",
    "First species uses consonances only, with imperfect ones in the majority.",
  ],
  drills: [
    {
      kind: "class",
      pool: [...SIMPLE_POOL, "m10", "M10", "P12"],
      presentation: "harmonic",
      sense: "score",
      questions: 10,
      title: "Perfect, imperfect or dissonant?",
    },
    {
      kind: "class",
      pool: CONSONANT_EAR_POOL,
      presentation: "harmonic",
      sense: "ear",
      questions: 10,
      title: "Sort them by ear",
    },
  ],
  sources: [
    "Fux/Mann p.20 (the three groups)",
    "Mann n.1 p.20; Kennan p.32 (the fourth in two voices)",
    "Fux/Mann p.27 (first species uses consonances only); p.28 (more imperfect than perfect consonances)",
  ],
};

export const UNITS: Unit[] = [
  {
    id: 1,
    title: "Intervals",
    blurb: "Count, name and hear intervals, and sort them into consonances and dissonances.",
    lessons: [lesson11, lesson12, lesson13, lesson14],
  },
  {
    id: 2,
    title: "Melody",
    blurb: "Steps and skips, recovering from a leap, range and climax: what makes a line singable.",
    lessons: [lesson21, lesson22, lesson23, lesson24],
  },
  {
    id: 3,
    title: "The cantus firmus",
    blurb: "The fixed melody every exercise is built on: how it begins, moves and ends.",
    lessons: [lesson31, lesson32, lesson33],
  },
  {
    id: 4,
    title: "First species",
    blurb: "Note against note: motion between the voices, parallels, openings and cadences.",
    lessons: [lesson41, lesson42, lesson43, lesson44],
  },
  {
    id: 5,
    title: "Second species",
    blurb:
      "Two notes against one: the weak beat, passing dissonance, and fifths between downbeats.",
    lessons: [lesson51, lesson52, lesson53, lesson54],
  },
  {
    id: 6,
    title: "Third species",
    blurb:
      "Four notes against one: passing and neighbour notes, the cambiata, and a stricter line.",
    lessons: [lesson61, lesson62, lesson63],
  },
  {
    id: 7,
    title: "Fourth species",
    blurb:
      "Syncopation: ties over the bar line, prepared and resolved suspensions, and the cadence.",
    lessons: [lesson71, lesson72, lesson73],
  },
  {
    id: 8,
    title: "Fifth species",
    blurb:
      "Florid counterpoint: the earlier species combined, eighths, decorated suspensions and the cadence.",
    lessons: [lesson81, lesson82, lesson83],
  },
  {
    id: 9,
    title: "Linking the species",
    blurb:
      "The note-against-note frame under every florid line: finding it, and elaborating it through the species.",
    lessons: [lesson91, lesson92],
  },
  {
    id: 13,
    title: "Three voices",
    blurb:
      "Fux's species in three voices: the full triad, parallels between every pair, hidden fifths by pair, the close, and one voice moving in each later species.",
    lessons: [lesson131, lesson132, lesson133, lesson134, lesson135, lesson136],
  },
  {
    id: 15,
    title: "Four voices",
    blurb:
      "Fux's species in four voices: which note to double, hidden fifths in the inner voices rather than the outer, and one voice moving in each later species.",
    lessons: [lesson151, lesson152, lesson153, lesson154, lesson155, lesson156],
  },
  {
    id: 16,
    course: "B",
    title: "The single line in a key",
    blurb:
      "Kennan's first step: a melody on its own, its shape and climax, the key at its start and end, the active tones, leaps, the harmony it implies and its rhythm.",
    lessons: [lesson161, lesson162, lesson163],
  },
  {
    id: 10,
    course: "B",
    title: "Note against note in a key",
    blurb:
      "Tonal counterpoint after Kennan: the harmony two voices imply, the chords to choose, how to open and close in a key, chromatic notes as applied chords, and modulation to a closely related key.",
    lessons: [lesson101, lesson102, lesson103, lesson104, lesson105, lesson106, lesson107],
  },
  {
    id: 11,
    course: "B",
    title: "Florid counterpoint in a key",
    blurb:
      "Kennan's second and third species: two, three and four notes against each beat, one chord per beat, the non-harmonic tones between, and a cantus in mixed values.",
    lessons: [lesson111, lesson112, lesson113, lesson114, lesson115, lesson116],
  },
  {
    id: 12,
    course: "B",
    title: "Syncopation in a key",
    blurb:
      "Kennan's fourth species: a note-against-note setting shifted by half a beat, its suspensions, anticipations and syncopated parallels; then the motion divided between the voices.",
    lessons: [lesson121, lesson122, lesson123, lesson124, lesson125, lesson126],
  },
  {
    id: 14,
    course: "B",
    title: "Three voices in a key",
    blurb:
      "Kennan's three voices: note against note (complete chords, doubling, the dissonances a chord explains), then suspensions, quicker notes shared among the voices, a middle voice between given outer voices, and two voices below a melody.",
    lessons: [lesson141, lesson142, lesson143, lesson144, lesson145, lesson146],
  },
];

export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);

export const findLesson = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id);
