/**
 * The harmony layer (rulebook-tonal.md §2): the chords a two-voice vertical can imply
 * (T.READING), the student's pinned numerals (T.PIN) and the best reading of the whole
 * exercise (T.BEST). Mirrors tools/tn_reference.py exactly, ties included, because the
 * differential test compares the two.
 */
import { classify, interval } from "../../music/intervals";
import type { Pitch } from "../../music/pitch";
import { degreeOf, inKey, type Key } from "./key";

export type Role = "R" | "3" | "5" | "7";

export interface Chord {
  /** Roman numeral without figures: I ii iii IV V vi vii° i ii° III iv VI. */
  readonly name: string;
  readonly root: number;
  readonly members: readonly (readonly [Role, number, number])[];
  readonly pref: number;
  readonly seventh: boolean;
  /** Applied chords (chromatic exercises): the chord it leads to, "V" in V/V. */
  readonly target?: string;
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

// ---------------------------------------------------------------------------------------------
// C.READING: altered chords for the chromatic exercises (Kennan ch.5, pp.50-59;
// docs/rulebook-tonal-chromatic.md). Used only when an exercise is marked chromatic.
// ---------------------------------------------------------------------------------------------
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

function scaleDiff(mode: Key["mode"], degree: number, pc: number): number {
  const scale = mode === "major" ? MAJOR_SCALE : MINOR_SCALE;
  let d = (((pc - (scale[degree % 7] as number)) % 12) + 12) % 12;
  if (d > 6) d -= 12;
  return d;
}

/** A chord from (role, degree, pitch class above the tonic) triples, root first. */
function built(
  mode: Key["mode"],
  name: string,
  members: readonly (readonly [Role, number, number])[],
  pref: number,
  target?: string,
): Chord {
  const mem = members.map(
    ([r, d, pc]) => [r, d % 7, scaleDiff(mode, d, ((pc % 12) + 12) % 12)] as const,
  );
  return {
    name,
    root: (members[0] as readonly [Role, number, number])[1] % 7,
    members: mem,
    pref,
    seventh: mem.some(([r]) => r === "7"),
    ...(target !== undefined ? { target } : {}),
  };
}

/** The targets of applied chords: [name, root degree, root pitch class above the tonic]. */
const APPLIED_TARGETS: Readonly<
  Record<Key["mode"], readonly (readonly [string, number, number])[]>
> = {
  major: [
    ["ii", 1, 2],
    ["iii", 2, 4],
    ["IV", 3, 5],
    ["V", 4, 7],
    ["vi", 5, 9],
  ],
  minor: [
    ["III", 2, 3],
    ["iv", 3, 5],
    ["V", 4, 7],
    ["VI", 5, 8],
    ["VII", 6, 10],
  ],
};

function chromaticChords(mode: Key["mode"]): Chord[] {
  const out: Chord[] = [];
  for (const [tname, t, tpc] of APPLIED_TARGETS[mode]) {
    const dom: [Role, number, number][] = [
      ["R", t + 4, tpc + 7],
      ["3", t + 6, tpc + 11],
      ["5", t + 1, tpc + 2],
    ];
    out.push(built(mode, `V/${tname}`, dom, 0.6, tname)); // p.52
    out.push(built(mode, `V/${tname}`, [...dom, ["7", t + 3, tpc + 5]], 0.8, tname)); // p.52 Ex.4
    const lt: [Role, number, number][] = [
      ["R", t + 6, tpc + 11],
      ["3", t + 1, tpc + 2],
      ["5", t + 3, tpc + 5],
    ];
    out.push(built(mode, `vii°/${tname}`, lt, 1.5, tname));
    const minorTarget = tname[0] === (tname[0] as string).toLowerCase();
    out.push(
      built(mode, `vii°/${tname}`, [...lt, ["7", t + 5, tpc + 8]], minorTarget ? 1.5 : 1.8, tname),
    );
    if (!minorTarget)
      out.push(built(mode, `viiø/${tname}`, [...lt, ["7", t + 5, tpc + 9]], 1.5, tname)); // p.52 Ex.5
  }
  // the Neapolitan (p.53, Ex.5; p.58), mostly in first inversion
  out.push(
    built(
      mode,
      "N",
      [
        ["R", 1, 1],
        ["3", 3, 5],
        ["5", 5, 8],
      ],
      1.0,
    ),
  );
  if (mode === "minor")
    // the subtonic triad of the natural minor, the dominant of III (Kennan's VII, Ex.13)
    out.push(
      built(
        mode,
        "VII",
        [
          ["R", 6, 10],
          ["3", 1, 2],
          ["5", 3, 5],
        ],
        1.5,
      ),
    );
  return out;
}

export const CHROMATIC_VOCAB: Readonly<Record<Key["mode"], readonly Chord[]>> = {
  major: chromaticChords("major"),
  minor: chromaticChords("minor"),
};

/** The role of an applied chord's leading tone (a semitone below the target's root). */
export const leadingRole = (ch: Chord): Role => (ch.name.startsWith("vii") ? "R" : "3");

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

/** "V6", "ii65"; an applied chord puts its figure before the slash: "V65/IV". */
export const label = (r: Reading): string => {
  const fig = figureOf(r.chord, r.bass);
  if (r.chord.target !== undefined) {
    const [base, tgt] = r.chord.name.split("/");
    return `${base}${fig}/${tgt}`;
  }
  return r.chord.name + fig;
};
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

/**
 * Every chord this vertical can imply (rulebook-tonal.md T.READING). `chromatic`: also the
 * altered chords (rulebook-tonal-chromatic.md C.READING), tried only when a note is outside the
 * key or no diatonic chord holds the two notes, since an altered chord of diatonic notes "would
 * merely have sounded like" the diatonic one (Kennan p.52).
 */
export function readings(key: Key, lo: Pitch, hi: Pitch, chromatic = false): Reading[] {
  const out = readingsFrom(key, lo, hi, VOCAB[key.mode]);
  if (chromatic && (out.length === 0 || !(inKey(key, lo) && inKey(key, hi))))
    out.push(...readingsFrom(key, lo, hi, CHROMATIC_VOCAB[key.mode]));
  return out;
}

function readingsFrom(key: Key, lo: Pitch, hi: Pitch, vocab: readonly Chord[]): Reading[] {
  const out: Reading[] = [];
  const iv = interval(lo, hi);
  const tritone =
    (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
  if (classify(iv) === "dissonant" && !tritone) return out;
  const altered = iv.quality === "A" || iv.quality === "d";
  for (const ch of vocab) {
    const rb = roleOf(ch, key, lo);
    const ru = roleOf(ch, key, hi);
    if (rb === null || ru === null) continue;
    if (ch.seventh && rb !== "7" && ru !== "7") continue; // the triad reading covers it
    if (!ch.seventh && altered) continue; // the tritone is read as part of V7 (Kennan p.31)
    if (rb === "5" && ru === "R") continue; // a fourth above the bass: never essential (p.32)
    if (ch.name === "N" && rb === "5") continue; // the Neapolitan: first inversion or root (p.53)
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

const NAMES_LONGEST_FIRST = [
  ...new Set(
    [...VOCAB.major, ...VOCAB.minor, ...CHROMATIC_VOCAB.major, ...CHROMATIC_VOCAB.minor]
      .map((c) => c.name)
      .filter((n) => !n.includes("/")),
  ),
].sort((a, b) => b.length - a.length);

/** A pinned numeral: "V6" → ["V", "6"]; "ii" → ["ii", null], any position; "V65/V" → ["V/V", "65"]. */
export function parseLabel(s: string): readonly [string, string | null] | null {
  const slash = s.indexOf("/");
  if (slash >= 0) {
    const head = parseLabel(s.slice(0, slash));
    return head ? [`${head[0]}/${s.slice(slash + 1)}`, head[1]] : null;
  }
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
