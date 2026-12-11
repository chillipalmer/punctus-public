#!/usr/bin/env python3
"""
Punctus first-species reference checker (research aid, Phase 0).

This is NOT the application engine. It is a small, dependency-free executable
version of docs/counterpoint-rulebook.md, used to prove that every fixture in
fixtures/first-species.json produces exactly the findings the rulebook says it
should. The TypeScript engine (Phase 2) must reproduce these results; the JSON
fixtures are the shared contract.

Usage:
    python3 -I tools/fs_reference.py fixtures/first-species.json      # verify all fixtures
    python3 -I tools/fs_reference.py fixtures/cantus.json             # verify the cantus fixtures
    python3 -I tools/fs_reference.py --analyse D D4,F4,... A4,D5,... above
    python3 -I tools/fs_reference.py --search D D4,F4,... above C4 G5   # enumerate clean solutions

Rule IDs, parameters and severities mirror the rulebook. Profile: "strict-fux-2v".
"""
import json
import sys
from dataclasses import dataclass, field

# --------------------------------------------------------------------------
# T.PITCH  spelled pitch
# --------------------------------------------------------------------------
STEPS = "CDEFGAB"
STEP_SEMITONES = [0, 2, 4, 5, 7, 9, 11]


@dataclass(frozen=True)
class Pitch:
    step: str      # C..B
    alter: int     # -2..+2
    octave: int    # scientific pitch notation, C4 = middle C

    @property
    def dia(self) -> int:          # diatonic index
        return self.octave * 7 + STEPS.index(self.step)

    @property
    def midi(self) -> int:         # chromatic index (MIDI number)
        return 12 * (self.octave + 1) + STEP_SEMITONES[STEPS.index(self.step)] + self.alter

    def __str__(self):
        acc = {-2: "bb", -1: "b", 0: "", 1: "#", 2: "##"}[self.alter]
        return f"{self.step}{acc}{self.octave}"


def P(s: str) -> Pitch:
    step = s[0].upper()
    rest = s[1:]
    alter = 0
    while rest and rest[0] in "#b":
        alter += 1 if rest[0] == "#" else -1
        rest = rest[1:]
    return Pitch(step, alter, int(rest))


# --------------------------------------------------------------------------
# T.INTERVAL  spelled interval between two pitches (order-independent)
# --------------------------------------------------------------------------
REF = {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12}
PERFECT_FAMILY = {1, 4, 5, 8}


@dataclass(frozen=True)
class Interval:
    size: int        # generic size, 1 = unison, 8 = octave, 10 = tenth ...
    semis: int       # chromatic size in semitones (>= 0 for supported spellings)
    simple: int      # 1..8 ; octaves and compound octaves reduce to 8, only a true unison is 1
    quality: str     # P M m A d AA dd

    @property
    def name(self):
        return f"{self.quality}{self.size}"


def interval(a: Pitch, b: Pitch) -> Interval:
    lo, hi = sorted([a, b], key=lambda p: (p.dia, p.midi))
    size = hi.dia - lo.dia + 1
    semis = hi.midi - lo.midi
    simple = 1 if size == 1 else ((size - 2) % 7) + 2
    octs = (size - simple) // 7
    d = (semis - 12 * octs) - REF[simple]
    if simple in PERFECT_FAMILY:
        q = {0: "P", 1: "A", -1: "d", 2: "AA", -2: "dd"}.get(d, "?")
    else:
        q = {0: "M", -1: "m", 1: "A", -2: "d", 2: "AA", -3: "dd"}.get(d, "?")
    return Interval(size, semis, simple, q)


def melodic(a: Pitch, b: Pitch):
    """Melodic interval plus signed direction (+1 up, -1 down, 0 same pitch)."""
    iv = interval(a, b)
    direction = (b.midi > a.midi) - (b.midi < a.midi)
    if direction == 0 and a.dia != b.dia:
        direction = (b.dia > a.dia) - (b.dia < a.dia)
    return iv, direction


# T.CONSONANCE (two voices, strict): P1 P5 P8 (+compounds) perfect; m3 M3 m6 M6 (+compounds) imperfect
def classify(iv: Interval) -> str:
    if iv.quality == "P" and iv.simple in (1, 5, 8):
        return "perfect"
    if iv.quality in ("M", "m") and iv.simple in (3, 6):
        return "imperfect"
    return "dissonant"


def classify_over(iv: Interval, a: Pitch, b: Pitch, floor: Pitch = None, floor_tritone: bool = False) -> str:
    """classify() for two voices of three (rulebook-three-voice-species.md section 3): when a third voice
    sounds below both, the fourth between them is consonant (Fux p.71 reckons from the bass), and so is
    the tritone where the profile allows it there (T3.VERT.UPPER_TRITONE)."""
    if floor is not None and floor.midi < min(a.midi, b.midi):
        if iv.simple == 4 and iv.quality == "P":
            return "imperfect"
        if floor_tritone and iv.simple in (4, 5) and iv.quality in ("A", "d") and iv.semis % 12 == 6:
            return "imperfect"
        # four voices (rulebook-four-voice.md section 4.1): "the nature of the intervals ... is to be
        # determined by reckoning from the bass regardless of what may occur between the inner voices"
        # (Fux p.112), so every fourth above the floor counts, the diminished one included (Fig.183 bar 1)
        if floor_tritone == "any-fourth" and iv.simple == 4:
            return "imperfect"
    return classify(iv)


def perfect_class(iv: Interval):
    """'1' for a true unison, '8' for octaves and compound octaves, '5' for fifths and compounds."""
    if classify(iv) != "perfect":
        return None
    return {1: "1", 8: "8", 5: "5"}[iv.simple]


