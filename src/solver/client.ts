/**
 * The app's side of the solver worker. Each kind of job has its own worker, and a new job of the
 * same kind cancels the one in flight by ending its worker: a search never has to check a flag,
 * and a stale answer can never arrive (exercise-generation.md §2.4, cancellation).
 */
import type { Job, JobResult, Reply } from "./protocol";

type Kind = Job["kind"];
type ResultOf<K extends Kind> = Extract<JobResult, { kind: K }>;

export class Cancelled extends Error {
  constructor() {
    super("cancelled");
  }
}

interface Slot {
  worker: Worker;
  pending: { id: number; resolve: (r: JobResult) => void; reject: (e: Error) => void } | null;
}

let nextId = 1;
let workersWork = typeof Worker !== "undefined";
const slots = new Map<Kind, Slot>();

function spawn(): Worker {
  return new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
}

function slotFor(kind: Kind): Slot {
  let slot = slots.get(kind);
  if (!slot) {
    const worker = spawn();
    const s: Slot = { worker, pending: null };
    worker.onmessage = (e: MessageEvent<Reply>) => {
      const p = s.pending;
      if (!p || p.id !== e.data.id) return;
      s.pending = null;
      if (e.data.ok) p.resolve(e.data.result);
      else p.reject(new Error(e.data.error));
    };
    slot = s;
    slots.set(kind, slot);
  }
  return slot;
}

/** Cancels the job of this kind in flight, if any. */
export function cancel(kind: Kind): void {
  const slot = slots.get(kind);
  if (!slot?.pending) return;
  slot.worker.terminate();
  slot.pending.reject(new Cancelled());
  slots.delete(kind);
}

/** Runs a job in its worker, cancelling any earlier job of the same kind. */
export async function run<K extends Kind>(job: Extract<Job, { kind: K }>): Promise<ResultOf<K>> {
  const inThread = async () => {
    const { runJob } = await import("./run");
    return runJob(job) as ResultOf<K>;
  };
  if (!workersWork) return inThread();
  cancel(job.kind);
  let slot: Slot;
  try {
    slot = slotFor(job.kind);
  } catch {
    // some embedded pages forbid workers: search on the main thread instead
    workersWork = false;
    return inThread();
  }
  const id = nextId++;
  return new Promise<ResultOf<K>>((resolve, reject) => {
    slot.pending = { id, resolve: (r) => resolve(r as ResultOf<K>), reject };
    slot.worker.onerror = () => {
      if (slot.pending?.id !== id) return;
      slot.pending = null;
      slots.delete(job.kind);
      workersWork = false;
      inThread().then(resolve, reject);
    };
    slot.worker.postMessage({ id, job });
  });
}
