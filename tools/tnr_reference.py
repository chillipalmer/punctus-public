#!/usr/bin/env python3
"""
Punctus tonal freer-rhythm reference checker: Kennan's ratios against a cantus in mixed values
(Counterpoint 4th ed. pp.38-49, 60-65, 77-78; Workbook pp.11-27).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-rhythm.md, used to prove that every fixture in fixtures/tonal-rhythm.json
produces exactly the findings the chapter says it should. It is not the product engine.

This generalises tn2_reference.py (2:1, 3:1, 4:1) from "one cantus note per beat, `ratio`
counterpoint notes per beat" to a pulse grid of `ratio` pulses a beat on which both voices are
written, as in tnd_reference.py:

* the cantus may hold a note for several beats or move within a beat (R.CANTUS);
* the metre may be compound, three eighths to a dotted-quarter beat (R.METRE);
* the counterpoint keeps the pulse, but may hold a note across pulses or beats, and may open
  with a short rest (R.LINE); "an overall rhythm" of the pulse is kept between the voices.

Every beat still implies one chord (Kennan p.64), read as 2:1 reads it, from the beat's
principal vertical: the first moment of the beat where both voices sound chord tones forming an
essential interval. Given one cantus note per beat and one counterpoint note per pulse, this
checker reports exactly what tn2_reference.py reports (`--parity`).

Each voice is written one token per pulse: a pitch where a note starts, "-" where the note
before it is held, "r" for a rest (the counterpoint only, at the opening, within the first
beat). The last beat has one token: the final. Bar lines "|" mark bars (an incomplete first bar
is an anacrusis).

Usage:
    python3 -I tools/tnr_reference.py fixtures/tonal-rhythm.json
    python3 -I tools/tnr_reference.py --analyse "C major" 2/2 2 upper "E5 - - - | D5 - C5 - | C5" "C3 E3 ..."
    python3 -I tools/tnr_reference.py --parity
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Pitch, Finding, interval, melodic, motion, classify  # noqa: E402
from tn_reference import (  # noqa: E402
    Key, parse_key, Reading, TONIC, DOMINANTS, strong, Ctx, rules_at, trans_pref, parse_label,
    melodic_interval_rule, SEV_WEIGHT, FIG, CHROMATIC_VOCAB, applied_rules, leading_role,
    chromatic_semitone, cross_relations,
)
from tn2_reference import FLORID_VOCAB, RESOLVED_HERE, step, cstep, direction, nht_kind  # noqa: E402

# a cantus note that no reading explains is the given material's problem, not the student's:
# it steers the reading away and is never reported
HIDDEN = "TNR.CF.UNEXPLAINED"
WEIGHT = dict(SEV_WEIGHT, hidden=10 ** 5)


@dataclass(frozen=True)
class Note:
    pitch: Pitch
    start: int        # pulse
    end: int          # pulse (exclusive)


# --------------------------------------------------------------------------
# R.METRE  beats, pulses and strength
# --------------------------------------------------------------------------
def beats_per_bar(metre: str) -> int:
    """Kennan's beat: the denominator in simple metre, the dotted value in compound (6/8, 9/8,
    12/8, 6/4): Workbook p.20 5a-b, 12/8 with a dotted-quarter cantus."""
    if metre == "C":
        return 4
    if metre in ("¢", "C|"):
        return 2
    num, den = (int(x) for x in metre.split("/"))
    if num in (6, 9, 12) and den in (4, 8, 16):
        return num // 3
    return num


def compound(metre: str) -> bool:
    if metre in ("C", "¢", "C|"):
        return False
    num, den = (int(x) for x in metre.split("/"))
    return num in (6, 9, 12) and den in (4, 8, 16)


def strengths(metre: str, n: int, first_bar_beats: int):
    """Per beat: 'S' downbeat, 's' beat 3 of a four-beat bar, 'w' weak (tn_reference.beat_strength)."""
    per = beats_per_bar(metre)
    offset = per - first_bar_beats if first_bar_beats < per else 0      # anacrusis
    out = []
    for i in range(n):
        pos = (i + offset) % per
        out.append("S" if pos == 0 else ("s" if per == 4 and pos == 2 else "w"))
    return out


# --------------------------------------------------------------------------
# Parsing
# --------------------------------------------------------------------------
def parse_voice(s, p, rests=False):
    """The notes of a voice (rests dropped), the pulse of its first note, its pulse count and the
    number of beats in its first bar."""
    bars = [b.split() for b in s.split("|")]
    toks = [t for b in bars for t in b]
    notes, cur, opening = [], None, 0
    for t, tok in enumerate(toks):
        end = t + 1
        if tok == "r":
            if not rests or cur is not None or t >= p:
                raise ValueError("a rest only in the counterpoint, at the opening, within the first beat")
            opening = t + 1
            continue
        if tok == "-":
            if cur is None:
                raise ValueError("a held pulse with nothing to hold")
            cur = Note(cur.pitch, cur.start, end)
            notes[-1] = cur
            continue
        cur = Note(P(tok), t, end)
        notes.append(cur)
    first = len(bars[0]) if len(bars) > 1 else len(toks)
    return notes, opening, len(toks), -(-first // p)


# --------------------------------------------------------------------------
# The beat structure
# --------------------------------------------------------------------------
class Grid:
    """Both voices on the pulse grid: what sounds when, beat by beat."""

    def __init__(self, cf_notes, cp_notes, p, total, cf_position):
        self.cf, self.cp, self.p, self.total, self.pos = cf_notes, cp_notes, p, total, cf_position
        self.n = (total - 1) // p + 1

    def span(self, i):
        lo = i * self.p
        return lo, (lo + self.p if i < self.n - 1 else self.total)

    def beat_of(self, t):
        return min(t // self.p, self.n - 1)

    @staticmethod
    def _at(notes, t):
        for nt in notes:
            if nt.start <= t < nt.end:
                return nt
        return None

    def cf_at(self, t):
        return self._at(self.cf, t)

    def cp_at(self, t):
        return self._at(self.cp, t)

    def inside(self, notes, i):
        lo, hi = self.span(i)
        return [nt for nt in notes if nt.start < hi and nt.end > lo]

    def moments(self, i):
        """The pulses of beat i where something is heard anew: the beat itself and every attack."""
        lo, hi = self.span(i)
        ts = {lo} | {nt.start for nt in self.cf + self.cp if lo <= nt.start < hi}
        return sorted(ts)

    def lower_upper(self, cf, cp):
        return (cf, cp) if self.pos == "lower" else (cp, cf)

    def vertical(self, cf: Pitch, cp: Pitch):
        lo, hi = self.lower_upper(cf, cp)
        return interval(lo, hi)


@dataclass(frozen=True)
class BeatReading:
    """A beat's chord, with its principal vertical and the role of every note sounding in it."""
    reading: Reading
    principal: int            # the pulse of the principal vertical
    tones: tuple              # per counterpoint note sounding in the beat (Grid.inside): role or None
    cf_tones: tuple           # the same for the cantus

    @property
    def chord(self):
        return self.reading.chord

    @property
    def label(self):
        return self.reading.label


