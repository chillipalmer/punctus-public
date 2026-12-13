/**
 * Kennan's later three-voice exercises (docs/rulebook-three-voice-kennan.md): a suspension
 * created in a given 1:1 setting, the setting converted to 2:1, 3:1 or 4:1 with the motion
 * shared, a middle voice between given outer voices, two voices below a given top voice.
 * Mirrors tools/t3k_reference.py exactly, because the differential test compares the two.
 *
 * Every voice is a list of notes on a pulse grid (as in two-voice divided activity). Each beat
 * has a chord and a principal vertical, judged by the three-voice 1:1 rules (engine.ts); every
 * other note is a chord tone or one of 2:1's non-harmonic tones, and the surface is judged for
 * parallels, the shared rhythm and Kennan's three-voice suspension rules.
 */
import { interval, melodic, motion } from "../../music/intervals";
import { dia, midi, parsePitch, pitchName, type Pitch } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import type { Severity } from "../types";
import { label, parseLabel, roleOf, VOCAB, type Chord } from "../tonal/harmony";
import { FLORID_VOCAB, nhtKind } from "../tonal/florid";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "../tonal/key";
import { leapCase, type SeverityOf, type Strength } from "../tonal/rules";
import type { PulseNote } from "../tonal/divided";
import {
  resolutionOf,
  taskFindings,
  type FoundSuspension,
  type SuspensionRaw,
  type SuspensionTask,
} from "../tonal/suspension";
import {
  analyseTonal3,
  isDissonantPair,
  pairName,
  PAIRS,
  readings3,
  sounding,
  VOICES,
  type Finding3,
  type Lines,
  type Reading3,
} from "./engine";
import type { Params3, Sev, Voice3 } from "./params";

export type KennanKind = "suspension" | "convert" | "middle" | "below";
export const KENNAN_KINDS: readonly KennanKind[] = ["suspension", "convert", "middle", "below"];

/** The voices the student writes in each kind (unless the exercise names them). */
export const EDITED: Readonly<Record<KennanKind, readonly Voice3[]>> = {
  suspension: [],
  convert: VOICES,
  middle: ["middle"],
  below: ["middle", "lower"],
};

export interface KennanInput {
  key: Key;
  kind: KennanKind;
  /** Per beat (T.METRE). */
  strength: readonly Strength[];
  /** Notes per beat: 2, 3 or 4. */
  pulse: number;
  /** Beats in the exercise, the final included. */
  n: number;
  voices: Readonly<Record<Voice3, readonly PulseNote[]>>;
  /** The pulse each voice's first note may start at (after an opening rest). */
  opening?: Partial<Record<Voice3, number>>;
  /** suspension and convert: the given 1:1 setting, one note a beat. */
  basis?: Readonly<Record<Voice3, readonly Pitch[]>>;
  /** Which basis voice is the cantus (the 1:1 reading of the basis). */
  basisCf?: Voice3;
  /** middle: the given numerals, one a beat. */
  harmony?: readonly string[];
  /** The cantus of the 1:1 reading of the principal verticals (middle and below). */
  cf: Voice3;
  /** The voices the student writes; the others are given and not judged as lines. */
  edit?: readonly Voice3[];
  fragment?: boolean;
  /** A suspension exercise (rulebook-tonal-suspensions.md §5): its checks replace T3K.SUSP.NONE. */
  task?: SuspensionTask;
}

export interface KennanResult {
  findings: Finding3[];
  /** The reading per beat, or null where the exercise is not yet complete. */
  reading: (Reading3 | null)[] | null;
  /** A suspension exercise's suspensions in the voices the student writes. */
  suspensions?: FoundSuspension[];
}

const step = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));

type Perfect = "5" | "8" | null;
const perf = (lo: Pitch, hi: Pitch): Perfect => {
  const iv = interval(lo, hi);
  if (iv.quality !== "P") return null;
  return iv.simple === 5 ? "5" : iv.simple === 1 || iv.simple === 8 ? "8" : null;
};

/** The 1:1 rules that the surface judges instead (rulebook-three-voice-kennan.md §2). */
const REDUCTION_DROP_PREFIX = ["MEL.", "TN.MEL.", "TN3.MEL.", "TN.MINOR.", "TN.KEY.", "TN3.RANGE"];
const REDUCTION_DROP = new Set(["T3.CROSSING", "T3.PERFECT.DIRECT", "T3.VERT.UNISON"]);

