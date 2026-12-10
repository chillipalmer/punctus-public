/**
 * The harmony layer (rulebook-tonal.md §2): the chords a two-voice vertical can imply
 * (T.READING), the student's pinned numerals (T.PIN) and the best reading of the whole
 * exercise (T.BEST). Mirrors tools/tn_reference.py exactly, ties included, because the
 * differential test compares the two.
 */
import { classify, interval } from "../../music/intervals";
import type { Pitch } from "../../music/pitch";
import { degreeOf, type Key } from "./key";

export type Role = "R" | "3" | "5" | "7";

export interface Chord {
  /** Roman numeral without figures: I ii iii IV V vi vii° i ii° III iv VI. */
  readonly name: string;
  readonly root: number;
  readonly members: readonly (readonly [Role, number, number])[];
  readonly pref: number;
  readonly seventh: boolean;
}

export function triad(
  name: string,
  root: number,
  diffs: readonly [number, number, number],
  pref = 0,
  seventh: number | null = null,
): Chord {
  const members: [Role, number, number][] = [
    ["R", root % 7, diffs[0]],
    ["3", (root + 2) % 7, diffs[1]],
    ["5", (root + 4) % 7, diffs[2]],
  ];
  if (seventh !== null) members.push(["7", (root + 6) % 7, seventh]);
  return { name, root, members, pref, seventh: seventh !== null };
}

export const VOCAB: Readonly<Record<Key["mode"], readonly Chord[]>> = {
  major: [
    triad("I", 0, [0, 0, 0]),
    triad("ii", 1, [0, 0, 0]),
    triad("iii", 2, [0, 0, 0], 1.5),
    triad("IV", 3, [0, 0, 0]),
    triad("V", 4, [0, 0, 0]),
    triad("V", 4, [0, 0, 0], 0.2, 0),
    triad("vi", 5, [0, 0, 0], 0.3),
    triad("vii°", 6, [0, 0, 0], 1.0),
  ],
  minor: [
    triad("i", 0, [0, 0, 0]),
    triad("ii°", 1, [0, 0, 0], 0.5),
    triad("III", 2, [0, 0, 0], 0.5),
    triad("iv", 3, [0, 0, 0]),
    triad("V", 4, [0, 1, 0]),
    triad("V", 4, [0, 1, 0], 0.2, 0),
    triad("VI", 5, [0, 0, 0], 0.3),
    triad("vii°", 6, [1, 0, 0], 1.0),
    // melodic-minor chords with the raised sixth (Kennan p.14 Ex.17): rare, so costly
    triad("ii", 1, [0, 0, 1], 2.0),
    triad("IV", 3, [0, 1, 0], 2.0),
  ],
};

export const TONIC: Readonly<Record<Key["mode"], string>> = { major: "I", minor: "i" };

const FIG: Readonly<Record<"triad" | "seventh", Partial<Record<Role, string>>>> = {
  triad: { R: "", "3": "6", "5": "64" },
  seventh: { R: "7", "3": "65", "5": "43", "7": "42" },
};
export const figureOf = (chord: Chord, bass: Role): string =>
  FIG[chord.seventh ? "seventh" : "triad"][bass] ?? "";

/** One implied chord on one beat. */
export interface Reading {
  readonly chord: Chord;
  /** Role of the lower note: the position. */
  readonly bass: Role;
  readonly upper: Role;
  readonly pref: number;
  /** Three voices: every note's role, lowest first (three/engine.ts). */
  readonly roles?: readonly Role[];
}

export const label = (r: Reading): string => r.chord.name + figureOf(r.chord, r.bass);
export const isSixFour = (r: Reading): boolean => r.bass === "5" && !r.chord.seventh;
export const isRootPosition = (r: Reading): boolean => r.bass === "R";
export const isRootless = (r: Reading): boolean =>
  (r.roles ? !r.roles.includes("R") : r.bass !== "R" && r.upper !== "R") &&
  !r.chord.seventh &&
  r.bass !== "5";
export const sameHarmony = (a: Reading | null, b: Reading | null): boolean =>
  a !== null && b !== null && a.chord.name === b.chord.name;

function roleOf(chord: Chord, key: Key, p: Pitch): Role | null {
  const [d, diff] = degreeOf(key, p);
  for (const [role, md, mdiff] of chord.members) if (md === d && mdiff === diff) return role;
  return null;
}
export { roleOf };

/**
 * A preference cost that depends on the reading before. A chord without its root is heard as
 * that chord when the same harmony has just sounded (Kennan p.23); otherwise it is a weaker
 * reading (his own Ex.2 still reads B♭ over G as V6).
 */
export function transPref(prev: Reading | null, cur: Reading | null): number {
  if (cur === null) return 0;
  return isRootless(cur) && !sameHarmony(prev, cur) ? 1.5 : 0;
}

