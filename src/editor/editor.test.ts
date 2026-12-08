import { describe, expect, it } from "vitest";
import { fifthFixtureToScore, fixtureToScore, fourthFixtureToScore } from "../model/fixtureLoader";
import { checkInvariants } from "../model/invariants";
import type { NoteRef, Score, Voice } from "../model/types";
import { secondSpeciesExercise, STARTERS } from "../library/exercises";
import { parsePitch, pitchName } from "../music/pitch";
import { describeScore, describeSelection } from "./describe";
import { initialState, reduce, type Command, type EditorState } from "./editor";

const score = (cpt = "_ _ _ _ _ _ _ _ _ _", final = "D") =>
  fixtureToScore({
    id: "t",
    description: "",
    final,
    cfPosition: "lower",
    cf: "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4",
    cpt,
  });
const cpt = (n: number): NoteRef => ({ voiceId: "cpt", eventId: `cpt${n}` });
const run = (s: EditorState, ...cmds: Command[]) => cmds.reduce(reduce, s);
const at = (s: Score, n: number) => {
  const e = s.voices.find((v) => v.id === "cpt")?.events[n - 1];
  return e?.kind === "note" ? pitchName(e.pitch) : e?.kind;
};

describe("editor commands", () => {
  it("starts on the first empty bar of the counterpoint", () => {
    expect(initialState(score("D5 _ _ _ _ _ _ _ _ _")).selection).toEqual(cpt(2));
  });

  it("enters a letter at the octave nearest the neighbouring note", () => {
    let s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), { type: "letter", step: "A" });
    expect(at(s.score, 2)).toBe("A4");
    s = run(s, { type: "letter", step: "C" });
    expect(at(s.score, 2)).toBe("C5"); // nearest to the A4 it replaces
  });

  it("enters a letter mid-range when the voice is empty, and keeps inside the range", () => {
    const s = run(initialState(score()), { type: "letter", step: "C" });
    const e = at(s.score, 1);
    expect(["C4", "C5"]).toContain(e);
  });

  it("spells by the key signature in a transposed mode (B flat)", () => {
    const base = score();
    const s = run(
      initialState({ ...base, frame: { kind: "mode", final: "D", transposition: -1 } }),
      { type: "letter", step: "B" },
    );
    expect(at(s.score, 1)).toMatch(/^Bb/);
  });

  it("steps diatonically, alters chromatically, clears, and moves between bars", () => {
    let s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), { type: "move-selection", delta: -1 });
    expect(s.selection).toEqual(cpt(1));
    s = run(s, { type: "step", delta: -1 });
    expect(at(s.score, 1)).toBe("C5");
    s = run(s, { type: "chromatic", delta: 1 });
    expect(at(s.score, 1)).toBe("C#5");
    s = run(s, { type: "chromatic", delta: 1 });
    expect(s.notice).toMatch(/one sharp or flat/);
    s = run(s, { type: "clear" });
    expect(at(s.score, 1)).toBe("slot");
    s = run(s, { type: "move-selection", delta: 20 });
    expect(s.selection).toEqual(cpt(10));
  });

  it("toggles a sharp or flat back to natural when pressed again", () => {
    let s = run(initialState(score("C5 _ _ _ _ _ _ _ _ _")), { type: "move-selection", delta: -1 });
    s = run(s, { type: "accidental", alter: 1 });
    expect(at(s.score, 1)).toBe("C#5");
    s = run(s, { type: "accidental", alter: 1 });
    expect(at(s.score, 1)).toBe("C5");
    s = run(s, { type: "accidental", alter: -1 });
    expect(at(s.score, 1)).toBe("Cb5");
    s = run(s, { type: "accidental", alter: 1 }); // flat straight to sharp
    expect(at(s.score, 1)).toBe("C#5");
    s = run(s, { type: "undo" }, { type: "undo" }, { type: "undo" }, { type: "undo" });
    expect(at(s.score, 1)).toBe("C5");
  });

  it("applies several notes as one step, undone and redone together (a repair)", () => {
    let s = initialState(score("C5 A4 _ _ _ _ _ _ _ _"));
    s = run(s, {
      type: "set-pitches",
      changes: [
        { ref: cpt(1), pitch: parsePitch("D5") },
        { ref: cpt(2), pitch: parsePitch("C5") },
      ],
    });
    expect([at(s.score, 1), at(s.score, 2)]).toEqual(["D5", "C5"]);
    s = run(s, { type: "undo" });
    expect([at(s.score, 1), at(s.score, 2)]).toEqual(["C5", "A4"]);
    s = run(s, { type: "redo" });
    expect([at(s.score, 1), at(s.score, 2)]).toEqual(["D5", "C5"]);
    // a locked note rejects the whole group
    s = run(s, {
      type: "set-pitches",
      changes: [
        { ref: cpt(3), pitch: parsePitch("E5") },
        { ref: { voiceId: "cf", eventId: "cf1" }, pitch: parsePitch("E4") },
      ],
    });
    expect(at(s.score, 3)).toBe("slot");
  });

  it("fills an empty bar from its neighbour when an arrow key is pressed", () => {
    const s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), { type: "step", delta: 1 });
    expect(at(s.score, 2)).toBe("D5");
  });

  it("refuses the cantus with an explanation and keeps the selection", () => {
    const s0 = initialState(score());
    const s = run(s0, { type: "select", ref: { voiceId: "cf", eventId: "cf1" } });
    expect(s.selection).toEqual(s0.selection);
    expect(s.notice).toMatch(/cantus/);
  });

  it("undoes and redoes every kind of edit, back to the start", () => {
    const s0 = initialState(score());
    const s = run(
      s0,
      { type: "letter", step: "D" },
      { type: "step", delta: 2 },
      { type: "chromatic", delta: -1 },
      { type: "move-selection", delta: 1 },
      { type: "set-pitch", ref: cpt(2), pitch: parsePitch("A4") },
      { type: "clear" },
    );
    let u = s;
    for (let i = 0; i < 5; i++) u = run(u, { type: "undo" });
    expect(u.score).toEqual(s0.score);
    expect(run(u, { type: "undo" }).notice).toMatch(/Nothing to undo/);
    let r = u;
    for (let i = 0; i < 5; i++) r = run(r, { type: "redo" });
    expect(r.score).toEqual(s.score);
    expect(checkInvariants(r.score)).toEqual([]);
  });

  it("treats setting the same pitch as a selection, not an edit", () => {
    const s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), {
      type: "set-pitch",
      ref: cpt(1),
      pitch: parsePitch("D5"),
    });
    expect(s.history.undo).toHaveLength(0);
    expect(s.selection).toEqual(cpt(1));
  });
});

