import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbAlter, arbVocalPitch } from "../../tests/support/arbitraries";
import { parsePitch, pitchName } from "../music/pitch";
import { rat } from "../music/rational";
import { barOf, slices } from "../music/timeline";
import { fixtureToScore, fitRegister, type FirstSpeciesFixture } from "./fixtureLoader";
import { checkInvariants } from "./invariants";
import { apply, commit, emptyHistory, redo, undo, type History, type Op } from "./operations";
import { deserialise, migrate, serialise } from "./serialise";
import type { NoteRef, Score } from "./types";

const fixtures = (
  JSON.parse(readFileSync("fixtures/first-species.json", "utf8")) as {
    fixtures: FirstSpeciesFixture[];
  }
).fixtures;

const exercise = (cpt = "A4 _ C5 D5"): Score =>
  fixtureToScore({
    id: "t",
    description: "test",
    final: "D",
    cfPosition: "lower",
    cf: "D4 F4 E4 D4",
    cpt,
  });
const cpt = (n: number): NoteRef => ({ voiceId: "cpt", eventId: `cpt${n}` });
const cf = (n: number): NoteRef => ({ voiceId: "cf", eventId: `cf${n}` });
const eventAt = (s: Score, r: NoteRef) =>
  s.voices.find((v) => v.id === r.voiceId)?.events.find((e) => e.id === r.eventId);

describe("fixture loader", () => {
  it.each(fixtures.map((f) => [f.id, f] as const))(
    "%s loads and passes every invariant",
    (_id, f) => {
      const s = fixtureToScore(f);
      expect(checkInvariants(s)).toEqual([]);
      const n = f.cf.split(" ").length;
      expect(slices(s)).toHaveLength(n);
      expect(barOf(rat(n - 1), s.metre)).toBe(n);
      const below = s.voices[1]!;
      expect(below.role === "cantus").toBe(f.cfPosition === "lower");
      expect(s.context?.fragment).toBe(f.fragment ?? false);
    },
  );

  it("locks the cantus and turns _ into slots", () => {
    const s = exercise();
    expect(s.voices.map((v) => v.id)).toEqual(["cpt", "cf"]);
    expect(eventAt(s, cf(1))?.locked).toBe(true);
    expect(eventAt(s, cpt(2))?.kind).toBe("slot");
  });

  it("chooses Jeppesen's register when every note fits it", () => {
    expect(fitRegister(["D4", "A5"].map(parsePitch)).register).toBe("soprano");
    expect(fitRegister(["G2", "C4"].map(parsePitch))).toMatchObject({
      register: "bass",
      clef: "bass",
    });
    expect(fitRegister(["C2", "C6"].map(parsePitch)).register).toBe("custom");
  });
});

describe("invariants", () => {
  it("catches gaps, unequal lengths, bad ties, duplicate ids and a gappy cantus", () => {
    const s = exercise("A4 B4 C5 D5");
    const [up, low] = s.voices as [Score["voices"][0], Score["voices"][0]];
    const codes = (x: Score) => checkInvariants(x).map((v) => v.code);
    expect(codes({ ...s, voices: [{ ...up, events: up.events.slice(0, 3) }, low] })).toContain(
      "length",
    );
    expect(
      codes({ ...s, voices: [{ ...up, events: [up.events[0]!, ...up.events.slice(2)] }, low] }),
    ).toContain("order");
    const tied = up.events.map((e, i) =>
      i === 0 && e.kind === "note" ? { ...e, tieToNext: true } : e,
    );
    expect(codes({ ...s, voices: [{ ...up, events: tied }, low] })).toContain("tie");
    const dup = up.events.map((e, i) => (i === 1 ? { ...e, id: "cpt1" } : e));
    expect(codes({ ...s, voices: [{ ...up, events: dup }, low] })).toContain("duplicate-id");
    const gappy = low.events.map((e, i) => (i === 1 ? { ...e, kind: "slot" as const } : e));
    expect(codes({ ...s, voices: [up, { ...low, events: gappy }] })).toContain("cantus-gap");
    const bad = up.events.map((e, i) => (i === 0 ? { ...e, duration: { n: 2, d: 2 } } : e));
    expect(codes({ ...s, voices: [{ ...up, events: bad }, low] })).toContain("duration");
  });

  it("refuses spellings that contradict their sound (B#3 against Cb4)", () => {
    const s = exercise("A4 B4 C5 D5");
    expect(apply(s, { type: "setPitch", ref: cpt(1), pitch: parsePitch("B#3") }).ok).toBe(true); // fine against D4
    const withCb = apply(
      s,
      { type: "setPitch", ref: cf(1), pitch: parsePitch("Cb4") },
      { setup: true },
    );
    expect(withCb.ok).toBe(true);
    if (!withCb.ok) return;
    const clash = apply(withCb.score, { type: "setPitch", ref: cpt(1), pitch: parsePitch("B#3") });
    expect(clash.ok).toBe(false);
    expect(!clash.ok && clash.rejection.reason).toBe("invariant");
  });
});

