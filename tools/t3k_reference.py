#!/usr/bin/env python3
"""
Punctus three-voice reference checker for Kennan's later three-voice exercises (Counterpoint,
4th ed., ch.11 pp.152-162): suspensions created in a given 1:1 setting (p.160), conversion of a
1:1 setting to 2:1, 3:1 and 4:1 with the motion shared among the voices (pp.160-161), a middle
voice supplied between given outer voices (p.161), and two voices supplied below a given top
voice (p.162).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-three-voice-kennan.md, used to prove that every fixture in
fixtures/three-voice-kennan.json produces exactly the findings the rulebook says it should. It
is not the product engine.

The model is the two-voice divided checker (tnd_reference.py) carried over to three voices:

* every voice is written one token per pulse: a pitch where a note starts, "-" where the note
  before it is held, "r" for a rest (only at the opening, within the first beat); the last beat
  has one token, the final; bar lines "|" mark the bars;
* every beat has one chord. In "suspension" and "convert" it is the chord of the given 1:1 setting
  (the basis), which each voice keeps (TND.BASIS). In "middle" the chord is given as numerals and
  the student's middle voice must make it complete. In "below" it is inferred, as in 1:1;
* each beat's principal vertical (one note of each voice: the bass's first chord tone, and a
  chord tone of each upper voice) is judged by the three-voice 1:1 rules (t3_reference.py), so the
  doubling, completeness, progression, leading-tone and cadence rules of pp.156-159 still hold;
* every other note is a chord tone or one of 2:1's non-harmonic tones (tn2_reference.py), and the
  surface is judged for parallels between adjacent notes, the shared pulse and Kennan's rhythm
  rules (pp.77-78), and his three-voice suspension rules (pp.152-155).

Usage:
    python3 -I tools/t3k_reference.py fixtures/three-voice-kennan.json
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tn_reference as tn  # noqa: E402
import t3_reference as t3  # noqa: E402
from fs_reference import P, interval, melodic, motion, classify  # noqa: E402
from tn2_reference import FLORID_VOCAB, step, direction, nht_kind  # noqa: E402
from tnd_reference import parse_voice, perf  # noqa: E402
import tnd_reference as tnd  # noqa: E402

VOICES = t3.VOICES
PAIRS = t3.PAIRS
KINDS = ("suspension", "convert", "middle", "below")
Finding = t3.Finding


# --------------------------------------------------------------------------
# Profile settings (rulebook-three-voice-kennan.md section 9): each a named toggle
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class ParamsK:
    # T3K.SUSP.DOUBLED_RESOLUTION: a suspension resolving by half step to the third of the chord
    # while another voice has that note (p.154 Ex.12a "best avoided"); by whole step Ex.12b is
    # "possible", so `doubled_resolution_whole` is off
    doubled_resolution: str = "warning"
    doubled_resolution_whole: str = "off"
    # T3K.SUSP.TO_FIFTH: resolution to the fifth of the chord (p.153: weaker than to the third or root)
    to_fifth: str = "suggestion"
    # T3K.SUSP.NONE: the suspension exercise creates no suspension (p.160)
    none: str = "error"
    # T3K.ALL_MOVE: all three voices in short values for `all_move_beats` beats or more (p.145)
    all_move: str = "suggestion"
    all_move_beats: int = 3
    # TND.* rhythm rules carried over from two voices (pp.77-78)
    pulse_gap_one: str = "suggestion"
    pulse_gap_long: str = "warning"
    snap: str = "warning"
    tie_longer: str = "warning"
    alternation: str = "suggestion"
    undivided: str = "suggestion"
    nht_clash: str = "warning"
    # delayed resolutions (rulebook-tonal-suspensions.md SU.DELAYED, p.69 Ex.19, p.155 Ex.16; Q251)
    delayed: bool = True


PARAMS = ParamsK()
T3P = t3.KENNAN3

# Rules of the 1:1 analysis that the surface judges instead (lines are decorated; crossing and
# hidden perfects are checked note by note)
REDUCTION_DROP_PREFIX = ("MEL.", "TN.MEL.", "TN3.MEL.", "TN.MINOR.", "TN.KEY.", "TN3.RANGE")
REDUCTION_DROP = {"T3.CROSSING", "T3.PERFECT.DIRECT", "T3.VERT.UNISON"}


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------
def bar_lengths(s, p):
    """Beats per bar of a voice string (the last bar holds the final: one beat)."""
    out = []
    for bar in s.split("|"):
        k = len(bar.split())
        out.append(1 if k == 1 else k // p)
    return out


def group(line, lens):
    out, i = [], 0
    for k in lens:
        out.append(line[i:i + k])
        i += k
    return out


def inside(notes, i, p, n):
    lo = i * p
    hi = (i + 1) * p if i < n - 1 else (n - 1) * p + 1
    return [nt for nt in notes if nt.start < hi and nt.end > lo]


def reading_for(key, trio, label):
    """The Reading3 of a principal vertical {voice: pitch} with this label, or None."""
    s = t3.sounding(trio)
    for r in t3.readings3(key, [x for _, x in s]):
        if r.label == label:
            return r
    return None


def struct_cost(r):
    roles = r.roles
    if r.chord.seventh:
        return 0.0 if "3" in roles else (3.0 if "5" not in roles else 1.0)
    if "3" not in roles:
        return 3.0
    c = 0.0
    if "R" not in roles and roles.count("5") == 2:
        c += 1.0
    if roles.count("3") == 2:
        c += 0.5
    return c


def suspension_name(bass, x, y):
    """Kennan names a suspension by the intervals with the bass (p.153): 4-3, 7-6, 9-8 ..."""
    def size(a, b):
        return interval(a, b).size if b.midi >= a.midi else interval(b, a).size
    s = size(bass, x)
    while s > 9:
        s -= 7
    r = size(bass, y)
    while r > 8:
        r -= 7
    if s == 9 and r == 3:
        r = 10                       # 9-10 (Ex.11k-l)
    return f"{s}-{r}"


# --------------------------------------------------------------------------
# The analysis
# --------------------------------------------------------------------------
def analyse(fx, params=PARAMS, info=None):
    """info: a dict that receives the suspensions found, the readings and the voices."""
    key = tn.parse_key(fx["key"])
    kind = fx["kind"]
    p = fx["pulse"]
    metre = fx["metre"]
    cf = fx.get("cf", "upper")
    fragment = fx.get("fragment", False)
    edit = fx.get("edit") or {"suspension": [], "convert": list(VOICES), "middle": ["middle"],
                              "below": ["middle", "lower"]}[kind]
    F = []

    def add(rule, sev, at, voices="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, at, voices, detail))

    # ---- the basis or the given harmony ---------------------------------------------------
    basis = None
    if kind in ("suspension", "convert"):
        bars = {v: t3.parse_bars(fx["basis"][v]) for v in VOICES}
        found, labels = t3.analyse_tonal(key, metre, bars, fx["basis_cf"], T3P, fragment=fragment)
        bad = [f for f in found if f.severity in ("error", "warning")]
        if bad and fx.get("basisCheck", True):
            raise ValueError(f"{fx['id']}: the basis is not clean: {[(f.rule, f.at) for f in bad]}")
        basis = {v: [x for bar in bars[v] for x in bar] for v in VOICES}
        n = len(basis["upper"])
        lens = [len(b) for b in bars["upper"]]
    else:
        lens = bar_lengths(fx["voices"]["upper"], p)
        n = sum(lens)
    voices = {v: parse_voice(fx["voices"][v], n, p) for v in VOICES}
    notes = {v: voices[v][0] for v in VOICES}

    def beat_of(t):
        return min(t // p, n - 1)

    # ---- principal verticals and chords --------------------------------------------------
    rd = [None] * n
    given = None
    if basis is not None:
        for i in range(n):
            rd[i] = reading_for(key, {v: basis[v][i] for v in VOICES}, labels[i])
        principal = basis
    else:
        given = fx.get("harmony")
        given = given.replace("|", " ").split() if given else None
        principal = {v: [None] * n for v in VOICES}
        fits = []
        for i in range(n):
            ins = {v: inside(notes[v], i, p, n) for v in VOICES}
            # each chord of the key: every voice's principal is its first chord tone in the beat
            # (the 2:1 model, rulebook-tonal-florid.md section 2); a seventh chord needs its seventh there
            best = None
            for ch in tn.VOCAB[key.mode]:
                trio = {}
                for v in VOICES:
                    cts = [nt for nt in ins[v] if ch.role(key, nt.pitch) is not None]
                    if not cts:
                        break
                    trio[v] = cts[0].pitch
                if len(trio) < 3:
                    continue
                s = t3.sounding(trio)
                for r in t3.readings3(key, [x for _, x in s]):
                    if r.chord != ch or (given and r.label != given[i]):
                        continue
                    nct = sum(1 for v in VOICES for nt in ins[v] if ch.role(key, nt.pitch) is None)
                    cost = 5 * nct + struct_cost(r) + 0.1 * r.pref
                    if best is None or cost < best[0] - 1e-9:
                        best = (cost, trio)
            fits.append(best is not None)
            if best is None:
                trio = {v: ins[v][0].pitch for v in VOICES}
            else:
                trio = best[1]
            for v in VOICES:
                principal[v][i] = trio[v]
        # the 1:1 rules on the principal verticals (a beat that cannot be the given chord: TN.HARM.PIN)
        rbars = {v: group(principal[v], lens) for v in VOICES}
        found, labels = t3.analyse_tonal(key, metre, rbars, cf, T3P, pins=given, fragment=fragment)
        for f in found:
            if f.rule.startswith(REDUCTION_DROP_PREFIX) or f.rule in REDUCTION_DROP:
                continue
            if given and f.rule in ("TN.VERT.DISSONANT", "TN.HARM.NO_CHORD") and not fits[f.at - 1]:
                continue                     # reported once, as the given chord not made
            add(f.rule, f.severity, f.at, f.voices, f.detail)
        if given:
            for i in range(n):
                if not fits[i] and not any(f.rule == "TN.HARM.PIN" and f.at == i + 1 for f in F):
                    add("TN.HARM.PIN", "error", i + 1, "", f"{given[i]} does not fit")
        if labels is None:
            return F, None
        for i in range(n):
            rd[i] = reading_for(key, {v: principal[v][i] for v in VOICES}, labels[i])

    def chord_of(i):
        if rd[i] is not None:
            return rd[i].chord
        if given:                    # the given chord, where the student's notes fit no reading of it
            name = tn.parse_label(given[i])[0]
            seventh = given[i][len(name):] in ("7", "65", "43", "42")
            for ch in tn.VOCAB[key.mode]:
                if ch.name == name and bool(ch.seventh) == bool(seventh):
                    return ch
        return None

    def role(i, x):
        ch = chord_of(i)
        return None if ch is None else ch.role(key, x)

    # ---- TND.BASIS: each voice keeps its basis note in each beat --------------------------
    if basis is not None:
        for v in VOICES:
            for i in range(n):
                ins = inside(notes[v], i, p, n)
                cts = [nt for nt in ins if role(i, nt.pitch) is not None]
                if v != "lower" and any(nt.pitch.midi == basis[v][i].midi for nt in cts):
                    continue
                if not cts or cts[0].pitch.midi != basis[v][i].midi:
                    got = str(cts[0].pitch) if cts else "no chord tone"
                    add("TND.BASIS", "error", i + 1, v, f"{got} for {basis[v][i]}")

    # ---- each edited voice as a line -------------------------------------------------------
    def ct_at(nt):
        i = beat_of(nt.start)
        if role(i, nt.pitch) is not None:
            return True
        j = beat_of(nt.end - 1) if nt.end > nt.start else i
        return j > i and role(j, nt.pitch) is not None          # an anticipation (p.71)

    suspensions = []
    for v in VOICES:
        line = notes[v]
        bass = v == "lower"
        for nt in line:
            # held over a beat: a chord tone there, or a suspension
            i0, i1 = beat_of(nt.start), beat_of(nt.end - 1)
            k = line.index(nt)
            for b in range(i0 + 1, i1 + 1):
                if b * p == nt.start or role(b, nt.pitch) is not None:
                    continue
                hi = (b + 1) * p if b < n - 1 else (n - 1) * p + 1
                nxt, _late = tnd.resolution(line, k, b, hi, role, params.delayed)
                if nxt is None:
                    if v in edit:
                        add("TND.TIE.UNUSABLE", "error", b + 1, v, str(nt.pitch))          # p.73
                    continue
                suspensions.append((v, b, nt, nxt))
                if v not in edit:
                    continue
                if direction(nt.pitch, nxt.pitch) > 0:
                    lt = key.is_lt(nt.pitch) and key.is_tonic(nxt.pitch)
                    if bass:
                        add("TN4.RETARDATION", "warning", b + 1, v, str(nt.pitch))
                    elif not lt:
                        add("TN4.RETARDATION", "suggestion", b + 1, v, str(nt.pitch))
        if v not in edit:
            continue
        for a, b in zip(line, line[1:]):
            i = beat_of(b.start) + 1
            if a.pitch.midi == b.pitch.midi:
                if v == "middle":
                    add("TN3.MEL.REPEAT_MIDDLE", T3P.repeat_middle, i, v, str(b.pitch))   # p.159
                else:
                    add("TN.MEL.REPEAT", "error", i, v, str(b.pitch))                    # p.38
                continue
            iv, d = melodic(a.pitch, b.pitch)
            sev = tn.melodic_interval_rule(iv, d)
            if sev:
                add("TN.MEL.INTERVAL", sev, i, v, f"{iv.name} {'up' if d > 0 else 'down'}")
            if key.mode == "minor":
                dg, diff = key.degree(a.pitch)
                if dg == 5 and diff == 1 and d < 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", beat_of(a.start) + 1, v, f"raised 6th {a.pitch} falls")
                if dg == 6 and diff == 0 and d > 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", beat_of(a.start) + 1, v, f"lowered 7th {a.pitch} rises")
        for nt in line:
            if not key.in_key(nt.pitch):
                add("TN.KEY.CHROMATIC", "error", beat_of(nt.start) + 1, v, str(nt.pitch))
        for k in range(len(line) - 2):
            a, b, c = (x.pitch for x in line[k:k + 3])
            i2 = beat_of(line[k + 2].start) + 1
            on_beat = line[k + 2].start % p == 0
            short = line[k + 1].end - line[k + 1].start < p
            resolution = any(r is line[k + 1] for _, _, _, r in suspensions)   # the leap is the basis's own
            if short and not resolution and step(a, b) and not step(b, c) and b.midi != c.midi and direction(a, b) == direction(b, c):
                add("TN2.MEL.STEP_LEAP", "warning" if on_beat else "suggestion", i2, v, f"{a} {b} {c}")
            l1, l2 = not step(a, b) and a.midi != b.midi, not step(b, c) and b.midi != c.midi
            if l1 and l2 and direction(a, b) == direction(b, c):
                if abs(b.midi - a.midi) >= 8 and abs(c.midi - b.midi) >= 8:
                    add("TN2.MEL.LEAPS", "warning", i2, v, "two large leaps one way")
                elif not any(all(ch.role(key, x) for x in (a, b, c)) for ch in FLORID_VOCAB[key.mode]):
                    add("TN2.MEL.LEAPS", "warning", i2, v, f"{a} {b} {c} outline no chord")
            if abs(b.midi - a.midi) >= 8 and direction(b, c) == direction(a, b):
                add("TN2.MEL.LEAP_TURN", "suggestion", i2, v, f"{a} {b} {c}")
        seq = [(nt.pitch, ct_at(nt)) for nt in line]
        for k, nt in enumerate(line):
            if not seq[k][1] and nht_kind(seq, k) is None:
                add("TN2.NHT.UNRESOLVED", "error", beat_of(nt.start) + 1, v, str(nt.pitch))   # pp.39-43
        for nt in line:
            if nt.start % p == 0:
                continue
            boundary = (nt.start // p + 1) * p
            if nt.end > boundary and nt.end - boundary > boundary - nt.start:
                add("TND.TIE.LONGER", params.tie_longer, beat_of(boundary) + 1, v, str(nt.pitch))   # p.78
        for a, b in zip(line, line[1:]):
            if a.start % p == 0 and a.end - a.start == 1 and b.start == a.end and b.end - b.start >= 3 \
                    and beat_of(b.start) < n - 1:
                add("TND.RHYTHM.SNAP", params.snap, beat_of(a.start) + 1, v, f"{a.pitch} {b.pitch}")  # p.77
        for vv, lo, hi in t3.ranges_of(T3P):
            if vv == v:
                out = [nt for nt in line if not (P(lo).midi <= nt.pitch.midi <= P(hi).midi)]
                if out:
                    add("TN3.RANGE", T3P.range_sev, beat_of(out[0].start) + 1, v, f"{out[0].pitch} outside {lo}-{hi}")

    # ---- suspensions in three voices (pp.152-155) -----------------------------------------
    def sounding_at(v, t):
        for nt in notes[v]:
            if nt.start <= t < nt.end:
                return nt
        return None

    for v, b, sus, res in suspensions:
        if v not in edit:
            continue
        if direction(sus.pitch, res.pitch) > 0:
            continue                                   # a retardation: TN4.RETARDATION
        r = role(b, res.pitch)
        others = [sounding_at(w, res.start) for w in VOICES if w != v]
        doubled = any(o is not None and o.pitch.midi % 12 == res.pitch.midi % 12 for o in others)
        lowest = min((sounding_at(w, res.start) for w in VOICES), key=lambda nt: nt.pitch.midi if nt else 999)
        name = suspension_name(lowest.pitch if v != "lower" else sounding_at("upper", res.start).pitch,
                               sus.pitch, res.pitch) if lowest else ""
        if r == "3" and doubled:
            half = abs(res.pitch.midi - sus.pitch.midi) == 1
            add("T3K.SUSP.DOUBLED_RESOLUTION", params.doubled_resolution if half else params.doubled_resolution_whole,
                b + 1, v, name)                                                          # p.154 Ex.12
        if r == "5":
            add("T3K.SUSP.TO_FIFTH", params.to_fifth, b + 1, v, name)                    # p.153
    if kind == "suspension" and not fragment:
        if not any(v in edit for v, _, _, _ in suspensions):
            add("T3K.SUSP.NONE", params.none, 1, "", "no suspension created")              # p.160

    # ---- verticals --------------------------------------------------------------------------
    attacks = sorted({nt.start for v in VOICES for nt in notes[v]})
    for t in attacks:
        snd = {v: sounding_at(v, t) for v in VOICES}
        if any(x is None for x in snd.values()):
            continue
        i = beat_of(t)
        for a, b in (("middle", "upper"), ("lower", "middle")):
            if snd[a].pitch.midi > snd[b].pitch.midi and (a in edit or b in edit):
                add("T3.CROSSING", T3P.crossing, i + 1, t3.pair_name(a, b))              # p.38
        # the leading tone struck in two voices at once (a held one under a passing one is not
        # a doubling of the chord: only one of them has to resolve)
        lts = [v for v in VOICES if key.is_lt(snd[v].pitch) and snd[v].start == t]
        if len(lts) > 1 and any(v in edit for v in lts) and \
                not any(f.rule == "TN.VERT.DOUBLED_LT" and f.at == i + 1 for f in F):
            add("TN.VERT.DOUBLED_LT", "error", i + 1)                                     # p.24
        lowest = min(snd.values(), key=lambda nt: nt.pitch.midi)
        for a, b in PAIRS:
            x, y = snd[a], snd[b]
            if a not in edit and b not in edit:
                continue
            if role(i, x.pitch) is not None or role(i, y.pitch) is not None:
                continue
            lo, hi = (x, y) if x.pitch.midi <= y.pitch.midi else (y, x)
            if t3.is_dissonant_pair(lo.pitch, hi.pitch, lo is lowest) and t in (x.start, y.start):
                add("TND.NHT.CLASH", params.nht_clash, i + 1, t3.pair_name(a, b), f"{lo.pitch}-{hi.pitch}")
    # adjacent notes of each pair: parallels; on the beat, hidden perfects in the outer voices
    for a, b in PAIRS:
        if a not in edit and b not in edit:
            continue
        ts = sorted({nt.start for v in (a, b) for nt in notes[v]})
        verts = [(t, sounding_at(a, t), sounding_at(b, t)) for t in ts]
        verts = [x for x in verts if x[1] is not None and x[2] is not None]
        for (t1, x1, y1), (t2, x2, y2) in zip(verts, verts[1:]):
            i = beat_of(t2)
            lo1, hi1 = (x1, y1) if x1.pitch.midi <= y1.pitch.midi else (y1, x1)
            lo2, hi2 = (x2, y2) if x2.pitch.midi <= y2.pitch.midi else (y2, x2)
            u = perf(interval(lo1.pitch, hi1.pitch))
            w = perf(interval(lo2.pitch, hi2.pitch))
            moved = x1.pitch.midi != x2.pitch.midi and y1.pitch.midi != y2.pitch.midi
            m = motion(lo1.pitch, hi1.pitch, lo2.pitch, hi2.pitch)
            name = t3.pair_name(a, b)
            if u and u == w and moved and m in ("parallel", "contrary"):
                if not any(f.rule == "T3.PERFECT.PARALLEL" and f.voices == name and f.at == i for f in F):
                    add("TND.PARALLEL", "error", i + 1, name, "fifths" if u == "5" else "octaves")   # p.48, p.73
            if (a, b) == ("lower", "upper") and w and t2 % p == 0 and m == "similar":
                ok = w == "8" and step(hi1.pitch, hi2.pitch) and not step(lo1.pitch, lo2.pitch)
                if not ok:
                    add("TN2.PERFECT.DIRECT", "error", i + 1, name,
                        f"similar motion into a {'fifth' if w == '5' else 'octave'}")             # p.21

    if info is not None:
        info.update(suspensions=suspensions, readings=rd, notes=notes, n=n, pulse=p)
    # ---- the shared pulse (pp.77, 145, 161) -------------------------------------------------
    if kind == "suspension":
        return F, labels
    starts = set(attacks)
    opening = max(voices[v][1] for v in VOICES)
    run, gaps = [], []
    for t in range(opening, (n - 1) * p):
        if t in starts:
            if run:
                gaps.append(run)
            run = []
        else:
            run.append(t)
    if run:
        gaps.append(run)
    for g in gaps:
        add("TND.PULSE.GAP", params.pulse_gap_long if len(g) > 1 else params.pulse_gap_one, beat_of(g[0]) + 1,
            "", f"{len(g)} pulse{'s' if len(g) > 1 else ''} without a note")
    if kind == "middle":
        return F, labels

    def moves(v, i):
        return sum(1 for nt in notes[v] if i * p <= nt.start < (i + 1) * p) > 1

    movers = [[v for v in VOICES if moves(v, i)] for i in range(n - 1)]
    pool = [v for v in VOICES if v in edit]
    active = {v for m in movers for v in m if v in pool}
    if not fragment and n > 2 and len(active) <= 1:
        add("TND.UNDIVIDED", params.undivided, 1, "", "one voice carries all the motion")   # Workbook p.29; p.162
    single = [m[0] if len(m) == 1 else None for m in movers]
    i = 0
    while i + 3 < len(single):
        j = i + 1
        # two voices taking turns, beat by beat (three voices in rotation are not "mechanical")
        while j < len(single) and single[j] is not None and single[j - 1] is not None and single[j] != single[j - 1] \
                and (j - i < 2 or single[j] == single[j - 2]):
            j += 1
        if single[i] is not None and j - i >= 4:
            add("TND.ALTERNATION", params.alternation, i + 1, "", f"beats {i + 1}-{j}")   # p.77
            i = j
        else:
            i += 1
    run = 0
    for i in range(n):
        allm = i < n - 1 and len(movers[i]) == 3
        if allm:
            run += 1
        else:
            if run >= params.all_move_beats:
                add("T3K.ALL_MOVE", params.all_move, i - run + 1, "", f"{run} beats")      # p.145
            run = 0
    return F, labels


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def key_of(f):
    return (f.rule, f.severity, f.at, f.voices)


def run_fixtures(path, verbose=False):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, labels = analyse(fx)
        got = {key_of(f) for f in found}
        exp = {(e["rule"], e["severity"], e["at"], e.get("voices", "")) for e in fx.get("expect", [])}
        ok = got == exp
        if fx.get("analysis") is not None:
            ok = ok and labels == fx["analysis"].replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}  {' '.join(labels or [])}")
        if not ok or verbose:
            failures += 0 if ok else 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if key_of(f) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def main(argv):
    verbose = "-v" in argv
    paths = [a for a in argv[1:] if a != "-v"]
    return 1 if any(run_fixtures(p, verbose) for p in paths) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