# T.MOTION between successive verticals, using voice identity (not registral order)
def motion(l1: Pitch, u1: Pitch, l2: Pitch, u2: Pitch) -> str:
    dl = (l2.midi > l1.midi) - (l2.midi < l1.midi)
    du = (u2.midi > u1.midi) - (u2.midi < u1.midi)
    if dl == 0 and du == 0:
        return "static"
    if dl == 0 or du == 0:
        return "oblique"
    if dl != du:
        return "contrary"
    if interval(l1, u1).size == interval(l2, u2).size:
        return "parallel"
    return "similar"


# --------------------------------------------------------------------------
# Modes (untransposed, Fux p.33: finals D E F G A C)
# --------------------------------------------------------------------------
CADENTIAL_RAISE = {"D": "C", "G": "F", "A": "G"}   # degree 7 raised at the cadence (Mann n.2, p.28)


@dataclass
class Finding:
    rule: str
    severity: str           # error | warning | suggestion | info
    bars: tuple             # 1-based bar numbers (range)
    detail: str = ""

    def key(self):
        return (self.rule, self.bars[0])


@dataclass
class Params:
    max_parallel_imperfect_run: int = 3        # CP1.IMPERFECT.RUN  (Mann n.2 p.21; Kennan p.37)
    leap_recovery_min_semis: int = 6           # MEL.LEAP.RECOVERY warns for leaps larger than P4
    ambitus_warn_semis: int = 16               # MEL.RANGE.AMBITUS > M10 -> warning
    ambitus_error_semis: int = 19              # > P12 -> error
    lower_ambitus_error_semis: int = 0         # a counterpoint below: error above this, if wider (Q153)
    spacing_warn_semis: int = 24               # CP1.SPACING.WIDE beyond two octaves (Kennan p.38)
    spacing_suggest_semis: int = 16            # CP1.SPACING.SUSTAINED: beyond a M10 (Jeppesen p.112; S&S p.19)
    spacing_suggest_notes: int = 2             # ...for more than this many notes in a row (the maintainer 2026-12-03; non-textbook: Open Music Theory)
    spacing_max_twelfth: str = "off"           # CP1.SPACING.TWELFTH: off|suggestion|warning|error. Gauldin 16c p.29 "never more than a twelfth"
    overlap: str = "suggestion"                # CP1.OVERLAP severity, or "off" (S&S p.19; the maintainer 2026-12-03)
    similar_share_suggest: float = 0.5         # CP1.MOTION.SIMILAR_SHARE
    max_repetitions_total: int = 2             # MEL.REPEAT.COUNT
    # MEL.REPEAT.TRIPLE (S&S p.19; open question Q60): Fux's own Fig.15 holds one note for three
    # bars, so fux-literal lowers this to a warning.
    repeat_triple: str = "error"               # error | warning
    crossing_suggest_bars: int = 4
    # CP1.CAD.LEADING_TONE severity: error, or suggestion where the raised leading tone is
    # customary but optional (the Gran lecture series, Part 3)
    leading_tone: str = "error"
    # CP1.IMPERFECT.RUN severity: the Gran lecture series finds three parallel thirds "a little
    # too much" (Part 3), which Fux's own figures often have, so that profile only suggests
    imperfect_run: str = "warning"
    # Profile options (the maintainer, 2026-12-03: configurable, not fixed)
    consecutive_perfect_contrary: str = "off"   # off|info|warning|error. Fux Rule 1 (1725 p.42) allows contrary motion
    closing_classes: tuple = ("1", "8")         # add "5" to allow a final fifth
    leap_share_suggest: float = 0.5            # MEL.STEPWISE.SHARE (Kennan p.20 balance of steps and skips)
    # Added 2026-12-03 from Jeppesen p.112 rule 7, Salzer & Schachter p.19, Gauldin 18c p.45
    simultaneous_leap_max_semis: int = 5       # CP1.LEAP.SIMULTANEOUS: same-direction skips, either larger than P4
    # Added 2026-12-03 from Salzer & Schachter pp.7-8 and Gauldin 16c p.19 (resolves Q8)
    outline_dissonant: str = "warning"          # MEL.OUTLINE.DISSONANT severity, or "off"
    # Added 2026-12-03, the maintainer's decision on consecutive leaps (exercise-generation.md 3.1)
    double_leap_strict: str = "off"            # MEL.LEAP.CONSECUTIVE_STRICT: off|suggestion|warning. S&S pp.6-7
    # Added 2026-12-07 (Q11): B-flat and B-natural close together in one line [P]
    flat_mixed: str = "warning"                # MEL.FLAT.MIXED: off|suggestion|warning
    flat_mixed_window: int = 4                 # ...when they are at most this many notes apart
    # Added 2026-12-09, the project owner's decision to accept the masters' own exceptions in
    # their profiles: the opening unison left by a skip of the counterpoint (Jeppesen pp.112-113,
    # three of his own first-species examples; Kirnberger in Gauldin 18c p.45). Off = Fux p.39.
    opening_unison_leap: bool = False
    # MEL.INTERVAL.FORBIDDEN for a rising major sixth: an error (Fux/Mann p.37), or lower or off where
    # the masters write it (S&S's own settings, Mozart, Kirnberger, Prout, Kitson). Every species
    # reads it (rule-profile-comparison.md section 10).
    major_sixth_up: str = "error"             # off | suggestion | warning | error
    # The Phrygian close on a fifth with the counterpoint above, reached from a major third
    # (Jeppesen p.112 rule 2 and his own examples pp.113, 150). Every species reads it.
    phrygian_fifth_close: bool = False
    # Added 2026-12-10 for the prout profile (Prout, Counterpoint: Strict and Free, 1890).
    # MEL.INTERVAL.FORBIDDEN for falling sixths: first species keeps the error (Fux/Mann p.37);
    # Prout section 17 allows every sixth. Species 2-5 give minor_sixth_down their own default (Q56).
    minor_sixth_down: str = "error"           # off | suggestion | warning | error
    major_sixth_down: str = "error"
    # A diminished fourth, fifth or seventh followed by a note within it (Prout section 19)
    dim_leap_return: bool = False
    # The opening may be the root-position tonic chord: a third or fifth above the tonic in the
    # lower voice (Prout sections 123, 182, 229, 266)
    open_tonic_chord: bool = False
    # In a key, the raised sixth and seventh above the tonic are scale notes (Prout sections 186, 219-220)
    key_raised_degrees: bool = False
    # Cantus ending 7-1: the counterpoint takes the second degree, m3 above or M6 below (Prout 120-122)
    cantus_lt_close: bool = False
    # The counterpoint below takes the dominant and leaps to the tonic (Prout 119-120, 184, 309)
    cadence_bass_dominant: bool = False


