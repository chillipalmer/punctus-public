/// <reference lib="webworker" />
/** The solver's Web Worker: searches run here so the editor never freezes (architecture.md §5). */
import type { Reply, Request } from "./protocol";
import { runJob } from "./run";

self.onmessage = (e: MessageEvent<Request>) => {
  const { id, job } = e.data;
  let reply: Reply;
  try {
    reply = { id, ok: true, result: runJob(job) };
  } catch (err) {
    reply = { id, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  self.postMessage(reply);
};
