// The editor in a mixed-ratio florid exercise (rulebook-tonal-mixed.md §8): each beat of the
// counterpoint takes a figure (one to four notes, or an uneven one), keeping its pitches.
import { describe, expect, it } from "vitest";
import { initialState, reduce, type Command, type EditorState } from "./editor";
import { checkInvariants } from "../model/invariants";
import { pitchName } from "../music/pitch";
import { KENNAN_LIBRARY, kennanExercise } from "../library/kennan";

const k1 = KENNAN_LIBRARY.find((e) => e.id === "kennan-k1");
if (!k1) throw new Error("kennan-k1 missing");
const start = () => initialState(kennanExercise(k1, "below", "mixed"));
const run = (s: EditorState, ...cmds: Command[]) => cmds.reduce(reduce, s);
const cpId = (s: EditorState) => s.score.voices.find((v) => v.role === "counterpoint")?.id ?? "";
const line = (s: EditorState, count = 5) =>
  (s.score.voices.find((v) => v.role === "counterpoint")?.events ?? [])
    .map((e) => {
      const p = e.kind === "note" ? pitchName(e.pitch) : e.kind === "slot" ? "_" : "r";
      return `${p}${e.kind === "note" && e.tieToNext ? "~" : ""}:${e.duration.n}/${e.duration.d}`;
    })
    .slice(0, count)
    .join(" ");

describe("figures in the editor", () => {
  it("opens one slot a beat", () => {
    const s = start();
    expect(s.score.context?.figures).toBe(true);
    expect(line(s, 2)).toBe("_:1/4 _:1/4");
  });
  it("divides a beat by a figure and keeps the pitches entered", () => {
    let s = run(
      start(),
      { type: "select", ref: { voiceId: cpId(start()), eventId: "cpt1.0" } },
      { type: "letter", step: "C" },
    );
    const first = line(s, 1);
    expect(first.startsWith("C")).toBe(true);
    s = run(
      s,
      { type: "select", ref: { voiceId: cpId(s), eventId: "cpt1.0" } },
      { type: "set-figure", weights: [3, 1] },
    );
    expect(line(s, 3)).toBe(`${first.split(":")[0]}:3/16 _:1/16 _:1/4`);
    expect(checkInvariants(s.score)).toEqual([]);
    s = run(s, { type: "set-figure", weights: [1, 1, 1] });
    expect(line(s, 4)).toBe(`${first.split(":")[0]}:1/12 _:1/12 _:1/12 _:1/4`);
    expect(checkInvariants(s.score)).toEqual([]);
    s = run(s, { type: "set-figure", weights: [1] });
    expect(line(s, 2)).toBe(`${first.split(":")[0]}:1/4 _:1/4`);
  });
  it("refuses a figure that does not divide the beat", () => {
    const s = run(
      start(),
      { type: "select", ref: { voiceId: cpId(start()), eventId: "cpt1.0" } },
      { type: "set-figure", weights: [2, 3] },
    );
    expect(s.notice).toMatch(/halves, thirds or quarters/);
  });
});
