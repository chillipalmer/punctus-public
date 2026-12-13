/**
 * Four voices after Fux (docs/rulebook-four-voice.md; Gradus Part III, Mann pp.109-140): one
 * lesson per species, and one on the species combined (rulebook-four-voice-combined.md). Fux's figures are public domain, checked note by note against Mann's
 * pages (fixtures/four-voice.json). The tests prove that each example raises exactly the
 * findings listed.
 */
import type { DrillSpec, Example, Lesson } from "./content";

type Part = "soprano" | "alto" | "tenor" | "bass";
const PARTS: readonly Part[] = ["soprano", "alto", "tenor", "bass"];
const NAMES: Record<Part, string> = {
  soprano: "Soprano",
  alto: "Alto",
  tenor: "Tenor",
  bass: "Bass",
};
const CLEFS: Record<Part, "treble" | "treble-8vb" | "bass"> = {
  soprano: "treble",
  alto: "treble",
  tenor: "treble-8vb",
  bass: "bass",
};

const four = (
  id: string,
  caption: string,
  notes: [string, string, string, string],
  t: NonNullable<Example["four"]>,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: PARTS.map((p, i) => ({
      notes: notes[i] as string,
      name: t.cantus === p ? "Cantus" : NAMES[p],
      clef: CLEFS[p],
    })),
    four: t,
    findings,
    verdict,
  },
});

const FUX_D_CF = "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4";
const FUX_D_BASS_CF = "D3 F3 E3 D3 G3 F3 A3 G3 F3 E3 D3";
const FIG160_BASS = "D3 D3 C3 G3 E3 D3 F3 C3 D3 A2 D3";
const FIG160_TENOR = "A3 F3 G3 G3 G3 A3 A3 C4 A3 A3 A3";
const SP = (cantus: Part, species?: 2 | 3 | 4 | 5, moving?: Part) =>
  ({
    cantus,
    profile: "fux-literal",
    final: "D",
    ...(species ? { species } : {}),
    ...(moving ? { moving } : {}),
  }) as const;

