// M8: storage, migrations, class links and progress (mvp-plan M8; AC7).
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { Autosave } from "./autosave";
import { exportBackup, importBackup } from "./backup";
import type { Severity } from "../counterpoint/types";
import { deserialise, serialise } from "../model/serialise";
import { LIBRARY } from "../library/cantus";
import { counterpointExercise } from "../library/exercises";
import { classHash, readClassHash } from "./classLink";
import { progress } from "./progress";
import {
  DEFAULT_SETTINGS,
  migrateRecord,
  noteSeen,
  readSettings,
  RECORD_VERSION,
  type WorkRecord,
} from "./records";
import { IdbStore, MemoryStore, type Store } from "./store";

const score = counterpointExercise(LIBRARY[0] as (typeof LIBRARY)[number], "above");

const work = (key: string, extra: Partial<WorkRecord> = {}): WorkRecord => ({
  schemaVersion: RECORD_VERSION,
  key,
  kind: "above",
  source: "fux-d",
  title: score.title,
  score: serialise(score),
  answer: null,
  spotted: false,
  note: null,
  hints: 0,
  seen: {},
  seenIds: [],
  errors: {},
  startedAt: "2026-12-06T00:00:00.000Z",
  updatedAt: "2026-12-06T00:00:00.000Z",
  completedAt: null,
  ...extra,
});

const stores: [string, () => Promise<Store>][] = [
  ["memory", () => Promise.resolve(new MemoryStore())],
  ["IndexedDB", () => IdbStore.open(new IDBFactory())],
];

describe.each(stores)("the %s store", (_name, make) => {
  it("round-trips settings, work, the current exercise and submissions", async () => {
    const s = await make();
    expect(await s.getSettings()).toEqual(DEFAULT_SETTINGS);
    const settings = { ...DEFAULT_SETTINGS, mode: "traditional" as const, theme: "dark" as const };
    await s.putSettings(settings);
    expect(await s.getSettings()).toEqual(settings);

    expect(await s.getWork(score.id)).toBeNull();
    await s.putWork(work(score.id, { hints: 2 }));
    const back = await s.getWork(score.id);
    expect(back?.hints).toBe(2);
    const restored = deserialise(back?.score ?? "");
    expect(restored.ok && restored.score).toEqual(score);
    expect(await s.listWork()).toHaveLength(1);

    expect(await s.getCurrent()).toBeNull();
    await s.setCurrent(score.id);
    expect(await s.getCurrent()).toBe(score.id);

    await s.addSubmission({
      schemaVersion: RECORD_VERSION,
      key: score.id,
      at: "2026-12-06T01:00:00.000Z",
      correct: false,
      findings: { "CP1.PERFECT.PARALLEL": 1 },
      hints: 0,
    });
    expect((await s.listSubmissions()).map((x) => x.findings)).toEqual([
      { "CP1.PERFECT.PARALLEL": 1 },
    ]);

    await s.deleteWork(score.id);
    expect(await s.getWork(score.id)).toBeNull();

    expect(await s.listAttempts()).toEqual([]);
    await s.archive({ ...work(score.id, { hints: 1 }), archivedAt: "2026-12-06T02:00:00.000Z" });
    const [a] = await s.listAttempts();
    expect(a?.hints).toBe(1);
    expect(a?.archivedAt).toBe("2026-12-06T02:00:00.000Z");
  });
});

describe("IndexedDB", () => {
  it("keeps data across a close and reopen (AC7)", async () => {
    const factory = new IDBFactory();
    const a = await IdbStore.open(factory);
    await a.putWork(work("x"));
    await a.setCurrent("x");
    a.close();
    const b = await IdbStore.open(factory);
    expect(await b.getCurrent()).toBe("x");
    expect((await b.getWork("x"))?.key).toBe("x");
  });
});

describe("IndexedDB upgrade from the first version", () => {
  it("adds the attempts store and migrates the old records", async () => {
    const factory = new IDBFactory();
    // a database as the first release of M8 left it: version 1, records at schema 1
    await new Promise<void>((resolve, reject) => {
      const r = factory.open("punctus", 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        db.createObjectStore("settings");
        db.createObjectStore("work", { keyPath: "key" });
        db.createObjectStore("meta");
        db.createObjectStore("submissions", { keyPath: "id", autoIncrement: true });
        const old: Record<string, unknown> = {
          ...work("old", { seen: { X: 1 } }),
          schemaVersion: 1,
        };
        delete old.errors;
        r.transaction?.objectStore("work").put(old);
        r.transaction
          ?.objectStore("settings")
          .put({ ...DEFAULT_SETTINGS, schemaVersion: 1, theme: "dark" }, "settings");
      };
      r.onsuccess = () => {
        r.result.close();
        resolve();
      };
      r.onerror = () => reject(r.error ?? new Error("open failed"));
    });
    const s = await IdbStore.open(factory);
    const w = await s.getWork("old");
    expect(w?.errors).toEqual({});
    expect(w?.seen).toEqual({ X: 1 });
    expect(w?.schemaVersion).toBe(RECORD_VERSION);
    expect((await s.getSettings()).theme).toBe("dark");
    await s.archive({ ...work("old"), archivedAt: "2026-12-06T00:00:00.000Z" });
    expect(await s.listAttempts()).toHaveLength(1);
  });
});

