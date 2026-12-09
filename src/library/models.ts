/**
 * Historical model solutions: Fux's own two-voice counterpoints from Gradus ad Parnassum (1725),
 * shown read-only beside an exercise on the same cantus (docs/cantus-sources.md §3B). The music is
 * in the public domain; the transcription is Mark Gotham's CC0 encoding, checked against the page
 * images of Mann's translation (1965). Each entry is also a fixture (the same id) in
 * fixtures/*-species.json, and library.test.ts keeps the two in step.
 */
import {
  fifthFixtureToScore,
  fixtureToScore,
  fourthFixtureToScore,
  secondFixtureToScore,
  thirdFixtureToScore,
} from "../model/fixtureLoader";
import { PROFILES } from "../counterpoint/profiles";
import type { Score } from "../model/types";
import type { Position } from "./exercises";

export interface HistoricalModel {
  /** The fixture id of the same music. */
  id: string;
  /** Whose music it is; Fux unless given. */
  author?: "Fux" | "Cherubini";
  /** The library cantus it is written on. */
  cantusId: string;
  species: 1 | 2 | 3 | 4 | 5;
  position: Position;
  /** Fux's figure number, as in the 1725 edition and Mann's translation, or Cherubini's example. */
  figure: string;
  /** The page of Mann 1965 that prints it (Clarke 1854 for Cherubini). */
  page: number;
  final: string;
  cf: string;
  /** The counterpoint, in the fixture notation of its species. */
  cpt: string;
  /** What Fux says about it, or what the rules make of it, in a sentence. */
  note?: string;
  /** Bars (from 1) where the cantus differs from the library cantus by more than its octave. */
  cfAltered?: number[];
}

