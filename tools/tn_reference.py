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
    target: str = None        # applied chords (chromatic exercises): the chord it leads to, e.g. "V" in V/V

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

# --------------------------------------------------------------------------
# T.CHROMATIC  altered chords for the chromatic exercises (Kennan ch.5, pp.50-59;
# docs/rulebook-tonal-chromatic.md). Used only when an exercise is marked chromatic.
# --------------------------------------------------------------------------
def _diff(mode, degree, pc):
    scale = MAJOR if mode == "major" else MINOR
    d = (pc - scale[degree % 7]) % 12
    return d - 12 if d > 6 else d


def _built(mode, name, members, pref, target=None):
    """members: ((role, degree, pc above the tonic), ...)"""
    mem = tuple((r, d % 7, _diff(mode, d, pc % 12)) for r, d, pc in members)
    return Chord(name, members[0][1] % 7, mem, pref, target)


# targets of applied chords: (name, root degree, root pc above the tonic); only major and minor triads
APPLIED_TARGETS = {
    "major": [("ii", 1, 2), ("iii", 2, 4), ("IV", 3, 5), ("V", 4, 7), ("vi", 5, 9)],
    "minor": [("III", 2, 3), ("iv", 3, 5), ("V", 4, 7), ("VI", 5, 8), ("VII", 6, 10)],
}


def chromatic_chords(mode):
    out = []
    for tname, t, tpc in APPLIED_TARGETS[mode]:
        dom = [("R", t + 4, tpc + 7), ("3", t + 6, tpc + 11), ("5", t + 1, tpc + 2)]
        out.append(_built(mode, f"V/{tname}", dom, 0.6, tname))                         # p.52
        out.append(_built(mode, f"V/{tname}", dom + [("7", t + 3, tpc + 5)], 0.8, tname))   # p.52 Ex.4
        lt = [("R", t + 6, tpc + 11), ("3", t + 1, tpc + 2), ("5", t + 3, tpc + 5)]
        out.append(_built(mode, f"vii°/{tname}", lt, 1.5, tname))
        minor_target = tname[0].islower()
        out.append(_built(mode, f"vii°/{tname}", lt + [("7", t + 5, tpc + 8)], 1.5 if minor_target else 1.8, tname))
        if not minor_target:                                                            # p.52 Ex.5
            out.append(_built(mode, f"viiø/{tname}", lt + [("7", t + 5, tpc + 9)], 1.5, tname))
    # the Neapolitan (p.53, Ex.5; p.58), mostly in first inversion
    out.append(_built(mode, "N", [("R", 1, 1), ("3", 3, 5), ("5", 5, 8)], 1.0))
    if mode == "minor":
        # the subtonic triad of the natural minor, the dominant of III (Kennan's VII, Ex.13)
        out.append(_built(mode, "VII", [("R", 6, 10), ("3", 1, 2), ("5", 3, 5)], 1.5))
    return out


CHROMATIC_VOCAB = {m: chromatic_chords(m) for m in ("major", "minor")}


def is_applied(ch):
    return ch.target is not None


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
        fig = FIG[self.chord.seventh][self.bass]
        if self.chord.target:
            base, tgt = self.chord.name.split("/")
            return f"{base}{fig}/{tgt}"
        return self.chord.name + fig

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


def readings(key: Key, lo: Pitch, hi: Pitch, prev_family=None, chromatic=False):
    """All implied chords for one vertical (rulebook-tonal.md T.READING).

    chromatic: also the altered chords (rulebook-tonal-chromatic.md C.READING); they are tried
    only when a note is outside the key or no diatonic chord holds the two notes, since an altered
    chord made of diatonic notes "would merely have sounded like" the diatonic one (Kennan p.52)."""
    out = _readings(key, lo, hi, VOCAB[key.mode])
    if chromatic and (not out or not (key.in_key(lo) and key.in_key(hi))):
        out += _readings(key, lo, hi, CHROMATIC_VOCAB[key.mode])
    return out