describe("operations", () => {
  it("fills a slot, keeps the id, and undoes to the original", () => {
    const s = exercise();
    const r = apply(s, { type: "setPitch", ref: cpt(2), pitch: parsePitch("B4") });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const e = eventAt(r.score, cpt(2));
    expect(e?.kind === "note" && pitchName(e.pitch)).toBe("B4");
    expect(e?.id).toBe("cpt2");
    const back = apply(r.score, r.inverse);
    expect(back.ok && back.score).toEqual(s);
  });

  it("rejects edits to the locked cantus, except during setup", () => {
    const s = exercise();
    const r = apply(s, { type: "setPitch", ref: cf(1), pitch: parsePitch("E4") });
    expect(!r.ok && r.rejection.reason).toBe("locked");
    expect(apply(s, { type: "restore", ref: cf(1), event: eventAt(s, cpt(1))! }).ok).toBe(false);
    expect(
      apply(s, { type: "setPitch", ref: cf(1), pitch: parsePitch("E4") }, { setup: true }).ok,
    ).toBe(true);
  });

  it("rejects explicitly rather than doing nothing", () => {
    const s = exercise();
    expect(apply(s, { type: "clear", ref: { voiceId: "cpt", eventId: "nope" } })).toMatchObject({
      ok: false,
      rejection: { reason: "not-found" },
    });
    expect(apply(s, { type: "setAlter", ref: cpt(2), alter: 1 })).toMatchObject({
      ok: false,
      rejection: { reason: "not-a-note" },
    });
    expect(apply(s, { type: "toggleTie", ref: cpt(1) })).toMatchObject({
      ok: false,
      rejection: { reason: "invariant" },
    });
  });

  it("clears to a slot in an exercise and to a rest in studio work", () => {
    const s = exercise();
    const a = apply(s, { type: "clear", ref: cpt(1) });
    expect(a.ok && eventAt(a.score, cpt(1))?.kind).toBe("slot");
    const studio: Score = { ...s };
    delete studio.context;
    const b = apply(studio, { type: "clear", ref: cpt(1) });
    expect(b.ok && eventAt(b.score, cpt(1))?.kind).toBe("rest");
  });

  it("respells C#5 as Db5 and steps diatonically", () => {
    const s = exercise("C#5 _ C5 D5");
    const r = apply(s, { type: "respell", ref: cpt(1) });
    const e = r.ok ? eventAt(r.score, cpt(1)) : undefined;
    expect(e?.kind === "note" && pitchName(e.pitch)).toBe("Db5");
    const t = apply(s, { type: "stepBy", ref: cpt(4), steps: -1 });
    const f = t.ok ? eventAt(t.score, cpt(4)) : undefined;
    expect(f?.kind === "note" && pitchName(f.pitch)).toBe("C5");
  });

  it("keeps undo and redo in step", () => {
    let s = exercise();
    let h: History = emptyHistory;
    for (const op of [
      { type: "setPitch", ref: cpt(2), pitch: parsePitch("B4") },
      { type: "setAlter", ref: cpt(2), alter: -1 },
    ] as Op[]) {
      const c = commit(s, h, op);
      if ("reason" in c) throw new Error(c.reason);
      ({ score: s, history: h } = c);
    }
    const edited = s;
    const u1 = undo(s, h)!;
    const u2 = undo(u1.score, u1.history)!;
    expect(u2.score).toEqual(exercise());
    expect(undo(u2.score, u2.history)).toBeNull();
    const r1 = redo(u2.score, u2.history)!;
    const r2 = redo(r1.score, r1.history)!;
    expect(r2.score).toEqual(edited);
    expect(redo(r2.score, r2.history)).toBeNull();
  });
});

