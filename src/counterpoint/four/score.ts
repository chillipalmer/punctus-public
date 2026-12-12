/**
 * Four voices on the score model (rulebook-four-voice.md): the written parts in notated order are
 * soprano, alto, tenor and bass; one is the cantus. In species 2-5 one added voice moves
 * (`context.movingVoiceId`) and the others are in whole notes, which Fux sometimes divides into
 * two halves in the ligature and florid species. Runs the engine (engine.ts) and turns its
 * findings into the app's, pointing at the notes of the voice or pair each one is about.
 */
import { rat } from "../../music/rational";
import type { NoteRef, Score, Voice } from "../../model/types";
import { evsOfVoice } from "../../model/threeSpecies";
import type { ResolvedProfile } from "../profiles";
import type { Finding } from "../types";
import type { Finding3 } from "../three/engine";
import type { EvS, MovingSpecies } from "../three/species";
import { analyseCombined4, type CombinedSpecies } from "./combined";
import { analyseFour, VOICES4 } from "./engine";
import { judgesFour, params4v, type Params4, type Voice4 } from "./params";

export const FOUR_RULE_VERSION = "0.1.0";

/** Is this a four-voice exercise? */
export const isFour = (score: Score): boolean =>
  score.voices.length === 4 && score.context?.type === "compose-counterpoint";

/** The written part a voice is: the score lists them top first. */
export function partOf4(score: Score, voiceId: string): Voice4 | null {
  const i = score.voices.findIndex((v) => v.id === voiceId);
  return VOICES4[i] ?? null;
}

/** The four-voice settings of a score's profile, with its changes. */
export const params4Of = (profile: ResolvedProfile): Params4 =>
  params4v(profile.id, profile.species["4v"] ?? {});

export interface FourAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  /** Which bars have every voice written. */
  have: boolean[];
  unsupported?: string;
}

/** The moving voice of a four-voice exercise in species 2-5, as the exercise names it. */
export function movingPart4(score: Score): Voice4 | null {
  const id = score.context?.movingVoiceId;
  return id ? partOf4(score, id) : null;
}

/** The engine's input from a score, or why it cannot be judged. */
export function fourInput(
  score: Score,
): { voices: Record<Voice4, EvS[]>; cf: Voice4; mv: Voice4 | null; n: number } | string {
  const ex = score.context;
  if (!ex) return "free studio work is not analysed";
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICES4[cfIdx];
  if (!cf) return "no cantus voice";
  const sp = ex.species;
  const mv = sp === 2 || sp === 3 || sp === 4 || sp === 5 ? movingPart4(score) : null;
  if (mv === cf) return "the cantus does not move";
  const n = (score.voices[cfIdx] as Voice).events.length;
  const voices = {} as Record<Voice4, EvS[]>;
  for (const [k, v] of score.voices.entries()) {
    const part = VOICES4[k] as Voice4;
    const evs = evsOfVoice(v, n);
    if (typeof evs === "string") return evs;
    if (part === cf && (evs.length !== n || evs.some((e) => e.dur !== 8)))
      return "the cantus has one whole note a bar";
    if (part !== mv) {
      // a whole note a bar, or (Fux pp.129-130) two halves
      for (let b = 0; b < n; b++) {
        const inBar = evs.filter((e) => e.bar === b);
        if (!(inBar.length === 1 || (inBar.length === 2 && inBar.every((e) => e.dur === 4))))
          return mv
            ? "the voices beside the moving one have one whole note a bar (or two halves)"
            : "note against note has one whole note a bar in each voice";
      }
      if (!mv && evs.some((e) => e.dur !== 8))
        return "note against note has one whole note a bar in each voice";
      if (evs.some((e) => e.rest)) return "the whole-note voices do not rest";
    }
    voices[part] = evs;
  }
  return { voices, cf, mv, n };
}

/** Four voices, the species combined (Fux Fig.204): the cantus and the three added parts. */
export function combinedParts4(
  score: Score,
): { cf: Voice4; halves: Voice4; quarters: Voice4; ligatures: Voice4 } | null {
  const ex = score.context;
  if (!isFour(score) || !ex?.quartersVoiceId || !ex.halvesVoiceId || !ex.movingVoiceId) return null;
  const cfIdx = score.voices.findIndex(
    (v) => v.id === ex.cantusVoiceId || (!ex.cantusVoiceId && v.role === "cantus"),
  );
  const cf = VOICES4[cfIdx];
  const halves = partOf4(score, ex.halvesVoiceId);
  const quarters = partOf4(score, ex.quartersVoiceId);
  const ligatures = partOf4(score, ex.movingVoiceId);
  if (!cf || !halves || !quarters || !ligatures) return null;
  if (new Set([cf, halves, quarters, ligatures]).size !== 4) return null;
  return { cf, halves, quarters, ligatures };
}

/** Is this the combined species in four voices? */
export const isCombined4 = (score: Score): boolean => combinedParts4(score) !== null;

