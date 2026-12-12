// Four voices, ligatures and florid (rulebook-four-voice.md §8.2): a whole-note voice may be
// divided into two halves and joined again; the cantus, the last bar and the other species keep
// their whole notes.
import { describe, expect, it } from "vitest";
import { findCantus } from "../library/cantus";
import { fourVoiceExercise } from "../library/four";
import { fourCombinedExercise } from "../library/fourCombined";
import { analyse } from "../counterpoint/analysis";
import { checkInvariants } from "../model/invariants";
import type { Score } from "../model/types";
import { initialState, reduce, type Command, type EditorState } from "./editor";

const exercise = (species: 2 | 4 | 5): Score => {
  const e = findCantus("fux-d");
  if (!e) throw new Error("fux-d");
  return fourVoiceExercise(e, "bass", "fux-literal", species, "tenor");
};
const run = (s: EditorState, ...cmds: Command[]) => cmds.reduce(reduce, s);
const alto = (s: Score) => s.voices.find((v) => v.id === "alto")?.events ?? [];
const select = (s: Score, k: number): Command => ({
  type: "select",
  ref: { voiceId: "alto", eventId: alto(s)[k]?.id ?? "" },
});

describe("dividing a whole note in four voices", () => {
  it("divides a whole note into two halves and joins them again", () => {
    const sc = exercise(4);
    let s = run(initialState(sc), select(sc, 2), { type: "letter", step: "E" });
    s = run(s, { type: "set-duration", eighths: 4 });
    const bar3 = alto(s.score).filter((e) => Math.floor(e.onset.n / e.onset.d) === 2);
    expect(bar3.map((e) => [e.kind, e.duration.n / e.duration.d])).toEqual([
      ["note", 0.5],
      ["slot", 0.5],
    ]);
    expect(checkInvariants(s.score)).toEqual([]);
    expect(analyse(s.score).unsupported).toBeUndefined();
    s = run(s, select(s.score, 3), { type: "letter", step: "C" });
    expect(analyse(s.score).findings.some((f) => f.ruleId === "T4.WHOLE.DIVIDED")).toBe(true);
    s = run(s, select(s.score, 2), { type: "set-duration", eighths: 8 });
    expect(alto(s.score).length).toBe(11);
    expect(alto(s.score)[2]?.duration).toEqual({ n: 1, d: 1 });
  });

  it("keeps the last bar, the cantus and the other species whole", () => {
    const sc = exercise(5);
    let s = run(initialState(sc), select(sc, 10), { type: "set-duration", eighths: 4 });
    expect(s.notice).toBe("The final keeps its whole note.");
    const cf = sc.voices.find((v) => v.id === "bass")?.events[2]?.id ?? "";
    s = run(
      initialState(sc),
      { type: "select", ref: { voiceId: "bass", eventId: cf } },
      {
        type: "set-duration",
        eighths: 4,
      },
    );
    expect(alto(s.score).length).toBe(11);
    const two = exercise(2);
    s = run(initialState(two), select(two, 2), { type: "set-duration", eighths: 4 });
    expect(s.notice).toBe("This voice is in whole notes: one note in each bar.");
  });
});

describe("the species combined in four voices (Fig.204)", () => {
  const combined = (): Score => {
    const e = findCantus("fux-d");
    if (!e) throw new Error("fux-d");
    return fourCombinedExercise(
      e,
      { part: "bass", halves: "soprano", quarters: "alto" },
      "fux-literal",
    );
  };
  const evs = (s: Score, id: string) => s.voices.find((v) => v.id === id)?.events ?? [];
  const pick = (s: Score, id: string, k: number): Command => ({
    type: "select",
    ref: { voiceId: id, eventId: evs(s, id)[k]?.id ?? "" },
  });

  it("keeps the values of the half notes and quarters, but lets them rest and tie", () => {
    const sc = combined();
    let s = run(initialState(sc), pick(sc, "soprano", 2), { type: "set-duration", eighths: 8 });
    expect(s.notice).toBe("This voice is in half notes: its values are given.");
    s = run(initialState(sc), pick(sc, "alto", 0), { type: "toggle-rest" });
    expect(evs(s.score, "alto")[0]?.kind).toBe("rest");
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("carries a tie only in the ligatures", () => {
    const sc = combined();
    // a second half in the soprano stays struck; in the tenor it is tied over
    let s = run(initialState(sc), pick(sc, "soprano", 1), { type: "letter", step: "D" });
    expect(evs(s.score, "soprano")[2]?.kind).toBe("slot");
    s = run(s, pick(s.score, "tenor", 1), { type: "letter", step: "A" });
    const t = evs(s.score, "tenor");
    expect(t[1]?.kind === "note" && t[1].tieToNext).toBe(true);
    expect(t[2]?.kind).toBe("note");
    expect(analyse(s.score).unsupported).toBeUndefined();
  });
});
