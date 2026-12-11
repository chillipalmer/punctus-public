/**
 * Three voices note against note on the score model (rulebook-three-voice.md): the voices in
 * notated order are upper, middle and lower, one note in each bar (modal) or beat (tonal), and
 * the exercise's cantus is one of them. Runs the engine (engine.ts) and turns its findings into
 * the app's findings, pointing at the notes of the voice or pair each one is about.
 */
import { add, rat } from "../../music/rational";
import { eq } from "../../music/rational";
import type { NoteRef, Score, Voice } from "../../model/types";
import type { Pitch } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import type { Finding } from "../types";
import { label } from "../tonal/harmony";
import { keyOf } from "../tonal/key";
import { pinsOf, severityOf, strengths } from "../tonal/score";
import { analyseModal3, analyseTonal3, type Finding3, type Lines, type Reading3 } from "./engine";
import { analyseSpecies3, type EvS, type MovingSpecies } from "./species";
import { analyseMixed3 } from "./mixed";
import { evsOfVoice } from "../../model/threeSpecies";
import { judgesThree, params3v, type Params3, type Voice3 } from "./params";

export const THREE_RULE_VERSION = "0.1.0";
export const VOICE_ORDER: readonly Voice3[] = ["upper", "middle", "lower"];

/** Strong and weak beats from the metre and the shape of the bars (tn_reference.beat_strength). */
export function beatStrength(metre: string, shape: readonly number[]): ("S" | "s" | "w")[] {
  const beats = metre === "C" ? 4 : Number(metre.split("/")[0]);
  const out: ("S" | "s" | "w")[] = [];
  shape.forEach((count, b) => {
    const offset = b === 0 && count < beats ? beats - count : 0;
    for (let k = 0; k < count; k++) {
      const pos = k + offset;
      out.push(pos === 0 ? "S" : beats === 4 && pos === 2 ? "s" : "w");
    }
  });
  return out;
}

/** Is this a three-voice exercise? */
export const isThree = (score: Score): boolean =>
  score.voices.length === 3 && score.context?.type === "compose-counterpoint";

/** The written part a voice is: the score lists them top first. */
export function partOf(score: Score, voiceId: string): Voice3 | null {
  const i = score.voices.findIndex((v) => v.id === voiceId);
  return VOICE_ORDER[i] ?? null;
}

/** "the middle voice". */
export const PART_NAME: Record<Voice3, string> = {
  upper: "upper voice",
  middle: "middle voice",
  lower: "lower voice",
};

export interface ThreeAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  /** Tonal: the reading per beat (null: no reading yet). */
  reading: (Reading3 | null)[];
  /** Tonal: which beats have all three notes. */
  have: boolean[];
  unsupported?: string;
}

const pitchesOf = (v: Voice): (Pitch | null)[] =>
  v.events.map((e) => (e.kind === "note" ? e.pitch : null));

/** The three-voice settings of a score's profile, with its changes. */
export const params3Of = (profile: ResolvedProfile): Params3 =>
  params3v(profile.id, profile.species["3v"] ?? {});

/** Where a finding ends, in bars or beats (the engine gives where it starts). */
function endOf(f: Finding3, n: number): number {
  if (f.end !== undefined) return Math.min(f.end, n);
  if (f.rule === "T3.TRIAD.SHARE") return n;
  if (f.rule === "T3.SPACING.UPPER") return Math.min(n, f.at + Number(f.detail.split(" ")[0]) - 1);
  if (
    f.rule.startsWith("T3.PERFECT.") ||
    f.rule === "T3.CROSS_RELATION" ||
    f.rule === "T3.OVERLAP" ||
    f.rule === "T3.CAD.CLAUSULA" ||
    f.rule === "T3.CAD.LEADING_TONE" ||
    f.rule === "TN.PERFECT.DIM_TO_PERFECT" ||
    f.rule === "TN.MEL.REPEAT" ||
    f.rule === "TN.MEL.INTERVAL" ||
    f.rule === "TN.MINOR.SIX_SEVEN" ||
    f.rule === "TN3.MEL.REPEAT_MIDDLE"
  )
    return Math.min(n, f.at + 1);
  return f.at;
}