def _readings(key, lo, hi, vocab):
    out = []
    iv = interval(lo, hi)
    if classify(iv) == "dissonant" and not (iv.simple in (4, 5) and iv.quality in ("A", "d")):
        return out                     # no essential reading: TN.VERT.DISSONANT reports it
    for ch in vocab:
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
        if ch.name == "N" and rb == "5":
            continue                   # the Neapolitan in first inversion or root position only (p.53, p.59)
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
    """A pinned numeral: 'V6' -> ('V', '6'); 'ii' -> ('ii', None) matches any position;
    'V65/V' -> ('V/V', '65')."""
    if "/" in s:
        head, tgt = s.split("/", 1)
        name, fig = parse_label(head)
        return (f"{name}/{tgt}" if name else None), fig
    for name in sorted({c.name for m in list(VOCAB.values()) + list(CHROMATIC_VOCAB.values()) for c in m
                        if "/" not in c.name}, key=len, reverse=True):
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


def bar_positions(metre: str, bars):
    """Per note: its beat within the bar, from 0 (an anacrusis counts back from the bar line),
    and the beats per bar. For the triple-metre harmonic rhythm (rulebook-tonal-harmonic-rhythm.md)."""
    beats = int(metre.split("/")[0]) if metre not in ("C",) else 4
    out = []
    for b, notes in enumerate(bars):
        offset = beats - len(notes) if b == 0 and len(notes) < beats else 0
        out += [k + offset for k in range(len(notes))]
    return out, beats


# --------------------------------------------------------------------------
# Harmony rules (evaluated inside the search)
# --------------------------------------------------------------------------
class Ctx:
    def __init__(self, key, lower, upper, strength, n, fragment, chromatic=False, pos=None, beats=None,
                 cadences=frozenset()):
        """pos, beats: each unit's beat in the bar and the beats per bar (None: the triple-metre
        rules are not applied). cadences: indices of the units that end an interior phrase."""
        self.key, self.lower, self.upper, self.strength, self.n, self.fragment = key, lower, upper, strength, n, fragment
        self.chromatic = chromatic
        self.pos, self.beats, self.cadences = pos, beats, cadences

    def bass_step(self, i, j):
        a, b = self.lower[i], self.lower[j]
        iv = interval(a, b)
        return iv.size == 2

    def bass_dir(self, i, j):
        return (self.lower[j].midi > self.lower[i].midi) - (self.lower[j].midi < self.lower[i].midi)


def same_harmony(a: Reading, b: Reading):
    return a is not None and b is not None and a.chord.name == b.chord.name


HELD_SIDE = ", bass held on one side"


