/**
 * The solver (exercise-generation.md §2): a depth-first search, left to right, judged by the
 * same analysis engine the student sees, so the solver and the checker cannot disagree. Every
 * search has a budget and ends in one of three honest outcomes (§2.4).
 *
 * It works on the counterpoint's "line": one entry per note position, in order. In first species
 * that is one per bar; in second species two per bar (one in a whole-note bar), and a rest is not
 * a position, so the solver never fills or removes the opening rest.
 */
import { syncTiming } from "../model/syncTiming";
import { midi, pitch, pitchName, STEPS, type Alter, type Pitch } from "../music/pitch";
import type { MusicEvent, Score, Voice } from "../model/types";
import { analyse } from "./analysis";
import { isTonal, tonalPrefixDead } from "./tonal/score";
import { floridParts, floridPrefixDead, isFlorid } from "./tonal/floridScore";
import { isSync, syncPrefixDead } from "./tonal/fourthScore";
import { resolveProfile, type ResolvedProfile } from "./profiles";
import type { Finding, Severity } from "./types";

export interface SolveRequest {
  score: Score;
  /**
   * Per line position (0-based): keep the counterpoint's current note. Positions kept as empty
   * slots are still solved. Default: locked notes are kept, everything else is solved.
   */
  keep?: readonly boolean[];
  /** Default: the counterpoint voice's range. */
  range?: { low: Pitch; high: Pitch };
  /** Solutions wanted (default 1). */
  limit?: number;
  /** Search nodes allowed (default 200,000). */
  maxNodes?: number;
  /** Called every few nodes; true stops the search with outcome "unknown". */
  shouldStop?: () => boolean;
  /** Varies the candidate order with this seed; omitted: nearest notes first, naturals first. */
  seed?: number;
  /**
   * Severities a solution may not have (default: errors). Adding "warning" and "suggestion"
   * asks for fully clean answers; the search then also prunes on those inside the prefix.
   */
  avoid?: readonly Severity[];
  /** Findings already in the score that the search may keep (by finding id). */
  ignore?: ReadonlySet<string>;
  profile?: ResolvedProfile;
  /**
   * "corrective": a solved note may be B-flat only where B-natural would form a tritone with an F
   * (against the cantus, or within the line's motion in one direction), as Fux uses it
   * (Fux/Mann p.54; Gauldin 16c p.19; open question Q11). For the answers shown to the student;
   * the dead-end check and repairs keep the default "any", so they never miss a completion.
   */
  flats?: "any" | "corrective";
}

export type SolveResult =
  | { outcome: "solved"; solutions: Pitch[][]; nodes: number; exhausted: boolean }
  | {
      outcome: "unsolvable";
      nodes: number;
      /** A line position no pitch can fill. */ emptyBar?: number;
    }
  | { outcome: "unknown"; nodes: number };

/** The counterpoint voice of a two-voice exercise (written, or spot the error), or -1. */
export function counterpointIndex(score: Score): number {
  const type = score.context?.type;
  if (!type || type === "compose-cantus" || score.voices.length !== 2) return -1;
  const id = score.context?.cantusVoiceId;
  return score.voices.findIndex((v) => (id ? v.id !== id : v.role !== "cantus"));
}

/** The counterpoint events that hold a line position: every event but a rest. */
export function lineEvents(score: Score): MusicEvent[] {
  const v = score.voices[counterpointIndex(score)];
  return v ? v.events.filter((e) => e.kind !== "rest") : [];
}

/** The counterpoint's pitches, one per line position (null for an empty slot). */
export function counterpointLine(score: Score): (Pitch | null)[] {
  return lineEvents(score).map((e) => (e.kind === "note" ? e.pitch : null));
}

