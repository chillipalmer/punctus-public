/**
 * The repositories (architecture §7; data model §8). One interface, two implementations:
 * IndexedDB in the browser, and memory for tests or when storage is unavailable (private
 * windows can refuse IndexedDB; Punctus then works as before, without saving).
 */
import {
  readAttempt,
  readSettings,
  readWork,
  migrateRecord,
  type AttemptRecord,
  type Settings,
  type SubmissionRecord,
  type WorkRecord,
} from "./records";

export interface Store {
  /** False when nothing will survive a reload (the memory fallback). */
  readonly durable: boolean;
  getSettings(): Promise<Settings>;
  putSettings(s: Settings): Promise<void>;
  getWork(key: string): Promise<WorkRecord | null>;
  putWork(w: WorkRecord): Promise<void>;
  deleteWork(key: string): Promise<void>;
  listWork(): Promise<WorkRecord[]>;
  /** The exercise open when the app was last used. */
  getCurrent(): Promise<string | null>;
  setCurrent(key: string): Promise<void>;
  addSubmission(s: SubmissionRecord): Promise<void>;
  listSubmissions(): Promise<SubmissionRecord[]>;
  /** Keeps an attempt that is being replaced by a fresh start. */
  archive(a: AttemptRecord): Promise<void>;
  listAttempts(): Promise<AttemptRecord[]>;
}

const readSubmission = (raw: unknown): SubmissionRecord | null => {
  const r = migrateRecord(raw);
  return r && typeof r.key === "string" ? (r as unknown as SubmissionRecord) : null;
};

export class MemoryStore implements Store {
  readonly durable = false;
  private settings: unknown = null;
  private work = new Map<string, WorkRecord>();
  private current: string | null = null;
  private submissions: SubmissionRecord[] = [];
  private attempts: AttemptRecord[] = [];

  getSettings() {
    return Promise.resolve(readSettings(this.settings));
  }
  putSettings(s: Settings) {
    this.settings = structuredClone(s);
    return Promise.resolve();
  }
  getWork(key: string) {
    const w = this.work.get(key);
    return Promise.resolve(w ? readWork(structuredClone(w)) : null);
  }
  putWork(w: WorkRecord) {
    this.work.set(w.key, structuredClone(w));
    return Promise.resolve();
  }
  deleteWork(key: string) {
    this.work.delete(key);
    return Promise.resolve();
  }
  listWork() {
    return Promise.resolve(
      [...this.work.values()].flatMap((w) => readWork(structuredClone(w)) ?? []),
    );
  }
  getCurrent() {
    return Promise.resolve(this.current);
  }
  setCurrent(key: string) {
    this.current = key;
    return Promise.resolve();
  }
  addSubmission(s: SubmissionRecord) {
    this.submissions.push({ ...structuredClone(s), id: this.submissions.length + 1 });
    return Promise.resolve();
  }
  listSubmissions() {
    return Promise.resolve(structuredClone(this.submissions));
  }
  archive(a: AttemptRecord) {
    this.attempts.push({ ...structuredClone(a), id: this.attempts.length + 1 });
    return Promise.resolve();
  }
  listAttempts() {
    return Promise.resolve(this.attempts.flatMap((a) => readAttempt(structuredClone(a)) ?? []));
  }
}

export const DB_NAME = "punctus";
/** The IndexedDB version: bump it, and add to `upgrade`, when a store or index is added. */
export const DB_VERSION = 2;

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error("IndexedDB request failed"));
  });

function upgrade(db: IDBDatabase, from: number) {
  if (from < 1) {
    db.createObjectStore("settings");
    db.createObjectStore("work", { keyPath: "key" });
    db.createObjectStore("meta");
    db.createObjectStore("submissions", { keyPath: "id", autoIncrement: true });
  }
  if (from < 2) {
    // every earlier attempt at an exercise, kept when the student starts it again
    db.createObjectStore("attempts", { keyPath: "id", autoIncrement: true });
  }
}

export class IdbStore implements Store {
  readonly durable = true;
  private constructor(private db: IDBDatabase) {}

  static open(factory: IDBFactory = indexedDB, name = DB_NAME): Promise<IdbStore> {
    return new Promise((resolve, reject) => {
      const r = factory.open(name, DB_VERSION);
      r.onupgradeneeded = (e) => upgrade(r.result, e.oldVersion);
      r.onsuccess = () => resolve(new IdbStore(r.result));
      r.onerror = () => reject(r.error ?? new Error("Could not open IndexedDB"));
      r.onblocked = () => reject(new Error("IndexedDB is blocked by another tab"));
    });
  }

  close() {
    this.db.close();
  }

  private store(name: string, mode: IDBTransactionMode = "readonly") {
    return this.db.transaction(name, mode).objectStore(name);
  }

  async getSettings() {
    return readSettings(await request(this.store("settings").get("settings")));
  }
  async putSettings(s: Settings) {
    await request(this.store("settings", "readwrite").put(s, "settings"));
  }
  async getWork(key: string) {
    return readWork(await request(this.store("work").get(key)));
  }
  async putWork(w: WorkRecord) {
    await request(this.store("work", "readwrite").put(w));
  }
  async deleteWork(key: string) {
    await request(this.store("work", "readwrite").delete(key));
  }
  async listWork() {
    const all = await request(this.store("work").getAll());
    return all.flatMap((w) => readWork(w) ?? []);
  }
  async getCurrent() {
    const c = await request(this.store("meta").get("current"));
    return typeof c === "string" ? c : null;
  }
  async setCurrent(key: string) {
    await request(this.store("meta", "readwrite").put(key, "current"));
  }
  async addSubmission(s: SubmissionRecord) {
    const rest: SubmissionRecord = { ...s };
    delete rest.id;
    await request(this.store("submissions", "readwrite").add(rest));
  }
  async listSubmissions() {
    const all = await request(this.store("submissions").getAll());
    return all.flatMap((s) => readSubmission(s) ?? []);
  }
  async archive(a: AttemptRecord) {
    const rest: AttemptRecord = { ...a };
    delete rest.id;
    await request(this.store("attempts", "readwrite").add(rest));
  }
  async listAttempts() {
    const all = await request(this.store("attempts").getAll());
    return all.flatMap((a) => readAttempt(a) ?? []);
  }
}

/** IndexedDB if the browser allows it, else memory. */
export async function openStore(): Promise<Store> {
  try {
    if (typeof indexedDB === "undefined") return new MemoryStore();
    return await IdbStore.open();
  } catch {
    return new MemoryStore();
  }
}
