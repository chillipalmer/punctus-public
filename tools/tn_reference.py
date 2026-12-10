#!/usr/bin/env python3
"""
Punctus tonal (major/minor) note-against-note reference checker, after Kennan.

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal.md, used to prove that every fixture in fixtures/tonal-first.json
produces exactly the findings the chapter says it should. It is not the product engine.

What is new here is the harmony layer (rulebook-tonal.md section 2): every beat is read
as an implied chord (Kennan pp.22-28), the best reading of the whole exercise is found by
dynamic programming, and the student may pin a chord on any beat (the project owner's
decision, 2026-12-10). The line and motion rules that Kennan shares with the strict
profile come from fs_reference.analyse.

Usage:
    python3 -I tools/tn_reference.py fixtures/tonal-first.json
    python3 -I tools/tn_reference.py --analyse "C major" 4/4 lower "C4 D4 E4 C4 | ..." "E4 ... "
    python3 -I tools/tn_reference.py --search "C major" 4/4 lower "C4 D4 ..." C4 G5 [limit]
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import (  # noqa: E402
    STEPS, P, Pitch, Finding, Params, analyse as fs_analyse, interval, melodic, motion, classify,
)

SEV_WEIGHT = {"error": 10 ** 6, "warning": 10 ** 4, "suggestion": 10 ** 2, "info": 1}

# --------------------------------------------------------------------------
# T.KEY  key frame: tonic, mode, scale degrees (Kennan pp.13-14)
# --------------------------------------------------------------------------
MAJOR = [0, 2, 4, 5, 7, 9, 11]
MINOR = [0, 2, 3, 5, 7, 8, 10]          # natural minor; degrees 6 and 7 may be raised


@dataclass(frozen=True)
class Key:
    tonic: str        # letter
    alter: int
    mode: str         # major | minor

    @property
    def pc(self):
        return (P(f"{self.tonic}{'#' * max(self.alter, 0)}{'b' * max(-self.alter, 0)}4").midi) % 12

    def degree(self, p: Pitch):
        """(degree 0..6, difference from the natural scale in semitones)."""
        d = (STEPS.index(p.step) - STEPS.index(self.tonic)) % 7
        scale = MAJOR if self.mode == "major" else MINOR
        diff = (p.midi - self.pc - scale[d]) % 12
        if diff > 6:
            diff -= 12
        return d, diff

    def in_key(self, p: Pitch) -> bool:
        d, diff = self.degree(p)
        return diff == 0 or (self.mode == "minor" and d in (5, 6) and diff == 1)

    def is_lt(self, p: Pitch) -> bool:
        d, diff = self.degree(p)
        return d == 6 and diff == (0 if self.mode == "major" else 1)

    def is_tonic(self, p):
        return self.degree(p) == (0, 0)


def parse_key(s: str) -> Key:
    name, mode = s.split()
    return Key(name[0].upper(), name.count("#") - name.count("b"), mode)


# --------------------------------------------------------------------------
# T.CHORD  the chord vocabulary (Kennan pp.22-27; minor on the harmonic scale, p.14)
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Chord:
    name: str                 # roman numeral without figures: I ii iii IV V vi vii° i ii° III iv VI
    root: int                 # degree
    members: tuple            # ((role, degree, diff), ...) role in R 3 5 7
    pref: float               # preference cost of the chord itself

    def role(self, key: Key, p: Pitch):
        dd = key.degree(p)
        for role, d, diff in self.members:
            if (d, diff) == dd:
                return role
        return None

    @property
    def seventh(self):
        return any(r == "7" for r, _, _ in self.members)

    @property
    def family(self):         # chord identity for repetition: V and V7 are the same harmony
        return self.name


def triad(name, root, diffs, pref=0.0, seventh=None):
    mem = [("R", root % 7, diffs[0]), ("3", (root + 2) % 7, diffs[1]), ("5", (root + 4) % 7, diffs[2])]
    if seventh is not None:
        mem.append(("7", (root + 6) % 7, seventh))
    return Chord(name, root, tuple(mem), pref)


VOCAB = {
    "major": [
        triad("I", 0, (0, 0, 0)), triad("ii", 1, (0, 0, 0)), triad("iii", 2, (0, 0, 0), 1.5),
        triad("IV", 3, (0, 0, 0)), triad("V", 4, (0, 0, 0)), triad("V", 4, (0, 0, 0), 0.2, seventh=0),
        triad("vi", 5, (0, 0, 0), 0.3), triad("vii°", 6, (0, 0, 0), 1.0),
    ],
    "minor": [
        triad("i", 0, (0, 0, 0)), triad("ii°", 1, (0, 0, 0), 0.5), triad("III", 2, (0, 0, 0), 0.5),
        triad("iv", 3, (0, 0, 0)), triad("V", 4, (0, 1, 0)), triad("V", 4, (0, 1, 0), 0.2, seventh=0),
        triad("VI", 5, (0, 0, 0), 0.3), triad("vii°", 6, (1, 0, 0), 1.0),
        # melodic-minor chords with the raised sixth (Kennan p.14 Ex.17): rare, so costly
        triad("ii", 1, (0, 0, 1), 2.0), triad("IV", 3, (0, 1, 0), 2.0),
    ],
}

TONIC = {"major": "I", "minor": "i"}
DOMINANTS = {"V", "vii°"}
FIG = {
    False: {"R": "", "3": "6", "5": "64"},
    True: {"R": "7", "3": "65", "5": "43", "7": "42"},
}


@dataclass(frozen=True)
class Reading:
    """One implied chord on one beat."""
    chord: Chord
    bass: str                 # role of the lower note: R 3 5 7
    upper: str                # role of the upper note
    pref: float

    @property
    def label(self):
        return self.chord.name + FIG[self.chord.seventh][self.bass]

    @property
    def six_four(self):
        return self.bass == "5" and not self.chord.seventh

    @property
    def root_pos(self):
        return self.bass == "R"

    @property
    def rootless(self):
        return self.bass != "R" and self.upper != "R" and not self.chord.seventh and self.bass != "5"


def trans_pref(prev, cur):
    """Preference cost that depends on the previous reading. A chord without its root is heard
    as that chord when the same harmony has just sounded (Kennan p.23); otherwise it is a weaker
    reading (his own Ex.2 still reads B-flat over G as V6)."""
    if cur is None:
        return 0.0
    if cur.rootless and not same_harmony(prev, cur):
        return 1.5
    return 0.0


def readings(key: Key, lo: Pitch, hi: Pitch, prev_family=None):
    """All implied chords for one vertical (rulebook-tonal.md T.READING)."""
    out = []
    iv = interval(lo, hi)
    if classify(iv) == "dissonant" and not (iv.simple in (4, 5) and iv.quality in ("A", "d")):
        return out                     # no essential reading: TN.VERT.DISSONANT reports it
    for ch in VOCAB[key.mode]:
        rb, ru = ch.role(key, lo), ch.role(key, hi)
        if rb is None or ru is None:
            continue
        roles = {rb, ru}
        if ch.seventh and "7" not in roles:
            continue                   # without its seventh, the triad reading covers it
        if not ch.seventh and iv.quality in ("A", "d"):
            continue                   # the tritone is read as part of V7 (Kennan p.31)
        if rb == "5" and ru == "R":
            continue                   # a fourth above the bass: never essential (p.32)
        pref = ch.pref
        if rb == "3":
            pref += 0.3
        if rb == "5":
            pref += 1.0                # 6/4: allowed only in Kennan's four uses (pp.25-26)
        if rb == ru == "3":
            pref += 1.0                # doubled third (p.24)
        if ch.seventh and not iv.quality in ("A", "d"):
            pref += 1.0                # V7 read from a consonance: prefer the triad (Ex.2)
        if ch.name.startswith("vii") and rb == "R":
            pref += 2.0                # diminished triad in root position
        out.append(Reading(ch, rb, ru, pref))
    return out


def parse_label(s: str):
    """A pinned numeral: 'V6' -> ('V', '6'); 'ii' -> ('ii', None) matches any position."""
    for name in sorted({c.name for m in VOCAB.values() for c in m}, key=len, reverse=True):
        if s.startswith(name):
            rest = s[len(name):]
            return name, (rest if rest else None)
    return None, None


# --------------------------------------------------------------------------
# Metre: beats per bar and strong beats (Kennan p.27, p.37 Ex.3d)
# --------------------------------------------------------------------------
def beat_strength(metre: str, bars):
    """Per note: 'S' bar downbeat, 's' secondary strong beat (beat 3 of 4), 'w' weak."""
    beats = int(metre.split("/")[0]) if metre not in ("C",) else 4
    out = []
    for b, notes in enumerate(bars):
        offset = beats - len(notes) if b == 0 and len(notes) < beats else 0   # anacrusis
        for k in range(len(notes)):
            pos = k + offset
            if pos == 0:
                out.append("S")
            elif beats == 4 and pos == 2:
                out.append("s")
            else:
                out.append("w")
    return out


def strong(x):
    return x in ("S", "s")


# --------------------------------------------------------------------------
# Harmony rules (evaluated inside the search)
# --------------------------------------------------------------------------
class Ctx:
    def __init__(self, key, lower, upper, strength, n, fragment):
        self.key, self.lower, self.upper, self.strength, self.n, self.fragment = key, lower, upper, strength, n, fragment

    def bass_step(self, i, j):
        a, b = self.lower[i], self.lower[j]
        iv = interval(a, b)
        return iv.size == 2

    def bass_dir(self, i, j):
        return (self.lower[j].midi > self.lower[i].midi) - (self.lower[j].midi < self.lower[i].midi)


def same_harmony(a: Reading, b: Reading):
    return a is not None and b is not None and a.chord.name == b.chord.name


def rules_at(ctx: Ctx, i, prev: Reading, cur: Reading, nxt: Reading):
    """Harmony findings belonging to beat i, given the readings either side (None = none)."""
    out = []
    key, n = ctx.key, ctx.n
    if cur is None:
        # a beat no chord explains cannot open or close the exercise (Q79)
        if not ctx.fragment:
            for at, rule, sev in ((0, "TN.OPEN.TONIC", "warning"), (n - 1, "TN.CAD.FINAL", "error"),
                                  (n - 2, "TN.CAD.DOMINANT", "error"), (n - 3, "TN.CAD.APPROACH", "error")):
                if i == at and (rule != "TN.CAD.APPROACH" or n >= 3):
                    out.append((rule, sev, "?"))
        return out
    tonic = TONIC[key.mode]
    # TN.HARM.SIX_FOUR / SIX_FOUR_LEAP / SIX_FOUR_DEGREE (Kennan pp.25-27, Ex.3c)
    if cur.six_four:
        if cur.chord.name in ("ii", "ii°", "iii", "III", "vi", "VI"):
            out.append(("TN.HARM.SIX_FOUR_DEGREE", "error", cur.label))
        cadential = (cur.chord.name == tonic and strong(ctx.strength[i]) and nxt is not None
                     and nxt.chord.name == "V" and nxt.root_pos)
        repetition = same_harmony(prev, cur) or same_harmony(cur, nxt)
        passing = (0 < i < n - 1 and ctx.bass_step(i - 1, i) and ctx.bass_step(i, i + 1)
                   and ctx.bass_dir(i - 1, i) == ctx.bass_dir(i, i + 1))
        embellishing = (0 < i < n - 1 and ctx.lower[i - 1].midi == ctx.lower[i].midi == ctx.lower[i + 1].midi)
        if not (cadential or repetition or passing or embellishing):
            out.append(("TN.HARM.SIX_FOUR", "error", cur.label))
        # the bass of a 6/4 is reached and left by step, except ii-I6/4 and chord repetition
        same_pc = lambda a, b: (ctx.lower[a].midi - ctx.lower[b].midi) % 12 == 0   # octave transfer [I]
        if i > 0 and prev is not None and not ctx.bass_step(i - 1, i) and not same_pc(i - 1, i):
            ok = same_harmony(prev, cur) or (cadential and prev.chord.name in ("ii", "ii°"))
            if not ok:
                out.append(("TN.HARM.SIX_FOUR_LEAP", "error", "approached by leap"))
        if i < n - 1 and nxt is not None and not ctx.bass_step(i, i + 1) and not same_pc(i, i + 1):
            if not same_harmony(cur, nxt):
                out.append(("TN.HARM.SIX_FOUR_LEAP", "error", "left by leap"))
    # TN.HARM.MEDIANT_SIX: iii6 and vi6 only as passing chords over a stepwise bass (p.25 Ex.11c)
    if cur.chord.name in ("iii", "vi", "III", "VI") and cur.bass == "3":
        passing = (0 < i < n - 1 and ctx.bass_step(i - 1, i) and ctx.bass_step(i, i + 1)
                   and ctx.bass_dir(i - 1, i) == ctx.bass_dir(i, i + 1))
        if not passing:
            out.append(("TN.HARM.MEDIANT_SIX", "error", cur.label))
    # TN.HARM.RETROGRESSION: V-IV and ii-I, both in root position (p.25 Ex.11a-b)
    if prev is not None and prev.root_pos and cur.root_pos:
        pair = (prev.chord.name, cur.chord.name)
        if pair in (("V", "IV"), ("V", "iv"), ("ii", "I"), ("ii°", "i"), ("ii", "i")):
            out.append(("TN.HARM.RETROGRESSION", "error", f"{prev.label}-{cur.label}"))
    # TN.HARM.HELD: one harmony carried from a weak beat into a strong beat (p.27 Ex.15; p.37 Ex.3d)
    if prev is not None and strong(ctx.strength[i]) and not strong(ctx.strength[i - 1]) and same_harmony(prev, cur):
        if not (i == n - 1):
            if ctx.lower[i - 1].midi == ctx.lower[i].midi:
                out.append(("TN.HARM.HELD", "warning", f"{prev.label}-{cur.label}, same bass"))
            else:
                out.append(("TN.HARM.HELD", "suggestion", f"{prev.label}-{cur.label}"))
    # TN.LT.RESOLUTION: the leading tone of a dominant harmony rises to the tonic (p.37 Ex.3c)
    if nxt is not None and cur.chord.name in DOMINANTS and nxt.chord.name in (tonic, "vi", "VI"):
        for line in (ctx.lower, ctx.upper):
            p, q = line[i], line[i + 1]
            if key.is_lt(p) and not (key.is_tonic(q) and q.midi - p.midi in (1, 2)):
                # exception: a descending scale 1-7-6 (Kennan p.14, Ex.14a)
                scale_down = (i > 0 and key.is_tonic(line[i - 1]) and 0 < line[i - 1].midi - p.midi <= 2
                              and 0 < p.midi - q.midi <= 2)
                if not scale_down:
                    out.append(("TN.LT.RESOLUTION", "error", f"{p} to {q}"))
    # TN.SEVENTH.RESOLUTION: the seventh of V7 resolves down by step (p.21 Ex.3d; p.31)
    if cur.chord.seventh and nxt is not None and i < n - 1:
        for line in (ctx.lower, ctx.upper):
            p, q = line[i], line[i + 1]
            if cur.chord.role(key, p) == "7":
                iv, d = melodic(p, q)
                if not (d < 0 and iv.size == 2):
                    out.append(("TN.SEVENTH.RESOLUTION", "error", f"{p} to {q}"))
    # TN.VERT.DOUBLED_THIRD (p.24 Ex.9-10)
    if cur.bass == "3" and cur.upper == "3" and not key.is_lt(ctx.lower[i]):
        contrary_steps = (0 < i < n - 1 and not strong(ctx.strength[i])
                          and all(interval(line[i - 1], line[i]).size == 2 and interval(line[i], line[i + 1]).size == 2
                                  for line in (ctx.lower, ctx.upper))
                          and motion(ctx.lower[i - 1], ctx.upper[i - 1], ctx.lower[i], ctx.upper[i]) == "contrary")
        if not contrary_steps:
            out.append(("TN.VERT.DOUBLED_THIRD", "suggestion", cur.label))
    if ctx.fragment:
        return out
    # TN.OPEN.TONIC (Gauldin 18c p.43; Kennan p.13)
    if i == 0:
        ok = cur.chord.name == tonic and cur.bass in ("R", "3")
        if not strong(ctx.strength[0]):
            ok = ok or (cur.chord.name == "V" and cur.bass in ("R", "3"))
        if not ok:
            out.append(("TN.OPEN.TONIC", "warning", cur.label))
    # TN.CAD.* (p.28): ... (I6/4) V I, V in root position
    if i == n - 1 and not (cur.chord.name == tonic and cur.root_pos):
        out.append(("TN.CAD.FINAL", "error", cur.label))
    if i == n - 2 and not (cur.chord.name == "V" and cur.root_pos):
        out.append(("TN.CAD.DOMINANT", "error", cur.label))
    if i == n - 3 and n >= 3:
        pre_ok = {"major": {"I", "I6", "vi", "IV", "ii", "ii6"}, "minor": {"i", "i6", "VI", "iv", "ii°", "ii°6", "ii", "ii6"}}
        if cur.six_four and cur.chord.name == tonic:
            if prev is not None and prev.label not in pre_ok[key.mode] - {"IV", "iv", "vi", "VI"}:
                out.append(("TN.CAD.APPROACH", "error", f"{prev.label} before the cadential 6/4"))
        elif cur.label not in pre_ok[key.mode]:
            out.append(("TN.CAD.APPROACH", "error", cur.label))
    return out


# --------------------------------------------------------------------------
# The search for the best reading (rulebook-tonal.md section 2.3)
# --------------------------------------------------------------------------
def cost(findings):
    return sum(SEV_WEIGHT[s] for _, s, _ in findings)


def best_reading(ctx: Ctx, cands):
    """Viterbi over pairs of readings. cands[i]: list of Reading (may be [None])."""
    n = ctx.n
    # state after beat i: (reading i-1, reading i) -> (cost, path)
    states = {}
    for c in cands[0]:
        states[(None, c)] = ((c.pref + trans_pref(None, c) if c else 0.0), [c])
    for i in range(1, n + 1):
        new = {}
        for (a, b), (cs, path) in states.items():
            for c in (cands[i] if i < n else [None]):
                f = rules_at(ctx, i - 1, a, b, c)
                total = cs + cost(f) + (c.pref + trans_pref(b, c) if c is not None else 0.0)
                k = (b, c)
                if k not in new or total < new[k][0] - 1e-9:
                    new[k] = (total, path + ([c] if i < n else []))
        states = new
    best = min(states.values(), key=lambda v: v[0])
    return best[1]


# --------------------------------------------------------------------------
# Whole analysis
# --------------------------------------------------------------------------
KEEP = {
    "CP1.VERT.UNISON_INTERIOR", "CP1.SPACING.WIDE", "CP1.PERFECT.SIMILAR", "CP1.PERFECT.CONSECUTIVE_CONTRARY",
    "CP1.LEAP.SIMULTANEOUS", "CP1.IMPERFECT.RUN", "MEL.LEAP.RECOVERY", "MEL.LEAP.CONSECUTIVE_SAME_DIR",
    "MEL.LEAP.OUTLINE_NO_TURN", "MEL.LEAP.CONSECUTIVE_STRICT", "MEL.LEAP.RUN", "MEL.OUTLINE.DISSONANT",
    "MEL.OUTLINE.TRITONE", "MEL.STEPWISE.SHARE", "MEL.RANGE.AMBITUS", "MEL.CLIMAX.REPEATED",
    "CP1.MOTION.SIMILAR_SHARE", "CP1.PROPORTION.PERFECT",
}

KENNAN = Params(
    max_parallel_imperfect_run=4,      # "three or four times in succession" (p.37)
    leap_recovery_min_semis=8,         # "after a large leap", "say of a 6th or more" (p.15)
    consecutive_perfect_contrary="error",   # Gauldin 18c pp.46-47 (Q2); Kennan is silent
)


def melodic_interval_rule(iv, d):
    """TN.MEL.INTERVAL (Kennan pp.14-15; Gauldin 18c p.42 item 4). Returns severity or None."""
    s, q = iv.simple, iv.quality
    if iv.size > 8:
        return "error"
    if q in ("A", "AA"):
        return "error"                 # augmented 2nd (p.14), augmented 4th (Gauldin)
    if s == 5 and q == "d":
        return None if d < 0 else "warning"
    if s == 7 and q == "d":
        return None if d < 0 else "warning"   # d7 down "entirely usable" (p.15)
    if s == 7:
        return "warning"               # sevenths: Gauldin 18c p.42; Kennan Ex.26 only in sequence
    if q in ("d", "dd"):
        return "warning"               # diminished 4th, 3rd
    return None


def analyse(key: Key, metre: str, cf_bars, cpt_bars, cf_position, fragment=False, pins=None, params=None):
    params = params or KENNAN
    cf = [p for bar in cf_bars for p in bar]
    cpt = [p for bar in cpt_bars for p in bar]
    n = len(cf)
    strength = beat_strength(metre, cf_bars)
    lower, upper = (cf, cpt) if cf_position == "lower" else (cpt, cf)
    F = []

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    # shared line and motion rules
    shared, _ = fs_analyse(key.tonic, cf, cpt, cf_position, fragment, params)
    for f in shared:
        if f.rule not in KEEP:
            continue
        if f.rule == "CP1.VERT.UNISON_INTERIOR":
            f = replace(f, severity="warning")       # Q7, provisional
        if f.rule == "CP1.PERFECT.SIMILAR" and not f.detail.startswith("parallel"):
            i = f.bars[0] - 1
            up_iv = interval(upper[i], upper[i + 1])
            lo_iv = interval(lower[i], lower[i + 1])
            if interval(lower[i + 1], upper[i + 1]).simple == 8 and up_iv.size == 2 and lo_iv.size > 2:
                continue                              # Kennan p.21 Ex.4d
        F.append(f)

    have = [cf[i] is not None and cpt[i] is not None for i in range(n)]
    complete = all(have) and not fragment
    for i in range(n):
        if not have[i]:
            continue
        lo, hi = lower[i], upper[i]
        iv = interval(lo, hi)
        tritone_v7 = iv.simple in (4, 5) and iv.quality in ("A", "d") and (key.is_lt(lo) or key.is_lt(hi)) and \
            any(key.degree(p) == (3, 0) for p in (lo, hi))
        if classify(iv) == "dissonant" and not tritone_v7:
            add("TN.VERT.DISSONANT", "error", i + 1, iv.name)              # p.37, p.45
        elif key.in_key(lo) and key.in_key(hi) and not readings(key, lo, hi):
            # Q79 (project owner, 2026-12-10): consonant, diatonic, yet no chord of the key
            add("TN.HARM.NO_CHORD", "warning", i + 1, f"{lo}-{hi}")
        if iv.simple == 8 or iv.size == 1:
            if key.is_lt(lo):
                add("TN.VERT.DOUBLED_LT", "error", i + 1)                  # p.24, p.37, Ex.3e
            elif 0 < i < n - 1 and key.degree(lo)[0] not in (0, 4):
                ok = (not strong(strength[i]) and have[i - 1] and have[i + 1]
                      and motion(lower[i - 1], upper[i - 1], lo, hi) == "contrary"
                      and motion(lo, hi, lower[i + 1], upper[i + 1]) == "contrary"
                      and interval(lower[i - 1], lo).size == 2 and interval(lo, lower[i + 1]).size == 2
                      and interval(upper[i - 1], hi).size == 2 and interval(hi, upper[i + 1]).size == 2)
                if not ok:
                    add("TN.VERT.OCTAVE", "warning", i + 1, str(lo))      # p.37
        if iv.simple == 5 and iv.quality == "P":
            around = [ivx for ivx in ((interval(lower[j], upper[j]) if 0 <= j < n and have[j] else None) for j in (i - 1, i + 1))]
            if any(a is not None and classify(a) != "imperfect" for a in around):
                add("TN.VERT.FIFTH", "suggestion", i + 1)                  # p.37, Ex.3a-b
        if i + 1 < n and have[i + 1]:
            nx = interval(lower[i + 1], upper[i + 1])
            if iv.simple == 5 and iv.quality == "d" and nx.simple == 5 and nx.quality == "P":
                add("TN.PERFECT.DIM_TO_PERFECT", "error", i + 1)           # p.21 Ex.3c
        # crossing (p.38: "for the time being, the voices should not cross")
        if lo.midi > hi.midi:
            add("TN.CROSSING", "error", i + 1)

    # the counterpoint as a line
    notes = [(i, p) for i, p in enumerate(cpt) if p is not None]
    for (i, p), (j, q) in zip(notes, notes[1:]):
        if j != i + 1:
            continue
        if p.midi == q.midi:
            add("TN.MEL.REPEAT", "error", i + 1)                           # p.38 direction 1
            continue
        iv, d = melodic(p, q)
        sev = melodic_interval_rule(iv, d)
        if sev:
            add("TN.MEL.INTERVAL", sev, i + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor":
            dg, diff = key.degree(p)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {p} falls")      # p.14
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {p} rises")
    for i, p in notes:
        if not key.in_key(p):
            add("TN.KEY.CHROMATIC", "error", i + 1, str(p))               # Workbook: diatonic

    # the harmony layer
    analysis = [None] * n
    if all(have):
        ctx = Ctx(key, lower, upper, strength, n, fragment)
        cands = []
        for i in range(n):
            rs = readings(key, lower[i], upper[i])
            pin = pins[i] if pins else None
            if pin:
                name, fig = parse_label(pin)
                keep = [r for r in rs if r.chord.name == name and (fig is None or FIG[r.chord.seventh][r.bass] == fig)]
                if keep:
                    rs = keep
                else:
                    add("TN.HARM.PIN", "error", i + 1, f"{pin} does not fit {lower[i]}-{upper[i]}")
            cands.append(rs or [None])
        path = best_reading(ctx, cands)
        analysis = path
        for i in range(n):
            prev = path[i - 1] if i > 0 else None
            nxt = path[i + 1] if i < n - 1 else None
            for rule, sev, detail in rules_at(ctx, i, prev, path[i], nxt):
                add(rule, sev, i + 1, detail)
    return F, [r.label if r else "?" for r in analysis] if all(have) else None


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def parse_bars(s):
    return [[None if x in ("_", "?") else P(x) for x in bar.split()] for bar in s.split("|")]


def parse_pins(s):
    if not s:
        return None
    return [None if x in ("_", "?") else x for bar in s.split("|") for x in bar.split()]


def params_for(fx):
    prm = fx.get("params", {})
    return replace(KENNAN, **{k: (tuple(v) if isinstance(v, list) else v) for k, v in prm.items()})


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], parse_bars(fx["cf"]), parse_bars(fx["cpt"]),
                                  fx["cfPosition"], fx.get("fragment", False), parse_pins(fx.get("harmony")), params_for(fx))
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["beat"]) for e in fx.get("expect", [])}
        ok = got == exp
        want_analysis = fx.get("analysis")
        if want_analysis:
            ok = ok and analysis == want_analysis.replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if want_analysis and analysis != want_analysis.replace("|", " ").split():
                print("    analysis:  ", " ".join(analysis or []), "expected", want_analysis)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def search(key, metre, cf_bars, cf_position, lo, hi, limit=200):
    """Enumerate counterpoints with no error or warning (for writing fixtures)."""
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    lo_m, hi_m = P(lo).midi, P(hi).midi
    pool = []
    for octave in range(1, 7):
        for step in STEPS:
            for acc in ("", "#", "b"):
                p = P(f"{step}{acc}{octave}")
                if lo_m <= p.midi <= hi_m and key.in_key(p):
                    pool.append(p)
    found = []
    sizes = [len(b) for b in cf_bars]

    def regroup(line):
        out, k = [], 0
        for s in sizes:
            out.append(line[k:k + s])
            k += s
        return out

    def rec(line):
        if len(found) >= limit:
            return
        if len(line) == n:
            F, an = analyse(key, metre, cf_bars, regroup(line), cf_position)
            if not any(f.severity in ("error", "warning") for f in F):
                found.append((line[:], an))
            return
        for p in pool:
            trial = line + [p] + [None] * (n - len(line) - 1)
            F, _ = analyse(key, metre, cf_bars, regroup(trial), cf_position, fragment=True)
            if any(f.severity == "error" and f.bars[0] <= len(line) + 1 for f in F):
                continue
            rec(line + [p])

    rec([])
    return found


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--analyse":
        k, metre, pos, cf, cpt = a[1:6]
        F, an = analyse(parse_key(k), metre, parse_bars(cf), parse_bars(cpt), pos)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--search":
        k, metre, pos, cf, lo, hi = a[1:7]
        limit = int(a[7]) if len(a) > 7 else 20
        for line, an in search(parse_key(k), metre, parse_bars(cf), pos, lo, hi, limit):
            print(" ".join(str(p) for p in line), "|", " ".join(an))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-first.json") else 0)