def beat_readings(key, g: Grid, i, chromatic=False):
    """F.READING generalised (R.READING): every chord that holds the cantus note sounding at the
    beat and, at some moment of the beat, a consonant chord tone in both voices."""
    cps, cfs = g.inside(g.cp, i), g.inside(g.cf, i)
    pitches = [nt.pitch for nt in cps + cfs]
    out = _readings(key, g, i, cps, cfs, FLORID_VOCAB[key.mode])
    if chromatic and (not out or not all(key.in_key(x) for x in pitches)):
        out += _readings(key, g, i, cps, cfs, CHROMATIC_VOCAB[key.mode])
    return out


def _readings(key, g: Grid, i, cps, cfs, vocab):
    out = []
    lo_t, _ = g.span(i)
    last = i == g.n - 1
    head = g.cf_at(lo_t)
    for ch in vocab:
        if head is None or ch.role(key, head.pitch) is None:
            continue
        tones = tuple(ch.role(key, nt.pitch) for nt in cps)
        cf_tones = tuple(ch.role(key, nt.pitch) for nt in cfs)
        if ch.seventh and "7" not in tones and "7" not in cf_tones:
            continue                         # without its seventh, the triad reading covers it
        principal = None
        for t in g.moments(i):
            a, b = g.cf_at(t), g.cp_at(t)
            if a is None or b is None:
                continue
            ra, rb_ = ch.role(key, a.pitch), ch.role(key, b.pitch)
            if ra is None or rb_ is None:
                continue
            iv = g.vertical(a.pitch, b.pitch)
            tritone = iv.simple in (4, 5) and iv.quality in ("A", "d")
            if classify(iv) == "dissonant" and not (tritone and ch.seventh):
                continue                     # a fourth over the bass or a second is never essential
            principal = (t, ra, rb_)
            break
        if principal is None:
            continue
        t, rc, rp = principal
        rb, ru = (rc, rp) if g.pos == "lower" else (rp, rc)
        if ch.name == "N" and rb == "5":
            continue                         # the Neapolitan in first inversion or root position only
        nht = sum(1 for x in tones if x is None) + sum(1 for x in cf_tones if x is None)
        pref = ch.pref + 0.6 * nht
        notes = [(nt.pitch, x) for nt, x in zip(cps, tones)] + [(nt.pitch, x) for nt, x in zip(cfs, cf_tones)]
        pref += 5 * SEV_WEIGHT["suggestion"] * sum(1 for x, r in notes if r is None and not key.in_key(x))
        if rb == "3":
            pref += 0.3
        if rb == "5":
            pref += 1.0
        if rb == ru == "3":
            pref += 1.0
        if ch.seventh:
            pref += 1.0
        if ch.name.startswith("vii") and rb == "R":
            pref += 2.0
        if last and (not tones or tones[-1] is None):
            continue
        out.append(BeatReading(Reading(ch, rb, ru, pref), t, tones, cf_tones))
    return out


