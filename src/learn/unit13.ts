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
      heading: "When the triad gives way",
      body: [
        "The full triad is the aim, not a law. Where the fifth would bring perfect consonances one after another, Fux takes the sixth or the octave instead (pp.72–73).",
        three(
          "ex-13.1-fig91",
          "Fux's Fig.91, over a bass rising by step (the given voice here): the sixth in bar 4 and the octaves in bars 3 and 6 stand where a fifth would make successive fifths.",
          ["G4 F4 E4 D4 D4 C4", "E4 D4 C4 A3 B3 C4", "C3 D3 E3 F3 G3 C3"],
          { cantus: "lower", profile: "fux-literal", final: "C" },
          [],
          "good",
        ),
        "Which chord a bass note takes also depends on where the bass goes. When the bass's E leaps away instead of rising a semitone to F, Fux gives it the fifth rather than the sixth (pp.74–75).",
        three(
          "ex-13.1-fig96",
          "Fux's Fig.96, first pair: the bass E leaps down to C, so its chord has the fifth, B.",
          ["B3 C4", "G3 E3", "E3 C3"],
          { cantus: "lower", profile: "fux-literal", final: "C", fragment: true },
          [],
          "good",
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

// ---------------------------------------------------------------------------
// One voice in the later species (rulebook-three-voice-species.md; Fux Part II chs.2-5)
// ---------------------------------------------------------------------------

const FUX_D_CF = "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4";
const FIG121_BASS = "D3 D3 C3 G3 E3 D3 F3 C3 D3 A3 D3";
const FIG121_MIDDLE =
  "r/2 F3/2 | A3/2 B3/2 | C4/2 A3/2 | B3/2 A3/2 | G3/2 B3/2 | D4/2 B3/2 | A3/2 C4/2 | E4/2 C4/2 | A3/2 D4/2 | ~/2 C#4/2 | D4/1";
const FIG130_UPPER =
  "A4/4 D4/4 F4/4 G4/4 | A4/4 F4/4 A4/4 B4/4 | C5/4 B4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | E5/4 D5/4 B4/4 C#5/4 | D5/4 F5/4 E5/4 D5/4 | C5/4 A4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 D4/4 A4/4 B4/4 | C#5/4 A4/4 B4/4 C#5/4 | D5/1";
const FIG154_UPPER =
  "r/2 A4/2 | ~/4 F4/4 A4/4 B4/4 | C5/4 G4/4 C5/2 | ~/4 B4/8 A4/8 B4/2 | ~/4 G4/4 B4/4 C#5/4 | D5/4 F5/4 E5/4 D5/4 | C5/4 F4/4 F5/2 | ~/4 E5/8 D5/8 E5/2 | ~/4 A4/4 D5/2 | ~/2 C#5/2 | D5/1";
const FIG154_BASS = "D3 D4 C4 G3 E3 D3 F3 C4 D4 A3 D3";
/** As SP, on any final. */
const SP3 = (species: 2 | 3 | 4 | 5, cantus: Part, final: "C" | "D" | "G") =>
  ({ cantus, profile: "fux-literal", final, species }) as const;
const SP = (species: 2 | 3 | 4 | 5, cantus: Part, final: "D" | "E" | "F" = "D") =>
  ({ cantus, profile: "fux-literal", final, species }) as const;

export const lesson132: Lesson = {
  id: "13.2",
  title: "Half notes in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "Now one voice moves in half notes against two in whole notes, one of them the cantus. Fux asks for nothing new: the half notes keep the rules of the second species against **each** whole note, and the three voices keep the rules of the last lesson (Fux pp.86–89). Write the whole-note voice first, then the half notes.",
        three(
          "ex-13.2-fig121",
          "Fux's Fig.121: the cantus on top, half notes in the middle, a bass in whole notes. The half notes begin after a rest, and in bar 10 a tie carries the A over the bar line to avoid an empty octave at the cadence.",
          [FUX_D_CF, FIG121_MIDDLE, FIG121_BASS],
          SP(2, "upper"),
          ["MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "T3.PERFECT.DIRECT"],
          "good",
        ),
        "Every downbeat is consonant with both whole notes, reckoned from the lowest voice: a fourth between two upper voices is consonant here too. A dissonance on the second half passes by step, as in two voices.",
      ],
    },
    {
      heading: "Fifths on the downbeats",
      body: [
        "In two voices, fifths on successive downbeats are faulty unless a large leap separates them. In three voices Fux lets a skip of a **third** save them, for the sake of the full triad (p.86).",
        three(
          "ex-13.2-fig120",
          "Fux's Fig.120 (with a second half added to bar 2): A3 and G3 on the downbeats are fifths above D3 and C3, but the half notes skip a third between them.",
          ["A4 E4", "A3/2 F3/2 | G3/2 E3/2", "D3 C3"],
          { ...SP(2, "upper"), fragment: true },
          [],
          "good",
        ),
        three(
          "ex-13.2-accented",
          "Fig.121 changed in bar 3: the half notes move by step from A3 to G3 to A3, and the downbeats of bars 2 and 3 are fifths above the bass. A step does not hide them.",
          [
            FUX_D_CF,
            "r/2 F3/2 | A3/2 B3/2 | G3/2 A3/2 | B3/2 A3/2 | G3/2 B3/2 | D4/2 B3/2 | A3/2 C4/2 | E4/2 C4/2 | A3/2 D4/2 | ~/2 C#4/2 | D4/1",
            FIG121_BASS,
          ],
          SP(2, "upper"),
          ["CP2.PERFECT.ACCENTED", "MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "T3.PERFECT.DIRECT"],
          "faulty",
        ),
        "A tie is allowed in the half notes only near the end, into the next-to-last bar (pp.87–88); elsewhere keep the line moving.",
      ],
    },
  ],
  summary: [
    "Write the whole-note voice first, then the half notes against both whole notes.",
    "Every downbeat consonant, reckoned from the lowest voice; weak dissonances pass by step.",
    "Fifths on successive downbeats are saved by a skip of a third in three voices.",
    "A tie only into the next-to-last bar, at the cadence.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann pp.86–89, Figs.120–129 (second species in three voices)"],
};

export const lesson133: Lesson = {
  id: "13.3",
  title: "Quarters in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "Four quarters against each whole note, with the third-species rules against each of the two whole notes (Fux pp.89–92). The quarters often carry the harmony through the bar: Fux looks for the full triad in any of the first three quarters (p.91).",
        three(
          "ex-13.3-fig130",
          "Fux's Fig.130: quarters on top, the cantus in the middle, a bass in whole notes. The C♯ in bar 5 rises a half step to D, as Fux writes it inside the line.",
          [FIG130_UPPER, FUX_D_CF, FIG121_BASS],
          SP(3, "middle"),
          ["CP1.MODE.FICTA_NONCADENTIAL", "MEL.LEAP.RECOVERY", "MEL.STEPWISE.SHARE"],
          "good",
        ),
      ],
    },
    {
      heading: "The third quarter",
      body: [
        "As in two voices, a dissonance on the third quarter must pass by step in one direction. A neighbour note there is not allowed.",
        three(
          "ex-13.3-third-beat",
          "Fig.130 changed in bar 2: the quarters turn A–F–E–F, and E on the third quarter is a dissonant neighbour against the cantus F.",
          [
            "A4/4 D4/4 F4/4 G4/4 | A4/4 F4/4 E4/4 F4/4 | C5/4 B4/4 G4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | E5/4 D5/4 B4/4 C#5/4 | D5/4 F5/4 E5/4 D5/4 | C5/4 A4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 D4/4 A4/4 B4/4 | C#5/4 A4/4 B4/4 C#5/4 | D5/1",
            FUX_D_CF,
            FIG121_BASS,
          ],
          SP(3, "middle"),
          [
            "CP1.MODE.FICTA_NONCADENTIAL",
            "CP3.VERT.THIRD_BEAT",
            "MEL.LEAP.RECOVERY",
            "MEL.STEPWISE.SHARE",
          ],
          "faulty",
        ),
        "Fux does write a **lower** dissonant neighbour on a weak quarter in three voices (Fig.132, Mann n.2 p.92); Punctus accepts it under Fux's rules.",
      ],
    },
  ],
  summary: [
    "Quarters against both whole notes, by the third-species rules.",
    "The full triad may fall on any of the first three quarters.",
    "On the third quarter a dissonance passes by step; a lower neighbour on a weak quarter is Fux's licence.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann pp.89–92, Figs.130–134 (third species in three voices)"],
};

