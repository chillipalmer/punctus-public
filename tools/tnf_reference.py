#!/usr/bin/env python3
"""
Punctus tonal mixed-ratio (florid) reference checker: a counterpoint line that changes its
number of notes from beat to beat against Kennan's metred cantus (Counterpoint 4th ed. pp.38-49,
60-78; Workbook pp.23-27).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-mixed.md, used to prove that every fixture in fixtures/tonal-mixed.json
produces exactly the findings the chapter says it should. It is not the product engine.

It builds on tnr_reference.py (freer rhythm), whose pulse grid, harmony layer and beat rules it
reuses, with one change: the grid has twelve pulses a beat, the least that holds halves, thirds
and quarters of a beat at once, and each beat of the counterpoint carries its own **figure**: one
note, two, three or four, or one of the uneven divisions of p.77 (eighth and two sixteenths, two
sixteenths and an eighth, dotted eighth and sixteenth, the triplet quarter and eighth), with ties
across the beat (pp.73-75, p.78).

Voices are written beat by beat. Beats are separated by spaces and bars by "|". The notes of a
beat are joined by "+", and share the beat equally unless they carry weights:

    C4            one note (a quarter in a quarter-note beat)
    C4+D4         two eighths            C4+D4+E4   a triplet      C4+D4+E4+F4  four sixteenths
    C4:2+D4+E4    an eighth and two sixteenths (weights 2, 1, 1)
    C4:3+D4       dotted eighth and sixteenth     C4:2+D4  triplet quarter and eighth
    -             the note before is held through the whole beat
    -+D4          the note before is held for half the beat (a tie across the bar line), then D4
    r+C4          an opening rest (the counterpoint only, in the first beat)

The weights of a beat add up to 1, 2, 3 or 4 (halves, thirds or quarters of the beat). The last
beat holds one note, the final.

Usage:
    python3 -I tools/tnf_reference.py fixtures/tonal-mixed.json
    python3 -I tools/tnf_reference.py --analyse "C major" 4/4 upper "E5 D5 C5 G4 | ..." "C4+B3 ..."
    python3 -I tools/tnf_reference.py --parity           # agrees with tnr_reference.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Finding, interval, melodic, motion, classify  # noqa: E402
from tn_reference import (  # noqa: E402
    Key, parse_key, TONIC, FIG, CHROMATIC_VOCAB, melodic_interval_rule, chromatic_semitone,
    cross_relations, parse_label,
)
from tn2_reference import FLORID_VOCAB, step, cstep, direction  # noqa: E402
import tnr_reference as tnr  # noqa: E402
from tnr_reference import Grid, Note, perf, strengths, compound, beat_readings, beat_rules, best_path  # noqa: E402

Q = 12                     # pulses a beat


# --------------------------------------------------------------------------
# Parsing: beats of figures to the twelve-pulse grid
# --------------------------------------------------------------------------
def beat_tokens(beat: str, last=False):
    """One beat of a voice as twelve grid tokens (one for the final)."""
    parts = beat.split("+")
    if last:
        if len(parts) != 1 or parts[0] in ("-", "r") or ":" in parts[0]:
            raise ValueError(f"the last beat holds one note, the final: {beat!r}")
        return [parts[0]]
    names, weights = [], []
    for x in parts:
        name, _, w = x.partition(":")
        names.append(name)
        weights.append(int(w) if w else 1)
    total = sum(weights)
    if total not in (1, 2, 3, 4) or min(weights) < 1:
        raise ValueError(f"a beat divides in halves, thirds or quarters: {beat!r}")
    unit = Q // total
    out = []
    for name, w in zip(names, weights):
        out += [name] + [("r" if name == "r" else "-")] * (w * unit - 1)
    return out


def grid_voice(s: str):
    """A voice in beat notation to tnr's token string on a grid of Q pulses a beat."""
    bars = [b.split() for b in s.split("|")]
    flat = [x for b in bars for x in b]
    out_bars, k = [], 0
    for b in bars:
        toks = []
        for x in b:
            toks += beat_tokens(x, last=k == len(flat) - 1)
            k += 1
        out_bars.append(" ".join(toks))
    return " | ".join(out_bars)


