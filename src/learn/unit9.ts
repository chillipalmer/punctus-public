/**
 * Course A, Unit 9: linking the species (docs/linking-species.md). The note-against-note frame
 * under every florid line: where each species carries it, how a frame is elaborated into the
 * later species, and how a florid passage is reduced to its frame. Every two-voice example is
 * judged by its species' checker and, where it says so, by the linking checks (LINK.*), and the
 * tests prove that each raises exactly the findings listed. All examples are original (Punctus);
 * the drills use bars from Fux's own florid figures (public domain, library/models.ts).
 */
import type { DrillSpec, Example, Lesson } from "./content";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";
/** A first-species counterpoint above CF1, the frame the examples elaborate. */
const FRAME = "D5 C5 C5 B4 A4 C5 E5 D5 C#5 D5";
const SECOND = "r D5 | C5 F5 | C5 E5 | B4 G4 | A4 B4 | C5 D5 | E5 B4 | D5 A4 | B4 C#5 | D5";
const THIRD =
  "r D5 E5 F5 | C5 B4 C5 B4 | C5 B4 G4 A4 | B4 C5 D5 B4 | A4 B4 C5 B4 | C5 D5 E5 D5 | E5 F5 G5 F5 | D5 E5 F5 F4 | G4 A4 B4 C#5 | D5";
const FOURTH = "r D5 | ~ C5 | G4 C5 | ~ B4 | ~ A4 | ~ C5 | D5 E5 | ~ D5 | ~ C#5 | D5";
const FIFTH =
  "r/2 D5/2 | ~/2 C5/4 B4/4 | C5/4 B4/8 C5/8 B4/4 A4/4 | B4/2 D5/4 C5/8 B4/8 | A4/4 B4/4 C5/4 D5/4 | C5/2 E5/4 D5/4 | E5/2 D5/2 | ~/4 F5/4 D5/2 | ~/4 C5/8 D5/8 C#5/2 | D5/1";
/** Unit 8's florid line above CF1 (O5-01), and the frame Punctus reads in it. */
const FLORID =
  "r/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | ~/2 C5/2 | ~/4 B4/8 A4/8 B4/2 | D5/4 E5/4 F5/2 | ~/4 E5/4 C5/2 | E5/2 D5/2 | ~/4 C5/4 D5/2 | ~/4 C#5/8 B4/8 C#5/2 | D5/1";
const FLORID_FRAME = "A4 D5 C5 B4 D5 C5 E5 D5 C#5 D5";

const above = (
  id: string,
  caption: string,
  upper: string,
  species: 1 | 2 | 3 | 4 | 5,
  opts: {
    findings?: string[];
    verdict: "good" | "faulty";
    link?: Example["link"];
  },
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: upper, name: species === 1 && opts.link ? "Frame" : "Counterpoint" },
      { notes: CF1, name: "Cantus" },
    ],
    duo: { final: "D", cantus: "lower", fragment: false, species },
    findings: opts.findings ?? [],
    verdict: opts.verdict,
    showIntervals: true,
    ...(opts.link ? { link: opts.link } : {}),
  },
});

const kept = { frame: FRAME };

const FIND_EARLY: DrillSpec = {
  kind: "frame",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Find the frame: second and third species",
  species: [2, 3],
};
const FIND_LATE: DrillSpec = {
  kind: "frame",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Find the frame: fourth and fifth species",
  species: [4, 5],
};

