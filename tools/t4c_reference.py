#!/usr/bin/env python3
"""
Punctus four-voice combined species reference checker, after Fux's Fig.204 (research aid).

The executable twin of docs/rulebook-four-voice-combined.md: it proves that every fixture in
fixtures/four-voice-combined.json produces exactly the findings the rulebook says it should. It is
not the product engine.

Fux, Gradus Part III ch.5 (Mann 1965 p.137): "As we have now completed the five species singly, I
want to urge you to write them also in combination. Keeping the same cantus firmus you may
combine, for example, half notes, quarters, and ligatures. Thus each part will have its own
characteristic motion ... In doing this you should make an effort to take into account at once
what has been said about each species separately and to observe strictly what applies to the
voices in their relation to each other." Fig.204: the cantus in the bass, half notes in the
soprano, quarters in the alto, ligatures in the tenor.

The checker widens tools/t3m_reference.py (Fig.134, two moving voices) to three moving voices,
and takes the four-voice rules of tools/t4_reference.py:

  1. each moving voice against the cantus, by the two-voice checker of its own species (2 half
     notes, 3 quarters, 4 ligatures), with the lowest of the other two added voices, as it sounds
     when the judged note is struck, as the floor;
  2. each pair of moving voices (section 4.2, T4C.*): notes struck together are consonant; a note
     struck against another voice's held note is consonant, or a passing note, lower neighbour or
     cambiata of the quarters, unless the held note is a suspension that resolves down by step;
     a tied note dissonant against a voice struck under it resolves down by step; the same
     perfect consonance on shared attacks half a bar apart, by similar motion, as accented
     perfects in the second species;
  3. the four-voice rules on every vertical (every attack of any voice), as t4_reference.

Voices are soprano, alto, tenor, bass. One holds the cantus in whole notes; each of the others
takes the species given in the fixture's "species" map (2, 3 or 4), written with values ("x/d":
1 whole, 2 half, 4 quarter; "r" rest, "~" tied over).

Usage:
    python3 -I tools/t4c_reference.py fixtures/four-voice-combined.json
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
import t4_reference as t4  # noqa: E402
from t3_reference import Finding  # noqa: E402
from t3s_reference import UNIT, at, parse_voice, species_bars, last_note  # noqa: E402
from fs_reference import P, interval, motion, perfect_class, classify, classify_over  # noqa: E402
from t4_reference import VOICES, ORDER, PAIRS, pair_name, sounding  # noqa: E402

SPECIES_NAME = {2: "half notes", 3: "quarters", 4: "ligatures"}


# --------------------------------------------------------------------------
# Profile settings (rulebook-four-voice-combined.md section 5). Each field is one named toggle.
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class ParamsC:
    # The four-voice settings (t4_reference): the three-voice and species settings under them,
    # hidden perfects by pair, the low third, the tritone between upper voices, the any-fourth floor.
    four: t4.Params4 = t4.FUX_LITERAL
    # T4C.VERT.STRUCK: two moving voices struck together on a dissonance.
    struck_dissonance: str = "error"
    # T4C.VERT.HELD: a note dissonant against another moving voice's held note, not a passing note,
    # lower neighbour or cambiata of the quarters, and the held note not a suspension.
    held_dissonance: str = "error"
    # T4C.SUSP.RESOLUTION: a tied note dissonant against a voice struck under it that does not
    # resolve down by step (Fux's fourth species against every voice, p.137 "each species").
    susp_resolution: str = "error"
    # T4C.PERFECT.STRUCK: the same perfect consonance between two moving voices on shared attacks
    # half a bar apart, by similar motion, unless the faster voice skips a third or more between.
    struck_perfects: str = "error"
    struck_save_leap: int = 3
    # T4.TRIAD.SHARE here: the full triad on one of the first three quarters (as the third species,
    # p.91), in at least this share of the interior bars. Fig.204: 9/9.
    triad_share: float = 0.8
    # MEL.FLAT.MIXED in a moving voice lowered to this severity ("" = unchanged). Fig.204's quarters
    # pass B-flat (bars 5, 8, 9) and its half notes rise B-natural to C (bar 3).
    flat_mixed: str = ""


FUX_LITERAL = ParamsC(four=t4.FUX_LITERAL, flat_mixed="suggestion")
STRICT = ParamsC(four=t4.STRICT)
PROFILES = {"fux-literal": FUX_LITERAL, "strict": STRICT}


def step_between(a, b):
    return a is not None and b is not None and fs.melodic(a, b)[0].size == 2


def resolves_down(evs, e):
    """The tied note e: is the next attack in its voice a step down?"""
    k = evs.index(e)
    nxt = next((x for x in evs[k + 1:] if not x.tied), None)
    return (nxt is not None and nxt.pitch is not None and e.pitch is not None
            and nxt.pitch.midi < e.pitch.midi and step_between(e.pitch, nxt.pitch))


def weak_licensed(vevs, e, sp, sp3):
    """Is e a weak-beat dissonance its species allows: in the quarters, off the downbeat, a passing
    note, lower neighbour or cambiata (t3m_reference.licensed); in the half notes, the second half
    reached and left by step in one direction? The ligatures' struck note is never licensed."""
    import t3m_reference as t3m
    if e.pos == 0 or e.tied or sp == 4:
        return False
    xn = [x for x in vevs if not x.tied]
    k = xn.index(e)
    prev = xn[k - 1].pitch if k > 0 else None
    nxt = xn[k + 1].pitch if k + 1 < len(xn) else None
    if sp == 3:
        return t3m.licensed(prev, e.pitch, nxt, xn, k, sp3)
    if prev is None or nxt is None:
        return False
    a, ad = fs.melodic(prev, e.pitch)
    b, bd = fs.melodic(e.pitch, nxt)
    return a.size == 2 and b.size == 2 and ad == bd