def rules_at(ctx: Ctx, i, prev: Reading, cur: Reading, nxt: Reading):
    """Harmony findings belonging to beat i, given the readings either side (None = none)."""
    out = []
    key, n = ctx.key, ctx.n
    if cur is None:
        if i in ctx.cadences and i < n - 1:
            out.append(("TN.CAD.INTERIOR", "warning", "?"))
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
        cadential = (cur.chord.name == tonic and (strong(ctx.strength[i]) or second_of_three(ctx, i))
                     and nxt is not None and nxt.chord.name == "V" and nxt.root_pos)
        repetition = same_harmony(prev, cur) or same_harmony(cur, nxt)
        passing = (0 < i < n - 1 and ctx.bass_step(i - 1, i) and ctx.bass_step(i, i + 1)
                   and ctx.bass_dir(i - 1, i) == ctx.bass_dir(i, i + 1))
        embellishing = (0 < i < n - 1 and ctx.lower[i - 1].midi == ctx.lower[i].midi == ctx.lower[i + 1].midi)
        if not (cadential or repetition or passing or embellishing):
            # Bach practice allows a bass held on one side (bach_reference.py); the detail says so
            held = any(0 <= j < n and (ctx.lower[j].midi - ctx.lower[i].midi) % 12 == 0 for j in (i - 1, i + 1))
            out.append(("TN.HARM.SIX_FOUR", "error", cur.label + (HELD_SIDE if held else "")))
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
    # TN.HARM.SHORT_LONG: in triple metre, a harmony that enters on beat 2 and holds through beat 3
    # (p.28: "generally avoided because of the unnatural agogic accent it tends to give the second
    # beat"); reported on beat 2. Corroboration by repetition is applied to the whole exercise
    # (corroborate_short_long), since it needs the neighbouring bars.
    if (ctx.beats == 3 and ctx.pos is not None and prev is not None and nxt is not None and i + 1 < n
            and ctx.pos[i] == 1 and ctx.pos[i + 1] == 2 and ctx.pos[i - 1] == 0
            and same_harmony(cur, nxt) and not same_harmony(prev, cur)):
        out.append(("TN.HARM.SHORT_LONG", "suggestion", f"{cur.label} on beats 2-3"))
    # TN.CAD.INTERIOR: a phrase that ends inside the exercise ends on a cadence (pp.28-29, Ex.16-17)
    if i in ctx.cadences and i < n - 1:
        kind = cadence_kind(key, prev, cur)
        if kind is None:
            out.append(("TN.CAD.INTERIOR", "warning",
                        f"{prev.label if prev else '?'}-{cur.label}: not V-I, V-vi or a half cadence on V"))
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
    # applied chords (rulebook-tonal-chromatic.md C.APPLIED; Kennan pp.52, 56-58)
    if cur.chord.target is not None:
        out += applied_rules(key, cur, nxt, [(ctx.lower[i], ctx.lower[i + 1] if i < n - 1 else None),
                                              (ctx.upper[i], ctx.upper[i + 1] if i < n - 1 else None)])
        if cur.chord.role(key, ctx.lower[i]) == cur.chord.role(key, ctx.upper[i]) == leading_role(cur.chord):
            out.append(("TN.VERT.DOUBLED_LT", "error", f"leading tone of {cur.label}"))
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
        if ctx.chromatic and (cur.chord.target == "V" or cur.chord.name == "N" or
                              (cur.chord.name == "V" and nxt is not None and nxt.chord.name == "V")):
            pass                       # V/V, vii°7/V, N6, or V held over two beats (Ex.15a)
        elif cur.six_four and cur.chord.name == tonic:
            chrom_ok = ctx.chromatic and prev is not None and (prev.chord.name == "N" or prev.chord.target == "V")
            if prev is not None and prev.label not in pre_ok[key.mode] - {"IV", "iv", "vi", "VI"} and not chrom_ok:
                out.append(("TN.CAD.APPROACH", "error", f"{prev.label} before the cadential 6/4"))
        elif cur.label not in pre_ok[key.mode]:
            out.append(("TN.CAD.APPROACH", "error", cur.label))
    return out


def second_of_three(ctx, i):
    """Beat 2 of a triple-metre bar: the cadential 6/4 may fall there (p.28)."""
    return ctx.beats == 3 and ctx.pos is not None and ctx.pos[i] == 1


def cadence_kind(key, prev, cur):
    """The cadence that prev-cur makes at the end of an interior phrase, or None (pp.28-29):
    authentic (V or V7 in root position, then I in root position), deceptive (V then vi), or
    half (ending on V in root position)."""
    if cur is None:
        return None
    tonic = TONIC[key.mode]
    v_before = prev is not None and prev.chord.name == "V" and prev.root_pos
    if v_before and cur.chord.name == tonic and cur.root_pos:
        return "authentic"
    if v_before and cur.chord.name in ("vi", "VI") and cur.chord.target is None:
        return "deceptive"
    if cur.chord.name == "V" and cur.root_pos and not cur.chord.seventh:
        return "half"
    return None


def corroborate_short_long(F, beats):
    """Kennan p.28: the short-long pattern "can be made to sound quite acceptable by being
    corroborated through repetition". A TN.HARM.SHORT_LONG with another in the bar before or
    after is dropped, with that one."""
    at = {f.bars[0] for f in F if f.rule == "TN.HARM.SHORT_LONG"}
    keep = {b for b in at if (b - beats) not in at and (b + beats) not in at}
    return [f for f in F if f.rule != "TN.HARM.SHORT_LONG" or f.bars[0] in keep]