/** Every chord this vertical can imply (rulebook-tonal.md T.READING). */
export function readings(key: Key, lo: Pitch, hi: Pitch): Reading[] {
  const out: Reading[] = [];
  const iv = interval(lo, hi);
  const tritone =
    (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
  if (classify(iv) === "dissonant" && !tritone) return out;
  const altered = iv.quality === "A" || iv.quality === "d";
  for (const ch of VOCAB[key.mode]) {
    const rb = roleOf(ch, key, lo);
    const ru = roleOf(ch, key, hi);
    if (rb === null || ru === null) continue;
    if (ch.seventh && rb !== "7" && ru !== "7") continue; // the triad reading covers it
    if (!ch.seventh && altered) continue; // the tritone is read as part of V7 (Kennan p.31)
    if (rb === "5" && ru === "R") continue; // a fourth above the bass: never essential (p.32)
    let pref = ch.pref;
    if (rb === "3") pref += 0.3;
    if (rb === "5") pref += 1.0; // 6/4: only in Kennan's four uses (pp.25-26)
    if (rb === "3" && ru === "3") pref += 1.0; // doubled third (p.24)
    if (ch.seventh && !altered) pref += 1.0; // V7 read from a consonance: prefer the triad (Ex.2)
    if (ch.name.startsWith("vii") && rb === "R") pref += 2.0; // diminished triad, root position
    out.push({ chord: ch, bass: rb, upper: ru, pref });
  }
  return out;
}

const NAMES_LONGEST_FIRST = [...new Set([...VOCAB.major, ...VOCAB.minor].map((c) => c.name))].sort(
  (a, b) => b.length - a.length,
);

/** A pinned numeral: "V6" → ["V", "6"]; "ii" → ["ii", null], any position. */
export function parseLabel(s: string): readonly [string, string | null] | null {
  for (const name of NAMES_LONGEST_FIRST)
    if (s.startsWith(name)) {
      const rest = s.slice(name.length);
      return [name, rest === "" ? null : rest];
    }
  return null;
}

/** Does this reading match a pinned numeral? */
export function matchesPin(r: Reading, pin: string): boolean {
  const parsed = parseLabel(pin);
  if (!parsed) return false;
  const [name, fig] = parsed;
  return r.chord.name === name && (fig === null || figureOf(r.chord, r.bass) === fig);
}

export interface HarmonyFinding {
  readonly rule: string;
  readonly severity: "error" | "warning" | "suggestion" | "info";
  readonly detail: string;
  readonly case?: string;
}

const WEIGHT = { error: 1e6, warning: 1e4, suggestion: 1e2, info: 1 } as const;
const costOf = (fs: readonly HarmonyFinding[]) => fs.reduce((s, f) => s + WEIGHT[f.severity], 0);

/**
 * The best reading of the whole exercise (rulebook-tonal.md T.BEST): a Viterbi search over pairs
 * of adjacent readings, because the harmony rules look one beat either side. `rulesAt(i, prev,
 * cur, next)` gives the findings of beat i. Ties keep the first path found, as the reference
 * checker does.
 */
export function bestReading(
  cands: readonly (readonly (Reading | null)[])[],
  rulesAt: (
    i: number,
    prev: Reading | null,
    cur: Reading | null,
    next: Reading | null,
  ) => HarmonyFinding[],
): (Reading | null)[] {
  const n = cands.length;
  type State = { a: Reading | null; b: Reading | null; cost: number; path: (Reading | null)[] };
  let states = new Map<string, State>();
  (cands[0] ?? []).forEach((c, k) => {
    states.set(`x,${k}`, {
      a: null,
      b: c,
      cost: c ? c.pref + transPref(null, c) : 0,
      path: [c],
    });
  });
  for (let i = 1; i <= n; i++) {
    const next = new Map<string, State>();
    const bIndex = new Map<Reading | null, number>();
    (cands[i - 1] ?? []).forEach((c, k) => bIndex.set(c, k));
    for (const s of states.values()) {
      const row: readonly (Reading | null)[] = i < n ? (cands[i] ?? []) : [null];
      row.forEach((c, k) => {
        const f = rulesAt(i - 1, s.a, s.b, c);
        const total = s.cost + costOf(f) + (c !== null ? c.pref + transPref(s.b, c) : 0);
        const key = `${bIndex.get(s.b) ?? "x"},${i < n ? k : "end"}`;
        const old = next.get(key);
        if (!old || total < old.cost - 1e-9)
          next.set(key, { a: s.b, b: c, cost: total, path: i < n ? [...s.path, c] : s.path });
      });
    }
    states = next;
  }
  let best: State | null = null;
  for (const s of states.values()) if (!best || s.cost < best.cost) best = s;
  return best ? best.path : [];
}