describe("records", () => {
  it("migrate in order, and refuse a newer or damaged record", () => {
    const m = { 1: (r: Record<string, unknown>) => ({ ...r, b: 2 }) };
    expect(migrateRecord({ schemaVersion: 1, a: 1 }, m, 2)).toEqual({
      schemaVersion: 2,
      a: 1,
      b: 2,
    });
    expect(migrateRecord({ schemaVersion: 3 }, m, 2)).toBeNull();
    expect(migrateRecord({ schemaVersion: 1 }, {}, 2)).toBeNull();
    expect(migrateRecord("junk")).toBeNull();
  });

  it("fill unknown or missing settings with the defaults", () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(
      readSettings({
        schemaVersion: 1,
        profileId: "nonsense",
        theme: "purple",
        mode: "traditional",
      }),
    ).toEqual({ ...DEFAULT_SETTINGS, mode: "traditional" });
    expect(readSettings({ schemaVersion: 2, sound: "tone" }).sound).toBe("tone");
    expect(readSettings({ schemaVersion: 2, sound: "strings" }).sound).toBe("strings");
    // the old solo violin is now the strings; the default is the piano
    expect(readSettings({ schemaVersion: 2, sound: "violin" }).sound).toBe("strings");
    expect(readSettings({ schemaVersion: 2, sound: "kazoo" }).sound).toBe("piano");
  });

  it("count each finding once while it stays on screen, and skip info", () => {
    const f = (id: string, ruleId: string, severity: Severity = "error") => ({
      id,
      ruleId,
      severity,
    });
    let w = work("k");
    w = noteSeen(w, [f("A@1-2", "A"), f("B@3-3", "B", "info")]);
    w = noteSeen(w, [f("A@1-2", "A")]);
    w = noteSeen(w, [f("A@4-5", "A"), f("C@2-2", "C", "suggestion")]);
    expect(w.seen).toEqual({ A: 2, C: 1 });
    expect(w.errors).toEqual({ A: 2 });
  });
});

