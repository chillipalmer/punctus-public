#!/usr/bin/env python3
"""
Punctus four-voice reference checker, species 1 to 5 after Fux (research aid).

The executable twin of docs/rulebook-four-voice.md, like the other tools/*_reference.py:
it proves that every fixture in fixtures/four-voice.json produces exactly the findings the
rulebook says it should. It is not the product engine.

Fux, Gradus Part III (Mann 1965 pp.109-139): "the fourth voice ... cannot be employed otherwise
than by doubling some consonance already present in the three other voices" (p.109). The rules of
two and three voices hold "so far as possible", reckoned "not only from the bass to the other
voices but also from any one voice to any other" (pp.109-110).

The checker generalises tools/t3s_reference.py from three voices to four:

  1. the moving voice (species 2-5) against each whole-note voice, by the two-voice checker of
     its species, with the lowest of the other whole-note voices as the floor (a fourth between
     two voices is consonant when a third voice sounds below both, Fux p.112);
  2. each added whole-note voice as a line (first-species line rules);
  3. four-voice rules on every vertical (every attack of any voice).

Voices are the written parts soprano, alto, tenor, bass; one holds the cantus. In species 1 all
four are whole notes. Fux sometimes divides a whole note into two halves in the ligature and
florid species (pp.128-129, p.135); such bars are judged by layer 3 (section 4.5 of the rulebook).

Usage:
    python3 -I tools/t4_reference.py fixtures/four-voice.json
    python3 -I tools/t4_reference.py --analyse fux-literal D 1 alto - "<soprano>" "<alto>" "<tenor>" "<bass>"
"""
import json
import os
import sys
from dataclasses import dataclass, replace
from itertools import combinations

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_reference as fs  # noqa: E402
import t3_reference as t3  # noqa: E402
import t3s_reference as T3S  # noqa: E402
from t3_reference import Params3, Finding  # noqa: E402
from t3s_reference import UNIT, parse_voice, species_bars, at, last_note  # noqa: E402
from fs_reference import P, Pitch, interval, motion, perfect_class, classify, classify_over  # noqa: E402

VOICES = ("soprano", "alto", "tenor", "bass")
ORDER = {v: i for i, v in enumerate(VOICES)}
PAIRS = tuple(combinations(VOICES, 2))
ADJACENT = (("alto", "soprano"), ("tenor", "alto"), ("bass", "tenor"))


def pair_name(a, b):
    """Lower written voice first, as t3_reference ('bass-soprano')."""
    return "-".join(sorted((a, b), key=lambda v: ORDER[v], reverse=True))


def sounding(chord):
    """Voices sorted low to high by pitch; ties keep the written order (bass first)."""
    return sorted(chord.items(), key=lambda kv: (kv[1].midi, -ORDER[kv[0]]))


