/**
 * The app's side of the solver worker. Each kind of job has its own worker, and a new job of the
 * same kind cancels the one in flight by ending its worker: a search never has to check a flag,
 * and a stale answer can never arrive (exercise-generation.md §2.4, cancellation).
 */
import type { RankedSolution } from "../counterpoint/solutions";
import type { Score } from "../model/types";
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

/**
 * Other solutions, its searches spread over several workers (one per spare core, up to four).
 * The searches are independent and the result does not depend on how many run at once
 * (counterpoint/answers.test.ts), so this gives the same answers as one worker, sooner. A new
 * request cancels the one in flight by ending its workers.
 */
let seedWorkers: Worker[] = [];
let seedRun: { reject: (e: Error) => void } | null = null;

function cancelSeeds(): void {
  if (!seedRun) return;
  for (const w of seedWorkers) w.terminate();
  seedWorkers = [];
  seedRun.reject(new Cancelled());
  seedRun = null;
}

function ask(worker: Worker, job: Job): Promise<JobResult> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const done = () => {
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
    };
    const onMessage = (e: MessageEvent<Reply>) => {
      if (e.data.id !== id) return;
      done();
      if (e.data.ok) resolve(e.data.result);
      else reject(new Error(e.data.error));
    };
    const onError = () => {
      done();
      reject(new Error("The solver worker failed"));
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ id, job });
  });
}

export async function runSolutions(
  score: Score,
  count: number,
  tries?: number,
): Promise<RankedSolution[]> {
  const single = () =>
    run({ kind: "solutions", score, count, ...(tries ? { tries } : {}) }).then((r) => r.solutions);
  const cores = typeof navigator === "undefined" ? 1 : (navigator.hardwareConcurrency ?? 1);
  const width = Math.min(4, cores - 1);
  if (
    !workersWork ||
    width < 2 ||
    score.voices.length >= 3 ||
    (score.context?.keys?.length ?? 0) > 1
  )
    return single();
  cancelSeeds();
  cancel("solutions");
  let mine!: { reject: (e: Error) => void };
  const stopped = new Promise<never>((_, reject) => {
    mine = { reject };
  });
  stopped.catch(() => {}); // a cancelled request may not be awaiting yet
  seedRun = mine;
  try {
    while (seedWorkers.length < width) seedWorkers.push(spawn());
    const workers = seedWorkers.slice(0, width);
    const { solutionSearch } = await import("../counterpoint/solutions");
    const search = solutionSearch(score, { count, ...(tries ? { tries } : {}) }, width);
    let step = search.next();
    while (!step.done) {
      const jobs = step.value;
      const results = await Promise.race([
        stopped,
        Promise.all(
          jobs.map((job, k) => ask(workers[k] as Worker, { kind: "solution-seed", score, job })),
        ),
      ]);
      step = search.next(results.map((r) => (r.kind === "solution-seed" ? r.found : [])));
    }
    return step.value;
  } catch (err) {
    if (err instanceof Cancelled) throw err;
    // workers could not start or failed: one worker, or this thread, as before
    for (const w of seedWorkers) w.terminate();
    seedWorkers = [];
    return single();
  } finally {
    if (seedRun === mine) seedRun = null;
  }
}
