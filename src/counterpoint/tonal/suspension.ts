/**
 * Finding the resolution of a held note (rulebook-tonal-suspensions.md SU.FIND, SU.DELAYED).
 * Shared by divided activity, the freer-rhythm and mixed-figure engines and three voices; the
 * TypeScript twin of tnd_reference.resolution and tnr_reference.resolution_of.
 */
import { dia, midi, type Pitch } from "../../music/pitch";

interface Struck {
  readonly pitch: Pitch;
  readonly start: number;
}

const step = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));

/**
 * Delayed resolutions (Kennan p.69 Ex.19, p.155 Ex.16): on since the project owner's decision
 * of 2026-12-12 (Q251). The reference checkers take the same default.
 */
export const DELAYED_RESOLUTIONS = true;

/**
 * The note that resolves a held note. `later` holds the notes of the same voice struck after
 * it within the beat. Directly: the first of them, if a step away and a chord tone. Delayed: the
 * first a step below and a chord tone; failing that, the first a step above (a retardation), so
 * that a suspended note moving up before it falls is not taken for a retardation (Ex.19b).
 */
export function resolutionOf<T extends Struck>(
  held: T,
  later: readonly T[],
  isChordTone: (x: T) => boolean,
  delayed: boolean = DELAYED_RESOLUTIONS,
): { note: T; delayed: boolean } | null {
  const first = later[0];
  if (first === undefined) return null;
  if (!delayed)
    return step(held.pitch, first.pitch) && isChordTone(first)
      ? { note: first, delayed: false }
      : null;
  for (const want of [-1, 1]) {
    for (let j = 0; j < later.length; j++) {
      const x = later[j] as T;
      if (step(held.pitch, x.pitch) && dir(held.pitch, x.pitch) === want && isChordTone(x))
        return { note: x, delayed: j > 0 };
    }
  }
  return null;
}

// --------------------------------------------------------------------------------------------
// Figures, chains and the suspension exercises' own checks (rulebook-tonal-suspensions.md)
// --------------------------------------------------------------------------------------------

const size = (a: Pitch, b: Pitch): number => Math.abs(dia(b) - dia(a)) + 1;

/**
 * Kennan's figures for a suspension (p.67; Workbook p.31): the interval at the suspension, then
 * at the resolution. Compound intervals reduce by octaves, a ninth stays a ninth (9-8, not 2-1),
 * and the resolution keeps its distance from the suspension (9-10, p.153).
 */
export function figure(sLo: Pitch, sHi: Pitch, rLo: Pitch, rHi: Pitch): string {
  let s = size(sLo, sHi);
  const d = size(rLo, rHi) - s;
  while (s > 9) s -= 7;
  return `${s}-${s + d}`;
}

/** SU.CONSONANT: a suspended note consonant with the voice it is measured against (p.68). */
export const consonantFigure = (fig: string): boolean =>
  [1, 3, 5, 6, 8].includes(Number(fig.split("-")[0]));

export type SuspVoice = "upper" | "middle" | "lower" | "cp";

/** A suspension found in a voice: held into `beat` (1-based) and resolved there. */
export interface FoundSuspension {
  voice: SuspVoice;
  beat: number;
  figure: string;
  /** Resolves upward: a retardation. */
  up: boolean;
  delayed: boolean;
  held: Struck;
  resolution: Struck;
  /** Two voices: the other voice strikes a note before the resolution (SU.MOVES, p.71). */
  moves?: boolean;
}

/** What a suspension exercise asks for (rulebook-tonal-suspensions.md §3, §5). */
export interface SuspensionTask {
  /** A falling suspension in this voice at this beat (1-based): Workbook p.31 B. */
  spots?: readonly { voice: SuspVoice; beat: number }[];
  /** At least this many suspensions (p.32 C, p.49 C). */
  count?: number;
  /** Some in each of the two voices (p.32 C). */
  both?: boolean;
  /** At least one chain (p.49 B). */
  chain?: boolean;
  /** Only ties: every note is its beat's basis note (SU.NOT_A_TIE). */
  tiesOnly?: boolean;
}