# --------------------------------------------------------------------------
# Profile settings (rulebook-four-voice.md section 5). Each field is one named toggle.
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Params4:
    # The three-voice note-against-note settings (t3_reference): line relaxations, repeats,
    # unison, crossing, overlap, the major third at the close, the falling sixth.
    t3: Params3 = t3.FUX_LITERAL
    # The three-voice species settings (t3s_reference): the two-voice species profile that judges
    # the moving voice, Fux's licences for the moving voice, the triad share per species.
    t3s: T3S.ParamsS = T3S.FUX_LITERAL
    # T4.PERFECT.DIRECT by pair. Fux p.110: hidden fifths and octaves "for the requirements of the
    # melody ... or of the limiting effect of the cantus firmus"; p.123: "to be tolerated in the
    # inner voices rather than in the outer voices" (Fig.181, outer 8->5; Fig.186 B).
    direct_outer: str = "suggestion"
    direct_upper: str = "off"            # the two highest voices: Fig.186 (3->5 between soprano and alto)
    direct_inner: str = "off"            # pairs with an inner voice: Fig.177 B, Fig.182 A, Fig.194
    direct_final_free: bool = True
    # T4.TRIAD.SHARE: the least share of interior bars whose essential vertical holds the full
    # triad (a third and a fifth or sixth above the bass). Per species.
    # Fux's own lowest shares: 9/10 (Fig.171), 8/9 (Figs.174-175), 9/9, 7/9 (Figs.193, 196), 8/9.
    triad_share: tuple = ((1, 0.8), (2, 0.8), (3, 0.8), (4, 0.7), (5, 0.8))
    triad_share_sev: str = "suggestion"
    # T4.CHORD.LOW_THIRD: a plain third (not a tenth) above a bass lower than `low_third_below`. Fux p.112: "the
    # third placed in the low register and so close to the bass results in a dull and indistinct
    # sound"; p.114: his own Fig.163 does it "in spite of your warning" and the master accepts it.
    low_third: str = "off"
    low_third_below: str = "D3"
    # T4.WHOLE.DIVIDED: a whole-note voice divided into two halves. Fux pp.128-129: "the rule that
    # one must write three whole notes cannot be so strictly observed in this species" (ligature),
    # p.135 (florid): "wherever this is possible".
    divided: str = "info"
    # T4.VERT.UPPER_TRITONE: a tritone between two voices above the bass (reckoned from the bass, p.112)
    upper_tritone: str = "off"
    # Every fourth between two voices above the floor is consonant, the diminished fourth included
    # (Fux p.112; Fig.183 bar 1, G-sharp3 under C5 over E3). Passed to classify_over as "any-fourth".
    floor_any_fourth: bool = True
    # T4S.PENULT.WHOLE: a whole note in the next-to-last bar of the half notes or the quarters.
    # Joseph p.118: "At times it was impossible to write the next to the last measure according to
    # the principle of the species"; Figs.173, 174 (halves), 181 (quarters).
    penult_whole: str = "info"
    # T4S.QUARTER.RUN: four quarters running by step in one direction, the second and third both
    # dissonant against a whole note (Fig.186 bar 1, E-D-C-B under G-sharp). Replaces the two-voice
    # CP3.VERT.THIRD_BEAT finding ("without consonant neighbours").
    quarter_run: str = "suggestion"
    # T4.CROSS_RELATION into the raised leading tone of the cadence (Fig.203 bars 8-9, C5 in the
    # soprano, then C-sharp4 in the tenor). Other cross relations stay errors.
    cross_relation_lt: str = "suggestion"


# Fux mixes B-flat and B-natural in one line in four voices (Figs.165, 176, 181)
FUX_LITERAL = Params4(t3=replace(t3.FUX_LITERAL, line_relax=t3.FUX_RELAX + (("MEL.FLAT.MIXED", "suggestion"),)))
# strict: Fux's near perfects in four-voice quarters (Figs.182 bar 8, 184 bar 7) become warnings
STRICT_S = replace(T3S.STRICT, species_extra=((2, (("accented_save_leap", 3),)),
                                              (3, (("dissonant_neighbour", "lower"), ("near_perfects", "warning")))))
STRICT = Params4(t3=t3.STRICT, t3s=STRICT_S, direct_outer="warning", direct_upper="suggestion",
                 low_third="suggestion", divided="suggestion", upper_tritone="suggestion", penult_whole="suggestion",
                 quarter_run="warning", cross_relation_lt="warning")
PROFILES = {"fux-literal": FUX_LITERAL, "strict": STRICT}


