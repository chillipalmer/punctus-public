/**
 * Course B, Unit 11: florid counterpoint in a key, after Kennan's second and third species
 * (2:1, 3:1 and 4:1; docs/rulebook-tonal-florid.md). Every example is one of the florid
 * fixtures (fixtures/tonal-florid.json), all original (Punctus) on the cantus K1-K5, judged by
 * the Kennan profile; the tests prove each raises exactly the findings listed and that Punctus
 * reads the harmony shown. Kennan's own examples are under copyright and are never shown here.
 */
import type { DrillSpec, Example, Lesson } from "./content";

const florid = (
  id: string,
  caption: string,
  upper: string,
  lower: string,
  t: NonNullable<Example["tonal"]>,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: upper, name: t.cantus === "upper" ? "Cantus" : "Counterpoint" },
      { notes: lower, name: t.cantus === "lower" ? "Cantus" : "Counterpoint" },
    ],
    tonal: t,
    findings,
    verdict,
  },
});

const K1 = "E5 D5 C5 G4 | A4 F4 G4 B4 | C5";
const K2 = "A2 C3 E3 | D3 C3 B2 | C3 D3 E3 | A2";
const K3 = "D3 | G2 B2 | C3 E3 | A2 D3 | G2";
const K5 = "G2 C3 B2 E3 | C3 A2 D3 D3 | G2";
const C44 = { key: "C major", metre: "4/4", cantus: "upper" as const, ratio: 2 as const };
const A34 = { key: "A minor", metre: "3/4", cantus: "lower" as const };
const G22 = { key: "G major", metre: "2/2", cantus: "lower" as const, ratio: 3 as const };
const G44 = { key: "G major", metre: "4/4", cantus: "lower" as const, ratio: 4 as const };

/** F2-K1-MODEL: 2:1 below K1. */
const K1_2 = "E3 G3 F3 D3 | E3 C3 E3 G3 | F3 G3 A3 F3 | E3 F3 G3 D3 | C3";

const DISSONANCE: DrillSpec = {
  kind: "class",
  pool: ["m2", "M2", "m3", "M3", "P4", "P5", "m6", "M6", "m7", "M7", "P8"],
  presentation: "harmonic",
  sense: "ear",
  questions: 10,
  title: "Chord tone or dissonance",
};