def flat_mixed(line, window: int):
    """MEL.FLAT.MIXED: B-flat and B-natural at most `window` notes apart in one line (Q11) [P].
    line: list of (position, pitch or None), positions counting notes. Returns (k, j) index pairs
    into line, one for each note whose nearest earlier B of the other kind is within the window."""
    out = []
    for j, (pj, q) in enumerate(line):
        if q is None or q.step != "B" or q.alter not in (0, -1):
            continue
        for k in range(j - 1, -1, -1):
            pk, p = line[k]
            if pj - pk > window:
                break
            if p is not None and p.step == "B" and p.alter in (0, -1):
                if p.alter != q.alter:
                    out.append((k, j))
                break
    return out


def accepted_outline(p: Pitch, q: Pitch, r: Pitch) -> bool:
    """Two skips in one direction that outline a major or minor triad within an octave,
    or split an octave into a fourth and a fifth (Gauldin 16c p.18; Kennan p.14; the maintainer 2026-12-03)."""
    iv1, d1 = melodic(p, q)
    iv2, d2 = melodic(q, r)
    if not (iv1.size >= 3 and iv2.size >= 3 and d1 == d2 and d1 != 0):
        return False
    span = abs(r.midi - p.midi)
    if span == 12 and {iv1.simple, iv2.simple} == {4, 5}:
        return True
    pcs = sorted({x.midi % 12 for x in (p, q, r)})
    if len(pcs) != 3 or span > 12:
        return False
    for root in pcs:
        if sorted((x - root) % 12 for x in pcs) in ([0, 3, 7], [0, 4, 7]):
            return True
    return False


def tonic_pc(final: str) -> int:
    return P(final + "4").midi % 12


def dim_leap_returns(p: Pitch, q: Pitch, r) -> bool:
    """dim_leap_return (Prout section 19): a diminished fourth, fifth or seventh whose next note
    lies within it."""
    iv, _ = melodic(p, q)
    return (iv.quality == "d" and iv.simple in (4, 5, 7) and iv.size <= 8 and r is not None
            and min(p.midi, q.midi) < r.midi < max(p.midi, q.midi))


def sixth_down_severity(iv, d, params):
    """MEL.INTERVAL.FORBIDDEN severity for a falling sixth, or None for another interval."""
    if d < 0 and iv.name == "m6":
        return params.minor_sixth_down
    if d < 0 and iv.name == "M6":
        return params.major_sixth_down
    return None


def tonic_chord_open(lower: Pitch, iv: Interval, final: str) -> bool:
    """open_tonic_chord (Prout sections 123, 182, 229, 266): the lower voice on the tonic and the
    upper a unison, octave, fifth or third above it."""
    return lower.midi % 12 == tonic_pc(final) and (
        perfect_class(iv) in ("1", "5", "8") or (iv.quality in ("M", "m") and iv.simple == 3))


def key_raised(p: Pitch, final: str) -> bool:
    """key_raised_degrees (Prout sections 186, 219-220): the raised sixth or seventh above the tonic."""
    return p.alter == 1 and (p.midi - tonic_pc(final)) % 12 in (9, 11)


def bass_dominant_close(pen: Pitch, fin: Pitch, final: str) -> bool:
    """cadence_bass_dominant (Prout sections 119-120, 184, 309): the lower counterpoint leaps from
    the dominant to the tonic, up a fourth or down a fifth."""
    t = tonic_pc(final)
    return pen.midi % 12 == (t + 7) % 12 and fin.midi % 12 == t and fin.midi - pen.midi in (5, -7)