describe("text alternative", () => {
  it("describes the selected bar with the interval against the cantus", () => {
    const s = score("D5 A4 _ _ _ _ _ _ C#5 D5");
    expect(describeSelection(s, cpt(2))).toBe(
      "Bar 2 of 10, counterpoint: A 4. Cantus: F 4. Interval: major third.",
    );
    expect(describeSelection(s, cpt(9))).toContain("C sharp 5");
    expect(describeSelection(s, cpt(9))).toContain("major sixth");
    expect(describeSelection(s, cpt(3))).toBe("Bar 3 of 10, counterpoint: empty. Cantus: E 4.");
  });

  it("describes compound intervals and the whole score", () => {
    const s = score("D5 _ _ _ _ _ _ _ _ D6");
    expect(describeSelection(s, cpt(10))).toContain("perfect double octave");
    expect(describeScore(s)).toMatch(/^Counterpoint: D 5, empty, .*\. Cantus \(given\): D 4, F 4/);
  });
});

describe("second species editing", () => {
  const score = secondSpeciesExercise(STARTERS[3] as (typeof STARTERS)[number], "above");
  const cpt = score.voices.find((v) => v.role === "counterpoint") as Voice;

  it("starts on the half note after the opening rest", () => {
    const s = initialState(score);
    expect(s.selection?.eventId).toBe("cpt1b");
    expect(cpt.events[0]?.kind).toBe("rest");
  });

  it("turns the opening rest into a note slot and back, as one undoable step", () => {
    let s = reduce(initialState(score), {
      type: "select",
      ref: { voiceId: cpt.id, eventId: "cpt1a" },
    });
    s = reduce(s, { type: "toggle-rest" });
    expect(s.score.voices.find((v) => v.id === cpt.id)?.events[0]?.kind).toBe("slot");
    s = reduce(s, { type: "letter", step: "D" });
    expect(s.score.voices.find((v) => v.id === cpt.id)?.events[0]?.kind).toBe("note");
    s = reduce(reduce(s, { type: "undo" }), { type: "undo" });
    expect(s.score.voices.find((v) => v.id === cpt.id)?.events[0]?.kind).toBe("rest");
  });

  it("allows a rest only on the first half of the first bar", () => {
    let s = reduce(initialState(score), {
      type: "select",
      ref: { voiceId: cpt.id, eventId: "cpt2a" },
    });
    s = reduce(s, { type: "toggle-rest" });
    expect(s.notice).toMatch(/Only the first half/);
  });
});

