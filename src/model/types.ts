/**
 * The canonical score model (docs/musical-data-model.md §2). Plain JSON-serialisable data (D9).
 * Derived values (MIDI, bars, sounding notes, slices) are never stored here.
 */
import type { Pitch, Step } from "../music/pitch";
import type { Rational } from "../music/rational";

export const SCHEMA_VERSION = 1;

export type EventId = string;
export type VoiceId = string;

export interface Annotation {
  kind: "figure" | "label" | "structural" | "teacher-comment" | "analysis";
  value: string;
  source: "user" | "exercise" | "engine";
}

interface BaseEvent {
  id: EventId;
  onset: Rational;
  duration: Rational;
  locked: boolean;
  annotations?: Annotation[];
}
export interface NoteEvent extends BaseEvent {
  kind: "note";
  pitch: Pitch;
  tieToNext: boolean;
}
export interface RestEvent extends BaseEvent {
  kind: "rest";
}
/** An unfilled exercise position (D4). Not a rest. */
export interface SlotEvent extends BaseEvent {
  kind: "slot";
  allowedDurations?: Rational[];
}
export type MusicEvent = NoteEvent | RestEvent | SlotEvent;

export interface NoteRef {
  voiceId: VoiceId;
  eventId: EventId;
}

export type Clef = "treble" | "treble-8vb" | "soprano" | "alto" | "tenor" | "bass";

export interface Voice {
  id: VoiceId;
  name: string;
  role: "cantus" | "counterpoint" | "free";
  register: "soprano" | "alto" | "tenor" | "bass" | "custom";
  range: { low: Pitch; high: Pitch };
  clef: Clef;
  editable: boolean;
  /** Contiguous and ordered by onset (D3). */
  events: MusicEvent[];
  playback?: { timbre: string; volume: number; pan: number; muted: boolean };
}

export type TonalFrame =
  | { kind: "mode"; final: Step; transposition: 0 | -1 }
  | { kind: "key"; tonic: Step; tonicAlter: -1 | 0 | 1; quality: "major" | "minor" }
  | { kind: "none" };

/**
 * Time is counted in bars: every bar lasts 1 (model/ternary.ts), and `beatUnit` is a beat's share
 * of the bar. `written` is the time signature an engraving shows, where it is not implied (the
 * tonal stage: 4/4, 3/4, 2/2, 4/2). `pickup` is the length of an incomplete first bar, in bars:
 * its notes then start at 1 − pickup, so bar lines stay on whole numbers.
 */
export interface Metre {
  beats: number;
  beatUnit: Rational;
  pickup?: Rational;
  written?: { top: number; bottom: number };
}
export interface Tempo {
  onset: Rational;
  beatsPerMinute: number;
  beatUnit: Rational;
}

export interface ProfileRef {
  id: string;
  version: string;
  overrides?: Record<string, unknown>;
}

export interface LessonConstraint {
  id: string;
  params?: Record<string, unknown>;
}

export interface Provenance {
  origin: "curated" | "generated" | "user" | "imported";
  generator?: { id: string; version: string; seed: string; config: Record<string, unknown> };
  verifiedSolutions?: number;
  sourceCitation?: string;
}