def horn_fifth(key, lo1, hi1, lo2, hi2):
    """Kennan p.32 Ex.20, the horn fifth: the upper voice falls by step from the third scale degree
    to the second while the lower falls a fourth (or rises a fifth) from the tonic to the dominant,
    a third (or tenth) moving to a fifth."""
    return (key.degree(hi1)[0] == 2 and key.degree(hi2)[0] == 1 and hi2.midi < hi1.midi
            and interval(hi1, hi2).size == 2 and key.is_tonic(lo1) and key.degree(lo2) == (4, 0)
            and lo1.midi - lo2.midi in (5, -7) and interval(lo2, hi2).simple == 5
            and interval(lo1, hi1).simple == 3)


def leading_role(ch):
    """The role of the applied chord's leading tone (the note a semitone below the target's root)."""
    return "R" if ch.name.startswith("vii") else "3"


def applied_rules(key, cur, nxt, moves):
    """C.APPLIED: an applied chord goes to its target; its leading tone rises a semitone.

    moves: (note on this beat, next note) per voice that sounds a chord tone of cur."""
    out = []
    if nxt is None or nxt.chord.name == cur.chord.name:
        return out                     # resolved later, when the harmony changes (Ex.15b V6/iii V7/iii)
    to_target = nxt.chord.name == cur.chord.target or (
        nxt.chord.target == cur.chord.target) or (
        cur.chord.target == "V" and nxt.six_four and nxt.chord.name == TONIC[key.mode])
    if not to_target:
        out.append(("TN.CHROM.TARGET", "warning", f"{cur.label} to {nxt.label}"))
    if nxt.chord.target == cur.chord.target and nxt.chord.target is not None:
        return out                     # V/V to vii°7/V: the same function, resolved later
    lt = leading_role(cur.chord)
    for p, q in moves:
        if p is None or q is None or cur.chord.role(key, p) != lt:
            continue
        iv, d = melodic(p, q)
        if not (d > 0 and iv.simple == 2 and iv.quality == "m"):
            out.append(("TN.CHROM.RESOLUTION", "error", f"{p} to {q}"))
    return out


def chromatic_semitone(p: Pitch, q: Pitch) -> bool:
    """C to C#: the same letter, a semitone apart (an augmented unison)."""
    return p.step == q.step and abs(p.midi - q.midi) == 1


def cross_relations(key, voices):
    """C.CROSS (Kennan p.55 Ex.9, p.56 Ex.10): a note's chromatic alteration in another voice.

    voices: per voice, a time-ordered list of (onset, beat, pitch). Returns [(beat, detail)]."""
    out = []
    for vb, B in enumerate(voices):
        for kb, (tb, ib, b) in enumerate(B):
            prev_b = B[kb - 1][2] if kb > 0 else None
            for va, A in enumerate(voices):
                if va == vb:
                    continue
                for ta, ia, a in A:
                    if ta >= tb or ia < ib - 1 or a.step != b.step or a.midi % 12 == b.midi % 12:
                        continue
                    if key.mode == "minor" and key.in_key(a) and key.in_key(b):
                        continue       # ascending and descending melodic minor (Ex.10)
                    if prev_b is not None and prev_b.midi % 12 == a.midi % 12:
                        continue       # the voice that has just had the tone alters it (Ex.9a, e)
                    if any(ta < tx <= tb and x.midi % 12 == b.midi % 12 for tx, _, x in A):
                        continue       # the other voice made the change itself first
                    out.append((ib, f"{a} / {b}"))
    seen, res = set(), []
    for ib, d in out:
        if ib not in seen:
            seen.add(ib)
            res.append((ib, d))
    return res


def respellings(p: Pitch):
    """The enharmonic spellings of p a letter away (C# -> Db), for TN.CHROM.SPELLING."""
    from fs_reference import STEP_SEMITONES
    out = []
    for dstep in (-1, 1):
        k = STEPS.index(p.step) + dstep
        octave = p.octave + (k // 7)
        step = STEPS[k % 7]
        alter = p.midi - (12 * (octave + 1) + STEP_SEMITONES[k % 7])
        if -2 <= alter <= 2:
            out.append(Pitch(step, alter, octave))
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
    lower_ambitus_error_semis=21,      # his bass spans more: Ex.15a p.59 (Q153, project owner 2026-12-11)
)