function readingFor(key: Key, trio: Record<Voice3, Pitch>, lab: string): Reading3 | null {
  const s = sounding(trio);
  return (
    readings3(
      key,
      s.map(([, x]) => x),
    ).find((r) => label(r) === lab) ?? null
  );
}

function structCost(r: Reading3): number {
  const roles = r.roles;
  const count = (x: string) => roles.filter((y) => y === x).length;
  if (r.chord.seventh) return roles.includes("3") ? 0 : roles.includes("5") ? 1 : 3;
  if (!roles.includes("3")) return 3;
  let c = 0;
  if (!roles.includes("R") && count("5") === 2) c += 1;
  if (count("3") === 2) c += 0.5;
  return c;
}

/** Kennan names a suspension by its intervals with the bass (p.153): 4-3, 7-6, 9-8 ... */
function suspensionName(bass: Pitch, x: Pitch, y: Pitch): string {
  const size = (a: Pitch, b: Pitch) =>
    midi(b) >= midi(a) ? interval(a, b).size : interval(b, a).size;
  let s = size(bass, x);
  while (s > 9) s -= 7;
  let r = size(bass, y);
  while (r > 8) r -= 7;
  if (s === 9 && r === 3) r = 10; // 9-10 (Ex.11k-l)
  return `${s}-${r}`;
}

const inside = (notes: readonly PulseNote[], i: number, p: number, n: number) => {
  const lo = i * p;
  const hi = i < n - 1 ? (i + 1) * p : (n - 1) * p + 1;
  return notes.filter((nt) => nt.start < hi && nt.end > lo);
};