/** The 0-based bar of each line position (the bar itself in first species). */
export function lineBars(score: Score): number[] {
  // a tonal 1:1 exercise reports findings by beat (rulebook-tonal.md T.METRE): each beat counts
  if (isTonal(score)) return lineEvents(score).map((_, i) => i);
  // tonal florid and syncopation: by the cantus beat each note falls in
  if (isFlorid(score) || isSync(score)) {
    const parts = floridParts(score);
    const beatOf = new Map<string, number>();
    parts?.events.forEach((b, i) => b.forEach((e) => beatOf.set(e.id, i)));
    return lineEvents(score).map((e) => beatOf.get(e.id) ?? 0);
  }
  return lineEvents(score).map((e) => Math.floor(e.onset.n / e.onset.d));
}

/**
 * A copy of the score with the counterpoint set to these pitches, one per line position (null:
 * an empty slot). Rests stay as they are.
 */
export function withLine(score: Score, line: readonly (Pitch | null)[]): Score {
  const ci = counterpointIndex(score);
  const v = score.voices[ci] as Voice;
  let k = 0;
  const events = v.events.map((e): MusicEvent => {
    if (e.kind === "rest") return e;
    const p = line[k++];
    const base = { id: e.id, onset: e.onset, duration: e.duration, locked: e.locked };
    return p ? { ...base, kind: "note", pitch: p, tieToNext: false } : { ...base, kind: "slot" };
  });
  // fourth species: a second half followed by the same pitch on the next downbeat is a tie,
  // since the species never strikes a note again (rulebook-fourth-species.md CP4.MEL.REPEAT)
  if (score.context?.species === 4) {
    const { onBeat, tieTarget } = syncTiming(score);
    events.forEach((e, i) => {
      const next = events[i + 1];
      if (
        e.kind === "note" &&
        next?.kind === "note" &&
        !onBeat(e) &&
        tieTarget(next) &&
        midi(next.pitch) === midi(e.pitch) &&
        next.pitch.step === e.pitch.step
      )
        events[i] = { ...e, tieToNext: true };
    });
  }
  // fifth species: a half on the third quarter held over into the next downbeat (T5.TIE) is
  // tied when the pitch is the same; a tie the score already has stays while the pitch does
  if (score.context?.species === 5)
    events.forEach((e, i) => {
      const next = events[i + 1];
      if (e.kind !== "note" || next?.kind !== "note") return;
      if (midi(next.pitch) !== midi(e.pitch) || next.pitch.step !== e.pitch.step) return;
      const old = v.events[i];
      if ((old?.kind === "note" && old.tieToNext) || tieable5(e, next))
        events[i] = { ...e, tieToNext: true };
    });
  const voices = score.voices.slice();
  voices[ci] = { ...v, events };
  return { ...score, voices };
}

const eighths = (r: { n: number; d: number }) => (r.n * 8) / r.d;
/** Fifth species: a half on the third quarter, then a half or quarter on the next downbeat. */
function tieable5(e: MusicEvent, next: MusicEvent): boolean {
  return (
    eighths(e.duration) === 4 &&
    eighths(e.onset) % 8 === 4 &&
    eighths(next.onset) % 8 === 0 &&
    (eighths(next.duration) === 4 || eighths(next.duration) === 2)
  );
}

const isF = (p: Pitch | null | undefined): p is Pitch => !!p && p.step === "F" && p.alter === 0;
const isBFlat = (p: Pitch | null | undefined): p is Pitch =>
  !!p && p.step === "B" && p.alter === -1;

/**
 * Is the B-flat at line position i a correction (Q11)? True when the cantus has a B-flat, when
 * the cantus note against it is F, or when B-natural there would make a tritone with an F in the
 * same motion in one direction (the notes before it while the line keeps its incoming
 * direction, and after it while it keeps its outgoing one). null: not decidable yet, because the
 * outgoing motion runs into notes not yet chosen.
 */