# --------------------------------------------------------------------------
# The analysis
# --------------------------------------------------------------------------
def perf(iv):
    if iv.quality != "P":
        return None
    return "5" if iv.simple == 5 else ("8" if iv.simple in (1, 8) else None)


def analyse(key: Key, metre: str, ratio: int, cf_s: str, cp_s: str, cf_position, fragment=False, pins=None,
            chromatic=False):
    p = ratio
    cf_notes, _, total, first = parse_voice(cf_s, p)
    cp_notes, opening, cp_total, _ = parse_voice(cp_s, p, rests=True)
    if (total - 1) % p:
        raise ValueError(f"the cantus has {total} pulses: not whole beats and a final")
    if cp_total != total:
        raise ValueError(f"the counterpoint has {cp_total} pulses, the cantus {total}")
    for name, notes in (("cantus", cf_notes), ("counterpoint", cp_notes)):
        if not notes or notes[-1].start != total - 1:
            raise ValueError(f"the {name} needs a final of its own on the last beat")
    if not cf_notes or cf_notes[0].start != 0:
        raise ValueError("the cantus starts on the first pulse")
    g = Grid(cf_notes, cp_notes, p, total, cf_position)
    n = g.n
    strength = strengths(metre, n, first)
    F = []
    line = cp_notes

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    st = cstep if chromatic else step

    # ---- the counterpoint as a line (F.LINE, R.LINE) ----------------------------------------
    for a, b in zip(line, line[1:]):
        i2 = g.beat_of(b.start)
        if a.pitch.midi == b.pitch.midi:
            add("TN.MEL.REPEAT", "error", i2 + 1, f"{a.pitch}")                       # p.38; p.61 (c)
            continue
        iv, d = melodic(a.pitch, b.pitch)
        sev = melodic_interval_rule(iv, d, chromatic)
        if sev:
            add("TN.MEL.INTERVAL", sev, i2 + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor" and not (chromatic and chromatic_semitone(a.pitch, b.pitch)):
            dg, diff = key.degree(a.pitch)
            i = g.beat_of(a.start)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {a.pitch} falls")      # p.14
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {a.pitch} rises")
    for nt in line:
        if not key.in_key(nt.pitch) and not chromatic:
            add("TN.KEY.CHROMATIC", "error", g.beat_of(nt.start) + 1, str(nt.pitch))
    if chromatic:
        cpv = [(nt.start * 12 // p, g.beat_of(nt.start), nt.pitch) for nt in line]
        cfv = [(nt.start * 12 // p, g.beat_of(nt.start), nt.pitch) for nt in cf_notes]
        for beat, detail in cross_relations(key, [cfv, cpv]):
            add("TN.CROSS_RELATION", "error", beat + 1, detail)                        # p.55 Ex.9
    for k in range(len(line) - 2):
        a, b, c = (x.pitch for x in line[k:k + 3])
        i2 = g.beat_of(line[k + 2].start)
        on_beat = line[k + 2].start % p == 0
        short = line[k + 1].end - line[k + 1].start < p        # a rule of fast values (p.61)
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
    if p == 4:
        # the third note of a group anticipates the next beat's first note (p.64 Ex.8e)
        for i in range(n - 1):
            a = next((nt for nt in line if nt.start == i * p + 2), None)
            b = next((nt for nt in line if nt.start == (i + 1) * p), None)
            if a is not None and b is not None and a.pitch.midi == b.pitch.midi:
                add("TN2.MEL.ANTICIPATED", "warning", i + 2, str(b.pitch))
    # a tie into a longer value (p.78); short-long (p.77)
    for nt in line:
        if nt.start % p == 0:
            continue
        boundary = (nt.start // p + 1) * p
        if nt.end > boundary and nt.end - boundary > boundary - nt.start:
            add("TND.TIE.LONGER", "warning", g.beat_of(boundary) + 1, str(nt.pitch))
    for a, b in zip(line, line[1:]):
        if a.start % p == 0 and a.end - a.start == 1 and b.start == a.end and b.end - b.start >= 3 \
                and g.beat_of(b.start) < n - 1:
            add("TND.RHYTHM.SNAP", "warning", g.beat_of(a.start) + 1, f"{a.pitch} {b.pitch}")

    # ---- verticals and motion (F.VERT, F.PARALLEL, R.MOTION) --------------------------------
    for i in range(n):
        for t in g.moments(i):
            a, b = g.cf_at(t), g.cp_at(t)
            if a is None or b is None:
                continue
            lo, hi = g.lower_upper(a.pitch, b.pitch)
            if lo.midi > hi.midi:
                add("TN.CROSSING", "error", i + 1)                                         # p.38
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
                continue                                  # the cantus stays: oblique
            a = perf(g.vertical(*v1))
            if a and a == b and v1[1].midi != v2[1].midi:
                m, _ = mot(v1, v2)
                if m == "parallel" or (m == "contrary" and t == ms[-1]):
                    j = t - i * p
                    sev = "warning" if (p == 4 and j == 1) else "error"                    # p.65 Ex.9
                    add("TN2.PARALLEL", sev, i + 2, f"{'fifths' if a == '5' else 'octaves'} from pulse {j + 1}")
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
        # symmetrical parallels between weak parts of the beat (p.48 item 2b and n.3)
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
                    f"{'fifths' if a == '5' else 'octaves'} on pulse {j + 1}")
    # within a beat, where the cantus moves too: adjacent moments in parallel perfects (R.MOTION)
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

    # ---- the pulse (p.77; Workbook p.26 ex.8) -------------------------------------------------
    starts = {nt.start for nt in cf_notes + cp_notes}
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
    for gp in gaps:
        add("TND.PULSE.GAP", "warning" if len(gp) > 1 else "suggestion", g.beat_of(gp[0]) + 1,
            f"{len(gp)} pulse{'s' if len(gp) > 1 else ''} without a note")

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
    analysis = [r.label if r else "?" for r in path]
    return F, analysis


def principal_lines(g: Grid, path):
    """The lower and upper principal notes per beat, under the readings in `path`."""
    lower, upper = [], []
    for i, r in enumerate(path):
        t = r.principal if r is not None else g.span(i)[0]
        a, b = g.cf_at(t), g.cp_at(t)
        if b is None:                                   # an opening rest: the first note heard
            b = next(nt for nt in g.cp if nt.end > t)
        lo, hi = g.lower_upper(a.pitch, b.pitch)
        lower.append(lo)
        upper.append(hi)
    return lower, upper


def role_of(path, g: Grid, notes, nt, voice):
    """Is note nt a chord tone where it starts (or an anticipation of the next beat, p.71)?"""
    i = g.beat_of(nt.start)
    r = path[i]
    if r is None:
        return None
    own = g.inside(g.cp if voice == "cp" else g.cf, i)
    tones = r.tones if voice == "cp" else r.cf_tones
    ct = tones[own.index(nt)] is not None
    if ct or nt.start % g.p == 0:
        return ct
    j = g.beat_of(nt.end - 1)
    if j > i and path[j] is not None:
        own2 = g.inside(g.cp if voice == "cp" else g.cf, j)
        tones2 = path[j].tones if voice == "cp" else path[j].cf_tones
        return tones2[own2.index(nt)] is not None
    return False


# Delayed resolutions (rulebook-tonal-suspensions.md SU.DELAYED, Kennan p.69 Ex.19): on since the
# project owner's decision of 2026-12-12 (Q251), as in src/counterpoint/tonal/suspension.ts.
DELAYED = True


def resolution_of(nt, later, is_ct):
    """The note that resolves a held note (`later`: the notes struck after it within the beat): the
    next one if a step away and a chord tone; with DELAYED, the first a step below and a chord
    tone, else the first a step above (a retardation)."""
    if not later:
        return None
    if not DELAYED:
        x = later[0]
        return x if step(nt.pitch, x.pitch) and is_ct(x) else None
    for want in (-1, 1):
        for x in later:
            if step(nt.pitch, x.pitch) and direction(nt.pitch, x.pitch) == want and is_ct(x):
                return x
    return None


def beat_rules(key, g: Grid, strength, fragment, path, i, chromatic=False):
    """Harmony, non-harmonic-tone and tie findings of beat i, given the readings of its neighbours."""
    n = g.n
    out = []
    cur = path[i]
    prev = path[i - 1] if i > 0 else None
    nxt = path[i + 1] if i < n - 1 else None
    if cur is None:
        out.append(("TN2.BEAT.ESSENTIAL", "error", "no chord holds the cantus note and a consonant counterpoint note"))
    lower, upper = principal_lines(g, path)
    ctx = Ctx(key, lower, upper, strength, n, fragment, chromatic)
    for rule, sev, detail in rules_at(ctx, i, prev and prev.reading, cur and cur.reading, nxt and nxt.reading):
        if rule not in RESOLVED_HERE or (rule == "TN.VERT.DOUBLED_LT" and "leading tone of" not in detail):
            out.append((rule, sev, detail))
    if cur is None:
        return out
    lo_t, hi_t = g.span(i)
    cps, cfs = g.inside(g.cp, i), g.inside(g.cf, i)
    # the leading tone is never doubled (p.24, p.37), wherever in the beat
    for nt, r in zip(cps, cur.tones):
        if r is None:
            continue
        a = g.cf_at(max(nt.start, lo_t))
        if key.is_lt(nt.pitch) and a is not None and key.is_lt(a.pitch):
            out.append(("TN.VERT.DOUBLED_LT", "error", str(nt.pitch)))
        elif (cur.chord.target is not None and r == leading_role(cur.chord) and a is not None
              and cur.chord.role(key, a.pitch) == leading_role(cur.chord)):
            out.append(("TN.VERT.DOUBLED_LT", "error", f"leading tone of {cur.label}"))
    # non-harmonic tones struck in this beat, in either voice
    for voice, notes in (("cp", g.cp), ("cf", g.cf)):
        mine = [k for k, nt in enumerate(notes) if lo_t <= nt.start < hi_t]
        if not mine:
            continue
        lo_k, hi_k = max(0, mine[0] - 6), min(len(notes), mine[-1] + 7)
        seq = []
        for k in range(lo_k, hi_k):
            ct = role_of(path, g, notes, notes[k], voice)
            seq.append((notes[k].pitch, bool(ct) if ct is not None else False))
        for k in mine:
            x = k - lo_k
            pch, ct = seq[x]
            if ct:
                continue
            if voice == "cf" and notes[k].start == lo_t:
                continue                                 # the reading holds the cantus on the beat
            kind = nht_kind(seq, x, chromatic)
            if kind is None:
                if voice == "cp":
                    out.append(("TN2.NHT.UNRESOLVED", "error", f"{pch} is not a chord tone and does not resolve by step"))
                else:
                    out.append((HIDDEN, "hidden", f"{pch}"))
            elif voice == "cp" and chromatic and not key.in_key(pch) and x + 1 < len(seq):
                q = seq[x + 1][0]
                iv = interval(pch, q)
                if not (iv.size == 2 and iv.quality == "m"):
                    out.append(("TN.CHROM.SPELLING", "error", f"{pch} moves to {q}: spell it as the note it leads to"))
    # a counterpoint note held into the beat: a chord tone, or a suspension (pp.67-68, p.73)
    held = [(k, nt) for k, nt in enumerate(g.cp) if nt.start < lo_t < nt.end]
    for k, nt in held:
        if cur.tones[cps.index(nt)] is not None:
            continue
        later = [x for x in g.cp[k + 1:] if x.start < hi_t]
        nx = resolution_of(nt, later, lambda x: cur.tones[cps.index(x)] is not None)
        ok = nx is not None
        if not ok:
            out.append(("TND.TIE.UNUSABLE", "error", str(nt.pitch)))                         # p.73 Ex.25a
        elif direction(nt.pitch, nx.pitch) > 0:
            lt = key.is_lt(nt.pitch) and key.is_tonic(nx.pitch)
            if g.pos == "upper":
                out.append(("TN4.RETARDATION", "warning", str(nt.pitch)))                      # p.73 Ex.25c
            elif not lt:
                out.append(("TN4.RETARDATION", "suggestion", str(nt.pitch)))                   # p.67
    # two non-harmonic tones against each other (rulebook-tonal-divided.md TND.NHT.CLASH)
    for t in g.moments(i):
        a, b = g.cf_at(t), g.cp_at(t)
        if a is None or b is None or (a.start != t and b.start != t):
            continue
        ra = cur.cf_tones[cfs.index(a)]
        rb = cur.tones[cps.index(b)]
        if ra is None and rb is None and classify(g.vertical(a.pitch, b.pitch)) == "dissonant":
            out.append(("TND.NHT.CLASH", "warning", f"{a.pitch}-{b.pitch}"))
    # the leading tone and the seventh: the last active tone of the beat resolves (pp.13-14, p.21)
    if nxt is not None:
        tonic = TONIC[key.mode]
        moves = []
        a_last = g.cf_at(hi_t - 1)
        a_next = g.cf_at(hi_t)
        moves.append(("cf", a_last.pitch, a_next.pitch, cur.cf_tones[cfs.index(a_last)]))
        b_last = g.cp_at(hi_t - 1)
        if b_last is not None:
            k = g.cp.index(b_last)
            b_next = g.cp[k + 1] if k + 1 < len(g.cp) else None
            if b_next is not None:
                moves.append(("cp", b_last.pitch, b_next.pitch, cur.tones[cps.index(b_last)]))
        for voice, pch, q, role in moves:
            if role is None:
                continue
            if cur.chord.name in DOMINANTS and nxt.chord.name in (tonic, "vi", "VI") and key.is_lt(pch) \
                    and not (key.is_tonic(q) and 0 < q.midi - pch.midi <= 2):
                out.append(("TN.LT.RESOLUTION", "error", f"{pch} to {q}"))
            if cur.chord.seventh and role == "7":
                iv, d = melodic(pch, q)
                if not (d < 0 and iv.size == 2):
                    out.append(("TN.SEVENTH.RESOLUTION", "error", f"{pch} to {q}"))
        if cur.chord.target is not None:
            mv = [(m[1], m[2]) for m in moves if m[0] == "cf" or m[3] is not None]
            out += [f for f in applied_rules(key, cur.reading, nxt.reading, mv) if f[0] == "TN.CHROM.RESOLUTION"]

    # too many beats of chord tones alone (p.46; p.64)
    def arpeggio(x):
        r = path[x]
        return r is not None and all(t is not None for t in r.tones) and len(r.tones) > 1

    if i >= 2 and all(arpeggio(x) for x in (i - 2, i - 1, i)):
        if not (i >= 3 and arpeggio(i - 3)):
            out.append(("TN2.LINE.ARPEGGIO", "suggestion", "three beats of chord tones alone"))
    return out


def best_path(key, g: Grid, strength, fragment, cands, chromatic=False):
    """Viterbi over pairs of beat readings, as tn2_reference.best_path. Beat i's findings look at
    readings i-1..i+1, and through the non-harmonic tones of long notes a little further: the
    window holds the beats either side that the search has fixed."""
    n = g.n

    def score(window, i):
        path = [None] * n
        for x, r in window.items():
            path[x] = r
        return sum(WEIGHT[s] for _, s, _ in beat_rules(key, g, strength, fragment, path, i, chromatic))

    states = {}
    for c in cands[0]:
        states[(None, c)] = ((c.reading.pref + trans_pref(None, c.reading) if c else 0.0), [c])
    for i in range(1, n + 1):
        new = {}
        for (a, b), (cs, path) in states.items():
            for c in (cands[i] if i < n else [None]):
                window = {i - 3: path[i - 3]} if i - 3 >= 0 else {}
                window[i - 1] = b
                if i - 2 >= 0:
                    window[i - 2] = a
                if i < n:
                    window[i] = c
                total = cs + score(window, i - 1)
                if c is not None:
                    total += c.reading.pref + trans_pref(b.reading if b else None, c.reading)
                k = (b, c)
                if k not in new or total < new[k][0] - 1e-9:
                    new[k] = (total, path + ([c] if i < n else []))
        states = new
    return min(states.values(), key=lambda v: v[0])[1]


# --------------------------------------------------------------------------
# A beam search for clean counterpoints (to write fixtures and keep answers)
# --------------------------------------------------------------------------
def _tokens(notes, total):
    out = ["-"] * total
    for nt in notes:
        out[nt.start] = str(nt.pitch)
    return out


def cantus_prefix(cf_s, p, k):
    """The cantus of the first k beats, with the note sounding at beat k as a final token, bar
    lines kept where they were."""
    notes, _, total, first = parse_voice(cf_s, p)
    toks = _tokens(notes, total)[:k * p]
    at = next(nt for nt in notes if nt.start <= k * p < nt.end or nt.start == k * p)
    toks.append(str(at.pitch))
    sizes = [len(b.split()) for b in cf_s.split("|")]
    out, pos = [], 0
    for sz in sizes:
        if pos >= len(toks):
            break
        out.append(" ".join(toks[pos:pos + sz]))
        pos += sz
    return " | ".join(out)


def style_of(tokens):
    """A tie-break among clean answers: turning back to the note before last (a-b-a, Kennan's
    "turns back over the same notes", p.61 Ex.3d), and leaps beyond a fourth."""
    ps = [P(t).midi for t in tokens if t not in ("-", "r", "|")]
    back = sum(1 for a, b, c in zip(ps, ps[1:], ps[2:]) if a == c)
    big = sum(1 for a, b in zip(ps, ps[1:]) if abs(a - b) > 5)
    return back + big


def score_of(F, upto):
    """(errors, warnings, suggestions) among findings on beats 1..upto."""
    c = [0, 0, 0]
    for f in F:
        if f.bars[0] <= upto and f.severity in ("error", "warning", "suggestion"):
            c[("error", "warning", "suggestion").index(f.severity)] += 1
    return tuple(c)


def search(key, metre, ratio, cf_s, cf_position, lo, hi, width=int(os.environ.get("TNR_WIDTH", "24")), per=int(os.environ.get("TNR_PER", "200")), seed=1, chromatic=False,
           fixed=None):
    """Counterpoints, one note a pulse, with no error or warning, best first (a beam search over
    beats; each step judges the beats before the last two of the prefix). fixed: per beat, a
    pitch its first note must have (for instance a kept 1:1 answer), or None."""
    import itertools
    import random
    from fs_reference import STEPS
    rng = random.Random(seed)
    p = ratio
    cf_notes, _, total, _ = parse_voice(cf_s, p)
    n = (total - 1) // p + 1
    lo_m, hi_m = P(lo).midi, P(hi).midi
    pool = [x for o in range(1, 7) for s_ in STEPS for acc in ("", "#", "b")
            for x in [P(f"{s_}{acc}{o}")] if lo_m <= x.midi <= hi_m and (key.in_key(x) or chromatic)]
    span = 4 if p == 4 else 7
    combos = [c for c in itertools.product(pool, repeat=p)
              if all(abs(a.midi - b.midi) <= span and a.midi != b.midi for a, b in zip(c, c[1:]))]
    tonic_pc = key.pc
    finals = [x for x in pool if x.midi % 12 == tonic_pc]
    done = []
    beam = [((0, 0, 0, 0), [])]
    for k in range(n - 1):
        cand = []
        prefix_cf = cantus_prefix(cf_s, p, k + 1)
        for sc, toks in beam:
            opts = [c for c in combos if (not toks or (abs(P(toks[-1]).midi - c[0].midi) <= 9
                                                       and P(toks[-1]).midi != c[0].midi))
                    and (not fixed or fixed[k] is None or c[0].midi == P(fixed[k]).midi)]
            rng.shuffle(opts)
            for c in opts[:per if k < n - 3 else 4 * per]:
                t = toks + [str(x) for x in c]
                if k == n - 2:                        # the last beat before the final: judge it all
                    for x in finals:
                        if abs(x.midi - c[-1].midi) > 7:
                            continue
                        F, an = analyse(key, metre, ratio, cf_s, " ".join(t + [str(x)]), cf_position,
                                        chromatic=chromatic)
                        if os.environ.get("TNR_DEBUG") == "2":
                            print(" ".join(t + [str(x)]), [(f.rule, f.bars[0]) for f in F if f.severity in ("error", "warning")], file=sys.stderr)
                        if not any(f.severity in ("error", "warning") for f in F):
                            done.append((score_of(F, n) + (style_of(t),), " ".join(t + [str(x)]), an, F))
                    continue
                guess = str(c[-1])
                try:
                    F, an = analyse(key, metre, ratio, prefix_cf, " ".join(t + [guess]), cf_position,
                                   fragment=True, chromatic=chromatic)
                except (ValueError, StopIteration):
                    continue
                if k == 1 and an[0] not in (TONIC[key.mode], TONIC[key.mode] + "6"):
                    continue                          # TN.OPEN.TONIC, which a fragment does not judge
                s = score_of(F, k)            # beats 1..k settled (beat k+1 and the guess not yet)
                if s[0] or s[1]:
                    continue
                cand.append((s + (style_of(t),), t))
        if k == n - 2:
            break
        cand.sort(key=lambda x: x[0])
        seen, beam, ends = set(), [], {}
        for sc, t in cand:                    # best first, at most two per last note (diversity)
            if tuple(t) in seen or ends.get(t[-1], 0) >= 2:
                continue
            seen.add(tuple(t))
            ends[t[-1]] = ends.get(t[-1], 0) + 1
            beam.append((sc, t))
            if len(beam) >= width:
                break
        if os.environ.get("TNR_DEBUG"):
            print(f"beat {k + 1}: {len(cand)} candidates", file=sys.stderr)
        if not beam:
            return []
    done.sort(key=lambda x: x[0])
    return done


# --------------------------------------------------------------------------
# Parity with tn2_reference.py, fixtures and command line
# --------------------------------------------------------------------------
def from_tn2(fx):
    """A tn2 fixture (one cantus note a beat, `ratio` counterpoint notes) on the pulse grid."""
    r = fx["ratio"]
    bars = [b.split() for b in fx["cf"].split("|")]
    cf = " | ".join(" ".join(x + " -" * (r - 1) if (bi, k) != (len(bars) - 1, len(b) - 1) else x
                             for k, x in enumerate(b)) for bi, b in enumerate(bars))
    return cf, fx["cpt"]


def parse_pins(s):
    if not s:
        return None
    return [None if x in ("_", "?") else x for bar in s.split("|") for x in bar.split()]


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], fx["ratio"], fx["cf"], fx["cpt"],
                                  fx["cfPosition"], fx.get("fragment", False), parse_pins(fx.get("harmony")),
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


def parity(paths, mutations=0, seed=1):
    """Every tn2 fixture, and `mutations` near-misses of each, through both checkers."""
    import random
    import tn2_reference as tn2
    rng = random.Random(seed)
    bad = total = 0
    for path in paths:
        for fx in json.load(open(path))["fixtures"]:
            if fx.get("fragment"):
                continue
            cases = [fx["cpt"]]
            toks = fx["cpt"].replace("|", " ").split()
            for _ in range(mutations):
                t = list(toks)
                k = rng.randrange(len(t))
                t[k] = str(P(t[k]).transpose(rng.choice((-2, -1, 1, 2)))) if hasattr(P(t[k]), "transpose") \
                    else _shift(t[k], rng.choice((-2, -1, 1, 2)))
                cases.append(" ".join(t))
            key = parse_key(fx["key"])
            ch = fx.get("chromatic", False)
            pins = tn2.parse_pins(fx.get("harmony"))
            for cpt in cases:
                total += 1
                F1, a1 = tn2.analyse(key, fx["metre"], fx["ratio"], tn2.parse_bars(fx["cf"]), tn2.parse_tokens(cpt),
                                     fx["cfPosition"], False, pins, chromatic=ch)
                cf, _ = from_tn2(fx)
                F2, a2 = analyse(key, fx["metre"], fx["ratio"], cf, cpt, fx["cfPosition"], False, pins, chromatic=ch)
                g1 = sorted((f.rule, f.severity, f.bars[0]) for f in F1)
                g2 = sorted((f.rule, f.severity, f.bars[0]) for f in F2)
                if g1 != g2 or a1 != a2:
                    bad += 1
                    if bad <= 10:
                        print(f"DIFF {fx['id']} {cpt}\n  tn2 {g1} {a1}\n  tnr {g2} {a2}")
    print(f"parity: {total - bad}/{total} agree")
    return bad


def _shift(tok, d):
    """Move a pitch name d diatonic steps (keeps the accidental)."""
    from fs_reference import STEPS
    letter, rest = tok[0], tok[1:]
    acc = "".join(c for c in rest if c in "#b")
    octave = int(rest[len(acc):])
    k = STEPS.index(letter) + d
    return f"{STEPS[k % 7]}{acc}{octave + k // 7}"


if __name__ == "__main__":
    a = sys.argv[1:]
    chrom = "--chromatic" in a
    a = [x for x in a if x != "--chromatic"]
    if a and a[0] == "--analyse":
        k, metre, ratio, pos, cf, cpt = a[1:7]
        F, an = analyse(parse_key(k), metre, int(ratio), cf, cpt, pos, chromatic=chrom)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--search":
        k, metre, ratio, pos, cf, lo, hi = a[1:8]
        for sc, t, an, F in search(parse_key(k), metre, int(ratio), cf, pos, lo, hi, chromatic=chrom)[:5]:
            print(t, "|", " ".join(an), "|", ", ".join(f"{f.rule}@{f.bars[0]}" for f in F))
    elif a and a[0] == "--parity":
        m = int(a[1]) if len(a) > 1 else 20
        here = os.path.dirname(os.path.abspath(__file__))
        fx = [os.path.join(here, "..", "fixtures", x) for x in ("tonal-florid.json", "tonal-chromatic-florid.json")]
        sys.exit(1 if parity(fx, m) else 0)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-rhythm.json") else 0)
