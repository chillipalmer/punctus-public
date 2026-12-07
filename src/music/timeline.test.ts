import { describe, expect, it } from "vitest";
import { fixtureToScore } from "../model/fixtureLoader";
import type { MusicEvent, Score, Voice } from "../model/types";
import { parsePitch, pitchName } from "./pitch";
import { rat, toString } from "./rational";
import { barOf, slices, soundingTimeline } from "./timeline";

const note = (
  id: string,
  on: [number, number],
  dur: [number, number],
  p: string,
  tie = false,
): MusicEvent => ({
  id,
  onset: rat(...on),
  duration: rat(...dur),
  locked: false,
  kind: "note",
  pitch: parsePitch(p),
  tieToNext: tie,
});
const voiceOf = (id: string, events: MusicEvent[]): Voice => ({
  id,
  name: id,
  role: "free",
  register: "custom",
  range: { low: parsePitch("C2"), high: parsePitch("C6") },
  clef: "treble",
  editable: true,
  events,
});

describe("sounding timeline", () => {
  it("merges ties and keeps repeated attacks apart", () => {
    const v = voiceOf("v", [
      note("a", [0, 1], [1, 2], "D4", true),
      note("b", [1, 2], [1, 2], "D4"),
      note("c", [1, 1], [1, 2], "D4"),
      { id: "r", onset: rat(3, 2), duration: rat(1, 2), locked: false, kind: "rest" },
      { id: "s", onset: rat(2), duration: rat(1), locked: false, kind: "slot" },
    ]);
    const t = soundingTimeline(v);
    expect(t.map((s) => [s.kind, toString(s.start), toString(s.end)])).toEqual([
      ["note", "0", "1"],
      ["note", "1", "3/2"],
      ["rest", "3/2", "2"],
      ["slot", "2", "3"],
    ]);
    expect(t[0]?.kind === "note" && t[0].events).toEqual(["a", "b"]);
  });
});

describe("slices", () => {
  it("gives one slice per bar in first species, with the slot visible", () => {
    const s = fixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 F4 E4 D4",
      cpt: "A4 _ C5 D5",
    });
    const sl = slices(s);
    expect(sl).toHaveLength(4);
    expect(sl.map((x) => toString(x.start))).toEqual(["0", "1", "2", "3"]);
    const bar2 = sl[1]!;
    expect(bar2.voices.get("cpt")).toEqual({ kind: "slot", event: "cpt2" });
    const cf = bar2.voices.get("cf");
    expect(cf?.kind === "note" && pitchName(cf.pitch)).toBe("F4");
    expect(cf?.kind === "note" && cf.attack).toBe(true);
  });

  it("cuts at every attack in any voice and marks held notes as not attacking", () => {
    const base = fixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 E4",
      cpt: "A4 B4",
    });
    const score: Score = {
      ...base,
      voices: [
        voiceOf("upper", [note("u1", [0, 1], [1, 2], "A4"), note("u2", [1, 2], [3, 2], "G4")]),
        voiceOf("lower", [note("l1", [0, 1], [1, 1], "D4"), note("l2", [1, 1], [1, 1], "E4")]),
      ],
    };
    const sl = slices(score);
    expect(sl.map((x) => `${toString(x.start)}-${toString(x.end)}`)).toEqual([
      "0-1/2",
      "1/2-1",
      "1-2",
    ]);
    const mid = sl[1]!;
    expect(mid.voices.get("lower")).toMatchObject({ kind: "note", attack: false });
    expect(mid.voices.get("upper")).toMatchObject({ kind: "note", attack: true });
    expect(sl[2]!.voices.get("upper")).toMatchObject({ kind: "note", attack: false });
  });
});

describe("bars", () => {
  it("numbers bars in 4/2 and with a pickup", () => {
    const m = { beats: 4, beatUnit: rat(1, 2) };
    expect(barOf(rat(0), m)).toBe(1);
    expect(barOf(rat(3, 2), m)).toBe(1);
    expect(barOf(rat(2), m)).toBe(2);
    const p = { beats: 4, beatUnit: rat(1, 4), pickup: rat(1, 4) };
    expect(barOf(rat(0), p)).toBe(0);
    expect(barOf(rat(1, 4), p)).toBe(1);
    expect(barOf(rat(5, 4), p)).toBe(2);
  });
});