export const lesson111: Lesson = {
  id: "11.1",
  title: "Two notes against one",
  status: "draft",
  sections: [
    {
      body: [
        "In Kennan's **second species** the counterpoint has two notes against each beat of the cantus (and later three). The harmony still changes no more than once a beat: each beat implies **one chord**, and Punctus writes it under the staves as before (Kennan p.38, p.64).",
        "The chord of a beat is read from its **principal interval**: the cantus note against the first note of the beat that is a consonant chord tone. Usually that is the note on the beat; when the beat begins with a dissonance, it is the note after it (Kennan p.44).",
        florid(
          "ex-11.1-model",
          "Two notes against each beat below K1: I6 ii6 I6 I6 IV IV6 I6 V I. The second note of most beats is a passing or neighbour tone. The suggestions are small: octaves on the second note of beats 2 and 3, and three beats of chord tones running.",
          K1,
          K1_2,
          { ...C44, harmony: "I6 ii6 I6 I6 IV IV6 I6 V I" },
          [
            "TN.VERT.DOUBLED_THIRD",
            "TN2.MEL.STEP_LEAP",
            "TN2.LINE.ARPEGGIO",
            "TN2.PARALLEL.OFFBEAT",
          ],
          "good",
        ),
      ],
    },
    {
      heading: "Non-harmonic tones",
      body: [
        "A note that is not in the beat's chord is a **non-harmonic tone**, and it must be one of Kennan's kinds (pp.39–43): a **passing tone** (by step from one chord tone to another, in one direction), a **neighbour** (a step away and back), **changing tones** (the two neighbours of a chord tone, then that tone), an **appoggiatura** (leapt to, then resolved by step) or an **escape tone** (a step away, then a leap the other way). Every kind but the escape tone resolves by step.",
        "The word **appoggiatura** is Italian for leaning: the note is reached by leap, leans on the beat, and resolves by step, usually the other way (Kennan p.40).",
        "A non-harmonic tone may fall on the beat as well as between beats: then the chord tone after it carries the harmony, and the dissonance is heard as secondary (p.45).",
        florid(
          "ex-11.1-nht",
          "F3 under B4 on the last full beat is not in V, and it leaps away to C3: a non-harmonic tone that does not resolve. The step and leap the same way into the final adds a warning.",
          K1,
          "E3 G3 F3 D3 | E3 C3 E3 G3 | F3 G3 A3 F3 | E3 F3 G3 F3 | C3",
          C44,
          [
            "TN.VERT.DOUBLED_THIRD",
            "TN2.MEL.STEP_LEAP",
            "TN2.LINE.ARPEGGIO",
            "TN2.PARALLEL.OFFBEAT",
            "TN2.NHT.UNRESOLVED",
          ],
          "faulty",
        ),
        florid(
          "ex-11.1-escape",
          "The same beat as G3 A3, then down to C3: A3 steps up from a chord tone and leaps the other way, an escape tone.",
          K1,
          "E3 G3 F3 D3 | E3 C3 E3 G3 | F3 G3 A3 F3 | E3 F3 G3 A3 | C3",
          C44,
          [
            "TN.VERT.DOUBLED_THIRD",
            "TN2.MEL.STEP_LEAP",
            "TN2.LINE.ARPEGGIO",
            "TN2.PARALLEL.OFFBEAT",
          ],
          "good",
        ),
        "Each beat needs at least one note that is a consonant chord tone against the cantus; a beat of dissonances implies no chord at all (p.44).",
      ],
    },
    {
      heading: "Parallels across the beat",
      body: [
        "Notes between beats do not hide parallel fifths and octaves. Kennan sorts them (p.48): from beat to beat with a note between, **open** parallels, are bad; the same interval on the second note of two beats is only **possible**; and a fifth on one beat followed by a fifth that is not on the beat is fine. A fifth or octave on any note of a beat followed by the same interval on the next beat, the voices moving in parallel, is an error.",
        florid(
          "ex-11.1-open",
          "C3 under C5 and D3 under D5 on the beats, a passing note between: open octaves, then octaves again from beat 2 to beat 3.",
          K1,
          "E3 G3 D3 F3 | C3 D3 E3 G3 | F3 G3 A3 F3 | E3 F3 G3 D3 | C3",
          C44,
          ["TN.VERT.DOUBLED_THIRD", "TN2.PARALLEL", "TN2.MEL.STEP_LEAP"],
          "faulty",
        ),
        "Similar motion into a perfect interval on the beat is judged as in note against note, from the last note of a beat to the first of the next (p.21).",
      ],
    },
    {
      heading: "In minor",
      body: [
        "The melodic minor serves the line: the raised sixth and seventh on the way up to the tonic, the lowered ones on the way down (p.14). With two notes a beat this happens inside a beat as well as across it.",
        florid(
          "ex-11.1-minor",
          "Two notes a beat above K2 in A minor. The raised sixth and seventh, F♯ and G♯, go up (beats 6 and 7); the natural G on beat 9 comes down. Beat 4 is V4/2, with the cantus D as its seventh falling to C.",
          "A4 G4 F4 | E4 C5 F4 | E4 B4 A4 | E4 F#4 B4 | G#4 A4 E4 | F4 G4 E4 | C4",
          K2,
          { ...A34, ratio: 2, harmony: "i i6 i64 V42 i6 ii i6 iv V i" },
          ["TN2.MEL.STEP_LEAP", "TN2.LINE.ARPEGGIO"],
          "good",
        ),
      ],
    },
    {
      heading: "Elaborating a 1:1",
      body: [
        "Kennan suggests two ways into 2:1: write it directly, or write a **1:1 version first and elaborate it**, adding a passing tone, a neighbour or a leap to another chord tone after each note (pp.46-48). Elaborating keeps the harmony you already chose, but watch the new notes: they can make parallels the 1:1 did not have, and they cannot hide the parallels it had. Too many leaps to chord tones turn the line into arpeggios.",
        "To practise this, choose **Elaborate a frame**: the notes of a clean 1:1 stand on the beats, locked, and you fill the notes between. The frame can be the given 1:1, or your own finished Stage I on that cantus. Your own must have no error or warning first, since an elaboration keeps the faults of its frame.",
      ],
    },
  ],
  summary: [
    "Two notes against each beat, one chord per beat, read from the first consonant chord tone of the beat.",
    "A note outside the chord is a passing tone, neighbour, changing tone, appoggiatura or escape tone, and all but the escape tone resolve by step.",
    "No fifths or octaves from any note of a beat to the first note of the next; on the weak notes of two beats they are only possible.",
  ],
  drills: [DISSONANCE],
  sources: [
    "Kennan p.38 (directions), pp.39–43 (non-harmonic tones), p.44 (the essential interval), p.45 (accented dissonance)",
    "Kennan pp.46–48 (two notes against one; the kinds of parallels)",
  ],
};