export const lesson134: Lesson = {
  id: "13.4",
  title: "Ligatures in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "Each second half is tied over into the next bar. Fux treats the half on the second beat as the one that carries the harmony; the tied note on the downbeat is a suspension when it clashes, and steps down to a consonance (pp.94–103).",
        three(
          "ex-13.4-fig141",
          "Fux's Fig.141: ligatures on top over the cantus and a bass. In bar 3 the tied D is a fourth above the bass G, which holds on from bar 2: over a held bass Fux accepts it (pp.98–99).",
          [
            "r/2 A4/2 | ~/2 D5/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 F5/2 | ~/2 E5/2 | ~/2 D5/2 | ~/2 C#5/2 | D5/1",
            FUX_D_CF,
            "D3 D3 G3 G3 E3 F3 F3 C3 D3 A3 D3",
          ],
          SP(4, "middle"),
          [],
          "good",
        ),
        "Fux shows what the ligatures do by writing the same bars twice. Without them the voices move together onto plain consonances; with them, one voice arrives late, making 9–8, 7–6 and 4–3 on the way, while the third voice keeps the consonance it would have had anyway (pp.93–94).",
        three(
          "ex-13.4-fig135",
          "Fux's Fig.135, without ligatures (bars 2–5; Fux opens the middle voice with a half rest). The unison in the last bar is only a suggestion.",
          ["F4 E4 D4 C4", "D4 C4 B3 C4", "D3 E3 G3 C3"],
          { cantus: "lower", profile: "fux-literal", final: "C", fragment: true },
          ["T3.VERT.UNISON"],
          "good",
        ),
        three(
          "ex-13.4-fig136",
          "Fux's Fig.136, with ligatures in the middle voice over a bass taken as the given voice: the same consonances, each delayed by a suspension.",
          ["G4 F4 E4 D4 C4", "r/2 E4/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 B3/2 | C4/1", "C3 D3 E3 G3 C3"],
          SP3(4, "lower", "C"),
          [],
          "good",
        ),
        "Over a held bass (a pedal) a ligature may even consist of dissonances only, which Fux calls not only correct but very beautiful (p.98). The middle voice may pass through a fourth over the pedal, as in third species. The strict profile marks that passing fourth with a warning; the Fux profile, like Fux, accepts it.",
        three(
          "ex-13.4-fig142",
          "Fux's Fig.142: sevenths resolving to sixths against the falling middle voice, over a bass held on G.",
          [
            "r/2 D5/2 | ~/2 C5/2 | ~/2 B4/2 | ~/2 A4/2 | ~/2 G4/2",
            "B3 E4 D4 C4 B3",
            "G3 G3 G3 G3 G3",
          ],
          { ...SP3(4, "lower", "G"), fragment: true },
          [],
          "good",
        ),
      ],
    },
    {
      heading: "When the bass is syncopated",
      body: [
        "With the ligatures in the bass, the suspensions lie below: 2–3 and 4–5 against the voice above. Fux opens such a setting after a whole bar of rest, but prefers to let another voice take the bass for that bar (p.100). At the cadence the bass may resolve onto the raised leading tone even though it lies a diminished fifth below a voice above.",
        three(
          "ex-13.4-fig144",
          "Fux's Fig.144: the cantus on top, a middle voice in whole notes, and ligatures in the bass after a whole bar of rest.",
          [
            FUX_D_CF,
            "D3 D4 G3 G3 B3 A3 F3 C4 A3 G3 F#3",
            "r/1 | r/2 D3/2 | ~/2 C3/2 | ~/2 B2/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 F3/2 | ~/2 E3/2 | ~/2 D3/2 | ~/2 C#3/2 | D3/1",
          ],
          SP(4, "upper"),
          [
            "MEL.LEAP.RECOVERY",
            "MEL.LEAP.RUN",
            "MEL.OUTLINE.DISSONANT",
            "MEL.STEPWISE.SHARE",
            "T3.CLOSE.MAJOR_THIRD",
            "T3S.SYNC.OPEN_BAR_REST",
          ],
          "good",
        ),
        "Ligatures in the bass can even make fifths acceptable. Fux sets 2–3 suspensions in the bass under an upper voice that makes a fifth with each resolution, a progression the masters approve; take the ligatures away and the same notes are plain successive fifths (pp.95–97).",
        three(
          "ex-13.4-fig137",
          "Fux's Fig.137: the bass's ligatures under fifths with the top voice.",
          [
            "E4 D4 C4 B3 A3",
            "C4 B3 A3 G3 F3",
            "r/2 A3/2 | ~/2 G3/2 | ~/2 F3/2 | ~/2 E3/2 | ~/2 D3/2",
          ],
          { ...SP3(4, "upper", "D"), fragment: true },
          [],
          "good",
        ),
        three(
          "ex-13.4-fig138",
          "Fux's Fig.138, the same without the ligatures: fifths in a row between the outer voices.",
          ["E4 D4 C4 B3 A3", "C4 B3 A3 G3 F3", "A3 G3 F3 E3 D3"],
          { cantus: "upper", profile: "fux-literal", final: "D", fragment: true },
          ["T3.PERFECT.PARALLEL"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Tie each second half over; a dissonant tie is a suspension and steps down.",
    "Over a held bass Fux allows a dissonant ligature.",
    "A syncopated bass suspends below; at the cadence it may fall onto the leading tone under a diminished fifth.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann pp.94–103, Figs.135–153 (fourth species in three voices)"],
};

export const lesson135: Lesson = {
  id: "13.5",
  title: "Florid counterpoint in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "The florid voice mixes the values of the earlier species against two whole-note voices (Fux pp.104–106). Its rules are those of the fifth species, against each whole note; the harmony falls on the downbeat, or on the second half after a tie.",
        three(
          "ex-13.5-fig154",
          "Fux's Fig.154: a florid line on top, the cantus in the middle, a bass in whole notes.",
          [FIG154_UPPER, FUX_D_CF, FIG154_BASS],
          SP(5, "middle"),
          [
            "CP1.MODE.FICTA_NONCADENTIAL",
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RECOVERY",
            "MEL.STEPWISE.SHARE",
          ],
          "good",
        ),
        three(
          "ex-13.5-downbeat",
          "Fig.154 changed in bar 3: D5 is struck on the downbeat, a dissonance against both whole notes. A dissonance on the downbeat must be tied over as a suspension.",
          [
            "r/2 A4/2 | ~/4 F4/4 A4/4 B4/4 | D5/4 G4/4 C5/2 | ~/4 B4/8 A4/8 B4/2 | ~/4 G4/4 B4/4 C#5/4 | D5/4 F5/4 E5/4 D5/4 | C5/4 F4/4 F5/2 | ~/4 E5/8 D5/8 E5/2 | ~/4 A4/4 D5/2 | ~/2 C#5/2 | D5/1",
            FUX_D_CF,
            FIG154_BASS,
          ],
          SP(5, "middle"),
          [
            "CP1.MODE.FICTA_NONCADENTIAL",
            "CP5.VERT.DOWNBEAT_DISSONANCE",
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.CONSECUTIVE_SAME_DIR",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RECOVERY",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
          ],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "The florid voice keeps the fifth-species rules against each whole note.",
    "The harmony falls on the downbeat, or on the second half after a tie.",
    "A dissonant downbeat must be a suspension, tied over from a consonance.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann pp.104–106, Figs.154–159 (fifth species in three voices)"],
};

const FIG134_UPPER =
  "D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 A4/4 F4/4 E4/4 | D4/4 Bb3/4 D4/4 E4/4 | F4/4 A4/4 G4/4 F4/4 | E4/4 C4/4 E4/4 F4/4 | G4/4 F4/4 D4/4 E4/4 | F4/4 E4/4 C4/4 D4/4 | E4/4 D4/4 B3/4 C#4/4 | D4/1";
const FIG134_MIDDLE =
  "A3/2 D4/2 | C4/2 A3/2 | B3/2 C#4/2 | D4/2 A3/2 | Bb3/2 G3/2 | A3/2 B3/2 | C4/2 A3/2 | E4/2 B3/2 | D4/2 A3/2 | G3/1 | A3/1";
const FUX_D_BASS = "D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3";
const FIG134_RULES = [
  "CP1.MODE.FICTA_NONCADENTIAL",
  "CP2.UNISON.WEAK_EXIT",
  "MEL.CLIMAX.REPEATED",
  "MEL.FLAT.MIXED",
  "MEL.LEAP.RUN",
];

export const lesson136: Lesson = {
  id: "13.6",
  title: "Quarters, half notes and whole notes together",
  status: "draft",
  sections: [
    {
      body: [
        'After the third species Fux asks for one more exercise: quarters in one voice, half notes in another and the cantus in whole notes, "as in the following example" (p.93). He can "hardly describe how great the beauty and grace are that are given the composition by this threefold variety of note values". Each moving voice keeps its own species against the cantus: the quarters the third, the half notes the second, a whole note allowed in the half notes\' next-to-last bar (Mann\'s note, p.93).',
        "Between the two moving voices, Fig.134 shows the practice: where they strike together they agree, and a quarter against a half note already sounding may clash only as it may against the cantus, passing by step or in the cambiata (bars 8 and 9).",
        three(
          "ex-13.6-fig134",
          "Fux's Fig.134: quarters on top, half notes in the middle, the cantus in the bass.",
          [FIG134_UPPER, FIG134_MIDDLE, FUX_D_BASS],
          { cantus: "lower", profile: "fux-literal", final: "D", species: 3 },
          FIG134_RULES,
          "good",
        ),
        three(
          "ex-13.6-struck",
          "Fig.134 changed in bar 6: the third quarter is A4, struck together with the half note B3 on a seventh.",
          [
            FIG134_UPPER.replace("F4/4 A4/4 G4/4 F4/4", "F4/4 A4/4 A4/4 F4/4"),
            FIG134_MIDDLE,
            FUX_D_BASS,
          ],
          { cantus: "lower", profile: "fux-literal", final: "D", species: 3 },
          [...FIG134_RULES.filter((r) => r !== "MEL.LEAP.RUN"), "MEL.LEAP.RUN", "T3M.VERT.STRUCK"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Each moving voice keeps its own species against the cantus.",
    "Where the quarters and the half notes strike together, they agree.",
    "A quarter may clash with a held half note only by passing step, or in the cambiata.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann p.93, Fig.134 and n.4 (mixed values in three voices)"],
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
    {
      heading: "Find the error",
      body: [
        "Kennan's Workbook (p.45) also asks you to find the faults in a finished three-voice setting. Choose **Spot the error** with **3** voices, Stage I: one note of a setting in a key has been changed, and you name the beat where it goes wrong, then fix it. The cantus stays as given.",
      ],
    },
    {
      heading: "What a third voice changes",
      body: [
        "Three voices can sound a whole triad, which two cannot, and each line stays easier to follow than in four: Kennan's reasons for the texture (pp.145, 149).",
        "A **fourth** between the two upper voices is now stable, because the bass can complete the chord below it, as in a six-three. A fourth above the bass is still unstable (p.157).",
        "A **seventh chord** has four members, so one goes: usually the **fifth**, which adds least to the chord's sound; rarely the third; never both. Without its root a V7 sounds as vii° (p.157).",
        "A **doubled third**, or a doubled fifth with the root left out, is acceptable when the voices' own lines call for it, most often with the outer voices moving by step in contrary motion (p.156). A **diminished fifth moving to a perfect fifth** is acceptable between the two upper voices, not between the outer voices (p.158).",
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

// Kennan's later three-voice exercises (rulebook-three-voice-kennan.md), on the 1:1 setting of
// K1 above (fixtures/three-voice-kennan.json), one token per pulse
const K1_BASIS = { upper: K1, middle: K1_MIDDLE, lower: K1_BASS };
const K1_TOP_2 = "E5 - D5 - C5 - G4 - | A4 - F4 - G4 - B4 - | C5";
const K1_BASS_2 = "C3 - B2 - C3 - E3 - | F3 - D3 - E3 - G3 - | C3";
const K1_HARMONY = "I V6 I I6 IV ii I6 V I";

export const lesson142: Lesson = {
  id: "14.2",
  title: "Suspensions in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "A voice held over the beat while the others move makes the three voices sound independent; if all three always move together the effect is stiff (Kennan p.152). The first exercise after note against note takes a finished 1:1 setting and asks for a **suspension** in one of the two lower voices (p.160).",
        "A suspension is a note held into a beat whose chord does not contain it, resolved down by step to a chord tone within the beat. Name it by its intervals with the bass, as in two voices: 4–3, 7–6, 9–8. When the bass itself is suspended, read the intervals between the outer voices (Kennan pp.152–153). A suspension that lasts more than one beat falls on a strong beat; one that resolves within a beat may come on any beat (p.154).",
        three(
          "ex-14.2-seven-six",
          "K1's setting with a 7–6 in the middle voice on beat 7: D is held from beat 6 over the bass E and resolves to C.",
          [K1_TOP_2, "C4 - G4 - E4 - C4 - | C4 - D4 - - C4 D4 - | E4", K1_BASS_2],
          {
            ...KENNAN,
            harmony: K1_HARMONY,
            kennan: { kind: "suspension", pulse: 2, basis: K1_BASIS, edit: ["middle"] },
          },
          ["TN3.MEL.REPEAT_MIDDLE"],
          "good",
        ),
      ],
    },
    {
      heading: "Where it resolves",
      body: [
        "Suspensions that resolve to the third or the root of the chord are stronger than those that resolve to the fifth (p.153). And when a suspension resolves by half step to the third, no other voice should already have that note: the resolution then sounds doubled (p.154, Ex.12).",
        three(
          "ex-14.2-doubled",
          "A 4–3 over C that resolves by half step to E while the top voice already has E.",
          ["A4 - E5 - D5", "F4 - - E4 G4", "F3 - C3 - B2"],
          {
            cantus: "upper",
            profile: "kennan-tonal-1to1",
            key: "C major",
            metre: "3/4",
            fragment: true,
            harmony: "IV I V6",
            kennan: {
              kind: "suspension",
              pulse: 2,
              basis: { upper: "A4 E5 D5", middle: "F4 E4 G4", lower: "F3 C3 B2" },
              edit: ["middle"],
            },
          },
          ["T3K.SUSP.DOUBLED_RESOLUTION"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Hold a note of a lower voice over the beat where the chord lacks it, and resolve it down by step within the beat.",
    "Resolve into the third or the root rather than the fifth.",
    "Do not double the note of a half-step resolution to the third.",
  ],
  drills: [MOTION],
  sources: ["Kennan pp.152–155 (ties and suspensions in three voices, Ex.11–12)", "Kennan p.160"],
};

export const lesson143: Lesson = {
  id: "14.3",
  title: "Quicker notes in three voices",
  status: "draft",
  sections: [
    {
      body: [
        "The next exercise converts a 1:1 setting to two, three or four notes a beat, the motion shared among the voices, by adding chord tones, passing and neighbour tones and suspensions (pp.160–161). As in two-voice divided activity, every beat keeps its notes: the bass sounds its note on the beat, and each upper voice sounds its note somewhere in the beat.",
        three(
          "ex-14.3-two",
          "K1's setting in eighths, the motion passing among the three voices.",
          [
            "E5 - D5 - C5 D5 G4 - | A4 - F4 - G4 A4 B4 - | C5",
            "C4 E4 G4 F4 E4 - C4 D4 | C4 - D4 A3 C4 - D4 - | E4",
            "C3 - B2 - C3 - E3 - | F3 E3 D3 - E3 - G3 G2 | C3",
          ],
          {
            ...KENNAN,
            harmony: K1_HARMONY,
            kennan: { kind: "convert", pulse: 2, basis: K1_BASIS },
          },
          [],
          "good",
        ),
        "Kennan calls the result figurated harmony rather than real counterpoint, a stepping stone to freer writing. Quick notes do not hide parallel fifths or octaves between adjacent notes, and the outer voices still avoid similar motion into a perfect interval on the beat.",
        three(
          "ex-14.3-parallels",
          "The bass rises to D under the top voice's D on beat 2, then both fall to C: octaves on two notes in a row.",
          [
            "E5 - D5 - C5 D5 G4 - | A4 - F4 - G4 A4 B4 - | C5",
            "C4 E4 G4 F4 E4 - C4 D4 | C4 - D4 A3 C4 - D4 - | E4",
            "C3 - B2 D3 C3 - E3 - | F3 E3 D3 - E3 - G3 G2 | C3",
          ],
          {
            ...KENNAN,
            harmony: K1_HARMONY,
            kennan: { kind: "convert", pulse: 2, basis: K1_BASIS },
          },
          ["TND.PARALLEL"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Not all at once",
      body: [
        "Three voices seldom move in quick notes at the same time, though they may for a beat or two as relief (p.145). Punctus suggests a change when all three run together for three beats.",
        three(
          "ex-14.3-all-move",
          "All three voices move in eighths on beats 5 to 7.",
          [
            "E5 - D5 - C5 D5 G4 - | A4 G4 F4 A4 G4 A4 B4 - | C5",
            "C4 E4 G4 F4 E4 - C4 D4 | C4 F4 D4 A3 C4 E4 D4 - | E4",
            "C3 - B2 - C3 - E3 - | F3 E3 D3 C3 E3 F3 G3 G2 | C3",
          ],
          {
            ...KENNAN,
            harmony: K1_HARMONY,
            kennan: { kind: "convert", pulse: 2, basis: K1_BASIS },
          },
          ["T3K.ALL_MOVE"],
          "good",
        ),
      ],
    },
    {
      heading: "Find the error",
      body: [
        'The same drill works at two notes a beat (Workbook p.46): **Spot the error**, **3** voices, Stage II 2:1. Here any voice may hold the fault, because the whole setting has been converted. A fault on the second half of a beat (Kennan writes "9&") is named by its beat.',
      ],
    },
  ],
  summary: [
    "Keep every beat's notes, the bass on the beat; decorate them with chord tones, passing and neighbour tones.",
    "Share the motion among the voices; let all three run together only briefly.",
    "Quick notes do not excuse parallels between adjacent notes.",
  ],
  drills: [MOTION],
  sources: ["Kennan pp.160–161 (converting 1:1 in three voices, Ex.25–27)", "Kennan p.145"],
};

export const lesson144: Lesson = {
  id: "14.4",
  title: "A middle voice between given outer voices",
  status: "draft",
  sections: [
    {
      body: [
        "Now the outer voices and the chords are given, and you supply the middle voice. Its notes should define the intended harmony clearly, sing well as a line, and keep the rhythm flowing with the other two (p.161). Here the outer voices move in quarters and the middle voice in eighths, so the three together make a steady 2:1 rhythm.",
        three(
          "ex-14.4-model",
          "K1's outer voices with a middle voice in eighths that completes each chord.",
          [K1_TOP_2, "G4 E4 G4 F4 E4 D4 C4 D4 | C4 E4 D4 E4 C4 E4 D4 F4 | E4", K1_BASS_2],
          {
            ...KENNAN,
            harmony: K1_HARMONY,
            kennan: { kind: "middle", pulse: 2, numerals: K1_HARMONY },
          },
          [],
          "good",
        ),
        "If the middle voice's notes do not make the given chord, Punctus says so. On beat 6 below the middle voice holds B under D and F: the beat sounds vii°6, not the given ii, and the motion stops for an eighth.",
        three(
          "ex-14.4-wrong-chord",
          "B instead of A or F on beat 6.",
          [K1_TOP_2, "G4 E4 G4 F4 E4 D4 C4 D4 | C4 D4 B3 - C4 E4 D4 F4 | E4", K1_BASS_2],
          {
            ...KENNAN,
            harmony: "I V6 I I6 IV vii°6 I6 V I",
            kennan: { kind: "middle", pulse: 2, numerals: K1_HARMONY },
          },
          ["TN.HARM.PIN", "TND.PULSE.GAP", "TN2.MEL.STEP_LEAP"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Spell the given chord on each beat; let the middle voice's other notes pass between chord tones.",
    "Keep the composite rhythm steady with the outer voices.",
  ],
  drills: [MOTION],
  sources: ["Kennan p.161 (supplying a middle voice)", "Kennan p.162 (Workbook p.51 assignment)"],
};

export const lesson145: Lesson = {
  id: "14.5",
  title: "Two voices below a melody",
  status: "draft",
  sections: [
    {
      body: [
        "The last of Kennan's freer exercises gives only the top voice: you write the middle voice and the bass. The motion is normally shared between the two lower voices, now and then among all three (p.162). No chords are given: Punctus reads each beat from the notes, taking the chord that leaves the fewest notes outside it.",
        three(
          "ex-14.5-model",
          "K1 as the top voice; the middle voice and the bass take turns with the eighths.",
          [
            K1_TOP_2,
            "C4 E4 G4 F4 E4 - C4 D4 | C4 - D4 A3 C4 E4 D4 - | E4",
            "C3 - B2 - C3 D3 E3 C3 | F3 E3 D3 - E3 - G3 G2 | C3",
          ],
          { ...KENNAN, harmony: K1_HARMONY, kennan: { kind: "below", pulse: 2 } },
          [],
          "good",
        ),
        "If only one of the two voices ever moves, the motion is not shared.",
        three(
          "ex-14.5-undivided",
          "Only the middle voice moves; the bass stays in quarters.",
          [K1_TOP_2, "C4 E4 G4 F4 E4 D4 C4 D4 | C4 E4 D4 E4 C4 E4 D4 F4 | E4", K1_BASS_2],
          { ...KENNAN, harmony: K1_HARMONY, kennan: { kind: "below", pulse: 2 } },
          ["TND.UNDIVIDED"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Start each beat on chord tones of one chord; the bass's note on the beat decides the inversion.",
    "Share the motion between the two lower voices, and close with V–I.",
  ],
  drills: [MOTION],
  sources: ["Kennan p.162 (supplying two voices below a given top voice)"],
};

export const lesson146: Lesson = {
  id: "14.6",
  title: "Self-test: three voices",
  status: "draft",
  sections: [
    {
      body: [
        "Kennan ends his chapter on three-voice counterpoint with questions on what a third voice changes (pp.162–163). These are Punctus's own questions on those points: complete chords, the third and the fifth, sevenths, the fourth between the upper voices, and suspensions.",
        "Pick an answer and Punctus marks it, says why and names Kennan's page. Nothing is recorded: take the test as often as you like.",
      ],
    },
  ],
  summary: [
    "Three voices give complete chords and still clear lines.",
    "Keep the third; leave out the fifth of a seventh chord.",
    "A fourth between the upper voices is stable; above the bass it is not.",
  ],
  drills: [
    {
      kind: "quiz",
      pool: [],
      presentation: "melodic",
      sense: "score",
      questions: 0,
      title: "Questions on three voices",
      quiz: "ST-K11",
    },
  ],
  sources: [
    "Kennan pp.162–163 (self-test on chapter 11); the pages of each answer are given with it",
  ],
};