export function flatCorrective(
  line: readonly (Pitch | null)[],
  i: number,
  cantusAt: (i: number) => Pitch | null,
  cantusHasFlat: boolean,
): boolean | null {
  if (cantusHasFlat || isF(cantusAt(i))) return true;
  const b = midi(line[i] as Pitch) + 1;
  const tritone = (p: Pitch) => isF(p) && Math.abs(midi(p) - b) === 6;
  const dir = (a: Pitch, c: Pitch) => Math.sign(midi(c) - midi(a));
  // backward, while the incoming direction holds
  const prev = line[i - 1];
  if (prev) {
    const d = dir(prev, line[i] as Pitch);
    for (let k = i - 1; k >= 0; k--) {
      const p = line[k];
      if (!p) break;
      if (tritone(p)) return true;
      const q = line[k - 1];
      if (!q || dir(q, p) !== d || d === 0) break;
    }
  }
  // forward, while the outgoing direction holds
  const next = line[i + 1];
  if (next === undefined) return false;
  if (next === null) return null;
  const d = dir(line[i] as Pitch, next);
  for (let k = i + 1; k < line.length; k++) {
    const p = line[k] as Pitch;
    if (tritone(p)) return true;
    const q = line[k + 1];
    if (q === undefined) return false;
    if (q === null) return null;
    if (dir(p, q) !== d || d === 0) return false;
  }
  return false;
}

const ALTERS: readonly Alter[] = [0, -1, 1];

/** Every spelled pitch in the range with at most one accidental; the rules prune the rest. */
export function candidatePitches(range: { low: Pitch; high: Pitch }): Pitch[] {
  const lo = midi(range.low);
  const hi = midi(range.high);
  const out: Pitch[] = [];
  for (let o = range.low.octave - 1; o <= range.high.octave + 1; o++)
    for (const s of STEPS)
      for (const a of ALTERS) {
        const p = pitch(s, a, o);
        if (midi(p) >= lo && midi(p) <= hi) out.push(p);
      }
  return out.sort((a, b) => midi(a) - midi(b) || a.alter - b.alter);
}

/** Mulberry32: small, seeded, and the same in every browser. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rules whose finding can change or vanish when the line goes on: they judge a whole run. */
const GROWABLE = new Set(["MEL.OUTLINE.TRITONE", "MEL.OUTLINE.DISSONANT"]);
/**
 * Rules that count something over the whole line which later notes can only add to (repeated
 * notes): once a prefix has too many, every completion has too many. Without this a search that
 * must avoid them (a fully clean answer) only finds out at the last note (2026-12-11).
 */
const MONOTONE = new Set(["MEL.REPEAT.COUNT"]);

const hard = (f: Finding, ignore?: ReadonlySet<string>, avoid?: readonly Severity[]) =>
  (avoid ? avoid.includes(f.severity) : f.severity === "error") && !ignore?.has(f.id);

/**
 * Sound pruning before the search (§2.3). Step 1, node consistency: drop candidates that raise
 * an error with the cantus alone. Step 2, arc consistency: drop a candidate when no candidate in
 * a neighbouring free bar forms an error-free pair with it, and repeat until nothing changes.
 * Both are only optimisations: the soundness test checks that no known valid answer loses a note.
 */
export function domains(
  score: Score,
  bars: readonly number[],
  cands: readonly Pitch[],
  profile: ResolvedProfile,
): Map<number, Pitch[]> {
  // fourth species: a downbeat judged without the note before it reads as struck, so a
  // suspension would look unprepared; pruning there would not be sound, so the search does it all
  if (score.context?.species === 4 || score.context?.species === 5)
    return new Map(bars.map((i) => [i, cands.slice()]));
  const n = counterpointLine(score).length;
  const blank: (Pitch | null)[] = new Array<Pitch | null>(n).fill(null);
  const clean = (trial: (Pitch | null)[]) =>
    !analyse(withLine(score, trial), { profile }).findings.some((f) => hard(f));
  const out = new Map<number, Pitch[]>();
  for (const i of bars) {
    out.set(
      i,
      cands.filter((c) => {
        const trial = blank.slice();
        trial[i] = c;
        return clean(trial);
      }),
    );
  }
  const free = new Set(bars);
  const pairOk = new Map<string, boolean>();
  const legal = (i: number, a: Pitch, b: Pitch): boolean => {
    const key = `${i}:${pitchName(a)}:${pitchName(b)}`;
    let ok = pairOk.get(key);
    if (ok === undefined) {
      const trial = blank.slice();
      trial[i] = a;
      trial[i + 1] = b;
      ok = clean(trial);
      pairOk.set(key, ok);
    }
    return ok;
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const i of bars) {
      const dom = out.get(i) ?? [];
      const left = free.has(i - 1) ? (out.get(i - 1) ?? []) : null;
      const right = free.has(i + 1) ? (out.get(i + 1) ?? []) : null;
      const kept = dom.filter(
        (c) =>
          (!left || left.some((l) => legal(i - 1, l, c))) &&
          (!right || right.some((r) => legal(i, c, r))),
      );
      if (kept.length < dom.length) {
        out.set(i, kept);
        changed = true;
      }
    }
  }
  return out;
}