/** The engine's input from a score, or why it cannot be judged. */
function linesOf(score: Score): { lines: Lines; cf: Voice3; n: number } | string {
  const ex = score.context;
  if (!ex) return "free studio work is not analysed";
  const [u, m, l] = score.voices as [Voice, Voice, Voice];
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICE_ORDER[cfIdx];
  if (!cf) return "no cantus voice";
  const ref = u.events;
  for (const v of [m, l])
    if (
      v.events.length !== ref.length ||
      v.events.some((e, i) => {
        const o = ref[i];
        return !o || !eq(e.onset, o.onset) || !eq(e.duration, o.duration);
      })
    )
      return "each voice needs one note for each cantus note";
  if (
    score.voices.some((v) =>
      v.events.some((e) => e.kind === "rest" || (e.kind === "note" && e.tieToNext)),
    )
  )
    return "note against note has no rests or ties";
  return {
    lines: { upper: pitchesOf(u), middle: pitchesOf(m), lower: pitchesOf(l) },
    cf,
    n: ref.length,
  };
}

/** The rules of three voices on a score. */
export function analyseThreeScore(score: Score, profile: ResolvedProfile): ThreeAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!judgesThree(profile.id))
    return {
      ...none,
      unsupported:
        "three voices are judged by Fux's rules, the strict rules or Kennan's: choose one of them in Settings",
    };
  const p = params3Of(profile);
  if (p.family === "modal" && score.frame.kind !== "mode")
    return { ...none, unsupported: "these rules judge modal exercises: choose a modal one" };
  if (p.family === "tonal" && score.frame.kind !== "key")
    return {
      ...none,
      unsupported:
        "this exercise is modal, and the Tonal (Kennan) rules judge major and minor keys: choose one of their exercises",
    };
  const sp = score.context?.species;
  if (sp === 2 || sp === 3 || sp === 4 || sp === 5) {
    if (p.family !== "modal" || score.frame.kind !== "mode")
      return {
        ...none,
        unsupported: "three voices in the later species are judged by Fux's rules",
      };
    if (score.context?.halvesVoiceId) return analyseMixedScore(score, profile, p);
    return analyseSpeciesScore(score, profile, p, sp);
  }
  const got = linesOf(score);
  if (typeof got === "string") return { ...none, unsupported: got };
  const { lines, cf, n } = got;
  const fragment = score.context?.fragment ?? false;
  const cantus = score.voices[VOICE_ORDER.indexOf(cf)] as Voice;
  const have = Array.from(
    { length: n },
    (_, i) => !!lines.upper[i] && !!lines.middle[i] && !!lines.lower[i],
  );
  let F: Finding3[];
  let reading: (Reading3 | null)[] = [];
  if (p.family === "modal") {
    if (score.frame.kind !== "mode") return { ...none, unsupported: "no mode" };
    F = analyseModal3(score.frame.final, lines, cf, p, profile, fragment);
  } else {
    if (score.frame.kind !== "key") return { ...none, unsupported: "no key" };
    const r = analyseTonal3(
      {
        key: keyOf(score.frame),
        strength: strengths(score, cantus),
        lines,
        cf,
        pins: pinsOf(cantus),
        fragment,
      },
      p,
      profile,
      severityOf(profile),
    );
    F = r.findings;
    reading = r.reading ?? partialReading3(score, profile, lines, cf, have);
  }
  const findings = F.map((f) => toFinding(score, f, n));
  const complete = have.every(Boolean);
  const deferred =
    !complete && !fragment
      ? [
          p.family === "tonal"
            ? { ruleId: "TN.HARM", needs: "every beat" }
            : { ruleId: "T3.CLOSE", needs: "all three voices" },
        ]
      : [];
  return { findings, deferred, reading, have };
}

