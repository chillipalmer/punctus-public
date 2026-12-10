/**
 * Three voices, note against note (docs/rulebook-three-voice.md): Unit 13 after Fux (Gradus
 * Part II ch.1; his figures are public domain, checked note by note against Mann's translation)
 * and Unit 14 after Kennan ch.11, whose own examples are under copyright and never shown: the
 * tonal settings are Punctus's own, on the original cantus K1 (library/kennan.ts). The tests
 * prove that each example raises exactly the findings listed.
 */
import type { DrillSpec, Example, Lesson } from "./content";

type Part = "upper" | "middle" | "lower";
const NAMES: Record<Part, string> = {
  upper: "Upper voice",
  middle: "Middle voice",
  lower: "Lower voice",
};

const three = (
  id: string,
  caption: string,
  [upper, middle, lower]: [string, string, string],
  t: NonNullable<Example["three"]>,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: (["upper", "middle", "lower"] as const).map((p, i) => ({
      notes: [upper, middle, lower][i] as string,
      name: t.cantus === p ? "Cantus" : NAMES[p],
    })),
    three: t,
    findings,
    verdict,
  },
});

const FIG101: [string, string, string] = [
  "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
  "F3 A3 C4 A3 B3 D4 C4 E4 D4 C#4 D4",
  "D3 D3 A3 F3 E3 D3 F3 C3 D3 A3 D3",
];
const FUX_D = { cantus: "upper", profile: "fux-literal", final: "D" } as const;

const CLASSES: DrillSpec = {
  kind: "class",
  pool: ["m3", "M3", "P4", "P5", "m6", "M6", "P8", "M2", "m7", "A4"],
  presentation: "harmonic",
  sense: "score",
  questions: 10,
  title: "Consonant or not",
};
const MOTION: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};