def analyse(final: str, cf, cpt, cf_position: str, fragment: bool = False, params: Params = None):
    """cf, cpt: lists of Pitch or None (None = not yet entered). cf_position: 'lower' or 'upper'.
    Returns (findings, deferred_rule_ids)."""
    params = params or Params()
    F = []
    deferred = set()
    n = len(cf)
    lower, upper = (cf, cpt) if cf_position == "lower" else (cpt, cf)
    complete = all(p is not None for p in cpt) and not fragment

    def add(rule, sev, bars, detail=""):
        F.append(Finding(rule, sev, tuple(bars), detail))

    have = [cf[i] is not None and cpt[i] is not None for i in range(n)]
    ivs = [interval(lower[i], upper[i]) if have[i] else None for i in range(n)]

    # ---- vertical rules -------------------------------------------------
    for i in range(n):
        if not have[i]:
            continue
        iv = ivs[i]
        if classify(iv) == "dissonant":
            add("CP1.VERT.DISSONANCE", "error", [i + 1], iv.name)
        if iv.size == 1 and 0 < i < n - 1 and not fragment:
            add("CP1.VERT.UNISON_INTERIOR", "error", [i + 1])
        if fragment and iv.size == 1 and iv.quality == "P":
            add("CP1.VERT.UNISON_INTERIOR", "error", [i + 1], "fragment: treated as interior")
        if params.spacing_max_twelfth != "off" and iv.semis > 19:
            add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [i + 1], iv.name)
        if iv.semis > params.spacing_warn_semis:
            add("CP1.SPACING.WIDE", "warning", [i + 1], iv.name)

    # ---- progression rules (pairs of adjacent complete verticals) -------
    similar_moves = total_moves = 0
    for i in range(n - 1):
        if not (have[i] and have[i + 1]):
            continue
        a, b = ivs[i], ivs[i + 1]
        mo = motion(lower[i], upper[i], lower[i + 1], upper[i + 1])
        total_moves += 1
        if mo in ("similar", "parallel"):
            similar_moves += 1
        pc_b = perfect_class(b)
        if pc_b and mo in ("similar", "parallel"):
            kind = ("parallel" if perfect_class(a) == pc_b else "direct") + pc_b
            add("CP1.PERFECT.SIMILAR", "error", [i + 1, i + 2], f"{kind}: {a.name}->{b.name}")
        if pc_b and mo == "contrary" and perfect_class(a) == pc_b and params.consecutive_perfect_contrary != "off":
            add("CP1.PERFECT.CONSECUTIVE_CONTRARY", params.consecutive_perfect_contrary, [i + 1, i + 2], f"{a.name}->{b.name}")
        # Jeppesen p.112 rule 7; S&S p.19; Gauldin 18c p.45: both voices skip in the same
        # direction and either skip is larger than a fourth. The octave skip is exempt (Jeppesen).
        cpt_iv, cpt_d = melodic(cpt[i], cpt[i + 1])
        cf_iv, cf_d = melodic(cf[i], cf[i + 1])
        if (cpt_iv.size >= 3 and cf_iv.size >= 3 and cpt_d == cf_d and cpt_d != 0
                and any(x.semis > params.simultaneous_leap_max_semis and not (x.size == 8 and x.quality == "P")
                        for x in (cpt_iv, cf_iv))):
            add("CP1.LEAP.SIMULTANEOUS", "warning", [i + 1, i + 2], f"cpt {cpt_iv.name}, cf {cf_iv.name}")
        # Fux p.38: octave/unison approached by a skip from a wider consonance (contrary motion)
        if pc_b in ("1", "8") and mo == "contrary" and a.semis > b.semis:
            cpt_iv, _ = melodic(cpt[i], cpt[i + 1])
            cf_iv, _ = melodic(cf[i], cf[i + 1])
            if cpt_iv.size >= 3:
                add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [i + 1, i + 2], f"cpt skips {cpt_iv.name}")
            elif cf_iv.size >= 3:
                add("CP1.PERFECT.LEAP_INTO_OCTAVE", "info", [i + 1, i + 2], "only the fixed cantus skips (tolerated, cf. p.39)")
        # Fux p.39: leaving a unison by skip
        if a.size == 1:
            cpt_iv, _ = melodic(cpt[i], cpt[i + 1])
            cf_iv, _ = melodic(cf[i], cf[i + 1])
            if cpt_iv.size >= 3 and i == 0 and not fragment and params.opening_unison_leap:
                pass                                     # allowed by the profile
            elif cpt_iv.size >= 3:
                add("CP1.UNISON.LEFT_BY_SKIP", "error", [i + 1, i + 2], f"cpt skips {cpt_iv.name}")
            elif cf_iv.size >= 3:
                add("CP1.UNISON.LEFT_BY_SKIP", "info", [i + 1, i + 2], "only the fixed cantus skips (tolerated, p.39)")
        # battuta (Fux p.37-38): tenth to octave, upper voice down by step, lower up by step
        is_final_pair = (i + 1 == n - 1) and not fragment
        if b.simple == 8 and b.size > 1 and a.size == b.size + 2 and mo == "contrary" and not is_final_pair:
            ui, ud = melodic(upper[i], upper[i + 1])
            li, ld = melodic(lower[i], lower[i + 1])
            if ui.size == 2 and ud < 0 and li.size == 2 and ld > 0:
                add("CP1.BATTUTA", "info", [i + 1, i + 2])
        # cross relations (Fux p.39 'harsh relation'; Mann n.9 p.35)
        for x, y in ((lower[i], upper[i + 1]), (upper[i], lower[i + 1])):
            if x.step == y.step and x.alter != y.alter:
                add("CP1.CROSS_RELATION.CHROMATIC", "error", [i + 1, i + 2], f"{x}/{y}")
            else:
                xi = interval(x, y)
                if xi.simple in (4, 5) and xi.quality in ("A", "d") and not (xi.simple == 5 and xi.quality == "A"):
                    add("CP1.CROSS_RELATION.TRITONE", "info", [i + 1, i + 2], f"{x}/{y}")

    # sustained wide spacing (Jeppesen p.112 rule 5; S&S p.19; bar count from Open Music Theory)
    run = 0
    for i in range(n + 1):
        wide = i < n and have[i] and ivs[i].semis > params.spacing_suggest_semis
        if wide:
            run += 1
        else:
            if run > params.spacing_suggest_notes:
                add("CP1.SPACING.SUSTAINED", "suggestion", [i - run + 1, i], f"{run} notes in a row wider than a tenth")
            run = 0

    # overlap without crossing (S&S p.19)
    if params.overlap != "off":
        for i in range(n - 1):
            if not (have[i] and have[i + 1]):
                continue
            if lower[i].midi > upper[i].midi or lower[i + 1].midi > upper[i + 1].midi:
                continue
            if lower[i].midi == upper[i].midi:      # leaving a unison is not an overlap
                continue
            if lower[i + 1].midi > upper[i].midi or upper[i + 1].midi < lower[i].midi:
                add("CP1.OVERLAP", params.overlap, [i + 1, i + 2])

    # parallel imperfect runs (Mann n.2 p.21; Kennan p.37)
    run_start = None
    for i in range(n):
        cont = (i > 0 and have[i] and have[i - 1] and classify(ivs[i]) == "imperfect"
                and ivs[i].simple == ivs[i - 1].simple
                and motion(lower[i - 1], upper[i - 1], lower[i], upper[i]) == "parallel")
        if cont:
            run_start = i - 1 if run_start is None else run_start
        if (not cont or i == n - 1) and run_start is not None:
            end = i if cont else i - 1
            length = end - run_start + 1
            if length > params.max_parallel_imperfect_run:
                add("CP1.IMPERFECT.RUN", params.imperfect_run, [run_start + 1, end + 1], f"{length} consecutive")
            run_start = None

    # ---- melodic rules on the counterpoint ------------------------------
    notes = [(i, p) for i, p in enumerate(cpt) if p is not None]
    reps = 0
    for k in range(len(notes) - 1):
        (i, p), (j, q) = notes[k], notes[k + 1]
        if j != i + 1:
            continue
        iv, d = melodic(p, q)
        ok = (iv.quality in ("M", "m") and iv.simple in (2, 3) and iv.size <= 3) \
            or (iv.quality == "P" and iv.size in (1, 4, 5, 8)) \
            or (iv.name == "m6" and d > 0)
        if iv.size == 1 and iv.quality != "P":
            ok = False
        if not ok and params.dim_leap_return and dim_leap_returns(p, q, notes[k + 2][1] if k + 2 < len(notes) else None):
            ok = True
        if not ok:
            sev = params.major_sixth_up if (iv.name == "M6" and d > 0) else "error"
            sev = sixth_down_severity(iv, d, params) or sev
            if sev != "off":
                add("MEL.INTERVAL.FORBIDDEN", sev, [i + 1, j + 1], f"{iv.name} {'up' if d > 0 else 'down'}")
        if iv.size == 1 and iv.quality == "P":
            reps += 1
            if k > 0 and notes[k - 1][0] == i - 1 and notes[k - 1][1].midi == p.midi:
                add("MEL.REPEAT.TRIPLE", params.repeat_triple, [i, j + 1])
        # leap recovery
        if iv.semis > params.leap_recovery_min_semis and k + 2 < len(notes):
            (_, r) = notes[k + 2]
            _, d2 = melodic(q, r)
            # a skip continuing an accepted outline is judged by MEL.LEAP.OUTLINE_NO_TURN instead
            if (d2 == d or d2 == 0) and not (d2 == d and accepted_outline(p, q, r)):
                add("MEL.LEAP.RECOVERY", "warning", [i + 1, j + 2], f"{iv.name} not followed by motion in the opposite direction")
        # consecutive skips in the same direction
        if k + 2 <= len(notes) - 1:
            (_, r) = notes[k + 2]
            iv2, d2 = melodic(q, r)
            if iv.size >= 3 and iv2.size >= 3 and d == d2 and d != 0:
                if not accepted_outline(p, q, r):
                    add("MEL.LEAP.CONSECUTIVE_SAME_DIR", "warning", [i + 1, j + 2], f"{p}-{q}-{r}")
                else:
                    # an accepted outline should then turn back (Gauldin 16c p.18)
                    if k + 3 <= len(notes) - 1:
                        _, d3 = melodic(r, notes[k + 3][1])
                        if d3 == d:
                            add("MEL.LEAP.OUTLINE_NO_TURN", "warning", [i + 1, notes[k + 3][0] + 1], f"{p}-{q}-{r} then on")
                    # option: Salzer & Schachter pp.6-7 allow only two thirds
                    if params.double_leap_strict != "off" and not (iv.size == 3 and iv2.size == 3):
                        add("MEL.LEAP.CONSECUTIVE_STRICT", params.double_leap_strict, [i + 1, j + 2], f"{p}-{q}-{r}")
    # three or more skips in a row, in any directions (S&S p.7)
    run = 0
    for k in range(len(notes) - 1):
        a, b = notes[k], notes[k + 1]
        is_skip = b[0] == a[0] + 1 and melodic(a[1], b[1])[0].size >= 3
        run = run + 1 if is_skip else 0
        if run == 3:
            add("MEL.LEAP.RUN", "suggestion", [notes[k - 2][0] + 1, b[0] + 1], "three skips in a row")
    moves = [(notes[k][1], notes[k + 1][1]) for k in range(len(notes) - 1) if notes[k + 1][0] == notes[k][0] + 1]
    leaps = sum(1 for a, b in moves if melodic(a, b)[0].size >= 3)
    if complete and moves and leaps / len(moves) > params.leap_share_suggest:
        add("MEL.STEPWISE.SHARE", "suggestion", [1, n], f"{leaps}/{len(moves)} moves are skips")
    if reps > params.max_repetitions_total:
        add("MEL.REPEAT.COUNT", "warning", [1, n], f"{reps} repetitions")

    # B-flat and B-natural close together in one line (Q11) [P]
    if params.flat_mixed != "off":
        for k, j in flat_mixed(notes, params.flat_mixed_window):
            add("MEL.FLAT.MIXED", params.flat_mixed, [notes[k][0] + 1, notes[j][0] + 1], f"{notes[k][1]} and {notes[j][1]}")

    # stepwise tritone outline not continued (Mann n.9 p.35)
    k = 0
    while k < len(notes) - 1:
        start = k
        _, d0 = melodic(notes[k][1], notes[k + 1][1])
        while (k < len(notes) - 1 and notes[k + 1][0] == notes[k][0] + 1
               and melodic(notes[k][1], notes[k + 1][1])[0].size == 2
               and melodic(notes[k][1], notes[k + 1][1])[1] == d0):
            k += 1
        if k > start:
            ov = interval(notes[start][1], notes[k][1])
            if ov.simple in (4, 5) and ov.quality in ("A", "d"):
                add("MEL.OUTLINE.TRITONE", "warning", [notes[start][0] + 1, notes[k][0] + 1], f"{notes[start][1]}..{notes[k][1]}")
        else:
            k += 1

    # dissonant outline between turning points (S&S pp.7-8; Gauldin 16c p.19). A run in one
    # direction that contains at least one skip; all-step runs are covered by MEL.OUTLINE.TRITONE.
    # The diminished fifth is exempt (Gauldin 16c p.19 "not as crucial"; Fux Fig.14 outlines E3..Bb3).
    if params.outline_dissonant != "off":
        seq = [notes[0]] if notes else []
        for k in range(1, len(notes)):
            if notes[k][0] != notes[k - 1][0] + 1:
                break
            if notes[k][1].midi != seq[-1][1].midi:
                seq.append(notes[k])
        k = 0
        while k < len(seq) - 1:
            start = k
            d0 = 1 if seq[k + 1][1].midi > seq[k][1].midi else -1
            has_skip = False
            while k < len(seq) - 1 and (1 if seq[k + 1][1].midi > seq[k][1].midi else -1) == d0:
                if melodic(seq[k][1], seq[k + 1][1])[0].size >= 3:
                    has_skip = True
                k += 1
            if has_skip and k - start >= 2:
                ov = interval(seq[start][1], seq[k][1]) if d0 > 0 else interval(seq[k][1], seq[start][1])
                bad = (ov.simple in (2, 7) and ov.size > 1) or (ov.quality in ("A", "d") and not (ov.simple == 5 and ov.quality == "d"))
                if bad:
                    add("MEL.OUTLINE.DISSONANT", params.outline_dissonant, [seq[start][0] + 1, seq[k][0] + 1], f"{seq[start][1]}..{seq[k][1]} ({ov.name})")

    if complete:
        mids = [p.midi for _, p in notes]
        amb = max(mids) - min(mids)
        err = params.ambitus_error_semis
        if cf_position == "upper" and params.lower_ambitus_error_semis:
            err = max(err, params.lower_ambitus_error_semis)
        if amb > err:
            add("MEL.RANGE.AMBITUS", "error", [1, n], f"{amb} semitones")
        elif amb > params.ambitus_warn_semis:
            add("MEL.RANGE.AMBITUS", "warning", [1, n], f"{amb} semitones")
        top = max(mids)
        if mids.count(top) > 1:
            add("MEL.CLIMAX.REPEATED", "suggestion", [1, n], f"highest note x{mids.count(top)}")
        cf_m = [p.midi for p in cf]
        if mids.index(top) == cf_m.index(max(cf_m)):
            add("CP1.CLIMAX.COINCIDENT", "suggestion", [mids.index(top) + 1])
        if total_moves and similar_moves / total_moves > params.similar_share_suggest:
            add("CP1.MOTION.SIMILAR_SHARE", "suggestion", [1, n], f"{similar_moves}/{total_moves} similar or parallel")
        interior = [ivs[i] for i in range(1, n - 1)]
        perf = sum(1 for v in interior if classify(v) == "perfect")
        imp = sum(1 for v in interior if classify(v) == "imperfect")
        if perf >= imp:
            add("CP1.PROPORTION.PERFECT", "warning", [1, n], f"{perf} perfect / {imp} imperfect")
        # crossing (Fux permits, p.36): only extended crossing earns a suggestion
        run = 0
        for i in range(n):
            crossed = lower[i].midi > upper[i].midi
            run = run + 1 if crossed else 0
            if run == params.crossing_suggest_bars + 1:
                add("CP1.CROSSING.EXTENDED", "suggestion", [i + 1 - run + 1, i + 1])

    # ---- mode membership ------------------------------------------------
    for i, p in notes:
        if p.alter == 0:
            continue
        if p.step == "B" and p.alter == -1:
            continue                       # B-flat: Fux Fig.14 (p.36); 'flats ... nonessentially' (p.54)
        cadential = final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1
        if cadential and i == n - 2 and not fragment:
            continue                       # raised seventh in the penultimate bar (Mann n.2 p.28)
        if params.key_raised_degrees and key_raised(p, final):
            continue                       # a scale note of the key (Prout sections 186, 219-220)
        if p.alter == 1 and p.step in "CFG":
            add("CP1.MODE.FICTA_NONCADENTIAL", "warning", [i + 1], str(p))   # cf. Fux p.39
        else:
            add("CP1.MODE.CHROMATIC", "error", [i + 1], str(p))              # Fux p.34

    # ---- opening, cadence, close (need the relevant bars) ---------------
    if fragment:
        return F, deferred
    if have[0]:
        iv = ivs[0]
        allowed = ("1", "5", "8") if cf_position == "lower" else ("1", "8")
        lower = cf[0] if cf_position == "lower" else cpt[0]
        if perfect_class(iv) not in allowed and not (params.open_tonic_chord and tonic_chord_open(lower, iv, final)):
            add("CP1.OPEN.INTERVAL", "error", [1], iv.name)
    else:
        deferred.add("CP1.OPEN.INTERVAL")
    # the masters' Phrygian close on a fifth (phrygian_fifth_close; Jeppesen p.112 rule 2)
    phr = (params.phrygian_fifth_close and final == "E" and cf_position == "lower" and have[n - 1]
           and ivs[n - 1].quality == "P" and ivs[n - 1].simple == 5)
    if have[n - 1]:
        if perfect_class(ivs[n - 1]) not in params.closing_classes and not phr:
            add("CP1.CLOSE.INTERVAL", "error", [n], ivs[n - 1].name)
    else:
        deferred.add("CP1.CLOSE.INTERVAL")
    if have[n - 2] and have[n - 1]:
        pen = ivs[n - 2]
        lt_pc0 = (P(final + "4").midi - 1) % 12
        # cantus ending 7-1 (cantus_lt_close; Prout sections 120-122): the counterpoint takes the
        # second degree, a minor third above or a major sixth below
        swap = params.cantus_lt_close and cf[n - 2].midi % 12 == lt_pc0
        # the lower counterpoint's dominant leap to the tonic (cadence_bass_dominant)
        bass_v = (params.cadence_bass_dominant and cf_position == "upper"
                  and bass_dominant_close(cpt[n - 2], cpt[n - 1], final))
        want = ("M", 3) if phr else ("M", 6) if (cf_position == "lower") != swap else ("m", 3)
        unraised = "m" if cf_position == "lower" else "M"  # accepted where the raise is optional (gran-lectures)
        ok_q = pen.quality == want[0] or (params.leading_tone != "error" and pen.quality == unraised)
        if swap:
            ok_q = pen.quality == want[0]
        if not (ok_q and pen.simple == want[1]) and not bass_v:
            add("CP1.CAD.PENULT_INTERVAL", "error", [n - 1], f"{pen.name}, expected {want[0]}{want[1]} (or compound)")
        civ, cd = melodic(cpt[n - 2], cpt[n - 1])
        if civ.size != 2 and not bass_v:
            add("CP1.CAD.APPROACH", "error", [n - 1, n], f"counterpoint moves {civ.name} into the final")
        if final in CADENTIAL_RAISE:
            p = cpt[n - 2]
            if p.step == CADENTIAL_RAISE[final] and p.alter == 0:
                add("CP1.CAD.LEADING_TONE", params.leading_tone, [n - 1], f"{p} should be raised")
    else:
        deferred.update({"CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE"})
    # leading tone approached by an ascending skip (Jeppesen p.111)
    lt_pc = (P(final + "4").midi - 1) % 12
    if n >= 3 and cpt[n - 3] is not None and cpt[n - 2] is not None and cpt[n - 2].midi % 12 == lt_pc:
        liv, ld = melodic(cpt[n - 3], cpt[n - 2])
        if liv.size >= 3 and ld > 0:
            add("MEL.LEADING_TONE.SKIP_UP", "warning", [n - 2, n - 1], f"{cpt[n - 3]} up to {cpt[n - 2]}")
    # climax on the leading tone (S&S p.8)
    if complete:
        top = max(p.midi for p in cpt)
        if top % 12 == lt_pc:
            add("MEL.CLIMAX.LEADING_TONE", "warning", [[p.midi for p in cpt].index(top) + 1])
    else:
        deferred.add("MEL.CLIMAX.LEADING_TONE")
    if not complete:
        deferred.update({"MEL.RANGE.AMBITUS", "MEL.CLIMAX.REPEATED", "CP1.MOTION.SIMILAR_SHARE", "MEL.STEPWISE.SHARE",
                         "CP1.PROPORTION.PERFECT", "CP1.CLIMAX.COINCIDENT", "CP1.CROSSING.EXTENDED"})
    return F, deferred


