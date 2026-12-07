/**
 * Opening the app: the store, the settings, a class link if the address carries one, and the
 * exercise that was open last time (AC7).
 */
import { readClassHash } from "../persistence/classLink";
import type { ClassSettings, Settings, WorkRecord } from "../persistence/records";
import { openStore, type Store } from "../persistence/store";

export interface Boot {
  store: Store;
  settings: Settings;
  work: WorkRecord | null;
  /** Set when this visit came from a class link. */
  joined: ClassSettings | null;
  /** What a restore from a backup did, shown once after the reload that follows it. */
  restoredNote: string | null;
}

const NOTE_KEY = "punctus-import-note";

function takeNote(): string | null {
  try {
    const n = sessionStorage.getItem(NOTE_KEY);
    sessionStorage.removeItem(NOTE_KEY);
    return n;
  } catch {
    return null; // session storage refused: the restore is done, only the note is lost
  }
}

export async function startup(): Promise<Boot> {
  const store = await openStore();
  let settings = await store.getSettings();
  const joined = readClassHash(location.hash);
  if (joined) {
    settings = { ...settings, class: joined };
    await store.putSettings(settings);
    history.replaceState(null, "", location.pathname + location.search);
  }
  const key = await store.getCurrent();
  const work = key ? await store.getWork(key) : null;
  return { store, settings, work, joined, restoredNote: takeNote() };
}
