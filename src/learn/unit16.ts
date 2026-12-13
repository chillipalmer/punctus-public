/**
 * Course B, Unit 16: the single melodic line in a key, after Kennan ch.2
 * (docs/rulebook-tonal-melody.md). It comes first in Course B: every line of tonal counterpoint
 * is first a good melody. Every example is one of the original melodies of
 * fixtures/tonal-melody.json (the models TM1 to TM8 and their variants), judged by the Kennan
 * profile; the tests prove that each raises exactly the findings listed. Kennan's own melodies
 * are under copyright and are never shown here.
 */
import type { DrillSpec, Example, Lesson } from "./content";

/** The leaps of a melody, heard one after the other. */
const LEAPS: DrillSpec = {
  kind: "name",
  pool: ["m3", "M3", "P4", "P5", "m6", "M6", "P8"],
  presentation: "melodic",
  sense: "score",
  questions: 8,
  title: "Name the leap",
};
/** The awkward and the forbidden leaps beside the good ones (Kennan pp.13-15). */
const AWKWARD: DrillSpec = {
  kind: "name",
  pool: ["M2", "m3", "P4", "A4", "d5", "P5", "m7", "M7"],
  presentation: "melodic",
  sense: "ear",
  questions: 8,
  title: "Hear the awkward leaps",
};

/** In a tonal sequence the figure keeps its numbers but not always its qualities (p.16). */
const QUALITIES: DrillSpec = {
  kind: "name",
  pool: ["m2", "M2", "m3", "M3", "P4", "A4", "d5", "P5"],
  presentation: "melodic",
  sense: "ear",
  questions: 8,
  title: "Same number, other quality",
};

const mel = (
  id: string,
  caption: string,
  key: string,
  metre: string,
  melody: string,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [{ notes: melody, name: "Melody" }],
    tonal: { key, metre, cantus: "upper", melody: true },
    findings,
    verdict,
  },
});

const TM1 =
  "C4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 - B3 - | C4 - - - - - - -";
const TM2 =
  "E4 - C4 - B3 A3 | G#3 - A3 - B3 C4 | D4 - E4 - F4 - | E4 - A4 - G#4 A4 | B4 - D5 - C5 B4 | C5 - B4 - G#4 - | A4 - - - - -";
const TM3 = "D5 - B4 C5 - A4 | B4 - G4 A4 - F#4 | G4 - E4 C4 - B3 | A3 - C4 B3 - A3 | G3 - - - - -";
const TM4 = "F4 G4 A4 F4 | C5 - A4 - | D5 C5 Bb4 A4 | G4 - C5 - | D5 C5 D5 E5 | F5 - - -";
const C = "TML.CONTOUR";

/**
 * A two-voice sequence (rulebook-tonal-sequence.md), in the divided format of
 * fixtures/tonal-sequence.json: one token a pulse on the 1:1 basis, the statement `sb` beats long.
 */
const seq = (
  id: string,
  caption: string,
  key: string,
  metre: string,
  pulse: 2 | 3 | 4,
  sb: number,
  basis: { upper: string; lower: string },
  upper: string,
  lower: string,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: upper, name: "Upper voice" },
      { notes: lower, name: "Lower voice" },
    ],
    tonal: {
      key,
      metre,
      cantus: "upper",
      fragment: true,
      divided: { pulse, ...basis },
      sequence: sb,
    },
    findings,
    verdict,
  },
});