describe("fourth species editing", () => {
  const four = (cptLine: string) => {
    const s = fourthFixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 F4 E4 D4",
      cpt: cptLine,
    });
    if (!s) throw new Error("not held");
    return s;
  };
  const ref = (id: string): NoteRef => ({ voiceId: "cpt", eventId: id });
  const ev = (s: Score, id: string) => s.voices[0]?.events.find((e) => e.id === id);
  const tied = (s: Score, id: string) => {
    const e = ev(s, id);
    return e?.kind === "note" && e.tieToNext;
  };
  const p = (s: Score, id: string) => {
    const e = ev(s, id);
    return e?.kind === "note" ? pitchName(e.pitch) : e?.kind;
  };

  it("ties a second half over into an empty downbeat as it is entered", () => {
    const s = run(initialState(four("r _ | _ _ | _ _ | _")), {
      type: "set-pitch",
      ref: ref("cpt1b"),
      pitch: parsePitch("A4"),
    });
    expect(p(s.score, "cpt2a")).toBe("A4");
    expect(tied(s.score, "cpt1b")).toBe(true);
    expect(checkInvariants(s.score)).toEqual([]);
    // undone as one step
    expect(p(run(s, { type: "undo" }).score, "cpt2a")).toBe("slot");
  });

  it("ties a second half over into a downbeat already written with the same pitch", () => {
    // the student wrote the downbeat first (reliability pass): the line is the one with the tie
    let s = initialState(four("r _ | G4 _ | _ _ | _"));
    s = run(s, { type: "set-pitch", ref: ref("cpt1b"), pitch: parsePitch("G4") });
    expect([p(s.score, "cpt1b"), p(s.score, "cpt2a"), tied(s.score, "cpt1b")]).toEqual([
      "G4",
      "G4",
      true,
    ]);
    // another pitch leaves the downbeat struck
    s = initialState(four("r _ | G4 _ | _ _ | _"));
    s = run(s, { type: "set-pitch", ref: ref("cpt1b"), pitch: parsePitch("A4") });
    expect([p(s.score, "cpt2a"), tied(s.score, "cpt1b")]).toEqual(["G4", false]);
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("carries the tie when a tied note changes, and breaks it when the held note changes", () => {
    let s = initialState(four("r A4 | ~ G4 | ~ F4 | _"));
    s = run(s, { type: "select", ref: ref("cpt1b") }, { type: "step", delta: 1 });
    expect([p(s.score, "cpt1b"), p(s.score, "cpt2a"), tied(s.score, "cpt1b")]).toEqual([
      "B4",
      "B4",
      true,
    ]);
    s = run(s, { type: "select", ref: ref("cpt3a") }, { type: "letter", step: "E" });
    expect(tied(s.score, "cpt2b")).toBe(false);
    expect(p(s.score, "cpt2b")).toBe("G4");
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("toggles a tie from either side of the bar line", () => {
    let s = initialState(four("r A4 | ~ G4 | ~ F4 | _"));
    s = run(s, { type: "select", ref: ref("cpt2a") }, { type: "toggle-tie" });
    expect(tied(s.score, "cpt1b")).toBe(false);
    expect(p(s.score, "cpt2a")).toBe("A4");
    s = run(s, { type: "select", ref: ref("cpt1b") }, { type: "toggle-tie" });
    expect(tied(s.score, "cpt1b")).toBe(true);
    s = run(s, { type: "select", ref: ref("cpt2a") }, { type: "clear" });
    expect(tied(s.score, "cpt1b")).toBe(false);
    expect(p(s.score, "cpt2a")).toBe("slot");
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("refuses a tie outside fourth species", () => {
    const s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), { type: "toggle-tie" });
    expect(s.notice).toMatch(/fourth and fifth species/);
  });
});

describe("fifth species editing", () => {
  const five = (cptLine: string) => {
    const s = fifthFixtureToScore({
      id: "t",
      description: "",
      final: "D",
      cfPosition: "lower",
      cf: "D4 F4 E4 D4",
      cpt: cptLine,
    });
    if (!s) throw new Error("not held");
    return s;
  };
  const ref = (id: string): NoteRef => ({ voiceId: "cpt", eventId: id });
  const shape = (s: Score) =>
    s.voices[0]?.events
      .map((e) => {
        const x = e.kind === "note" ? pitchName(e.pitch) : e.kind === "rest" ? "r" : "_";
        const d = ({ 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" } as Record<number, string>)[
          (e.duration.n * 8) / e.duration.d
        ];
        return `${x}/${d}${e.kind === "note" && e.tieToNext ? "~" : ""}`;
      })
      .join(" ");

  it("splits a half into quarters and fills the gap with an empty slot", () => {
    let s = initialState(five("r/2 A4/2 | _/2 _/2 | _/2 _/2 | _/1"));
    s = run(s, { type: "select", ref: ref("cpt2p0") }, { type: "set-duration", eighths: 2 });
    expect(s.notice).toBeNull();
    expect(shape(s.score)).toBe("r/2 A4/2 _/4 _/4 _/2 _/2 _/2 _/1");
    expect(checkInvariants(s.score)).toEqual([]);
    s = run(s, { type: "move-selection", delta: 1 }, { type: "set-duration", eighths: 1 });
    expect(shape(s.score)).toBe("r/2 A4/2 _/4 _/8 _/8 _/2 _/2 _/2 _/1");
    // undone one step at a time
    s = run(s, { type: "undo" }, { type: "undo" });
    expect(shape(s.score)).toBe("r/2 A4/2 _/2 _/2 _/2 _/2 _/1");
  });

  it("lengthens a note over the ones it now covers, keeping the note", () => {
    let s = initialState(five("r/2 A4/2 | B4/4 C5/4 D5/2 | _/2 _/2 | _/1"));
    s = run(s, { type: "select", ref: ref("cpt2p0") }, { type: "set-duration", eighths: 6 });
    expect(shape(s.score)).toBe("r/2 A4/2 B4/2. _/4 _/2 _/2 _/1");
    s = run(s, { type: "set-duration", eighths: 8 });
    expect(shape(s.score)).toBe("r/2 A4/2 B4/1 _/2 _/2 _/1");
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("refuses a value that would cross the bar line", () => {
    let s = initialState(five("r/2 A4/2 | _/2 _/2 | _/2 _/2 | _/1"));
    s = run(s, { type: "select", ref: ref("cpt2p4") }, { type: "set-duration", eighths: 6 });
    expect(s.notice).toMatch(/cross the bar line/);
    expect(shape(s.score)).toBe("r/2 A4/2 _/2 _/2 _/2 _/2 _/1");
  });

  it("ties a half over into a quarter, and drops the tie when the next note goes", () => {
    let s = initialState(five("r/2 A4/2 | _/2 _/2 | _/2 _/2 | _/1"));
    s = run(s, { type: "select", ref: ref("cpt2p0") }, { type: "set-duration", eighths: 2 });
    s = run(s, { type: "select", ref: ref("cpt1p4") }, { type: "toggle-tie" });
    expect(shape(s.score)).toBe("r/2 A4/2~ A4/4 _/4 _/2 _/2 _/2 _/1");
    // entering a pitch does not tie on its own in fifth species
    s = run(s, { type: "select", ref: ref("cpt2p4") }, { type: "letter", step: "F" });
    expect(shape(s.score)).toBe("r/2 A4/2~ A4/4 _/4 F4/2 _/2 _/2 _/1");
    // changing the tied note carries the tie along
    s = run(s, { type: "select", ref: ref("cpt1p4") }, { type: "step", delta: 1 });
    expect(shape(s.score)).toBe("r/2 B4/2~ B4/4 _/4 F4/2 _/2 _/2 _/1");
    // a shorter tied note keeps its tie; a longer one that covers its partner loses it
    s = run(s, { type: "select", ref: ref("cpt2p0") }, { type: "set-duration", eighths: 4 });
    expect(shape(s.score)).toBe("r/2 B4/2~ B4/2 F4/2 _/2 _/2 _/1");
    expect(checkInvariants(s.score)).toEqual([]);
  });

  it("makes the opening of bar 1 a rest, and nothing else", () => {
    let s = initialState(five("A4/2 B4/2 | _/2 _/2 | _/2 _/2 | _/1"));
    s = run(s, { type: "select", ref: ref("cpt1p0") }, { type: "toggle-rest" });
    expect(shape(s.score)).toBe("r/2 B4/2 _/2 _/2 _/2 _/2 _/1");
    s = run(s, { type: "select", ref: ref("cpt2p0") }, { type: "toggle-rest" });
    expect(s.notice).toMatch(/start of the first bar/);
  });

  it("changes values only in fifth species", () => {
    const s = run(initialState(score("D5 _ _ _ _ _ _ _ _ _")), {
      type: "set-duration",
      eighths: 4,
    });
    expect(s.notice).toMatch(/fifth species/);
  });
});