def melodic_interval_rule(iv, d, chromatic=False):
    """TN.MEL.INTERVAL (Kennan pp.14-15; Gauldin 18c p.42 item 4). Returns severity or None."""
    s, q = iv.simple, iv.quality
    if chromatic and iv.size == 1 and q == "A":
        return None                    # the chromatic semitone, C to C# (p.55 Ex.7, Ex.9a)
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


def vertical_findings(key, i, lower, upper, have, strength, n, chromatic=False):
    """The findings of beat i that depend on its vertical and the key (not on the reading).
    Returns [(rule, severity, beat, detail)]; empty where the beat has no two notes."""
    out = []

    def add(rule, sev, beat, detail=""):
        out.append((rule, sev, beat, detail))

    if not have[i]:
        return out
    lo, hi = lower[i], upper[i]
    iv = interval(lo, hi)
    tritone_v7 = iv.simple in (4, 5) and iv.quality in ("A", "d") and (key.is_lt(lo) or key.is_lt(hi)) and \
        any(key.degree(p) == (3, 0) for p in (lo, hi))
    if chromatic and not tritone_v7 and iv.simple in (4, 5) and iv.quality in ("A", "d"):
        tritone_v7 = bool(readings(key, lo, hi, chromatic=True))   # 3-7 of an applied V7 (p.57)
    fixes = []
    if chromatic and not (key.in_key(lo) and key.in_key(hi)) and not readings(key, lo, hi, chromatic=True):
        fixes = [f"{x}" for p0 in (lo, hi) if not key.in_key(p0) for x in respellings(p0)
                 if readings(key, *((x, hi) if p0 is lo else (lo, x)), chromatic=True)]
    if fixes:
        add("TN.CHROM.SPELLING", "error", i + 1, f"spell as {fixes[0]}")          # p.55
    elif classify(iv) == "dissonant" and not tritone_v7:
        add("TN.VERT.DISSONANT", "error", i + 1, iv.name)              # p.37, p.45
    elif chromatic and not (key.in_key(lo) and key.in_key(hi)) and not readings(key, lo, hi, chromatic=True):
        add("TN.CHROM.UNEXPLAINED", "error", i + 1, f"{lo}-{hi}")              # p.56
    elif key.in_key(lo) and key.in_key(hi) and not readings(key, lo, hi, chromatic=chromatic):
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
    return out


