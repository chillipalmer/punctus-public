#!/usr/bin/env python3
"""
Punctus third-species (4:1) reference checker (research aid, stage 4 of the post-MVP roadmap).

Like tools/fs_reference.py and tools/ss_reference.py, this is NOT the application engine. It is a
small, dependency-free executable version of docs/rulebook-third-species.md, used to prove that
every fixture in fixtures/third-species.json produces exactly the findings the rulebook says it
should. The TypeScript engine must later reproduce these results; the JSON fixtures are the shared
contract.

It reuses the theory layer of fs_reference.py and the melodic rules of ss_reference.py unchanged.

Usage:
    python3 -I tools/ts_reference.py fixtures/third-species.json
    python3 -I tools/ts_reference.py --analyse D "D4 F4 ..." "r A4 B4 C5 | ... | D5" lower [profile]

Counterpoint notation: bars separated by "|". A bar holds four quarter notes; the last bar one
whole note; the penultimate bar, where the profile allows it, two half notes or one whole note.
"r" is a quarter rest (opening quarters of the first bar only). "_" is a note not yet entered.
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import (  # noqa: E402
    classify_over,
    key_raised, tonic_chord_open,
    CADENTIAL_RAISE, Finding, P, Params, Pitch, accepted_outline, classify, interval, melodic,
    motion, perfect_class,
)
from ss_reference import melodic_rules  # noqa: E402


@dataclass
class Params3(Params):
    """First-species parameters (inherited) plus the third-species ones (rulebook §5).
    The defaults are the strict-fux-2v profile."""
    # CP3.RHYTHM.REST: longest opening rest, in quarters (Fux n.5 p.53; S&S p.56; Cherubini p.16;
    # Jeppesen p.119 allows two or three).
    rest_quarters: int = 1
    # CP3.RHYTHM.BAR: shapes allowed in the penultimate bar (Jeppesen p.119).
    penult_shapes: tuple = ("quarters",)          # subset of ("quarters", "halves", "whole")
    # CP3.VERT.THIRD_BEAT: "passing" = Fux's licence (pp.50-51) for a passing note between two
    # consonances; "never" = Jeppesen (pp.123-124).
    # "passing_or_neighbour" = S&S, who also allow a neighbour there, sparingly (p.59).
    third_beat: str = "passing"                   # passing | never | passing_or_neighbour
    # CP3.VERT.WEAK_DISSONANCE: which dissonant neighbour notes are allowed on a weak quarter
    # (Jeppesen pp.124-125: lower; Fux: none shown; S&S p.58: both).
    dissonant_neighbour: str = "lower"            # none | lower | both
    # CP3.CAMBIATA.UP: the ascending cambiata (S&S p.63 allows it).
    cambiata_up: str = "error"                    # off | suggestion | warning | error
    # The double neighbour (S&S pp.59-62): allowed, or judged as a skip into or out of a dissonance.
    double_neighbour: bool = False
    # The masters' allowances (the project owner, 2026-12-09; rule-profile-comparison.md section 10).
    # Two passing dissonances in a row filling a fourth, on the second and third or the third and
    # fourth quarters (S&S's own Ex. 3-41a), or judged by CP3.VERT.THIRD_BEAT.
    double_passing: bool = False
    # The leading tone on the next-to-last quarter of the penultimate bar, then a third down and a
    # fourth up to the final (Mozart in S&S p.70; Jeppesen p.126), or judged as a leap into the final.
    cadence_lt_leap: bool = False
    # CP3.PERFECT.NEAR (S&S p.64; Cherubini p.16; Jeppesen p.126).
    near_perfects: str = "error"                  # off | warning | error
    # CP3.PERFECT.DOWNBEAT_RUN (S&S pp.64-65): three or more downbeats on the same perfect class.
    downbeat_perfect_run: str = "warning"         # off | suggestion | warning
    # CP3.OPEN.INTERVAL: an imperfect consonance after an opening rest (Jeppesen p.125).
    open_imperfect_after_rest: bool = False
    # MEL.LEAP.CONSECUTIVE_STRICT in quarters (Jeppesen p.119; S&S p.65).
    double_leap_strict: str = "warning"
    # CP3.MEL.SKIP_UP_FROM_ACCENTED (Jeppesen p.120).
    skip_up_accented: str = "suggestion"          # off | suggestion | warning
    # CP3.MEL.LOWER_THIRD_RECOVERY (Jeppesen p.121 n.).
    weak_third_down: str = "suggestion"           # off | suggestion | warning
    # CP3.MEL.LEAP_AFTER_RUN (S&S p.65).
    leap_after_run: str = "suggestion"            # off | suggestion
    # CP3.MEL.REPEAT. "inherit" keeps the first-species repetition rules.
    repeat: str = "error"                         # error | warning | inherit
    # As in second species (rulebook-second-species.md §3.6).
    mel_leap_severity: str = "warning"
    ambitus_warn_semis: int = 17
    lt_skip_up: str = "warning"
    # MEL.INTERVAL.FORBIDDEN for a descending minor sixth (open question Q56; the maintainer
    # 2026-12-08): Fux writes it (Figs.57, 75), so a warning here, off in fux-literal.
    minor_sixth_down: str = "warning"


PROFILES3 = {
    "strict-fux-2v": {},
    "fux-literal": {
        "minor_sixth_down": "off",
        "closing_classes": ("1", "5", "8"),
        "dissonant_neighbour": "none",
        "near_perfects": "off",
        "downbeat_perfect_run": "off",
        "double_leap_strict": "off",
        "skip_up_accented": "off",
        "weak_third_down": "off",
        "leap_after_run": "off",
        "repeat": "inherit",
        "mel_leap_severity": "suggestion",
        "outline_dissonant": "off",
    },
    # The Gran lecture series (YouTube, 2019; rule-profile-comparison.md §8): the leading tone is
    # customary but optional (Part 3), consecutive perfect intervals are avoided even by
    # contrary motion (Part 3), and voice crossing is avoided where possible (Part 3).
    "gran-lectures": {
        "leading_tone": "suggestion",
        "consecutive_perfect_contrary": "warning",
        "crossing_suggest_bars": 0,
    },
    # Salzer and Schachter, Counterpoint in Composition (rule-profile-comparison.md §9): antiparallel
    # fifths and octaves are to be avoided (p.18), overlap is avoided (p.19), and crossings are best
    # excluded at this stage (p.19).
    "salzer-schachter": {
        # The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md section 10)
        "major_sixth_up": "off",
        "double_passing": True,
        "cadence_lt_leap": True,
        "consecutive_perfect_contrary": "error",
        "overlap": "warning",
        "crossing_suggest_bars": 0,
        # both dissonant neighbours (pp.58-59), a third-quarter neighbour used sparingly (p.59),
        # the double neighbour (pp.59-62) and the upward cambiata (p.63)
        "dissonant_neighbour": "both",
        "third_beat": "passing_or_neighbour",
        "double_neighbour": True,
        "cambiata_up": "off",
    },
    "prout": {
        # Prout, Counterpoint: Strict and Free (1890). Shared with salzer-schachter: the rising major
        # sixth, contrary fifths and octaves (section 25), overlap and crossing (section 31)
        "major_sixth_up": "off",
        "consecutive_perfect_contrary": "error",
        "overlap": "warning",
        "crossing_suggest_bars": 0,
        # every sixth (section 17), diminished leaps that return within (section 19), the tonic-chord opening
        # (sections 123, 182, 229, 266), the raised sixth and seventh as scale notes (sections 186, 219-220)
        "minor_sixth_down": "off",
        "major_sixth_down": "off",
        "dim_leap_return": True,
        "open_tonic_chord": True,
        "key_raised_degrees": True,
        # quarters: passing notes on any quarter, auxiliary notes above and below, changing notes
        # (sections 205-216), as salzer-schachter
        "double_passing": True,
        "cadence_lt_leap": True,
        "dissonant_neighbour": "both",
        "third_beat": "passing_or_neighbour",
        "double_neighbour": True,
        "cambiata_up": "off",
    },
    "renaissance-vocal": {
        # Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
        "spacing_max_twelfth": "warning",
        # The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md section 10)
        "phrygian_fifth_close": True,
        "cadence_lt_leap": True,
        "minor_sixth_down": "error",
        "rest_quarters": 3,
        "penult_shapes": ("quarters", "halves", "whole"),
        "third_beat": "never",
        "near_perfects": "warning",
        "downbeat_perfect_run": "off",
        "open_imperfect_after_rest": True,
        "skip_up_accented": "warning",
        "weak_third_down": "warning",
        "leap_after_run": "off",
    },
}


def profile_params(name: str, extra: dict = None) -> Params3:
    prm = replace(Params3(), **PROFILES3[name])
    return replace(prm, **(extra or {}))


@dataclass
class Ev:
    bar: int          # 0-based bar index
    beat: int         # quarter within the bar: 0 = downbeat, 2 = third quarter
    dur: int          # in quarters: 1, 2 or 4
    pitch: Pitch      # None = rest or not yet entered
    rest: bool = False


def parse_bars(s: str):
    return [b.split() for b in s.split("|")]


def events_from(bars):
    evs = []
    for i, toks in enumerate(bars):
        dur = {4: 1, 2: 2, 1: 4}.get(len(toks), 1)
        for k, t in enumerate(toks):
            rest = t == "r"
            evs.append(Ev(i, k * dur, dur, None if t in ("r", "_", "?") else P(t), rest=rest))
    return evs


def analyse3(final: str, cf, bars, cf_position: str, fragment: bool = False, params: Params3 = None,
             floor=None, floor_tritone: bool = False):
    """cf: list of Pitch (or None). bars: list of token lists (see parse_bars).
    Returns (findings, deferred_rule_ids). Bar numbers in findings are 1-based."""
    params = params or Params3()
    F, deferred = [], set()
    n = len(cf)
    evs = events_from(bars)

    def add(rule, sev, bar_list, detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, tuple(b + 1 for b in bar_list), detail))

    def low_up(e: Ev):
        c = cf[e.bar]
        return (c, e.pitch) if cf_position == "lower" else (e.pitch, c)

    def iv_of(e: Ev):
        if e is None or e.pitch is None or cf[e.bar] is None:
            return None
        lo, up = low_up(e)
        return interval(lo, up)

    def vclass(e, iv):
        if floor is None or (not callable(floor) and e.bar >= len(floor)):
            return classify(iv)
        # floor: one note a bar (a whole-note voice), or a function of the event for a third voice
        # that moves too (rulebook-three-voice-mixed.md section 3)
        under = floor(e) if callable(floor) else floor[e.bar]
        return classify_over(iv, cf[e.bar], e.pitch, under, floor_tritone)

    def consonant(e: Ev):
        iv = iv_of(e)
        return iv is not None and vclass(e, iv) != "dissonant"

    complete = not fragment and all(e.pitch is not None or e.rest for e in evs) and len(bars) == n

    # ---- rhythm and texture ------------------------------------------------
    for i, toks in enumerate(bars):
        if i == n - 1 and not fragment:
            if len(toks) != 1 or toks[0] == "r":
                add("CP3.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note")
            continue
        lead = 0
        if i == 0 and len(toks) == 4:
            while lead < 4 and toks[lead] == "r":
                lead += 1
        if "r" in toks[lead:]:
            add("CP3.RHYTHM.REST", "error", [i], "a rest only in the opening quarters of the first bar")
        elif lead > params.rest_quarters:
            add("CP3.RHYTHM.REST", "error", [i], f"an opening rest of {lead} quarters")
        if len(toks) == 4:
            continue
        shape = {2: "halves", 1: "whole"}.get(len(toks))
        if fragment or i != n - 2 or shape not in params.penult_shapes:
            add("CP3.RHYTHM.BAR", "error", [i], "four quarter notes expected")

    sounding = [e for e in evs if not e.rest]
    opening_rest = any(e.rest for e in evs if e.bar == 0)

    def cambiata(k, up):
        """Is sounding[k] the dissonance of a cambiata (descending, or ascending if up)?
        Returns True, False, or None (not decidable yet)."""
        e = sounding[k]
        if k == 0 or k + 1 >= len(sounding):
            return False
        prev, n1 = sounding[k - 1], sounding[k + 1]
        if k + 2 >= len(sounding) and not fragment:
            return False
        n2 = sounding[k + 2] if k + 2 < len(sounding) else Ev(n1.bar, 0, 1, None)
        if None in (prev.pitch, n1.pitch):
            return None
        a_iv, a_d = melodic(prev.pitch, e.pitch)
        b_iv, b_d = melodic(e.pitch, n1.pitch)
        sign = 1 if up else -1
        if not (a_iv.size == 2 and a_d == sign and b_iv.size == 3 and b_d == sign):
            return False
        if not consonant(prev) or not consonant(n1):
            return False
        if n2.pitch is None:
            return None
        c_iv, c_d = melodic(n1.pitch, n2.pitch)
        return c_iv.size == 2 and c_d == -sign

    def double_neighbour(k):
        """Is sounding[k] one of the two neighbours of a double neighbour (S&S pp.59-62)? One bar
        of quarters: the main tone, its upper and lower neighbours in either order, the main tone.
        Returns True, False, or None (not decidable yet)."""
        e = sounding[k]
        if e.dur != 1 or e.beat not in (1, 2):
            return False
        q = [x for x in evs if x.bar == e.bar]
        if len(q) != 4 or any(x.rest for x in q):
            return False
        q0, q1, q2, q3 = q
        if None in (q0.pitch, q1.pitch, q2.pitch):
            return None
        m1, d1 = melodic(q0.pitch, q1.pitch)
        m2, d2 = melodic(q0.pitch, q2.pitch)
        if not (m1.size == 2 and m2.size == 2 and d1 == -d2):
            return False
        if not consonant(q0):
            return False
        if q3.pitch is None:
            return None
        return q0.pitch.midi == q3.pitch.midi and q0.pitch.dia == q3.pitch.dia

    def double_passing(k, side):
        """The masters' two passing dissonances in a row (double_passing): sounding[k + side] is the
        other dissonance, and the run goes on by step in the same direction to a consonance at
        sounding[k + 2 * side]."""
        if not params.double_passing or not 0 <= k + 2 * side < len(sounding):
            return False
        e, x, y = sounding[k], sounding[k + side], sounding[k + 2 * side]
        if x.pitch is None or y.pitch is None or not consonant(y):
            return False
        i1, d1 = melodic(e.pitch, x.pitch)
        i2, d2 = melodic(x.pitch, y.pitch)
        return i1.size == 2 and i2.size == 2 and d1 == d2

    # ---- verticals ----------------------------------------------------------
    for k, e in enumerate(sounding):
        iv = iv_of(e)
        if iv is None:
            continue
        diss = vclass(e, iv) == "dissonant"
        prev = sounding[k - 1] if k > 0 else None
        nxt = sounding[k + 1] if k + 1 < len(sounding) else None
        if diss and e.beat == 0:
            add("CP3.VERT.DOWNBEAT_DISSONANCE", "error", [e.bar], iv.name)
        elif diss and e.beat == 2 and e.dur == 1:
            # the third quarter (Fux pp.50-51; Jeppesen pp.123-124)
            if prev is None or prev.pitch is None or nxt is None or nxt.pitch is None:
                if prev is not None and prev.pitch is not None and melodic(prev.pitch, e.pitch)[0].size != 2:
                    add("CP3.VERT.THIRD_BEAT", "error", [e.bar], f"{iv.name} approached by skip")
                elif params.third_beat == "never":
                    add("CP3.VERT.THIRD_BEAT", "error", [e.bar], f"{iv.name} on the third quarter")
                else:
                    deferred.add("CP3.VERT.THIRD_BEAT")
            else:
                a_iv, a_d = melodic(prev.pitch, e.pitch)
                b_iv, b_d = melodic(e.pitch, nxt.pitch)
                passing = a_iv.size == 2 and b_iv.size == 2 and a_d == b_d
                kind = "lower" if a_d < 0 else "upper"
                # S&S p.59: a neighbour on the third quarter, used sparingly
                neighbour = (params.third_beat == "passing_or_neighbour" and a_iv.size == 2 and b_iv.size == 2
                             and a_d != b_d and params.dissonant_neighbour in ("both", kind))
                if params.double_neighbour and double_neighbour(k):
                    pass                                         # one of the two neighbours
                elif params.third_beat == "never":
                    add("CP3.VERT.THIRD_BEAT", "error", [e.bar], f"{iv.name} on the third quarter")
                elif not passing and not neighbour:
                    add("CP3.VERT.THIRD_BEAT", "error", [e.bar], f"{iv.name} on the third quarter is not a passing note")
                elif not ((consonant(prev) or double_passing(k, -1)) and (consonant(nxt) or double_passing(k, 1))
                          and (consonant(prev) or consonant(nxt))):
                    add("CP3.VERT.THIRD_BEAT", "error", [e.bar], f"{iv.name} on the third quarter without consonant neighbours")
        elif diss:
            # a weak quarter, or the second half of a penultimate bar of halves
            neighbours_ok = params.dissonant_neighbour if e.dur == 1 else "none"
            if prev is None or prev.pitch is None or nxt is None or nxt.pitch is None:
                if prev is not None and prev.pitch is not None and melodic(prev.pitch, e.pitch)[0].size != 2:
                    add("CP3.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached by skip")
                else:
                    deferred.add("CP3.VERT.WEAK_DISSONANCE")
                continue
            a_iv, a_d = melodic(prev.pitch, e.pitch)
            b_iv, b_d = melodic(e.pitch, nxt.pitch)
            if a_iv.size == 2 and b_iv.size == 2:
                if a_d == b_d:
                    continue                                     # passing note
                kind = "lower" if a_d < 0 else "upper"
                if neighbours_ok == "both" or neighbours_ok == kind:
                    continue
                add("CP3.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} is {'an upper' if kind == 'upper' else 'a lower'} neighbour note")
                continue
            if params.double_neighbour:
                dn = double_neighbour(k)
                if dn:
                    continue
                if dn is None:
                    deferred.add("CP3.VERT.WEAK_DISSONANCE")
                    continue
            down = cambiata(k, up=False) if e.dur == 1 else False
            up = cambiata(k, up=True) if e.dur == 1 else False
            if down:
                continue
            if up:
                add("CP3.CAMBIATA.UP", params.cambiata_up, [e.bar], f"{prev.pitch}-{e.pitch}-{nxt.pitch}")
                continue
            if down is None or up is None:
                deferred.add("CP3.VERT.WEAK_DISSONANCE")
                continue
            add("CP3.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached or left by skip")
        if iv.size == 1 and e.beat == 0 and (fragment or 0 < e.bar < n - 1):
            add("CP3.VERT.UNISON_DOWNBEAT", "error", [e.bar])
        if params.spacing_max_twelfth != "off" and iv.semis > 19:
            add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], iv.name)
        if iv.semis > params.spacing_warn_semis:
            add("CP1.SPACING.WIDE", "warning", [e.bar], iv.name)

    # The masters' cadence (cadence_lt_leap; Mozart in S&S p.70, Jeppesen p.126): the leading
    # tone comes on the next-to-last quarter of the penultimate bar, the line skips down a third
    # and leaps up a fourth to the final. The leading tone is then the cadential note.
    lt_escape = escape = None
    if params.cadence_lt_leap and not fragment:
        pen_q = [e for e in sounding if e.bar == n - 2]
        fin_q = [e for e in sounding if e.bar == n - 1]
        if len(pen_q) >= 2 and fin_q and None not in (pen_q[-2].pitch, pen_q[-1].pitch, fin_q[0].pitch):
            lt, esc, fn = pen_q[-2], pen_q[-1], fin_q[0]
            a_iv, a_d = melodic(lt.pitch, fn.pitch)
            b_iv, b_d = melodic(lt.pitch, esc.pitch)
            c_iv, c_d = melodic(esc.pitch, fn.pitch)
            if a_iv.size == 2 and a_d > 0 and b_iv.size == 3 and b_d < 0 and c_iv.size == 4 and c_d > 0:
                lt_escape, escape = lt, esc

    # ---- moves across the bar line (first-species motion rules) -------------
    similar_moves = total_moves = 0
    for k in range(len(sounding) - 1):
        e, f = sounding[k], sounding[k + 1]
        if e.pitch is None or f.pitch is None or cf[e.bar] is None or cf[f.bar] is None:
            continue
        if f.bar == e.bar:
            continue                      # the cantus holds: oblique motion, nothing to judge
        lo1, up1 = low_up(e)
        lo2, up2 = low_up(f)
        a, b = interval(lo1, up1), interval(lo2, up2)
        mo = motion(lo1, up1, lo2, up2)
        total_moves += 1
        if mo in ("similar", "parallel"):
            similar_moves += 1
        pc_b = perfect_class(b)
        if pc_b and mo in ("similar", "parallel"):
            kind = ("parallel" if perfect_class(a) == pc_b else "direct") + pc_b
            add("CP1.PERFECT.SIMILAR", "error", [e.bar, f.bar], f"{kind}: {a.name}->{b.name}")
        if pc_b and mo == "contrary" and perfect_class(a) == pc_b and params.consecutive_perfect_contrary != "off":
            add("CP1.PERFECT.CONSECUTIVE_CONTRARY", params.consecutive_perfect_contrary, [e.bar, f.bar], f"{a.name}->{b.name}")
        cpt_iv, cpt_d = melodic(e.pitch, f.pitch)
        cf_iv, cf_d = melodic(cf[e.bar], cf[f.bar])
        if (cpt_iv.size >= 3 and cf_iv.size >= 3 and cpt_d == cf_d and cpt_d != 0
                and any(x.semis > params.simultaneous_leap_max_semis and not (x.size == 8 and x.quality == "P")
                        for x in (cpt_iv, cf_iv))):
            add("CP1.LEAP.SIMULTANEOUS", "warning", [e.bar, f.bar], f"cpt {cpt_iv.name}, cf {cf_iv.name}")
        if pc_b in ("1", "8") and mo == "contrary" and a.semis > b.semis:
            if cpt_iv.size >= 3 and e is escape:
                pass                                     # the masters' cadence (cadence_lt_leap)
            elif cpt_iv.size >= 3:
                add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], f"cpt skips {cpt_iv.name}")
            elif cf_iv.size >= 3:
                add("CP1.PERFECT.LEAP_INTO_OCTAVE", "info", [e.bar, f.bar], "only the fixed cantus skips (tolerated)")
        is_final_pair = f.bar == n - 1 and not fragment
        if b.simple == 8 and b.size > 1 and a.size == b.size + 2 and mo == "contrary" and not is_final_pair:
            ui, ud = melodic(up1, up2)
            li, ld = melodic(lo1, lo2)
            if ui.size == 2 and ud < 0 and li.size == 2 and ld > 0:
                add("CP1.BATTUTA", "info", [e.bar, f.bar])
        for x, y in ((lo1, up2), (up1, lo2)):
            if x.step == y.step and x.alter != y.alter:
                add("CP1.CROSS_RELATION.CHROMATIC", "error", [e.bar, f.bar], f"{x}/{y}")
            else:
                xi = interval(x, y)
                if xi.simple in (4, 5) and xi.quality in ("A", "d") and not (xi.simple == 5 and xi.quality == "A"):
                    add("CP1.CROSS_RELATION.TRITONE", "info", [e.bar, f.bar], f"{x}/{y}")
        if params.overlap != "off" and lo1.midi <= up1.midi and lo2.midi <= up2.midi and lo1.midi != up1.midi:
            if lo2.midi > up1.midi or up2.midi < lo1.midi:
                add("CP1.OVERLAP", params.overlap, [e.bar, f.bar])

    # ---- the same perfect consonance with one or two notes between (S&S p.64) ----
    at = {(e.bar, e.beat): e for e in sounding}
    down = {e.bar: e for e in sounding if e.beat == 0}
    for i in range(n - 1):
        f = down.get(i + 1)
        b = iv_of(f)
        if b is None or not perfect_class(b):
            continue
        q2, q3, q4 = at.get((i, 1)), at.get((i, 2)), at.get((i, 3))
        if q2 is None or q3 is None or q4 is None or q3.dur != 1:
            continue                      # not a bar of quarters: the first-species rules judge it
        lo2, up2 = low_up(f)
        hit = False
        for src, why in ((q3, "third"), (q2, "second")):
            a = iv_of(src)
            if a is None:
                deferred.add("CP3.PERFECT.NEAR")
                continue
            if perfect_class(a) != perfect_class(b):
                continue
            lo1, up1 = low_up(src)
            if motion(lo1, up1, lo2, up2) not in ("similar", "parallel"):
                continue
            if why == "second":
                if q4.pitch is None:
                    deferred.add("CP3.PERFECT.NEAR")
                    continue
                if melodic(q4.pitch, f.pitch)[0].size < 3:
                    continue              # not emphasised by a leap
            if not hit:
                add("CP3.PERFECT.NEAR", params.near_perfects, [i, i + 1],
                    f"{a.name} on the {why} quarter -> {b.name} on the next downbeat")
                hit = True

    # ---- the same perfect consonance on too many downbeats (S&S pp.64-65) ----
    if params.downbeat_perfect_run != "off":
        run, prev_pc = 0, None
        for i in range(n):
            v = iv_of(down.get(i))
            pc = perfect_class(v) if v is not None else None
            run = run + 1 if pc and pc == prev_pc else (1 if pc else 0)
            prev_pc = pc
            if run == 3:
                add("CP3.PERFECT.DOWNBEAT_RUN", params.downbeat_perfect_run, [i - 2, i], f"three downbeats on a {pc}")

    # ---- the counterpoint as a melody ---------------------------------------
    notes = [(e.bar, e.pitch) for e in sounding]
    melodic_rules(notes, sounding, n, complete, replace(params, double_leap_strict="off"), add)
    # Jeppesen p.119: no two skips in one direction in quarters, even when they outline a triad
    # (two skips that do not outline one are already MEL.LEAP.CONSECUTIVE_SAME_DIR).
    if params.double_leap_strict != "off":
        for k in range(len(notes) - 2):
            p, q, r = notes[k][1], notes[k + 1][1], notes[k + 2][1]
            if None in (p, q, r):
                continue
            (iv1, d1), (iv2, d2) = melodic(p, q), melodic(q, r)
            if iv1.size >= 3 and iv2.size >= 3 and d1 == d2 and d1 != 0 and accepted_outline(p, q, r):
                add("MEL.LEAP.CONSECUTIVE_STRICT", params.double_leap_strict, [notes[k][0], notes[k + 2][0]], f"{p}-{q}-{r}")

    if params.repeat == "inherit":
        reps = 0
        for k in range(len(notes) - 1):
            (i, p), (j, q) = notes[k], notes[k + 1]
            if p is None or q is None:
                continue
            if p.midi == q.midi and p.dia == q.dia:
                reps += 1
                if k > 0 and notes[k - 1][1] is not None and notes[k - 1][1].midi == p.midi:
                    add("MEL.REPEAT.TRIPLE", "error", [notes[k - 1][0], j])
        if reps > params.max_repetitions_total:
            add("MEL.REPEAT.COUNT", "warning", [0, n - 1], f"{reps} repetitions")
    else:
        for k in range(len(notes) - 1):
            (i, p), (j, q) = notes[k], notes[k + 1]
            if p is not None and q is not None and p.midi == q.midi and p.dia == q.dia:
                add("CP3.MEL.REPEAT", params.repeat, [i, j], f"{p} repeated")

    for k in range(len(sounding) - 1):
        e, f = sounding[k], sounding[k + 1]
        if e.pitch is None or f.pitch is None or e.dur != 1:
            continue
        iv, d = melodic(e.pitch, f.pitch)
        # an upward skip from an accented quarter (Jeppesen p.120)
        if e.beat in (0, 2) and iv.size >= 3 and d > 0:
            add("CP3.MEL.SKIP_UP_FROM_ACCENTED", params.skip_up_accented, [e.bar, f.bar], f"{e.pitch} up to {f.pitch}")
        # a third down from a weak quarter, then a step up (Jeppesen p.121 n.)
        if e.beat in (1, 3) and iv.size == 3 and d < 0 and params.weak_third_down != "off":
            g = sounding[k + 2] if k + 2 < len(sounding) else None
            if g is None or g.pitch is None:
                if g is not None or fragment:
                    deferred.add("CP3.MEL.LOWER_THIRD_RECOVERY")
                continue
            iv2, d2 = melodic(f.pitch, g.pitch)
            if not (iv2.size == 2 and d2 > 0):
                add("CP3.MEL.LOWER_THIRD_RECOVERY", params.weak_third_down, [e.bar, g.bar], f"{e.pitch}-{f.pitch}-{g.pitch}")

    # a skip in the direction of a run of four or more stepwise notes (S&S p.65)
    if params.leap_after_run != "off":
        for k in range(3, len(notes) - 1):
            seg = [notes[j][1] for j in range(k - 3, k + 2)]
            if None in seg:
                continue
            moves = [melodic(seg[j], seg[j + 1]) for j in range(4)]
            d = moves[0][1]
            if d != 0 and all(m[0].size == 2 and m[1] == d for m in moves[:3]) \
                    and moves[3][0].size >= 3 and moves[3][1] == d:
                add("CP3.MEL.LEAP_AFTER_RUN", params.leap_after_run, [notes[k - 3][0], notes[k + 1][0]],
                    f"{seg[0]}..{seg[3]} then {seg[4]}")

    if complete:
        if total_moves and similar_moves / total_moves > params.similar_share_suggest:
            add("CP1.MOTION.SIMILAR_SHARE", "suggestion", [0, n - 1], f"{similar_moves}/{total_moves} similar or parallel")
        mids = [p.midi for _, p in notes]
        top = max(mids)
        cf_m = [p.midi for p in cf]
        if notes[mids.index(top)][0] == cf_m.index(max(cf_m)):
            add("CP1.CLIMAX.COINCIDENT", "suggestion", [notes[mids.index(top)][0]])
        run = 0
        for i in range(n):
            e = down.get(i) or next((x for x in sounding if x.bar == i), None)
            crossed = e is not None and e.pitch is not None and low_up(e)[0].midi > low_up(e)[1].midi
            run = run + 1 if crossed else 0
            if run == params.crossing_suggest_bars + 1:
                add("CP1.CROSSING.EXTENDED", "suggestion", [i - run + 1, i])

    # ---- mode membership --------------------------------------------------------
    pen = [e for e in sounding if e.bar == n - 2]
    last_pen = pen[-1] if pen else None
    if lt_escape is not None:
        last_pen = lt_escape                             # the masters' cadence (cadence_lt_leap)
    for e in sounding:
        p = e.pitch
        if p is None or p.alter == 0:
            continue
        if p.step == "B" and p.alter == -1:
            continue
        cadential = final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1
        # the sharp on the last note of the penultimate bar, or earlier in that bar when the last
        # note is the same raised leading tone (S&S p.68)
        if cadential and not fragment and e.bar == n - 2 and last_pen is not None \
                and last_pen.pitch is not None and last_pen.pitch.step == p.step and last_pen.pitch.alter == 1:
            continue
        if params.key_raised_degrees and key_raised(p, final):
            continue                      # a scale note of the key (Prout sections 186, 219-220)
        if p.alter == 1 and p.step in "CFG":
            add("CP1.MODE.FICTA_NONCADENTIAL", "warning", [e.bar], str(p))
        else:
            add("CP1.MODE.CHROMATIC", "error", [e.bar], str(p))

    if fragment:
        return F, deferred

    # ---- opening, cadence and close ---------------------------------------------
    first = sounding[0] if sounding else None
    if first is not None and first.pitch is not None and cf[0] is not None:
        iv = iv_of(first)
        allowed = ("1", "5", "8") if cf_position == "lower" else ("1", "8")
        imperfect_ok = params.open_imperfect_after_rest and opening_rest and classify(iv) == "imperfect"
        if perfect_class(iv) not in allowed and not imperfect_ok \
                and not (params.open_tonic_chord and tonic_chord_open(low_up(first)[0], iv, final)):
            add("CP3.OPEN.INTERVAL", "error", [0], iv.name)
    else:
        deferred.add("CP3.OPEN.INTERVAL")
    fin = down.get(n - 1)
    # the masters' Phrygian close on a fifth (phrygian_fifth_close; Jeppesen p.112 rule 2)
    phr = (params.phrygian_fifth_close and final == "E" and cf_position == "lower" and fin is not None
           and fin.pitch is not None and iv_of(fin).quality == "P" and iv_of(fin).simple == 5)
    if fin is not None and fin.pitch is not None:
        if perfect_class(iv_of(fin)) not in params.closing_classes and not phr:
            add("CP1.CLOSE.INTERVAL", "error", [n - 1], iv_of(fin).name)
    else:
        deferred.add("CP1.CLOSE.INTERVAL")
    if last_pen is not None and last_pen.pitch is not None and fin is not None and fin.pitch is not None:
        pen_iv = iv_of(last_pen)
        want = ("M", 3) if phr else ("M", 6) if cf_position == "lower" else ("m", 3)
        unraised = "m" if cf_position == "lower" else "M"  # accepted where the raise is optional (gran-lectures)
        ok_q = pen_iv.quality == want[0] or (params.leading_tone != "error" and pen_iv.quality == unraised)
        if not (ok_q and pen_iv.simple == want[1]):
            add("CP1.CAD.PENULT_INTERVAL", "error", [n - 2], f"{pen_iv.name}, expected {want[0]}{want[1]} (or compound)")
        civ, _ = melodic(last_pen.pitch, fin.pitch)
        if civ.size != 2:
            add("CP1.CAD.APPROACH", "error", [n - 2, n - 1], f"counterpoint moves {civ.name} into the final")
        if final in CADENTIAL_RAISE and last_pen.pitch.step == CADENTIAL_RAISE[final] and last_pen.pitch.alter == 0:
            add("CP1.CAD.LEADING_TONE", params.leading_tone, [n - 2], f"{last_pen.pitch} should be raised")
    else:
        deferred.update({"CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE"})
    lt_pc = (P(final + "4").midi - 1) % 12
    if last_pen is not None and last_pen.pitch is not None and last_pen.pitch.midi % 12 == lt_pc:
        k = sounding.index(last_pen)
        if k > 0 and sounding[k - 1].pitch is not None:
            liv, ld = melodic(sounding[k - 1].pitch, last_pen.pitch)
            if liv.size >= 3 and ld > 0:
                add("MEL.LEADING_TONE.SKIP_UP", params.lt_skip_up, [sounding[k - 1].bar, n - 2], f"{sounding[k - 1].pitch} up to {last_pen.pitch}")
    if complete:
        top = max(p.midi for _, p in notes)
        if top % 12 == lt_pc:
            add("MEL.CLIMAX.LEADING_TONE", "warning", [notes[[p.midi for _, p in notes].index(top)][0]])
    else:
        deferred.update({"MEL.CLIMAX.LEADING_TONE", "MEL.RANGE.AMBITUS", "MEL.CLIMAX.REPEATED", "CP1.MOTION.SIMILAR_SHARE",
                         "MEL.STEPWISE.SHARE", "CP1.CLIMAX.COINCIDENT", "CP1.CROSSING.EXTENDED"})
    return F, deferred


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
        extra = {k: (tuple(v) if isinstance(v, list) else v) for k, v in fx.get("params", {}).items()}
        prm = profile_params(fx.get("profile", "strict-fux-2v"), extra)
        found, deferred = analyse3(fx["final"], cf, parse_bars(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False), prm)
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["bar"]) for e in fx.get("expect", [])}
        ok = got == exp
        if "deferred" in fx:
            ok = ok and set(fx["deferred"]) <= deferred
        if not ok:
            failures += 1
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if "deferred" in fx and not set(fx["deferred"]) <= deferred:
                print("    not deferred:", sorted(set(fx["deferred"]) - deferred))
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "--analyse":
        final, cf, cpt, pos = sys.argv[2], parse_line(sys.argv[3]), parse_bars(sys.argv[4]), sys.argv[5]
        prof = sys.argv[6] if len(sys.argv) > 6 else "strict-fux-2v"
        frag = len(sys.argv) > 7 and sys.argv[7] == "fragment"
        f, d = analyse3(final, cf, cpt, pos, fragment=frag, params=profile_params(prof))
        for x in sorted(f, key=lambda x: x.bars):
            print(x.severity.ljust(10), x.rule.ljust(34), x.bars, x.detail)
        print("deferred:", sorted(d))
    else:
        sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else "fixtures/third-species.json") else 0)
