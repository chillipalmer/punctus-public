/**
 * Three voices with mixed values (rulebook-three-voice-mixed.md, Fux Fig.134, Mann p.93): one
 * added voice in quarters, the other in half notes, the cantus in whole notes. Mirrors
 * tools/t3m_reference.py, because the differential test compares the two.
 *
 *   1. each moving voice against the cantus by its own species (third for the quarters, second for
 *      the half notes), the other moving voice taken as the floor where the judged note is struck;
 *   2. the quarters against the half notes (T3M.*);
 *   3. the three-voice rules on every attack of any voice (species.ts).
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
import { midi, pitch, pitchName, type Pitch, type Step } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import { CADENTIAL_RAISE } from "../rules/util";
import type { Params2 } from "../second/params";
import type { Params3 as Params3S } from "../third/params";
import { clausula, hasFullTriad, PAIRS, pairName, VOICES, type Finding3 } from "./engine";
import type { Params3, Sev, Voice3 } from "./params";
import {
  accentedSimilar,
  crossing,
  DROP,
  eventAt,
  fictaJudged,
  lastNote,
  LINE,
  progression,
  soundingOf,
  speciesBars,
  speciesParams,
  starts,
  twoVoice,
  UNIT,
  verticalDissonant,
  type EvS,
  type Moment,
  type Snd,
} from "./species";

const pcOf = (x: Pitch) => ((midi(x) % 12) + 12) % 12;
type Mark = { bar: number; pos: number };

export interface MixedInput {
  final: Step;
  voices: Readonly<Record<Voice3, readonly EvS[]>>;
  /** The voice in quarters, the voice in half notes; the third is the cantus. */
  quarters: Voice3;
  halves: Voice3;
  cf: Voice3;
  fragment?: boolean;
}

/** A quarter dissonant against a held half note: a passing note, a lower neighbour where the
 * third species allows one (Fig.132 bar 10), or the cambiata (Fig.134 bars 8-9). */
function licensed(
  prev: Pitch | null,
  cur: Pitch,
  nxt: Pitch | null,
  after: Pitch | null,
  sp3: Params3S,
): boolean {
  if (!prev || !nxt) return false;
  const a = melodic(prev, cur);
  const b = melodic(cur, nxt);
  if (a.size === 2 && b.size === 2 && a.direction === b.direction) return true;
  if (
    a.size === 2 &&
    b.size === 2 &&
    a.direction < 0 &&
    b.direction > 0 &&
    (sp3.dissonant_neighbour === "lower" || sp3.dissonant_neighbour === "both")
  )
    return true;
  if (a.size === 2 && a.direction < 0 && b.size === 3 && b.direction < 0 && after) {
    const c = melodic(nxt, after);
    if (c.size === 2 && c.direction > 0) return true;
  }
  return false;
}