/** Numerals while the student writes: each filled run of beats read on its own. */
function partialReading3(
  score: Score,
  profile: ResolvedProfile,
  lines: Lines,
  cf: Voice3,
  have: readonly boolean[],
): (Reading3 | null)[] {
  if (score.frame.kind !== "key") return [];
  const cantus = score.voices[VOICE_ORDER.indexOf(cf)] as Voice;
  const strength = strengths(score, cantus);
  const pins = pinsOf(cantus);
  const out: (Reading3 | null)[] = have.map(() => null);
  const p = params3Of(profile);
  let i = 0;
  while (i < have.length) {
    if (!have[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < have.length && have[j]) j++;
    const slice = (xs: readonly (Pitch | null)[]) => xs.slice(i, j);
    const r = analyseTonal3(
      {
        key: keyOf(score.frame),
        strength: strength.slice(i, j),
        lines: {
          upper: slice(lines.upper),
          middle: slice(lines.middle),
          lower: slice(lines.lower),
        },
        cf,
        pins: pins.slice(i, j),
        fragment: true,
      },
      p,
      profile,
      severityOf(profile),
    );
    r.reading?.forEach((x, k) => (out[i + k] = x));
    i = j;
  }
  return out;
}

/** The voices a finding names: one, a pair, or all three. */
function voicesOf(score: Score, f: Finding3): Voice[] {
  const parts = f.voices ? (f.voices.split("-") as Voice3[]) : VOICE_ORDER;
  return VOICE_ORDER.filter((v) => parts.includes(v)).map(
    (v) => score.voices[VOICE_ORDER.indexOf(v)] as Voice,
  );
}

function toFinding(score: Score, f: Finding3, n: number): Finding {
  const end = endOf(f, n);
  const voices = voicesOf(score, f);
  const ref = score.voices[0] as Voice;
  const first = ref.events[f.at - 1];
  const last = ref.events[end - 1];
  const notes: NoteRef[] = [];
  for (const v of voices)
    for (let b = f.at; b <= end; b++) {
      const e = v.events[b - 1];
      if (e?.kind === "note") notes.push({ voiceId: v.id, eventId: e.id });
    }
  return {
    id: "",
    ruleId: f.rule,
    ruleVersion: THREE_RULE_VERSION,
    severity: f.severity,
    origin: "style",
    status: "confirmed",
    bars: [f.at, end],
    span: {
      start: first?.onset ?? rat(0),
      end: last ? add(last.onset, last.duration) : rat(0),
      notes,
      voices: voices.map((v) => v.id),
    },
    ...(f.case === undefined ? {} : { case: f.case }),
    message: { key: f.rule, args: { detail: f.detail, start: f.at, end } },
  };
}

/** The numerals of a three-voice tonal score, per beat. */
export const numerals3 = (reading: readonly (Reading3 | null)[], have: readonly boolean[]) =>
  have.map((h, i) => (h ? (reading[i] ? label(reading[i] as Reading3) : "?") : null));

/** The moving voice of a three-voice exercise in species 2-5: as the exercise names it, else the
 * added voice with notes shorter than a bar. */
export function movingPart(score: Score): Voice3 | null {
  const id = score.context?.movingVoiceId;
  if (id) return partOf(score, id);
  const cf = score.context?.cantusVoiceId;
  const i = score.voices.findIndex(
    (v) => v.id !== cf && v.role !== "cantus" && v.events.some((e) => e.duration.n < e.duration.d),
  );
  return VOICE_ORDER[i] ?? null;
}

/** Three voices with one moving in species 2-5 (species.ts) on a score. */
function analyseSpeciesScore(
  score: Score,
  profile: ResolvedProfile,
  p: Params3,
  species: MovingSpecies,
): ThreeAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  const ex = score.context;
  if (!ex || score.frame.kind !== "mode") return { ...none, unsupported: "no mode" };
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICE_ORDER[cfIdx];
  const mv = movingPart(score);
  if (!cf || !mv || mv === cf) return { ...none, unsupported: "no moving voice" };
  const n = (score.voices[cfIdx] as Voice).events.length;
  const voices = {} as Record<Voice3, EvS[]>;
  for (const [k, v] of score.voices.entries()) {
    const part = VOICE_ORDER[k] as Voice3;
    const evs = evsOfVoice(v, n);
    if (typeof evs === "string") return { ...none, unsupported: evs };
    if (part !== mv && (evs.length !== n || evs.some((e) => e.dur !== 8)))
      return { ...none, unsupported: "the voices beside the moving one have one whole note a bar" };
    voices[part] = evs;
  }
  const fragment = ex.fragment ?? false;
  const F = analyseSpecies3(
    { final: score.frame.final, species, voices, moving: mv, cf, fragment },
    p,
    profile,
  );
  const findings = F.map((f) => toFindingByBar(score, f, n));
  const have = Array.from({ length: n }, (_, i) =>
    VOICE_ORDER.every((v) =>
      voices[v].filter((e) => e.bar === i).every((e) => e.pitch !== null || e.rest),
    ),
  );
  const complete = have.every(Boolean);
  const deferred =
    !complete && !fragment ? [{ ruleId: "T3.CLOSE", needs: "all three voices" }] : [];
  return { findings, deferred, reading: [], have };
}