/**
 * The domains depend only on the score, the free positions, the candidates and the profile, so a
 * caller that solves the same score many times (other solutions: one search per seed) computes
 * them once. Keyed by the score object, which is never mutated.
 */
const domainCache = new WeakMap<Score, Map<string, Map<number, Pitch[]>>>();
function cachedDomains(
  score: Score,
  free: readonly number[],
  cands: readonly Pitch[],
  profile: ResolvedProfile,
): Map<number, Pitch[]> {
  const key = [
    free.join(","),
    cands.map(pitchName).join(","),
    profile.id,
    profile.version,
    JSON.stringify(profile.rules),
    JSON.stringify(profile.params ?? null),
    JSON.stringify(profile.species ?? null),
  ].join("|");
  let byKey = domainCache.get(score);
  if (!byKey) domainCache.set(score, (byKey = new Map()));
  let doms = byKey.get(key);
  if (!doms) byKey.set(key, (doms = domains(score, free, cands, profile)));
  return doms;
}

/**
 * Third and fifth species: a finding about counterpoint notes that all lie inside the gapless prefix (the
 * first `filled` line positions) cannot be removed by later notes, unless it judges a run that
 * can grow (an outline). The 4:1 analysis defers every other rule until the notes it needs are
 * written (rulebook-third-species.md), so the search may prune on it inside a bar, which four
 * quarters per bar need. Second species (2:1 and 3:1) the same once the note after the finding's
 * last note is written too: a weak-beat dissonance is judged with the note that leaves it.
 * Checked 2026-12-11 on every library cantus, both sides, under every modal and major/minor
 * profile: on 160,000 prefixes of answers and random lines, no finding so settled was missing
 * from the finished line. Without it 3:1 searches only prune at bar lines and run out of budget.
 * Fourth species keeps the bar-line test.
 */
export function settled(score: Score, f: Finding, filled: number): boolean {
  const sp = score.context?.species;
  if ((sp !== 2 && sp !== 3 && sp !== 5) || GROWABLE.has(f.ruleId)) return false;
  const reach = sp === 2 ? filled - 1 : filled;
  const evs = lineEvents(score);
  if (sp === 5) {
    // the cadential sharp is judged with the whole second-last bar
    if (f.ruleId === "CP1.MODE.FICTA_NONCADENTIAL") return false;
    // a dissonance in a bar that begins with a tie may turn out to decorate the resolution of a
    // suspension, where eighths may be dissonant (T5.SUSPENSION): wait for the bar to be complete
    if (/^CP5\.VERT\.(WEAK_DISSONANCE|THIRD_QUARTER)$/.test(f.ruleId)) {
      const ties = tiePositions(score);
      const head = evs.findIndex((e) => Math.floor(e.onset.n / e.onset.d) === f.bars[0] - 1);
      const end = evs.findIndex((e) => Math.floor(e.onset.n / e.onset.d) >= f.bars[0]);
      if (ties.has(head) && (end < 0 ? evs.length : end) > filled) return false;
    }
  }
  const ci = counterpointIndex(score);
  const id = score.voices[ci]?.id;
  const index = new Map(evs.map((e, k) => [e.id, k]));
  const mine = f.span.notes.filter((r) => r.voiceId === id);
  return mine.length > 0 && mine.every((r) => (index.get(r.eventId) ?? Infinity) < reach);
}