export const lesson161: Lesson = {
  id: "16.1",
  title: "A melody in a key: its shape, its start and its end",
  status: "draft",
  sections: [
    {
      body: [
        "Course B follows Kennan's book Counterpoint, which teaches the counterpoint of the eighteenth century, the style of Bach and Handel. Counterpoint is the art of combining melodic lines so that each is good in itself and the lines are independent yet belong together (Kennan pp.1–3). In this style the lines are heard together as clear, strong chord progressions: the vertical side matters as much as the horizontal.",
        "Course A was **strict** counterpoint, in the manner of Fux: a cantus in whole notes, no metre and no implied harmony. Course B is **free** counterpoint: the same species, but in a metre and in a key, with every beat implying a chord (Kennan pp.3–4).",
        "Before two voices, one. Kennan begins tonal counterpoint with the **single melodic line** (ch.2), because every voice of a contrapuntal texture must first be a good melody in itself. Here you write melodies of four to eight bars in a key and a metre, on the same grid of quicker notes as the later stages: a note may last one pulse or be held across several.",
        "A good melody has a **sense of direction** and, usually, a **climax**: a high point reached once (Kennan pp.5–7). Punctus names the shape of each melody you write, in Kennan's terms, as a note under the feedback. It is not a mark: Kennan asks for melodies of different shapes (p.18), and the name helps you vary them.",
        mel(
          "ex-16.1-arch",
          "An arch: the line climbs by steps and small leaps to D5 on the downbeat of bar 4, then falls to the tonic through the leading tone. Kennan finds a high point late in the line the most usual arrangement.",
          "C major",
          "4/4",
          TM1,
          [C],
          "good",
        ),
        mel(
          "ex-16.1-rising",
          "A rising line: the lowest note first, the highest, the tonic F5, last. Kennan finds this shape relatively infrequent.",
          "F major",
          "2/4",
          TM4,
          [C],
          "good",
        ),
        mel(
          "ex-16.1-falling",
          "A falling line in 6/8, three eighths a beat: from D5 down to G3, a figure stated twice in sequence on the way.",
          "G major",
          "6/8",
          TM3,
          [C],
          "good",
        ),
        mel(
          "ex-16.1-dip",
          "A dip, then a climb above the start: down to the raised seventh G♯3, up to D5, and back to the tonic.",
          "A minor",
          "3/4",
          TM2,
          [C],
          "good",
        ),
      ],
    },
    {
      heading: "One high point",
      body: [
        "If the melody is to have a climax, it should reach its highest note only once (Kennan p.7). A line that keeps coming back to the same top note loses its shape.",
        mel(
          "ex-16.1-climax",
          "The rising line with F5 in bar 3 as well as at the end: the high point comes twice.",
          "F major",
          "2/4",
          "F4 G4 A4 F4 | C5 - A4 - | F5 C5 Bb4 A4 | G4 - C5 - | D5 C5 D5 E5 | F5 - - -",
          ["TML.CLIMAX.REPEATED", C],
          "good",
        ),
        "Melodies of the period mostly keep within a **twelfth** (Kennan p.11); fugue subjects usually within an octave.",
        mel(
          "ex-16.1-range",
          "From C4 to A5, a thirteenth: wider than the twelfth.",
          "C major",
          "4/4",
          "C4 - E4 - G4 - C5 - | E5 - D5 C5 B4 C5 D5 E5 | F5 - E5 D5 C5 - A5 - | G5 - F5 E5 D5 - B4 - | C5 - - - - - - -",
          ["TML.RANGE", C],
          "faulty",
        ),
      ],
    },
    {
      heading: "Start and end in the key",
      body: [
        "The key is established **at or near the beginning** (Kennan p.10). Punctus asks that the first note or the note on the first downbeat belong to the tonic chord.",
        mel(
          "ex-16.1-open",
          "The arch begun on D4, held over the first downbeat: nothing at the start says C major.",
          "C major",
          "4/4",
          "D4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 - B3 - | C4 - - - - - - -",
          ["TML.OPEN.TONIC", C],
          "faulty",
        ),
        "The melody ends with **tonic harmony on a strong beat**: the first or third beat of four, the first of two or three (p.10). In the exercises the final always falls on the downbeat of the last bar. It may be the tonic, or the third or fifth of the tonic chord.",
        mel(
          "ex-16.1-end",
          "The arch ending on D4, the supertonic: no tonic harmony at the end.",
          "C major",
          "4/4",
          "C4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 E4 - C4 - | D4 - - - - - - -",
          ["TML.END.TONIC", C],
          "faulty",
        ),
      ],
    },
    {
      heading: "Which notes stand out",
      body: [
        "Some notes of a melody sound more important than others. Kennan lists eight reasons (p.8): a note is the **highest or lowest** of a phrase; it comes **first or last**; it is **longer**; it is **repeated**, at once or later; it falls on a **strong beat**; it is **accented**; it is a **chord tone** rather than a non-harmonic tone; or it belongs to a **step-progression**.",
        "A **step-progression** is a stepwise line made of notes that are usually not next to each other. The pull of the second is strong enough that the ear joins them across the notes between (Kennan p.8). In C major, the line E5 C5 F5 D5 G5 E5 hides two rising lines, E, F, G and C, D, E. Step-progressions give a melody direction; when one runs through a whole phrase, it outlines the phrase's skeleton. Many fine melodies have none.",
      ],
    },
  ],
  summary: [
    "Every voice of counterpoint is first a melody: give it a direction and, usually, one high point.",
    "Kennan's shapes: an arch (high point early, in the middle or, most often, late), a dip and return, a dip and a climb above the start, a line rising or falling throughout, a line pivoting around one note. Vary them.",
    "Keep within a twelfth.",
    "Make the key clear at the start, and end with tonic harmony on a strong beat.",
  ],
  drills: [LEAPS],
  sources: [
    "Kennan pp.5–7 (contour and climax)",
    "Kennan p.10 (the key at the start, tonic harmony at the end on a strong beat)",
    "Kennan p.11 (range); p.18 (assignments)",
  ],
};