def beats_of(s: str):
    return [x for b in s.split("|") for x in b.split()]


# --------------------------------------------------------------------------
# The analysis
# --------------------------------------------------------------------------
def analyse(key: Key, metre: str, cf_s: str, cp_s: str, cf_position, fragment=False, pins=None, chromatic=False,
            info=None):
    """info: a dict that receives the grid and the best reading (tsu_reference.py counts the
    suspensions from them)."""
    p = Q
    if compound(metre):
        raise ValueError("mixed ratios are written in simple metre (rulebook-tonal-mixed.md §1)")
    cf_notes, _, total, first = tnr.parse_voice(grid_voice(cf_s), p)
    cp_notes, opening, cp_total, _ = tnr.parse_voice(grid_voice(cp_s), p, rests=True)
    if (total - 1) % p:
        raise ValueError(f"the cantus has {total} pulses: not whole beats and a final")
    if cp_total != total:
        raise ValueError(f"the counterpoint has {cp_total} pulses, the cantus {total}")
    for name, notes in (("cantus", cf_notes), ("counterpoint", cp_notes)):
        if not notes or notes[-1].start != total - 1:
            raise ValueError(f"the {name} needs a final of its own on the last beat")
    if cf_notes[0].start != 0:
        raise ValueError("the cantus starts on the first pulse")
    g = Grid(cf_notes, cp_notes, p, total, cf_position)
    n = g.n
    strength = strengths(metre, n, first)
    F = []
    line = cp_notes

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    st = cstep if chromatic else step

    def attacks(i):
        lo, hi = g.span(i)
        return sorted(nt.start - lo for nt in line if lo <= nt.start < hi)

    def ends_in(i):
        """Offsets in beat i where a note held from an earlier beat ends: a division point too."""
        lo, hi = g.span(i)
        return sorted(nt.end - lo for nt in line if nt.start < lo < nt.end < hi)

    # ---- the counterpoint as a line (F.LINE, R.LINE) ----------------------------------------
    for a, b in zip(line, line[1:]):
        i2 = g.beat_of(b.start)
        if a.pitch.midi == b.pitch.midi:
            add("TN.MEL.REPEAT", "error", i2 + 1, f"{a.pitch}")
            continue
        iv, d = melodic(a.pitch, b.pitch)
        sev = melodic_interval_rule(iv, d, chromatic)
        if sev:
            add("TN.MEL.INTERVAL", sev, i2 + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor" and not (chromatic and chromatic_semitone(a.pitch, b.pitch)):
            dg, diff = key.degree(a.pitch)
            i = g.beat_of(a.start)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {a.pitch} falls")
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {a.pitch} rises")
    for nt in line:
        if not key.in_key(nt.pitch) and not chromatic:
            add("TN.KEY.CHROMATIC", "error", g.beat_of(nt.start) + 1, str(nt.pitch))
    if chromatic:
        cpv = [(nt.start, g.beat_of(nt.start), nt.pitch) for nt in line]
        cfv = [(nt.start, g.beat_of(nt.start), nt.pitch) for nt in cf_notes]
        for beat, detail in cross_relations(key, [cfv, cpv]):
            add("TN.CROSS_RELATION", "error", beat + 1, detail)
    for k in range(len(line) - 2):
        a, b, c = (x.pitch for x in line[k:k + 3])
        i2 = g.beat_of(line[k + 2].start)
        on_beat = line[k + 2].start % p == 0
        short = line[k + 1].end - line[k + 1].start < p
        if short and st(a, b) and not st(b, c) and b.midi != c.midi and direction(a, b) == direction(b, c):
            add("TN2.MEL.STEP_LEAP", "warning" if on_beat else "suggestion", i2 + 1, f"{a} {b} {c}")
        l1, l2 = not st(a, b) and a.midi != b.midi, not st(b, c) and b.midi != c.midi
        if l1 and l2 and direction(a, b) == direction(b, c):
            if abs(b.midi - a.midi) >= 8 and abs(c.midi - b.midi) >= 8:
                add("TN2.MEL.LEAPS", "warning", i2 + 1, "two large leaps one way")
            elif not any(all(ch.role(key, x) for x in (a, b, c))
                         for ch in FLORID_VOCAB[key.mode] + (CHROMATIC_VOCAB[key.mode] if chromatic else [])):
                add("TN2.MEL.LEAPS", "warning", i2 + 1, f"{a} {b} {c} outline no chord")
        if abs(b.midi - a.midi) >= 8 and direction(b, c) == direction(a, b):
            add("TN2.MEL.LEAP_TURN", "suggestion", i2 + 1, f"{a} {b} {c}")
    # the note on the middle of a beat in sixteenths anticipates the next beat's first note
    # (p.64 Ex.8e: 4:1's third note)
    for i in range(n - 1):
        lo = i * p
        mid = next((nt for nt in line if nt.start == lo + 6), None)
        later = any(lo + 6 < nt.start < lo + p for nt in line)
        nb = next((nt for nt in line if nt.start == lo + p), None)
        if mid is not None and later and nb is not None and mid.pitch.midi == nb.pitch.midi:
            add("TN2.MEL.ANTICIPATED", "warning", i + 2, str(nb.pitch))

    # ---- the rhythm of the line (p.77, p.78) -------------------------------------------------
    for nt in line:
        if nt.start % p == 0:
            continue
        boundary = (nt.start // p + 1) * p
        if nt.end > boundary and nt.end - boundary > boundary - nt.start:
            add("TND.TIE.LONGER", "warning", g.beat_of(boundary) + 1, str(nt.pitch))
    for a, b in zip(line, line[1:]):
        da, db = a.end - a.start, b.end - b.start
        if a.start % p == 0 and da < p and b.start == a.end and db >= 3 * da and g.beat_of(b.start) < n - 1:
            add("TND.RHYTHM.SNAP", "warning", g.beat_of(a.start) + 1, f"{a.pitch} {b.pitch}")      # p.77
    for nt in line:
        off = nt.start % p
        if off in (3, 9) and nt.end - nt.start == 6 and nt.end % p != 0:
            # sixteenth, eighth, sixteenth: "generally" avoided (p.77)
            add("TNF.RHYTHM.OFFBEAT", "suggestion", g.beat_of(nt.start) + 1, str(nt.pitch))
    for i in range(1, n - 1):
        lo = i * p
        if attacks(i) != [0, 3, 6] or ends_in(i):
            continue
        last = next(nt for nt in line if nt.start == lo + 6)
        if last.end > lo + p:
            continue                       # tied into the next beat: "usually effective" (p.78)
        before = next((nt for nt in line if nt.start < lo <= nt.end - 1 or nt.end == lo), None)
        if before is not None and before.end - before.start >= 6:
            # two sixteenths and an eighth after longer notes: "stiff and square-cut" (p.77)
            add("TNF.RHYTHM.SQUARE", "suggestion", i + 1, str(last.pitch))

    # ---- the motion of the line (p.75, p.77) ------------------------------------------------
    still = 0
    for i in range(n - 1):
        lo, hi = g.span(i)
        one = sum(1 for nt in line if lo <= nt.start < hi) <= 1
        still = still + 1 if one else 0
        if still == 2:
            add("TNF.STALL", "suggestion", i + 1, "two beats in a row without a second note")
    shapes = {(tuple(attacks(i)), tuple(ends_in(i))) for i in range(n - 1)}
    if n > 3 and len(shapes) == 1:
        add("TNF.VARIETY", "suggestion", 1, f"every beat is {len(attacks(0))}:1")      # p.75

    # ---- verticals and motion (F.VERT, F.PARALLEL, R.MOTION) --------------------------------
    for i in range(n):
        for t in g.moments(i):
            a, b = g.cf_at(t), g.cp_at(t)
            if a is None or b is None:
                continue
            lo_, hi_ = g.lower_upper(a.pitch, b.pitch)
            if lo_.midi > hi_.midi:
                add("TN.CROSSING", "error", i + 1)
            if t == g.span(i)[0] and g.vertical(a.pitch, b.pitch).semis > 24:
                add("TN.SPACING.WIDE", "warning", i + 1, g.vertical(a.pitch, b.pitch).name)

    def vert(t):
        a, b = g.cf_at(t), g.cp_at(t)
        return (a.pitch, b.pitch) if a is not None and b is not None else None

    def mot(v1, v2):
        lo1, hi1 = g.lower_upper(*v1)
        lo2, hi2 = g.lower_upper(*v2)
        return motion(lo1, hi1, lo2, hi2), (lo1, hi1, lo2, hi2)

    for i in range(n - 1):
        t2 = (i + 1) * p
        v2 = vert(t2)
        if v2 is None:
            continue
        b = perf(g.vertical(*v2))
        ms = [t for t in g.moments(i) if vert(t) is not None]
        for t in ms:
            v1 = vert(t)
            if v1[0].midi == v2[0].midi:
                continue
            a = perf(g.vertical(*v1))
            if a and a == b and v1[1].midi != v2[1].midi:
                m, _ = mot(v1, v2)
                if m == "parallel" or (m == "contrary" and t == ms[-1]):
                    j = t - i * p
                    sev = "warning" if j == 3 else "error"            # p.65 Ex.9: 4:1's second note
                    add("TN2.PARALLEL", sev, i + 2, f"{'fifths' if a == '5' else 'octaves'} from offset {j}/12")
        if not ms:
            continue
        v1 = vert(ms[-1])
        m, (lo1, hi1, lo2, hi2) = mot(v1, v2)
        if b and m == "similar":
            ok = b == "8" and st(hi1, hi2) and not st(lo1, lo2)
            if not ok:
                add("TN2.PERFECT.DIRECT", "error", i + 2, f"similar motion into a {'fifth' if b == '5' else 'octave'}")
        iv1, iv2 = g.vertical(*v1), g.vertical(*v2)
        if iv1.simple == 5 and iv1.quality == "d" and iv2.simple == 5 and iv2.quality == "P":
            add("TN.PERFECT.DIM_TO_PERFECT", "error", i + 2)
        for j in range(1, p):
            ta, tb = i * p + j, (i + 1) * p + j
            if tb >= g.span(i + 1)[1]:
                break
            if ta not in g.moments(i) or tb not in g.moments(i + 1):
                continue
            va, vb = vert(ta), vert(tb)
            if va is None or vb is None:
                continue
            a, c = perf(g.vertical(*va)), perf(g.vertical(*vb))
            if a and a == c and va[1].midi != vb[1].midi:
                heads = [vert(x * p) for x in (i, i + 1)]
                dissonant = any(h is not None and classify(g.vertical(*h)) == "dissonant" for h in heads)
                add("TN2.PARALLEL.OFFBEAT", "warning" if dissonant else "suggestion", i + 2,
                    f"{'fifths' if a == '5' else 'octaves'} at offset {j}/12")
    for i in range(n):
        ms = [t for t in g.moments(i) if vert(t) is not None]
        for t1, t2 in zip(ms, ms[1:]):
            v1, v2 = vert(t1), vert(t2)
            if v1[0].midi == v2[0].midi or v1[1].midi == v2[1].midi:
                continue
            a, b = perf(g.vertical(*v1)), perf(g.vertical(*v2))
            m, _ = mot(v1, v2)
            if a and a == b and m in ("parallel", "contrary"):
                add("TN2.PARALLEL", "error", i + 1, f"{'fifths' if a == '5' else 'octaves'} within the beat")

    # ---- the harmony layer --------------------------------------------------------------------
    cands = []
    for i in range(n):
        rs = beat_readings(key, g, i, chromatic)
        pin = pins[i] if pins else None
        if pin:
            name, fig = parse_label(pin)
            keep = [r for r in rs if r.chord.name == name and (fig is None or FIG[r.chord.seventh][r.reading.bass] == fig)]
            if keep:
                rs = keep
            else:
                add("TN.HARM.PIN", "error", i + 1, f"{pin} does not fit")
        cands.append(rs or [None])
    path = best_path(key, g, strength, fragment, cands, chromatic)
    for i in range(n):
        for rule, sev, detail in beat_rules(key, g, strength, fragment, path, i, chromatic):
            if sev != "hidden":
                add(rule, sev, i + 1, detail)

    # ---- the suspensions to avoid (pp.68-69 Ex.16-17), for a note held into a beat ------------
    for k, nt in enumerate(line[:-1]):
        if nt.start % p == 0 or nt.end <= (nt.start // p + 1) * p:
            continue
        i = nt.start // p + 1
        r = path[i] if i < n else None
        if r is None:
            continue
        own = g.inside(g.cp, i)
        if r.tones[own.index(nt)] is not None:
            continue                                     # a chord tone held: no suspension
        later = [x for x in line[k + 1:] if x.start < g.span(i)[1]]
        nx = tnr.resolution_of(nt, later, lambda x: x in own and r.tones[own.index(x)] is not None)
        if nx is None or direction(nt.pitch, nx.pitch) > 0:
            continue                                     # TND.TIE.UNUSABLE or a retardation: judged above
        a1, a2 = g.cf_at(i * p), g.cf_at(nx.start)
        s_iv, r_iv = g.vertical(a1.pitch, nt.pitch), g.vertical(a2.pitch, nx.pitch)
        if r_iv.size == 1 and s_iv.size == 2:
            add("TN4.SUSP.AVOIDED", "error", i + 1, "2-1")
        elif r_iv.simple == 4 and r_iv.quality == "P" and g.pos == "upper":
            pass                                         # a fourth over the bass is no chord tone
        elif r_iv.simple == 5 and r_iv.quality == "P" and s_iv.simple == 4:
            add("TN4.SUSP.FOUR_FIVE", "warning", i + 1, "4-5")
        elif r_iv.simple == 8 and s_iv.simple == 2 and s_iv.quality == "m" and s_iv.size > 8:
            add("TN4.SUSP.MINOR_NINTH", "suggestion", i + 1, "minor 9-8")
    analysis = [r.label if r else "?" for r in path]
    if info is not None:
        info.update(grid=g, path=path)
    return F, analysis


# --------------------------------------------------------------------------
# Fixtures, parity with tnr_reference.py, and a splicing search
# --------------------------------------------------------------------------
def parse_pins(s):
    if not s:
        return None
    return [None if x in ("_", "?") else x for bar in s.split("|") for x in bar.split()]


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], fx["cf"], fx["cpt"], fx["cfPosition"],
                                  fx.get("fragment", False), parse_pins(fx.get("harmony")),
                                  chromatic=fx.get("chromatic", False))
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["beat"]) for e in fx.get("expect", [])}
        ok = got == exp
        want = fx.get("analysis")
        if want:
            ok = ok and analysis == want.replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}  {' '.join(analysis)}")
        if not ok:
            failures += 1
            for x in sorted(got - exp):
                print("    unexpected:", x, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == x])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if want and analysis != want.replace("|", " ").split():
                print("    analysis:  ", " ".join(analysis or []), "expected", want)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def from_pulses(s: str, ratio: int):
    """tnr's pulse tokens (`ratio` a beat) in beat notation. Bar lines are kept where they fall
    on beats."""
    bars = [b.split() for b in s.split("|")]
    flat = [t for b in bars for t in b]
    beats = []
    for k in range(0, len(flat), ratio):
        chunk = flat[k:k + ratio]
        if k + 1 == len(flat):
            beats.append(chunk[0])
            continue
        notes, w = [], []
        for t in chunk:
            if t == "-" and notes:
                w[-1] += 1
            else:
                notes.append(t)
                w.append(1)
        if len(notes) == 1:
            beats.append(notes[0])
        elif len(set(w)) == 1:
            beats.append("+".join(notes))
        else:
            beats.append("+".join(x if y == 1 else f"{x}:{y}" for x, y in zip(notes, w)))
    if any(len(b) % ratio for b in bars[:-1]):
        return " ".join(beats)
    out, pos = [], 0
    for x, b in enumerate(bars):
        sz = max(1, len(b) // ratio) if x < len(bars) - 1 else len(beats) - pos
        out.append(" ".join(beats[pos:pos + sz]))
        pos += sz
    return " | ".join(out)


# rules this checker adds or leaves out (rulebook-tonal-mixed.md §6)
NOT_COMPARED = {"TNF.VARIETY", "TNF.STALL", "TNF.RHYTHM.OFFBEAT", "TNF.RHYTHM.SQUARE",
                "TND.PULSE.GAP", "TN4.SUSP.AVOIDED", "TN4.SUSP.FOUR_FIVE", "TN4.SUSP.MINOR_NINTH"}


def parity(mutations=0, seed=1):
    """tnr's fixtures, the tn2 fixtures on its grid, and `mutations` near-misses of each, through
    both checkers. With one ratio throughout, the two agree except for the rules in NOT_COMPARED."""
    import random
    rng = random.Random(seed)
    here = os.path.dirname(os.path.abspath(__file__))
    cases = []
    for name in ("tonal-florid.json", "tonal-chromatic-florid.json"):
        for fx in json.load(open(os.path.join(here, "..", "fixtures", name)))["fixtures"]:
            if fx.get("fragment"):
                continue
            cf, cpt = tnr.from_tn2(fx)
            cases.append((fx, cf, cpt))
    for fx in json.load(open(os.path.join(here, "..", "fixtures", "tonal-rhythm.json")))["fixtures"]:
        if compound(fx["metre"]):
            continue                      # compound metre is offered with one ratio only (Q195)
        cases.append((fx, fx["cf"], fx["cpt"]))
    bad = total = 0
    for fx, cf, cpt in cases:
        r = fx["ratio"]
        toks = cpt.replace("|", " ").split()
        variants = [cpt]
        for _ in range(mutations):
            t = list(toks)
            ks = [k for k, x in enumerate(t) if x not in ("-", "r")]
            k = rng.choice(ks)
            t[k] = tnr._shift(t[k], rng.choice((-2, -1, 1, 2)))
            # keep the bar lines where they were
            out, pos = [], 0
            for bar in cpt.split("|"):
                sz = len(bar.split())
                out.append(" ".join(t[pos:pos + sz]))
                pos += sz
            variants.append(" | ".join(out))
        key = parse_key(fx["key"])
        ch = fx.get("chromatic", False)
        pins = tnr.parse_pins(fx.get("harmony"))
        for v in variants:
            total += 1
            F1, a1 = tnr.analyse(key, fx["metre"], r, cf, v, fx["cfPosition"], False, pins, chromatic=ch)
            F2, a2 = analyse(key, fx["metre"], from_pulses(cf, r), from_pulses(v, r), fx["cfPosition"], False,
                             pins, chromatic=ch)
            g1 = sorted((f.rule, f.severity, f.bars[0]) for f in F1 if f.rule not in NOT_COMPARED)
            g2 = sorted((f.rule, f.severity, f.bars[0]) for f in F2 if f.rule not in NOT_COMPARED)
            if g1 != g2 or a1 != a2:
                bad += 1
                if bad <= 10:
                    print(f"DIFF {fx['id']} {v}\n  tnr {g1} {a1}\n  tnf {g2} {a2}")
    print(f"parity: {total - bad}/{total} agree")
    return bad


def figures_from(beat_notes):
    """Mixed-ratio beat candidates made from a kept answer's beat (a list of pitch names)."""
    out = ["+".join(beat_notes), beat_notes[0]]
    if len(beat_notes) == 2:
        out += [f"-+{beat_notes[1]}"]
    if len(beat_notes) == 4:
        a, b, c, d = beat_notes
        out += [f"{a}:2+{c}+{d}", f"{a}+{b}+{c}:2", f"{a}:3+{d}", f"{a}+{b}", f"-:2+{c}+{d}"]
    if len(beat_notes) == 3:
        a, b, c = beat_notes
        out += [f"{a}:2+{c}"]
    return out


def score_of(F):
    c = [0, 0, 0]
    for f in F:
        if f.severity in ("error", "warning", "suggestion"):
            c[("error", "warning", "suggestion").index(f.severity)] += 1
    return tuple(c)


def style(line):
    """A tie-break among clean answers (tnr_reference.style_of): turns back to the note before
    last, and leaps beyond a fourth."""
    names = [x.split(":")[0] for b in line.split() for x in b.split("+") if x.split(":")[0] not in ("-", "r", "|")]
    return tnr.style_of(names)


def variety(beats):
    """How many different figures a line uses (beat notation, the final left out)."""
    shapes = set()
    for b in beats[:-1]:
        if b == "|":
            continue
        shapes.add(tuple(("-" if x.startswith("-") else "n") + x.partition(":")[2] for x in b.split("+")))
    return len(shapes)


def search(key, metre, cf_s, cf_position, sources, width=40, seed=1):
    """Splice clean mixed lines from kept answers of single ratios. sources: per ratio, the
    counterpoint as a flat list of pitch names (one ratio's beats in order, then the final).
    A beam over beats; each prefix is judged as a fragment, the whole line at the end."""
    import random
    rng = random.Random(seed)
    cf_beats = beats_of(cf_s)
    n = len(cf_beats)
    per_beat = [set() for _ in range(n - 1)]
    for r, flat in sources.items():
        for i in range(n - 1):
            for fig in figures_from(flat[i * r:(i + 1) * r]):
                per_beat[i].add(fig)
    finals = {flat[-1] for flat in sources.values()}

    def prefix_cf(k):
        """The cantus of the first k beats and the note of beat k as a final, bar lines kept."""
        bs = cf_beats[:k] + [cf_beats[k].split("+")[0].split(":")[0]]
        out, pos = [], 0
        for bar in cf_s.split("|"):
            sz = len(bar.split())
            if pos >= len(bs):
                break
            out.append(" ".join(bs[pos:pos + sz]))
            pos += sz
        return " | ".join(out)

    def with_bars(beats):
        out, pos = [], 0
        for bar in cf_s.split("|"):
            sz = len(bar.split())
            out.append(" ".join(beats[pos:pos + sz]))
            pos += sz
        return " | ".join(out)

    beam = [[]]
    for k in range(n - 1):
        cand = []
        for t in beam:
            opts = sorted(per_beat[k])
            rng.shuffle(opts)
            for fig in opts:
                u = t + [fig]
                if k == n - 2:
                    for fin in finals:
                        line = with_bars(u + [fin])
                        try:
                            F, an = analyse(key, metre, cf_s, line, cf_position)
                        except ValueError:
                            continue
                        cand.append((score_of(F), line, an, F))
                    continue
                guess = fig.split("+")[-1].split(":")[0]
                nxt = min(x for x in per_beat[k + 1] if not x.startswith("-")).split("+")[0].split(":")[0]
                try:
                    pcf = prefix_cf(k + 1)
                    F, an = analyse(key, metre, pcf, with_bars(u + [nxt]), cf_position, fragment=True)
                except ValueError:
                    continue
                s = score_of([f for f in F if f.bars[0] <= k and f.rule != "TNF.VARIETY"])
                if s[0] or s[1]:
                    continue
                cand.append((s, u, guess))
        if k == n - 2:
            done = [c for c in cand if not c[0][0] and not c[0][1]]
            done.sort(key=lambda c: (c[0], -variety(c[1].split()), style(c[1])))
            return done
        cand.sort(key=lambda c: (c[0], -variety(c[1]), style(" ".join(c[1]))))
        beam, seen, ends = [], set(), {}
        for s, u, _ in cand:
            if tuple(u) in seen or ends.get(u[-1], 0) >= 2:
                continue
            seen.add(tuple(u))
            ends[u[-1]] = ends.get(u[-1], 0) + 1
            beam.append(u)
            if len(beam) >= width:
                break
        if not beam:
            return []
    return []


if __name__ == "__main__":
    a = sys.argv[1:]
    chrom = "--chromatic" in a
    a = [x for x in a if x != "--chromatic"]
    if a and a[0] == "--analyse":
        k, metre, pos, cf, cpt = a[1:6]
        F, an = analyse(parse_key(k), metre, cf, cpt, pos, chromatic=chrom)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--parity":
        m = int(a[1]) if len(a) > 1 else 20
        sys.exit(1 if parity(m) else 0)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-mixed.json") else 0)