export const lesson91: Lesson = {
  id: "9.1",
  title: "The frame under the line",
  status: "draft",
  sections: [
    {
      body: [
        "Every species after the first decorates a note-against-note line. Fux says of the tied dissonances of fourth species that they are nothing but delays of the notes that follow (Fux/Mann p.56); Cherubini says that taking the syncopation away should leave a correct counterpoint, which is the proof that the syncopated one is sound (p.18); and Salzer and Schachter show a fourth-species line as a first-species line moved half a bar later (S&S pp.78–79).",
        "Punctus calls that note-against-note line the **frame**. In each bar it is one note of the counterpoint, struck in that bar and consonant with the cantus.",
        above(
          "ex-9.1-frame",
          "A frame: a first-species counterpoint above CF1. The note under it points out B4 and F4 a bar apart in the two voices, a tritone the strict rules leave to the ear.",
          FRAME,
          1,
          { findings: ["CP1.CROSS_RELATION.TRITONE"], verdict: "good" },
        ),
        above(
          "ex-9.1-fifth",
          "A fifth-species line on the same frame. In every bar one note is the frame's: D5 after the rest, C5 on the half-bar of bar 2, then C5, B4, A4, C5, E5 on the downbeats, D5 on the half-bar of bar 8, and C♯5 at the cadence.",
          FIFTH,
          5,
          { verdict: "good", link: kept },
        ),
      ],
    },
    {
      heading: "Where each species carries it",
      body: [
        "**Second species:** the downbeat. The downbeat must be consonant while the weak half may pass (Fux/Mann p.41), and fifths on successive downbeats are faults that the half note between does not hide (p.43): the ear hears the downbeats as the line.",
        above(
          "ex-9.1-second",
          "The frame in second species: its notes on the downbeats (in the cadence bar, on the second half), each other second half a passing note or a consonant skip. A frame that moves by step leaves the second half little but skips, so the strict profile suggests fewer of them here.",
          SECOND,
          2,
          {
            findings: ["MEL.LEAP.RUN", "CP2.MEL.LEAP_ACROSS_BAR", "CP1.CROSS_RELATION.TRITONE"],
            verdict: "good",
            link: kept,
          },
        ),
        "**Third species:** the first quarter, which must be consonant (Fux/Mann p.50; S&S p.56).",
        above(
          "ex-9.1-third",
          "The frame in third species: its notes on the first quarters.",
          THIRD,
          3,
          { findings: ["CP1.CROSS_RELATION.TRITONE"], verdict: "good", link: kept },
        ),
        "**Fourth species:** the second half. Each frame note enters on the weak half and is tied over, so it sounds half a bar late; the dissonance on the downbeat is only the old note held too long (Fux/Mann p.56). Where the tie is broken and the downbeat struck, that consonance can carry the frame too (Fux/Mann p.60).",
        above(
          "ex-9.1-fourth",
          "The frame in fourth species: its notes on the second halves. In bars 3 and 7 the tie is broken, because a suspension there could not fall by step to the frame's next note.",
          FOURTH,
          4,
          { verdict: "good", link: kept },
        ),
        "**Fifth species:** a consonance struck on the downbeat or the half-bar, or, where the downbeat is a suspension, the note it resolves to. This is the fourth-species reading carried over to the mixed values; it is Punctus's reading rather than a rule the sources state.",
      ],
    },
    {
      heading: "Three bars read differently",
      body: [
        "**The first bar.** After the opening rest the frame is the first note, the one the rules judge as the opening.",
        "**The second-last bar.** The frame is the note each species judges its cadence on, the last note of the bar (in fifth species, the one before a note that anticipates the final). In Fux's second-species cadence the fifth on the downbeat is decoration and the sixth on the second half is the first-species cadence (Fux/Mann p.42).",
        "**The last bar** is the final whole note.",
        "Some bars have two consonances on their main beats, such as a fifth-species bar of two consonant halves. Both are sound readings and the sources do not choose between them, so Punctus accepts either and shows one.",
      ],
    },
  ],
  summary: [
    "Every florid line rests on a note-against-note frame: one consonant note struck in each bar.",
    "Second species: the downbeat. Third: the first quarter. Fourth: the second half, half a bar late.",
    "Fifth: a consonance struck on the downbeat or half-bar, or the resolution of a suspension.",
    "The first bar after the rest, the cadence bar and the final are read by the rules for them.",
  ],
  drills: [FIND_EARLY],
  sources: [
    "Fux/Mann p.56 (tied dissonances as delays); Cherubini p.18 (the syncopation taken away); S&S pp.78–79 (fourth species as a displaced first species)",
    "Fux/Mann p.41, p.43 (second species); p.50 (third); p.56, p.60 (fourth); p.42 (the second-species cadence)",
    "S&S p.56 (the first quarter consonant)",
    "The frame reading: docs/linking-species.md §2",
  ],
};