# --------------------------------------------------------------------------
# Analysis
# --------------------------------------------------------------------------
def analyse(final, species, voices, cf, moving=None, params=FUX_LITERAL, fragment=False):
    """voices: {voice: string}; moving: the species voice (None in species 1).
    Returns findings (t3_reference.Finding, 'at' = 1-based bar)."""
    F = []
    p3, ps = params.t3, params.t3s

    def add(rule, sev, bar, vv="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, bar, vv, detail))

    evs = {v: parse_voice(voices[v]) for v in VOICES}
    mv = moving if species > 1 else None
    whole = [v for v in VOICES if v != mv]
    n = max(e.bar for e in evs[cf]) + 1
    # the pitch each whole-note voice attacks at the start of each bar (a divided bar: its first half)
    wline = {v: [first_in_bar(evs[v], i) for i in range(n)] for v in whole}
    divided = {v: {e.bar for e in evs[v] if e.pos > 0 and not e.tied and not e.rest} for v in whole}
    final_pc = P(final + "4").midi % 12
    complete = not fragment and all(e.pitch is not None or e.rest for v in VOICES for e in evs[v])

    # ---- moments: every attack of any voice ------------------------------------------------
    times = sorted({e.bar * UNIT + e.pos for v in VOICES for e in evs[v] if not e.tied})
    moments = []
    for t in times:
        bar, pos = divmod(t, UNIT)
        if bar >= n:
            continue
        snd = {}
        for v in VOICES:
            e = at(evs[v], bar, pos)
            snd[v] = e.pitch if e is not None and not e.rest else None
        moments.append((bar, pos, snd))

    # ---- layer 1: the moving voice against each whole-note voice ---------------------------
    if mv is not None:
        analyser, prof = T3S.ANALYSERS[species]
        extra = dict(dict(ps.species_extra).get(species, ()))
        sp_params = prof(ps.species_profile, extra)
        sbars = species_bars(evs[mv], species)
        ligatures = [e.bar for e in evs[mv] if e.tied and e.pos == 0] if species in (2, 3) else []
        done = set()
        for w in whole:
            others = [x for x in whole if x != w]
            floor = [min((wline[x][i] for x in others if wline[x][i] is not None), key=lambda p: p.midi, default=None)
                     for i in range(n)]
            position = "lower" if ORDER[w] > ORDER[mv] else "upper"
            found, _ = analyser(final, wline[w], sbars, position, fragment, sp_params,
                                floor=floor, floor_tritone=floor_mode(params))
            for f in found:
                if f.rule.startswith(T3S.DROP):
                    continue
                if f.rule.startswith(T3S.LINE) and w != cf:
                    continue
                b = f.bars[0] - 1
                if not f.rule.startswith(T3S.LINE) and (b in divided[w] or b - 1 in divided[w]):
                    continue                   # a divided whole note: judged in layer 3 (divided_pair)
                if b in ligatures and f.rule in ("CP2.VERT.DOWNBEAT_DISSONANCE", "CP2.MEL.REPEAT", "MEL.REPEAT.NOTE",
                                                 "CP3.VERT.DOWNBEAT_DISSONANCE", "CP3.MEL.REPEAT"):
                    continue
                if b + 1 in ligatures and f.rule in ("MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"):
                    continue
                if species == 4 and f.rule == "CP4.RHYTHM.REST":
                    continue
                if species == 4 and f.rule == "CP4.RHYTHM.OPEN_REST" and any(e.rest for e in evs[mv] if e.bar == 0):
                    continue
                if (ps.pedal_ligature and f.rule == "CP4.VERT.WEAK_DISSONANCE" and b + 1 < n
                        and wline[w][b] is not None and wline[w][b] == wline[w][b + 1]):
                    e = at(evs[mv], b, UNIT // 2)
                    nx = at(evs[mv], b + 1, 0)
                    if e is not None and nx is not None and nx.tied:
                        continue               # Fux pp.98-99: the ligature over a held bass
                if (f.rule in ("CP4.SUSP.RESOLUTION", "CP5.SUSP.RESOLUTION", "CP2.VERT.WEAK_DISSONANCE",
                               "CP3.VERT.WEAK_DISSONANCE", "CP4.VERT.WEAK_DISSONANCE", "CP5.VERT.WEAK_DISSONANCE")
                        and complete and b == n - 2
                        and T3S.cadence_dim_fifth(evs[mv], wline, mv, w, n, final_pc)):
                    add("T3S.CAD.DIM_FIFTH", ps.cadence_dim_fifth, b + 1, pair_name(mv, w),
                        "the leading tone in the bass under a diminished fifth")
                    continue
                if f.rule in ("CP2.RHYTHM.WHOLE_NOTE", "CP3.RHYTHM.BAR") and b == n - 2:
                    if (b, "pw") not in done:
                        done.add((b, "pw"))
                        add("T4S.PENULT.WHOLE", params.penult_whole, b + 1, mv, "a whole note in the next-to-last bar")
                    continue
                if (f.rule in ("CP2.MEL.REPEAT", "CP3.MEL.REPEAT", "MEL.REPEAT.NOTE") and b == n - 2
                        and penult_whole(evs[mv], b)):
                    continue                   # the penultimate whole note repeated into the final (T4S.PENULT.WHOLE)
                if f.rule == "CP3.VERT.THIRD_BEAT" and "without consonant neighbours" in f.detail and quarter_run(evs[mv], b):
                    add("T4S.QUARTER.RUN", params.quarter_run, b + 1, pair_name(mv, w), f.detail)
                    continue
                sev = f.severity
                if f.rule.startswith(("MEL.REPEAT", "CP2.MEL.REPEAT")) and p3.repeat == "off" and sev != "error":
                    continue
                relax = dict(p3.line_relax)
                if f.rule in relax and sev != "error":
                    sev = relax[f.rule]
                if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                    kept = ficta_judged(f, evs, mv, ps, n)
                    if kept is None:
                        continue
                    sev = kept
                vv = mv if f.rule.startswith(T3S.LINE) else pair_name(mv, w)
                add(f.rule, sev, f.bars[0], vv, f.detail)
            if species == 2:
                T3S.accented_similar(evs[mv], wline[w], n, sp_params, lambda b1, b2, d: add(
                    "CP2.PERFECT.ACCENTED", sp_params.accented_perfects, b1, pair_name(mv, w), d))
        # ligatures in the half notes (t3s: only into the next-to-last bar)
        for lb in ligatures:
            if n - lb not in ps.ligature_bars:
                add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence")
            e = at(evs[mv], lb, 0)
            nxt = next((x for x in evs[mv] if x.bar * UNIT + x.pos > lb * UNIT and not x.tied), None)
            sn = next((snd for bar, pos, snd in moments if bar == lb and pos == 0), None)
            if e is None or e.pitch is None or sn is None:
                continue
            if vertical_dissonant(mv, sn, params) and (
                    nxt is None or nxt.pitch is None or fs.melodic(e.pitch, nxt.pitch)[0].size != 2
                    or nxt.pitch.midi > e.pitch.midi):
                add("T3S.LIGATURE.RESOLUTION", "error", lb + 1, mv, "a dissonant ligature resolves down by step")
        for e in evs[mv]:
            if species == 4 and e.rest and e.bar > 0:
                add("T3S.SYNC.REST", ps.sync_rest, e.bar + 1, mv)
            if species == 4 and e.rest and e.bar == 0 and e.dur == UNIT:
                add("T3S.SYNC.OPEN_BAR_REST", ps.open_bar_rest, 1, mv)

    # ---- layer 2: each whole-note added voice as a line (as t3_reference) -------------------
    for v in whole:
        if v == cf:
            continue
        found, _ = fs.analyse(final, wline[cf], wline[v], "lower" if v != "bass" else "upper",
                              fragment=not complete, params=p3.fs_params)
        for f in found:
            if not f.rule.startswith(t3.LINE_KEEP_MODAL):
                continue
            sev = f.severity
            if f.rule.startswith("MEL.REPEAT"):
                if p3.repeat == "off":
                    continue
                sev = p3.repeat
            relax = dict(p3.line_relax)
            if f.rule in relax and sev != "error":
                sev = relax[f.rule]
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                kept = ficta_judged(f, evs, v, ps, n)
                if kept is None:
                    continue
                sev = kept
            add(f.rule, sev, f.bars[0], v, f.detail)
        for b in sorted(divided[v]):
            add("T4.WHOLE.DIVIDED", params.divided, b + 1, v)

    # ---- layer 3: verticals ---------------------------------------------------------------
    seen = set()
    for bar, pos, snd in moments:
        live = {v: p for v, p in snd.items() if p is not None}
        for a, b in PAIRS:
            if a not in live or b not in live:
                continue
            # pairs with the moving voice are judged by layer 1, except against a divided whole note
            if mv in (a, b):
                w = b if a == mv else a
                if bar not in divided.get(w, ()):
                    continue
                e_m = at(evs[mv], bar, pos)
                if e_m is not None and (e_m.bar * UNIT + e_m.pos) != bar * UNIT + pos and e_m.tied is False:
                    pass
            x, y = live[a], live[b]
            under = [p for v, p in live.items() if v not in (a, b)]
            floor = min(under, key=lambda p: p.midi) if under else None
            iv = interval(x, y)
            if classify_over(iv, x, y, floor, floor_mode(params)) == "dissonant":
                if mv in (a, b) and moving_licensed(evs[mv], bar, pos, species):
                    continue
                if (bar, a, b) not in seen:
                    seen.add((bar, a, b))
                    add("T4.VERT.DISSONANT", "error", bar + 1, pair_name(a, b), iv.name)
        if len(live) == 4:
            s = sounding(live)
            bass = s[0][1]
            for (v1, p1), (v2, p2) in combinations(s[1:], 2):
                up = interval(p1, p2)
                if up.simple in (4, 5) and up.quality in ("A", "d") and up.semis % 12 == 6:
                    if classify(interval(bass, p1)) != "dissonant" and classify(interval(bass, p2)) != "dissonant" \
                            and (bar, "t", v1, v2) not in seen:
                        seen.add((bar, "t", v1, v2))
                        add("T4.VERT.UPPER_TRITONE", params.upper_tritone, bar + 1, pair_name(v1, v2), up.name)
            if pos == 0 and (0 < bar < n - 1 or fragment):
                for v1, v2 in PAIRS:
                    if live[v1].midi == live[v2].midi and (bar, "u", v1, v2) not in seen:
                        seen.add((bar, "u", v1, v2))
                        add("T4.VERT.UNISON", p3.unison, bar + 1, pair_name(v1, v2))
            if pos == 0 and bass.midi < P(params.low_third_below).midi:
                for v, p in s[1:]:
                    iv = interval(bass, p)
                    if iv.size == 3 and (bar, "3") not in seen:
                        seen.add((bar, "3"))
                        add("T4.CHORD.LOW_THIRD", params.low_third, bar + 1, pair_name(s[0][0], v))
    progression(moments, n, params, add, final_pc)
    crossing(moments, p3, add)

    # ---- the triad (Fux p.109: "a four part chord will consist of a third, fifth, and octave") --
    full = interior = 0
    for i in range(1, n - 1):
        cand = [snd for bar, pos, snd in moments if bar == i and (mv is None and pos == 0 or
                                                                   mv is not None and T3S.essential(species, pos, i, evs[mv]))]
        if not cand or any(snd[v] is None for snd in cand for v in whole):
            continue
        interior += 1
        if any(all(snd[v] is not None for v in VOICES) and full_triad(snd) for snd in cand):
            full += 1
    if complete and interior and full / interior < dict(params.triad_share)[species]:
        add("T4.TRIAD.SHARE", params.triad_share_sev, 1, "", f"{full}/{interior} bars with the full triad")
    if fragment:
        return F

    # ---- opening -----------------------------------------------------------------------------
    first = [snd for bar, pos, snd in moments if bar == 0]
    if first:
        s0 = sounding({v: p for v, p in first[0].items() if p is not None})
        if s0 and s0[0][1].midi % 12 != final_pc:
            add("T4.OPEN.BASS", "error", 1, s0[0][0], str(s0[0][1]))
        for v, p in s0[1:]:
            iv = interval(s0[0][1], p)
            if iv.simple not in (1, 3, 5, 8):
                add("T4.OPEN.INTERVAL", "error", 1, pair_name(s0[0][0], v), iv.name)
        if mv is not None:
            entry = next((e for e in evs[mv] if e.bar == 0 and e.pos > 0 and e.pitch is not None), None)
            if entry is not None and first[0][mv] is None:
                low = min((p for p in first[0].values() if p is not None), key=lambda p: p.midi)
                if entry.pitch.midi < low.midi:
                    if entry.pitch.midi % 12 != final_pc:
                        add("T4.OPEN.BASS", "error", 1, mv, str(entry.pitch))
                else:
                    iv = interval(low, entry.pitch)
                    if iv.simple not in (1, 3, 5, 8):
                        add("T4.OPEN.INTERVAL", "error", 1, mv, iv.name)
    # ---- close and cadence -----------------------------------------------------------------------
    last = {v: at(evs[v], n - 1, 0) for v in VOICES}
    pen = {v: last_note(evs[v], n - 2) for v in VOICES}
    if all(last[v] is not None and last[v].pitch is not None for v in VOICES):
        s = sounding({v: last[v].pitch for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T4.CLOSE.BASS", "error", n, s[0][0], str(s[0][1]))
        for v, p in s[1:]:
            iv = interval(s[0][1], p)
            if iv.simple == 3 and iv.quality == "m":
                add("T4.CLOSE.MINOR_THIRD", "error", n, pair_name(s[0][0], v))
            elif iv.simple == 3:
                add("T4.CLOSE.MAJOR_THIRD", p3.close_major_third, n, pair_name(s[0][0], v))
            elif perfect_class(iv) is None:
                add("T4.CLOSE.INTERVAL", "error", n, pair_name(s[0][0], v), iv.name)
        if all(pen[v] is not None for v in VOICES):
            if not any(t3.clausula(pen[x], pen[y], last[x].pitch, last[y].pitch, final_pc) for x, y in PAIRS):
                bv = s[0][0]
                step = fs.melodic(pen[bv], last[bv].pitch)
                sev = ps.clausula_bass_step if step[0].size == 2 and step[1] < 0 else "error"
                add("T4.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1")
            if final in fs.CADENTIAL_RAISE:
                for v in VOICES:
                    p, q = pen[v], last[v].pitch
                    if q.midi % 12 == final_pc and p.step == fs.CADENTIAL_RAISE[final] and p.alter == 0 and q.midi > p.midi:
                        add("T4.CAD.LEADING_TONE", p3.fs_params.leading_tone, n - 1, v, f"{p} should be raised")
    return F


def floor_mode(params):
    return "any-fourth" if params.floor_any_fourth else params.t3s.floor_tritone


def vertical_dissonant(v, snd, params):
    """Is voice v dissonant against another sounding voice, reckoned from the lowest of the rest?"""
    p = snd[v]
    rest = [q for x, q in snd.items() if x != v and q is not None]
    for k, q in enumerate(rest):
        under = [r for j, r in enumerate(rest) if j != k]
        floor = min(under, key=lambda r: r.midi) if under else None
        if classify_over(interval(p, q), p, q, floor, floor_mode(params)) == "dissonant":
            return True
    return False


def penult_whole(mevs, bar):
    e = at(mevs, bar, 0)
    return e is not None and e.dur == UNIT and not e.tied and e.pitch is not None


def quarter_run(mevs, bar):
    """Four quarters by step in one direction in this bar."""
    q = [e for e in mevs if e.bar == bar and e.pitch is not None and not e.tied]
    if len(q) != 4 or any(e.dur != 2 for e in q):
        return False
    d = [b.pitch.midi - a.pitch.midi for a, b in zip(q, q[1:])]
    return (all(0 < x <= 2 for x in d) or all(-2 <= x < 0 for x in d))


def first_in_bar(evs, i):
    for e in evs:
        if e.bar == i and e.pos == 0:
            return e.pitch if not e.rest else None
    return None


def moving_licensed(mevs, bar, pos, species):
    """Is the moving voice's note at (bar, pos) a dissonance its own species allows (judged by
    layer 1 against the whole-note voices)? Used only against a divided whole note: a weak-beat
    note reached and left by step, or a tied note (suspension) that resolves down by step."""
    e = at(mevs, bar, pos)
    if e is None or e.pitch is None:
        return False
    k = mevs.index(e)
    prev = next((x for x in reversed(mevs[:k]) if x.pitch is not None and not x.tied), None)
    nxt = next((x for x in mevs[k + 1:] if x.pitch is not None and not x.tied), None)
    if e.tied or (k > 0 and mevs[k].tied):
        return nxt is not None and nxt.pitch.midi < e.pitch.midi and fs.melodic(e.pitch, nxt.pitch)[0].size == 2
    start = e.bar * UNIT + e.pos
    if start % UNIT == 0:
        return False
    return (prev is not None and nxt is not None and fs.melodic(prev.pitch, e.pitch)[0].size == 2
            and fs.melodic(e.pitch, nxt.pitch)[0].size == 2)


def full_triad(snd):
    s = sounding({v: p for v, p in snd.items() if p is not None})
    bass = s[0][1]
    pcs = {p.midi % 12 for _, p in s}
    if len(pcs) < 3:
        return False
    sims = {interval(bass, p).simple for _, p in s[1:]}
    return 3 in sims and (5 in sims or 6 in sims)


def ficta_judged(f, evs, v, ps, n):
    """t3s_reference.ficta_judged for four voices."""
    i = f.bars[0] - 1
    notes = [e for e in evs[v] if e.bar == i and e.pitch is not None and e.pitch.alter != 0]
    for e in notes:
        p = e.pitch
        nat = Pitch(p.step, 0, p.octave)
        others = []
        for x in VOICES:
            if x == v:
                continue
            o = at(evs[x], e.bar, e.pos)
            if o is not None and o.pitch is not None:
                others.append(o.pitch)
        if any(interval(nat, o).simple in (4, 5) and interval(nat, o).quality in ("A", "d") for o in others):
            return None
        if i == n - 1 and others:
            bass = min(others + [p], key=lambda q: q.midi)
            if interval(bass, p).simple == 3:
                return None
        k = evs[v].index(e)
        nxt = next((x for x in evs[v][k + 1:] if not x.tied), None)
        if ps.ficta_step_up and nxt is not None and nxt.pitch is not None and nxt.pitch.midi - p.midi == 1:
            return ps.ficta_step_up
    return f.severity


def progression(moments, n, params, add, final_pc=None):
    """Between successive verticals (attacks), for each pair of voices."""
    p3 = params.t3
    for (b1, _, cur), (b2, pos2, nxt) in zip(moments, moments[1:]):
        live = {v: p for v, p in nxt.items() if p is not None}
        snd = [v for v, _ in sounding(live)]
        outer = {snd[0], snd[-1]}
        upper = {snd[-2], snd[-1]} if len(snd) >= 3 else outer
        for a, b in PAIRS:
            x1, y1, x2, y2 = cur[a], cur[b], nxt[a], nxt[b]
            if None in (x1, y1, x2, y2):
                continue
            iv1, iv2 = interval(x1, y1), interval(x2, y2)
            mo = motion(x1, y1, x2, y2)
            pc1, pc2 = perfect_class(iv1), perfect_class(iv2)
            name = pair_name(a, b)
            is_outer = {a, b} == outer
            is_upper = {a, b} == upper and not is_outer
            if pc2 and mo in ("similar", "parallel"):
                if pc1 == pc2:
                    add("T4.PERFECT.PARALLEL", "error", b2 + 1, name, f"{iv1.name}->{iv2.name}")
                else:
                    sev = params.direct_outer if is_outer else params.direct_upper if is_upper else params.direct_inner
                    if b2 == n - 1 and params.direct_final_free:
                        sev = "off"
                    if sev != "off":
                        where = "outer" if is_outer else "upper" if is_upper else "inner"
                        add("T4.PERFECT.DIRECT", sev, b2 + 1, name, f"{where} {iv1.name}->{iv2.name}")
            if pc2 and pc1 == pc2 and mo == "contrary" and p3.perfect_contrary != "off":
                add("T4.PERFECT.CONTRARY", p3.perfect_contrary, b2 + 1, name, f"{iv1.name}->{iv2.name}")
            for p, q in ((x1, y2), (y1, x2)):
                if p.step == q.step and p.alter != q.alter:
                    lt = final_pc is not None and q.alter > p.alter and (q.midi + 1) % 12 == final_pc
                    add("T4.CROSS_RELATION", params.cross_relation_lt if lt else "error", b2 + 1, name, f"{p}/{q}")
            if p3.overlap != "off" and (a, b) in [(y, x) for x, y in ADJACENT] + list(ADJACENT):
                lo, hi = (x1, x2, y1, y2) if ORDER[a] > ORDER[b] else (y1, y2, x1, x2), None
                l1, l2, h1, h2 = lo
                if l1.midi < h1.midi and l2.midi < h2.midi and (l2.midi > h1.midi or h2.midi < l1.midi):
                    add("T4.OVERLAP", p3.overlap, b2 + 1, name)


def crossing(moments, p3, add):
    if p3.crossing == "off":
        return
    seen = set()
    for bar, _, snd in moments:
        for lo, hi in ADJACENT:
            p, q = snd[lo], snd[hi]
            if p is not None and q is not None and p.midi > q.midi and (bar, lo) not in seen:
                seen.add((bar, lo))
                add("T4.CROSSING", p3.crossing, bar + 1, pair_name(lo, hi))


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def params_for(fx):
    base = PROFILES[fx["profile"]]
    over = dict(fx.get("params", {}))
    t3o = over.pop("t3", None)
    t3so = over.pop("t3s", None)
    p = replace(base, **over) if over else base
    if t3o:
        p = replace(p, t3=replace(p.t3, **t3o))
    if t3so:
        p = replace(p, t3s=replace(p.t3s, **t3so))
    return p


def run(fx):
    return analyse(fx["final"], fx["species"], fx["voices"], fx["cf"], fx.get("moving"), params_for(fx),
                   fx.get("fragment", False))


def key_of(f):
    return (f.rule, f.severity, f.at, f.voices)


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found = run(fx)
        got = {key_of(f) for f in found}
        exp = {(e["rule"], e["severity"], e["at"], e.get("voices", "")) for e in fx.get("expect", [])}
        ok = got == exp
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if key_of(f) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--analyse":
        prof, final, species, cf, moving = a[1:6]
        vs = dict(zip(VOICES, a[6:10]))
        found = analyse(final, int(species), vs, cf, None if moving == "-" else moving, PROFILES[prof])
        for f in sorted(found, key=lambda f: f.at):
            print(f.at, f.rule, f.severity, f.voices, f.detail)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/four-voice.json") else 0)