/** The combined species on a score (combined.ts). */
function analyseCombinedScore(score: Score, profile: ResolvedProfile): FourAnalysis {
  const none = { findings: [], deferred: [], have: [] };
  const parts = combinedParts4(score);
  if (!parts) return { ...none, unsupported: "no moving voices" };
  const { cf } = parts;
  const n = (score.voices[VOICES4.indexOf(cf)] as Voice).events.length;
  const voices = {} as Record<Voice4, EvS[]>;
  for (const [k, v] of score.voices.entries()) {
    const part = VOICES4[k] as Voice4;
    const evs = evsOfVoice(v, n);
    if (typeof evs === "string") return { ...none, unsupported: evs };
    if (part === cf && (evs.length !== n || evs.some((e) => e.dur !== 8)))
      return { ...none, unsupported: "the cantus has one whole note a bar" };
    voices[part] = evs;
  }
  const species: Partial<Record<Voice4, CombinedSpecies>> = {
    [parts.halves]: 2,
    [parts.quarters]: 3,
    [parts.ligatures]: 4,
  };
  const fragment = score.context?.fragment ?? false;
  const F = analyseCombined4(
    { final: score.frame.kind === "mode" ? score.frame.final : "D", voices, cf, species, fragment },
    params4Of(profile),
    profile,
  );
  const findings = F.map((f) => toFinding4(score, f, n));
  const have = Array.from({ length: n }, (_, i) =>
    VOICES4.every((v) =>
      voices[v].filter((e) => e.bar === i).every((e) => e.pitch !== null || e.rest),
    ),
  );
  const complete = have.every(Boolean);
  const deferred = !complete && !fragment ? [{ ruleId: "T4.CLOSE", needs: "all four voices" }] : [];
  return { findings, deferred, have };
}

/** The rules of four voices on a score. */
export function analyseFourScore(score: Score, profile: ResolvedProfile): FourAnalysis {
  const none = { findings: [], deferred: [], have: [] };
  if (!judgesFour(profile.id))
    return {
      ...none,
      unsupported:
        "four voices are judged by Fux's rules or the strict ones: choose one of them in Settings",
    };
  if (score.frame.kind !== "mode")
    return { ...none, unsupported: "these rules judge modal exercises: choose a modal one" };
  if (isCombined4(score)) return analyseCombinedScore(score, profile);
  const got = fourInput(score);
  if (typeof got === "string") return { ...none, unsupported: got };
  const { voices, cf, mv, n } = got;
  const sp = score.context?.species;
  const species = mv && (sp === 2 || sp === 3 || sp === 4 || sp === 5) ? sp : 1;
  const fragment = score.context?.fragment ?? false;
  const F = analyseFour(
    {
      final: score.frame.final,
      species: species as 1 | MovingSpecies,
      voices,
      cf,
      moving: mv,
      fragment,
    },
    params4Of(profile),
    profile,
  );
  const findings = F.map((f) => toFinding4(score, f, n));
  const have = Array.from({ length: n }, (_, i) =>
    VOICES4.every((v) =>
      voices[v].filter((e) => e.bar === i).every((e) => e.pitch !== null || e.rest),
    ),
  );
  const complete = have.every(Boolean);
  const deferred = !complete && !fragment ? [{ ruleId: "T4.CLOSE", needs: "all four voices" }] : [];
  return { findings, deferred, have };
}

/** Where a finding ends, in bars (the engine gives where it starts). */
function endOf(f: Finding3, n: number): number {
  if (f.end !== undefined) return Math.min(f.end, n);
  if (f.rule === "T4.TRIAD.SHARE") return n;
  if (f.rule === "T4.CAD.CLAUSULA" || f.rule === "T4.CAD.LEADING_TONE")
    return Math.min(n, f.at + 1);
  return f.at;
}

/** The voices a finding names: one, a pair, or all four. */
function voicesOf(score: Score, f: Finding3): Voice[] {
  const parts = f.voices ? (f.voices.split("-") as Voice4[]) : VOICES4;
  return VOICES4.filter((v) => parts.includes(v)).map(
    (v) => score.voices[VOICES4.indexOf(v)] as Voice,
  );
}

/** A finding of the engine on the score: the notes of its voices in its bars. */
function toFinding4(score: Score, f: Finding3, n: number): Finding {
  const end = endOf(f, n);
  const voices = voicesOf(score, f);
  const first = f.from ?? f.at;
  const last = f.from !== undefined ? f.at : end;
  const at = (e: { onset: { n: number; d: number } }) => {
    const t = (e.onset.n * 8) / e.onset.d;
    return { bar: Math.floor(t / 8), pos: t % 8 };
  };
  const inBars = (e: { onset: { n: number; d: number } }) => {
    const bar = at(e).bar + 1;
    return bar >= first && bar <= last;
  };
  // the voices whose notes a finding's marks point at: the moving one (in the combined species,
  // any added voice)
  const ex = score.context;
  const movers = new Set(
    [ex?.movingVoiceId, ex?.halvesVoiceId, ex?.quartersVoiceId].filter(Boolean),
  );
  const marked = (e: { onset: { n: number; d: number } }) =>
    (f.marks ?? []).some((m) => m.bar === at(e).bar && m.pos === at(e).pos);
  const notes: NoteRef[] = [];
  for (const v of voices)
    for (const e of v.events) {
      if (e.kind !== "note") continue;
      if (f.marks && movers.has(v.id) ? marked(e) : inBars(e))
        notes.push({ voiceId: v.id, eventId: e.id });
    }
  return {
    id: "",
    ruleId: f.rule,
    ruleVersion: FOUR_RULE_VERSION,
    severity: f.severity,
    origin: "style",
    status: "confirmed",
    bars: [first, last],
    span: {
      start: rat(first - 1),
      end: rat(last),
      notes,
      voices: voices.map((v) => v.id),
    },
    ...(f.case === undefined ? {} : { case: f.case }),
    message: { key: f.rule, args: { detail: f.detail, start: f.at, end } },
  };
}
