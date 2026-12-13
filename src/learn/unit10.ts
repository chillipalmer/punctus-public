/**
 * Course B, Unit 10: tonal counterpoint note against note, after Kennan (docs/rulebook-tonal.md).
 * Every example is judged by the Kennan profile, and the tests prove that each raises exactly the
 * findings listed and that Punctus reads the harmony shown. All examples are original (Punctus):
 * the cantus are the Kennan-style originals K1 to K5 (library/kennan.ts), and most examples are
 * the tonal fixtures (fixtures/tonal-first.json). Kennan's own examples are under copyright and
 * are never shown here.
 */
import type { DrillSpec, Example, Lesson } from "./content";

/** K1, C major, 4/4, and its model counterpoint below (T1-K1-MODEL). */
const K1 = "E5 D5 C5 G4 | A4 F4 G4 B4 | C5";
const K1_MODEL = "E3 F3 C3 E3 | F3 A3 E3 G3 | C3";

const tonal = (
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
    showIntervals: true,
  },
});

const C44 = { key: "C major", metre: "4/4", cantus: "upper" as const };
const A34 = { key: "A minor", metre: "3/4", cantus: "lower" as const };
const A_MINOR_CF = "A2 C3 E3 | D3 C3 B2 | C3 D3 E3 | A2";

const ESSENTIAL: DrillSpec = {
  kind: "class",
  pool: ["m3", "M3", "P4", "A4", "P5", "m6", "M6", "P8", "M2", "m7"],
  presentation: "harmonic",
  sense: "score",
  questions: 10,
  title: "Consonant or not",
};
const ESSENTIAL_EAR: DrillSpec = { ...ESSENTIAL, sense: "ear", title: "Hear the consonances" };
const MOTION: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};

