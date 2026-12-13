import { describe, expect, it } from "vitest";
import { keySignature } from "../music/scales";
import { parsePitch, pitchName, type Pitch } from "../music/pitch";
import type { DrillSpec } from "./content";
import {
  MODES,
  makeModeQuestions,
  modeLabel,
  modeLines,
  modeOf,
  modeScale,
  semitonePlaces,
  signatureFrame,
  transpose,
} from "./modeDrill";

const spec: DrillSpec = {
  kind: "mode",
  pool: [],
  presentation: "melodic",
  sense: "score",
  questions: 8,
  title: "Name the mode",
};

const notes = (s: string): Pitch[] => s.split(" ").map(parsePitch);

describe("Name the mode", () => {
  it("reads the six untransposed modes from their final", () => {
    for (const m of MODES) expect(modeOf(modeScale(parsePitch(`${m}4`), 0), 0)).toBe(m);
  });

  it("places the semitones as Fux's diagram does (1725 p.143)", () => {
    const places = Object.fromEntries(
      MODES.map((m) => [m, semitonePlaces(modeScale(parsePitch(`${m}4`), 0)).split(" (")[0]]),
    );
    expect(places).toEqual({
      D: "2–3 and 6–7",
      E: "1–2 and 5–6",
      F: "4–5 and 7–8",
      G: "3–4 and 6–7",
      A: "2–3 and 5–6",
      C: "3–4 and 7–8",
    });
  });

  it("names Fux's transpositions (pp.222-226)", () => {
    // the D mode on G with one flat, on A with one sharp, on E with two sharps
    expect(modeOf(notes("G4 A4 Bb4 C5 D5 E5 F5 G5"), -1)).toBe("D");
    expect(modeOf(notes("A3 B3 C4 D4 E4 F#4 G4 A4"), 1)).toBe("D");
    expect(modeOf(notes("E4 F#4 G4 A4 B4 C#5 D5 E5"), 2)).toBe("D");
    // the E mode on A with one flat, on B with one sharp; the F mode on C with one sharp
    expect(modeOf(notes("A4 Bb4 C5 D5 E5 F5 G5 A5"), -1)).toBe("E");
    expect(modeOf(notes("B3 C4 D4 E4 F#4 G4 A4 B4"), 1)).toBe("E");
    expect(modeOf(notes("C4 D4 E4 F#4 G4 A4 B4 C5"), 1)).toBe("F");
  });

  it("transposes spelled, keeping every note in the signature", () => {
    for (const line of modeLines())
      for (const k of [-2, -1, 0, 1, 2]) {
        const moved = transpose(line.notes, k);
        const sig = keySignature(signatureFrame(k));
        for (const p of moved)
          expect(p.alter, `${line.source} ${k} ${pitchName(p)}`).toBe(sig[p.step]);
        expect(modeOf(moved, k)).toBe(line.mode);
      }
  });

  it("uses the six scales and the modal library's cantus, each in its own mode", () => {
    const lines = modeLines();
    for (const m of MODES) expect(lines.filter((l) => l.mode === m).length).toBeGreaterThan(1);
  });

  it("asks every mode, and every answer is read from the notes", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const qs = makeModeQuestions(spec, seed);
      expect(qs).toHaveLength(8);
      for (const q of qs) {
        const v = q.score.voices[0];
        const ps = (v?.events ?? []).flatMap((e) => (e.kind === "note" ? [e.pitch] : []));
        expect(q.answer).toBe(modeLabel(modeOf(ps, q.fifths) ?? "C"));
        expect(q.answer).toBe(modeLabel(q.built));
        expect(q.options).toContain(q.answer);
        expect(Object.keys(q.why)).toHaveLength(5);
        expect(Math.abs(q.fifths)).toBeLessThanOrEqual(2);
      }
      expect(new Set(qs.map((q) => q.built)).size).toBe(6);
    }
  });

  it("explains in words", () => {
    const q = makeModeQuestions(spec, 3).find((x) => x.fifths !== 0);
    expect(q?.explanation).toMatch(
      /^It ends on [A-G][♯♭]?, and the signature has (one|two) (sharp|flat)/,
    );
    expect(q?.explanation).toContain("transposed to");
  });
});