export const lesson92: Lesson = {
  id: "9.2",
  title: "Elaborating and reducing",
  status: "draft",
  sections: [
    {
      heading: "From the frame to a florid line",
      body: [
        "To **elaborate** a frame, put its notes where the species carries the frame, then fill the rest of each bar so that the line moves on to the next frame note: a passing note, a neighbour or a consonant skip in second and third species, a delay in fourth, any mixture of these in fifth. The species' own rules apply as usual.",
        "Keep the frame where the species carries it. A frame note moved to a weak beat no longer carries the bar.",
        above(
          "ex-9.2-displaced",
          "The third-species line of Lesson 9.1, with bar 3 rewritten as G4 A4 B4 C5: the frame's C5 now comes on the last quarter, and the bar is carried by G4.",
          "r D5 E5 F5 | C5 B4 C5 B4 | G4 A4 B4 C5 | B4 C5 D5 B4 | A4 B4 C5 B4 | C5 D5 E5 D5 | E5 F5 G5 F5 | D5 E5 F5 F4 | G4 A4 B4 C#5 | D5",
          3,
          {
            findings: ["LINK.ELABORATE.FRAME_KEPT", "CP1.CROSS_RELATION.TRITONE"],
            verdict: "faulty",
            link: kept,
          },
        ),
        "In fourth species, the frame note entered on the weak half is held into the next bar. If the next frame note is a step below and the held note is dissonant there, it is a suspension that resolves into the frame; if it is consonant, it simply moves on. If neither works, break the tie and strike a consonance on the downbeat (Fux/Mann p.60), as bars 3 and 7 of the fourth-species example in Lesson 9.1 do.",
        "Not every frame suits every species. A frame that repeats its first note cannot follow the opening rest in second species, because the line would strike the same note twice in a row (Jeppesen p.114; S&S p.42); and one of Fux's own first-species lines (Fig.22) has no second-species elaboration in the strict profile at all. Before the app offers an elaborate exercise, its solver checks that one exists.",
      ],
    },
    {
      heading: "From a florid line to its frame",
      body: [
        "To **reduce** a florid passage, read its frame bar by bar: one whole note a bar, chosen from the notes the counterpoint sounds there. Leave out the passing notes, neighbours and suspensions, and keep the consonance the bar is built on.",
        above("ex-9.2-florid", "The fifth-species line of Lesson 8.1, above CF1.", FLORID, 5, {
          verdict: "good",
        }),
        above(
          "ex-9.2-reduced",
          "Its frame: A4 after the rest, D5 on the half-bar of bar 2, C5 and B4 where the suspensions of bars 3 and 4 resolve, then D5, C5, E5 and D5, C♯5 at the cadence, and the final.",
          FLORID_FRAME,
          1,
          { verdict: "good", link: { passage: { species: 5, cpt: FLORID } } },
        ),
        above(
          "ex-9.2-reduced-wrong",
          "The same frame with B4 in bar 2: B4 is in the bar, but as an eighth that passes between A4 and C5, a dissonance against F4.",
          "A4 B4 C5 B4 D5 C5 E5 D5 C#5 D5",
          1,
          {
            findings: ["LINK.REDUCE.FRAME_NOTE"],
            verdict: "faulty",
            link: { passage: { species: 5, cpt: FLORID } },
          },
        ),
        "The frame is also a test. Cherubini takes the syncopation away to prove the counterpoint (p.18): if the frame has fifths or octaves in a row, the decoration was hiding them. Reduced, Fux's own fourth-species Fig.76 has fifths in five bars running, which his suspensions below keep apart (Mann's note, p.62). In a reduce exercise Punctus shows such fifths and octaves as notes, not errors: they belong to the passage, not to your reading of it.",
      ],
    },
  ],
  summary: [
    "Elaborate: put the frame where the species carries it, then fill each bar towards the next frame note.",
    "In fourth species, hold each frame note into the next bar; break the tie where it cannot resolve.",
    "Not every frame suits every species; the app checks one can be done before offering it.",
    "Reduce: one note a bar, the consonance on the beat that carries the frame, without the decoration.",
    "A reduction shows the fifths and octaves the decoration hid.",
  ],
  drills: [FIND_LATE],
  sources: [
    "Fux/Mann p.60 (breaking the syncopation)",
    "Jeppesen p.114; S&S p.42 (no note struck twice in a row in second species)",
    "Cherubini p.18 (the syncopation taken away as proof); Mann's note to Fig.76, p.62",
    "Elaborate and reduce exercises: docs/linking-species.md §3–4",
  ],
};
