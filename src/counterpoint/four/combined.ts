/**
 * Four voices, the species combined (rulebook-four-voice-combined.md, Fux Fig.204, Mann p.137):
 * the cantus in whole notes, the other three voices in half notes, quarters and ligatures, one
 * each. Mirrors tools/t4c_reference.py, because the differential test compares the two.
 *
 *   1. each moving voice against the cantus by its own species, the lowest of the other two added
 *      voices (as they sound where the judged note is struck) taken as the floor;
 *   2. each pair of moving voices (T4C.*);
 *   3. the four-voice rules on every attack of any voice (engine.ts).
 */
import {
  classify,
  classifyOver,
  interval,
  intervalName,
  melodic,
  motion,
  perfectClass,
} from "../../music/intervals";
import { midi, parsePitch, pitch, pitchName, type Pitch, type Step } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Params2 } from "../second/params";
import type { Params3 as Params3S } from "../third/params";
import { clausula, type Finding3 } from "../three/engine";
import type { Sev } from "../three/params";
import {
  accentedSimilar,
  DROP,
  eventAt,
  lastNote,
  LINE,
  speciesBars,
  speciesParams,
  starts,
  twoVoice,
  UNIT,
  type EvS,
  type MovingSpecies,
} from "../three/species";
import {
  crossing4,
  fictaJudged4,
  floorMode,
  fullTriad4,
  lowest4,
  ORDER4,
  PAIRS4,
  pairName4,
  penultWhole,
  progression4,
  quarterRun,
  sounding4,
  VOICES4,
  type Moment4,
  type Snd4,
} from "./engine";
import type { Params4, Voice4 } from "./params";

/** The species an added voice takes in the combined exercise. */
export type CombinedSpecies = 2 | 3 | 4;
const SPECIES_NAME: Record<CombinedSpecies, string> = {
  2: "half notes",
  3: "quarters",
  4: "ligatures",
};
const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
type Mark = { bar: number; pos: number };

export interface CombinedInput {
  final: Step;
  voices: Readonly<Record<Voice4, readonly EvS[]>>;
  cf: Voice4;
  /** Each added voice's species. */
  species: Readonly<Partial<Record<Voice4, CombinedSpecies>>>;
  fragment?: boolean;
}

const stepBetween = (a: Pitch | null, b: Pitch | null) => !!a && !!b && melodic(a, b).size === 2;

/** The tied note e: is the next attack in its voice a step down? */
function resolvesDown(evs: readonly EvS[], e: EvS): boolean {
  const k = evs.indexOf(e);
  const nxt = evs.slice(k + 1).find((x) => !x.tied);
  return (
    !!nxt &&
    !!nxt.pitch &&
    !!e.pitch &&
    midi(nxt.pitch) < midi(e.pitch) &&
    stepBetween(e.pitch, nxt.pitch)
  );
}

/** A weak-beat dissonance its species allows (t4c_reference.weak_licensed): in the quarters, off
 * the downbeat, a passing note, lower neighbour or cambiata; in the half notes, the second half
 * reached and left by step in one direction. Never the ligatures' struck note. */
function weakLicensed(vevs: readonly EvS[], e: EvS, sp: CombinedSpecies, sp3: Params3S): boolean {
  if (e.pos === 0 || e.tied || sp === 4 || !e.pitch) return false;
  const xn = vevs.filter((x) => !x.tied);
  const k = xn.indexOf(e);
  const prev = xn[k - 1]?.pitch ?? null;
  const nxt = xn[k + 1]?.pitch ?? null;
  if (!prev || !nxt) return false;
  const a = melodic(prev, e.pitch);
  const b = melodic(e.pitch, nxt);
  if (a.size === 2 && b.size === 2 && a.direction === b.direction) return true;
  if (sp === 2) return false;
  if (
    a.size === 2 &&
    b.size === 2 &&
    a.direction < 0 &&
    b.direction > 0 &&
    (sp3.dissonant_neighbour === "lower" || sp3.dissonant_neighbour === "both")
  )
    return true;
  const after = xn[k + 2]?.pitch ?? null;
  if (a.size === 2 && a.direction < 0 && b.size === 3 && b.direction < 0 && after) {
    const c = melodic(nxt, after);
    if (c.size === 2 && c.direction > 0) return true;
  }
  return false;
}

