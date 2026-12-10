#!/usr/bin/env python3
"""
Punctus fifth-species (florid counterpoint) reference checker (research aid, stage 6 of the roadmap).

Like the first- to fourth-species checkers, this is NOT the application engine. It is a small,
dependency-free executable version of docs/rulebook-fifth-species.md, used to prove that every
fixture in fixtures/fifth-species.json produces exactly the findings the rulebook says it should.
The TypeScript engine must later reproduce these results; the JSON fixtures are the shared contract.

It reuses the theory layer of fs_reference.py, the melodic rules of ss_reference.py and the
suspension forms of s4_reference.py unchanged.

Usage:
    python3 -I tools/s5_reference.py fixtures/fifth-species.json
    python3 -I tools/s5_reference.py --analyse D "D4 F4 ..." "r/2 A4/2 | ~/4 G4/4 F4/8 E4/8 ... | D5/1" lower [profile]

Counterpoint notation: bars separated by "|". Each token is "x/d", where x is a pitch, "r" (a
rest), "~" (the previous note tied over) or "_" (a note not yet entered), and d is the value:
1 whole, 2 half, 2. dotted half, 4 quarter, 8 eighth. A bar holds eight eighths.
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import (  # noqa: E402
    classify_over,
    bass_dominant_close, key_raised, tonic_chord_open, tonic_pc,
    CADENTIAL_RAISE, Finding, P, Params, Pitch, classify, interval, melodic, motion, perfect_class,
)
from ss_reference import melodic_rules  # noqa: E402
from s4_reference import lt_up, susp_form  # noqa: E402


@dataclass
class Params5(Params):
    """First-species parameters (inherited) plus the fifth-species ones (rulebook §5).
    The defaults are the strict-fux-2v profile."""
    # Added 2026-12-10 for the prout profile: a dissonant suspension of the leading tone may
    # resolve up by step to the tonic (Prout sections 255, 298). Off: every suspension steps down.
    lt_suspension_up: bool = False
    # CP5.RHYTHM.OPEN_REST: begin after a rest (Fux Figs.82-89; S&S p.107 "preferable").
    open_rest: str = "suggestion"              # off | suggestion | warning
    # CP5.RHYTHM.WHOLE: no whole note before the last bar (S&S p.101).
    whole: str = "warning"                     # off | suggestion | warning
    # CP5.RHYTHM.SHORT_LONG: two quarters at the start of a bar, then a half not tied over
    # (S&S p.103 Ex.5-4 "must not"; Jeppesen p.140 rule 3d; Fux p.67 "advice").
    short_long: str = "error"                  # off | suggestion | warning | error
    # CP5.RHYTHM.UNIFORM: one note value for longer than this many eighths (S&S pp.102-104: the two-bar
    # limit, here two and a half bars). Eighths count as quarters. 0 = off.
    uniform_max: int = 20
    uniform: str = "warning"                   # off | suggestion | warning
    # CP5.RHYTHM.REPEAT: the same mixed rhythm in two bars in a row (S&S p.103 Ex.5-7).
    rhythm_repeat: str = "suggestion"          # off | suggestion
    # CP5.EIGHTH.COUNT: one pair of eighths per bar (S&S p.103; Cherubini p.19 Rule XXX allows two).
    eighth_count: str = "error"                # suggestion | warning | error
    # CP5.RHYTHM.PLACE: four eighths on the second half of a bar, counted as one group
    # (Prout sections 304-305). Off: eighths come in pairs.
    four_eighths: bool = False
    # CP5.EIGHTH.MOTION: a leap into the first eighth (S&S p.103 "very occasionally").
    eighth_leap_in: str = "suggestion"         # off | suggestion | warning
    # ...the second eighth above the first, then turning down (Jeppesen p.94).
    eighth_upper_neighbour: str = "off"        # off | suggestion | warning
    # CP5.SUSP.DECORATION: an upward leap from the suspension (S&S p.104 "less smooth").
    decoration_leap_up: str = "suggestion"     # off | suggestion | warning
    # CP5.SUSP.EARLY_RESOLUTION: resolution on the second quarter (used by Fux; S&S p.104
    # "not recommended"; Jeppesen pp.143, 148 "wrong", "positively not in the style").
    early_resolution: str = "suggestion"       # off | suggestion | warning | error
    # The fourth-species suspension forms (rulebook-fourth-species.md §5).
    susp_9_8: str = "suggestion"
    susp_2_1: str = "warning"
    susp_4_5: str = "suggestion"
    susp_7_8: str = "error"
    susp_altered: str = "off"
    # CP5.VERT.WEAK_DISSONANCE: a dissonant half after a quarter (Jeppesen p.142).
    half_after_quarter: str = "error"          # off | warning | error
    # which dissonant neighbour quarters are allowed (Jeppesen p.144: the upper one before a
    # half or whole note; Fux shows none).
    dissonant_neighbour: str = "lower_or_upper_before_long"   # none | lower | lower_or_upper_before_long | both (S&S)
    # CP5.VERT.THIRD_QUARTER: "passing" = Fux's licence (as in third species); "after_half_descending"
    # = Jeppesen p.143-144.
    third_quarter: str = "passing"
    # The masters' allowance (the project owner, 2026-12-09; rule-profile-comparison.md section 10):
    # also a dissonant neighbour on the third quarter after an accented half, between consonances
    # (Zarlino in Gauldin 16c p.284).
    third_quarter_neighbour: bool = False
    cambiata_up: str = "error"                 # CP3.CAMBIATA.UP
    # CP5.VERT.UNISON: a weak unison left by skip (S&S p.106).
    unison_exit: str = "warning"               # off | suggestion | warning
    # CP5.PERFECT.ACCENTED: the same perfect class on two downbeats with only a half between
    # (S&S p.106). Octaves "should not occur"; fifths "must not be emphasised".
    accented_octaves: str = "warning"          # off | suggestion | warning | error
    accented_fifths: str = "warning"           # off | suggestion | warning
    # CP5.PERFECT.AFTERBEAT: the same perfect class on the third quarter before a consonant
    # syncopation shortened to a quarter and on the quarter after it, reached by a leap
    # (S&S p.106, Ex.5-15 "should be avoided").
    afterbeat_perfects: str = "warning"        # off | suggestion | warning
    # CP3.PERFECT.NEAR (third species; S&S p.106: each value follows the rules of its species).
    near_perfects: str = "error"               # off | warning | error
    # CP5.MEL.LEAP_FROM_QUARTER: a leap of a fifth or more out of a quarter or eighth
    # (S&S p.107 "a half before a large leap").
    leap_from_quarter: str = "suggestion"      # off | suggestion | warning
    # CP5.CAD.SUSPENSION: the penultimate bar holds a suspension into the leading tone, which may
    # be decorated (S&S p.107; Fux Figs.82-89; Cherubini p.19 Rule XXXIII).
    cad_suspension: str = "warning"
    # CP5.OPEN.INTERVAL: an imperfect consonance after an opening rest (Jeppesen p.125).
    open_imperfect_after_rest: bool = False
    # CP5.MEL.REPEAT. "inherit" keeps the first-species repetition rules.
    repeat: str = "error"                      # error | warning | inherit
    mel_leap_severity: str = "warning"
    ambitus_warn_semis: int = 17
    lt_skip_up: str = "warning"
    # MEL.INTERVAL.FORBIDDEN for a descending minor sixth (open question Q56; the maintainer
    # 2026-12-08): Fux writes it (Figs.57, 75), so a warning here, off in fux-literal.
    minor_sixth_down: str = "warning"
    # CP4.PERFECT.SUSPENDED where the dissonance is a 4-5 suspension below and the perfects are
    # fifths (open question Q57; the maintainer 2026-12-08): Fux writes it (Fig.76).
    suspended_fifths_4_5: str = "warning"


PROFILES5 = {
    "strict-fux-2v": {},
    "fux-literal": {
        "minor_sixth_down": "off",
        "suspended_fifths_4_5": "off",
        "closing_classes": ("1", "5", "8"),
        "short_long": "suggestion",
        "uniform": "off",
        "rhythm_repeat": "off",
        "eighth_count": "warning",
        "decoration_leap_up": "off",
        "early_resolution": "off",
        "susp_9_8": "off",
        "susp_2_1": "off",
        "susp_4_5": "off",
        "half_after_quarter": "off",
        "dissonant_neighbour": "lower",   # Q59: Fux Fig.86 (lower voice, bar 7)
        "unison_exit": "off",
        "afterbeat_perfects": "off",
        "accented_octaves": "off",
        "accented_fifths": "off",
        "near_perfects": "off",
        "leap_from_quarter": "off",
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
        "consecutive_perfect_contrary": "error",
        "overlap": "warning",
        "crossing_suggest_bars": 0,
        # quarters follow third species (p.105): both dissonant neighbours (pp.58-59), a third-quarter
        # neighbour used sparingly (p.59), the upward cambiata (p.63)
        "dissonant_neighbour": "both",
        "third_quarter": "passing_or_neighbour",
        "cambiata_up": "off",
        # the whole note is "confined to the last measure" (p.101; profile audit 2026-12-10)
        "whole": "error",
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
        # quarters as in third species (section 295); the suspended leading tone may rise (section 298); four
        # eighths on the second half (sections 304-305); a second pair of eighths is not advisable (section 301); the bass
        # may leap from the dominant to the tonic at the close (section 309)
        "dissonant_neighbour": "both",
        "third_quarter": "passing_or_neighbour",
        "cambiata_up": "off",
        "lt_suspension_up": True,
        "four_eighths": True,
        "eighth_count": "warning",
        "cadence_bass_dominant": True,
        # "The first species can only be employed against the last note of the subject" (section 292)
        "whole": "error",
    },
    "renaissance-vocal": {
        # Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
        "spacing_max_twelfth": "warning",
        # The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md section 10)
        "phrygian_fifth_close": True,
        "third_quarter_neighbour": True,
        "minor_sixth_down": "error",
        "suspended_fifths_4_5": "error",
        "open_rest": "off",
        "whole": "off",
        "short_long": "warning",
        "uniform": "suggestion",
        "eighth_count": "warning",
        "eighth_leap_in": "warning",
        "eighth_upper_neighbour": "warning",
        "early_resolution": "error",
        "susp_9_8": "error",
        "susp_2_1": "error",
        "susp_4_5": "error",
        "susp_altered": "warning",
        "third_quarter": "after_half_descending",
        "accented_fifths": "suggestion",
        "near_perfects": "warning",
        "cad_suspension": "suggestion",
        "open_imperfect_after_rest": True,
        "mel_leap_severity": "suggestion",
    },
}


def profile_params(name: str, extra: dict = None) -> Params5:
    prm = replace(Params5(), **PROFILES5[name])
    return replace(prm, **(extra or {}))


DUR = {"1": 8, "2.": 6, "2": 4, "4": 2, "8": 1}
VALUE_NAME = {8: "whole note", 6: "dotted half", 4: "half note", 2: "quarter", 1: "eighth"}


@dataclass(eq=False)
class Ev:
    bar: int          # 0-based bar index
    pos: int          # start within the bar, in eighths (0..7)
    dur: int          # length in eighths: 1, 2, 4, 6 or 8
    pitch: Pitch      # None = rest or not yet entered
    rest: bool = False
    tied: bool = False   # held over from the previous note (no new attack)
    token: str = ""


def parse_bars(s: str):
    return [b.split() for b in s.split("|")]


def events_from(bars):
    """Returns (events, value_errors). value_errors: list of (bar, token)."""
    evs, bad, prev = [], [], None
    for i, toks in enumerate(bars):
        pos = 0
        for t in toks:
            x, _, d = t.partition("/")
            dur = DUR.get(d)
            if dur is None:
                bad.append((i, t))
                dur = 3 if d == "4." else 2
            if x == "~":
                pitch = prev.pitch if prev is not None and not prev.rest else None
                e = Ev(i, pos, dur, pitch, tied=True, token=t)
            elif x == "r":
                e = Ev(i, pos, dur, None, rest=True, token=t)
            else:
                e = Ev(i, pos, dur, None if x in ("_", "?") else P(x), token=t)
            evs.append(e)
            prev = e
            pos += dur
    return evs, bad


def same(p: Pitch, q: Pitch):
    return p is not None and q is not None and p.midi == q.midi and p.dia == q.dia


def analyse5(final: str, cf, bars, cf_position: str, fragment: bool = False, params: Params5 = None,
             floor=None, floor_tritone: bool = False):
    """cf: list of Pitch (or None). bars: list of token lists (see parse_bars).
    Returns (findings, deferred_rule_ids). Bar numbers in findings are 1-based."""
    params = params or Params5()
    F, deferred = [], set()
    n = len(cf)
    evs, bad_values = events_from(bars)

    def add(rule, sev, bar_list, detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, tuple(b + 1 for b in bar_list), detail))

    def low_up(e: Ev):
        c = cf[e.bar]
        return (c, e.pitch) if cf_position == "lower" else (e.pitch, c)

    def iv_of(e: Ev):
        if e is None or e.pitch is None or e.bar >= n or cf[e.bar] is None:
            return None
        lo, up = low_up(e)
        return interval(lo, up)

    def vclass(e, iv):
        if floor is None or e.bar >= len(floor):
            return classify(iv)
        return classify_over(iv, cf[e.bar], e.pitch, floor[e.bar], floor_tritone)

    def diss(e: Ev):
        iv = iv_of(e)
        return iv is not None and vclass(e, iv) == "dissonant"

    def consonant(e: Ev):
        iv = iv_of(e)
        return iv is not None and vclass(e, iv) != "dissonant"

    complete = not fragment and all(e.pitch is not None or e.rest for e in evs) and len(bars) == n
    in_bar = {i: [e for e in evs if e.bar == i] for i in range(len(bars))}
    at = {(e.bar, e.pos): e for e in evs}
    index = {id(e): k for k, e in enumerate(evs)}

    def before(e):
        k = index[id(e)]
        return evs[k - 1] if k > 0 else None

    def after(e):
        k = index[id(e)]
        return evs[k + 1] if k + 1 < len(evs) else None

    # ---- rhythm and texture ------------------------------------------------
    for i, t in bad_values:
        add("CP5.RHYTHM.VALUE", "error", [i], f"{t}: the values are whole, half, dotted half, quarter and eighth")
    for i, toks in enumerate(bars):
        bar = in_bar[i]
        total = sum(e.dur for e in bar)
        if i == n - 1 and not fragment:
            if len(bar) != 1 or bar[0].dur != 8 or bar[0].rest:
                add("CP5.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note")
            elif bar[0].tied:
                add("CP5.RHYTHM.LAST_BAR", "error", [i], "the final is struck, not tied over")
            continue
        if total != 8:
            add("CP5.RHYTHM.BAR", "error", [i], f"the bar holds {total} eighths, not 8")
        pairs = 0
        quad = set()
        if params.four_eighths:
            run = [e for e in bar if not e.rest and e.dur == 1 and 4 <= e.pos <= 7]
            if len(run) == 4:
                quad = {id(e) for e in run}
                pairs += 1
        for e in bar:
            if id(e) in quad:
                continue
            if e.rest:
                if not (i == 0 and e.pos == 0 and e.dur in (4, 2)):
                    add("CP5.RHYTHM.REST", "error", [i], "only a half or quarter rest at the start of the first bar")
                continue
            why = None
            if e.dur == 8 and e.pos == 0:
                add("CP5.RHYTHM.WHOLE", params.whole, [i], "a whole note before the last bar")
            elif e.dur == 6 and e.pos != 0:
                why = "a dotted half begins a bar"
            elif e.dur == 4 and e.pos not in (0, 4):
                why = "a half note begins on the first or third quarter"
            elif e.dur in (2, 3) and e.pos % 2:
                why = "a quarter begins on a quarter"
            elif e.dur == 1:
                nxt, prv = after(e), before(e)
                if e.pos in (2, 6) and nxt is not None and nxt.bar == i and nxt.dur == 1:
                    pairs += 1
                elif e.pos in (3, 7) and prv is not None and prv.bar == i and prv.dur == 1 and prv.pos == e.pos - 1:
                    pass
                else:
                    why = "eighths come in pairs on the second or fourth quarter"
            if why:
                add("CP5.RHYTHM.PLACE", "error", [i], f"{e.token}: {why}")
        if pairs > 1:
            add("CP5.EIGHTH.COUNT", params.eighth_count, [i], f"{pairs} pairs of eighths in one bar")
    if not fragment and evs and not evs[0].rest:
        add("CP5.RHYTHM.OPEN_REST", params.open_rest, [0], "begin after a rest")

    # ties: a half on the third quarter tied over the bar line into a half or a quarter
    # (Jeppesen p.141 rule 5a; S&S p.103)
    for e in evs:
        if not e.tied:
            continue
        p = before(e)
        if p is None or p.rest:
            add("CP5.TIE.VALUE", "error", [e.bar], "nothing to tie from")
        elif e.bar == n - 1 and not fragment:
            continue          # CP5.RHYTHM.LAST_BAR
        elif e.pos != 0 or p.pos != 4 or p.dur != 4:
            add("CP5.TIE.VALUE", "error", [e.bar], "only a half on the third quarter is tied, over the bar line")
        elif e.dur not in (4, 2):
            add("CP5.TIE.VALUE", "error", [e.bar], f"a half tied to a {VALUE_NAME.get(e.dur, 'note')}: tie it to a half or a quarter")

    # two quarters, then a half that is not tied over (S&S p.103 Ex.5-4; Jeppesen p.140 rule 3d; Fux p.67)
    for i in range(len(bars)):
        if not fragment and i >= n - 2:
            continue          # the cadence (S&S p.107, Ex.5-20)
        e0, e2, e4 = at.get((i, 0)), at.get((i, 2)), at.get((i, 4))
        if e0 is None or e2 is None or e4 is None or e0.rest or e0.tied:
            continue
        if e0.dur != 2 or e2.dur > 2 or e4.dur != 4 or e4.rest:
            continue
        if None in (e0.pitch, e2.pitch, e4.pitch):
            deferred.add("CP5.RHYTHM.SHORT_LONG")
            continue
        nxt = after(e4)
        if nxt is None:
            if fragment:
                deferred.add("CP5.RHYTHM.SHORT_LONG")
            continue
        if nxt.pitch is None and not nxt.tied and not nxt.rest:
            deferred.add("CP5.RHYTHM.SHORT_LONG")
        elif not nxt.tied:
            add("CP5.RHYTHM.SHORT_LONG", params.short_long, [i], "two quarters, then a half not tied over")

    # one value for too long (S&S pp.102-104); eighths count as quarters
    if params.uniform_max:
        body = [e for e in evs if not e.rest and (fragment or e.bar < n - 1)]
        k = 0
        while k < len(body):
            if body[k].pitch is None:
                deferred.add("CP5.RHYTHM.UNIFORM")    # a note not yet entered ends the run
                k += 1
                continue
            v = 2 if body[k].dur == 1 else body[k].dur
            j, length = k, 0
            while j < len(body) and body[j].pitch is not None and (2 if body[j].dur == 1 else body[j].dur) == v:
                length += body[j].dur
                j += 1
            if length > params.uniform_max and v != 8:
                add("CP5.RHYTHM.UNIFORM", params.uniform, [body[k].bar, body[j - 1].bar],
                    f"{length / 8:g} bars of {VALUE_NAME[v]}s")
            k = j

    # the same mixed rhythm in two bars in a row (S&S Ex.5-7)
    def pattern(i):
        return tuple((e.pos, e.dur, e.tied, e.rest) for e in in_bar.get(i, []))
    last_body = len(bars) - (0 if fragment else 1)
    for i in range(last_body - 1):
        if any(e.pitch is None and not e.rest for e in in_bar.get(i, []) + in_bar.get(i + 1, [])):
            continue
        a, b = pattern(i), pattern(i + 1)
        if a == b and len({d for _, d, _, _ in a}) > 1:
            add("CP5.RHYTHM.REPEAT", params.rhythm_repeat, [i, i + 1], "the same rhythm twice in a row")

    sounding = [e for e in evs if not e.rest]
    attacks = [e for e in sounding if not e.tied]
    s_index = {id(e): k for k, e in enumerate(sounding)}

    def s_prev(e):
        k = s_index[id(e)]
        return sounding[k - 1] if k > 0 else None

    def s_next(e):
        k = s_index[id(e)]
        return sounding[k + 1] if k + 1 < len(sounding) else None

    def anticipation(e):
        """An unaccented quarter approached by step from above and struck again by the next note
        (Jeppesen p.94, pp.148-149)."""
        if e.dur != 2 or e.pos not in (2, 6) or e.tied:
            return False
        p, q = s_prev(e), s_next(e)
        if p is None or q is None or p.pitch is None or e.pitch is None or q.tied:
            return False
        iv, d = melodic(p.pitch, e.pitch)
        return iv.size == 2 and d < 0 and same(e.pitch, q.pitch)

    def anticipation_open(e):
        """Could e still be an anticipation, once the empty note before it is entered?"""
        if e.dur != 2 or e.pos not in (2, 6) or e.tied:
            return False
        p, q = s_prev(e), s_next(e)
        return (p is not None and q is not None and p.pitch is None and e.pitch is not None
                and not q.tied and same(e.pitch, q.pitch))

    # ---- eighths (S&S p.103; Jeppesen pp.93-94; Cherubini p.19 Rule XXX) ----
    for e in sounding:
        if e.dur != 1 or e.pitch is None:
            continue
        p, q = s_prev(e), s_next(e)
        first = e.pos in (2, 6)
        if first and p is not None and p.pitch is not None and melodic(p.pitch, e.pitch)[0].size > 2:
            add("CP5.EIGHTH.MOTION", params.eighth_leap_in, [e.bar], f"a leap into {e.pitch}")
        if q is not None and q.pitch is not None:
            iv, d = melodic(e.pitch, q.pitch)
            if iv.size != 2:
                add("CP5.EIGHTH.MOTION", "error", [e.bar], f"{e.pitch} to {q.pitch}: an eighth moves on by step")
            elif first and d > 0:
                r = s_next(q)
                if r is not None and r.pitch is not None and melodic(q.pitch, r.pitch)[1] < 0:
                    add("CP5.EIGHTH.MOTION", params.eighth_upper_neighbour, [e.bar], f"{e.pitch}-{q.pitch}-{r.pitch}: the upper eighth turns back")

    # ---- suspensions (tied dissonances on the downbeat) ---------------------
    judged = set()            # ids of resolutions and decorations judged here
    forms = {}                # bar -> suspension form
    suspensions = {}          # bar -> (preparation, resolution)
    for e in evs:
        if not e.tied or e.pos != 0 or e.pitch is None or e.bar >= n or cf[e.bar] is None or not diss(e):
            continue
        if not fragment and e.bar == n - 1:
            continue
        prep = before(e)
        if prep is not None and diss(prep):
            continue          # reported on the preparation (CP5.VERT.WEAK_DISSONANCE)
        res = at.get((e.bar, 4))
        decor = [x for x in in_bar[e.bar] if e.pos < x.pos < 4]
        if res is None or res.pitch is None or any(x.pitch is None for x in decor):
            deferred.add("CP5.SUSP.RESOLUTION")
            continue
        judged.add(id(res))
        judged.update(id(x) for x in decor)
        iv = iv_of(e)
        step, d = melodic(e.pitch, res.pitch)
        if step.size == 2 and d < 0 and not diss(res):
            for x in decor:
                if x.dur >= 2 and diss(x):
                    add("CP5.SUSP.DECORATION", "error", [e.bar], f"{x.pitch} ({iv_of(x).name}): a decorating quarter must be consonant")
            if decor:
                liv, ld = melodic(e.pitch, decor[0].pitch)
                if liv.size > 2 and ld > 0:
                    add("CP5.SUSP.DECORATION", params.decoration_leap_up, [e.bar], f"{e.pitch} leaps up to {decor[0].pitch}")
        elif lt_up(e.pitch, res.pitch, final, params) and not diss(res):
            forms[e.bar] = "LT"   # the leading tone rising to the tonic (Prout section 298)
            suspensions[e.bar] = (prep, res)
            continue
        else:
            d0 = decor[0] if decor else None
            # a quarter, or (Q58, Fux Fig.85) the first of two eighths, on the second quarter
            early = d0 is not None and d0.dur in (1, 2) and melodic(e.pitch, d0.pitch)[0].size == 2 \
                and melodic(e.pitch, d0.pitch)[1] < 0 and not diss(d0)
            if early:
                add("CP5.SUSP.EARLY_RESOLUTION", params.early_resolution, [e.bar], f"{iv.name} resolves on the second quarter")
                judged.discard(id(res))   # the note on the third quarter is judged as any other
                res = d0
            else:
                if diss(res) and step.size == 2 and d < 0:
                    why = f"to a dissonance ({iv_of(res).name})"
                else:
                    why = "up" if d > 0 else "by skip" if step.size > 2 else "not at all"
                add("CP5.SUSP.RESOLUTION", "error", [e.bar], f"{iv.name} resolves {why}; it must step down to a consonance")
                continue
        form = susp_form(e.pitch, cf[e.bar])
        forms[e.bar] = form
        suspensions[e.bar] = (prep, res)
        sev = {"9-8": params.susp_9_8, "2-1": params.susp_2_1, "4-5": params.susp_4_5, "7-8": params.susp_7_8}.get(form)
        if sev:
            add("CP4.SUSP.KIND", sev, [e.bar], f"a {form} suspension")
        if iv.quality in ("A", "d", "AA", "dd"):
            add("CP4.SUSP.ALTERED", params.susp_altered, [e.bar], f"{iv.name} ({form})")

    # the same perfect consonance before and after a suspension (Fux p.57; S&S p.84)
    for i, (prep, res) in suspensions.items():
        a, b = iv_of(prep), iv_of(res)
        if a is not None and b is not None and perfect_class(a) and perfect_class(a) == perfect_class(b):
            sev = params.suspended_fifths_4_5 if perfect_class(a) == "5" and forms.get(i) == "4-5" else "error"
            if sev == "off":
                continue
            add("CP4.PERFECT.SUSPENDED", sev, [i - 1, i], f"{a.name}, then {b.name}: the dissonance does not separate them")

    # ---- other dissonances ----------------------------------------------------
    def cambiata(e, up):
        """Is e the dissonance of a cambiata? True, False or None (not decidable yet)."""
        prev, n1 = s_prev(e), s_next(e)
        if e.dur != 2 or prev is None or n1 is None:
            return False
        if prev.pitch is None or n1.pitch is None:
            return None
        a_iv, a_d = melodic(prev.pitch, e.pitch)
        b_iv, b_d = melodic(e.pitch, n1.pitch)
        sign = 1 if up else -1
        if not (a_iv.size == 2 and a_d == sign and b_iv.size == 3 and b_d == sign):
            return False
        if not consonant(prev) or not consonant(n1):
            return False
        n2 = s_next(n1)       # its third note may be a half (Jeppesen pp.144-145)
        if n2 is None:
            return None if fragment else False
        if n2.pitch is None:
            return None
        c_iv, c_d = melodic(n1.pitch, n2.pitch)
        return c_iv.size == 2 and c_d == -sign

    for e in sounding:
        if e.tied or id(e) in judged or e.pitch is None:
            continue
        iv = iv_of(e)
        if iv is None or vclass(e, iv) != "dissonant":
            continue
        if e.pos == 0:
            if not fragment and e.bar == n - 1:
                continue      # the final is judged by the close rules
            before = s_prev(e)
            if before is not None and before.pitch is None:
                deferred.add("CP5.VERT.DOWNBEAT_DISSONANCE")   # the note before may still be tied over
                continue
            add("CP5.VERT.DOWNBEAT_DISSONANCE", "error", [e.bar], f"{iv.name} struck, not tied over from a consonance")
            continue
        prev, nxt = s_prev(e), s_next(e)
        if nxt is not None and nxt.tied:
            add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} tied over: a suspension is prepared by a consonance")
            continue
        if prev is None or prev.pitch is None:
            deferred.add("CP5.VERT.WEAK_DISSONANCE")
            continue
        a_iv, a_d = melodic(prev.pitch, e.pitch)
        if e.dur == 1:
            if a_iv.size != 2 and e.pos in (2, 6):
                add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} on an eighth approached by skip")
            continue          # eighths move on by step (CP5.EIGHTH.MOTION)
        if nxt is None or nxt.pitch is None:
            if a_iv.size != 2:
                add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached by skip")
            else:
                deferred.add("CP5.VERT.WEAK_DISSONANCE")
            continue
        b_iv, b_d = melodic(e.pitch, nxt.pitch)
        passing = a_iv.size == 2 and b_iv.size == 2 and a_d == b_d
        if e.dur >= 4:
            # a weak half: second-species rules (Jeppesen p.142)
            if not passing:
                why = "approached by skip" if a_iv.size != 2 else "left by skip" if b_iv.size != 2 else "a neighbour note, not a passing note"
                add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} on a half {why}")
            elif prev.dur <= 2:
                add("CP5.VERT.WEAK_DISSONANCE", params.half_after_quarter, [e.bar], f"{iv.name} on a half after a quarter")
            continue
        if e.pos == 4:
            # the third quarter (Fux pp.50-51; Jeppesen pp.143-144)
            if params.third_quarter == "after_half_descending":
                ok = passing and a_d < 0 and prev.pos == 0 and prev.dur == 4 and prev.bar == e.bar
                why = "only a descending passing note after an accented half"
            elif params.third_quarter == "passing_or_neighbour":
                # S&S p.59 (third species, which governs quarters, p.105): a neighbour too, sparingly
                kind = "lower" if a_d < 0 else "upper"
                neighbour = (a_iv.size == 2 and b_iv.size == 2 and a_d != b_d
                             and params.dissonant_neighbour in ("both", kind))
                ok = (passing or neighbour) and consonant(prev) and consonant(nxt)
                why = "only a passing or neighbour note between consonances"
            else:
                ok = passing and consonant(prev) and consonant(nxt)
                why = "only a passing note between consonances"
            if (not ok and params.third_quarter_neighbour and a_iv.size == 2 and b_iv.size == 2 and a_d != b_d
                    and prev.pos == 0 and prev.dur == 4 and prev.bar == e.bar and consonant(prev) and consonant(nxt)):
                ok = True                                # the masters' neighbour after an accented half
            if not ok:
                add("CP5.VERT.THIRD_QUARTER", "error", [e.bar], f"{iv.name} on the third quarter: {why}")
            continue
        if passing or anticipation(e):
            continue
        if a_iv.size == 2 and b_iv.size == 2:
            kind = "lower" if a_d < 0 else "upper"
            allowed = params.dissonant_neighbour
            if allowed == "lower_or_upper_before_long" and (kind == "lower" or nxt.dur >= 4):
                continue
            if allowed == "lower" and kind == "lower":
                continue
            if allowed == "both":
                continue
            add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} is {'an upper' if kind == 'upper' else 'a lower'} neighbour note")
            continue
        down_c, up_c = cambiata(e, up=False), cambiata(e, up=True)
        if down_c:
            continue
        if up_c:
            add("CP3.CAMBIATA.UP", params.cambiata_up, [e.bar], f"{prev.pitch}-{e.pitch}-{nxt.pitch}")
            continue
        if down_c is None or up_c is None:
            deferred.add("CP5.VERT.WEAK_DISSONANCE")
            continue
        add("CP5.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached or left by skip")

    # unisons (S&S p.106) and spacing
    for e in sounding:
        iv = iv_of(e)
        if iv is None:
            continue
        if iv.size == 1 and not e.tied:
            if e.pos == 0 and (fragment or 0 < e.bar < n - 1):
                add("CP5.VERT.UNISON", "error", [e.bar], "a unison struck on the downbeat")
            elif e.pos != 0:
                q = s_next(e)
                if q is not None and q.pitch is not None and not q.tied and melodic(e.pitch, q.pitch)[0].size > 2:
                    add("CP5.VERT.UNISON", params.unison_exit, [e.bar], "a unison left by skip")
        if params.spacing_max_twelfth != "off" and iv.semis > 19:
            add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], iv.name)
        if iv.semis > params.spacing_warn_semis:
            add("CP1.SPACING.WIDE", "warning", [e.bar], iv.name)

    # ---- moves across the bar line where the counterpoint is struck ---------------
    for f in attacks:
        if f.pos != 0 or f.bar == 0 or f.pitch is None or f.bar >= n:
            continue
        e = s_prev(f)
        if e is None or e.pitch is None or e.bar != f.bar - 1 or cf[e.bar] is None or cf[f.bar] is None:
            continue
        lo1, up1 = low_up(e)
        lo2, up2 = low_up(f)
        a, b = interval(lo1, up1), interval(lo2, up2)
        mo = motion(lo1, up1, lo2, up2)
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
        bass_v = (params.cadence_bass_dominant and not fragment and f.bar == n - 1 and cf_position == "upper"
                  and bass_dominant_close(e.pitch, f.pitch, final))
        if pc_b in ("1", "8") and mo == "contrary" and a.semis > b.semis and cpt_iv.size >= 3 and not bass_v:
            add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], f"cpt skips {cpt_iv.name}")

    # cross relations at every change of cantus note
    for i in range(min(len(bars), n) - 1):
        e = in_bar[i][-1] if in_bar[i] else None
        f = in_bar[i + 1][0] if in_bar.get(i + 1) else None
        if e is None or f is None or e.pitch is None or f.pitch is None or cf[i] is None or cf[i + 1] is None:
            continue
        lo1, up1 = low_up(e)
        lo2, up2 = low_up(f)
        for x, y in ((lo1, up2), (up1, lo2)):
            if x.step == y.step and x.alter != y.alter:
                add("CP1.CROSS_RELATION.CHROMATIC", "error", [i, i + 1], f"{x}/{y}")

    # ---- perfect consonances close together -----------------------------------
    # afterbeat fifths and octaves around a consonant syncopation shortened to a quarter: good
    # only when the second is reached by step (5 6-5); avoided after a leap (S&S p.106, Exx.5-14, 5-15)
    for i in range(min(len(bars), n) - 1):
        p, t, q = at.get((i, 4)), at.get((i + 1, 0)), at.get((i + 1, 2))
        if p is None or t is None or q is None or p.dur != 4 or not t.tied or t.dur != 2 or q.tied or q.dur != 2 \
                or t.pitch is None:
            continue
        a, b = iv_of(p), iv_of(q)
        if a is None or b is None or not perfect_class(a) or perfect_class(a) != perfect_class(b):
            continue
        if melodic(t.pitch, q.pitch)[0].size > 2:
            add("CP5.PERFECT.AFTERBEAT", params.afterbeat_perfects, [i, i + 1], f"{a.name}, then {b.name} after a leap, one quarter between")

    for i in range(min(len(bars), n) - 1):
        f = at.get((i + 1, 0))
        if f is None or f.tied or f.rest or f.pitch is None or cf[i + 1] is None:
            continue
        b = iv_of(f)
        pc_b = perfect_class(b)
        if not pc_b:
            continue
        lo2, up2 = low_up(f)
        # on two downbeats with only a half between (S&S p.106)
        d0, h = at.get((i, 0)), at.get((i, 4))
        if d0 is not None and h is not None and d0.dur == 4 and h.dur == 4 and d0.pitch is not None \
                and h.pitch is not None and perfect_class(iv_of(d0)) == pc_b:
            lo1, up1 = low_up(d0)
            if motion(lo1, up1, lo2, up2) in ("similar", "parallel"):
                if pc_b in ("1", "8"):
                    add("CP5.PERFECT.ACCENTED", params.accented_octaves, [i, i + 1], f"{iv_of(d0).name} and {b.name} with only a half between")
                elif melodic(h.pitch, f.pitch)[0].size > 2:
                    add("CP5.PERFECT.ACCENTED", params.accented_fifths, [i, i + 1], f"{iv_of(d0).name} and {b.name}, the second reached by a leap")
        # on the third or second quarter, then on the downbeat (third species; S&S p.106)
        last = s_prev(f)
        for src, why in ((at.get((i, 4)), "third"), (at.get((i, 2)), "second")):
            if src is None or src.dur != 2 or src.tied or src.pitch is None:
                continue
            a = iv_of(src)
            if perfect_class(a) != pc_b:
                continue
            lo1, up1 = low_up(src)
            if motion(lo1, up1, lo2, up2) not in ("similar", "parallel"):
                continue
            if why == "second" and (last is None or last.pitch is None or melodic(last.pitch, f.pitch)[0].size < 3):
                continue
            add("CP3.PERFECT.NEAR", params.near_perfects, [i, i + 1], f"{a.name} on the {why} quarter -> {b.name} on the next downbeat")
            break

    # ---- the counterpoint as a melody: the struck notes ---------------------------
    notes = [(e.bar, e.pitch) for e in attacks]

    pen_bar = n - 2

    def pen_note():
        """The cadential note: the last note of the penultimate bar, or the one before an
        anticipation of the final."""
        evs_pen = [e for e in sounding if e.bar == pen_bar]
        if not evs_pen:
            return None
        last = evs_pen[-1]
        fin = at.get((n - 1, 0))
        if anticipation(last) and fin is not None and same(last.pitch, fin.pitch) and s_prev(last) is not None:
            return s_prev(last)
        return last

    def add_melodic(rule, sev, bar_list, detail=""):
        # the stepwise cadential descent to the raised leading tone (as in fourth species)
        if rule == "MEL.OUTLINE.TRITONE" and not fragment and bar_list[-1] == pen_bar:
            p = pen_note()
            if p is not None and p.pitch is not None and final in CADENTIAL_RAISE \
                    and p.pitch.step == CADENTIAL_RAISE[final] and p.pitch.alter == 1:
                return
        add(rule, sev, bar_list, detail)

    melodic_rules(notes, attacks, n, complete, params, add_melodic)

    for k in range(len(attacks) - 1):
        e, f = attacks[k], attacks[k + 1]
        if e.pitch is None or f.pitch is None:
            continue
        iv, _ = melodic(e.pitch, f.pitch)
        if e.dur <= 2 and iv.size >= 5:
            add("CP5.MEL.LEAP_FROM_QUARTER", params.leap_from_quarter, [e.bar, f.bar], f"{iv.name} from a {VALUE_NAME.get(e.dur, 'short note')}")

    if params.repeat == "inherit":
        reps = 0
        for k in range(len(notes) - 1):
            (i, p), (j, q) = notes[k], notes[k + 1]
            if same(p, q):
                reps += 1
                if k > 0 and same(notes[k - 1][1], p):
                    add("MEL.REPEAT.TRIPLE", "error", [notes[k - 1][0], j])
        if reps > params.max_repetitions_total:
            add("MEL.REPEAT.COUNT", "warning", [0, n - 1], f"{reps} repetitions")
    else:
        for e in attacks:
            p = s_prev(e)
            if p is None or not same(p.pitch, e.pitch):
                continue
            if anticipation(p):
                continue
            if anticipation_open(p):
                deferred.add("CP5.MEL.REPEAT")   # an anticipation waits for the note before it
                continue
            how = "tie it over" if e.pos == 0 else "repeated"
            add("CP5.MEL.REPEAT", params.repeat, [p.bar, e.bar], f"{e.pitch} struck again; {how}")

    if complete:
        mids = [p.midi for _, p in notes]
        top = max(mids)
        cf_m = [p.midi for p in cf]
        if notes[mids.index(top)][0] == cf_m.index(max(cf_m)):
            add("CP1.CLIMAX.COINCIDENT", "suggestion", [notes[mids.index(top)][0]])
        run = 0
        for i in range(n):
            e = at.get((i, 0)) if at.get((i, 0)) is not None and not at[(i, 0)].rest else (in_bar[i][-1] if in_bar[i] else None)
            crossed = e is not None and e.pitch is not None and low_up(e)[0].midi > low_up(e)[1].midi
            run = run + 1 if crossed else 0
            if run == params.crossing_suggest_bars + 1:
                add("CP1.CROSSING.EXTENDED", "suggestion", [i - run + 1, i])

    # ---- mode membership --------------------------------------------------------
    cad = pen_note() if not fragment else None
    for e in attacks:
        p = e.pitch
        if p is None or p.alter == 0:
            continue
        if p.step == "B" and p.alter == -1:
            continue
        cadential = final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1
        # the sharp on the cadential note, or earlier in the penultimate bar when the cadential
        # note is the same raised leading tone (as in third species, S&S p.68)
        if cadential and cad is not None and e.bar == pen_bar and cad.pitch is not None \
                and cad.pitch.step == p.step and cad.pitch.alter == 1:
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
    first = attacks[0] if attacks else None
    opening_rest = bool(evs) and evs[0].rest
    if first is not None and first.pitch is not None and cf[first.bar] is not None:
        iv = iv_of(first)
        allowed = ("1", "5", "8") if cf_position == "lower" else ("1", "8")
        imperfect_ok = params.open_imperfect_after_rest and opening_rest and classify(iv) == "imperfect"
        if perfect_class(iv) not in allowed and not imperfect_ok \
                and not (params.open_tonic_chord and tonic_chord_open(low_up(first)[0], iv, final)):
            add("CP5.OPEN.INTERVAL", "error", [first.bar], iv.name)
    else:
        deferred.add("CP5.OPEN.INTERVAL")
    fin = at.get((n - 1, 0))
    # the masters' Phrygian close on a fifth (phrygian_fifth_close; Jeppesen p.112 rule 2)
    phr = (params.phrygian_fifth_close and final == "E" and cf_position == "lower" and fin is not None
           and fin.pitch is not None and iv_of(fin).quality == "P" and iv_of(fin).simple == 5)
    if fin is not None and fin.pitch is not None:
        if perfect_class(iv_of(fin)) not in params.closing_classes and not phr:
            add("CP1.CLOSE.INTERVAL", "error", [n - 1], iv_of(fin).name)
    else:
        deferred.add("CP1.CLOSE.INTERVAL")
    if cad is not None and cad.pitch is not None and fin is not None and fin.pitch is not None:
        pen = iv_of(cad)
        want = ("M", 3) if phr else ("M", 6) if cf_position == "lower" else ("m", 3)
        unraised = "m" if cf_position == "lower" else "M"  # accepted where the raise is optional (gran-lectures)
        ok_q = pen.quality == want[0] or (params.leading_tone != "error" and pen.quality == unraised)
        # the lower counterpoint's dominant leap to the tonic (cadence_bass_dominant; Prout section 309)
        bass_v = (params.cadence_bass_dominant and cf_position == "upper"
                  and bass_dominant_close(cad.pitch, fin.pitch, final))
        if not (ok_q and pen.simple == want[1]) and not bass_v:
            add("CP1.CAD.PENULT_INTERVAL", "error", [pen_bar], f"{pen.name}, expected {want[0]}{want[1]} (or compound)")
        civ, _ = melodic(cad.pitch, fin.pitch)
        if civ.size != 2 and not bass_v:
            add("CP1.CAD.APPROACH", "error", [pen_bar, n - 1], f"counterpoint moves {civ.name} into the final")
        if final in CADENTIAL_RAISE and cad.pitch.step == CADENTIAL_RAISE[final] and cad.pitch.alter == 0:
            add("CP1.CAD.LEADING_TONE", params.leading_tone, [pen_bar], f"{cad.pitch} should be raised")
        pd = at.get((pen_bar, 0))
        if pd is not None and pd.dur != 8:
            good = ("7-6",) if cf_position == "lower" else ("2-3", "9-10")
            if forms.get(pen_bar) not in good:
                add("CP5.CAD.SUSPENSION", params.cad_suspension, [pen_bar],
                    f"{'a ' + forms[pen_bar] if pen_bar in forms else 'no'} suspension; expected {' or '.join(good)}")
    else:
        deferred.update({"CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE", "CP5.CAD.SUSPENSION"})
    lt_pc = (P(final + "4").midi - 1) % 12
    if cad is not None and cad.pitch is not None and cad.pitch.midi % 12 == lt_pc and not cad.tied:
        p = s_prev(cad)
        if p is not None and p.pitch is not None:
            liv, ld = melodic(p.pitch, cad.pitch)
            if liv.size >= 3 and ld > 0:
                add("MEL.LEADING_TONE.SKIP_UP", params.lt_skip_up, [p.bar, pen_bar], f"{p.pitch} up to {cad.pitch}")
    if complete:
        top = max(p.midi for _, p in notes)
        if top % 12 == lt_pc:
            add("MEL.CLIMAX.LEADING_TONE", "warning", [notes[[p.midi for _, p in notes].index(top)][0]])
    else:
        deferred.update({"MEL.CLIMAX.LEADING_TONE", "MEL.RANGE.AMBITUS", "MEL.CLIMAX.REPEATED", "MEL.STEPWISE.SHARE",
                         "CP1.CLIMAX.COINCIDENT", "CP1.CROSSING.EXTENDED"})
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
        found, deferred = analyse5(fx["final"], cf, parse_bars(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False), prm)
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
        f, d = analyse5(final, cf, cpt, pos, fragment=frag, params=profile_params(prof))
        for x in sorted(f, key=lambda x: x.bars):
            print(x.severity.ljust(10), x.rule.ljust(30), x.bars, x.detail)
        print("deferred:", sorted(d))
    else:
        sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else "fixtures/fifth-species.json") else 0)