export const MODELS: readonly HistoricalModel[] = [
  {
    id: "X-FUX-FIG5",
    cantusId: "fux-d",
    species: 1,
    position: "above",
    figure: "Fig.5",
    page: 29,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "A4 A4 G4 A4 B4 C5 C5 B4 D5 C#5 D5",
  },
  {
    id: "X-FUX-FIG6",
    cantusId: "fux-d",
    species: 1,
    position: "below",
    figure: "Fig.6",
    page: 31,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "D3 D3 A3 F3 E3 D3 F3 C4 D4 C#4 D4",
    note: "Aloysius's corrected version: Joseph began on G, outside the mode, so the first two notes were changed (p.31).",
  },
  {
    id: "X-FUX-FIG11",
    cantusId: "fux-e",
    species: 1,
    position: "above",
    figure: "Fig.11",
    page: 34,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "B4 C5 F4 G4 A4 C5 B4 E5 D5 E5",
  },
  {
    id: "X-FUX-FIG12",
    cantusId: "fux-e",
    species: 1,
    position: "below",
    figure: "Fig.12",
    page: 35,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "E3 A3 D3 E3 F3 F3 C4 C4 D4 E4",
    note: "Aloysius's corrected version: Joseph's B in bar 7 made a tritone with the F before it (\"mi against fa\", p.35).",
  },
  {
    id: "X-FUX-FIG13",
    cantusId: "fux-f",
    species: 1,
    position: "above",
    figure: "Fig.13",
    page: 36,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "F4 E4 C4 F4 F4 G4 A4 G4 C4 F4 E4 F4",
  },
  {
    id: "X-FUX-FIG14",
    cantusId: "fux-f",
    species: 1,
    position: "below",
    figure: "Fig.14",
    page: 36,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "F3 E3 F3 A3 Bb3 G3 A3 E3 F3 D3 E3 F3",
    note: "Aloysius praises the voice crossing in bars 4–7, which avoids direct motion (p.36).",
  },
  {
    id: "X-FUX-FIG15",
    cantusId: "fux-g",
    species: 1,
    position: "above",
    figure: "Fig.15",
    page: 37,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "G4 E4 D4 G4 G4 G4 A4 B4 G4 C5 A4 G4 F#4 G4",
    note: "Aloysius's corrected version of bars 9–11 (a skip of a major sixth and a battuta octave, p.37). Fux holds the G for three bars, which the strict profile marks.",
  },
  {
    id: "X-FUX-FIG21",
    cantusId: "fux-g",
    species: 1,
    position: "below",
    figure: "Fig.21",
    page: 39,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "G3 A3 G3 E3 E3 C3 G3 B3 C4 A3 F#3 G3 F#3 G3",
    note: "The cantus leaves the opening unison by skip, which Fux tolerates because the cantus is fixed (p.39).",
  },
  {
    id: "X-FUX-FIG22",
    cantusId: "fux-a",
    species: 1,
    position: "above",
    figure: "Fig.22",
    page: 40,
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    cpt: "A4 E4 G4 F4 E4 C5 A4 B4 B4 A4 G#4 A4",
  },
  {
    id: "X-FUX-FIG23",
    cantusId: "fux-a",
    species: 1,
    position: "below",
    figure: "Fig.23",
    page: 40,
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    cpt: "A3 A3 G3 F3 E3 E3 D3 C3 G3 A3 G#3 A3",
  },
  {
    id: "X-FUX-FIG33",
    cantusId: "fux-d",
    species: 2,
    position: "above",
    figure: "Fig.33",
    page: 45,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "A4 D5 | A4 B4 | C5 G4 | A4 D5 | B4 C5 | D5 A4 | C5 D5 | E5 B4 | D5 A4 | B4 C#5 | D5",
    note: "Aloysius's corrected version of Joseph's Fig.26 (p.45).",
  },
  {
    id: "X-FUX-FIG35",
    cantusId: "fux-d",
    species: 2,
    position: "below",
    figure: "Fig.35",
    page: 45,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "r D3 | D4 A3 | C4 A3 | B3 A3 | G3 B3 | D4 E4 | F4 C4 | E4 B3 | D4 D3 | A3 C#4 | D4",
  },
  {
    id: "X-FUX-FIG36",
    cantusId: "fux-e",
    species: 2,
    position: "above",
    figure: "Fig.36",
    page: 46,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r B4 | C5 B4 | A4 B4 | C5 G4 | A4 B4 | C5 A4 | B4 D5 | E5 D5 | C5 D5 | E5",
  },
  {
    id: "X-FUX-FIG37",
    cantusId: "fux-e",
    species: 2,
    position: "below",
    figure: "Fig.37",
    page: 46,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r E3 | A3 G3 | F3 D3 | E3 C3 | F3 C4 | F4 D4 | E4 D4 | C4 B3 | A3 D4 | E4",
  },
  {
    id: "X-FUX-FIG38",
    cantusId: "fux-f",
    species: 2,
    position: "above",
    figure: "Fig.38",
    page: 46,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r F4 | E4 D4 | C4 Bb3 | A3 G3 | F3 A3 | C4 Bb3 | A3 A4 | G4 E4 | F4 G4 | A4 F4 | D4 E4 | F4",
  },
  {
    id: "X-FUX-FIG39",
    cantusId: "fux-f",
    species: 2,
    position: "below",
    figure: "Fig.39",
    page: 47,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r F3 | E3 C3 | F3 E3 | D3 C3 | Bb2 Bb3 | G3 C4 | A3 F3 | E3 C3 | F3 F2 | A2 D3 | C3 E3 | F3",
  },
  {
    id: "X-FUX-FIG40",
    cantusId: "fux-g",
    species: 2,
    position: "above",
    figure: "Fig.40",
    page: 47,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "r G4 | E4 F4 | G4 A4 | B4 A4 | G4 C5 | B4 C5 | D5 C5 | B4 A4 | G4 F4 | E4 C5 | B4 A4 | G4 D4 | E4 F#4 | G4",
  },
  {
    id: "X-FUX-FIG41",
    cantusId: "fux-g",
    species: 2,
    position: "below",
    figure: "Fig.41",
    page: 47,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "r G3 | E3 F3 | G3 F3 | E3 D3 | C3 E3 | C3 C4 | B3 A3 | G3 B3 | C4 B3 | A3 G3 | F#3 D3 | G3 B2 | D3 F#3 | G3",
    note: "Fux leaps down a minor sixth in bar 12, which the strict profile marks with a warning.",
  },
  {
    id: "X-FUX-FIG43",
    cantusId: "fux-a",
    species: 2,
    position: "below",
    figure: "Fig.43",
    page: 47,
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    cpt: "r A2 | A3 E3 | G3 E3 | D3 F3 | A3 B3 | C4 C3 | D3 A2 | C3 E3 | F3 G3 | A3 A2 | E3 G#3 | A3",
  },
  {
    id: "X-FUX-FIG44",
    cantusId: "fux-c",
    species: 2,
    position: "above",
    figure: "Fig.44",
    page: 48,
    final: "C",
    cf: "C4 E4 F4 G4 E4 A4 G4 E4 F4 E4 D4 C4",
    cpt: "r G4 | C5 B4 | A4 D5 | B4 A4 | G4 B4 | C5 D5 | E5 D5 | C5 B4 | A4 B4 | C5 G4 | A4 B4 | C5",
  },
  {
    id: "X-FUX-FIG45",
    cantusId: "fux-c",
    species: 2,
    position: "below",
    figure: "Fig.45",
    page: 48,
    final: "C",
    cf: "C4 E4 F4 G4 E4 A4 G4 E4 F4 E4 D4 C4",
    cpt: "r C3 | C4 B3 | A3 D4 | B3 G3 | C4 B3 | A3 C4 | E4 D4 | C4 A3 | D4 A3 | C4 C3 | G3 B3 | C4",
  },
  {
    id: "X-FUX-FIG55",
    cantusId: "fux-d",
    species: 3,
    position: "above",
    figure: "Fig.55",
    page: 53,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "D4 E4 F4 G4 | A4 B4 C5 D5 | E5 D5 B4 C5 | D5 C5 Bb4 A4 | Bb4 C5 D5 E5 | F5 F4 A4 B4 | C5 A4 Bb4 C5 | Bb4 A4 G4 Bb4 | A4 D4 E4 F4 | G4 A4 B4 C#5 | D5",
  },
  {
    id: "X-FUX-FIG56",
    cantusId: "fux-d",
    species: 3,
    position: "below",
    figure: "Fig.56",
    page: 53,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "D3 E3 F3 G3 | A3 D3 A3 B3 | C4 B3 G3 A3 | B3 A3 G3 F3 | E3 E4 B3 C4 | D4 A3 D3 E3 | F3 G3 A3 B3 | C4 D4 E4 C4 | D4 A3 D3 D4 | C#4 A3 B3 C#4 | D4",
  },
  {
    id: "X-FUX-FIG57",
    cantusId: "fux-e",
    species: 3,
    position: "above",
    figure: "Fig.57",
    page: 53,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "B4 G4 A4 B4 | C5 B4 A4 G4 | F4 G4 A4 B4 | C5 E4 F4 G4 | A4 C5 E5 D5 | C5 B4 A4 C5 | B4 D5 B4 A4 | G4 B4 C5 B4 | A4 B4 C5 D5 | E5",
  },
  {
    id: "X-FUX-FIG58",
    cantusId: "fux-e",
    species: 3,
    position: "below",
    figure: "Fig.58",
    page: 54,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "E3 F3 G3 E3 | A3 G3 F3 E3 | D3 E3 F3 G3 | A3 E3 A3 G3 | F3 E3 D3 E3 | F3 G3 A3 B3 | C4 D4 E4 D4 | C4 C3 C4 B3 | A3 D4 A3 D4 | E4",
  },
  {
    id: "X-FUX-FIG59",
    cantusId: "fux-f",
    species: 3,
    position: "above",
    figure: "Fig.59",
    page: 54,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "F4 E4 D4 C4 | B3 D4 G4 F4 | E4 D4 C4 Bb3 | A3 C4 D4 E4 | F4 D4 E4 F4 | G4 E4 F4 G4 | A4 G4 F4 A4 | G4 F4 E4 D4 | C4 E4 C4 E4 | F4 E4 D4 C4 | Bb3 C4 D4 E4 | F4",
  },
  {
    id: "X-FUX-FIG60",
    cantusId: "fux-f",
    species: 3,
    position: "below",
    figure: "Fig.60",
    page: 54,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "F2 F3 E3 D3 | E3 C3 D3 E3 | F3 E3 D3 C3 | D3 C3 Bb2 A2 | Bb2 F3 Bb3 A3 | G3 C3 C4 Bb3 | A3 G3 F3 D3 | E3 C3 D3 E3 | F3 E3 D3 C3 | D3 E3 F3 D3 | E3 C3 D3 E3 | F3",
  },
  {
    id: "X-FUX-FIG73",
    cantusId: "fux-d",
    species: 4,
    position: "above",
    figure: "Fig.73",
    page: 60,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "r A4 | ~ D5 | ~ C5 | ~ Bb4 | ~ G4 | A4 C5 | ~ F5 | ~ E5 | ~ D5 | ~ C#5 | D5",
  },
  {
    id: "X-FUX-FIG74",
    cantusId: "fux-d",
    species: 4,
    position: "below",
    figure: "Fig.74",
    page: 61,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "r D3 | ~ D4 | ~ C4 | ~ B3 | ~ E4 | ~ D4 | ~ F4 | ~ E4 | ~ D4 | ~ C#4 | D4",
  },
  {
    id: "X-FUX-FIG75",
    cantusId: "fux-e",
    species: 4,
    position: "above",
    figure: "Fig.75",
    page: 61,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r E5 | ~ C5 | ~ B4 | C5 E4 | ~ F4 | ~ C5 | ~ B4 | ~ E5 | ~ D5 | E5",
  },
  {
    id: "X-FUX-FIG76",
    cantusId: "fux-e",
    species: 4,
    position: "below",
    figure: "Fig.76",
    page: 61,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r E3 | ~ A3 | ~ G3 | ~ F3 | ~ D3 | ~ D4 | ~ C4 | ~ E4 | ~ D4 | E4",
  },
  {
    id: "X-FUX-FIG77",
    cantusId: "fux-f",
    species: 4,
    position: "above",
    figure: "Fig.77",
    page: 61,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r F4 | ~ E4 | ~ C4 | ~ F4 | ~ A4 | ~ G4 | ~ F4 | ~ E4 | ~ A4 | ~ F4 | ~ E4 | F4",
  },
  {
    id: "X-FUX-FIG78",
    cantusId: "fux-f",
    species: 4,
    position: "below",
    figure: "Fig.78",
    page: 62,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r F3 | ~ E3 | ~ D3 | ~ Bb2 | ~ G2 | ~ G3 | ~ F3 | ~ E3 | ~ D3 | ~ F3 | ~ E3 | F3",
  },
  {
    id: "X-FUX-FIG82",
    cantusId: "fux-d",
    species: 5,
    position: "above",
    figure: "Fig.82",
    page: 64,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "r/2 A4/2 | ~/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 G4/4 | F4/4 D4/4 D5/2 | ~/4 C5/4 Bb4/4 G4/4 | A4/4 B4/4 C5/2 | ~/2 F5/2 | ~/4 E5/8 D5/8 E5/2 | ~/4 A4/4 D5/2 | ~/2 C#5/2 | D5/1",
  },
  {
    id: "X-FUX-FIG83",
    cantusId: "fux-d",
    species: 5,
    position: "below",
    figure: "Fig.83",
    page: 64,
    final: "D",
    cf: "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4",
    cpt: "r/2 D4/2 | ~/2 A3/4 B3/4 | C4/4 G3/4 C4/2 | ~/4 B3/8 A3/8 B3/4 A3/4 | G3/4 A3/4 B3/4 C4/4 | D4/4 A3/4 D4/2 | ~/4 E4/4 F4/2 | ~/4 E4/8 D4/8 E4/2 | ~/4 A3/4 D4/2 | ~/2 C#4/2 | D4/1",
  },
  {
    id: "X-FUX-FIG84A",
    cantusId: "fux-e",
    species: 5,
    position: "above",
    figure: "Fig.84",
    page: 65,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r/2 E5/2 | ~/4 D5/4 C5/4 B4/4 | A4/4 G4/4 F4/4 D4/4 | E4/4 G4/4 C5/2 | ~/4 B4/4 A4/4 G4/4 | F4/2 C5/2 | ~/4 B4/8 A4/8 B4/4 A4/4 | G4/4 E4/4 E5/2 | ~/2 D5/2 | E5/1",
  },
  {
    id: "X-FUX-FIG84B",
    cantusId: "fux-e",
    species: 5,
    position: "below",
    figure: "Fig.84",
    page: 65,
    final: "E",
    cf: "E4 C4 D4 C4 A3 A4 G4 E4 F4 E4",
    cpt: "r/2 E3/2 | A3/4 B3/4 C4/2 | ~/4 B3/8 A3/8 B3/4 G3/4 | A3/2 E3/2 | F3/4 D3/4 F3/2 | ~/4 G3/4 A3/4 B3/4 | C4/4 B3/4 C4/2 | ~/4 D4/4 E4/2 | ~/2 D4/2 | E4/1",
  },
  {
    id: "X-FUX-FIG85A",
    cantusId: "fux-f",
    species: 5,
    position: "above",
    figure: "Fig.85",
    page: 65,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r/2 F4/2 | ~/2 E4/4 D4/4 | C4/4 A3/4 C4/2 | ~/4 A3/4 D4/2 | ~/4 C4/4 Bb3/4 A3/4 | G3/2 C4/4 Bb3/4 | A3/2 A4/2 | ~/2 G4/2 | A4/4 G4/4 F4/4 E4/4 | D4/4 C4/4 F4/2 | ~/2 E4/2 | F4/1",
  },
  {
    id: "X-FUX-FIG85B",
    cantusId: "fux-f",
    species: 5,
    position: "below",
    figure: "Fig.85",
    page: 65,
    final: "F",
    cf: "F3 G3 A3 F3 D3 E3 F3 C4 A3 F3 G3 F3",
    cpt: "r/2 F3/2 | ~/4 E3/8 D3/8 C3/4 Bb2/4 | A2/4 G2/4 F2/2 | ~/4 A2/4 Bb2/2 | ~/4 C3/4 D3/2 | ~/2 C3/4 Bb2/4 | A2/2 F3/2 | E3/2 F3/2 | ~/4 E3/4 D3/2 | D3/4 E3/4 F3/2 | ~/2 E3/2 | F3/1",
  },
  {
    id: "X-FUX-FIG86A",
    cantusId: "fux-g",
    species: 5,
    position: "above",
    figure: "Fig.86",
    page: 66,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "r/2 G4/2 | ~/4 F4/4 E4/4 D4/8 C4/8 | D4/2 G4/4 A4/4 | B4/4 C5/4 D5/4 B4/4 | E5/4 D5/4 C5/2 | ~/4 B4/4 A4/4 G4/4 | A4/4 B4/8 C5/8 D5/4 C5/4 | B4/4 G4/4 B4/2 | ~/4 A4/4 G4/2 | ~/4 F4/4 E4/4 G4/4 | F#4/4 G4/4 A4/2 | ~/4 G4/4 G4/2 | ~/2 F#4/2 | G4/1",
  },
  {
    id: "X-FUX-FIG86B",
    cantusId: "fux-g",
    species: 5,
    position: "below",
    figure: "Fig.86",
    page: 66,
    final: "G",
    cf: "G3 C4 B3 G3 C4 E4 D4 G4 E4 C4 D4 B3 A3 G3",
    cpt: "r/2 G3/2 | E3/2 A3/2 | ~/2 G3/4 F3/4 | E3/4 C3/4 E3/2 | ~/2 A3/2 | ~/4 B3/4 C4/2 | ~/2 B3/4 A3/4 | B3/2 E4/4 D4/4 | C4/4 B3/4 A3/2 | ~/4 B3/4 C4/2 | ~/2 B3/4 A3/4 | G3/4 D3/4 G3/2 | ~/2 F#3/2 | G3/1",
  },
  {
    id: "X-FUX-FIG87A",
    cantusId: "fux-a",
    species: 5,
    position: "above",
    figure: "Fig.87",
    page: 66,
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    cpt: "r/2 A4/2 | ~/2 G4/4 A4/4 | B4/4 G4/4 B4/2 | ~/2 A4/4 B4/4 | C5/4 G4/4 C5/2 | ~/4 B4/8 A4/8 B4/4 C5/4 | D5/4 A4/4 D5/2 | ~/4 C5/4 C5/2 | ~/4 B4/8 A4/8 B4/2 | ~/4 E4/4 A4/2 | ~/2 G#4/2 | A4/1",
  },
  {
    id: "X-FUX-FIG87B",
    cantusId: "fux-a",
    species: 5,
    position: "below",
    figure: "Fig.87",
    page: 66,
    final: "A",
    cf: "A3 C4 B3 D4 C4 E4 F4 E4 D4 C4 B3 A3",
    cpt: "r/2 A3/2 | ~/4 G3/4 E3/4 F3/4 | G3/4 D3/4 G3/2 | ~/4 A3/4 B3/2 | ~/2 A3/2 | ~/4 B3/4 C4/4 B3/4 | A3/2 D4/2 | ~/4 C4/4 C4/2 | ~/4 B3/8 A3/8 B3/2 | ~/4 E3/4 A3/2 | ~/2 G#3/2 | A3/1",
  },
  {
    id: "X-FUX-FIG88A",
    cantusId: "cherubini-c",
    species: 5,
    position: "above",
    figure: "Fig.88",
    page: 66,
    final: "C",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    cpt: "r/2 C5/2 | ~/2 B4/2 | A4/4 B4/4 C5/4 D5/4 | E5/2 D5/4 C5/4 | B4/4 A4/4 G4/2 | A4/2 D5/2 | ~/4 G4/4 C5/2 | ~/2 B4/2 | C5/1",
  },
  {
    id: "X-FUX-FIG88B",
    cantusId: "cherubini-c",
    species: 5,
    position: "below",
    figure: "Fig.88",
    page: 66,
    final: "C",
    cf: "C4 D4 F4 E4 G4 F4 E4 D4 C4",
    cpt: "r/2 C4/2 | ~/2 B3/2 | A3/2 D4/2 | ~/4 C4/8 B3/8 C4/2 | ~/4 D4/4 E4/2 | ~/4 A3/4 D4/2 | ~/4 C4/4 C4/2 | ~/2 B3/2 | C4/1",
  },
];