/**
 * Fourth species: the line positions on a downbeat half that follows a second half, where the
 * species ties the note over.
 */
export function tiePositions(score: Score): Set<number> {
  const out = new Set<number>();
  const evs = lineEvents(score);
  if (score.context?.species === 5) {
    evs.forEach((e, i) => {
      const prev = evs[i - 1];
      if (prev && (tieable5(prev, e) || (prev.kind === "note" && prev.tieToNext))) out.add(i);
    });
    return out;
  }
  if (score.context?.species !== 4) return out;
  const { onBeat, tieTarget } = syncTiming(score);
  evs.forEach((e, i) => {
    const prev = evs[i - 1];
    if (prev && tieTarget(e) && !onBeat(prev)) out.add(i);
  });
  return out;
}

/**
 * Fourth species with every free downbeat tied over: the domains of the other positions (the
 * struck notes), pruned as `domains` does, where each trial note is also held over into the
 * downbeat after it. With the tie in place a suspension is judged with its preparation, so the
 * pruning is sound for the tied search; the search with broken ties does not use it.
 */
export function tiedDomains(
  score: Score,
  free: readonly number[],
  cands: readonly Pitch[],
  profile: ResolvedProfile,
  tieAt: ReadonlySet<number>,
): Map<number, Pitch[]> {
  const n = counterpointLine(score).length;
  const freeSet = new Set(free);
  const tied = (i: number) => tieAt.has(i) && freeSet.has(i);
  const heads = free.filter((i) => !tied(i));
  const blank: (Pitch | null)[] = new Array<Pitch | null>(n).fill(null);
  const put = (trial: (Pitch | null)[], i: number, p: Pitch) => {
    trial[i] = p;
    if (tied(i + 1)) trial[i + 1] = p;
  };
  const clean = (trial: (Pitch | null)[]) =>
    !analyse(withLine(score, trial), { profile }).findings.some((f) => hard(f));
  const out = new Map<number, Pitch[]>();
  for (const i of heads)
    out.set(
      i,
      cands.filter((c) => {
        const trial = blank.slice();
        put(trial, i, c);
        return clean(trial);
      }),
    );
  // the next struck position after i, if it is free
  const nextHead = (i: number) => {
    const j = tied(i + 1) ? i + 2 : i + 1;
    return out.has(j) ? j : null;
  };
  const prevHead = new Map<number, number>();
  for (const i of heads) {
    const j = nextHead(i);
    if (j !== null) prevHead.set(j, i);
  }
  const pairOk = new Map<string, boolean>();
  const legal = (i: number, j: number, a: Pitch, b: Pitch): boolean => {
    const key = `${i}:${pitchName(a)}:${pitchName(b)}`;
    let ok = pairOk.get(key);
    if (ok === undefined) {
      const trial = blank.slice();
      put(trial, i, a);
      put(trial, j, b);
      ok = clean(trial);
      pairOk.set(key, ok);
    }
    return ok;
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const i of heads) {
      const dom = out.get(i) ?? [];
      const l = prevHead.get(i);
      const r = nextHead(i);
      const left = l === undefined ? null : (out.get(l) ?? []);
      const right = r === null ? null : (out.get(r) ?? []);
      const kept = dom.filter(
        (c) =>
          (!left || l === undefined || left.some((x) => legal(l, i, x, c))) &&
          (!right || r === null || right.some((x) => legal(i, r, c, x))),
      );
      if (kept.length < dom.length) {
        out.set(i, kept);
        changed = true;
      }
    }
  }
  return out;
}

const tiedCache = new WeakMap<Score, Map<string, Map<number, Pitch[]>>>();

