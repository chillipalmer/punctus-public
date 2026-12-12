/**
 * Feedback for the exercises that link the species (docs/linking-species.md §4). The checks word
 * their own messages (counterpoint/link.ts), since each names the notes of the passage or the
 * frame; the explanations here give the name, the reason and the sources.
 */
import type { Explanation, Source } from "./explanations";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const FUX = "Fux, trans. Mann (1965)";

/** The finding carries its whole message in `detail`. */
const worded = (v: { detail: string }) => v.detail;

export const EXPLANATIONS_LINK: Record<string, Explanation> = {
  "LINK.REDUCE.FRAME_NOTE": {
    title: "Not the frame of this bar",
    message: worded,
    why: "Under every florid counterpoint lies a note-against-note frame: in each bar one consonance with the cantus, which the other notes pass to, decorate or delay. In second and third species it is on the downbeat, which the species requires to be consonant. In fourth species it is the second half, the consonance the tied note delays; take the ties away and the frame is left. Fifth species mixes the two.",
    sources: [
      S(`${FUX} p.41 (second species: the downbeat consonant, the passing half between)`),
      S(`${FUX} p.50 (third species: the first quarter consonant)`),
      S(`${FUX} p.56 (the tied dissonances are "nothing but retardations of the notes following")`),
      S("Cherubini p.18 (leaving out the syncopation proves the counterpoint)"),
      Sex("S&S pp.78–79, Ex.4-3 (fourth species as a first-species line displaced)"),
      S("Kennan Workbook (reducing a fourth-species piece to its 1:1 basis)"),
      I("Punctus reads the frame bar by bar (linking-species.md §2)"),
    ],
  },
  "DR.REDUCE.BASIS_NOTE": {
    title: "Not the basis of this beat",
    message: worded,
    why: "Under a florid tonal line lies a 1:1 basis: on each beat one chord tone of the beat's chord, consonant with the cantus, which the other notes pass to, decorate or delay. Reducing the line means leaving out the non-harmonic tones and putting delayed notes back on the beat, keeping the register of the passage.",
    sources: [
      S(
        "Kennan Workbook p.35 (reduce the upper voice to its basic form, as close as possible to the underlying 1:1 relationship)",
      ),
      S("Kennan pp.73–74, Ex.27–28 (a florid passage, its 2:1 basis, and its 1:1 form)"),
      S("Kennan pp.39–45 (the non-harmonic tones, and the accented ones)"),
      I(
        "Punctus reads each beat's chord as the stage's checker does (rulebook-tonal-drills.md §2)",
      ),
    ],
  },
  "DR.REDUCE.CHORD": {
    title: "Not this beat's chord",
    message: worded,
    why: "Once the line is reduced, Kennan asks for a harmonic analysis below the bass: the chord each beat implies. All the passage's notes on the beat count, the cantus note with them, so a chord the passage's chord tones do not spell is not the beat's chord.",
    sources: [
      S("Kennan Workbook p.35 (write a harmonic analysis, chord symbols, below the bass)"),
      S("Kennan p.64 (no more than one chord to a beat)"),
      I(
        "Any reading the stage's checker allows for the beat is accepted (rulebook-tonal-drills.md §2)",
      ),
    ],
  },
  "LINK.ELABORATE.FRAME_KEPT": {
    title: "The frame is not kept",
    message: worded,
    why: "Elaborating a first-species frame keeps its notes as the structural notes of the florid line, so that the new notes only pass between them, decorate them or delay them. A frame note that disappears, or that moves to a weak beat, changes the counterpoint's frame rather than elaborating it.",
    sources: [
      S(
        "Kennan Workbook (converting a 1:1 setting to other rhythms; fourth species made from 1:1 by delaying notes)",
      ),
      S(`${FUX} p.56 (the suspension as a retardation of the following consonance)`),
      Sex("S&S pp.78–79, Ex.4-3"),
      I("Punctus reads the frame bar by bar (linking-species.md §2)"),
    ],
  },
};