/**
 * Cherubini's model lessons in C major (Treatise on Counterpoint and Fugue, 1835; Clarke's
 * English translation, 1854, pp.11-20), read from the page images of the project's scan. They
 * are tonal, so they sit on the tonal library cantus and are judged by salzer-schachter, never
 * by the modal profiles. Kept apart from MODELS, which the frame and reduce exercises draw on.
 */
export const CHERUBINI_MODELS: readonly HistoricalModel[] = [
  {
    id: "X-CHE-EX29A",
    author: "Cherubini",
    cantusId: "cherubini-s1",
    species: 1,
    position: "above",
    figure: "Ex.29",
    page: 11,
    final: "C",
    cf: "C3 F3 E3 A2 D3 E3 F3 E3 C3 G3 F#3 A3 G3 G3 E3 F3 D3 C3",
    cpt: "G4 A4 C5 C5 B4 G4 A4 C5 E5 D5 D5 C5 D5 B4 C5 A4 B4 C5",
  },
  {
    id: "X-CHE-EX29B",
    author: "Cherubini",
    cantusId: "cherubini-s1",
    species: 1,
    position: "below",
    figure: "Ex.29",
    page: 11,
    final: "C",
    cf: "C4 F4 E4 A3 D4 E4 F4 E4 C4 G4 F#4 A4 G4 G4 E4 F4 D4 C4",
    cpt: "C3 A2 C3 F3 F3 E3 D3 C3 E3 B2 D3 D3 E3 B2 C3 A2 B2 C3",
  },
  {
    id: "X-CHE-EX48A",
    author: "Cherubini",
    cantusId: "cherubini-s2",
    species: 2,
    position: "above",
    figure: "Ex.48",
    page: 15,
    final: "C",
    cf: "C3 E3 D3 G3 E3 A3 G3 F3 E3 A3 F3 D3 C3",
    cpt: "r C5 | G4 A4 | B4 C5 | B4 A4 | G4 F4 | E4 F4 | G4 E4 | A4 F4 | G4 C4 | D4 E4 | F4 G4 | A4 B4 | C5",
    note: "Cherubini marks bar 10 with an asterisk: the dissonance falls on the accented half on purpose, to show that it may be done (p.15).",
  },
  {
    id: "X-CHE-EX48B",
    author: "Cherubini",
    cantusId: "cherubini-s2",
    species: 2,
    position: "below",
    figure: "Ex.48",
    page: 15,
    final: "C",
    cf: "C4 E4 D4 G4 E4 A4 G4 F4 E4 A4 F4 D4 C4",
    cpt: "r C4 | A3 G3 | F3 G3 | E3 B2 | C3 G3 | F3 D3 | E3 G3 | A3 B3 | C4 A3 | F3 G3 | A3 F3 | G3 B3 | C4",
  },
  {
    id: "X-CHE-EX61A",
    author: "Cherubini",
    cantusId: "cherubini-s2",
    species: 3,
    position: "above",
    figure: "Ex.61",
    page: 17,
    final: "C",
    cf: "C3 E3 D3 G3 E3 A3 G3 F3 E3 A3 F3 D3 C3",
    cpt: "r C5 B4 A4 | G4 C4 D4 E4 | F4 G4 F4 E4 | D4 G4 A4 B4 | C5 D5 E5 D5 | C5 A4 E4 F#4 | G4 A4 B4 C5 | D5 C5 A4 B4 | C5 Bb4 A4 G4 | F4 E4 F4 G4 | A4 F4 D4 E4 | F4 G4 A4 B4 | C5",
  },
  {
    id: "X-CHE-EX61B",
    author: "Cherubini",
    cantusId: "cherubini-s2",
    species: 3,
    position: "below",
    figure: "Ex.61",
    page: 17,
    final: "C",
    cf: "C4 E4 D4 G4 E4 A4 G4 F4 E4 A4 F4 D4 C4",
    cpt: "r C3 C4 B3 | A3 C4 A3 G3 | F3 D3 G3 F3 | E3 D3 C3 B2 | C3 G3 A3 G3 | F#3 D3 E3 F#3 | G3 A3 B3 C4 | D4 D3 A3 B3 | C4 B3 A3 G3 | F3 E3 D3 C3 | D3 E3 D3 C3 | B2 G2 A2 B2 | C3",
  },
  {
    id: "X-CHE-EX75A",
    author: "Cherubini",
    cantusId: "cherubini-s3",
    species: 4,
    position: "above",
    figure: "Ex.75",
    page: 18,
    final: "C",
    cf: "C3 D3 E3 F3 D3 E3 C3 B2 D3 B2 C3 D3 E3 F3 D3 E3 D3 C3",
    cpt: "r C5 | ~ B4 | ~ C5 | ~ A4 | ~ D5 | ~ C5 | ~ A4 | ~ G4 | ~ F#4 | ~ G4 | ~ A4 | ~ B4 | ~ C5 | ~ A4 | ~ D5 | ~ C5 | ~ B4 | C5",
  },
  {
    id: "X-CHE-EX75B",
    author: "Cherubini",
    cantusId: "cherubini-s3",
    species: 4,
    position: "below",
    figure: "Ex.75",
    page: 19,
    final: "C",
    cf: "C5 D5 E5 F5 D5 E5 C5 B4 D5 B4 C5 D5 E5 F5 D5 E5 D5 C5",
    cpt: "r C4 | ~ B3 | G3 A3 | ~ F3 | ~ G3 | ~ C4 | ~ A3 | ~ G3 | ~ F#3 | G3 E3 | ~ F3 | ~ G3 | ~ A3 | ~ F3 | ~ G3 | ~ C4 | ~ B3 | C4",
  },
  {
    id: "X-CHE-EX80A",
    author: "Cherubini",
    cantusId: "cherubini-s4",
    species: 5,
    position: "above",
    figure: "Ex.80",
    page: 19,
    final: "C",
    cf: "C3 F3 D3 G3 E3 A3 G3 F3 G3 E3 F3 D3 E3 F3 E3 D3 C3",
    cpt: "r/2 C4/2 | ~/2 D4/4 E4/4 | F4/2 D4/2 | ~/2 E4/4 F4/4 | G4/2 C5/2 | C4/4 D4/4 E4/4 F#4/4 | G4/4 A4/4 B4/4 C5/4 | D5/2 C5/2 | B4/2 D5/2 | ~/4 G4/4 C5/4 Bb4/4 | A4/2 C5/2 | ~/4 B4/8 A4/8 B4/4 A4/4 | G4/4 C5/4 E5/2 | ~/2 D5/2 | ~/4 C5/8 B4/8 C5/2 | ~/2 B4/2 | C5/1",
  },
  {
    id: "X-CHE-EX80B",
    author: "Cherubini",
    cantusId: "cherubini-s4",
    species: 5,
    position: "below",
    figure: "Ex.80",
    page: 20,
    final: "C",
    cf: "C4 F4 D4 G4 E4 A4 G4 F#4 G4 E4 F4 D4 E4 F4 E4 D4 C4",
    cpt: "r/2 C4/2 | A3/2 F3/4 D3/4 | G3/2 B3/2 | ~/4 G3/4 C4/2 | ~/4 B3/4 A3/4 G3/4 | F#3/4 A3/4 D4/4 C4/4 | B3/2 E4/2 | ~/2 D#4/2 | E4/4 D4/4 C4/4 B3/4 | C4/4 D4/4 C4/4 B3/4 | A3/2 D4/4 C4/4 | B3/4 C4/4 B3/4 A3/4 | G3/2 C4/4 B3/4 | A3/4 B3/8 C4/8 D4/2 | ~/4 G3/4 C4/2 | ~/2 B3/2 | C4/1",
    note: "In this setting Cherubini sharpens the subject's F in bar 8 and answers with D♯ below, a passing turn towards E minor.",
    cfAltered: [8],
  },
];