/** Fux's mixed values in three voices (t3m_reference.analyse). */
export function analyseMixed3(inp: MixedInput, p: Params3, profile: ResolvedProfile): Finding3[] {
  const { final, voices: evs, quarters: q, halves: h, cf } = inp;
  const fragment = inp.fragment ?? false;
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
  const n = evs[cf].length;
  const cline = evs[cf].map((e) => e.pitch);
  const finalPc = pcOf(pitch(final, 0, 4));
  const complete =
    !fragment && VOICES.every((v) => evs[v].every((e) => e.pitch !== null || e.rest));

  const times = [
    ...new Set(
      VOICES.flatMap((v) => evs[v].filter((e) => !e.tied).map((e) => e.bar * UNIT + e.pos)),
    ),
  ].sort((a, b) => a - b);
  const moments: Moment[] = [];
  for (const t of times) {
    const bar = Math.floor(t / UNIT);
    const pos = t % UNIT;
    if (bar >= n) continue;
    const snd = {} as Snd;
    for (const v of VOICES) {
      const e = eventAt(evs[v], bar, pos);
      snd[v] = e && !e.rest ? e.pitch : null;
    }
    moments.push({ bar, pos, snd });
  }
  const pitchAt = (v: Voice3, bar: number, pos: number) => {
    const e = eventAt(evs[v], bar, pos);
    return e && !e.rest ? e.pitch : null;
  };
  const ligatures = evs[h].filter((e) => e.tied && e.pos === 0).map((e) => e.bar);

  // ---- layer 1: each moving voice against the cantus -----------------------------------------
  const sp3 = speciesParams(3, profile, p) as Params3S;
  for (const [mv, species] of [
    [q, 3],
    [h, 2],
  ] as const) {
    const other = mv === q ? h : q;
    const sp =
      species === 2
        ? {
            ...(speciesParams(2, profile, p) as Params2),
            whole_note_bars: p.mixed_halves_whole_bars,
          }
        : sp3;
    const sbars = speciesBars(evs[mv], species);
    const position = VOICES.indexOf(cf) > VOICES.indexOf(mv) ? "lower" : "upper";
    const found = twoVoice(species, final, cline, sbars, position, fragment, sp, {
      pitches: [],
      tritone: p.floor_tritone,
      at: (bar, eighth) => pitchAt(other, bar, eighth),
    });
    for (const f of found) {
      if (starts(f.rule, DROP)) continue;
      const b = (f.bars[0] as number) - 1;
      if (
        mv === h &&
        ligatures.includes(b) &&
        ["CP2.VERT.DOWNBEAT_DISSONANCE", "CP2.MEL.REPEAT", "MEL.REPEAT.NOTE"].includes(f.rule)
      )
        continue;
      if (
        mv === h &&
        ligatures.includes(b + 1) &&
        ["MEL.REPEAT.NOTE", "CP2.MEL.REPEAT"].includes(f.rule)
      )
        continue;
      let sev: Sev = f.severity;
      if (
        (f.rule.startsWith("MEL.REPEAT") || f.rule.startsWith("CP2.MEL.REPEAT")) &&
        p.repeat === "off" &&
        sev !== "error"
      )
        continue;
      const relax = p.line_relax[f.rule];
      if (relax && sev !== "error") sev = relax;
      if (f.rule === "MEL.FLAT.MIXED" && p.mixed_flat_mixed) sev = p.mixed_flat_mixed;
      if (f.rule === "CP1.MODE.FICTA_NONCADENTIAL") {
        const kept = fictaJudged(f.bars[0] as number, f.severity, evs, mv, p, n);
        if (kept === null) continue;
        sev = kept;
      }
      const vv = starts(f.rule, LINE) ? mv : pairName(mv, cf);
      add(f.rule, sev, f.bars[0] as number, vv, f.detail, f.marks, f.bars[1]);
    }
    if (species === 2) {
      const s2 = sp as Params2;
      accentedSimilar(evs[mv], cline, n, s2, (b1, d) =>
        add(
          "CP2.PERFECT.ACCENTED",
          s2.accented_perfects,
          b1,
          pairName(mv, cf),
          d,
          [
            { bar: b1 - 1, pos: 0 },
            { bar: b1, pos: 0 },
          ],
          b1 + 1,
        ),
      );
    }
  }

  // ---- layer 2: the quarters against the half notes -------------------------------------------
  const qn = evs[q].filter((e) => !e.tied);
  const qh = pairName(q, h);
  const seen = new Set<string>();
  const once = (k: string) => (seen.has(k) ? false : (seen.add(k), true));
  qn.forEach((e, k) => {
    if (!e.pitch || e.rest) return;
    const he = eventAt(evs[h], e.bar, e.pos);
    if (!he || !he.pitch || he.rest) return;
    const under = pitchAt(cf, e.bar, e.pos);
    const iv = interval(e.pitch, he.pitch);
    if (classifyOver(iv, e.pitch, he.pitch, under, p.floor_tritone) !== "dissonant") return;
    const marks: Mark[] = [{ bar: e.bar, pos: e.pos }];
    const struck = he.bar * UNIT + he.pos === e.bar * UNIT + e.pos && !he.tied;
    if (struck) {
      if (once(`${e.bar}:${e.pos}`))
        add("T3M.VERT.STRUCK", p.mixed_struck_dissonance, e.bar + 1, qh, intervalName(iv), marks);
      return;
    }
    const prev = qn[k - 1]?.pitch ?? null;
    const nxt = qn[k + 1]?.pitch ?? null;
    if ((!prev || !nxt) && fragment) return;
    if (licensed(prev, e.pitch, nxt, qn[k + 2]?.pitch ?? null, sp3)) return;
    add("T3M.VERT.HELD", p.mixed_held_dissonance, e.bar + 1, qh, intervalName(iv), marks);
  });

  const attacks = (v: Voice3, bar: number, pos: number) =>
    evs[v].some((x) => x.bar === bar && x.pos === pos && !x.tied);
  const shared = moments.filter(
    (m) => m.snd[q] && m.snd[h] && attacks(h, m.bar, m.pos) && attacks(q, m.bar, m.pos),
  );
  for (let k = 0; k + 1 < shared.length; k++) {
    const m1 = shared[k] as Moment;
    const m2 = shared[k + 1] as Moment;
    const t1 = m1.bar * UNIT + m1.pos;
    const t2 = m2.bar * UNIT + m2.pos;
    if (t2 - t1 !== UNIT / 2) continue;
    const [q1, h1, q2, h2] = [m1.snd[q], m1.snd[h], m2.snd[q], m2.snd[h]] as Pitch[];
    const a = interval(q1 as Pitch, h1 as Pitch);
    const b = interval(q2 as Pitch, h2 as Pitch);
    const pa = perfectClass(a);
    const pb = perfectClass(b);
    if (!pb || pa !== pb) continue;
    const mo = motion(h1 as Pitch, q1 as Pitch, h2 as Pitch, q2 as Pitch);
    if (mo !== "similar" && mo !== "parallel") continue;
    const span = qn
      .filter((x) => x.bar * UNIT + x.pos >= t1 && x.bar * UNIT + x.pos <= t2 && x.pitch)
      .map((x) => x.pitch as Pitch);
    let leap = 0;
    for (let j = 0; j + 1 < span.length; j++)
      leap = Math.max(leap, melodic(span[j] as Pitch, span[j + 1] as Pitch).size);
    if (p.mixed_struck_save_leap && leap >= p.mixed_struck_save_leap) continue;
    add(
      "T3M.PERFECT.STRUCK",
      p.mixed_struck_perfects,
      m2.bar + 1,
      qh,
      `${intervalName(a)} -> ${intervalName(b)}`,
      [
        { bar: m1.bar, pos: m1.pos },
        { bar: m2.bar, pos: m2.pos },
      ],
    );
  }

  // ---- layer 3: verticals ---------------------------------------------------------------------
  for (const { bar, pos, snd } of moments) {
    if (VOICES.some((v) => !snd[v])) continue;
    const s = soundingOf(snd);
    const [, lo] = s[0] as [Voice3, Pitch];
    const [v1, mid] = s[1] as [Voice3, Pitch];
    const [v2, top] = s[2] as [Voice3, Pitch];
    const up = interval(mid, top);
    if (
      (up.simple === 4 || up.simple === 5) &&
      (up.quality === "A" || up.quality === "d") &&
      up.semis % 12 === 6 &&
      [mid, top].every((x) => classify(interval(lo, x)) !== "dissonant") &&
      once(`${bar}t`)
    )
      add("T3.VERT.UPPER_TRITONE", p.upper_tritone, bar + 1, pairName(v1, v2), intervalName(up));
    if (pos === 0 && ((0 < bar && bar < n - 1) || fragment))
      for (const [x, y] of PAIRS)
        if (midi(snd[x] as Pitch) === midi(snd[y] as Pitch) && once(`${bar}u${x}${y}`))
          add("T3.VERT.UNISON", p.unison, bar + 1, pairName(x, y));
  }
  progression(moments, n, p, add);
  crossing(moments, p, add);

  // ---- the triad (p.91: on one of the first three quarters) -----------------------------------
  let full = 0;
  let interior = 0;
  for (let i = 1; i < n - 1; i++) {
    const cand = moments
      .filter((m) => m.bar === i && (m.pos === 0 || m.pos === 2 || m.pos === 4))
      .map((m) => m.snd);
    if (!cand.length || cand.some((snd) => VOICES.some((v) => !snd[v]))) continue;
    interior++;
    if (
      cand.some((snd) => {
        const [lo, mid, top] = soundingOf(snd).map(([, x]) => x) as [Pitch, Pitch, Pitch];
        return hasFullTriad(lo, mid, top);
      })
    )
      full++;
  }
  if (complete && interior && full / interior < p.mixed_triad_share)
    add("T3.TRIAD.SHARE", p.triad_share_sev, 1, "", `${full}/${interior} bars with the full triad`);

  // ---- the cadence ligature in the half notes -------------------------------------------------
  for (const lb of ligatures) {
    if (!p.ligature_bars.includes(n - lb))
      add("T3S.LIGATURE.PLACE", "error", lb + 1, h, "a ligature only at the cadence");
    const e = eventAt(evs[h], lb, 0);
    const nxt = evs[h].find((x) => x.bar * UNIT + x.pos > lb * UNIT && !x.tied) ?? null;
    const sn = moments.find((m) => m.bar === lb && m.pos === 0)?.snd ?? null;
    if (!e || !e.pitch || !sn) continue;
    if (
      verticalDissonant(h, sn, p) &&
      (!nxt ||
        !nxt.pitch ||
        melodic(e.pitch, nxt.pitch).size !== 2 ||
        midi(nxt.pitch) > midi(e.pitch))
    )
      add(
        "T3S.LIGATURE.RESOLUTION",
        "error",
        lb + 1,
        h,
        "a dissonant ligature resolves down by step",
      );
  }
  if (fragment) return F;

  // ---- opening --------------------------------------------------------------------------------
  const f0 = moments.find((m) => m.bar === 0)?.snd;
  if (f0) {
    const s0 = soundingOf(f0);
    const base = s0[0];
    if (base) {
      if (pcOf(base[1]) !== finalPc) add("T3.OPEN.BASS", "error", 1, base[0], pitchName(base[1]));
      for (const [v, x] of s0.slice(1)) {
        const iv = interval(base[1], x);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T3.OPEN.INTERVAL", "error", 1, pairName(base[0], v), intervalName(iv));
      }
    }
    for (const mv of [q, h]) {
      const entry = evs[mv].find((e) => e.bar === 0 && e.pos > 0 && e.pitch) ?? null;
      if (!entry || !entry.pitch || f0[mv] || !base) continue;
      const low = base[1];
      if (midi(entry.pitch) < midi(low)) {
        if (pcOf(entry.pitch) !== finalPc)
          add("T3.OPEN.BASS", "error", 1, mv, pitchName(entry.pitch));
      } else {
        const iv = interval(low, entry.pitch);
        if (![1, 3, 5, 8].includes(iv.simple))
          add("T3.OPEN.INTERVAL", "error", 1, mv, intervalName(iv));
      }
    }
  }

  // ---- close and cadence ----------------------------------------------------------------------
  const last = {} as Record<Voice3, Pitch | null>;
  const pen = {} as Record<Voice3, Pitch | null>;
  for (const v of VOICES) {
    last[v] = eventAt(evs[v], n - 1, 0)?.pitch ?? null;
    pen[v] = lastNote(evs[v], n - 2);
  }
  if (VOICES.every((v) => last[v])) {
    const L = last as Record<Voice3, Pitch>;
    const s = soundingOf(L);
    const [bv, bass] = s[0] as [Voice3, Pitch];
    if (pcOf(bass) !== finalPc) add("T3.CLOSE.BASS", "error", n, bv, pitchName(bass));
    for (const [v, x] of s.slice(1)) {
      const iv = interval(bass, x);
      if (iv.simple === 3 && iv.quality === "m")
        add("T3.CLOSE.MINOR_THIRD", "error", n, pairName(bv, v));
      else if (iv.simple === 3)
        add("T3.CLOSE.MAJOR_THIRD", p.close_major_third, n, pairName(bv, v));
      else if (perfectClass(iv) === null)
        add("T3.CLOSE.INTERVAL", "error", n, pairName(bv, v), intervalName(iv));
    }
    if (VOICES.every((v) => pen[v])) {
      const P = pen as Record<Voice3, Pitch>;
      if (!PAIRS.some(([x, y]) => clausula(P[x], P[y], L[x], L[y], finalPc))) {
        const step = melodic(P[bv], L[bv]);
        const sev = step.size === 2 && step.direction < 0 ? p.clausula_bass_step : "error";
        add("T3.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1");
      }
      const raise = CADENTIAL_RAISE[final];
      if (raise)
        for (const v of VOICES) {
          const x = P[v];
          const y = L[v];
          if (pcOf(y) === finalPc && x.step === raise && x.alter === 0 && midi(y) > midi(x))
            add(
              "T3.CAD.LEADING_TONE",
              p.leading_tone,
              n - 1,
              v,
              `${pitchName(x)} should be raised`,
            );
        }
    }
  }
  return F;
}