export function solve(req: SolveRequest): SolveResult {
  const { score } = req;
  const ci = counterpointIndex(score);
  if (ci < 0) throw new Error("The solver needs a two-voice counterpoint exercise");
  const voice = score.voices[ci] as Voice;
  const profile = req.profile ?? resolveProfile(score.profile);
  const limit = req.limit ?? 1;
  const maxNodes = req.maxNodes ?? 200_000;
  const current = counterpointLine(score);
  const n = current.length;
  const keep = req.keep ?? lineEvents(score).map((e) => e.locked);
  const barOf = lineBars(score);
  const line: (Pitch | null)[] = current.map((p, i) => (keep[i] ? p : null));
  const free = line.flatMap((p, i) => (p === null ? [i] : []));
  const cands = candidatePitches(req.range ?? voice.range);
  const doms = cachedDomains(score, free, cands, profile);
  let nodes = 0;
  for (const i of free)
    if ((doms.get(i) ?? []).length === 0) return { outcome: "unsolvable", nodes, emptyBar: i };

  const rand = req.seed === undefined ? null : seeded(req.seed);
  // fourth species: the line positions on a downbeat half after a second half, where a tie goes
  const tieAt = tiePositions(score);
  let tiedDoms: Map<number, Pitch[]> | null = null;
  // tonal syncopation is judged by its own prefix test (syncPrefixDead), not tied domains
  if (tieAt.size > 0 && !isSync(score)) {
    const key = [
      free.join(","),
      profile.id,
      profile.version,
      JSON.stringify(profile.rules),
      JSON.stringify(profile.species ?? null),
    ].join("|");
    let byKey = tiedCache.get(score);
    if (!byKey) tiedCache.set(score, (byKey = new Map()));
    tiedDoms = byKey.get(key) ?? null;
    if (!tiedDoms) byKey.set(key, (tiedDoms = tiedDomains(score, free, cands, profile, tieAt)));
  }
  const solutions: Pitch[][] = [];
  let stopped = false;

  /**
   * A finding that ends before the bar of the last note of the gapless prefix can no longer be
   * removed by later notes. One that ends in that bar may still go: a line outline, for example,
   * grows when the next note continues in the same direction. (Finding bars count from 1.)
   */
  const cantus = score.voices.find((_, x) => x !== ci) as Voice;
  const cantusNotes = new Map<number, Pitch>();
  for (const e of cantus.events)
    if (e.kind === "note") cantusNotes.set(Math.floor(e.onset.n / e.onset.d), e.pitch);
  const cantusHasFlat = [...cantusNotes.values()].some(isBFlat);
  const freeSet = new Set(free);
  const flatsBad = (trial: (Pitch | null)[], filled: number): boolean => {
    if (req.flats !== "corrective") return false;
    for (let k = 0; k < filled; k++)
      if (freeSet.has(k) && isBFlat(trial[k])) {
        const ok = flatCorrective(
          trial,
          k,
          (x) => cantusNotes.get(barOf[x] as number) ?? null,
          cantusHasFlat,
        );
        if (ok === false) return true;
      }
    return false;
  };

  const tonal = isTonal(score);
  const florid = isFlorid(score);
  const sync = isSync(score);
  const prefixBad = (trial: (Pitch | null)[]): boolean => {
    let filled = 0;
    while (filled < n && trial[filled] !== null) filled++;
    if (flatsBad(trial, filled)) return true;
    const sc = withLine(score, trial);
    // tonal florid: the reference checker's prefix test (tools/tn2_reference.py search)
    if (florid && !req.ignore?.size) {
      const dead = floridPrefixDead(sc, profile, req.avoid ?? ["error"]);
      if (dead || filled < n) return dead;
    }
    // tonal syncopation: the reference checker's prefix test (tools/tn4_reference.py search)
    if (sync && !req.ignore?.size) {
      const dead = syncPrefixDead(sc, profile, req.avoid ?? ["error"]);
      if (dead || filled < n) return dead;
    }
    // a tonal exercise: the harmony of the prefix may already rule every completion out
    if (
      tonal &&
      filled < n &&
      !req.ignore?.size &&
      tonalPrefixDead(sc, profile, filled, req.avoid ?? ["error"])
    )
      return true;
    const a = analyse(sc, { profile });
    if (filled === n) return a.findings.some((f) => hard(f, req.ignore, req.avoid));
    const lastBar = filled === 0 ? 0 : (barOf[filled - 1] as number) + 1;
    return a.findings.some(
      (f) =>
        hard(f, req.ignore, req.avoid) &&
        (f.bars[1] < lastBar || MONOTONE.has(f.ruleId) || settled(score, f, filled)),
    );
  };

  const order = (k: number, trial: (Pitch | null)[]): Pitch[] => {
    const i = free[k] as number;
    const dom = ((forceTie && tiedDoms?.get(i)) || doms.get(i) || []).slice();
    const prev = i > 0 ? trial[i - 1] : null;
    if (rand) {
      // seeded variety that still favours steps: distance plus a random jitter of up to a fifth
      const key = new Map(
        dom.map((p) => [
          p,
          (prev ? Math.abs(midi(p) - midi(prev)) : 0) +
            (p.alter !== 0 ? 3 : 0) +
            // tonal florid lines move mostly by step: a smaller jitter keeps them so
            rand() * (florid || sync ? 4 : 7),
        ]),
      );
      const sorted = dom.sort((a, b) => (key.get(a) as number) - (key.get(b) as number));
      if (!prev || !tieAt.has(i)) return sorted;
      const same = sorted.filter((p) => midi(p) === midi(prev) && p.step === prev.step);
      return [...same, ...sorted.filter((p) => !same.includes(p))];
    }
    // nearest to the previous note first: stepwise lines come out first, as a teacher would try
    if (!prev) return dom;
    const m = midi(prev);
    if (tieAt.has(i)) {
      // fourth species: the tie (the same note held over) first
      const same = dom.filter((p) => midi(p) === m && p.step === prev.step);
      const rest = dom.filter((p) => !same.includes(p));
      return [...same, ...rest.sort((a, b) => Math.abs(midi(a) - m) - Math.abs(midi(b) - m))];
    }
    return dom.sort(
      (a, b) =>
        Number(a.alter !== 0) - Number(b.alter !== 0) ||
        Math.abs(midi(a) - m) - Math.abs(midi(b) - m) ||
        midi(a) - midi(b),
    );
  };

  const rec = (k: number, trial: (Pitch | null)[]): void => {
    if (k === free.length) {
      solutions.push(trial.map((p) => p as Pitch));
      return;
    }
    const i = free[k] as number;
    const prev = i > 0 ? trial[i - 1] : null;
    const cs = forceTie && tieAt.has(i) && prev ? [prev] : order(k, trial);
    for (const c of cs) {
      if (solutions.length >= limit || stopped) return;
      nodes++;
      if (nodes > maxNodes || ((nodes & 63) === 0 && req.shouldStop?.())) {
        stopped = true;
        return;
      }
      trial[i] = c;
      if (!prefixBad(trial)) rec(k + 1, trial);
      trial[i] = null;
    }
  };

  // kept notes may already break a rule that no completion can repair
  // fourth species: first every downbeat tied over (the species proper), then, if that has no
  // answer, with the syncopation broken where needed
  let forceTie = tieAt.size > 0;
  if (!prefixBad(line)) {
    rec(0, line.slice());
    // Kennan's syncopation is tied throughout (rulebook-tonal-fourth.md F4.SHAPE)
    if (forceTie && !sync && solutions.length === 0 && !stopped) {
      forceTie = false;
      rec(0, line.slice());
    }
  }

  if (solutions.length > 0)
    return { outcome: "solved", solutions, nodes, exhausted: !stopped && solutions.length < limit };
  return stopped ? { outcome: "unknown", nodes } : { outcome: "unsolvable", nodes };
}
