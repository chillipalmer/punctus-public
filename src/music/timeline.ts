/**
 * Derived views (data model §5): the sounding timeline, slices and bars. Never stored.
 */
import type { EventId, Metre, MusicEvent, Score, Voice, VoiceId } from "../model/types";
import { midi, type Pitch } from "./pitch";
import { add, cmp, div, eq, lt, mul, rat, sub, ZERO, type Rational } from "./rational";

/** One continuous sound: a note plus any notes tied onto it (D5). */
export interface SoundingNote {
  readonly pitch: Pitch;
  readonly start: Rational;
  readonly end: Rational;
  /** Events that make up the sound, in order; the first is the attack. */
  readonly events: readonly EventId[];
}

/** A rest or slot span, kept so slices can tell "silent" from "not yet written". */
export interface Gap {
  readonly kind: "rest" | "slot";
  readonly start: Rational;
  readonly end: Rational;
  readonly event: EventId;
}

export type Segment = ({ kind: "note" } & SoundingNote) | Gap;

const endOf = (e: MusicEvent): Rational => add(e.onset, e.duration);

/** Merges ties into sounding notes. A repeated pitch without a tie starts a new sound. */
export function soundingTimeline(voice: Voice): Segment[] {
  const out: Segment[] = [];
  let open: { pitch: Pitch; start: Rational; end: Rational; events: EventId[] } | null = null;
  for (const e of voice.events) {
    if (e.kind === "note") {
      if (open && midi(open.pitch) === midi(e.pitch)) {
        open.end = endOf(e);
        open.events.push(e.id);
      } else {
        if (open) out.push({ kind: "note", ...open });
        open = { pitch: e.pitch, start: e.onset, end: endOf(e), events: [e.id] };
      }
      if (!e.tieToNext) {
        out.push({ kind: "note", ...open });
        open = null;
      }
    } else {
      if (open) out.push({ kind: "note", ...open });
      open = null;
      out.push({ kind: e.kind, start: e.onset, end: endOf(e), event: e.id });
    }
  }
  if (open) out.push({ kind: "note", ...open });
  return out;
}

export type SliceContent =
  | { kind: "note"; pitch: Pitch; attack: boolean; note: SoundingNote }
  | { kind: "rest" | "slot"; event: EventId };

/** A maximal span in which no voice starts or stops a sound (data model §5.3). */
export interface Slice {
  readonly start: Rational;
  readonly end: Rational;
  readonly voices: ReadonlyMap<VoiceId, SliceContent>;
}

/** Slices over the whole score. Assumes the invariants hold (contiguous voices of equal length). */
export function slices(score: Score): Slice[] {
  const timelines = score.voices.map((v) => [v.id, soundingTimeline(v)] as const);
  const cuts: Rational[] = [];
  for (const [, segs] of timelines) for (const s of segs) cuts.push(s.start, s.end);
  cuts.sort(cmp);
  const bounds = cuts.filter((c, i) => i === 0 || !eq(c, cuts[i - 1] as Rational));
  const cursor = timelines.map(() => 0);
  const result: Slice[] = [];
  for (let i = 0; i + 1 < bounds.length; i++) {
    const start = bounds[i] as Rational;
    const end = bounds[i + 1] as Rational;
    const voices = new Map<VoiceId, SliceContent>();
    timelines.forEach(([id, segs], vi) => {
      let k = cursor[vi] as number;
      while (k < segs.length && !lt(start, (segs[k] as Segment).end)) k++;
      cursor[vi] = k;
      const seg = segs[k];
      if (!seg || lt(start, seg.start)) return;
      voices.set(
        id,
        seg.kind === "note"
          ? { kind: "note", pitch: seg.pitch, attack: eq(seg.start, start), note: seg }
          : { kind: seg.kind, event: seg.event },
      );
    });
    result.push({ start, end, voices });
  }
  return result;
}

/** Length of a bar in whole notes: 4/2 is 4 × 1/2 = 2. */
export const barLength = (m: Metre): Rational => mul(rat(m.beats), m.beatUnit);

/** 1-based bar number of an onset, with an optional pickup bar numbered 0. */
export function barOf(onset: Rational, m: Metre): number {
  const pickup = m.pickup ?? ZERO;
  if (lt(onset, pickup)) return 0;
  const q = div(sub(onset, pickup), barLength(m));
  return Math.floor(q.n / q.d) + 1;
}

/** Total length of a voice (the end of its last event). */
export const voiceLength = (v: Voice): Rational => {
  const last = v.events[v.events.length - 1];
  return last ? endOf(last) : ZERO;
};