/** Every model solution, Fux's then Cherubini's. */
export const ALL_MODELS: readonly HistoricalModel[] = [...MODELS, ...CHERUBINI_MODELS];

/** Whose solution it is, for headings ("Fux", "Cherubini"). */
export function authorOf(m: HistoricalModel): string {
  return m.author ?? "Fux";
}

/** The models for an exercise on this cantus, species and position (usually one, or none). */
export function modelsFor(
  cantusId: string,
  species: number,
  position: Position,
): readonly HistoricalModel[] {
  return ALL_MODELS.filter(
    (m) => m.cantusId === cantusId && m.species === species && m.position === position,
  );
}

/** Where the model comes from, for the caption under the score. */
export function modelCitation(m: HistoricalModel): string {
  if (m.author === "Cherubini")
    return `Cherubini, A Treatise on Counterpoint and Fugue (1835), ${m.figure}; Clarke's translation (1854), p.${m.page}.`;
  return `Fux, Gradus ad Parnassum (1725), ${m.figure}; Mann's translation (1965), p.${m.page}.`;
}

/** The model as a read-only score. */
export function modelScore(m: HistoricalModel): Score {
  const f = {
    id: m.id,
    description: `${authorOf(m)}, ${m.figure}`,
    final: m.final,
    cfPosition: m.position === "above" ? "lower" : "upper",
    cf: m.cf,
    cpt: m.cpt,
  };
  const score =
    m.species === 1
      ? fixtureToScore(f)
      : m.species === 2
        ? secondFixtureToScore(f)
        : m.species === 3
          ? thirdFixtureToScore(f)
          : m.species === 4
            ? fourthFixtureToScore(f)
            : fifthFixtureToScore(f);
  if (!score) throw new RangeError(`${m.id}: the score model cannot hold this figure`);
  return {
    ...score,
    id: `model-${m.id}`,
    title: `${authorOf(m)}, ${m.figure}`,
    // a tonal model is judged by the major/minor profile, never by a modal one
    ...(m.author === "Cherubini"
      ? {
          profile: {
            id: "salzer-schachter",
            version: PROFILES["salzer-schachter"]?.version ?? "0.1.0",
          },
        }
      : {}),
    context: {
      ...(score.context as NonNullable<Score["context"]>),
      provenance: { origin: "curated", sourceCitation: modelCitation(m) },
    },
  };
}