export const lesson131: Lesson = {
  id: "13.1",
  title: "Three voices in the modes",
  status: "draft",
  sections: [
    {
      body: [
        "With a third voice the counterpoint becomes harmony. Fux's rule is to give each bar the **harmonic triad** where you can: a third and a fifth above the lowest voice, or a third and a sixth when the fifth is not possible (Fux p.71, p.78). The fourth, a dissonance against the bass, is a consonance between the two upper voices, so a sixth chord (third and sixth above the bass) is complete too.",
        three(
          "ex-13.1-fig101",
          "Fux's Fig.101: the cantus on top, a middle voice and a bass. Most bars sound a full triad. The suggestions point at a skipping bass and one hidden twelfth in bars 7–8, which Fux tolerates when nothing else is possible.",
          FIG101,
          FUX_D,
          ["MEL.CLIMAX.REPEATED", "MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "T3.PERFECT.DIRECT"],
          "good",
        ),
        "The lowest voice opens and closes on the final. It moves more freely than a two-voice counterpoint: it is the bass of the harmony, and Fux's basses leap like one.",
      ],
    },
    {
      heading: "Every pair of voices",
      body: [
        "Parallel fifths and octaves are forbidden between **any** two voices, the middle voice included (Fux p.76). Check each pair: upper and middle, upper and lower, middle and lower.",
        three(
          "ex-13.1-parallel",
          "Fig.101 with the middle voice changed in bars 5–6: it moves in octaves with the bass.",
          [FIG101[0], "F3 A3 C4 A3 E4 D4 C4 E4 D4 C#4 D4", FIG101[2]],
          FUX_D,
          [
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "T3.PERFECT.DIRECT",
            "T3.PERFECT.PARALLEL",
          ],
          "faulty",
        ),
        "Hidden fifths and octaves (similar motion into a perfect interval) matter most between the **outer** voices. Between the bass and the middle voice Fux allows them freely (Mann n.7 p.103), but between the two upper voices he faults even a diminished fifth reached by similar motion (pp.76–77).",
        three(
          "ex-13.1-hidden",
          "Joseph's first attempt, which Aloys criticises (Fig.98): all three voices rise into bar 2, and the two upper voices arrive on a diminished fifth by similar motion.",
          ["E4 F4 E4 D4 D4 C4", "G3 B3 C4 A3 B3 C4", "C3 D3 E3 F3 G3 C3"],
          { cantus: "lower", profile: "fux-literal", final: "C" },
          ["MEL.CLIMAX.REPEATED", "T3.PERFECT.DIRECT"],
          "faulty",
        ),
      ],
    },
    {
      heading: "The close",
      body: [
        "As in two voices, two of the voices close by contrary steps onto the final: a sixth to an octave, or a third to a unison. The third voice is free, usually the bass leaping from the fifth degree to the final. The last chord holds octaves and fifths; Fux never ends on a minor third, and allows a major third when the fifth would make consecutive fifths (pp.80–82).",
        three(
          "ex-13.1-fig106",
          "Fux's Fig.106 in the E mode: the last chord has a major third, G♯, because a fifth (B) would follow the fifth of the bar before.",
          [
            "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
            "G3 A3 F3 E3 F3 C4 E4 C4 A3 G#3",
            "E3 F3 D3 A2 F2 F2 C3 C3 D3 E3",
          ],
          { cantus: "upper", profile: "fux-literal", final: "E" },
          [
            "MEL.STEPWISE.SHARE",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RUN",
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            "MEL.LEAP.RECOVERY",
            "MEL.OUTLINE.DISSONANT",
            "T3.CLOSE.MAJOR_THIRD",
          ],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Give each bar the full triad where you can: a third and a fifth, or a third and a sixth, above the bass.",
    "The fourth is a dissonance against the bass but a consonance between the upper voices.",
    "No parallel fifths or octaves between any two voices; hidden ones matter most in the outer voices and between the upper voices.",
    "Two voices close by contrary steps onto the final; the last chord has no minor third.",
  ],
  drills: [CLASSES, MOTION],
  sources: [
    "Fux, trans. Mann pp.71–78 (three voices: the triad, the fourth, hidden fifths)",
    "Fux, trans. Mann pp.78–85, Figs.101–119 (first species in three voices)",
    "Mann n.7 p.103 (hidden fifths between the inner pair)",
  ],
};

const K1 = "E5 D5 C5 G4 | A4 F4 G4 B4 | C5";
const K1_BASS = "C3 B2 C3 E3 | F3 D3 E3 G3 | C3";
const K1_MIDDLE = "C4 G4 E4 C4 | C4 D4 C4 D4 | E4";
const KENNAN = {
  cantus: "upper",
  profile: "kennan-tonal-1to1",
  key: "C major",
  metre: "4/4",
} as const;

export const lesson141: Lesson = {
  id: "14.1",
  title: "Three voices in a key",
  status: "draft",
  sections: [
    {
      body: [
        "In three voices the chord is no longer implied: it sounds. Every note must belong to the chord of its beat, and Punctus reads that chord from all three notes. The rules of Unit 10 for the outer voices still hold (the progression, six-fours, the leading tone and the cadence); the middle voice fills in the harmony (Kennan pp.156–159).",
        three(
          "ex-14.1-model",
          "A three-voice setting of K1 with the cantus on top. The middle voice repeats a note once, which Kennan allows in the middle voice only, where a change is often awkward.",
          [K1, K1_MIDDLE, K1_BASS],
          { ...KENNAN, harmony: "I V6 I I6 IV ii I6 V I" },
          ["MEL.LEAP.RUN", "TN3.MEL.REPEAT_MIDDLE"],
          "good",
        ),
      ],
    },
    {
      heading: "Complete chords and doubling",
      body: [
        "A triad in three voices should have its **third**: without it the chord is neither major nor minor. On the first and last beat a tripled root is acceptable (Kennan Ex.18). Double the root by preference; a doubled fifth with the root left out is weak, and a doubled third in a primary triad is a slight fault unless the outer voices move by contrary steps.",
        three(
          "ex-14.1-no-third",
          "On beat 3 the middle voice drops to G, so the tonic chord has only its root and fifth.",
          [K1, "C4 G4 G3 C4 | C4 D4 C4 D4 | E4", K1_BASS],
          KENNAN,
          ["MEL.LEAP.RUN", "TN3.CHORD.NO_THIRD", "TN3.MEL.REPEAT_MIDDLE"],
          "faulty",
        ),
        "Three notes can still be read more than one way. B, D and D on beat 2 read charitably as vii° with its third doubled, and Punctus reports nothing. If you mean V6, pin it: the rules then see a dominant without its root.",
        three(
          "ex-14.1-pinned",
          "B, D, D on beat 2 pinned as V6: the root, G, is missing and the fifth is doubled.",
          [K1, "C4 D4 E4 C4 | C4 D4 C4 D4 | E4", K1_BASS],
          { ...KENNAN, pins: "_ V6 _ _ | _ _ _ _ | _", harmony: "I V6 I I6 IV ii I6 V I" },
          ["MEL.CLIMAX.REPEATED", "TN3.CHORD.DOUBLED_FIFTH", "TN3.MEL.REPEAT_MIDDLE"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Dissonance in three voices",
      body: [
        "A dissonance between two voices is allowed only where the chord explains it: the seventh of a seventh chord, or the tritone of a diminished triad or of V7 (Kennan p.157, Ex.19). A perfect fourth above the bass is never part of a chord here.",
        three(
          "ex-14.1-fourth",
          "D in the bass on beat 4 puts G a fourth (an eleventh) above it, and C a seventh: no chord of the key holds D, G and C.",
          [K1, K1_MIDDLE, "C3 B2 C3 D3 | F3 D3 E3 G3 | C3"],
          { ...KENNAN, harmony: "I V6 I ? IV ii I6 V I" },
          ["MEL.LEAP.RUN", "TN.VERT.DISSONANT", "TN3.MEL.REPEAT_MIDDLE"],
          "faulty",
        ),
        "Keep the two upper voices within an octave of each other; the bass may lie further below (p.159). Kennan's ranges are C4–A5 for the top voice, F3–E5 for the middle and E2–C4 for the bottom (Ex.22).",
      ],
    },
  ],
  summary: [
    "Every note belongs to the chord of its beat, and Punctus reads the chord from all three notes.",
    "Keep the third; double the root by preference. A tripled root is fine on the first and last beat.",
    "A dissonance must be part of the chord: a seventh, or the tritone of a diminished triad or V7. Never a fourth above the bass.",
    "Upper voices within an octave; the middle voice may repeat a note where a change is awkward.",
  ],
  drills: [CLASSES, MOTION],
  sources: [
    "Kennan pp.156–159 (three voices, note against note; Ex.18 doubling, Ex.19 sevenths, Ex.22 ranges)",
    "Kennan p.38 (the directions for the 1:1 exercise)",
  ],
};