/** Fux's mixed values (mixed.ts) on a score: quarters, half notes and the cantus. */
function analyseMixedScore(score: Score, profile: ResolvedProfile, p: Params3): ThreeAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  const ex = score.context;
  if (!ex || score.frame.kind !== "mode") return { ...none, unsupported: "no mode" };
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICE_ORDER[cfIdx];
  const q = ex.movingVoiceId ? partOf(score, ex.movingVoiceId) : null;
  const h = ex.halvesVoiceId ? partOf(score, ex.halvesVoiceId) : null;
  if (!cf || !q || !h || new Set([cf, q, h]).size !== 3)
    return { ...none, unsupported: "no moving voices" };
  const n = (score.voices[cfIdx] as Voice).events.length;
  const voices = {} as Record<Voice3, EvS[]>;
  for (const [k, v] of score.voices.entries()) {
    const part = VOICE_ORDER[k] as Voice3;
    const evs = evsOfVoice(v, n);
    if (typeof evs === "string") return { ...none, unsupported: evs };
    if (part === cf && (evs.length !== n || evs.some((e) => e.dur !== 8)))
      return { ...none, unsupported: "the cantus has one whole note a bar" };
    voices[part] = evs;
  }
  const fragment = ex.fragment ?? false;
  const F = analyseMixed3(
    { final: score.frame.final, voices, quarters: q, halves: h, cf, fragment },
    p,
    profile,
  );
  const findings = F.map((f) => toFindingByBar(score, f, n));
  const have = Array.from({ length: n }, (_, i) =>
    VOICE_ORDER.every((v) =>
      voices[v].filter((e) => e.bar === i).every((e) => e.pitch !== null || e.rest),
    ),
  );
  const complete = have.every(Boolean);
  const deferred =
    !complete && !fragment ? [{ ruleId: "T3.CLOSE", needs: "all three voices" }] : [];
  return { findings, deferred, reading: [], have };
}

/** A finding of species.ts on the score: the notes of its voices in its bars. */
function toFindingByBar(score: Score, f: Finding3, n: number): Finding {
  const end = endOf(f, n);
  const voices = voicesOf(score, f);
  const first = f.from ?? f.at;
  const last = f.from !== undefined ? f.at : end;
  const inBars = (e: { onset: { n: number; d: number } }) => {
    const bar = Math.floor(e.onset.n / e.onset.d) + 1;
    return bar >= first && bar <= last;
  };
  const mvId = score.context?.movingVoiceId;
  const at = (e: { onset: { n: number; d: number } }) => {
    const t = (e.onset.n * 8) / e.onset.d;
    return { bar: Math.floor(t / 8), pos: t % 8 };
  };
  const marked = (e: { onset: { n: number; d: number } }) =>
    (f.marks ?? []).some((m) => m.bar === at(e).bar && m.pos === at(e).pos);
  const notes: NoteRef[] = [];
  for (const v of voices)
    for (const e of v.events) {
      if (e.kind !== "note") continue;
      if (f.marks && v.id === mvId ? marked(e) : inBars(e))
        notes.push({ voiceId: v.id, eventId: e.id });
    }
  return {
    id: "",
    ruleId: f.rule,
    ruleVersion: THREE_RULE_VERSION,
    severity: f.severity,
    origin: "style",
    status: "confirmed",
    bars: [f.from ?? f.at, f.from !== undefined ? f.at : end],
    span: {
      start: rat((f.from ?? f.at) - 1),
      end: rat(f.from !== undefined ? f.at : end),
      notes,
      voices: voices.map((v) => v.id),
    },
    ...(f.case === undefined ? {} : { case: f.case }),
    message: { key: f.rule, args: { detail: f.detail, start: f.at, end } },
  };
}
