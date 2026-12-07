/**
 * Rhythms for fifth-species answers (other solutions). The solver fills pitches into a fixed
 * rhythm, so an answer starts from a rhythm built bar by bar from the patterns the sources show
 * (rulebook-fifth-species.md T5.VALUES; S&S pp.101–104 Exx.5-1 to 5-11; Fux/Mann Figs.82–89
 * [S-ex]): halves and quarters, a pair of eighths on a weak quarter, the dotted half, and a half
 * on the third quarter tied over into the next bar. The opening rest, a cadential suspension in
 * the second-last bar and a whole note at the end follow the sources' beginnings and endings
 * (S&S p.107). Which patterns come up and how often is Punctus's choice [P].
 */
import { rat } from "../../music/rational";
import type { MusicEvent, Score, Voice } from "../../model/types";
import { id5 } from "../../model/fixtureLoader";

/** A bar's rhythm: value tokens ("2", "4", "8", "2.", "1"); "~" before the first: tied over. */
export type BarRhythm = readonly string[];

/** Bars that begin with the note of the bar before held over (a syncopation or suspension). */
const TIED: readonly BarRhythm[] = [
  ["~2", "2"],
  ["~4", "4", "2"],
  ["~4", "8", "8", "2"],
  ["~4", "4", "4", "4"],
  ["~2", "4", "4"],
];
/** Bars that begin with a new note. */
const STRUCK: readonly BarRhythm[] = [
  ["2", "4", "4"],
  ["4", "4", "4", "4"],
  ["2.", "4"],
  ["2", "2"],
  ["2", "4", "8", "8"],
  ["4", "8", "8", "4", "4"],
];
/** The second-last bar: the cadential suspension, its resolution decorated or not. */
const CADENCE: readonly BarRhythm[] = [
  ["~4", "8", "8", "2"],
  ["~4", "4", "2"],
  ["~2", "2"],
];

const LEN: Record<string, number> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };
const len = (t: string) => LEN[t.replace(/^[~r]/, "")] ?? 0;
/** The bar ends with a half on the third quarter, which the next bar holds over. */
const endsTied = (b: BarRhythm) =>
  b[b.length - 1] === "2" && b.reduce((t, x) => t + len(x), 0) === 8;

/**
 * A rhythm for an exercise of `bars` bars: a half rest, then a half tied over; free bars; the
 * cadential suspension; a whole note. No two bars in a row alike, and no value held more than
 * two bars running (CP5.RHYTHM.REPEAT, CP5.RHYTHM.UNIFORM).
 */
export function fifthRhythm(bars: number, rand: () => number): BarRhythm[] {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)] as T;
  for (let attempt = 0; attempt < 50; attempt++) {
    const out: BarRhythm[] = [["r2", "2"]];
    for (let i = 1; i < bars - 2; i++) {
      const prev = out[i - 1] as BarRhythm;
      let pool = endsTied(prev) ? TIED : STRUCK;
      // the bar before the cadence prepares its suspension
      if (i === bars - 3) pool = pool.filter(endsTied);
      const options = pool.filter((b) => b.join() !== prev.join());
      out.push(pick(options.length ? options : pool));
    }
    if (bars >= 3) {
      if (!endsTied(out[out.length - 1] as BarRhythm)) continue;
      out.push(pick(CADENCE));
    }
    out.push(["1"]);
    if (uniformOk(out)) return out.slice(0, bars);
  }
  const halves: BarRhythm[] = Array.from({ length: Math.max(0, bars - 3) }, () => ["~2", "2"]);
  return [["r2", "2"], ...halves, ["~4", "8", "8", "2"], ["1"]].slice(-bars);
}

/** No value runs longer than 20 eighths (eighths counted as quarters), the last bar left out. */
function uniformOk(rhythm: readonly BarRhythm[]): boolean {
  let run = 0;
  let value = 0;
  rhythm.slice(0, -1).forEach((bar) =>
    bar.forEach((t) => {
      if (t.startsWith("r")) {
        run = 0;
        value = 0;
        return;
      }
      const v = Math.max(2, len(t));
      run = v === value ? run + len(t) : len(t);
      value = v;
      if (run > 20) value = -1;
    }),
  );
  return value !== -1;
}

/**
 * The exercise with its counterpoint set to this rhythm, every note an empty slot (the tied-over
 * notes too: the solver ties a held-over note to the one before it).
 */
export function withRhythm(score: Score, voiceIndex: number, rhythm: readonly BarRhythm[]): Score {
  const v = score.voices[voiceIndex] as Voice;
  const events: MusicEvent[] = [];
  rhythm.forEach((bar, b) => {
    let pos = 0;
    for (const t of bar) {
      const d = len(t);
      const base = {
        id: id5(b, pos),
        onset: rat(8 * b + pos, 8),
        duration: rat(d, 8),
        locked: false,
      };
      events.push(t.startsWith("r") ? { ...base, kind: "rest" } : { ...base, kind: "slot" });
      pos += d;
    }
  });
  const voices = score.voices.slice();
  voices[voiceIndex] = { ...v, events };
  return { ...score, voices };
}