# --------------------------------------------------------------------------
# Analysis
# --------------------------------------------------------------------------
def analyse(final, voices, cf, species, params=FUX_LITERAL, fragment=False):
    """voices: {voice: string}; cf: the cantus voice; species: {voice: 2|3|4} for the others.
    Returns findings (t3_reference.Finding, 'at' = 1-based bar)."""
    F = []
    P4 = params.four
    p3, ps = P4.t3, P4.t3s

    def add(rule, sev, bar, vv="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, bar, vv, detail))

    movers = [v for v in VOICES if v != cf]
    if sorted(species) != sorted(movers) or any(species[v] not in (2, 3, 4) for v in movers):
        raise ValueError("each added voice takes species 2, 3 or 4")
    evs = {v: parse_voice(voices[v]) for v in VOICES}
    n = len(evs[cf])
    cline = [e.pitch for e in evs[cf]]
    final_pc = P(final + "4").midi % 12
    complete = not fragment and all(e.pitch is not None or e.rest for v in VOICES for e in evs[v])
    fmode = t4.floor_mode(P4)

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

    def pitch_at(v, bar, pos):
        e = at(evs[v], bar, pos)
        return e.pitch if e is not None and not e.rest else None

    def floor_of(vs, bar, pos):
        ps_ = [pitch_at(x, bar, pos) for x in vs]
        ps_ = [p for p in ps_ if p is not None]
        return min(ps_, key=lambda p: p.midi) if ps_ else None

    # ---- layer 1: each moving voice against the cantus ------------------------------------------
    for mv in movers:
        sp = species[mv]
        others = [x for x in movers if x != mv]
        analyser, prof = T3S.ANALYSERS[sp]
        extra = dict(dict(ps.species_extra).get(sp, ()))
        spp = prof(ps.species_profile, extra)
        sbars = species_bars(evs[mv], sp)
        ligatures = [e.bar for e in evs[mv] if e.tied and e.pos == 0] if sp in (2, 3) else []
        if sp == 3:
            def floor(e, others=others):
                return floor_of(others, e.bar, e.beat * 2)
        else:
            def floor(e, others=others):
                return floor_of(others, e.bar, e.beat * (UNIT // 2))
        position = "lower" if ORDER[cf] > ORDER[mv] else "upper"
        found, _ = analyser(final, cline, sbars, position, fragment, spp, floor=floor, floor_tritone=fmode)
        for f in found:
            if f.rule.startswith(T3S.DROP):
                continue
            b = f.bars[0] - 1
            if b in ligatures and f.rule in ("CP2.VERT.DOWNBEAT_DISSONANCE", "CP2.MEL.REPEAT", "MEL.REPEAT.NOTE",
                                             "CP3.VERT.DOWNBEAT_DISSONANCE", "CP3.MEL.REPEAT"):
                continue
            if b + 1 in ligatures and f.rule in ("MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"):
                continue
            if sp == 4 and f.rule == "CP4.RHYTHM.REST":
                continue
            if sp == 4 and f.rule == "CP4.RHYTHM.OPEN_REST" and any(e.rest for e in evs[mv] if e.bar == 0):
                continue
            if f.rule in ("CP2.RHYTHM.WHOLE_NOTE", "CP3.RHYTHM.BAR") and b == n - 2:
                add("T4S.PENULT.WHOLE", P4.penult_whole, b + 1, mv, "a whole note in the next-to-last bar")
                continue
            if (f.rule in ("CP2.MEL.REPEAT", "CP3.MEL.REPEAT", "MEL.REPEAT.NOTE") and b == n - 2
                    and t4.penult_whole(evs[mv], b)):
                continue
            if f.rule == "CP3.VERT.THIRD_BEAT" and "without consonant neighbours" in f.detail and t4.quarter_run(evs[mv], b):
                add("T4S.QUARTER.RUN", P4.quarter_run, b + 1, pair_name(mv, cf), f.detail)
                continue
            sev = f.severity
            if f.rule.startswith(("MEL.REPEAT", "CP2.MEL.REPEAT")) and p3.repeat == "off" and sev != "error":
                continue
            relax = dict(p3.line_relax)
            if f.rule in relax and sev != "error":
                sev = relax[f.rule]
            if f.rule == "MEL.FLAT.MIXED" and params.flat_mixed:
                sev = params.flat_mixed
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                kept = t4.ficta_judged(f, evs, mv, ps, n)
                if kept is None:
                    continue
                sev = kept
            vv = mv if f.rule.startswith(T3S.LINE) else pair_name(mv, cf)
            add(f.rule, sev, f.bars[0], vv, f.detail)
        if sp == 2:
            T3S.accented_similar(evs[mv], cline, n, spp, lambda b1, b2, d, mv=mv: add(
                "CP2.PERFECT.ACCENTED", spp.accented_perfects, b1, pair_name(mv, cf), d))
        for lb in ligatures:
            if n - lb not in ps.ligature_bars:
                add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence")
        for e in evs[mv]:
            if sp == 4 and e.rest and e.bar > 0:
                add("T3S.SYNC.REST", ps.sync_rest, e.bar + 1, mv)
            if sp == 4 and e.rest and e.bar == 0 and e.dur == UNIT:
                add("T3S.SYNC.OPEN_BAR_REST", ps.open_bar_rest, 1, mv)

    # ---- layer 2: each pair of moving voices ---------------------------------------------------
    sp3 = T3S.ANALYSERS[3][1](ps.species_profile, dict(dict(ps.species_extra).get(3, ())))
    seen = set()
    for a, b in combinations(movers, 2):
        name = pair_name(a, b)
        for x, y in ((a, b), (b, a)):
            xn = [e for e in evs[x] if not e.tied]
            for k, e in enumerate(xn):
                if e.pitch is None or e.rest or e.bar >= n:
                    continue
                ye = at(evs[y], e.bar, e.pos)
                if ye is None or ye.pitch is None or ye.rest:
                    continue
                under = floor_of([v for v in VOICES if v not in (x, y)], e.bar, e.pos)
                iv = interval(e.pitch, ye.pitch)
                if classify_over(iv, e.pitch, ye.pitch, under, fmode) != "dissonant":
                    continue
                # a weak-beat dissonance its own species allows (a passing quarter or half note, the
                # quarters' lower neighbour or cambiata) is free against every voice (Fig.204 bar 10)
                if weak_licensed(evs[x], e, species[x], sp3) or (
                        not ye.tied and weak_licensed(evs[y], ye, species[y], sp3)):
                    continue
                struck = ye.bar * UNIT + ye.pos == e.bar * UNIT + e.pos and not ye.tied
                if struck:
                    if (e.bar, e.pos, name) not in seen:
                        seen.add((e.bar, e.pos, name))
                        add("T4C.VERT.STRUCK", params.struck_dissonance, e.bar + 1, name, iv.name)
                    continue
                # y holds a note tied over the bar line while x strikes: a suspension, free when it
                # resolves down by step (Fig.204 bar 4: D4 in the quarters against the held C4)
                if ye.tied and resolves_down(evs[y], ye):
                    continue
                if ye.tied and e.pos == 0:
                    if (e.bar, "s", y) not in seen:
                        seen.add((e.bar, "s", y))
                        add("T4C.SUSP.RESOLUTION", params.susp_resolution, e.bar + 1, name,
                            f"{ye.pitch} tied over, dissonant against {e.pitch}, does not resolve down by step")
                    continue
                if fragment and k + 1 >= len(xn):
                    continue
                if (e.bar, e.pos, name) not in seen:
                    seen.add((e.bar, e.pos, name))
                    add("T4C.VERT.HELD", params.held_dissonance, e.bar + 1, name,
                        f"{e.pitch} in the {SPECIES_NAME[species[x]]} against {ye.pitch} held in the {SPECIES_NAME[species[y]]}")
        # the same perfect consonance on shared attacks half a bar apart (as CP2.PERFECT.ACCENTED)
        shared = [(bb, pp, s) for bb, pp, s in moments
                  if s[a] is not None and s[b] is not None
                  and any(z.bar == bb and z.pos == pp and not z.tied for z in evs[a])
                  and any(z.bar == bb and z.pos == pp and not z.tied for z in evs[b])]
        fast = a if species[a] == 3 else b if species[b] == 3 else a if species[a] <= species[b] else b
        for (b1, p1, s1), (b2, p2, s2) in zip(shared, shared[1:]):
            if (b2 * UNIT + p2) - (b1 * UNIT + p1) != UNIT // 2:
                continue
            i1, i2 = interval(s1[a], s1[b]), interval(s2[a], s2[b])
            c1, c2 = perfect_class(i1), perfect_class(i2)
            if not c2 or c1 != c2:
                continue
            if motion(s1[a], s1[b], s2[a], s2[b]) not in ("similar", "parallel"):
                continue
            span = [z.pitch for z in evs[fast] if not z.tied and z.pitch is not None
                    and b1 * UNIT + p1 <= z.bar * UNIT + z.pos <= b2 * UNIT + p2]
            leap = max((fs.melodic(u, w)[0].size for u, w in zip(span, span[1:])), default=0)
            if params.struck_save_leap and leap >= params.struck_save_leap:
                continue
            add("T4C.PERFECT.STRUCK", params.struck_perfects, b2 + 1, name, f"{i1.name} -> {i2.name}")

    # ---- layer 3: verticals (t4_reference) ------------------------------------------------------
    for bar, pos, snd in moments:
        live = {v: p for v, p in snd.items() if p is not None}
        if len(live) == 4:
            s = sounding(live)
            bass = s[0][1]
            for (v1, p1), (v2, p2) in combinations(s[1:], 2):
                up = interval(p1, p2)
                if up.simple in (4, 5) and up.quality in ("A", "d") and up.semis % 12 == 6:
                    if classify(interval(bass, p1)) != "dissonant" and classify(interval(bass, p2)) != "dissonant" \
                            and (bar, "t", v1, v2) not in seen:
                        seen.add((bar, "t", v1, v2))
                        add("T4.VERT.UPPER_TRITONE", P4.upper_tritone, bar + 1, pair_name(v1, v2), up.name)
            if pos == 0 and (0 < bar < n - 1 or fragment):
                for v1, v2 in PAIRS:
                    if live[v1].midi == live[v2].midi and (bar, "u", v1, v2) not in seen:
                        seen.add((bar, "u", v1, v2))
                        add("T4.VERT.UNISON", p3.unison, bar + 1, pair_name(v1, v2))
            if pos == 0 and bass.midi < P(P4.low_third_below).midi:
                for v, p in s[1:]:
                    if interval(bass, p).size == 3 and (bar, "3") not in seen:
                        seen.add((bar, "3"))
                        add("T4.CHORD.LOW_THIRD", P4.low_third, bar + 1, pair_name(s[0][0], v))
    t4.progression(moments, n, P4, add, final_pc)
    t4.crossing(moments, p3, add)

    # ---- the triad (on one of the first three quarters, as the third species, p.91) -------------
    full = interior = 0
    for i in range(1, n - 1):
        cand = [snd for bar, pos, snd in moments if bar == i and pos in (0, 2, 4)]
        if not cand or any(snd[v] is None for snd in cand for v in VOICES):
            continue
        interior += 1
        if any(t4.full_triad(snd) for snd in cand):
            full += 1
    if complete and interior and full / interior < params.triad_share:
        add("T4.TRIAD.SHARE", P4.triad_share_sev, 1, "", f"{full}/{interior} bars with the full triad")
    if fragment:
        return F

    # ---- opening --------------------------------------------------------------------------------
    first = [snd for bar, pos, snd in moments if bar == 0]
    if first:
        s0 = sounding({v: x for v, x in first[0].items() if x is not None})
        if s0 and s0[0][1].midi % 12 != final_pc:
            add("T4.OPEN.BASS", "error", 1, s0[0][0], str(s0[0][1]))
        for v, x in s0[1:]:
            iv = interval(s0[0][1], x)
            if iv.simple not in (1, 3, 5, 8):
                add("T4.OPEN.INTERVAL", "error", 1, pair_name(s0[0][0], v), iv.name)
        for mv in movers:
            entry = next((e for e in evs[mv] if e.bar == 0 and e.pos > 0 and e.pitch is not None), None)
            if entry is None or first[0][mv] is not None:
                continue
            here = [x for v, x in first[0].items() if x is not None]
            low = min(here, key=lambda x: x.midi)
            if entry.pitch.midi < low.midi:
                if entry.pitch.midi % 12 != final_pc:
                    add("T4.OPEN.BASS", "error", 1, mv, str(entry.pitch))
            else:
                iv = interval(low, entry.pitch)
                if iv.simple not in (1, 3, 5, 8):
                    add("T4.OPEN.INTERVAL", "error", 1, mv, iv.name)

    # ---- close and cadence ----------------------------------------------------------------------
    last = {v: at(evs[v], n - 1, 0) for v in VOICES}
    pen = {v: last_note(evs[v], n - 2) for v in VOICES}
    if all(last[v] is not None and last[v].pitch is not None for v in VOICES):
        s = sounding({v: last[v].pitch for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T4.CLOSE.BASS", "error", n, s[0][0], str(s[0][1]))
        for v, x in s[1:]:
            iv = interval(s[0][1], x)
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
                    x, y = pen[v], last[v].pitch
                    if y.midi % 12 == final_pc and x.step == fs.CADENTIAL_RAISE[final] and x.alter == 0 and y.midi > x.midi:
                        add("T4.CAD.LEADING_TONE", p3.fs_params.leading_tone, n - 1, v, f"{x} should be raised")
    return F


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def params_for(fx):
    base = PROFILES[fx["profile"]]
    over = dict(fx.get("params", {}))
    fo = over.pop("four", None)
    p = replace(base, **over) if over else base
    if fo:
        p = replace(p, four=replace(p.four, **fo))
    return p


def run(fx):
    return analyse(fx["final"], fx["voices"], fx["cf"], fx["species"], params_for(fx), fx.get("fragment", False))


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
    sys.exit(1 if run_fixtures(a[0] if a else "fixtures/four-voice-combined.json") else 0)