describe("operation properties", () => {
  const editable = [1, 2, 3, 4].map(cpt);
  const arbRef = fc.constantFrom(...editable, cf(1), cf(3), { voiceId: "cpt", eventId: "ghost" });
  const arbOp: fc.Arbitrary<Op> = fc.oneof(
    fc.record({ type: fc.constant("setPitch" as const), ref: arbRef, pitch: arbVocalPitch }),
    fc.record({ type: fc.constant("setAlter" as const), ref: arbRef, alter: arbAlter }),
    fc.record({ type: fc.constant("respell" as const), ref: arbRef }),
    fc.record({
      type: fc.constant("stepBy" as const),
      ref: arbRef,
      steps: fc.integer({ min: -3, max: 3 }),
    }),
    fc.record({ type: fc.constant("clear" as const), ref: arbRef }),
    fc.record({ type: fc.constant("toggleTie" as const), ref: arbRef }),
  );

  it("an operation followed by its inverse is the identity", () => {
    fc.assert(
      fc.property(fc.array(arbOp, { maxLength: 12 }), arbOp, (prefix, op) => {
        let s = exercise();
        for (const p of prefix) {
          const r = apply(s, p);
          if (r.ok) s = r.score;
        }
        const r = apply(s, op);
        if (!r.ok) return;
        const back = apply(r.score, r.inverse, { setup: true });
        expect(back.ok && back.score).toEqual(s);
      }),
      { numRuns: 500 },
    );
  });

  it("invariants hold and the cantus is untouched after any sequence of operations", () => {
    const start = exercise();
    fc.assert(
      fc.property(fc.array(arbOp, { maxLength: 30 }), (ops) => {
        let s = start;
        let h: History = emptyHistory;
        for (const op of ops) {
          const c = commit(s, h, op);
          if (!("reason" in c)) ({ score: s, history: h } = c);
        }
        expect(checkInvariants(s)).toEqual([]);
        expect(s.voices.find((v) => v.id === "cf")).toEqual(
          start.voices.find((v) => v.id === "cf"),
        );
        // undoing everything returns to the start
        for (let u = undo(s, h); u; u = undo(u.score, u.history)) s = u.score;
        expect(s).toEqual(start);
      }),
      { numRuns: 300 },
    );
  });
});

describe("serialisation", () => {
  it("round-trips every fixture score through JSON", () => {
    for (const f of fixtures) {
      const s = fixtureToScore(f);
      const r = deserialise(serialise(s));
      expect(r.ok && r.score).toEqual(s);
    }
  });

  it("refuses broken JSON, unknown versions, bad shapes and broken invariants", () => {
    const s = exercise();
    expect(deserialise("{")).toMatchObject({ ok: false, error: { kind: "json" } });
    expect(deserialise(JSON.stringify({ ...s, schemaVersion: 99 }))).toMatchObject({
      ok: false,
      error: { kind: "version" },
    });
    const badPitch = JSON.parse(serialise(s));
    badPitch.voices[0].events[0].pitch.step = "H";
    expect(deserialise(JSON.stringify(badPitch))).toMatchObject({
      ok: false,
      error: { kind: "shape", path: "voices[0].events[0].pitch" },
    });
    const gap = JSON.parse(serialise(s));
    gap.voices[0].events.splice(1, 1);
    expect(deserialise(JSON.stringify(gap))).toMatchObject({
      ok: false,
      error: { kind: "invariant" },
    });
  });

  it("runs migrations in order up to the current version", () => {
    const seen: number[] = [];
    const migrations = {
      1: (r: Record<string, unknown>) => (seen.push(1), { ...r, a: 1 }),
      2: (r: Record<string, unknown>) => (seen.push(2), { ...r, b: (r.a as number) + 1 }),
    };
    expect(migrate({ schemaVersion: 1 }, migrations, 3)).toEqual({ schemaVersion: 3, a: 1, b: 2 });
    expect(seen).toEqual([1, 2]);
    expect(() => migrate({ schemaVersion: 1 }, {}, 2)).toThrow(/No migration/);
  });
});