const CLASSES: DrillSpec = {
  kind: "class",
  pool: ["m3", "M3", "P4", "P5", "m6", "M6", "P8", "M2", "m7", "A4", "d5"],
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

export const lesson151: Lesson = {
  id: "15.1",
  title: "Four voices, note against note",
  status: "draft",
  sections: [
    {
      body: [
        "With a fourth voice one note of every chord is doubled. Fux's chord is the root, third and fifth with the octave added; when that is not possible, double the third, or more rarely the sixth (Mann pp.109–111). Every interval is reckoned from the bass, so a fourth between two upper voices is consonant.",
        four(
          "ex-15.1-fig160",
          "Fux's Fig.160: the cantus in the alto. Nearly every chord is complete, and the voices keep close together.",
          ["F4 A4 C5 B4 B4 D5 C5 E5 D5 C#5 D5", FUX_D_CF, FIG160_TENOR, FIG160_BASS],
          SP("alto"),
          ["MEL.STEPWISE.SHARE", "T4.VERT.UNISON"],
          "good",
        ),
        "Fux tolerates hidden fifths and octaves in four voices because the voices have little room, but he would rather have them in the inner voices than between soprano and bass (p.110). Parallel fifths and octaves stay forbidden between every pair.",
      ],
    },
    {
      heading: "Parallels between any pair",
      body: [
        four(
          "ex-15.1-parallel",
          "Fig.160 changed in bars 2 and 3: the tenor moves A3 to G3 while the bass moves D3 to C3, parallel fifths between the two lower voices.",
          [
            "F4 A4 C5 B4 B4 D5 C5 E5 D5 C#5 D5",
            FUX_D_CF,
            "A3 A3 G3 G3 G3 A3 A3 C4 A3 A3 A3",
            FIG160_BASS,
          ],
          SP("alto"),
          ["MEL.STEPWISE.SHARE", "T4.PERFECT.PARALLEL", "T4.VERT.UNISON"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "One note of each chord is doubled: the octave first, else the third, rarely the sixth.",
    "Consonance is reckoned from the bass; a fourth between upper voices is fine.",
    "No parallel fifths or octaves between any pair; hidden ones rather in the inner voices.",
  ],
  drills: [CLASSES, MOTION],
  sources: ["Fux, trans. Mann pp.109–116, Figs.160–172 (first species in four voices)"],
};

export const lesson152: Lesson = {
  id: "15.2",
  title: "Half notes in four voices",
  status: "draft",
  sections: [
    {
      body: [
        "One voice moves in half notes against three in whole notes. The half notes keep the second-species rules against each whole note; the whole notes keep the rules of the last lesson (Fux pp.116–119). Write the whole notes first, then the half notes.",
        four(
          "ex-15.2-fig173",
          "Fux's Fig.173: the cantus in the soprano, half notes in the tenor. The half notes end in two whole notes, which Fux allows in the next-to-last bar.",
          [
            FUX_D_CF,
            "A3 D4 G3 G3 B3 D4 C4 E4 D4 C#4 D4",
            "r/2 F3/2 | A3/2 B3/2 | C4/2 G3/2 | B3/2 A3/2 | G3/2 E3/2 | A3/2 F3/2 | E3/2 F3/2 | E3/2 C4/2 | A3/2 F3/2 | A3/1 | A3/1",
            "D3 D3 C3 G3 E3 D3 A2 C3 D3 A2 D3",
          ],
          SP("soprano", 2, "tenor"),
          [
            "CP2.UNISON.WEAK_EXIT",
            "MEL.CLIMAX.REPEATED",
            "MEL.LEAP.RECOVERY",
            "MEL.LEAP.RUN",
            "MEL.OUTLINE.DISSONANT",
            "MEL.STEPWISE.SHARE",
            "T4.PERFECT.DIRECT",
            "T4.VERT.UNISON",
            "T4S.PENULT.WHOLE",
          ],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Half notes against every whole note, by the second-species rules.",
    "A whole note may stand in the next-to-last bar of the half notes.",
  ],
  drills: [CLASSES],
  sources: ["Fux, trans. Mann pp.116–119, Figs.173–176 (second species in four voices)"],
};

export const lesson153: Lesson = {
  id: "15.3",
  title: "Quarters in four voices",
  status: "draft",
  sections: [
    {
      body: [
        "Four quarters against each whole note, with the third-species rules against each of the three whole notes (Fux pp.120–126). With so many voices held, the quarters sometimes cannot avoid a hidden fifth or octave against an inner voice; Fux accepts it, since the whole notes cannot move (p.121).",
        four(
          "ex-15.3-fig177",
          "Fux's Fig.177: quarters in the soprano, the cantus in the alto.",
          [
            "D4/4 E4/4 F4/4 G4/4 | A4/4 F4/4 A4/4 B4/4 | C5/4 E5/4 D5/4 C5/4 | B4/4 G4/4 B4/4 D5/4 | E5/4 D5/4 B4/4 C#5/4 | D5/4 F5/4 E5/4 D5/4 | C5/4 A4/4 C5/4 D5/4 | E5/4 D5/4 C5/4 B4/4 | A4/4 B4/4 C5/4 D5/4 | C#5/4 A4/4 B4/4 C#5/4 | D5/1",
            FUX_D_CF,
            "A3 F3 G3 B3 G3 A3 A3 C4 F3 A3 A3",
            FIG160_BASS,
          ],
          SP("alto", 3, "soprano"),
          [
            "CP1.MODE.FICTA_NONCADENTIAL",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RUN",
            "MEL.OUTLINE.DISSONANT",
            "MEL.STEPWISE.SHARE",
          ],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Quarters against every whole note, by the third-species rules.",
    "Hidden fifths and octaves into an inner voice are tolerated where the whole notes cannot move.",
  ],
  drills: [CLASSES],
  sources: ["Fux, trans. Mann pp.120–126, Figs.177–186 (third species in four voices)"],
};

export const lesson154: Lesson = {
  id: "15.4",
  title: "Ligatures in four voices",
  status: "draft",
  sections: [
    {
      body: [
        "The syncopated voice ties each second half note over the bar line; a dissonance on the downbeat resolves down by step (Fux pp.126–134). With ligatures the harmony cannot always be complete, and Fux lets a whole-note voice divide into two halves where it helps (p.132).",
        four(
          "ex-15.4-fig195",
          "Fux's Fig.195: the cantus in the bass, ligatures in the tenor. The alto divides its whole notes in bars 7 and 9.",
          [
            "A4 A4 G4 D5 D5 F5 C5 Bb4 A4 G4 F#4",
            "F4/1 | D4/1 | E4/1 | F4/1 | Bb4/1 | A4/1 | E4/2 C4/2 | G4/1 | C4/2 D4/2 | E4/1 | A3/1",
            "r/2 A3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 Bb3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 C#4/2 | D4/1",
            FUX_D_BASS_CF,
          ],
          SP("bass", 4, "tenor"),
          [
            "MEL.LEAP.RECOVERY",
            "MEL.LEAP.RUN",
            "MEL.OUTLINE.DISSONANT",
            "MEL.OUTLINE.TRITONE",
            "MEL.STEPWISE.SHARE",
            "T4.CLOSE.MAJOR_THIRD",
            "T4.WHOLE.DIVIDED",
          ],
          "good",
        ),
        "When a suspension resolves, Fux would rather double the note of resolution in a second than in a fourth (pp.132–133).",
      ],
    },
  ],
  summary: [
    "Each second half tied over; a downbeat dissonance resolves down by step.",
    "A whole-note voice may divide into halves where the harmony needs it.",
  ],
  drills: [CLASSES],
  sources: ["Fux, trans. Mann pp.126–134, Figs.187–199 (fourth species in four voices)"],
};

export const lesson155: Lesson = {
  id: "15.5",
  title: "Florid counterpoint in four voices",
  status: "draft",
  sections: [
    {
      body: [
        "The florid voice mixes the values of the earlier species, as in two and three voices, against three voices in whole notes (Fux pp.134–136).",
        four(
          "ex-15.5-fig200",
          "Fux's Fig.200: a florid soprano over the cantus in the alto; the tenor and bass are those of Fig.160.",
          [
            "r/2 A4/2 | ~/4 F4/4 A4/4 B4/4 | C5/4 G4/4 C5/2 | ~/2 B4/2 | ~/2 C#5/2 | D5/4 A4/4 D5/2 | ~/4 C5/4 F5/2 | ~/2 E5/2 | ~/4 A4/4 D5/2 | ~/2 C#5/2 | D5/1",
            FUX_D_CF,
            FIG160_TENOR,
            FIG160_BASS,
          ],
          SP("alto", 5, "soprano"),
          ["CP1.MODE.FICTA_NONCADENTIAL", "MEL.STEPWISE.SHARE", "T4.VERT.UNISON"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "The florid voice mixes halves, quarters, ties and a few eighths.",
    "The whole-note voices keep the note-against-note rules.",
  ],
  drills: [CLASSES],
  sources: ["Fux, trans. Mann pp.134–136, Figs.200–203 (fifth species in four voices)"],
};

const FIG204 = {
  soprano:
    "A4/2 D5/2 | C5/2 A4/2 | B4/2 C5/2 | D5/2 D4/2 | Bb4/2 G4/2 | A4/2 F4/2 | C5/2 A4/2 | Bb4/2 G4/2 | A4/2 F4/2 | G4/2 E4/2 | F#4/1",
  alto: "D4/4 E4/4 F4/4 G4/4 | A4/4 G4/4 F4/4 A4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 D4/4 F4/4 E4/4 | D4/4 C4/4 Bb3/4 D4/4 | F4/4 G4/4 A4/4 F4/4 | E4/4 D4/4 C4/4 A3/4 | D4/4 C4/4 Bb3/4 G3/4 | C4/4 Bb3/4 A3/4 D4/4 | E4/4 E3/4 F3/4 G3/4 | A3/1",
  tenor:
    "r/2 A3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 Bb3/2 | ~/2 D4/2 | ~/2 C4/2 | ~/2 F4/2 | ~/2 E4/2 | ~/2 D4/2 | ~/2 C#4/2 | D4/1",
};
const COMBINED = {
  cantus: "bass",
  profile: "fux-literal",
  final: "D",
  moving: "tenor",
  halves: "soprano",
  quarters: "alto",
} as const;

export const lesson156: Lesson = {
  id: "15.6",
  title: "The species combined",
  status: "draft",
  sections: [
    {
      body: [
        "Fux ends the four-voice species by setting three of them against the cantus at once: half notes, quarters and ligatures (p.137). Each voice keeps the rules of its own species against the cantus, as it was taught separately.",
        four(
          "ex-15.6-fig204",
          "Fux's Fig.204: the cantus in the bass, ligatures in the tenor, quarters in the alto and half notes in the soprano.",
          [FIG204.soprano, FIG204.alto, FIG204.tenor, FUX_D_BASS_CF],
          COMBINED,
          [
            "MEL.CLIMAX.REPEATED",
            "MEL.FLAT.MIXED",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RUN",
            "MEL.STEPWISE.SHARE",
            "T4.CLOSE.MAJOR_THIRD",
          ],
          "good",
        ),
        "The moving voices must also agree with each other. Where two of them strike together they make a consonant chord; a quarter or half note may pass by step against another voice's held note; and a tied note that is dissonant against any voice falls a step.",
        four(
          "ex-15.6-struck",
          "Fig.204 with one note changed: in bar 4 the soprano's second half is A4, struck together with the tenor's B-flat3, a seventh between two moving voices though each agrees with the cantus.",
          [
            FIG204.soprano.replace("D5/2 D4/2", "D5/2 A4/2"),
            FIG204.alto,
            FIG204.tenor,
            FUX_D_BASS_CF,
          ],
          COMBINED,
          [
            "MEL.CLIMAX.REPEATED",
            "MEL.FLAT.MIXED",
            "MEL.LEAP.OUTLINE_NO_TURN",
            "MEL.LEAP.RUN",
            "T4.CLOSE.MAJOR_THIRD",
            "T4C.VERT.STRUCK",
          ],
          "faulty",
        ),
      ],
    },
    {
      heading: "More than four voices",
      body: [
        "Here Fux's teaching of the species ends. Asked whether he will go on to more voices, the master answers that whoever can write a good four-part piece already has the way to more parts open, for as the number of voices grows, the strictness of the rules is somewhat relaxed (Fux 1725 p.279; Mann pp.138–139). He had said the same when the third voice was added: a further voice only doubles a note of the triad (1725 p.81; Mann p.71).",
        "So there is no new rule to learn for five or more voices. The same consonances, the same treatment of dissonance and the same care with perfect intervals apply, with a little more freedom in the inner voices where the harmony is crowded.",
      ],
    },
  ],
  summary: [
    "Each voice keeps its own species against the cantus.",
    "Moving voices that strike together agree; against a held note only passing notes clash.",
    "A dissonant ligature falls a step against every voice.",
    "More voices need no new rules; Fux relaxes them a little as the voices grow.",
  ],
  drills: [CLASSES],
  sources: [
    "Fux, trans. Mann pp.137–139, Fig.204 (the species combined)",
    "More than four voices: Fux 1725 p.279 (Mann pp.138–139) and p.81 (Mann p.71)",
  ],
};