export interface ExerciseContext {
  exerciseId: string;
  type: string;
  species: 1 | 2 | 3 | 4 | 5 | "mixed" | "free";
  ratio?: [number, number];
  /**
   * Divided activity (rulebook-tonal-divided.md): the given 1:1 setting the student converts,
   * one pitch name per beat for each voice, top voice first. With species "mixed".
   */
  basis?: { upper: string[]; lower: string[]; middle?: string[] };
  /** A suspension exercise (rulebook-tonal-suspensions.md §3, §5), with divided activity, Kennan
   * three voices or mixed figures: what it asks for. */
  suspensionTask?: {
    /** A falling suspension in this voice at this beat (1-based). */
    spots?: { voice: "upper" | "middle" | "lower" | "cp"; beat: number }[];
    count?: number;
    both?: boolean;
    chain?: boolean;
    tiesOnly?: boolean;
  };
  /** Label the suspensions (rulebook-tonal-suspensions.md §2), with a fourth-species score: the
   * pins on the cantus are the student's labels (S with figures, H, A, U), not numerals. */
  suspensionLabels?: boolean;
  /** Kennan's later three-voice exercises (rulebook-three-voice-kennan.md), with species "mixed":
   * the kind, the voices the student writes, and the given numerals of the middle-voice kind.
   * `basis` then holds the given 1:1 setting (suspension, convert), the given voices' notes on
   * each beat (middle) or the given top voice (below). */
  kennan3?: {
    kind: "suspension" | "convert" | "middle" | "below";
    edit: ("upper" | "middle" | "lower")[];
    harmony?: string[];
  };
  /** Freer rhythm (rulebook-tonal-rhythm.md), with species "mixed": a cantus in mixed values,
   * locked, and a counterpoint at `ratio` notes a beat on the same pulse grid as divided activity.
   * `basis` then holds only each voice's note at each beat (it counts the beats). */
  rhythm?: boolean;
  /** Mixed figures (rulebook-tonal-mixed.md), with `rhythm`: the counterpoint chooses its figure
   * beat by beat on a grid of twelve pulses a beat (`ratio` [12, 1]). */
  figures?: boolean;
  /** Kennan's single melodic line (rulebook-tonal-melody.md), with species "mixed": one voice
   * on the pulse grid, `ratio` [pulses a beat, 1]; `basis.upper` holds the note at each beat
   * (it counts the beats). `subject`: the line is a subject, so TML.OPEN.DEGREE applies. */
  melody?: { subject?: boolean };
  /** Sequence (rulebook-tonal-sequence.md). "complete": a divided-activity (two voices) or
   * Kennan "convert" (three voices) exercise whose first statement is given: the model, one token
   * a pulse in each voice ("-" holds), is to be continued `step` scale steps a statement of
   * `statementBeats` beats. "answer": a florid exercise whose cantus has a sequence to answer. */
  sequence?: {
    kind: "complete" | "answer";
    statementBeats?: number;
    step?: number;
    model?: Partial<Record<"upper" | "middle" | "lower", string[]>>;
  };
  cantusVoiceId?: VoiceId;
  /** Three voices, species 2-5 (rulebook-three-voice-species.md): the voice that moves; the
   * others are in whole notes. */
  movingVoiceId?: VoiceId;
  /**
   * A chromatic tonal exercise (rulebook-tonal-chromatic.md): applied chords and the Neapolitan
   * are read, chromatic notes are allowed and judged by Kennan's ch.5 rules.
   */
  chromatic?: boolean;
  /** A modulating tonal exercise (rulebook-tonal-modulation.md): the key plan in order, e.g.
   * ["C major", "G major"]; the first is the frame's key. Implies `chromatic`. */
  keys?: string[];
  /**
   * Interior phrase ends (rulebook-tonal-harmonic-rhythm.md TN.CAD.INTERIOR): the 1-based cantus
   * notes on which a phrase inside the exercise ends, shown as a breath mark over the cantus.
   */
  phrases?: number[];
  /**
   * A chorale tune as the cantus (rulebook-tonal-task-variety.md §5), with `rhythm`: the 1-based
   * beats on which a fermata note is struck. The motion may pause there; each but the last ends an
   * interior phrase (TN.CAD.INTERIOR).
   */
  fermatas?: number[];
  /** Imply an altered harmony at these 1-based beats, marked * over the cantus (Workbook p.15;
   * rulebook-tonal-task-variety.md §4, TV.MARKED.ALTERED). With `chromatic`. */
  marks?: number[];
  /** Elaborate a 1:1 (rulebook-tonal-task-variety.md §2, TV.ELABORATE.FRAME), with a florid
   * exercise: the 1:1 counterpoint, one pitch a beat, from Punctus or the student's own work. */
  elaborate?: { frame: string[]; origin: "punctus" | "own" };
  /** Mixed values (rulebook-three-voice-mixed.md, Fux Fig.134), with species 3: the voice in half
   * notes; `movingVoiceId` is then the voice in quarters and the third is the cantus. */
  halvesVoiceId?: VoiceId;
  /** Four voices, the species combined (rulebook-four-voice-combined.md, Fux Fig.204), with
   * species 4: the voice in quarters; `halvesVoiceId` is the voice in half notes, `movingVoiceId`
   * the voice in ligatures, and the fourth is the cantus. */
  quartersVoiceId?: VoiceId;
  fragment: boolean;
  practiceMode: "guided" | "traditional" | "examination" | "exploration";
  instructions: { text: string; lessonConstraints?: LessonConstraint[] };
  provenance: Provenance;
  /**
   * An answer Punctus checked when it made the exercise: the counterpoint voice, filled in with
   * no error or warning under the rules the exercise was made for. "Show solutions" lists it
   * first while it still passes the rules in force (app/useHelp.ts).
   */
  answer?: Voice;
}

export interface Score {
  schemaVersion: number;
  id: string;
  title: string;
  /** Notated order, top staff first. Never used as registral order. */
  voices: Voice[];
  frame: TonalFrame;
  metre: Metre;
  tempi: Tempo[];
  profile: ProfileRef;
  context?: ExerciseContext;
  createdAt: string;
  modifiedAt: string;
}
