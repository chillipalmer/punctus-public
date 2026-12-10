// The editor in a divided-activity exercise (rulebook-tonal-divided.md): note values on the
// pulse grid, ties across the beat, both voices.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { initialState, reduce, type Command, type EditorState } from "./editor";
import { dividedFixtureToScore, type DividedFixture } from "../model/dividedLoader";
import { checkInvariants } from "../model/invariants";
import { analyse } from "../counterpoint/analysis";
import { pitchName } from "../music/pitch";

const fx = (
  JSON.parse(readFileSync("fixtures/tonal-divided.json", "utf8")) as {
    fixtures: DividedFixture[];
  }
).fixtures;
const base = fx[0] as DividedFixture;
const start = () => {
  return initialState(
    dividedFixtureToScore({
      id: base.id,
      description: base.description,
      key: base.key,
      metre: base.metre,
      pulse: base.pulse,
      basis: base.basis,
    }),
  );
};
const run = (s: EditorState, ...cmds: Command[]) => cmds.reduce(reduce, s);
const ref = (voiceId: string, eventId: string) => ({ voiceId, eventId });
const line = (s: EditorState, v: string) =>
  (s.score.voices.find((x) => x.id === v)?.events ?? [])
    .map((e) => {
      const p = e.kind === "note" ? pitchName(e.pitch) : e.kind === "slot" ? "_" : "r";
      return `${p}${e.kind === "note" && e.tieToNext ? "~" : ""}:${e.duration.n}/${e.duration.d}`;
    })
    .slice(0, 4)
    .join(" ");

describe("divided activity in the editor", () => {
  it("starts from the basis, both voices editable", () => {
    const s = start();
    expect(s.selection?.voiceId).toBe("cf");
    expect(line(s, "cf")).toBe("E5:1/4 D5:1/4 C5:1/4 G4:1/4");
  });
  it("halves a beat's note and enters a note in the new pulse", () => {
    let s = run(
      start(),
      { type: "select", ref: ref("cf", "cf1.0") },
      { type: "set-pulses", pulses: 1 },
    );
    expect(line(s, "cf")).toBe("E5:1/8 _:1/8 D5:1/4 C5:1/4");
    expect(checkInvariants(s.score)).toEqual([]);
    s = run(s, { type: "move-selection", delta: 1 }, { type: "letter", step: "F" });
    expect(line(s, "cf")).toBe("E5:1/8 F5:1/8 D5:1/4 C5:1/4");
    s = run(s, { type: "move-selection", delta: -1 }, { type: "set-pulses", pulses: 2 });
    expect(line(s, "cf")).toBe("E5:1/4 D5:1/4 C5:1/4 G4:1/4");
  });
  it("refuses a value that crosses the beat", () => {
    const s = run(
      start(),
      { type: "select", ref: ref("cf", "cf1.0") },
      { type: "set-pulses", pulses: 3 },
    );
    expect(s.notice).toMatch(/cross the beat/);
  });
  it("ties a note over the beat", () => {
    let s = run(
      start(),
      { type: "select", ref: ref("cpt", "cpt1.0") },
      { type: "set-pulses", pulses: 1 },
      { type: "move-selection", delta: 1 },
      { type: "letter", step: "G" },
      { type: "toggle-tie" },
    );
    expect(line(s, "cpt")).toBe("E3:1/8 G3~:1/8 G3:1/4 C3:1/4");
    expect(checkInvariants(s.score)).toEqual([]);
    s = run(s, { type: "select", ref: ref("cpt", "cpt1.0") }, { type: "toggle-tie" });
    expect(s.notice).toMatch(/no note before/);
  });
  it("switches to the other voice at the same moment", () => {
    const s = run(start(), { type: "select", ref: ref("cf", "cf3.0") }, { type: "switch-voice" });
    expect(s.selection).toEqual(ref("cpt", "cpt3.0"));
  });
  it("rests only at the opening", () => {
    let s = run(
      start(),
      { type: "select", ref: ref("cf", "cf1.0") },
      { type: "set-pulses", pulses: 1 },
      { type: "toggle-rest" },
    );
    expect(line(s, "cf")).toBe("r:1/8 _:1/8 D5:1/4 C5:1/4");
    s = run(s, { type: "select", ref: ref("cf", "cf2.0") }, { type: "toggle-rest" });
    expect(s.notice).toMatch(/opening/);
  });
  it("a typed model is judged as the fixture is", () => {
    // D-K1-2 typed into the basis: values first, then pitches
    let s = start();
    const m = dividedFixtureToScore(base);
    for (const v of ["cf", "cpt"]) {
      const want = m.voices.find((x) => x.id === v)?.events ?? [];
      for (const e of want) {
        const here = s.score.voices.find((x) => x.id === v)?.events ?? [];
        const target = here.find((x) => x.onset.n * e.onset.d === e.onset.n * x.onset.d);
        if (!target) throw new Error(`${v} ${e.id}`);
        s = run(s, { type: "select", ref: ref(v, target.id) });
        const pulses = Math.round((e.duration.n / e.duration.d) * 8);
        if (e.id !== `${v}9.0`) s = run(s, { type: "set-pulses", pulses });
        if (e.kind === "note") {
          const now = s.score.voices
            .find((x) => x.id === v)
            ?.events.find((x) => x.id === target.id);
          if (!(now?.kind === "note" && pitchName(now.pitch) === pitchName(e.pitch)))
            s = run(s, { type: "set-pitch", ref: ref(v, target.id), pitch: e.pitch });
        }
      }
    }
    expect(checkInvariants(s.score)).toEqual([]);
    expect(analyse(s.score).findings.map((f) => f.ruleId)).toEqual([]);
  });
});