/** SU.CHAIN: suspensions on successive beats in one voice, each resolution held over (Ex.21). */
export function chains(found: readonly FoundSuspension[]): { voice: SuspVoice; beats: number[] }[] {
  const out: { voice: SuspVoice; beats: number[] }[] = [];
  const byVoice = new Map<SuspVoice, FoundSuspension[]>();
  for (const s of [...found].sort((a, b) => a.beat - b.beat)) {
    const list = byVoice.get(s.voice) ?? [];
    list.push(s);
    byVoice.set(s.voice, list);
  }
  for (const [voice, ss] of byVoice) {
    let run = [ss[0] as FoundSuspension];
    const close = () => {
      if (run.length > 1) out.push({ voice, beats: run.map((x) => x.beat) });
    };
    for (let k = 1; k < ss.length; k++) {
      const a = ss[k - 1] as FoundSuspension;
      const b = ss[k] as FoundSuspension;
      if (b.beat === a.beat + 1 && b.held === a.resolution) run.push(b);
      else {
        close();
        run = [b];
      }
    }
    close();
  }
  return out;
}

export interface SuspensionRaw {
  rule: string;
  beat: number;
  voice?: SuspVoice;
  detail: string;
}

/**
 * The exercise's own checks: SU.NOT_A_TIE, SU.SPOT, SU.COUNT, SU.BOTH_VOICES, SU.CHAIN and
 * SU.CONSONANT (twin of tsu_reference.requirements).
 */
export function taskFindings(
  found: readonly FoundSuspension[],
  task: SuspensionTask,
  notTies: readonly SuspensionRaw[] = [],
  fragment = false,
): SuspensionRaw[] {
  const out: SuspensionRaw[] = [];
  if (task.tiesOnly) out.push(...notTies);
  for (const sp of task.spots ?? [])
    if (!fragment && !found.some((s) => s.voice === sp.voice && s.beat === sp.beat && !s.up))
      out.push({ rule: "SU.SPOT", beat: sp.beat, voice: sp.voice, detail: "no suspension here" });
  if (!fragment && task.count && found.length < task.count)
    out.push({ rule: "SU.COUNT", beat: 1, detail: `${found.length} of ${task.count}` });
  if (
    !fragment &&
    task.both &&
    !(found.some((s) => s.voice === "upper") && found.some((s) => s.voice === "lower"))
  )
    out.push({ rule: "SU.BOTH_VOICES", beat: 1, detail: "suspensions in one voice only" });
  if (!fragment && task.chain && chains(found).length === 0)
    out.push({ rule: "SU.CHAIN", beat: 1, detail: "no chain of suspensions" });
  for (const s of found)
    if (consonantFigure(s.figure))
      out.push({ rule: "SU.CONSONANT", beat: s.beat, voice: s.voice, detail: s.figure });
  return out;
}

/** The suspension rules by id (none has cases). */
export const SUSPENSION_RULES: Readonly<Record<string, null>> = {
  "SU.LABEL": null,
  "SU.FIGURE": null,
  "SU.NOT_A_TIE": null,
  "SU.SPOT": null,
  "SU.COUNT": null,
  "SU.BOTH_VOICES": null,
  "SU.CHAIN": null,
  "SU.CONSONANT": null,
  "SU.MOVES": null,
};

/** The severities of docs/rulebook-tonal-suspensions.md (and tools/tsu_reference.py). */
export const SUSPENSION_SEVERITIES: Readonly<Record<string, "error" | "warning" | "suggestion">> = {
  "SU.LABEL": "error",
  "SU.FIGURE": "error",
  "SU.NOT_A_TIE": "error",
  "SU.SPOT": "error",
  "SU.COUNT": "error",
  "SU.BOTH_VOICES": "error",
  "SU.CHAIN": "error",
  "SU.CONSONANT": "suggestion",
  "SU.MOVES": "warning",
};