# --------------------------------------------------------------------------
# CF.*  cantus-firmus rules (rulebook §3.7; moved from prototypes/solver/cf_gen.py in M2)
# --------------------------------------------------------------------------
CF_SHARED = ("MEL.OUTLINE", "MEL.LEAP.CONSECUTIVE", "MEL.LEAP.OUTLINE_NO_TURN", "MEL.LEAP.RUN")


def cf_move_ok(iv):
    return (iv.quality in ("M", "m") and iv.size in (2, 3, 6)) or (iv.quality == "P" and iv.size in (4, 5, 8))


def analyse_cantus(final: str, cf, params: Params = None):
    """cf: list of Pitch or None. Returns (findings, deferred_rule_ids). The CF rules need the
    whole cantus; the shared melodic rules (CF_SHARED) run on whatever is there."""
    params = params or Params()
    n = len(cf)
    F = []

    def add(rule, sev, bars, detail=""):
        F.append(Finding(rule, sev, tuple(bars), detail))

    # shared melodic rules: the cantus judged as a line without anchors
    shared, _ = analyse(final, [P("C2")] * n, cf, "lower", fragment=True, params=params)
    F += [x for x in shared if x.rule.startswith(CF_SHARED)]
    own = ["CF.ENDS.TONIC", "CF.ENDS.SAME_OCTAVE", "CF.END.STEP_DOWN", "CF.END.LEAP_BEFORE", "CF.RANGE",
           "CF.CLIMAX.SINGLE", "CF.REPEAT", "CF.INTERVAL", "CF.LEAP.TURN", "CF.LEAP.COUNT", "CF.PITCH.DOMINANT",
           "CF.SEQUENCE", "CF.CLIMAX.POSITION", "CF.VARIETY", "CF.CADENCE.CROSS"]
    if n < 3 or any(p is None for p in cf):
        return F, set(own)
    if cf[0].step != final or cf[-1].step != final:
        add("CF.ENDS.TONIC", "error", [1, n])
    if cf[0].midi != cf[-1].midi:
        add("CF.ENDS.SAME_OCTAVE", "error", [1, n])
    iv, d = melodic(cf[-2], cf[-1])
    if not (iv.size == 2 and d < 0):
        add("CF.END.STEP_DOWN", "error", [n - 1, n])
    if melodic(cf[-3], cf[-2])[0].size > 3:
        add("CF.END.LEAP_BEFORE", "error", [n - 2, n - 1])
    mids = [p.midi for p in cf]
    if max(mids) - min(mids) > 16:
        add("CF.RANGE", "error", [1, n])
    if mids.count(max(mids)) > 1:
        add("CF.CLIMAX.SINGLE", "error", [1, n])
    leaps = 0
    for k in range(n - 1):
        iv, d = melodic(cf[k], cf[k + 1])
        if d == 0:
            add("CF.REPEAT", "error", [k + 1, k + 2])
        if not cf_move_ok(iv):
            add("CF.INTERVAL", "error", [k + 1, k + 2])
        if iv.size >= 3:
            leaps += 1
            if k + 2 < n:
                _, d2 = melodic(cf[k + 1], cf[k + 2])
                if iv.size > 3 and d2 == d and not accepted_outline(cf[k], cf[k + 1], cf[k + 2]):
                    add("CF.LEAP.TURN", "warning", [k + 1, k + 3])     # The maintainer 2026-12-03
    if not (2 <= leaps <= 4):
        add("CF.LEAP.COUNT", "warning", [1, n], f"{leaps} leaps")
    if max(mids.count(m) for m in set(mids)) > 3:
        add("CF.PITCH.DOMINANT", "warning", [1, n])
    for k in range(n - 3):
        if mids[k] == mids[k + 2] and mids[k + 1] == mids[k + 3]:
            add("CF.SEQUENCE", "error", [k + 1, k + 4])
    top = mids.index(max(mids))
    if top < 2 or top > n - 3:
        add("CF.CLIMAX.POSITION", "warning", [top + 1])
    if len(set(mids)) < 5:
        add("CF.VARIETY", "warning", [1, n])
    # the counterpoint's raised 7th in the penultimate bar would make a false relation with an
    # unraised 7th in the cantus one bar earlier (derived from CP1.CROSS_RELATION.CHROMATIC) [I]
    if final in CADENTIAL_RAISE and cf[-3].step == CADENTIAL_RAISE[final] and cf[-3].alter == 0:
        add("CF.CADENCE.CROSS", "error", [n - 2])
    return F, set()