describe("class links", () => {
  it("carry the profile, mode and exercises, and reject anything else", () => {
    const c = {
      title: "Year 11 — Thursday",
      profileId: "fux-literal",
      mode: "traditional" as const,
      exercises: ["fux-d", "cf1"],
    };
    const h = classHash(c);
    expect(h).toMatch(/^#class=[A-Za-z0-9_-]+$/);
    expect(readClassHash(h)).toEqual(c);
    expect(readClassHash("#class=not-json")).toBeNull();
    expect(readClassHash("#other")).toBeNull();
    expect(readClassHash(classHash({ ...c, profileId: "no-such-profile" }))).toBeNull();
  });
});

describe("progress", () => {
  it("lists completed exercises, the rules met most, and hints used", () => {
    const p = progress([
      work("a", { completedAt: "2026-12-06T02:00:00Z", hints: 3, seen: { X: 2, Y: 1 } }),
      work("b", { seen: { Y: 4 } }),
      work("c", { completedAt: "2026-12-06T03:00:00Z", hints: 1 }),
    ]);
    expect(p.started).toBe(3);
    expect(p.completed.map((c) => c.key)).toEqual(["c", "a"]);
    expect(p.rules).toEqual([
      { ruleId: "Y", count: 5 },
      { ruleId: "X", count: 2 },
    ]);
    expect(p.hints).toBe(4);
  });

  it("knows each exercise's species, for the milestones; none for a cantus or a bad score", () => {
    const p = progress([
      work("a", { hints: 1 }),
      work("b", { kind: "cantus", hints: 1 }),
      work("c", { score: "not json", hints: 1 }),
    ]);
    const sp = Object.fromEntries(p.exercises.map((e) => [e.key, e.species]));
    expect(sp).toEqual({ a: 1, b: null, c: null });
  });
});

describe("history", () => {
  it("keeps every attempt at an exercise and what went wrong in it", () => {
    const p = progress(
      [
        work("a", {
          completedAt: "2026-12-06T05:00:00Z",
          errors: { X: 1 },
          updatedAt: "2026-12-06T05:00:00Z",
        }),
      ],
      [
        { ...work("a", { errors: { X: 2, Y: 1 }, hints: 2 }), archivedAt: "2026-12-06T03:00:00Z" },
        { ...work("b", { errors: { Z: 1 }, seen: { Z: 1 } }), archivedAt: "2026-12-06T04:00:00Z" },
      ],
      [
        {
          schemaVersion: RECORD_VERSION,
          key: "a",
          at: "x",
          correct: false,
          findings: {},
          hints: 0,
        },
        { schemaVersion: RECORD_VERSION, key: "a", at: "y", correct: true, findings: {}, hints: 0 },
      ],
    );
    expect(p.exercises.map((e) => e.key)).toEqual(["a", "b"]);
    const [a, b] = p.exercises;
    expect(a).toMatchObject({
      attempts: 2,
      completions: 1,
      done: true,
      hints: 2,
      submissions: 2,
      correctSubmissions: 1,
      errors: [
        { ruleId: "X", count: 3 },
        { ruleId: "Y", count: 1 },
      ],
    });
    expect(b).toMatchObject({ attempts: 1, completions: 0, done: false });
  });

  it("does not count an untouched exercise as an attempt", () => {
    expect(progress([work("blank")]).exercises).toEqual([]);
  });
});

describe("autosave", () => {
  it("writes the latest value once after a pause, and at once on flush", async () => {
    vi.useFakeTimers();
    const written: number[] = [];
    const a = new Autosave<number>(async (n) => {
      written.push(n);
    }, 300);
    a.schedule(1);
    a.schedule(2);
    vi.advanceTimersByTime(299);
    expect(written).toEqual([]);
    vi.advanceTimersByTime(1);
    await a.flush();
    expect(written).toEqual([2]);
    a.schedule(3);
    await a.flush();
    expect(written).toEqual([2, 3]);
    vi.useRealTimers();
  });
});

describe("backup", () => {
  it("moves everything to another device, and importing twice changes nothing", async () => {
    const a = new MemoryStore();
    await a.putSettings({ ...DEFAULT_SETTINGS, theme: "dark" });
    await a.putWork(work("x", { hints: 2, updatedAt: "2026-12-06T05:00:00.000Z" }));
    await a.archive({ ...work("x", { hints: 1 }), archivedAt: "2026-12-06T04:00:00.000Z" });
    await a.addSubmission({
      schemaVersion: RECORD_VERSION,
      key: "x",
      at: "2026-12-06T04:30:00.000Z",
      correct: false,
      findings: { R: 1 },
      hints: 1,
    });
    await a.setCurrent("x");
    const file = JSON.stringify(await exportBackup(a));

    const b = new MemoryStore();
    expect(await importBackup(b, file)).toEqual({
      ok: true,
      exercises: 1,
      attempts: 1,
      submissions: 1,
    });
    expect((await b.getWork("x"))?.hints).toBe(2);
    expect(await b.listAttempts()).toHaveLength(1);
    expect(await b.listSubmissions()).toHaveLength(1);
    expect((await b.getSettings()).theme).toBe("dark");
    expect(await b.getCurrent()).toBe("x");

    expect(await importBackup(b, file)).toEqual({
      ok: true,
      exercises: 0,
      attempts: 0,
      submissions: 0,
    });
    expect(await b.listAttempts()).toHaveLength(1);
  });

  it("keeps the newer work current and the older in the history", async () => {
    const a = new MemoryStore();
    await a.putWork(work("x", { hints: 3, updatedAt: "2026-12-06T09:00:00.000Z" }));
    const b = new MemoryStore();
    await b.putSettings({ ...DEFAULT_SETTINGS, theme: "light" });
    await b.putWork(
      work("x", {
        hints: 1,
        startedAt: "2026-12-05T00:00:00.000Z",
        updatedAt: "2026-12-05T01:00:00.000Z",
      }),
    );
    await importBackup(b, JSON.stringify(await exportBackup(a)));
    expect((await b.getWork("x"))?.hints).toBe(3);
    expect((await b.listAttempts()).map((x) => x.hints)).toEqual([1]);
    expect((await b.getSettings()).theme).toBe("light"); // this device's settings stay
  });

  it("refuses a file that is not a backup, or from a newer Punctus", async () => {
    const s = new MemoryStore();
    expect(await importBackup(s, "not json")).toMatchObject({ ok: false });
    expect(await importBackup(s, '{"format":"other"}')).toMatchObject({ ok: false });
    expect(
      await importBackup(s, JSON.stringify({ format: "punctus-backup", version: 99 })),
    ).toMatchObject({ ok: false, reason: expect.stringContaining("newer") });
  });
});