export const lesson162: Lesson = {
  id: "16.2",
  title: "Active tones, leaps and rhythm in a melody",
  status: "draft",
  sections: [
    {
      heading: "Active tones",
      body: [
        "Some degrees of the scale are **active**: they pull towards a neighbour. The leading tone rises to the tonic, the fourth degree falls to the third, the sixth to the fifth (Kennan pp.11–12). The leading tone may also fall in a descending scale (8–7–6), and it may leap to another note of the dominant seventh, as long as the last note of that series resolves by its own tendency.",
        mel(
          "ex-16.2-lt",
          "The arch ending B3 E4: the leading tone leaps away from the tonic and nothing resolves it.",
          "C major",
          "4/4",
          "C4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 - B3 - | E4 - - - - - - -",
          ["TML.ACTIVE.LT", C],
          "faulty",
        ),
        mel(
          "ex-16.2-series",
          "Ending C4 B3 D4 C4: the leading tone leaps to D4, another active tone, and the series resolves from its last note to the tonic.",
          "C major",
          "4/4",
          "C4 - E4 - G4 - F4 E4 | D4 - G4 - E4 F4 G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 C4 B3 D4 | C4 - - - - - - -",
          [C],
          "good",
        ),
        "The fourth and sixth degrees pull more gently. Punctus makes a suggestion when one of them steps up without a rising scale bringing the line there.",
        mel(
          "ex-16.2-tendency",
          "In bar 2 the fourth degree F4, reached by a leap, rises to G4 rather than falling to E4.",
          "C major",
          "4/4",
          "C4 - E4 - G4 - F4 E4 | D4 - A4 - F4 - G4 A4 | G4 F4 E4 F4 G4 A4 B4 C5 | D5 - - - C5 B4 A4 G4 | A4 G4 F4 E4 D4 - B3 - | C4 - - - - - - -",
          ["TML.ACTIVE.TENDENCY", C],
          "good",
        ),
      ],
    },
    {
      heading: "Minor",
      body: [
        "In minor a melody uses the **melodic** form of the scale: the raised sixth and seventh going up to the tonic, the lowered ones coming down (Kennan pp.12–14). The **augmented second** between the lowered sixth and the raised seventh is avoided, except where the line outlines a diminished seventh chord (Ex.18).",
        mel(
          "ex-16.2-aug2",
          "F4 to G♯4: an augmented second, awkward and unvocal. It also counts as a leap after a step.",
          "A minor",
          "3/4",
          "E4 - C4 - B3 A3 | G#3 - A3 - B3 C4 | D4 - E4 - F4 - | G#4 - A4 - G#4 A4 | B4 - D5 - C5 B4 | C5 - B4 - G#4 - | A4 - - - - -",
          ["TN.MEL.INTERVAL", "TN2.MEL.STEP_LEAP", C],
          "faulty",
        ),
        mel(
          "ex-16.2-dim7",
          "G♯4 F4 D4 B3 outlines the diminished seventh chord, so its augmented second is allowed.",
          "A minor",
          "3/4",
          "E4 - A4 - C5 B4 | A4 - G#4 - B4 - | G#4 F4 D4 B3 C4 - | D4 C4 B3 A3 G#3 - | A3 - - - - -",
          [C],
          "good",
        ),
        mel(
          "ex-16.2-six",
          "The raised sixth F♯4 falls to E4: in a falling line the sixth is lowered.",
          "A minor",
          "3/4",
          "E4 - C4 - B3 A3 | G#3 - A3 - B3 C4 | D4 - E4 - F#4 - | E4 - A4 - G#4 A4 | B4 - D5 - C5 B4 | C5 - B4 - G#4 - | A4 - - - - -",
          ["TN.MINOR.SIX_SEVEN", C],
          "faulty",
        ),
      ],
    },
    {
      heading: "Leaps",
      body: [
        "Two or more leaps in the same direction should **outline a chord** (Kennan pp.14–15), unless the last note is heard as a non-harmonic tone and resolves by step at once. After a large leap, a sixth or more, the line usually turns.",
        mel(
          "ex-16.2-leaps",
          "D4 G4 C5: two fourths upward outline no chord, and C5 goes on down by a third.",
          "C major",
          "4/4",
          "C4 - E4 - D4 - G4 - | C5 - A4 - G4 - E4 - | F4 - E4 - D4 - B3 - | C4 - - - - - - -",
          ["TN2.MEL.LEAPS", C],
          "faulty",
        ),
        mel(
          "ex-16.2-leaps-resolved",
          "The same leaps, but C5 falls at once to B4: D4 G4 B4 is the dominant, and C5 is heard as a non-harmonic tone that resolves.",
          "C major",
          "4/4",
          "C4 - E4 - D4 - G4 - | C5 B4 A4 G4 F4 - E4 - | D4 E4 F4 E4 D4 - B3 - | C4 - - - - - - -",
          [C],
          "good",
        ),
        "A **leap followed by a step** is better than a step followed by a leap in the same direction (p.15). The faster the notes, the worse it is, most of all from the last quick note of one beat into the next beat. In slower notes it is weak only over the bar line.",
        mel(
          "ex-16.2-step-leap",
          "Eighths E4 F4 G4, then a leap of a fourth up into the next downbeat.",
          "C major",
          "4/4",
          "C4 - E4 - D4 E4 F4 G4 | C5 - B4 - A4 G4 F4 E4 | D4 E4 F4 D4 B3 - - - | C4 - - - - - - -",
          ["TN2.MEL.STEP_LEAP", C],
          "faulty",
        ),
      ],
    },
    {
      heading: "The harmony a melody implies",
      body: [
        "Even a single line implies harmony, about a chord a beat in these exercises, and a note outside the implied chord should be a non-harmonic tone that resolves: a passing tone, a neighbour, an appoggiatura and so on (Kennan p.14; the kinds are on pp.39–43). Punctus shows the most generous reading under the staff, as Roman numerals.",
        mel(
          "ex-16.2-nht",
          "In bar 2, C5 is leapt to and leapt from between G4 and B4: no chord holds the three notes, and C5 is no kind of non-harmonic tone.",
          "G major",
          "6/8",
          "D5 - B4 C5 - A4 | B4 - G4 C5 G4 B4 | G4 - E4 C4 - B3 | A3 - C4 B3 - A3 | G3 - - - - -",
          ["TML.NHT.UNRESOLVED", C],
          "faulty",
        ),
      ],
    },
    {
      heading: "Rhythm",
      body: [
        "Motion on the weak beat, with the longer note on the strong beat, is usually better than the reverse, so that the length of a note and the strength of its beat support each other (Kennan pp.17–18). Kennan warns that this is not to be taken too literally, so Punctus only suggests it.",
        mel(
          "ex-16.2-halt",
          "Two eighths and a quarter on every pair of beats: the motion stops on each weak beat. The figure also climbs in sequence one statement too many (Lesson 16.3).",
          "C major",
          "4/4",
          "E4 D4 C4 - F4 E4 D4 - | G4 F4 E4 - A4 G4 F4 - | E4 F4 G4 - D4 E4 C4 - | D4 E4 D4 - E4 D4 C4 B3 | C4 - - - - - - -",
          ["TML.RHYTHM.HALT", "TSQ.LIMIT", C],
          "good",
        ),
        "There should be some **corroboration**: a figure or a rhythm that comes back, perhaps in sequence at another pitch (p.16). And not too many different note values in one melody (p.17).",
        mel(
          "ex-16.2-corroboration",
          "A clean line, but no figure of four notes and no bar's rhythm comes back.",
          "C major",
          "3/4",
          "E4 - G4 - C5 - | B4 - A4 G4 F4 - | E4 - - D4 C4 - | A4 - F4 - E4 D4 | C4 - - - - -",
          ["TML.CORROBORATION", C],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "The leading tone rises to the tonic; the fourth and sixth degrees fall. A descending scale or a leap through the dominant seventh may take the leading tone elsewhere, if the series resolves.",
    "In minor, raised sixth and seventh going up, lowered coming down; no augmented second except in a diminished seventh outline.",
    "Leaps in one direction outline a chord; turn after a large leap; leap then step rather than step then leap.",
    "A note outside the implied chord resolves as a non-harmonic tone.",
    "Let long notes fall on strong beats, and let a figure or rhythm come back.",
  ],
  drills: [AWKWARD],
  sources: [
    "Kennan pp.11–12 (active tones)",
    "Kennan pp.12–14 (minor)",
    "Kennan pp.14–15 (implied harmony, leaps)",
    "Kennan pp.16–18 (corroboration, rhythm)",
    "Kennan Workbook p.1 (error detection in a single line)",
  ],
};

export const lesson163: Lesson = {
  id: "16.3",
  title: "Sequence",
  status: "draft",
  sections: [
    {
      heading: "A figure repeated at another pitch",
      body: [
        "A **sequence** is a figure repeated at once at another pitch, in the same rhythm, each time the same number of scale steps higher or lower (Kennan pp.16–17). In a key the steps are the key's own, so the intervals change size a little (a major third becomes a minor one): this is a **tonal** sequence. It is one of the surest ways to give a line corroboration.",
        mel(
          "ex-16.3-three",
          "C4 D4 E4 C4, then the same figure a step higher twice: three statements, then the line breaks away to the climax A4 and comes down to the tonic.",
          "C major",
          "4/4",
          "C4 D4 E4 C4 D4 E4 F4 D4 | E4 F4 G4 E4 A4 G4 F4 E4 | D4 F4 E4 D4 C4 - B3 - | C4 - - - - - - -",
          [C],
          "good",
        ),
        'Kennan warns that a sequence soon wears out its welcome: "three may be considered a safe limit" (p.17). Punctus suggests breaking off at the fourth statement.',
        mel(
          "ex-16.3-four",
          "The same figure goes on a fourth time, from G4: the sequence has become predictable.",
          "C major",
          "4/4",
          "C4 D4 E4 C4 D4 E4 F4 D4 | E4 F4 G4 E4 F4 G4 A4 F4 | G4 F4 E4 D4 C4 - B3 - | C4 - - - - - - -",
          ["TSQ.LIMIT", C, "TML.ACTIVE.TENDENCY"],
          "good",
        ),
      ],
    },
    {
      heading: "What a sequence justifies",
      body: [
        "Inside a sequence the ear follows the pattern, so a feature that would otherwise be weak is acceptable when the pattern repeats it: a step followed by a leap, a doubled note, a repeated note (Kennan pp.17, 24, 75). What is wrong stays wrong: parallel fifths or octaves, an unresolved dissonance, a forbidden leap. In the sequence exercises Punctus shows a weak feature that recurs at the same point of two or more statements as information, marked as justified by the sequence.",
        seq(
          "ex-16.3-licence",
          "The upper voice steps F4 A4 G4 then leaps back in each statement; the sequence justifies the step followed by a leap.",
          "D minor",
          "4/4",
          2,
          2,
          { upper: "F4 G4 G4 A4 | A4 Bb4 Bb4", lower: "D3 G2 E3 A2 | F3 Bb2 G3" },
          "F4 A4 G4 F4 G4 Bb4 A4 G4 | A4 C5 Bb4 A4 Bb4",
          "D3 - G2 D3 E3 - A2 E3 | F3 - Bb2 F3 G3",
          ["TN2.MEL.STEP_LEAP"],
          "good",
        ),
        "In a key a sequence cannot always be continued exactly: moving a figure up or down the scale may turn a perfect fourth into a tritone, or bring parallels where two statements join. Then the pattern must be altered, or broken off.",
      ],
    },
    {
      heading: "Sequence in counterpoint",
      body: [
        "When the given voice moves in sequence, the added voice should normally answer it with a sequence of its own (Kennan Workbook p.11). In the exercises **Complete the sequence**, the first statement in both voices is given and you continue the pattern to the end (Workbook pp.43, 55–56); in **Answer the sequence**, a cantus in sequence is given and your counterpoint should form one too.",
      ],
    },
  ],
  summary: [
    "A sequence repeats a figure at once at another pitch, in the same rhythm, a constant number of scale steps away.",
    "Three statements are a safe limit.",
    "A sequence justifies weak features that each statement repeats, never faulty ones.",
    "When the given voice moves in sequence, answer it with a sequence.",
  ],
  drills: [QUALITIES],
  sources: [
    "Kennan pp.16–17 (sequence, the limit of three, what it justifies)",
    "Kennan pp.24, 75 (doubling and repeated notes in a sequence)",
    "Kennan Workbook p.11 (answer a sequence in the given voice)",
    "Kennan Workbook pp.43, 55–56 (complete a sequential pattern)",
  ],
};