# --------------------------------------------------------------------------
# fixture runner
# --------------------------------------------------------------------------
def parse_line(s):
    return [None if x in ("_", "?", "") else P(x) for x in s.split()]


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        cf = parse_line(fx["cf"])
        prm = Params(**{k: (tuple(v) if isinstance(v, list) else v) for k, v in fx.get("params", {}).items()})
        if "cpt" in fx:
            found, deferred = analyse(fx["final"], cf, parse_line(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False), prm)
        else:
            found, deferred = analyse_cantus(fx["final"], cf, prm)
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["bar"]) for e in fx.get("expect", [])}
        ok = got == exp
        if "deferred" in fx:
            ok = ok and set(fx["deferred"]) <= deferred
        status = "PASS" if ok else "FAIL"
        if not ok:
            failures += 1
        print(f"{status} {fx['id']}")
        if not ok:
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def search(final, cf, cf_position, lo, hi, limit=10 ** 6):
    """Depth-first enumeration of counterpoints with no error/warning/suggestion findings."""
    lo, hi = P(lo).midi, P(hi).midi
    cands = []
    for o in range(1, 7):
        for st in STEPS:
            for alt in (0, 1, -1):
                p = Pitch(st, alt, o)
                if lo <= p.midi <= hi and (alt == 0 or (st == "B" and alt == -1) or
                                           (alt == 1 and final in CADENTIAL_RAISE and st == CADENTIAL_RAISE[final])):
                    cands.append(p)
    n = len(cf)
    sols = []
    def bad(findings):
        return any(f.severity in ("error", "warning") for f in findings)
    def rec(prefix):
        if len(sols) >= limit:
            return
        i = len(prefix)
        if i == n:
            f, _ = analyse(final, cf, prefix, cf_position)
            if not any(x.severity in ("error", "warning", "suggestion") for x in f):
                sols.append(list(prefix))
            return
        for c in cands:
            trial = prefix + [c] + [None] * (n - i - 1)
            f, _ = analyse(final, cf, trial, cf_position)
            if not bad([x for x in f if x.bars[-1] < i + 1]):  # a finding ending on the newest note may still go
                rec(prefix + [c])
    rec([])
    return sols


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "--analyse":
        final, cf, cpt, pos = sys.argv[2], parse_line(sys.argv[3].replace(",", " ")), parse_line(sys.argv[4].replace(",", " ")), sys.argv[5]
        f, d = analyse(final, cf, cpt, pos)
        for x in f:
            print(x)
        print("deferred:", sorted(d))
    elif len(sys.argv) >= 2 and sys.argv[1] == "--search":
        final, cf, pos, lo, hi = sys.argv[2], parse_line(sys.argv[3].replace(",", " ")), sys.argv[4], sys.argv[5], sys.argv[6]
        sols = search(final, cf, pos, lo, hi)
        print(len(sols), "clean solutions")
        for s in sols[:15]:
            print(" ".join(map(str, s)))
    else:
        sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else "fixtures/first-species.json") else 0)