export const lesson112: Lesson = {
  id: "11.2",
  title: "Three notes against one",
  status: "draft",
  sections: [
    {
      body: [
        "With three notes a beat (Kennan p.60), each beat still implies one chord. A third of a fourth can be filled by passing tones, and the line has more room to move. Parallel fifths and octaves are avoided between **any** note of a beat and the first note of the next (p.62).",
        florid(
          "ex-11.2-model",
          "Three notes a beat above K3 in G major, 2/2 with an upbeat: V I iii IV IV6 ii V I. Passing tones fill the leaps of the cantus.",
          "F#3 A3 C4 | B3 A3 G3 A3 B3 D4 | E4 D4 C4 B3 C4 D4 | E4 D4 C4 B3 A3 F#3 | G3",
          K3,
          { ...G22, harmony: "V I iii IV IV6 ii V I" },
          ["TN2.MEL.STEP_LEAP"],
          "good",
        ),
        florid(
          "ex-11.2-parallel",
          "D4 over D3, the last note of beat 8, then E4 over E3 on beat 9: octaves from the end of a beat to the next.",
          "C4 B3 A3 | E4 D4 C4 | B3 C4 E4 | F4 E4 D4 | E4 D4 C4 | D4 E4 F4 | E4 D4 C4 | F4 E4 D4 | E4 G#4 B4 | A4",
          K2,
          { ...A34, ratio: 3 },
          ["TN2.PARALLEL.OFFBEAT", "TN2.MEL.STEP_LEAP", "TN2.PARALLEL"],
          "faulty",
        ),
      ],
    },
    {
      heading: "The line",
      body: [
        "The faster the notes, the more a **step followed by a leap in the same direction** sounds awkward, above all when the leap lands on the next beat (Kennan p.15, p.61). Leap first and step after. Consecutive leaps in one direction should outline a chord, and after a leap of a sixth or more the line turns back (p.15).",
        florid(
          "ex-11.2-step-leap",
          "D4 C4, then down a fourth to G3 on beat 5: a step and a leap the same way onto the beat. On beat 7 the seventh C4 falls on the beat, so the fifths on the second notes of beats 6 and 7 stand out more.",
          "F#3 A3 C4 | B3 A3 G3 A3 B3 D4 | E4 D4 C4 G3 A3 B3 | C4 D4 E4 C4 B3 A3 | G3",
          K3,
          G22,
          ["TN2.MEL.STEP_LEAP", "TN2.PARALLEL.OFFBEAT"],
          "faulty",
        ),
        "The voices stay within two octaves of each other on the beat; wider gaps only briefly (p.38).",
        florid(
          "ex-11.2-spacing",
          "The model an octave higher: on beats 2, 4 and 6 the voices are more than two octaves apart.",
          "D4 F#4 A4 | B4 A4 G4 A4 B4 D5 | E5 D5 C5 B4 C5 D5 | E5 D5 C5 B4 A4 F#4 | G4",
          K3,
          G22,
          ["TN.SPACING.WIDE", "TN2.MEL.STEP_LEAP"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Three notes against each beat, one chord per beat.",
    "No fifths or octaves from any note of a beat to the first note of the next.",
    "Leap, then step; not a step and then a leap the same way, least of all onto the beat.",
    "Within two octaves on the beat.",
  ],
  drills: [DISSONANCE],
  sources: [
    "Kennan pp.60–62 (three notes against one)",
    "Kennan p.15 (melodic leaps), p.38 (spacing)",
  ],
};

export const lesson113: Lesson = {
  id: "11.3",
  title: "Four notes against one",
  status: "draft",
  sections: [
    {
      body: [
        "Kennan's **third species** puts four notes against each beat (p.63). Still one chord per beat: chord tones usually fall on the first and third notes, with passing and neighbour tones between, though any arrangement that resolves its dissonances is possible (p.64).",
        florid(
          "ex-11.3-model",
          "Four notes a beat above K5 in G major: I IV I6 vi IV ii I6/4 V I, with a cadential six-four.",
          "B3 C4 D4 B3 | C4 D4 E4 F#4 | G4 F#4 E4 D4 | C4 B3 E4 G4 | A4 G4 F#4 E4 | D4 C4 A3 C4 | B3 D4 G4 B4 | A4 F#4 D4 F#4 | G4",
          K5,
          { ...G44, harmony: "I IV I6 vi IV ii I64 V I" },
          ["TN2.PARALLEL.OFFBEAT", "TN2.MEL.STEP_LEAP"],
          "good",
        ),
        'Fifths and octaves from the **second** note of a group to the next beat are "the least objectionable" (p.65): Punctus warns of them rather than marking an error. From any other note they are errors, as in 3:1.',
        florid(
          "ex-11.3-second",
          "G4 over C3 on the second note of beat 5, then E4 over A2 on beat 6: fifths from the second note of a group, the least objectionable kind. The third note of beat 5, E4, also anticipates beat 6.",
          "B3 C4 D4 B3 | C4 D4 E4 F#4 | G4 F#4 E4 D4 | C4 B3 E4 G4 | A4 G4 E4 C4 | E4 D4 C4 E4 | B3 D4 G4 B4 | A4 F#4 D4 F#4 | G4",
          K5,
          G44,
          ["TN2.PARALLEL.OFFBEAT", "TN2.MEL.STEP_LEAP", "TN2.MEL.ANTICIPATED", "TN2.PARALLEL"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Freshness and variety",
      body: [
        'The third note of a group should not be the note that begins the next beat: it **anticipates** it and takes away its freshness (p.64). And chord tones alone are fine "for a beat or two", but outlining chords beat after beat becomes tiresome (pp.46, 64).',
        florid(
          "ex-11.3-anticipated",
          "The third note of beat 3 is E4, the note that begins beat 4.",
          "B3 C4 D4 B3 | C4 D4 E4 F#4 | G4 F#4 E4 D4 | E4 F#4 G4 B4 | A4 G4 F#4 E4 | D4 C4 A3 C4 | B3 D4 G4 B4 | A4 F#4 D4 F#4 | G4",
          K5,
          G44,
          ["TN2.MEL.ANTICIPATED", "TN2.MEL.STEP_LEAP"],
          "faulty",
        ),
        florid(
          "ex-11.3-arpeggio",
          "Three beats in a row of chord tones alone. Legal, but the line loses its stepwise motion.",
          "B3 D4 G4 D4 | C4 E4 G4 E4 | D4 G4 B3 D4 | C4 B3 E4 G4 | A4 G4 F#4 E4 | D4 C4 A3 C4 | B3 D4 G4 B4 | A4 F#4 D4 F#4 | G4",
          K5,
          G44,
          ["TN2.LINE.ARPEGGIO", "TN2.PARALLEL.OFFBEAT", "TN2.MEL.STEP_LEAP"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Four notes against each beat, one chord per beat; chord tones usually on the first and third notes.",
    "Fifths and octaves from the second note of a group to the next beat are the least objectionable; from other notes, errors.",
    "The third note of a group does not anticipate the next beat; do not outline chords beat after beat.",
  ],
  drills: [DISSONANCE],
  sources: ["Kennan pp.63–65 (four notes against one)", "Kennan p.46 (outlining chords)"],
};

const KC1 = "G4 A4 Bb4 A4 | B4 C#5 D5 B4 | C5";
const KC1_2 = "C3 E3 F3 D3 E3 G3 F3 A3 | G3 G#3 A3 G3 F3 F#3 G3 D3 | C3";
const CHROM_2 = {
  key: "C major",
  metre: "4/4",
  cantus: "upper" as const,
  ratio: 2 as const,
  chromatic: true,
};

export const lesson114: Lesson = {
  id: "11.4",
  title: "Chromatic passing tones",
  status: "draft",
  sections: [
    {
      body: [
        "With two notes a beat, a chromatic note can also be a **non-harmonic tone**: a **chromatic passing tone** fills a whole step with two half steps, G–G♯–A (Kennan p.55, p.58). It is spelled the way it goes, raised going up, lowered going down, and the half step counts as a step. Where a chord can hold the chromatic note, Punctus hears it as part of the harmony rather than as a passing tone.",
        florid(
          "ex-11.4-model",
          "Two notes a beat below KC1: G♯ passes from G to A under V, F♯ from F to G under ii6.",
          KC1,
          KC1_2,
          { ...CHROM_2, harmony: "I IV V65/IV IV V V/ii ii6 V I" },
          ["TN2.MEL.STEP_LEAP"],
          "good",
        ),
        florid(
          "ex-11.4-spelling",
          "The same line spelled A♭ and G♭: each leads up, so each is misspelled, and A♭ clashes with the cantus's A.",
          KC1,
          "C3 E3 F3 D3 E3 G3 F3 A3 | G3 Ab3 A3 G3 F3 Gb3 G3 D3 | C3",
          CHROM_2,
          ["TN2.MEL.STEP_LEAP", "TN.CHROM.SPELLING", "TN.CROSS_RELATION"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Applied chords and the Neapolitan",
      body: [
        "The applied chords of 1:1 return, one a beat; the last note of the beat carries the leading tone on to its target. In minor the **Neapolitan**, a major chord on the lowered second degree, mostly in first inversion (N6), leads to V (Kennan p.53).",
        florid(
          "ex-11.4-neapolitan",
          "Above KC4 in D minor: V6/V, its seventh D falling to C♯ over V, then N6 (E♭ over G) to V.",
          "F4 A4 G4 E4 F4 D4 | A4 C5 Bb4 G4 B4 D5 | C#5 E5 Eb5 D5 C#5 E5 | D5",
          "D3 C#3 D3 | F3 G3 G#3 | A3 G3 A3 | D3",
          {
            key: "D minor",
            metre: "3/4",
            cantus: "lower",
            ratio: 2,
            chromatic: true,
            harmony: "i V65 i i6 iv V6/V V N6 V i",
          },
          ["TN2.MEL.STEP_LEAP", "TN2.LINE.ARPEGGIO", "TN.HARM.HELD", "TN2.PARALLEL.OFFBEAT"],
          "good",
        ),
        florid(
          "ex-11.4-resolution",
          "F♯, the leading tone of V/V, ends the beat and falls to D.",
          "E4 C5 A4 F#4 D4 B3 C4",
          "C3 D3 G2 C3",
          {
            key: "C major",
            metre: "4/4",
            cantus: "lower",
            ratio: 2,
            chromatic: true,
            fragment: true,
          },
          [
            "TN.CHROM.RESOLUTION",
            "TN2.LINE.ARPEGGIO",
            "TN2.MEL.LEAPS",
            "TN2.PARALLEL",
            "TN2.PERFECT.DIRECT",
          ],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "A chromatic passing tone fills a whole step with two half steps, spelled the way it goes.",
    "A chromatic note is heard as a chord tone where a chord can hold it.",
    "The applied leading tone at the end of a beat rises to its target; the Neapolitan leads to V.",
  ],
  drills: [DISSONANCE],
  sources: ["Kennan p.53 (the Neapolitan)", "Kennan pp.55–58 (chromatic lines and passing tones)"],
};

/** Freer rhythm (rulebook-tonal-rhythm.md): both voices one token a pulse, as the fixtures. */
const KR1 = "E4 - - - D4 - C4 - | F4 - E4 - D4 - - - | C4 - - D4 E4 - D4 - | C4";
const KR2 = "G3 - - B3 - - | C4 - - A3 - - | D4 - - - - - | E4 - - C4 - - | D4 - - D3 - - | G3";
const KR3 = "D3 - F3 - | G3 A3 Bb3 - | G3 - C#3 - | D3 - F3 G3 | A3 - A2 - | D3";
const RHYTHM_KR1 = {
  key: "C major",
  metre: "4/4",
  cantus: "upper" as const,
  ratio: 2 as const,
  rhythm: true,
};

export const lesson115: Lesson = {
  id: "11.5",
  title: "Against a cantus in mixed values",
  status: "draft",
  sections: [
    {
      body: [
        "So far the cantus has moved once a beat. Kennan's later exercises give it **mixed values**: half notes held over two beats, a dotted quarter and an eighth, quarters within a half-note beat (Workbook p.27). The counterpoint keeps its own ratio **per beat**, two, three or four notes against each beat, whatever the cantus does.",
        "Each beat still implies **one chord**. Punctus reads it from the note the cantus sounds at the beat; a cantus note that enters later in the beat is heard as a passing or neighbour tone against that chord, as a counterpoint note would be. Under a held cantus note the chord may change from beat to beat (Kennan p.64).",
        florid(
          "ex-11.5-model",
          "Two notes a beat below KR1. The chord changes under the held E and D, and the cantus's eighth D in beat 10 passes from C to E.",
          KR1,
          "C3 E3 D3 C3 B2 E3 F3 G3 | D3 B2 E3 F3 G3 D3 E3 F3 | G3 A3 E3 F3 C3 E3 F3 G3 | C3",
          { ...RHYTHM_KR1, harmony: "I I V6 IV V43 iii V ii6 vi ii65 I V I" },
          [],
          "good",
        ),
      ],
    },
    {
      heading: "Inside the beat",
      body: [
        "Where the cantus moves within the beat, the two voices can move together inside it, and the old faults come back there: two perfect fifths or octaves in a row are parallels even between two notes of one beat (Kennan p.48).",
        florid(
          "ex-11.5-within",
          "Over the cantus's G–A the counterpoint moves D–E: parallel fifths inside the beat. The step and leap the same way into the next beat are faulty too.",
          "F4 G4 E4 F4 | D4 E4 A4 Bb4 | F4 E4 G4 A4 | F4 E4 D4 G4 | E4 F4 D4 E4 | D4",
          KR3,
          { key: "D minor", metre: "2/2", cantus: "lower", ratio: 2, rhythm: true },
          ["TN.HARM.HELD", "TN2.MEL.STEP_LEAP", "TN2.PARALLEL"],
          "faulty",
        ),
        "A note may be held, or tied into the next beat, when the tie makes musical sense: as a suspension that steps down to a chord tone, or as a chord tone of the new beat. A tie that is neither is a fault (Kennan p.73).",
        florid(
          "ex-11.5-tie",
          "E tied into beat 3 against the cantus's D, a seventh that leaps away: not a suspension (ties are taught in Lesson 12.4).",
          KR1,
          "C3 E3 D3 E3 - B2 F3 G3 | D3 B2 E3 F3 G3 D3 E3 F3 | G3 A3 E3 F3 C3 E3 F3 G3 | C3",
          RHYTHM_KR1,
          ["TN.MEL.INTERVAL", "TND.TIE.UNUSABLE"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Three notes in compound metre",
      body: [
        "Kennan writes three notes against one in **compound metre**: in 6/8 or 12/8 the beat is a dotted quarter and the counterpoint moves in eighths (Workbook p.20). 6/8 has two beats a bar, strong and weak, as 2/4 does.",
        florid(
          "ex-11.5-compound",
          "Three eighths a beat above KR2 in 6/8. The cantus's D holds through bar 3 while the chord stays V.",
          "D5 B4 G4 E4 D4 C4 | E4 D4 C4 E4 A4 C5 | G4 F#4 B4 A4 G4 F#4 | A4 E4 G4 F#4 A4 B4 | C5 D5 B4 F#4 E4 A4 | G4",
          KR2,
          {
            key: "G major",
            metre: "6/8",
            cantus: "lower",
            ratio: 3,
            rhythm: true,
            harmony: "I I6 IV ii V V ii43 ii6 I64 V I",
          },
          [],
          "good",
        ),
      ],
    },
    {
      heading: "Chorale tunes",
      body: [
        "Kennan's Workbook sets chorale tunes as the cantus too (pp.17-26): two phrases of the tune, with its fermatas. A fermata ends a phrase. There the motion may continue or pause, most often it continues (p.17), and a fermata inside the tune wants a cadence in your harmony: V-I, V-vi, or a half cadence on V.",
        "The **Chorale tunes** group offers four tunes older than Bach: *Nun lob, mein Seel, den Herren*, *Nun danket alle Gott*, *Werde munter, mein Gemüte* and *Jesus, meine Zuversicht*. Each is the tune alone, as it stands in the soprano of one of Bach's settings, and you write a line two notes to the beat below it.",
      ],
    },
  ],
  summary: [
    "The counterpoint keeps its ratio per beat against a cantus in mixed values.",
    "Each beat implies one chord, read from the cantus note at the beat; the chord may change under a held cantus note.",
    "Parallels count inside the beat too; a tie must be a suspension or a chord tone of the new beat.",
    "Three notes against one go in compound metre: eighths in dotted-quarter beats.",
  ],
  drills: [DISSONANCE],
  sources: [
    "Kennan Workbook p.27 (cantus in mixed values)",
    "Kennan Workbook p.20 (3:1 in compound metre)",
    "Kennan p.48 (parallels), p.64 (one chord a beat), p.73 (ties)",
  ],
};

/** Mixed-ratio florid lines (rulebook-tonal-mixed.md): beat notation, as fixtures/tonal-mixed.json. */
const MIXED_K1 = { key: "C major", metre: "4/4", cantus: "upper" as const, figures: true };
const MODEL_K1 = "C4:3+B3 A3:2+C4+D4 A3+G3 -:2+B3+A3 | C4+B3+C4+B3 A3 E3:2+C3 F3+G3+A3 | C3";
const K1_MIXED = "E5 D5 C5 G4 | A4 F4 G4 B4 | C5";

export const lesson116: Lesson = {
  id: "11.6",
  title: "Florid: the figure changes from beat to beat",
  status: "draft",
  sections: [
    {
      body: [
        "Kennan does not assign fifth species (p.75), but he quotes Fux's description of it: a combination of all the earlier species, whose chief aim is **variety**. Stage VI asks for that line. Each beat takes its own figure: one note, two, three or four, or an uneven figure, and a note may be tied into the next beat.",
        "The uneven figures are the ones Kennan names as characteristic of the style (p.77): a dotted eighth and a sixteenth, an eighth and two sixteenths, and in triplets a quarter and an eighth. Each beat still implies one chord, read as in stages II and III.",
        florid(
          "ex-11.6-model",
          "Below K1: a dotted eighth and sixteenth, an eighth and two sixteenths, eighths with the A tied over the beat as a chord tone, sixteenths, a quarter, a triplet quarter and eighth, and a triplet.",
          K1_MIXED,
          MODEL_K1,
          MIXED_K1,
          [],
          "good",
        ),
      ],
    },
    {
      heading: "Rhythms to avoid",
      body: [
        "A short note followed by a longer one in the same beat, such as a sixteenth and a dotted eighth, is the short-long rhythm Kennan calls uncharacteristic (p.77).",
        florid(
          "ex-11.6-snap",
          "A sixteenth and a dotted eighth in beat 1 (the same rule as in divided activity, Lesson 12.4).",
          K1_MIXED,
          "C4+B3:3 A3:2+C4+D4 A3+G3 -:2+B3+A3 | C4+B3+C4+B3 A3 E3:2+C3 F3+G3+A3 | C3",
          MIXED_K1,
          ["TND.RHYTHM.SNAP"],
          "faulty",
        ),
        "Two sixteenths and an eighth sound stiff and square-cut straight after longer notes, unless the eighth is tied into the next beat (p.77-78).",
        florid(
          "ex-11.6-square",
          "Two sixteenths and an eighth right after a quarter, in beat 7.",
          K1_MIXED,
          "C4:3+B3 A3:2+C4+D4 A3+G3 -:2+B3+A3 | C4+B3+C4+B3 A3 E3+D3+C3:2 F3+G3+A3 | C3",
          MIXED_K1,
          ["TNF.RHYTHM.SQUARE"],
          "good",
        ),
        "A brief slackening to a quarter is fine; two beats of it in a row stop the line.",
        florid(
          "ex-11.6-stall",
          "Two quarters in a row, beats 6 and 7.",
          K1_MIXED,
          "C4:3+B3 A3:2+C4+D4 A3+G3 -:2+B3+A3 | C4+B3+C4+B3 A3 E3 F3+G3+A3 | C3",
          MIXED_K1,
          ["TNF.STALL"],
          "good",
        ),
      ],
    },
    {
      heading: "Variety",
      body: [
        "A clean line in one figure throughout is good counterpoint, but it is an earlier stage's exercise, not this one. Punctus suggests varying it.",
        florid(
          "ex-11.6-one-ratio",
          "Two notes a beat throughout: clean 2:1.",
          K1_MIXED,
          "C4+B3 D4+B3 A3+G3 B3+A3 | G3+F3 G3+A3 B3+C4 A3+G3 | C4",
          MIXED_K1,
          ["TNF.VARIETY"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Each beat takes its own figure: one to four notes, an uneven figure, or a tie into the next beat.",
    "Each beat implies one chord, as in stages II and III.",
    "Avoid short-long rhythms, square-cut sixteenths after longer notes, and two slow beats in a row.",
    "Vary the figures: one figure throughout belongs to an earlier stage.",
  ],
  drills: [DISSONANCE],
  sources: [
    "Kennan p.75 (fifth species, Fux on variety)",
    "Kennan pp.77-78 (rhythms of the style, ties, short rests)",
  ],
};