export function analyseKennan3(
  inp: KennanInput,
  p3: Params3,
  profile: ResolvedProfile,
  sev: SeverityOf,
): KennanResult {
  const { key, kind, pulse: p, n } = inp;
  const fragment = inp.fragment ?? false;
  const edit = inp.edit ?? EDITED[kind];
  const editing = (v: Voice3) => edit.includes(v);
  const F: Finding3[] = [];
  const add = (
    rule: string,
    s: Sev | Severity | null,
    at: number,
    voices = "",
    detail = "",
    kase?: string,
  ) => {
    if (s && s !== "off")
      F.push({
        rule,
        severity: s as Severity,
        at,
        voices,
        detail,
        ...(kase ? { case: kase } : {}),
      });
  };
  const notes = inp.voices;
  const beatOf = (t: number) => Math.min(Math.floor(t / p), n - 1);

  // ---- the basis or the given harmony ------------------------------------------------------
  let rd: (Reading3 | null)[] = Array.from({ length: n }, () => null);
  const given = kind === "middle" ? (inp.harmony ?? null) : null;
  const basis = kind === "suspension" || kind === "convert" ? inp.basis : undefined;
  if (basis) {
    const r = analyseTonal3(
      {
        key,
        strength: inp.strength,
        lines: basis as Lines,
        cf: inp.basisCf ?? "upper",
        fragment,
      },
      p3,
      profile,
      sev,
    );
    rd = r.reading ?? rd;
  } else {
    const principal: Record<Voice3, Pitch[]> = { upper: [], middle: [], lower: [] };
    const fits: boolean[] = [];
    for (let i = 0; i < n; i++) {
      const ins = Object.fromEntries(
        VOICES.map((v) => [v, inside(notes[v], i, p, n)]),
      ) as unknown as Record<Voice3, PulseNote[]>;
      if (VOICES.some((v) => ins[v].length === 0)) {
        // a fragment (the middle voice being written): the beats so far
        if (fragment && i > 0) break;
        return { findings: F, reading: null };
      }
      // each chord of the key: every voice's principal is its first chord tone in the beat
      let best: [number, Record<Voice3, Pitch>] | null = null;
      for (const ch of VOCAB[key.mode]) {
        const trio: Partial<Record<Voice3, Pitch>> = {};
        let ok = true;
        for (const v of VOICES) {
          const ct = ins[v].find((nt) => roleOf(ch, key, nt.pitch) !== null);
          if (!ct) {
            ok = false;
            break;
          }
          trio[v] = ct.pitch;
        }
        if (!ok) continue;
        const t = trio as Record<Voice3, Pitch>;
        const s = sounding(t);
        for (const r of readings3(
          key,
          s.map(([, x]) => x),
        )) {
          if (r.chord !== ch || (given && label(r) !== given[i])) continue;
          let nct = 0;
          for (const v of VOICES)
            for (const nt of ins[v]) if (roleOf(ch, key, nt.pitch) === null) nct++;
          const cost = 5 * nct + structCost(r) + 0.1 * r.pref;
          if (best === null || cost < best[0] - 1e-9) best = [cost, t];
        }
      }
      fits.push(best !== null);
      const trio: Record<Voice3, Pitch> = best
        ? best[1]
        : {
            upper: (ins.upper[0] as PulseNote).pitch,
            middle: (ins.middle[0] as PulseNote).pitch,
            lower: (ins.lower[0] as PulseNote).pitch,
          };
      for (const v of VOICES) principal[v].push(trio[v]);
    }
    // the 1:1 rules on the principal verticals (a beat that cannot be the given chord: TN.HARM.PIN)
    const r = analyseTonal3(
      {
        key,
        strength: inp.strength,
        lines: principal,
        cf: inp.cf,
        ...(given ? { pins: given } : {}),
        fragment,
      },
      p3,
      profile,
      sev,
    );
    for (const f of r.findings) {
      if (REDUCTION_DROP_PREFIX.some((x) => f.rule.startsWith(x)) || REDUCTION_DROP.has(f.rule))
        continue;
      if (
        given &&
        (f.rule === "TN.VERT.DISSONANT" || f.rule === "TN.HARM.NO_CHORD") &&
        !fits[f.at - 1]
      )
        continue;
      F.push(f);
    }
    if (given)
      for (let i = 0; i < fits.length; i++)
        if (!fits[i] && !F.some((f) => f.rule === "TN.HARM.PIN" && f.at === i + 1))
          add("TN.HARM.PIN", sev("TN.HARM.PIN"), i + 1, "", `${given[i]} does not fit`);
    if (!r.reading) return { findings: F, reading: null };
    const labels = r.reading.map((x) => (x ? label(x) : "?"));
    rd = r.reading.map((_, i) =>
      readingFor(
        key,
        {
          upper: principal.upper[i] as Pitch,
          middle: principal.middle[i] as Pitch,
          lower: principal.lower[i] as Pitch,
        },
        labels[i] as string,
      ),
    );
  }

  const chordOf = (i: number): Chord | null => {
    const r = rd[i];
    if (r) return r.chord;
    const g = given?.[i];
    if (g) {
      // the given chord, where the student's notes fit no reading of it
      const parsed = parseLabel(g);
      if (!parsed) return null;
      const seventh = ["7", "65", "43", "42"].includes(g.slice(parsed[0].length));
      return VOCAB[key.mode].find((c) => c.name === parsed[0] && !!c.seventh === seventh) ?? null;
    }
    return null;
  };
  const role = (i: number, x: Pitch) => {
    const ch = chordOf(i);
    return ch ? roleOf(ch, key, x) : null;
  };

  // ---- TND.BASIS: each voice keeps its basis note in each beat -----------------------------
  if (basis)
    for (const v of VOICES)
      for (let i = 0; i < n; i++) {
        const want = basis[v][i] as Pitch;
        const cts = inside(notes[v], i, p, n).filter((nt) => role(i, nt.pitch) !== null);
        if (v !== "lower" && cts.some((nt) => midi(nt.pitch) === midi(want))) continue;
        const first = cts[0];
        if (!first || midi(first.pitch) !== midi(want))
          add(
            "TND.BASIS",
            sev("TND.BASIS"),
            i + 1,
            v,
            `${first ? pitchName(first.pitch) : "no chord tone"} for ${pitchName(want)}`,
          );
      }

  // ---- each edited voice as a line -----------------------------------------------------------
  const ctAt = (nt: PulseNote): boolean => {
    const i = beatOf(nt.start);
    if (role(i, nt.pitch) !== null) return true;
    const j = nt.end > nt.start ? beatOf(nt.end - 1) : i;
    return j > i && role(j, nt.pitch) !== null; // an anticipation (p.71)
  };

  const suspensions: { v: Voice3; b: number; sus: PulseNote; res: PulseNote; delayed: boolean }[] =
    [];
  for (const v of VOICES) {
    const line = notes[v];
    const bass = v === "lower";
    line.forEach((nt, k) => {
      // held over a beat: a chord tone there, or a suspension
      const i0 = beatOf(nt.start);
      const i1 = beatOf(nt.end - 1);
      for (let b = i0 + 1; b <= i1; b++) {
        if (b * p === nt.start || role(b, nt.pitch) !== null) continue;
        const hi = b < n - 1 ? (b + 1) * p : (n - 1) * p + 1;
        const res = resolutionOf(
          nt,
          line.slice(k + 1).filter((x) => x.start < hi),
          (x) => role(b, x.pitch) !== null,
        );
        if (res === null) {
          if (editing(v))
            add("TND.TIE.UNUSABLE", sev("TND.TIE.UNUSABLE"), b + 1, v, pitchName(nt.pitch));
          continue;
        }
        const nxt = res.note;
        suspensions.push({ v, b, sus: nt, res: nxt, delayed: res.delayed });
        if (!editing(v)) continue;
        if (dir(nt.pitch, nxt.pitch) > 0) {
          const lt = isLeadingTone(key, nt.pitch) && isTonic(key, nxt.pitch);
          if (bass)
            add(
              "TN4.RETARDATION",
              sev("TN4.RETARDATION", "bass"),
              b + 1,
              v,
              pitchName(nt.pitch),
              "bass",
            );
          else if (!lt)
            add(
              "TN4.RETARDATION",
              sev("TN4.RETARDATION", "upper"),
              b + 1,
              v,
              pitchName(nt.pitch),
              "upper",
            );
        }
      }
    });
    if (!editing(v)) continue;
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k] as PulseNote;
      const b = line[k + 1] as PulseNote;
      const i = beatOf(b.start) + 1;
      if (midi(a.pitch) === midi(b.pitch)) {
        if (v === "middle")
          add("TN3.MEL.REPEAT_MIDDLE", p3.repeat_middle, i, v, pitchName(b.pitch));
        else add("TN.MEL.REPEAT", sev("TN.MEL.REPEAT"), i, v, pitchName(b.pitch));
        continue;
      }
      const iv = melodic(a.pitch, b.pitch);
      const c = leapCase(a.pitch, b.pitch);
      if (c)
        add(
          "TN.MEL.INTERVAL",
          sev("TN.MEL.INTERVAL", c),
          i,
          v,
          `${iv.quality}${iv.size} ${iv.direction > 0 ? "up" : "down"}`,
          c,
        );
      if (key.mode === "minor") {
        const [dg, diff] = degreeOf(key, a.pitch);
        const ia = beatOf(a.start) + 1;
        if (dg === 5 && diff === 1 && iv.direction < 0)
          add(
            "TN.MINOR.SIX_SEVEN",
            sev("TN.MINOR.SIX_SEVEN"),
            ia,
            v,
            `raised 6th ${pitchName(a.pitch)} falls`,
          );
        if (dg === 6 && diff === 0 && iv.direction > 0)
          add(
            "TN.MINOR.SIX_SEVEN",
            sev("TN.MINOR.SIX_SEVEN"),
            ia,
            v,
            `lowered 7th ${pitchName(a.pitch)} rises`,
          );
      }
    }
    for (const nt of line)
      if (!inKey(key, nt.pitch))
        add(
          "TN.KEY.CHROMATIC",
          sev("TN.KEY.CHROMATIC"),
          beatOf(nt.start) + 1,
          v,
          pitchName(nt.pitch),
        );
    for (let k = 0; k + 2 < line.length; k++) {
      const [na, nb, nc] = line.slice(k, k + 3) as [PulseNote, PulseNote, PulseNote];
      const [a, b, c] = [na.pitch, nb.pitch, nc.pitch];
      const i2 = beatOf(nc.start) + 1;
      const names = `${pitchName(a)} ${pitchName(b)} ${pitchName(c)}`;
      const short = nb.end - nb.start < p;
      const resolution = suspensions.some((s) => s.res === nb); // the leap is the basis's own
      const lp = (x: Pitch, y: Pitch) => !step(x, y) && midi(x) !== midi(y);
      if (short && !resolution && step(a, b) && lp(b, c) && dir(a, b) === dir(b, c))
        add(
          "TN2.MEL.STEP_LEAP",
          sev("TN2.MEL.STEP_LEAP", nc.start % p === 0 ? "into-beat" : "within-beat"),
          i2,
          v,
          names,
          nc.start % p === 0 ? "into-beat" : "within-beat",
        );
      if (lp(a, b) && lp(b, c) && dir(a, b) === dir(b, c)) {
        if (Math.abs(midi(b) - midi(a)) >= 8 && Math.abs(midi(c) - midi(b)) >= 8)
          add("TN2.MEL.LEAPS", sev("TN2.MEL.LEAPS"), i2, v, "two large leaps one way");
        else if (
          !FLORID_VOCAB[key.mode].some((ch) => [a, b, c].every((x) => roleOf(ch, key, x) !== null))
        )
          add("TN2.MEL.LEAPS", sev("TN2.MEL.LEAPS"), i2, v, `${names} outline no chord`);
      }
      if (Math.abs(midi(b) - midi(a)) >= 8 && dir(b, c) === dir(a, b))
        add("TN2.MEL.LEAP_TURN", sev("TN2.MEL.LEAP_TURN"), i2, v, names);
    }
    const seq = line.map((nt) => [nt.pitch, ctAt(nt)] as const);
    line.forEach((nt, k) => {
      if (!(seq[k] as readonly [Pitch, boolean])[1] && nhtKind(seq, k) === null)
        add(
          "TN2.NHT.UNRESOLVED",
          sev("TN2.NHT.UNRESOLVED"),
          beatOf(nt.start) + 1,
          v,
          pitchName(nt.pitch),
        );
    });
    for (const nt of line) {
      if (nt.start % p === 0) continue;
      const boundary = (Math.floor(nt.start / p) + 1) * p;
      if (nt.end > boundary && nt.end - boundary > boundary - nt.start)
        add("TND.TIE.LONGER", sev("TND.TIE.LONGER"), beatOf(boundary) + 1, v, pitchName(nt.pitch));
    }
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k] as PulseNote;
      const b = line[k + 1] as PulseNote;
      if (
        a.start % p === 0 &&
        a.end - a.start === 1 &&
        b.start === a.end &&
        b.end - b.start >= 3 &&
        beatOf(b.start) < n - 1
      )
        add(
          "TND.RHYTHM.SNAP",
          sev("TND.RHYTHM.SNAP"),
          beatOf(a.start) + 1,
          v,
          `${pitchName(a.pitch)} ${pitchName(b.pitch)}`,
        );
    }
    for (const r of p3.ranges) {
      if (r.voice !== v) continue;
      const lo = midi(parsePitch(r.low));
      const hi = midi(parsePitch(r.high));
      const out = line.find((nt) => midi(nt.pitch) < lo || midi(nt.pitch) > hi);
      if (out)
        add(
          "TN3.RANGE",
          p3.range_sev,
          beatOf(out.start) + 1,
          v,
          `${pitchName(out.pitch)} outside ${r.low}-${r.high}`,
        );
    }
  }

  // ---- suspensions in three voices (pp.152-155) ---------------------------------------------
  const soundingAt = (v: Voice3, t: number) =>
    notes[v].find((nt) => nt.start <= t && t < nt.end) ?? null;
  for (const { v, b, sus, res } of suspensions) {
    if (!editing(v) || dir(sus.pitch, res.pitch) > 0) continue;
    const r = role(b, res.pitch);
    const doubled = VOICES.some((w) => {
      if (w === v) return false;
      const o = soundingAt(w, res.start);
      return o !== null && midi(o.pitch) % 12 === midi(res.pitch) % 12;
    });
    const all = VOICES.map((w) => soundingAt(w, res.start)).filter(
      (x): x is PulseNote => x !== null,
    );
    const lowest = all.reduce<PulseNote | null>(
      (m, x) => (m === null || midi(x.pitch) < midi(m.pitch) ? x : m),
      null,
    );
    const ref = v !== "lower" ? lowest?.pitch : soundingAt("upper", res.start)?.pitch;
    const name = lowest && ref ? suspensionName(ref, sus.pitch, res.pitch) : "";
    if (r === "3" && doubled) {
      const half = Math.abs(midi(res.pitch) - midi(sus.pitch)) === 1;
      add(
        "T3K.SUSP.DOUBLED_RESOLUTION",
        half ? p3.kennan_doubled_resolution : p3.kennan_doubled_resolution_whole,
        b + 1,
        v,
        name,
      ); // p.154 Ex.12
    }
    if (r === "5") add("T3K.SUSP.TO_FIFTH", p3.kennan_to_fifth, b + 1, v, name); // p.153
  }
  const found: FoundSuspension[] = [];
  if (inp.task) {
    // the suspension exercises (Workbook p.49): named as above, counted, chains (tsu_reference)
    for (const { v, b, sus, res, delayed } of suspensions) {
      if (!editing(v)) continue;
      const all = VOICES.map((w) => soundingAt(w, res.start)).filter(
        (x): x is PulseNote => x !== null,
      );
      const lowest = all.reduce<PulseNote | null>(
        (m, x) => (m === null || midi(x.pitch) < midi(m.pitch) ? x : m),
        null,
      );
      const ref = v !== "lower" ? lowest?.pitch : soundingAt("upper", res.start)?.pitch;
      found.push({
        voice: v,
        beat: b + 1,
        figure: ref ? suspensionName(ref, sus.pitch, res.pitch) : "",
        up: dir(sus.pitch, res.pitch) > 0,
        delayed,
        held: sus,
        resolution: res,
      });
    }
    const notTies: SuspensionRaw[] = [];
    for (const v of edit)
      for (const nt of notes[v]) {
        const i = beatOf(nt.start);
        const want = inp.basis?.[v][i];
        if (want && midi(nt.pitch) !== midi(want))
          notTies.push({
            rule: "SU.NOT_A_TIE",
            beat: i + 1,
            voice: v,
            detail: `${pitchName(nt.pitch)} for ${pitchName(want)}`,
          });
      }
    for (const r of taskFindings(found, inp.task, notTies, fragment))
      add(r.rule, sev(r.rule), r.beat, r.voice ?? "", r.detail);
  } else if (kind === "suspension" && !fragment && !suspensions.some((s) => editing(s.v)))
    add("T3K.SUSP.NONE", p3.kennan_none, 1, "", "no suspension created"); // p.160

  // ---- verticals ----------------------------------------------------------------------------
  const attacks = [...new Set(VOICES.flatMap((v) => notes[v].map((nt) => nt.start)))].sort(
    (a, b) => a - b,
  );
  for (const t of attacks) {
    const snd = Object.fromEntries(VOICES.map((v) => [v, soundingAt(v, t)])) as Record<
      Voice3,
      PulseNote | null
    >;
    if (VOICES.some((v) => snd[v] === null)) continue;
    const s = snd as Record<Voice3, PulseNote>;
    const i = beatOf(t);
    for (const [a, b] of [
      ["middle", "upper"],
      ["lower", "middle"],
    ] as const)
      if (midi(s[a].pitch) > midi(s[b].pitch) && (editing(a) || editing(b)))
        add("T3.CROSSING", p3.crossing, i + 1, pairName(a, b)); // p.38
    // the leading tone struck in two voices at once
    const lts = VOICES.filter((v) => isLeadingTone(key, s[v].pitch) && s[v].start === t);
    if (
      lts.length > 1 &&
      lts.some(editing) &&
      !F.some((f) => f.rule === "TN.VERT.DOUBLED_LT" && f.at === i + 1)
    )
      add("TN.VERT.DOUBLED_LT", sev("TN.VERT.DOUBLED_LT"), i + 1); // p.24
    const lowest = VOICES.map((v) => s[v]).reduce((m, x) =>
      midi(x.pitch) < midi(m.pitch) ? x : m,
    );
    for (const [a, b] of PAIRS) {
      const x = s[a];
      const y = s[b];
      if (!editing(a) && !editing(b)) continue;
      if (role(i, x.pitch) !== null || role(i, y.pitch) !== null) continue;
      const [lo, hi] = midi(x.pitch) <= midi(y.pitch) ? [x, y] : [y, x];
      if (isDissonantPair(lo.pitch, hi.pitch, lo === lowest) && (t === x.start || t === y.start))
        add(
          "TND.NHT.CLASH",
          sev("TND.NHT.CLASH"),
          i + 1,
          pairName(a, b),
          `${pitchName(lo.pitch)}-${pitchName(hi.pitch)}`,
        );
    }
  }
  // adjacent notes of each pair: parallels; on the beat, hidden perfects in the outer voices
  for (const [a, b] of PAIRS) {
    if (!editing(a) && !editing(b)) continue;
    const ts = [...new Set([...notes[a], ...notes[b]].map((nt) => nt.start))].sort((x, y) => x - y);
    const verts: [number, PulseNote, PulseNote][] = [];
    for (const t of ts) {
      const x = soundingAt(a, t);
      const y = soundingAt(b, t);
      if (x && y) verts.push([t, x, y]);
    }
    for (let k = 0; k + 1 < verts.length; k++) {
      const [, x1, y1] = verts[k] as [number, PulseNote, PulseNote];
      const [t2, x2, y2] = verts[k + 1] as [number, PulseNote, PulseNote];
      const i = beatOf(t2);
      const [lo1, hi1] = midi(x1.pitch) <= midi(y1.pitch) ? [x1, y1] : [y1, x1];
      const [lo2, hi2] = midi(x2.pitch) <= midi(y2.pitch) ? [x2, y2] : [y2, x2];
      const u = perf(lo1.pitch, hi1.pitch);
      const w = perf(lo2.pitch, hi2.pitch);
      const moved = midi(x1.pitch) !== midi(x2.pitch) && midi(y1.pitch) !== midi(y2.pitch);
      const m = motion(lo1.pitch, hi1.pitch, lo2.pitch, hi2.pitch);
      const nm = pairName(a, b);
      if (u && u === w && moved && (m === "parallel" || m === "contrary"))
        if (!F.some((f) => f.rule === "T3.PERFECT.PARALLEL" && f.voices === nm && f.at === i))
          add("TND.PARALLEL", sev("TND.PARALLEL"), i + 1, nm, u === "5" ? "fifths" : "octaves");
      if (a === "lower" && b === "upper" && w && t2 % p === 0 && m === "similar") {
        const ok = w === "8" && step(hi1.pitch, hi2.pitch) && !step(lo1.pitch, lo2.pitch);
        if (!ok)
          add(
            "TN2.PERFECT.DIRECT",
            sev("TN2.PERFECT.DIRECT"),
            i + 1,
            nm,
            `similar motion into a ${w === "5" ? "fifth" : "octave"}`,
          ); // p.21
      }
    }
  }

  // ---- the shared pulse (pp.77, 145, 161) ---------------------------------------------------
  const reading = rd;
  if (kind === "suspension") return { findings: F, reading, suspensions: found };
  const starts = new Set(attacks);
  const opening = Math.max(...VOICES.map((v) => inp.opening?.[v] ?? 0));
  const gaps: number[][] = [];
  let run: number[] = [];
  for (let t = opening; t < (n - 1) * p; t++) {
    if (starts.has(t)) {
      if (run.length) gaps.push(run);
      run = [];
    } else run.push(t);
  }
  if (run.length) gaps.push(run);
  for (const g of gaps) {
    const kase = g.length > 1 ? "long" : "brief";
    add(
      "TND.PULSE.GAP",
      sev("TND.PULSE.GAP", kase),
      beatOf(g[0] as number) + 1,
      "",
      `${g.length} pulse${g.length > 1 ? "s" : ""} without a note`,
      kase,
    );
  }
  if (kind === "middle") return { findings: F, reading, suspensions: found };

  const moves = (v: Voice3, i: number) =>
    notes[v].filter((nt) => i * p <= nt.start && nt.start < (i + 1) * p).length > 1;
  const movers = Array.from({ length: n - 1 }, (_, i) => VOICES.filter((v) => moves(v, i)));
  const active = new Set(movers.flatMap((m) => m.filter(editing)));
  if (!fragment && n > 2 && active.size <= 1)
    add("TND.UNDIVIDED", sev("TND.UNDIVIDED"), 1, "", "one voice carries all the motion");
  const single = movers.map((m) => (m.length === 1 ? (m[0] as Voice3) : null));
  let i = 0;
  while (i + 3 < single.length) {
    let j = i + 1;
    // two voices taking turns, beat by beat (three voices in rotation are not "mechanical")
    while (
      j < single.length &&
      single[j] !== null &&
      single[j - 1] !== null &&
      single[j] !== single[j - 1] &&
      (j - i < 2 || single[j] === single[j - 2])
    )
      j++;
    if (single[i] !== null && j - i >= 4) {
      add("TND.ALTERNATION", sev("TND.ALTERNATION"), i + 1, "", `beats ${i + 1}-${j}`); // p.77
      i = j;
    } else i++;
  }
  let allRun = 0;
  for (let k = 0; k < n; k++) {
    const allm = k < n - 1 && (movers[k] as Voice3[]).length === 3;
    if (allm) allRun++;
    else {
      if (allRun >= p3.kennan_all_move_beats)
        add("T3K.ALL_MOVE", p3.kennan_all_move, k - allRun + 1, "", `${allRun} beats`); // p.145
      allRun = 0;
    }
  }
  return { findings: F, reading, suspensions: found };
}
