/**
 * Three voices with one moving in the second to fifth species (rulebook-three-voice-species.md):
 * the moving voice as score events and back. The fixture format writes it as tokens "x/d" per
 * bar ("r" a rest, "~" the previous note tied over, "_" a note not yet entered; d = 1, 2., 2, 4
 * or 8), the whole-note voices one pitch per bar.
 */
import { pitchName, parsePitch } from "../music/pitch";
import { rat, type Rational } from "../music/rational";
import { UNIT, type EvS, type MovingSpecies } from "../counterpoint/three/species";
import { id5 } from "./fixtureLoader";
import type { MusicEvent, Voice } from "./types";

const VALUE: Readonly<Record<string, number>> = { "1": 8, "2.": 6, "2": 4, "4": 2, "8": 1 };
const TOKEN: Readonly<Record<number, string>> = { 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" };

/** The moving voice's events from its tokens; null if a bar does not add up or a tie has no note. */
export function movingEvents(s: string): MusicEvent[] | null {
  const events: MusicEvent[] = [];
  const bars = s.split("|");
  for (let i = 0; i < bars.length; i++) {
    let pos = 0;
    for (const tok of (bars[i] as string).trim().split(/\s+/).filter(Boolean)) {
      const [x, d] = tok.split("/");
      const len = VALUE[d ?? ""];
      if (!x || !len) return null;
      const base = {
        id: id5(i, pos),
        onset: rat(8 * i + pos, 8),
        duration: rat(len, 8),
        locked: false,
      };
      pos += len;
      if (x === "~") {
        const k = events.length - 1;
        const prev = events[k];
        if (prev?.kind !== "note") return null;
        events[k] = { ...prev, tieToNext: true };
        events.push({ ...base, kind: "note", pitch: prev.pitch, tieToNext: false });
      } else
        events.push(
          x === "_"
            ? { ...base, kind: "slot" }
            : x === "r"
              ? { ...base, kind: "rest" }
              : { ...base, kind: "note", pitch: parsePitch(x), tieToNext: false },
        );
    }
    if (pos !== UNIT) return null;
  }
  return events;
}

/** The empty moving voice of an exercise of `n` bars: as the two-voice exercises of each species
 * begin (exercises.ts), a half rest (a quarter rest in the third species) and one whole note at
 * the end. */
export function movingTemplate(species: MovingSpecies, n: number): string {
  const bars: string[] = [];
  for (let i = 0; i < n - 1; i++) {
    if (species === 3) bars.push(i === 0 ? "r/4 _/4 _/4 _/4" : "_/4 _/4 _/4 _/4");
    else bars.push(i === 0 ? "r/2 _/2" : "_/2 _/2");
  }
  bars.push("_/1");
  return bars.join(" | ");
}

const eighths = (r: Rational) => (r.n * 8) / r.d;

/** A voice of a score as the engine's events, or a reason it cannot be read. */
export function evsOfVoice(voice: Voice, n: number): EvS[] | string {
  const out: EvS[] = [];
  let tiedIn = false;
  for (const e of voice.events) {
    const start = eighths(e.onset);
    const dur = eighths(e.duration);
    if (!Number.isInteger(start) || !TOKEN[dur])
      return "each note is a whole, dotted half, half, quarter or eighth note";
    const bar = Math.floor(start / UNIT);
    const pos = start % UNIT;
    if (pos + dur > UNIT) return "each note stays within its bar";
    if (bar >= n) return "a voice is longer than the cantus";
    const pitch = e.kind === "note" ? e.pitch : null;
    const x = tiedIn ? "~" : e.kind === "note" ? pitchName(e.pitch) : e.kind === "rest" ? "r" : "_";
    out.push({
      bar,
      pos,
      dur,
      pitch,
      tied: tiedIn,
      rest: e.kind === "rest",
      token: `${x}/${TOKEN[dur] as string}`,
    });
    tiedIn = e.kind === "note" && e.tieToNext;
  }
  return out;
}

/** A voice in the fixture format: "D4 F4 ..." for whole notes, else "x/d" tokens by bar. */
export function voiceString(evs: readonly EvS[], whole: boolean): string {
  if (whole) return evs.map((e) => (e.rest ? "r" : e.pitch ? pitchName(e.pitch) : "_")).join(" ");
  const bars: string[][] = [];
  for (const e of evs) (bars[e.bar] ??= []).push(e.token);
  return bars.map((b) => b.join(" ")).join(" | ");
}
