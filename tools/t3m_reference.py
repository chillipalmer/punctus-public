#!/usr/bin/env python3
"""
Punctus three-voice mixed values reference checker (research aid).

The executable twin of docs/rulebook-three-voice-mixed.md: it proves that every fixture in
fixtures/three-voice-mixed.json produces exactly the findings the rulebook says it should. It is
not the product engine.

Fux, Gradus Part II ch.3 (Mann 1965 p.93, Fig.134): after the third species in three voices,
"take the cantus firmi of all six modes again ... and work them out in such a way that in one part
quarters are set, in another half notes, and in the third, whole notes". Two voices move at once,
so the checker of rulebook-three-voice-species.md (one moving voice) is widened:

  1. each moving voice against the cantus, by its own two-voice species checker: the quarters by
     ts_reference (third species), the half notes by ss_reference (second species). The third voice
     is the floor (fs_reference.classify_over), taken at the moment each note is struck, since it
     moves too.
  2. the quarters against the half notes (section 4, T3M.*): where both strike together they must
     be consonant; a quarter dissonant against a held half note is a passing note, or one of the
     third species' licensed figures; the same perfect consonance on successive shared attacks
     reached by similar motion, as accented perfects in the second species.
  3. the three-voice rules on every vertical (every attack of any voice), as t3s_reference.

Voices are named upper, middle, lower (the written parts). The quarters and the half notes are
written with values ("x/d" tokens: 1 whole, 2 half, 4 quarter; "r" rest, "~" tied over); the
cantus one whole note per bar.

Usage:
    python3 -I tools/t3m_reference.py fixtures/three-voice-mixed.json
    python3 -I tools/t3m_reference.py --analyse fux-literal D lower "D4/4 E4/4 ..." "A3/2 D4/2 | ..." "D3 F3 ..."
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_reference as fs  # noqa: E402
import t3_reference as t3  # noqa: E402
import t3s_reference as t3s  # noqa: E402
import ss_reference as ss  # noqa: E402
import ts_reference as ts  # noqa: E402
from fs_reference import P, interval, motion, perfect_class, classify, classify_over  # noqa: E402
from t3_reference import VOICES, PAIRS, Finding, pair_name, sounding  # noqa: E402
from t3s_reference import UNIT, at, parse_voice, species_bars, last_note, progression, crossing  # noqa: E402


# --------------------------------------------------------------------------
# Profile settings (rulebook-three-voice-mixed.md section 5). Each field is one named toggle.
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class ParamsM:
    # The settings of three-voice species (t3s_reference): its t3 settings, two-voice profile,
    # per-species changes, the tritone above the bass, the cadence ligature, the ficta step.
    s: t3s.ParamsS = t3s.FUX_LITERAL
    # Mann n.4 p.93: "In the second species a whole note may occasionally be used in the next to the
    # last measure" (Fig.134 bar 10). Bars of the half-note voice, counted from the end, that may
    # hold one whole note.
    halves_whole_bars: tuple = ("penultimate",)
    # T3M.VERT.STRUCK: the quarters and the half notes struck together on a dissonance.
    struck_dissonance: str = "error"
    # T3M.VERT.HELD: a quarter dissonant against a held half note that is not a passing note (or a
    # lower neighbour, or the cambiata, where the third species allows them against the cantus).
    held_dissonance: str = "error"
    # T3M.PERFECT.STRUCK: the same perfect consonance between quarters and half notes on successive
    # shared attacks, by similar motion (as CP2.PERFECT.ACCENTED, saved by a skip of a third or
    # more in the quarters: Fig.120).
    struck_perfects: str = "error"
    struck_save_leap: int = 3
    # T3.TRIAD.SHARE: the least share of interior bars with the full triad on one of the first three
    # quarters (as the third species, p.91). Fig.134: 8/9.
    triad_share: float = 0.5
    # MEL.FLAT.MIXED in the half notes or the quarters lowered to this severity ("" = unchanged).
    # Fig.134's half notes rise B-natural to C-sharp and D (bar 3), then fall D, B-flat, G (bar 5).
    flat_mixed: str = ""


FUX_LITERAL = ParamsM(s=t3s.FUX_LITERAL, flat_mixed="suggestion")
STRICT = ParamsM(s=t3s.STRICT)
PROFILES = {"fux-literal": FUX_LITERAL, "strict": STRICT}


def roles(voices):
    """(quarters, halves, cantus) voice names, from the written values."""
    q = h = c = None
    for v in VOICES:
        s = voices[v]
        if "/" not in s:
            c = v
        elif "/4" in s or "/8" in s:
            q = v
        else:
            h = v
    if None in (q, h, c):
        raise ValueError("one voice of quarters, one of half notes and the cantus expected")
    return q, h, c


def step_between(a, b):
    return a is not None and b is not None and fs.melodic(a, b)[0].size == 2


# --------------------------------------------------------------------------
# Analysis
# --------------------------------------------------------------------------
def analyse(final, voices, cf, params=FUX_LITERAL, fragment=False):
    """voices: {voice: string}; cf: the cantus voice. Returns t3_reference.Finding, 'at' = 1-based bar."""
    F = []
    ps = params.s
    p3 = ps.t3

    def add(rule, sev, bar, vv="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, bar, vv, detail))

    q, h, c = roles(voices)
    if c != cf:
        raise ValueError("the whole-note voice is the cantus")
    evs = {v: parse_voice(voices[v]) for v in VOICES}
    n = len(evs[cf])
    cline = [e.pitch for e in evs[cf]]
    final_pc = P(final + "4").midi % 12
    complete = not fragment and all(e.pitch is not None or e.rest for v in VOICES for e in evs[v])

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

    ligatures = [e.bar for e in evs[h] if e.tied and e.pos == 0]

    # ---- layer 1: each moving voice against the cantus ------------------------------------
    for mv, species in ((q, 3), (h, 2)):
        other = h if mv == q else q
        analyser, prof = t3s.ANALYSERS[species]
        extra = dict(dict(ps.species_extra).get(species, ()))
        if species == 2:
            extra["whole_note_bars"] = params.halves_whole_bars
        sp = prof(ps.species_profile, extra)
        sbars = species_bars(evs[mv], species)
        if species == 3:
            def floor(e, other=other):
                return pitch_at(other, e.bar, e.beat * 2)
        else:
            def floor(e, other=other):
                return pitch_at(other, e.bar, e.beat * (UNIT // 2))
        position = "lower" if VOICES.index(cf) > VOICES.index(mv) else "upper"
        found, _ = analyser(final, cline, sbars, position, fragment, sp, floor=floor, floor_tritone=ps.floor_tritone)
        for f in found:
            if f.rule.startswith(t3s.DROP):
                continue
            b = f.bars[0] - 1
            if mv == h and b in ligatures and f.rule in ("CP2.VERT.DOWNBEAT_DISSONANCE", "CP2.MEL.REPEAT", "MEL.REPEAT.NOTE"):
                continue
            if mv == h and b + 1 in ligatures and f.rule in ("MEL.REPEAT.NOTE", "CP2.MEL.REPEAT"):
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
                wl = {cf: cline}
                kept = t3s.ficta_judged(f, evs, mv, wl, [cf], ps, n)
                if kept is None:
                    continue
                sev = kept
            vv = mv if f.rule.startswith(t3s.LINE) else pair_name(mv, cf)
            add(f.rule, sev, f.bars[0], vv, f.detail)
        if species == 2:
            t3s.accented_similar(evs[mv], cline, n, sp, lambda b1, b2, d, mv=mv: add(
                "CP2.PERFECT.ACCENTED", sp.accented_perfects, b1, pair_name(mv, cf), d))

    # ---- layer 2: the quarters against the half notes ----------------------------------------
    sp3 = t3s.ANALYSERS[3][1](ps.species_profile, dict(dict(ps.species_extra).get(3, ())))
    qn = [e for e in evs[q] if not e.tied]
    qh = pair_name(q, h)
    seen = set()
    for k, e in enumerate(qn):
        if e.pitch is None or e.rest:
            continue
        he = at(evs[h], e.bar, e.pos)
        if he is None or he.pitch is None or he.rest:
            continue
        under = pitch_at(cf, e.bar, e.pos)
        iv = interval(e.pitch, he.pitch)
        if classify_over(iv, e.pitch, he.pitch, under, ps.floor_tritone) != "dissonant":
            continue
        struck = he.bar * UNIT + he.pos == e.bar * UNIT + e.pos and not he.tied
        if struck:
            if (e.bar, e.pos) not in seen:
                seen.add((e.bar, e.pos))
                add("T3M.VERT.STRUCK", params.struck_dissonance, e.bar + 1, qh, iv.name)
            continue
        prev = qn[k - 1].pitch if k > 0 else None
        nxt = qn[k + 1].pitch if k + 1 < len(qn) else None
        if prev is None or nxt is None:
            if fragment:
                continue
        if licensed(prev, e.pitch, nxt, qn, k, sp3):
            continue
        add("T3M.VERT.HELD", params.held_dissonance, e.bar + 1, qh, iv.name)

    shared = [(b, p, s) for b, p, s in moments
              if s[q] is not None and s[h] is not None
              and any(x.bar == b and x.pos == p and not x.tied for x in evs[h])
              and any(x.bar == b and x.pos == p for x in qn)]
    for (b1, p1, s1), (b2, p2, s2) in zip(shared, shared[1:]):
        if (b2 * UNIT + p2) - (b1 * UNIT + p1) != UNIT // 2:
            continue
        lo1, up1 = sorted((s1[q], s1[h]), key=lambda p: p.midi)
        a, b = interval(s1[q], s1[h]), interval(s2[q], s2[h])
        pa, pb = perfect_class(a), perfect_class(b)
        if not pb or pa != pb:
            continue
        if motion(s1[h], s1[q], s2[h], s2[q]) not in ("similar", "parallel"):
            continue
        span = [x.pitch for x in qn if b1 * UNIT + p1 <= x.bar * UNIT + x.pos <= b2 * UNIT + p2 and x.pitch is not None]
        leap = max((fs.melodic(x, y)[0].size for x, y in zip(span, span[1:])), default=0)
        if params.struck_save_leap and leap >= params.struck_save_leap:
            continue
        add("T3M.PERFECT.STRUCK", params.struck_perfects, b2 + 1, qh, f"{a.name} -> {b.name}")

    # ---- layer 3: verticals (t3s_reference) ---------------------------------------------------
    for bar, pos, snd in moments:
        if any(snd[v] is None for v in VOICES):
            continue
        s = sounding(snd)
        up = interval(s[1][1], s[2][1])
        if up.simple in (4, 5) and up.quality in ("A", "d") and up.semis % 12 == 6:
            if all(classify(interval(s[0][1], x)) != "dissonant" for _, x in s[1:]) and (bar, "t") not in seen:
                seen.add((bar, "t"))
                add("T3.VERT.UPPER_TRITONE", p3.upper_tritone, bar + 1, pair_name(s[1][0], s[2][0]), up.name)
        if pos == 0 and (0 < bar < n - 1 or fragment):
            for v1, v2 in PAIRS:
                if snd[v1].midi == snd[v2].midi and (bar, "u", v1, v2) not in seen:
                    seen.add((bar, "u", v1, v2))
                    add("T3.VERT.UNISON", p3.unison, bar + 1, pair_name(v1, v2))
    progression(moments, n, p3, add)
    crossing(moments, p3, add)

    # ---- the triad (p.91: on one of the first three quarters) --------------------------------
    full = interior = 0
    for i in range(1, n - 1):
        cand = [snd for bar, pos, snd in moments if bar == i and pos in (0, 2, 4)]
        if not cand or any(snd[v] is None for snd in cand for v in VOICES):
            continue
        interior += 1
        if any(t3.has_full_triad(*[p for _, p in sounding(snd)]) for snd in cand):
            full += 1
    if complete and interior and full / interior < params.triad_share:
        add("T3.TRIAD.SHARE", p3.triad_share_sev, 1, "", f"{full}/{interior} bars with the full triad")

    # ---- the cadence ligature in the half notes (t3s_reference) ------------------------------
    for lb in ligatures:
        if n - lb not in ps.ligature_bars:
            add("T3S.LIGATURE.PLACE", "error", lb + 1, h, "a ligature only at the cadence")
        e = at(evs[h], lb, 0)
        nxt = next((x for x in evs[h] if x.bar * UNIT + x.pos > lb * UNIT and not x.tied), None)
        sn = next((snd for bar, pos, snd in moments if bar == lb and pos == 0), None)
        if e is None or e.pitch is None or sn is None:
            continue
        if t3s.vertical_dissonant(h, sn, ps) and (nxt is None or nxt.pitch is None or not step_between(e.pitch, nxt.pitch)
                                                  or nxt.pitch.midi > e.pitch.midi):
            add("T3S.LIGATURE.RESOLUTION", "error", lb + 1, h, "a dissonant ligature resolves down by step")
    if fragment:
        return F

    # ---- opening ------------------------------------------------------------------------------
    first = [snd for bar, pos, snd in moments if bar == 0]
    if first:
        s0 = sounding({v: x for v, x in first[0].items() if x is not None})
        if s0 and s0[0][1].midi % 12 != final_pc:
            add("T3.OPEN.BASS", "error", 1, s0[0][0], str(s0[0][1]))
        for v, x in s0[1:]:
            iv = interval(s0[0][1], x)
            if iv.simple not in (1, 3, 5, 8):
                add("T3.OPEN.INTERVAL", "error", 1, pair_name(s0[0][0], v), iv.name)
        for mv in (q, h):
            entry = next((e for e in evs[mv] if e.bar == 0 and e.pos > 0 and e.pitch is not None), None)
            if entry is None or first[0][mv] is not None:
                continue
            here = [x for v, x in first[0].items() if x is not None]
            low = min(here, key=lambda x: x.midi)
            if entry.pitch.midi < low.midi:
                if entry.pitch.midi % 12 != final_pc:
                    add("T3.OPEN.BASS", "error", 1, mv, str(entry.pitch))
            else:
                iv = interval(low, entry.pitch)
                if iv.simple not in (1, 3, 5, 8):
                    add("T3.OPEN.INTERVAL", "error", 1, mv, iv.name)

    # ---- close and cadence ---------------------------------------------------------------------
    last = {v: at(evs[v], n - 1, 0) for v in VOICES}
    pen = {v: last_note(evs[v], n - 2) for v in VOICES}
    if all(last[v] is not None and last[v].pitch is not None for v in VOICES):
        s = sounding({v: last[v].pitch for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T3.CLOSE.BASS", "error", n, s[0][0], str(s[0][1]))
        for v, x in s[1:]:
            iv = interval(s[0][1], x)
            if iv.simple == 3 and iv.quality == "m":
                add("T3.CLOSE.MINOR_THIRD", "error", n, pair_name(s[0][0], v))
            elif iv.simple == 3:
                add("T3.CLOSE.MAJOR_THIRD", p3.close_major_third, n, pair_name(s[0][0], v))
            elif perfect_class(iv) is None:
                add("T3.CLOSE.INTERVAL", "error", n, pair_name(s[0][0], v), iv.name)
        if all(pen[v] is not None for v in VOICES):
            if not any(t3.clausula(pen[x], pen[y], last[x].pitch, last[y].pitch, final_pc) for x, y in PAIRS):
                bv = s[0][0]
                step = fs.melodic(pen[bv], last[bv].pitch)
                sev = ps.clausula_bass_step if step[0].size == 2 and step[1] < 0 else "error"
                add("T3.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1")
            if final in fs.CADENTIAL_RAISE:
                for v in VOICES:
                    x, y = pen[v], last[v].pitch
                    if y.midi % 12 == final_pc and x.step == fs.CADENTIAL_RAISE[final] and x.alter == 0 and y.midi > x.midi:
                        add("T3.CAD.LEADING_TONE", p3.fs_params.leading_tone, n - 1, v, f"{x} should be raised")
    return F


def licensed(prev, cur, nxt, qn, k, sp3):
    """A quarter dissonant against a held half note: a passing note (step in, step on, the same
    way), a lower neighbour where the third species allows one (Fig.132 bar 10), or the cambiata
    (step down into it, a third down out of it, then a step up: Fux p.41)."""
    if prev is None or nxt is None:
        return False
    a, ad = fs.melodic(prev, cur)
    b, bd = fs.melodic(cur, nxt)
    if a.size == 2 and b.size == 2 and ad == bd:
        return True
    if (a.size == 2 and b.size == 2 and ad < 0 < bd and sp3.dissonant_neighbour in ("lower", "both")):
        return True
    if a.size == 2 and ad < 0 and b.size == 3 and bd < 0 and k + 2 < len(qn) and qn[k + 2].pitch is not None:
        c, cd = fs.melodic(nxt, qn[k + 2].pitch)
        if c.size == 2 and cd > 0:
            return True
    return False


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def params_for(fx):
    base = PROFILES[fx["profile"]]
    over = dict(fx.get("params", {}))
    so = over.pop("s", None)
    p = replace(base, **over) if over else base
    if so:
        p = replace(p, s=replace(p.s, **so))
    return p


def key_of(f):
    return (f.rule, f.severity, f.at, f.voices)


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found = analyse(fx["final"], fx["voices"], fx["cf"], params_for(fx), fx.get("fragment", False))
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
        prof, final, cf, up, mid, low = a[1:7]
        found = analyse(final, {"upper": up, "middle": mid, "lower": low}, cf, PROFILES[prof])
        for f in sorted(found, key=lambda f: f.at):
            print(f.at, f.rule, f.severity, f.voices, f.detail)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/three-voice-mixed.json") else 0)