def analyse(key: Key, metre: str, cf_bars, cpt_bars, cf_position, fragment=False, pins=None, params=None,
            chromatic=False, harmony=True, phrases=None, p4=False, horn_fifths=None):
    """chromatic: a chromatic exercise (Kennan ch.5; rulebook-tonal-chromatic.md).
    harmony: False skips the harmony layer (tnm_reference reads modulating exercises itself).
    phrases: 1-based beats that end an interior phrase (TN.CAD.INTERIOR).
    p4: the harmonic-rhythm rules of rulebook-tonal-harmonic-rhythm.md (TN.HARM.SHORT_LONG, the
    cadential 6/4 on beat 2 of a triple bar, the horn fifth). The app reads them in the 1:1 and
    florid stages, and the fixture runner turns them on unless a fixture sets "p4": false; the
    default here stays off for the checkers built on this one (divided, freer rhythm, three
    voices, modulation), which do not carry them.
    horn_fifths: the horn fifth (p.32 Ex.20) is not similar motion into a fifth (a named setting;
    None: on with p4)."""
    if horn_fifths is None:
        horn_fifths = p4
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
            if horn_fifths and horn_fifth(key, lower[i], upper[i], lower[i + 1], upper[i + 1]):
                continue                              # Kennan p.32 Ex.20
        F.append(f)

    have = [cf[i] is not None and cpt[i] is not None for i in range(n)]
    complete = all(have) and not fragment
    for i in range(n):
        for rule, sev, beat, detail in vertical_findings(key, i, lower, upper, have, strength, n, chromatic):
            add(rule, sev, beat, detail)

    # the counterpoint as a line
    notes = [(i, p) for i, p in enumerate(cpt) if p is not None]
    for (i, p), (j, q) in zip(notes, notes[1:]):
        if j != i + 1:
            continue
        if p.midi == q.midi:
            add("TN.MEL.REPEAT", "error", i + 1)                           # p.38 direction 1
            continue
        iv, d = melodic(p, q)
        sev = melodic_interval_rule(iv, d, chromatic)
        if sev:
            add("TN.MEL.INTERVAL", sev, i + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor" and not (chromatic and chromatic_semitone(p, q)):
            dg, diff = key.degree(p)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {p} falls")      # p.14
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {p} rises")
    for i, p in notes:
        if not key.in_key(p) and not chromatic:
            add("TN.KEY.CHROMATIC", "error", i + 1, str(p))               # Workbook: diatonic
    if chromatic:
        voices = [[(i, i, p) for i, p in enumerate(line) if p is not None] for line in (lower, upper)]
        for beat, detail in cross_relations(key, voices):
            add("TN.CROSS_RELATION", "error", beat + 1, detail)             # p.55 Ex.9

    # the harmony layer
    analysis = [None] * n
    if all(have) and harmony:
        pos, beats = bar_positions(metre, cf_bars) if p4 else (None, None)
        ctx = Ctx(key, lower, upper, strength, n, fragment, chromatic, pos, beats,
                  frozenset(b - 1 for b in (phrases or ())))
        cands = []
        for i in range(n):
            rs = readings(key, lower[i], upper[i], chromatic=chromatic)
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
        if chromatic:
            # the raised or natural sixth or seventh as a member of an altered chord follows that chord
            F[:] = [f for f in F if not (f.rule == "TN.MINOR.SIX_SEVEN" and path[f.bars[0] - 1] is not None
                                         and path[f.bars[0] - 1].chord not in VOCAB[key.mode])]
        for i in range(n):
            prev = path[i - 1] if i > 0 else None
            nxt = path[i + 1] if i < n - 1 else None
            for rule, sev, detail in rules_at(ctx, i, prev, path[i], nxt):
                add(rule, sev, i + 1, detail)
        if p4:
            F[:] = corroborate_short_long(F, beats)
    return F, [r.label if r else "?" for r in analysis] if all(have) and harmony else None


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
                                  fx["cfPosition"], fx.get("fragment", False), parse_pins(fx.get("harmony")), params_for(fx),
                                  fx.get("chromatic", False), phrases=fx.get("phrases"), p4=fx.get("p4", True),
                                  horn_fifths=fx.get("hornFifths"))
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


def search(key, metre, cf_bars, cf_position, lo, hi, limit=200, chromatic=False):
    """Enumerate counterpoints with no error or warning (for writing fixtures)."""
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    lo_m, hi_m = P(lo).midi, P(hi).midi
    pool = []
    for octave in range(1, 7):
        for step in STEPS:
            for acc in ("", "#", "b"):
                p = P(f"{step}{acc}{octave}")
                if lo_m <= p.midi <= hi_m and (key.in_key(p) or chromatic):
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
            F, an = analyse(key, metre, cf_bars, regroup(line), cf_position, chromatic=chromatic)
            if not any(f.severity in ("error", "warning") for f in F):
                found.append((line[:], an))
            return
        for p in pool:
            trial = line + [p] + [None] * (n - len(line) - 1)
            F, _ = analyse(key, metre, cf_bars, regroup(trial), cf_position, fragment=True, chromatic=chromatic)
            if any(f.severity == "error" and f.bars[0] <= len(line) + 1 for f in F):
                continue
            rec(line + [p])

    rec([])
    return found


if __name__ == "__main__":
    a = sys.argv[1:]
    chrom = "--chromatic" in a
    a = [x for x in a if x != "--chromatic"]
    if a and a[0] == "--analyse":
        k, metre, pos, cf, cpt = a[1:6]
        F, an = analyse(parse_key(k), metre, parse_bars(cf), parse_bars(cpt), pos, chromatic=chrom)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--search":
        k, metre, pos, cf, lo, hi = a[1:7]
        limit = int(a[7]) if len(a) > 7 else 20
        for line, an in search(parse_key(k), metre, parse_bars(cf), pos, lo, hi, limit, chrom):
            print(" ".join(str(p) for p in line), "|", " ".join(an))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-first.json") else 0)