export const lesson101: Lesson = {
  id: "10.1",
  title: "Two voices, one harmony",
  status: "draft",
  sections: [
    {
      body: [
        "Course A wrote counterpoint in the modes, judged interval by interval. **Tonal counterpoint** writes in a major or minor key, and two voices are judged by the harmony they **imply**: the lines must suggest a good succession of chords, even though only two notes sound at a time (Kennan p.19, p.22).",
        "The cantus is now short and in a metre, with one note per **beat**. The first beat of each bar is strong; in 4/4 the third beat is strong too (Kennan p.27). The counterpoint has one note against each beat, and every pair of notes is heard as a chord. Punctus writes the chord it hears under the staves as a **Roman numeral**: I for the tonic chord, V for the dominant, and a figure such as 6 for an inversion.",
        tonal(
          "ex-10.1-model",
          "A counterpoint below the cantus K1. The two voices imply I6 ii6 I I6 IV IV6 I6 V I. The suggestions point at small things: the bass leaps more than it steps, and the first beat doubles the third of the chord, which Lesson 10.2 explains.",
          K1,
          K1_MODEL,
          { ...C44, harmony: "I6 ii6 I I6 IV IV6 I6 V I" },
          ["MEL.STEPWISE.SHARE", "TN.VERT.DOUBLED_THIRD", "MEL.LEAP.RUN"],
          "good",
        ),
        "The lower voice is always the **bass** of the implied chord (Kennan p.38). That is why the voices may not cross: if the counterpoint went below the cantus, the bass would change voice and the chord would change with it.",
      ],
    },
    {
      heading: "Essential intervals",
      body: [
        "In note against note every interval is **essential**: both notes belong to the implied chord. So only thirds, sixths, fifths, octaves and unisons are used, and the tritone only between the leading tone and the fourth degree, as part of V7 (Kennan p.37, pp.31–32). The perfect fourth counts as a dissonance in two voices, just as in Course A (Kennan p.32).",
        tonal(
          "ex-10.1-fourth",
          "A fourth (D over A) on the second beat: no chord explains it, so Punctus shows no numeral there.",
          K1,
          "E3 A3 C3 E3 | F3 A3 E3 G3 | C3",
          C44,
          [
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "TN.VERT.DOUBLED_THIRD",
            "TN.VERT.DISSONANT",
          ],
          "faulty",
        ),
        "Thirds and sixths should make up most of the exercise. A **fifth** sounds best with a third or sixth on each side, and an **octave** belongs on the tonic or the dominant, chiefly at the beginning and the end (Kennan p.37). The **leading tone** is never doubled: it has to rise to the tonic, and two voices rising together would make parallel octaves (p.24).",
        tonal(
          "ex-10.1-fifth",
          "An octave on the first beat, then a fifth on the second: two perfect intervals side by side sound hollow.",
          K1,
          "E3 G3 C3 E3 | F3 A3 E3 G3 | C3",
          C44,
          ["MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "TN.VERT.DOUBLED_THIRD", "TN.VERT.FIFTH"],
          "good",
        ),
      ],
    },
    {
      heading: "Moving the voices",
      body: [
        "Parallel fifths and octaves, and similar motion into a perfect interval, are errors as before (Kennan pp.20–21). The reasons differ: two voices moving in octaves sound like one voice doubled, as if a voice had dropped out, while fifths in a row imply a string of parallel triads, which this style does not use. Kennan allows one similar approach: an octave reached with the upper voice moving by step and the lower voice leaping, which is common at cadences (Ex.4d). A diminished fifth may not move to a perfect fifth, because the tritone has to resolve inward (p.20).",
        "The counterpoint does not repeat a note: one note per beat is the rhythm of this exercise, and a repeated note would break it (Kennan p.38).",
        tonal(
          "ex-10.1-repeat",
          "C repeated in the bass on beats 3 and 4.",
          K1,
          "E3 F3 C3 C3 | F3 A3 E3 G3 | C3",
          C44,
          [
            "MEL.STEPWISE.SHARE",
            "TN.VERT.DOUBLED_THIRD",
            "TN.MEL.REPEAT",
            "MEL.LEAP.RUN",
            "TN.VERT.FIFTH",
          ],
          "faulty",
        ),
      ],
    },
    {
      heading: "Essential and unessential intervals",
      body: [
        "Kennan sorts intervals by the chord. An **essential** interval has both notes in the beat's chord; an **unessential** one has at least one note outside it, which resolves or becomes a chord tone when the other voice moves (Kennan p.30). This is not the same as consonant and dissonant: a third against a passing tone is unessential, and the tritone of V7 is essential. Unessential intervals usually fall between the beats; on the beat, as with an accented passing tone, the essential interval follows.",
        "The **fourth** is a dissonance in two voices. On the beat it is normally unessential and resolves, most often to a third (p.32). In the quicker species it can belong to the chord on a weak beat or in a short value: by then the bass has been heard as the root of a root-position chord, so the fourth decorates that chord instead of making a six-four (pp.32–33).",
      ],
    },
  ],
  summary: [
    "Two voices in a key are judged by the harmony they imply; Punctus writes it as Roman numerals under the staves.",
    "One note per beat; the first beat is strong, and in 4/4 the third beat too.",
    "Only essential intervals: thirds, sixths, fifths, octaves, unisons, and the tritone of V7. The fourth is a dissonance.",
    "The lower voice is the bass: the voices do not cross, and the counterpoint does not repeat a note.",
  ],
  drills: [ESSENTIAL, ESSENTIAL_EAR],
  sources: [
    "Kennan pp.19–22 (the requisites; implied harmony)",
    "Kennan p.27 (strong and weak beats); pp.31–32 (the interval chart; the fourth)",
    "Kennan pp.36–38 (the 1:1 exercise: intervals, faults, directions)",
  ],
};

export const lesson102: Lesson = {
  id: "10.2",
  title: "Choosing the chords",
  status: "draft",
  sections: [
    {
      body: [
        "Two notes can belong to more than one chord: E over C may be I or vi. Punctus shows the **most charitable reading**, the one that breaks the fewest rules, and prefers the plainer chord when two readings are equally good. If you hear a beat differently, tap its numeral and **pin** your chord; the rules then judge your reading instead.",
        "With only two notes the root and the fifth say the most about a chord. The fifth may be left out freely; the third rarely; the root only when the same chord has just sounded (Kennan p.23). A **doubled third** is a slight weakness in a prominent place (p.24).",
      ],
    },
    {
      heading: "The six-four chord",
      body: [
        "A chord with its fifth in the bass, the **six-four**, is unstable. Kennan allows four uses (pp.25–27): the **cadential** six-four on a strong beat before V, the **passing** six-four between two positions of one chord, the **neighbour** (pedal) six-four over a held bass, and a six-four that merely repeats the harmony before it. The bass of a six-four is not reached or left by leap, except in the cadence ii–I6/4 or within one harmony.",
        tonal(
          "ex-10.2-passing",
          "A passing six-four: the bass steps down D, C, B♭ as the harmony moves IV6, I6/4, ii6 (cantus K4, F major, 4/2).",
          "A4 C5 Bb4 A4 | G4 F4 D4 E4 | F4",
          "F3 C3 D3 C3 | Bb2 A2 Bb2 C3 | F2",
          { key: "F major", metre: "4/2", cantus: "upper", harmony: "I V IV6 I64 ii6 I6 IV V I" },
          [],
          "good",
        ),
        tonal(
          "ex-10.2-cadential",
          "A cadential six-four. ii, then I6/4 on the strong third beat over the held D, then V and I (cantus K5, G major).",
          "D4 E4 G4 G3 | A3 C4 B3 A3 | B3",
          "G2 C3 B2 E3 | C3 A2 D3 D3 | G2",
          { key: "G major", metre: "4/4", cantus: "lower", harmony: "I IV I6 vi ii6 ii I64 V I" },
          [],
          "good",
        ),
        tonal(
          "ex-10.2-leap",
          "The same notes as the first example on K1 except beat 5, with that beat pinned as IV6/4. The bass leaps to the six-four from another harmony.",
          K1,
          "E3 F3 C3 E3 | C4 A3 E3 G3 | C3",
          { ...C44, pins: "_ _ _ _ | IV64 _ _ _ | _", harmony: "I6 ii6 I I6 IV64 IV6 I6 V I" },
          [
            "MEL.STEPWISE.SHARE",
            "TN.VERT.DOUBLED_THIRD",
            "MEL.LEAP.RUN",
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            "TN.HARM.SIX_FOUR_LEAP",
          ],
          "faulty",
        ),
        "Left unpinned, Punctus hears that beat as vi6 instead. The first inversions of iii and vi are weak chords, used only as passing chords between stronger ones (Kennan p.25), so that reading is a fault too: either way, the beat needs another note.",
        tonal(
          "ex-10.2-mediant",
          "The same notes read freely: vi6, reached and left by leap.",
          K1,
          "E3 F3 C3 E3 | C4 A3 E3 G3 | C3",
          { ...C44, harmony: "I6 ii6 I I6 vi6 IV6 I6 V I" },
          [
            "MEL.STEPWISE.SHARE",
            "TN.VERT.DOUBLED_THIRD",
            "MEL.LEAP.RUN",
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            "TN.HARM.MEDIANT_SIX",
          ],
          "faulty",
        ),
      ],
    },
    {
      heading: "Progressions and harmonic rhythm",
      body: [
        "Progressions that are weak in four-part harmony are weak here too: V–IV and ii–I with both chords in root position (Kennan p.25). V–IV6 is fine.",
        tonal(
          "ex-10.2-retro",
          "Beats 4 and 5 pinned as V and IV: the dominant falls back to the subdominant.",
          K1,
          "E3 F3 E3 G3 | F3 A3 E3 G3 | C3",
          { ...C44, pins: "_ _ _ V | IV _ _ _ | _", harmony: "I6 ii6 I6 V IV IV6 I6 V I" },
          ["MEL.STEPWISE.SHARE", "TN.VERT.DOUBLED_THIRD", "MEL.LEAP.RUN", "TN.HARM.RETROGRESSION"],
          "faulty",
        ),
        "The harmony should change more often from a weak beat to a strong one than across a strong beat: a chord held from a weak beat into the next downbeat makes the rhythm drag (Kennan pp.27–28). Punctus warns when the bass stays too, and suggests a change when only the bass moves.",
        tonal(
          "ex-10.2-held",
          "In A minor (cantus K2): V on the weak third beat is held into the next downbeat as V4/2.",
          "A3 E4 B3 | G#3 A3 D4 | E4 F4 B3 | A3",
          A_MINOR_CF,
          { ...A34, harmony: "i i6 V V42 i6 ii° III iv V i" },
          [
            "CP1.LEAP.SIMULTANEOUS",
            "CP1.MOTION.SIMILAR_SHARE",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "TN.VERT.FIFTH",
            "MEL.OUTLINE.DISSONANT",
            "TN.HARM.HELD",
          ],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Punctus shows the most charitable reading of each beat; pin a numeral when you hear another chord.",
    "Leave out the fifth freely, the third rarely, the root only when the chord has just sounded; avoid doubling the third.",
    "Use a six-four only as a cadential, passing, neighbour or repeated chord, and do not leap to or from its bass.",
    "Avoid V–IV and ii–I in root position, and iii6 or vi6 except as passing chords.",
    "Change the harmony from weak to strong beats rather than holding it over the bar line.",
  ],
  drills: [MOTION],
  sources: [
    "Kennan p.23 (the missing chord member); p.24 (doubling)",
    "Kennan pp.25–27 (progressions to avoid; the uses of the six-four)",
    "Kennan pp.27–28 (harmonic rhythm)",
  ],
};

export const lesson103: Lesson = {
  id: "10.3",
  title: "Opening and closing in a key",
  status: "draft",
  sections: [
    {
      body: [
        "The exercise opens on the **tonic chord**, in root position or first inversion, so that the key is clear at once (Kennan p.37). Over an upbeat it may begin on V, which leads to the tonic on the first downbeat.",
        tonal(
          "ex-10.3-upbeat",
          "The cantus K3 (G major, 2/2) begins with an upbeat: V, then I on the downbeat.",
          "A3 | B3 G3 | A3 G3 | C4 A3 | G3",
          "D3 | G2 B2 | C3 E3 | A2 D3 | G2",
          { key: "G major", metre: "2/2", cantus: "lower", harmony: "V I I6 ii6 vi ii V I" },
          ["TN.VERT.FIFTH"],
          "good",
        ),
        tonal(
          "ex-10.3-open",
          "Opening with G in the bass under E: a tonic six-four, which is neither a clear tonic nor one of the six-four's uses.",
          K1,
          "G3 F3 C3 E3 | F3 A3 E3 G3 | C3",
          C44,
          ["MEL.STEPWISE.SHARE", "TN.HARM.SIX_FOUR", "TN.OPEN.TONIC", "MEL.LEAP.RUN"],
          "faulty",
        ),
      ],
    },
    {
      heading: "The cadence",
      body: [
        "Kennan's cadences end V–I with the **dominant in root position**, approached by one of a few formulas: I (or I6, or vi), then IV or ii6, perhaps a cadential I6/4, then V and I (p.28). This differs from Course A, where the counterpoint often closed with a sixth or third moving out to the octave: in a key, that clausula implies vii°6 or V6/4 before the tonic, and the cadence is weak.",
        tonal(
          "ex-10.3-clausula",
          "The modal clausula below K1: D under B before the final C. The beat implies no root-position V.",
          K1,
          "E3 F3 C3 E3 | F3 A3 E3 D3 | C3",
          C44,
          ["TN.VERT.DOUBLED_THIRD", "TN.CAD.DOMINANT"],
          "faulty",
        ),
        "The **leading tone** rises to the tonic, above all at the cadence, and the seventh of V7 falls by step (Kennan p.24, p.38).",
        tonal(
          "ex-10.3-lt",
          "The leading tone F♯ over the dominant leaps away to D instead of rising to G (cantus K5).",
          "D4 E4 G4 G3 | A3 C4 B3 F#3 | D4",
          "G2 C3 B2 E3 | C3 A2 D3 D3 | G2",
          { key: "G major", metre: "4/4", cantus: "lower" },
          ["MEL.STEPWISE.SHARE", "TN.LT.RESOLUTION"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Minor keys",
      body: [
        "In minor the harmony comes from the **harmonic minor** scale, so V is major, while a line uses the **melodic minor**: the sixth and seventh degrees rise on the way up to the tonic and fall on the way down (Kennan p.14). Neither raised note counts as chromatic. What a line must not do is jump from the lowered sixth to the raised seventh, an **augmented second** (pp.14–15).",
        tonal(
          "ex-10.3-minor",
          "A counterpoint above the cantus K2 in A minor: i i6 i6/4 iv i6 ii° III iv V i. The six-four on beat 3 repeats the tonic harmony.",
          "A3 A4 C4 | F4 A3 D4 | E4 F4 B3 | A3",
          A_MINOR_CF,
          { ...A34, harmony: "i i6 i64 iv i6 ii° III iv V i" },
          ["CP1.MOTION.SIMILAR_SHARE", "MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "TN.VERT.FIFTH"],
          "good",
        ),
        tonal(
          "ex-10.3-aug2",
          "F then G♯ in the counterpoint: an augmented second.",
          "A3 A4 C4 | F4 A3 D4 | E4 F4 G#4 | A4",
          A_MINOR_CF,
          A34,
          [
            "CP1.MOTION.SIMILAR_SHARE",
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "TN.MEL.INTERVAL",
          ],
          "faulty",
        ),
        "For now the exercises stay **diatonic**: a note outside the key, other than the raised sixth and seventh in minor, is an error. Chromatic notes come in lesson 10.4 (Kennan ch.5).",
      ],
    },
  ],
  summary: [
    "Open on the tonic chord in root position or first inversion; over an upbeat, V may lead to it.",
    "Close V–I with V in root position, approached by I, IV or ii6, perhaps a cadential six-four.",
    "The leading tone rises to the tonic; the seventh of V7 falls.",
    "In minor, harmony from the harmonic minor, lines from the melodic minor; no augmented second.",
  ],
  drills: [ESSENTIAL_EAR],
  sources: [
    "Kennan p.14 (the minor scales); pp.14–15 (the augmented second)",
    "Kennan p.24 (the leading tone); p.28 (cadence formulas)",
    "Kennan p.37 (the opening)",
  ],
};

const CHROM_C = { key: "C major", metre: "4/4", chromatic: true };

export const lesson104: Lesson = {
  id: "10.4",
  title: "Chromatic notes: applied chords",
  status: "draft",
  sections: [
    {
      body: [
        "So far a note outside the key was an error. Kennan's next step lets chromatic notes in, as members of **altered chords**: above all the **applied** (secondary) dominants, a V or V7 of a degree other than the tonic, written V/V, V7/IV, V/ii, and the leading-tone chords vii°/x and vii°7/x (Kennan pp.51–53). The raised note is the applied chord's **leading tone**: it rises a half step to the root of the chord it leads to, its **target** (p.56). Punctus reads these chords only in the chromatic exercises, and writes them with the figure before the slash: V65/IV.",
        tonal(
          "ex-10.4-model",
          "Below KC1 in C major: B♭ in the cantus is the seventh of V65/IV, over E with the tritone, and falls to A over IV; C♯ is the third of V/ii and rises to D over ii6.",
          "G4 A4 Bb4 A4 | B4 C#5 D5 B4 | C5",
          "E3 F3 E3 F3 | G3 A3 F3 G3 | C3",
          { ...CHROM_C, cantus: "upper", harmony: "I6 IV V65/IV IV V V/ii ii6 V I" },
          [],
          "good",
        ),
        tonal(
          "ex-10.4-v-of-v",
          "F♯ over D: V/V, its leading tone rising to G over V.",
          "E4 F#4 G4",
          "C3 D3 G2",
          { ...CHROM_C, cantus: "lower", fragment: true, harmony: "I V/V V" },
          [],
          "good",
        ),
        tonal(
          "ex-10.4-resolution",
          "The same F♯ leaps down to D: the applied leading tone does not rise.",
          "E4 F#4 D4",
          "C3 D3 G2",
          { ...CHROM_C, cantus: "lower", fragment: true },
          ["CP1.LEAP.SIMULTANEOUS", "CP1.PERFECT.SIMILAR", "TN.CHROM.RESOLUTION"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Spelling and cross relations",
      body: [
        "A chromatic note is **spelled by where it goes**: raised (♯ or ♮ for a flat) when it rises, lowered when it falls (Kennan p.55). Each then moves by a half step, a minor second. Spelled the other way, the chord it belongs to is no longer a chord of the key.",
        "In a given line a raised note usually works best as the **third** of an applied dominant, the leading tone to the chord it tonicizes; a lowered note usually works best as its **seventh**, falling by step (Kennan p.56).",
        tonal(
          "ex-10.4-semitone",
          "G, G♯, A in one voice: a chromatic half step, G♯ the third of V42/ii rising to A.",
          "G4 G#4 A4",
          "B3 D4 C4",
          { key: "G major", metre: "4/4", cantus: "lower", fragment: true, chromatic: true },
          [],
          "good",
        ),
        tonal(
          "ex-10.4-spelling",
          "A♯ over E falls to A: the chord, V7/IV, needs B♭, its seventh.",
          "G4 A#4 A4",
          "C3 E3 F3",
          { ...CHROM_C, cantus: "lower", fragment: true },
          ["TN.MEL.INTERVAL", "TN.VERT.FIFTH", "TN.CHROM.SPELLING"],
          "faulty",
        ),
        "A note and its chromatic alteration belong in the **same voice**. When one voice has C and the other C♯ just after, the clash is a **cross relation**, to be avoided whether or not notes come between (p.55). In minor, the raised and lowered sixth and seventh of the melodic minor are exempt (p.56).",
        tonal(
          "ex-10.4-cross",
          "C in the cantus, then C♯ in the counterpoint on the next beat.",
          "C5 G4 F4",
          "E3 C#4 D4",
          { ...CHROM_C, cantus: "upper", fragment: true },
          ["MEL.LEAP.RECOVERY", "MEL.OUTLINE.DISSONANT", "TN.CROSS_RELATION"],
          "faulty",
        ),
        tonal(
          "ex-10.4-same-voice",
          "The counterpoint has just had C and makes the change itself: no cross relation.",
          "C5 G4 F4",
          "C4 C#4 D4",
          { ...CHROM_C, cantus: "upper", fragment: true },
          [],
          "good",
        ),
      ],
    },
    {
      heading: "In minor",
      body: [
        "In minor the same chords lead to III, iv, V, VI and VII. Over KC2 the cantus's D♯ makes V65/V; the counterpoint's A is its seventh and falls, as every seventh does.",
        tonal(
          "ex-10.4-minor",
          "Above KC2 in A minor: i ii° III ii°6 V65/V V i6 ii°6 V i.",
          "C5 D5 E5 | B4 A4 G#4 | A4 B4 G#4 | A4",
          "A3 B3 C4 | D4 D#4 E4 | C4 D4 E4 | A3",
          {
            key: "A minor",
            metre: "3/4",
            cantus: "lower",
            chromatic: true,
            harmony: "i ii° III ii°6 V65/V V i6 ii°6 V i",
          },
          [],
          "good",
        ),
        "These exercises stay in one key: applied chords **tonicize** a degree for a moment, but nothing modulates. Lesson 10.5 takes the next step (Kennan pp.53–54).",
      ],
    },
    {
      heading: "Beats marked *",
      body: [
        "Kennan's Workbook (p.15) also marks some beats of a diatonic cantus with *: **imply an altered harmony there**, in most cases a secondary dominant of the next chord. The chromatic note is yours to choose: often a raised note that is the leading tone of the next chord, or a lowered one that is its seventh.",
        "In the cantus list, **Imply altered harmonies at \\*** has such exercises. Punctus checks that each marked beat reads as an applied chord or the Neapolitan.",
      ],
    },
  ],
  summary: [
    "A chromatic note belongs to an altered chord: an applied dominant or leading-tone chord, or the Neapolitan.",
    "The applied leading tone rises a half step to its target; the seventh falls.",
    "Spell a chromatic note by where it goes: raised going up, lowered going down.",
    "Keep a note and its alteration in the same voice: avoid cross relations.",
  ],
  drills: [ESSENTIAL],
  sources: [
    "Kennan pp.51–53 (altered chords)",
    "Kennan p.55 (spelling; cross relations)",
    "Kennan pp.56–58 (chromatic notes in two voices)",
  ],
};

const KM1 = "E4 D4 C4 E4 | F#4 G4 A4 B4 | C5 B4 A4 F#4 | G4";
const C_TO_G = { key: "C major", keys: "C major>G major", metre: "4/4", chromatic: true };

export const lesson105: Lesson = {
  id: "10.5",
  title: "Modulation: the pivot chord",
  status: "draft",
  sections: [
    {
      body: [
        "A longer exercise may **modulate**: leave the home key and end in another. Kennan teaches one way for the student's work, **common-chord modulation** (pp.53–54): a chord that belongs to both keys, the **pivot**, is heard first in the old key and then in the new one. From C major to G major, C–E–G is I in C and IV in G, written **I=IV**, and under the score as I=G: IV, the new key's name before its reading.",
        "The new keys are the **closely related** ones, whose signatures differ by at most one sharp or flat: from a major key most often its dominant, V; from a minor key its relative major, III (Kennan p.81).",
        tonal(
          "ex-10.5-model",
          "Below KM1, C major to G major: the pivot I=IV on beat 4, the last chord the keys share before the cantus's F♯; then V I in G, and the final cadence ii6 V I in G.",
          KM1,
          "C3 G3 A3 C3 | D3 B2 C3 G3 | E3 G3 C3 D3 | G2",
          {
            ...C_TO_G,
            cantus: "upper",
            harmony: "C: I V vi I=G: IV V I6 ii6 I IV6 I ii6 V I",
          },
          ["MEL.STEPWISE.SHARE", "MEL.LEAP.RUN"],
          "good",
        ),
        "Punctus reads the key of every beat once the counterpoint is complete. It places the pivot as late as the music allows, on the last chord the two keys share before the new key's own notes; you may pin a pivot of your own with both numerals, as in vi=ii.",
      ],
    },
    {
      heading: "Confirming the new key",
      body: [
        "Kennan's new key is **established by a cadence** (p.54). Punctus asks three things of each change of key:",
        "**A common chord.** Jumping from a chord of the old key straight to the new key's own chords, with no chord the keys share between them, is an error.",
        tonal(
          "ex-10.5-direct",
          "ii6 of C (D–F–A) goes straight to V of G (D–F♯–A) at the end: no chord the keys share.",
          "E4 B3 C4 D4 | B3 C4 F4 F#4 | G4",
          "C3 G2 A2 F2 | G2 C3 D3 D3 | G2",
          { ...C_TO_G, cantus: "lower", harmony: "C: I V vi ii6 V I ii G: V I" },
          ["TN.MOD.PIVOT"],
          "faulty",
        ),
        '**The new key\'s own note.** At least one note that the new key has and the old one lacks (F♯ for G after C) must sound before its cadence. Without it a D–A to G "cadence" is still heard as V–I of C.',
        tonal(
          "ex-10.5-no-confirm",
          "The reading turns to G on beat 12, but no F♯ sounds: the close is heard in C.",
          "E4 D4 C4 E4 | G4 A4 B4 G4 | E4 C5 B4 A4 | G4",
          "E3 G3 A3 C4 | B3 A3 G3 B3 | C4 A3 G3 D4 | G3",
          { ...C_TO_G, cantus: "upper", harmony: "C: I6 V vi I V6 vi V V6 I IV6 V=G: I V I" },
          ["TN.VERT.DOUBLED_THIRD", "TN.VERT.FIFTH", "TN.MOD.CONFIRM"],
          "faulty",
        ),
        "**A cadence before moving on.** In a there-and-back plan (C, G, then C again), the middle key needs its own V (root position) to I on a strong beat before the next pivot. The last key's cadence is the exercise's final cadence.",
      ],
    },
    {
      heading: "In minor",
      body: [
        "From a minor key the usual goal is the relative major. A minor and C major share every chord of the natural minor, so the pivot can come anywhere; here iv6 of A minor turns into ii6 of C.",
        tonal(
          "ex-10.5-minor",
          "Above KM2, A minor to C major: i iv V i, then the pivot iv6=ii6 and a cadence in C.",
          "C4 A4 G#4 | A4 D5 B4 | C5 A4 F4 | C5 A4 B4 | C5",
          "A3 D3 E3 | A3 F3 G3 | C3 F3 D3 | E3 F3 G3 | C3",
          {
            key: "A minor",
            keys: "A minor>C major",
            metre: "3/4",
            cantus: "lower",
            chromatic: true,
            harmony: "a: i iv V i iv6=C: ii6 V I IV ii I6 IV V I",
          },
          ["MEL.STEPWISE.SHARE", "MEL.LEAP.RUN"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Modulate to a closely related key through a pivot: a chord both keys share, read in each (I=IV).",
    "From major, most often to V; from minor, to III.",
    "Let the new key sound its own note (F♯ for G after C) and confirm it with a cadence, V to I.",
    "Punctus reads the keys once every beat is filled; pin a pivot as old=new if you hear it elsewhere.",
  ],
  drills: [ESSENTIAL],
  sources: [
    "Kennan pp.53–54 (common-chord modulation; the new key established by a cadence)",
    "Kennan p.81 (the usual goals: V in major, III in minor)",
    "Kennan pp.138–140 (closely related keys)",
  ],
};

const KP1 = "E5 F5 D5 B4 | C5 E5 G5 F5 | E5 C5 A4 B4 | C5";
const KP1_PHRASES = { key: "C major", metre: "4/4", cantus: "upper" as const, phrases: [5] };

export const lesson106: Lesson = {
  id: "10.6",
  title: "Harmonic rhythm and cadences",
  status: "draft",
  sections: [
    {
      body: [
        "The **harmonic rhythm** is the rhythm of the chord changes. In note against note it is normally one chord a beat, with the harmony changing from a weak beat to a strong one; a chord held from a weak beat into a strong beat stalls the music (lesson 10.2, Kennan pp.27–28).",
        'In **triple metre** one pattern is "generally avoided": a chord that enters on beat 2 and holds through beat 3, short then long, gives the second beat an unnatural accent (Kennan p.28). Punctus suggests changing it. Repeated in the next bar, the pattern sounds intended, and Punctus leaves it alone.',
        tonal(
          "ex-10.6-short-long",
          "Above an original cantus in A minor: i6 on beat 2 of bar 2 is held through beat 3 as i6/4.",
          "E4 D4 C4 | F4 A4 C5 | A4 B4 G#4 | A4",
          "A2 B2 C3 | D3 C3 E3 | F3 D3 E3 | A2",
          {
            key: "A minor",
            metre: "3/4",
            cantus: "lower",
            harmony: "i ii° III iv i6 i64 VI ii°6 V i",
          },
          [
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "TN.HARM.SHORT_LONG",
            "TN.VERT.OCTAVE",
          ],
          "faulty",
        ),
        "The **cadential six-four** falls on a strong beat, and in triple metre that means beat 1 or beat 2 (Kennan p.28).",
        tonal(
          "ex-10.6-cadential",
          "Above an original cantus in C major: ii6, then I6/4 on beat 2 of bar 3, V on beat 3 and I.",
          "G4 F4 E4 | D4 G4 F4 | D4 E4 B3 | C4",
          "C3 D3 E3 | F3 E3 D3 | F3 G3 G2 | C3",
          {
            key: "C major",
            metre: "3/4",
            cantus: "lower",
            harmony: "I ii iii ii6 iii vii°6 ii6 I64 V I",
          },
          ["MEL.CLIMAX.REPEATED"],
          "good",
        ),
      ],
    },
    {
      heading: "Cadences inside the exercise",
      body: [
        "A longer cantus may fall into **two phrases**. Where the first ends (a breath mark over the cantus), the counterpoint makes a cadence: **authentic**, V then I, both in root position; **deceptive**, V then vi; or **half**, ending on V. The counterpoint keeps moving through it, so the music goes on (Kennan pp.28–29, Ex.16–17).",
        tonal(
          "ex-10.6-authentic",
          "Below KP1, an original cantus in two phrases: V then I on beat 5 ends the first phrase, and the line moves straight on.",
          KP1,
          "C4 A3 B3 G3 | C4 A3 G3 B3 | C4 A3 D4 G3 | C4",
          { ...KP1_PHRASES, harmony: "I IV6 V6 V I vi V V65 I vi ii V I" },
          ["MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "TN.VERT.FIFTH"],
          "good",
        ),
        tonal(
          "ex-10.6-deceptive",
          "The same phrase ending V then vi: a deceptive cadence.",
          KP1,
          "C4 A3 B3 G3 | A3 C4 G3 A3 | C4 A3 D4 G3 | C4",
          { ...KP1_PHRASES, harmony: "I IV6 V6 V vi I V IV6 I vi ii V I" },
          ["MEL.LEAP.RUN", "MEL.STEPWISE.SHARE"],
          "good",
        ),
        tonal(
          "ex-10.6-no-cadence",
          "E under the cantus's C on beat 5: V then I6 is no cadence.",
          KP1,
          "C4 A3 B3 G3 | E3 A3 G3 B3 | C4 A3 D4 G3 | C4",
          { ...KP1_PHRASES, harmony: "I IV6 V6 V I6 vi V V65 I vi ii V I" },
          [
            "CP1.PERFECT.SIMILAR",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "TN.CAD.INTERIOR",
            "TN.VERT.FIFTH",
          ],
          "faulty",
        ),
      ],
    },
    {
      heading: "Horn fifths",
      body: [
        "One approach to a fifth by similar motion is allowed: the **horn fifth**, where the upper voice falls by step from the third degree to the second while the lower falls from the tonic to the dominant, a third moving to a fifth (Kennan p.32, Ex.20).",
        tonal(
          "ex-10.6-horn",
          "Below K1: E over C, then D over G at the opening.",
          "E5 D5 C5 G4 | A4 F4 G4 B4 | C5",
          "C4 G3 A3 B3 | D3 A3 E3 G3 | C4",
          { key: "C major", metre: "4/4", cantus: "upper", harmony: "I V vi V6 ii IV6 I6 V I" },
          ["MEL.CLIMAX.REPEATED", "MEL.LEAP.RUN", "MEL.STEPWISE.SHARE"],
          "good",
        ),
      ],
    },
    {
      heading: "Two beats, one chord; two chords, one beat",
      body: [
        "In florid counterpoint a harmony now and then lasts **two beats**: one beat then has no essential interval of its own, only a non-harmonic tone against the cantus, and takes its chord from the beat beside it (Kennan p.45, Ex.12). Punctus reads such a beat automatically when no chord explains it on its own, and shows its chord in brackets.",
        tonal(
          "ex-10.6-held",
          "2:1 below an original cantus (florid lines are taught in Lesson 11.1): on beat 5 the cantus C is an appoggiatura over G and B, so V spans beats 5 and 6.",
          "E4 F4 D4 E4 | C4 B3 A3 B3 | C4",
          "C3 G3 A3 F3 G3 B3 E3 F3 | G3 B2 G3 D3 F3 D3 G2 D3 | C3",
          {
            key: "C major",
            metre: "4/4",
            cantus: "upper",
            ratio: 2,
            harmony: "I IV6 V iii (V) V ii6 V I",
          },
          ["TN2.LINE.ARPEGGIO", "TN2.MEL.STEP_LEAP"],
          "good",
        ),
        'In 4:1 the harmony may also change **once within a beat**, "occasionally" and "if necessary", never more often (Kennan p.64). Punctus reads two chords in a beat only where no single chord explains more of its notes, and points it out as a suggestion.',
        tonal(
          "ex-10.6-split",
          "4:1 above an original cantus (see Lesson 11.1 for florid lines): on the penultimate beat C–E then B–D over G read I6/4 then V.",
          "G4 A4 F4 G4 D4 C4 D4 F4 E4 G4 F4 D4 E4 F4 E4 D4 | A4 F4 G4 F4 A4 G4 A4 F4 C4 E4 B3 D4 | E4",
          "C3 A2 F2 D3 | E3 F3 G2 | C3",
          {
            key: "C major",
            metre: "4/4",
            cantus: "lower",
            ratio: 4,
            harmony: "I ii43 ii6 ii iii ii6 I64+V I",
          },
          ["TN.HARM.HELD", "TN.VERT.DOUBLED_THIRD", "TN2.HARM.SPLIT", "TN2.MEL.STEP_LEAP"],
          "good",
        ),
        "A **pedal point**, one note held or repeated in the bass under changing harmony, belongs to free composition rather than these exercises (Kennan p.42); Punctus does not read one yet.",
      ],
    },
  ],
  summary: [
    "Change chords from a weak beat to a strong one; in 3/4 avoid a chord held from beat 2 through beat 3, unless the pattern repeats.",
    "In triple metre the cadential six-four may fall on beat 1 or beat 2.",
    "End each phrase with a cadence: V–I, V–vi or a half cadence on V, and keep the counterpoint moving through it.",
    "A horn fifth (3–2 over 1–5) is not a faulty direct fifth.",
    "In florid lines a chord may span two beats, and in 4:1 change once within a beat, now and then.",
  ],
  drills: [ESSENTIAL],
  sources: [
    "Kennan pp.27–28 (harmonic rhythm; Ex.14–15)",
    "Kennan pp.28–29 (cadences; interior cadences, Ex.16–17)",
    "Kennan p.32 (horn fifths, Ex.20); p.42 (pedal point)",
    "Kennan p.45 (a harmony over two beats, Ex.12); p.64 (two chords in a 4:1 beat)",
  ],
};

export const lesson107: Lesson = {
  id: "10.7",
  title: "Self-test: chapters 2 and 3",
  status: "draft",
  sections: [
    {
      body: [
        "Kennan closes his chapters on the single line and on two-voice principles with a few questions for the student to answer alone (p.34). These are Punctus's own questions on the same points: the fourth, parallel octaves, essential and unessential intervals, the six-four, step-progressions and leaps in one direction.",
        "Pick an answer and Punctus marks it, says why and names the page where Kennan teaches it. Nothing is recorded: take the test as often as you like; the answers come in a new order each time.",
      ],
    },
  ],
  summary: [
    "A self-test checks the ideas behind the rules, not the notes of an exercise.",
    "Each answer comes with its reason and Kennan's page.",
  ],
  drills: [
    {
      kind: "quiz",
      pool: [],
      presentation: "melodic",
      sense: "score",
      questions: 0,
      title: "Questions on chapters 2 and 3",
      quiz: "ST-K3",
    },
  ],
  sources: ["Kennan p.34 (self-test on chapters 2–3); the pages of each answer are given with it"],
};
