/**
 * The pin menu for three voices (rulebook-tonal.md T.PIN on three notes): every chord the three
 * notes of a beat can imply, best first.
 */
import { midi, type Pitch } from "../../music/pitch";
import type { Score } from "../../model/types";
import { isSixFour, label } from "../tonal/harmony";
import { keyOf } from "../tonal/key";
import type { PinOption } from "../tonal/score";
import { readings3 } from "./engine";

export function pinOptions3(score: Score, beat: number): PinOption[] {
  if (score.frame.kind !== "key" || score.voices.length !== 3) return [];
  const notes = score.voices.map((v) => {
    const e = v.events[beat];
    return e?.kind === "note" ? e.pitch : null;
  });
  if (notes.some((x) => x === null)) return [];
  const sorted = (notes as Pitch[]).slice().sort((a, b) => midi(a) - midi(b));
  const seen = new Set<string>();
  const out: (PinOption & { pref: number })[] = [];
  for (const r of readings3(keyOf(score.frame), sorted)) {
    const l = label(r);
    if (seen.has(l)) continue;
    seen.add(l);
    const note = isSixFour(r)
      ? "six-four"
      : !r.roles.includes("3")
        ? "third left out"
        : r.chord.pref >= 2
          ? "melodic minor"
          : undefined;
    out.push({ label: l, pref: r.pref, ...(note ? { note } : {}) });
  }
  return out.sort((a, b) => a.pref - b.pref).map(({ pref: _p, ...o }) => (void _p, o));
}