/** Fux's combined species in four voices (t4c_reference.analyse). */
export function analyseCombined4(
  inp: CombinedInput,
  p: Params4,
  profile: ResolvedProfile,
): Finding3[] {
  const { final, voices: evs, cf } = inp;
  const fragment = inp.fragment ?? false;
  const p3 = p.base;
  const F: Finding3[] = [];
  const add = (
    rule: string,
    sev: Sev | "",
    at: number,
    vv = "",
    detail = "",
    marks?: readonly Mark[],
    end?: number,
    from?: number,
  ) => {
    if (sev && sev !== "off")
      F.push({
        rule,
        severity: sev,
        at,
        voices: vv,
        detail,
        ...(marks?.length ? { marks } : {}),
        ...(end !== undefined && end > at ? { end } : {}),
        ...(from !== undefined ? { from } : {}),
      });
  };
  const movers = VOICES4.filter((v) => v !== cf);
  const spOf = (v: Voice4) => inp.species[v] as CombinedSpecies;
  if (movers.some((v) => ![2, 3, 4].includes(inp.species[v] ?? 0)))
    throw new RangeError("each added voice takes species 2, 3 or 4");
  const n = evs[cf].length;
  const cline = evs[cf].map((e) => e.pitch);
  const finalPc = pcOf(pitch(final, 0, 4));
  const complete =
    !fragment && VOICES4.every((v) => evs[v].every((e) => e.pitch !== null || e.rest));
  const mode = floorMode(p);

  const times = [
    ...new Set(
      VOICES4.flatMap((v) => evs[v].filter((e) => !e.tied).map((e) => e.bar * UNIT + e.pos)),
    ),
  ].sort((a, b) => a - b);
  const moments: Moment4[] = [];
  for (const t of times) {
    const bar = Math.floor(t / UNIT);
    const pos = t % UNIT;
    if (bar >= n) continue;
    const snd = {} as Snd4;
    for (const v of VOICES4) {
      const e = eventAt(evs[v], bar, pos);
      snd[v] = e && !e.rest ? e.pitch : null;
    }
    moments.push({ bar, pos, snd });
  }
  const pitchAt = (v: Voice4, bar: number, pos: number) => {
    const e = eventAt(evs[v], bar, pos);
    return e && !e.rest ? e.pitch : null;
  };
  const floorOf = (vs: readonly Voice4[], bar: number, pos: number) =>
    lowest4(vs.flatMap((x) => (pitchAt(x, bar, pos) ? [pitchAt(x, bar, pos) as Pitch] : [])));

  // ---- layer 1: each moving voice against the cantus -----------------------------------------
  for (const mv of movers) {
    const sp = spOf(mv);
    const others = movers.filter((x) => x !== mv);
    const spp = speciesParams(sp as MovingSpecies, profile, p3);
    const sbars = speciesBars(evs[mv], sp as MovingSpecies);
    const ligatures =
      sp === 2 || sp === 3 ? evs[mv].filter((e) => e.tied && e.pos === 0).map((e) => e.bar) : [];
    const position = ORDER4[cf] > ORDER4[mv] ? "lower" : "upper";
    const found = twoVoice(sp as MovingSpecies, final, cline, sbars, position, fragment, spp, {
      pitches: [],
      tritone: mode,
      at: (bar, eighth) => floorOf(others, bar, eighth),
    });
    for (const f of found) {
      if (starts(f.rule, DROP)) continue;
      const b = (f.bars[0] as number) - 1;
      if (
        ligatures.includes(b) &&
        [
          "CP2.VERT.DOWNBEAT_DISSONANCE",
          "CP2.MEL.REPEAT",
          "MEL.REPEAT.NOTE",
          "CP3.VERT.DOWNBEAT_DISSONANCE",
          "CP3.MEL.REPEAT",
        ].includes(f.rule)
      )
        continue;
      if (
        ligatures.includes(b + 1) &&
        ["MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"].includes(f.rule)
      )
        continue;
      if (sp === 4 && f.rule === "CP4.RHYTHM.REST") continue;
      if (
        sp === 4 &&
        f.rule === "CP4.RHYTHM.OPEN_REST" &&
        evs[mv].some((e) => e.rest && e.bar === 0)
      )
        continue;
      if ((f.rule === "CP2.RHYTHM.WHOLE_NOTE" || f.rule === "CP3.RHYTHM.BAR") && b === n - 2) {
        add("T4S.PENULT.WHOLE", p.penult_whole, b + 1, mv, "a whole note in the next-to-last bar");
        continue;
      }
      if (
        ["CP2.MEL.REPEAT", "CP3.MEL.REPEAT", "MEL.REPEAT.NOTE"].includes(f.rule) &&
        b === n - 2 &&
        penultWhole(evs[mv], b)
      )
        continue;
      if (
        f.rule === "CP3.VERT.THIRD_BEAT" &&
        f.detail.includes("without consonant neighbours") &&
        quarterRun(evs[mv], b)
      ) {
        add("T4S.QUARTER.RUN", p.quarter_run, b + 1, pairName4(mv, cf), f.detail, f.marks);
        continue;
      }
      let sev: Sev = f.severity;
      if (
        (f.rule.startsWith("MEL.REPEAT") || f.rule.startsWith("CP2.MEL.REPEAT")) &&
        p3.repeat === "off" &&
        sev !== "error"
      )
        continue;
      const relax = p3.line_relax[f.rule];
      if (relax && sev !== "error") sev = relax;
      if (f.rule === "MEL.FLAT.MIXED" && p.combined_flat_mixed) sev = p.combined_flat_mixed;
      if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
        const kept = fictaJudged4(f.bars[0] as number, f.severity, evs, mv, p3.ficta_step_up, n);
        if (kept === null) continue;
        sev = kept;
      }
      const vv = starts(f.rule, LINE) ? mv : pairName4(mv, cf);
      add(f.rule, sev, f.bars[0] as number, vv, f.detail, f.marks, f.bars[1]);
    }
    if (sp === 2) {
      const s2 = spp as Params2;
      accentedSimilar(evs[mv], cline, n, s2, (b1, d) =>
        add(
          "CP2.PERFECT.ACCENTED",
          s2.accented_perfects,
          b1,
          pairName4(mv, cf),
          d,
          [
            { bar: b1 - 1, pos: 0 },
            { bar: b1, pos: 0 },
          ],
          b1 + 1,
        ),
      );
    }
    for (const lb of ligatures)
      if (!p3.ligature_bars.includes(n - lb))
        add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence");
    for (const e of evs[mv]) {
      if (sp === 4 && e.rest && e.bar > 0) add("T3S.SYNC.REST", p3.sync_rest, e.bar + 1, mv);
      if (sp === 4 && e.rest && e.bar === 0 && e.dur === UNIT)
        add("T3S.SYNC.OPEN_BAR_REST", p3.open_bar_rest, 1, mv);
    }
  }

  // ---- layer 2: each pair of moving voices ---------------------------------------------------
  const sp3 = speciesParams(3, profile, p3) as Params3S;
  const seen = new Set<string>();
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));
  for (let i = 0; i < movers.length; i++)
    for (let j = i + 1; j < movers.length; j++) {
      const a = movers[i] as Voice4;
      const b = movers[j] as Voice4;
      const name = pairName4(a, b);
      for (const [x, y] of [
        [a, b],
        [b, a],
      ] as const) {
        const xn = evs[x].filter((e) => !e.tied);
        xn.forEach((e, k) => {
          if (!e.pitch || e.rest || e.bar >= n) return;
          const ye = eventAt(evs[y], e.bar, e.pos);
          if (!ye || !ye.pitch || ye.rest) return;
          const under = floorOf(
            VOICES4.filter((v) => v !== x && v !== y),
            e.bar,
            e.pos,
          );
          const iv = interval(e.pitch, ye.pitch);
          if (classifyOver(iv, e.pitch, ye.pitch, under, mode) !== "dissonant") return;
          if (
            weakLicensed(evs[x], e, spOf(x), sp3) ||
            (!ye.tied && weakLicensed(evs[y], ye, spOf(y), sp3))
          )
            return;
          const marks: Mark[] = [{ bar: e.bar, pos: e.pos }];
          const struck = ye.bar * UNIT + ye.pos === e.bar * UNIT + e.pos && !ye.tied;
          if (struck) {
            if (once(`${e.bar}:${e.pos}:${name}`))
              add(
                "T4C.VERT.STRUCK",
                p.combined_struck_dissonance,
                e.bar + 1,
                name,
                intervalName(iv),
                marks,
              );
            return;
          }
          if (ye.tied && resolvesDown(evs[y], ye)) return;
          if (ye.tied && e.pos === 0) {
            if (once(`${e.bar}s${y}`))
              add(
                "T4C.SUSP.RESOLUTION",
                p.combined_susp_resolution,
                e.bar + 1,
                name,
                `${pitchName(ye.pitch)} tied over, dissonant against ${pitchName(e.pitch)}, does not resolve down by step`,
                marks,
              );
            return;
          }
          if (fragment && k + 1 >= xn.length) return;
          if (once(`${e.bar}:${e.pos}:${name}`))
            add(
              "T4C.VERT.HELD",
              p.combined_held_dissonance,
              e.bar + 1,
              name,
              `${pitchName(e.pitch)} in the ${SPECIES_NAME[spOf(x)]} against ${pitchName(ye.pitch)} held in the ${SPECIES_NAME[spOf(y)]}`,
              marks,
            );
        });
      }
      // the same perfect consonance on shared attacks half a bar apart
      const attacks = (v: Voice4, bar: number, pos: number) =>
        evs[v].some((z) => z.bar === bar && z.pos === pos && !z.tied);
      const shared = moments.filter(
        (m) => m.snd[a] && m.snd[b] && attacks(a, m.bar, m.pos) && attacks(b, m.bar, m.pos),
      );
      const fast = spOf(a) === 3 ? a : spOf(b) === 3 ? b : spOf(a) <= spOf(b) ? a : (b as Voice4);
      for (let k = 0; k + 1 < shared.length; k++) {
        const m1 = shared[k] as Moment4;
        const m2 = shared[k + 1] as Moment4;
        const t1 = m1.bar * UNIT + m1.pos;
        const t2 = m2.bar * UNIT + m2.pos;
        if (t2 - t1 !== UNIT / 2) continue;
        const [a1, b1, a2, b2] = [m1.snd[a], m1.snd[b], m2.snd[a], m2.snd[b]] as Pitch[];
        const i1 = interval(a1 as Pitch, b1 as Pitch);
        const i2 = interval(a2 as Pitch, b2 as Pitch);
        const c1 = perfectClass(i1);
        const c2 = perfectClass(i2);
        if (!c2 || c1 !== c2) continue;
        const mo = motion(a1 as Pitch, b1 as Pitch, a2 as Pitch, b2 as Pitch);
        if (mo !== "similar" && mo !== "parallel") continue;
        const span = evs[fast]
          .filter(
            (z) => !z.tied && z.pitch && z.bar * UNIT + z.pos >= t1 && z.bar * UNIT + z.pos <= t2,
          )
          .map((z) => z.pitch as Pitch);
        let leap = 0;
        for (let q = 0; q + 1 < span.length; q++)
          leap = Math.max(leap, melodic(span[q] as Pitch, span[q + 1] as Pitch).size);
        if (p.combined_struck_save_leap && leap >= p.combined_struck_save_leap) continue;
        add(
          "T4C.PERFECT.STRUCK",
          p.combined_struck_perfects,
          m2.bar + 1,
          name,
          `${intervalName(i1)} -> ${intervalName(i2)}`,
          [
            { bar: m1.bar, pos: m1.pos },
            { bar: m2.bar, pos: m2.pos },
          ],
        );
      }
    }

  // ---- layer 3: verticals ---------------------------------------------------------------------
  for (const { bar, pos, snd } of moments) {
    const live = VOICES4.filter((v) => snd[v]);
    if (live.length !== 4) continue;
    const s = sounding4(snd);
    const [bv, bass] = s[0] as [Voice4, Pitch];
    const ups = s.slice(1);
    for (let i = 0; i < ups.length; i++)
      for (let j = i + 1; j < ups.length; j++) {
        const [v1, p1] = ups[i] as [Voice4, Pitch];
        const [v2, p2] = ups[j] as [Voice4, Pitch];
        const up = interval(p1, p2);
        if (
          (up.simple === 4 || up.simple === 5) &&
          (up.quality === "A" || up.quality === "d") &&
          up.semis % 12 === 6 &&
          classify(interval(bass, p1)) !== "dissonant" &&
          classify(interval(bass, p2)) !== "dissonant" &&
          once(`${bar}t${v1}${v2}`)
        )
          add(
            "T4.VERT.UPPER_TRITONE",
            p.upper_tritone,
            bar + 1,
            pairName4(v1, v2),
            intervalName(up),
          );
      }
    if (pos === 0 && ((0 < bar && bar < n - 1) || fragment))
      for (const [v1, v2] of PAIRS4)
        if (midi(snd[v1] as Pitch) === midi(snd[v2] as Pitch) && once(`${bar}u${v1}${v2}`))
          add("T4.VERT.UNISON", p3.unison, bar + 1, pairName4(v1, v2));
    if (pos === 0 && midi(bass) < midi(parsePitch(p.low_third_below)))
      for (const [v, x] of ups)
        if (interval(bass, x).size === 3 && once(`${bar}3`))
          add("T4.CHORD.LOW_THIRD", p.low_third, bar + 1, pairName4(bv, v));
  }
  progression4(moments, n, p, add, finalPc);
  crossing4(moments, p, add);

  // ---- the triad (on one of the first three quarters) -----------------------------------------
  let full = 0;
  let interior = 0;
  for (let i = 1; i < n - 1; i++) {
    const cand = moments
      .filter((m) => m.bar === i && (m.pos === 0 || m.pos === 2 || m.pos === 4))
      .map((m) => m.snd);
    if (!cand.length || cand.some((snd) => VOICES4.some((v) => !snd[v]))) continue;
    interior++;
    if (cand.some((snd) => fullTriad4(snd))) full++;
  }
  if (complete && interior && full / interior < p.combined_triad_share)
    add("T4.TRIAD.SHARE", p.triad_share_sev, 1, "", `${full}/${interior} bars with the full triad`);
  if (fragment) return F;

  // ---- opening --------------------------------------------------------------------------------
  const f0 = moments.find((m) => m.bar === 0)?.snd;
  if (f0) {
    const s0 = sounding4(f0);
    const base = s0[0];
    if (base) {
      if (pcOf(base[1]) !== finalPc) add("T4.OPEN.BASS", "error", 1, base[0], pitchName(base[1]));
      for (const [v, x] of s0.slice(1)) {
        const iv = interval(base[1], x);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T4.OPEN.INTERVAL", "error", 1, pairName4(base[0], v), intervalName(iv));
      }
    }
    for (const mv of movers) {
      const entry = evs[mv].find((e) => e.bar === 0 && e.pos > 0 && e.pitch) ?? null;
      if (!entry || !entry.pitch || f0[mv] || !base) continue;
      const low = base[1];
      if (midi(entry.pitch) < midi(low)) {
        if (pcOf(entry.pitch) !== finalPc)
          add("T4.OPEN.BASS", "error", 1, mv, pitchName(entry.pitch));
      } else {
        const iv = interval(low, entry.pitch);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T4.OPEN.INTERVAL", "error", 1, mv, intervalName(iv));
      }
    }
  }

  // ---- close and cadence ----------------------------------------------------------------------
  const last = {} as Record<Voice4, Pitch | null>;
  const pen = {} as Record<Voice4, Pitch | null>;
  for (const v of VOICES4) {
    last[v] = eventAt(evs[v], n - 1, 0)?.pitch ?? null;
    pen[v] = lastNote(evs[v], n - 2);
  }
  if (VOICES4.every((v) => last[v])) {
    const L = last as Record<Voice4, Pitch>;
    const s = sounding4(L);
    const [bv, bass] = s[0] as [Voice4, Pitch];
    if (pcOf(bass) !== finalPc) add("T4.CLOSE.BASS", "error", n, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (iv.simple === 3 && iv.quality === "m")
        add("T4.CLOSE.MINOR_THIRD", "error", n, pairName4(bv, v));
      else if (iv.simple === 3)
        add("T4.CLOSE.MAJOR_THIRD", p3.close_major_third, n, pairName4(bv, v));
      else if (perfectClass(iv) === null)
        add("T4.CLOSE.INTERVAL", "error", n, pairName4(bv, v), intervalName(iv));
    }
    if (VOICES4.every((v) => pen[v])) {
      const P = pen as Record<Voice4, Pitch>;
      if (!PAIRS4.some(([x, y]) => clausula(P[x], P[y], L[x], L[y], finalPc))) {
        const step = melodic(P[bv], L[bv]);
        const sev = step.size === 2 && step.direction < 0 ? p3.clausula_bass_step : "error";
        add("T4.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1");
      }
      const raise = CADENTIAL_RAISE[final];
      if (raise)
        for (const v of VOICES4) {
          const x = P[v];
          const y = L[v];
          if (pcOf(y) === finalPc && x.step === raise && x.alter === 0 && midi(y) > midi(x))
            add(
              "T4.CAD.LEADING_TONE",
              p3.leading_tone,
              n - 1,
              v,
              `${pitchName(x)} should be raised`,
            );
        }
    }
  }
  return F;
}
