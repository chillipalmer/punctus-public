#!/usr/bin/env python3
"""
Punctus second-species (2:1) reference checker (research aid, stage 1 of the post-MVP roadmap).

Like tools/fs_reference.py, this is NOT the application engine. It is a small, dependency-free
executable version of docs/rulebook-second-species.md, used to prove that every fixture in
fixtures/second-species.json produces exactly the findings the rulebook says it should. The
TypeScript engine must later reproduce these results; the JSON fixtures are the shared contract.

It reuses the theory layer of fs_reference.py (pitch, interval, motion, consonance) unchanged.

Usage:
    python3 -I tools/ss_reference.py fixtures/second-species.json
    python3 -I tools/ss_reference.py --analyse D "D4 F4 ..." "r A4 | A4 B4 | ... | D5" lower [profile]

Counterpoint notation: bars separated by "|". A bar holds two half notes, or one whole note.
"r" is a half rest (first bar only). "_" is a note not yet entered.

Ternary 3:1 (rulebook §8): a fixture with "ratio": [3, 1] holds three half notes per bar against a
dotted-whole cantus, or one dotted whole note. Beat 0 is the downbeat; beats 1 and 2 are weak.
"""
import json
import os
import sys
from dataclasses import dataclass, field, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import (  # noqa: E402
    classify_over,
    CADENTIAL_RAISE, Finding, P, Params, Pitch, accepted_outline, classify, dim_leap_returns,
    flat_mixed, interval, key_raised, melodic, motion, perfect_class, tonic_chord_open,
)


@dataclass
class Params2(Params):
    """First-species parameters (inherited) plus the second-species ones (rulebook §5)."""
    # CP2.PERFECT.ACCENTED: the same perfect class on successive downbeats, both voices moving
    # the same way (Fux p.43; Jeppesen p.117; S&S pp.41-42; Cherubini pp.13-14).
    accented_perfects: str = "error"           # error | warning | off
    # A leap of at least this generic size between the downbeat and the weak beat of the first
    # bar saves accented perfects and direct perfects (Fux pp.43-44, Figs.27-32). 0 = never saved.
    accented_save_leap: int = 4
    # S&S pp.41-42 (Ex.2-7): accented fifths or octaves are occasionally justified when the second
    # is approached by step in contrary motion and continued by step in the same direction.
    accented_save_step: bool = False
    # CP2.PERFECT.ACCENTED_DIRECT: a perfect consonance on a downbeat reached by similar motion
    # from the previous downbeat (Fux p.44, Figs.31-32).
    accented_direct: str = "error"             # error | warning | off
    # CP2.PERFECT.AFTERBEAT: the same perfect class on successive weak beats (Cherubini p.14 finds
    # fault with it; S&S p.42 allows it unless sequential; Fux is silent).
    afterbeat_perfects: str = "off"            # off | suggestion | warning
    # CP2.UNISON.WEAK_EXIT (Jeppesen pp.116-117; S&S p.41): a weak-beat unison should be left
    # by step in the direction opposite to its approach.
    weak_unison_exit: str = "suggestion"       # off | suggestion | warning   (left by step, same direction)
    weak_unison_skip: str = "warning"          # off | suggestion | warning   (left by skip)
    # CP2.CAD.PENULT_FIFTH (Fux p.42 Fig.25, p.46; Cherubini p.14): a fifth on the downbeat of the
    # penultimate bar when the fifth is diatonic.
    penult_fifth: str = "warning"              # off | suggestion | warning | error
    # CP2.RHYTHM.WHOLE_NOTE: which bars may hold a whole note instead of two half notes
    # (Jeppesen p.114: the two before the last; S&S p.39: the penultimate).
    whole_note_bars: tuple = ("penultimate",)  # subset of ("penultimate", "antepenultimate")
    # CP2.MEL.REPEAT (Jeppesen p.114; S&S p.42). "inherit" keeps the first-species repetition rules.
    repeat: str = "error"                      # error | warning | inherit
    # CP2.DOWNBEAT.SAME_RUN (S&S p.41): no more than three bars in a row start with the same interval.
    downbeat_same_run: int = 3
    downbeat_same_run_severity: str = "suggestion"   # off | suggestion
    # CP2.MEL.LEAP_ACROSS_BAR (S&S p.43, p.46): a leap from weak to strong beat should be followed
    # by a change of direction.
    leap_across_bar: str = "suggestion"        # off | suggestion
    # Severity of the first-species leap rules (MEL.LEAP.RECOVERY, MEL.LEAP.CONSECUTIVE_SAME_DIR,
    # MEL.LEAP.OUTLINE_NO_TURN) and of MEL.LEADING_TONE.SKIP_UP in second species. Fux's own
    # Fig.35 breaks all four, so the fux-literal profile lowers them (rulebook §3.6).
    mel_leap_severity: str = "warning"         # warning | suggestion
    # A line of half notes covers more ground: Fux's own Fig.37 spans an eleventh. The warning
    # moves from beyond a tenth (first species) to beyond an eleventh [P]; the error stays at a twelfth.
    ambitus_warn_semis: int = 17
    lt_skip_up: str = "warning"                # off | suggestion | warning
    # MEL.INTERVAL.FORBIDDEN for a descending minor sixth (open question Q56, extended to second
    # species 2026-12-08): Fux writes it in Figs.41 and 42, so a warning here, off in fux-literal.
    minor_sixth_down: str = "warning"          # off | warning | error
    # Ternary 3:1 (rulebook §8). Which weak beats (2 = the middle note, 3 = the last) may hold a
    # passing dissonance: Fux p.49 and the Gran lectures, the middle note only; S&S pp.76-77, either
    # weak beat; Jeppesen p.119, none (every half note consonant).
    ternary_dissonant_beats: tuple = (2,)
    # Added 2026-12-10 for the prout profile. CP2.VERT.WEAK_DISSONANCE: a dissonant neighbour
    # (auxiliary) note on a weak beat, in 2:1 and 3:1 (Prout sections 171, 237). Fux, S&S and
    # Jeppesen allow only passing notes in second species.
    dissonant_neighbour: str = "none"          # none | lower | both
    # A weak-beat dissonance reached by step from the downbeat and left by a third in the other
    # direction, to a note a step from that downbeat (Prout sections 165-166; counterpoint above).
    passing_leap_third: bool = False
    # 3:1 changing notes: the second and third notes step to one side of the next downbeat and
    # leap a third to the other, then resolve to it by step; either may be dissonant (Prout 237).
    changing_notes: bool = False


# Profiles for second species (rulebook §5). Each is a set of overrides on Params2().
PROFILES2 = {
    "strict-fux-2v": {},
    "fux-literal": {
        "closing_classes": ("1", "5", "8"),
        "penult_fifth": "error",
        "whole_note_bars": (),
        "repeat": "inherit",
        "downbeat_same_run_severity": "off",
        "leap_across_bar": "off",
        "mel_leap_severity": "suggestion",
        "outline_dissonant": "off",
        "minor_sixth_down": "off",
        # Fux's Fig.46 leaves a weak-beat unison by a skip of a fifth (bar 1 to 2).
        "weak_unison_skip": "suggestion",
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
        # accented perfects "as a rule ... avoided", occasionally justified (pp.41-42); no saving skip
        "accented_perfects": "warning",
        "accented_save_leap": 0,
        "accented_save_step": True,
        # a perfect between downbeats reached by similar motion: "no new problems" (p.42)
        "accented_direct": "off",
        # the leading tone on the second half of the penultimate bar; no fifth asked for (p.42)
        "penult_fifth": "off",
        # 3:1: a passing dissonance on either weak beat (pp.76-77)
        "ternary_dissonant_beats": (2, 3),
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
        # accented fifths and octaves are forbidden with no saving leap (section 174); the penultimate fifth
        # is not asked for (section 184); 3:1 allows a passing note on either weak beat (section 237)
        "accented_perfects": "error",
        "accented_save_leap": 0,
        "accented_direct": "off",
        "penult_fifth": "off",
        "ternary_dissonant_beats": (2, 3),
        # auxiliary notes (section 171), the passing note left by a third (sections 165-166), changing notes (section 237)
        "dissonant_neighbour": "both",
        "passing_leap_third": True,
        "changing_notes": True,
    },
    "renaissance-vocal": {
        # Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
        "spacing_max_twelfth": "warning",
        # The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md section 10)
        "phrygian_fifth_close": True,
        "minor_sixth_down": "error",
        "accented_perfects": "warning",
        "accented_save_leap": 0,
        "accented_direct": "off",
        "penult_fifth": "off",
        "whole_note_bars": ("penultimate", "antepenultimate"),
        "downbeat_same_run_severity": "off",
        "leap_across_bar": "off",
        "ternary_dissonant_beats": (),
    },
}


def profile_params(name: str, extra: dict = None) -> Params2:
    prm = replace(Params2(), **PROFILES2[name])
    return replace(prm, **(extra or {}))


@dataclass
class Ev:
    bar: int          # 0-based bar index
    beat: int         # 0 = downbeat, 1 = weak beat (second half note), 2 = third half note (3:1)
    pitch: Pitch      # None = rest or not yet entered
    rest: bool = False
    whole: bool = False


def parse_bars(s: str):
    """'r A4 | A4 B4 | ... | D5' -> list of bars, each a list of tokens."""
    return [b.split() for b in s.split("|")]


def events_from(bars, beats=2):
    evs = []
    for i, toks in enumerate(bars):
        if len(toks) == 1:
            t = toks[0]
            evs.append(Ev(i, 0, None if t in ("_", "?") else P(t), whole=True))
        else:
            for beat, t in enumerate(toks[:beats]):
                rest = t == "r"
                evs.append(Ev(i, beat, None if t in ("r", "_", "?") else P(t), rest=rest))
    return evs


def changing_figure(sounding, k) -> bool:
    """changing_notes (Prout section 237): in 3:1, the second and third notes of a bar (x, y) lie a
    step either side of the next downbeat z, a third apart; x is reached by step from the downbeat
    w and leaps on to y in the same direction; y returns to z by step. sounding[k] is x or y."""
    e = sounding[k]
    i = k if e.beat == 1 else k - 1 if e.beat == 2 else None
    if i is None or i < 1 or i + 2 >= len(sounding):
        return False
    w, x, y, z = sounding[i - 1], sounding[i], sounding[i + 1], sounding[i + 2]
    if any(v.pitch is None for v in (w, x, y, z)) or w.beat != 0 or x.beat != 1 or y.beat != 2 or z.beat != 0:
        return False
    a, ad = melodic(w.pitch, x.pitch)
    b, bd = melodic(x.pitch, y.pitch)
    c, cd = melodic(y.pitch, z.pitch)
    return (a.size == 2 and b.size == 3 and c.size == 2 and ad == bd and cd == -bd
            and min(x.pitch.midi, y.pitch.midi) < z.pitch.midi < max(x.pitch.midi, y.pitch.midi))


def analyse2(final: str, cf, bars, cf_position: str, fragment: bool = False, params: Params2 = None,
             beats: int = 2, floor=None, floor_tritone: bool = False):
    """cf: list of Pitch (or None). bars: list of token lists (see parse_bars).
    beats: half notes per bar, 2 (2:1) or 3 (ternary 3:1, rulebook §8).
    Returns (findings, deferred_rule_ids). Bar numbers in findings are 1-based."""
    params = params or Params2()
    F, deferred = [], set()
    n = len(cf)
    evs = events_from(bars, beats)
    ternary = beats == 3
    halves = "three half notes" if ternary else "two half notes"

    def add(rule, sev, bar_list, detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, tuple(b + 1 for b in bar_list), detail))

    def low_up(e: Ev):
        c = cf[e.bar]
        return (c, e.pitch) if cf_position == "lower" else (e.pitch, c)

    def iv_of(e: Ev):
        if e.pitch is None or cf[e.bar] is None:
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

    complete = not fragment and all(e.pitch is not None or e.rest for e in evs) and len(bars) == n

    # ---- rhythm and texture ------------------------------------------------
    for i, toks in enumerate(bars):
        last = i == n - 1 and not fragment
        if last:
            if len(toks) != 1:
                add("CP2.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one note")
            continue
        if "r" in toks[1:] or ("r" in toks and i > 0) or (len(toks) == 1 and toks[0] == "r"):
            add("CP2.RHYTHM.REST", "error", [i], "only the first half of the first bar may be a rest")
        if len(toks) == 1:
            kind = "penultimate" if i == n - 2 else "antepenultimate" if i == n - 3 else None
            if fragment or kind not in params.whole_note_bars:
                add("CP2.RHYTHM.WHOLE_NOTE", "error", [i], f"{halves} expected")
        elif len(toks) != beats:
            add("CP2.RHYTHM.WHOLE_NOTE", "error", [i], f"{halves} expected")

    sounding = [e for e in evs if not e.rest]

    # ---- verticals ----------------------------------------------------------
    for k, e in enumerate(sounding):
        iv = iv_of(e)
        if iv is None:
            continue
        diss = vclass(e, iv) == "dissonant"
        if diss and (e.beat == 0):
            add("CP2.VERT.DOWNBEAT_DISSONANCE", "error", [e.bar], iv.name)
        if diss and e.beat >= 1 and ternary and (e.beat + 1) not in params.ternary_dissonant_beats:
            where = "middle" if e.beat == 1 else "last"
            add("CP2.TERNARY.DISSONANT_BEAT", "error", [e.bar], f"{iv.name} on the {where} note of the bar")
        elif diss and e.beat >= 1:
            prev = sounding[k - 1] if k > 0 else None
            nxt = sounding[k + 1] if k + 1 < len(sounding) else None
            if prev is None or prev.pitch is None or nxt is None or nxt.pitch is None:
                if prev is not None and prev.pitch is not None and melodic(prev.pitch, e.pitch)[0].size != 2:
                    add("CP2.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached by skip")
                else:
                    deferred.add("CP2.VERT.WEAK_DISSONANCE")
            else:
                a_iv, a_d = melodic(prev.pitch, e.pitch)
                b_iv, b_d = melodic(e.pitch, nxt.pitch)
                nb_ok = params.dissonant_neighbour == "both" or (params.dissonant_neighbour == "lower" and a_d < 0)
                if ternary and params.changing_notes and changing_figure(sounding, k):
                    pass                  # Prout's changing notes (section 237)
                elif (params.passing_leap_third and not ternary and cf_position == "lower" and a_iv.size == 2
                      and b_iv.size == 3 and a_d != b_d and melodic(prev.pitch, nxt.pitch)[0].size == 2):
                    pass                  # Prout sections 165-166
                elif a_iv.size != 2 or b_iv.size != 2:
                    add("CP2.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached or left by skip")
                elif a_d != b_d and not nb_ok:
                    add("CP2.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} is a neighbour note, not a passing note")
        if iv.size == 1 and e.beat == 0 and (fragment or 0 < e.bar < n - 1):
            add("CP2.VERT.UNISON_DOWNBEAT", "error", [e.bar])
        if params.spacing_max_twelfth != "off" and iv.semis > 19:
            add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], iv.name)
        if iv.semis > params.spacing_warn_semis:
            add("CP1.SPACING.WIDE", "warning", [e.bar], iv.name)

    # ---- weak-beat unisons (Jeppesen pp.116-117; S&S p.41) --------------------
    for k, e in enumerate(sounding):
        iv = iv_of(e)
        if iv is None or iv.size != 1 or e.beat == 0 or k == 0:
            continue                      # an opening unison after the rest is a beginning, not a weak-beat unison
        prev = sounding[k - 1] if k > 0 else None
        nxt = sounding[k + 1] if k + 1 < len(sounding) else None
        if nxt is None or nxt.pitch is None:
            deferred.add("CP2.UNISON.WEAK_EXIT")
            continue
        out_iv, out_d = melodic(e.pitch, nxt.pitch)
        if out_iv.size >= 3:
            add("CP2.UNISON.WEAK_EXIT", params.weak_unison_skip, [e.bar, nxt.bar], f"left by a skip of a {out_iv.name}")
        elif prev is not None and prev.pitch is not None:
            in_iv, in_d = melodic(prev.pitch, e.pitch)
            if in_d == out_d and in_d != 0:
                add("CP2.UNISON.WEAK_EXIT", params.weak_unison_exit, [e.bar, nxt.bar], "left by step in the same direction as its approach")

    # ---- moves between successive notes -------------------------------------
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
            if cpt_iv.size >= 3:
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
        # overlap without crossing (S&S p.19)
        if params.overlap != "off" and lo1.midi <= up1.midi and lo2.midi <= up2.midi and lo1.midi != up1.midi:
            if lo2.midi > up1.midi or up2.midi < lo1.midi:
                add("CP1.OVERLAP", params.overlap, [e.bar, f.bar])

    # ---- downbeat to downbeat (Fux pp.42-44; Jeppesen p.117; S&S pp.41-42; Cherubini pp.13-14) ----
    down = {e.bar: e for e in sounding if e.beat == 0}
    weak = {}                             # the last weak-beat note of each bar
    for e in sounding:
        if e.beat >= 1:
            weak[e.bar] = e
    inner = {}                            # every note of each bar, in order
    for e in sounding:
        inner.setdefault(e.bar, []).append(e)
    for i in range(n - 1):
        e, f = down.get(i), down.get(i + 1)
        if e is None or f is None or e.pitch is None or f.pitch is None or cf[i] is None or cf[i + 1] is None:
            continue
        lo1, up1 = low_up(e)
        lo2, up2 = low_up(f)
        a, b = interval(lo1, up1), interval(lo2, up2)
        pc_b = perfect_class(b)
        if not pc_b:
            continue
        mo = motion(lo1, up1, lo2, up2)
        if mo not in ("similar", "parallel"):
            continue
        w = weak.get(i)
        if w is not None and any(x.pitch is None for x in inner[i]):
            deferred.add("CP2.PERFECT.ACCENTED")
            continue
        # the move into the second downbeat is already judged by CP1.PERFECT.SIMILAR
        if w is not None and w.pitch is not None:
            wl, wu = low_up(w)
            if motion(wl, wu, lo2, up2) in ("similar", "parallel"):
                continue
            # a skip of a fourth or more inside the bar saves them (Fux pp.43-44); in 3:1 any of
            # the bar's two moves counts [I, rulebook §8]
            bar_notes = [x for x in inner[i]]
            leap = max(melodic(x.pitch, y.pitch)[0].size for x, y in zip(bar_notes, bar_notes[1:]))
            if params.accented_save_leap and leap >= params.accented_save_leap:
                continue
            if params.accented_save_step and perfect_class(a) == pc_b:
                k = sounding.index(f)
                nx = sounding[k + 1] if k + 1 < len(sounding) else None
                into, into_d = melodic(w.pitch, f.pitch)
                if into.size == 2 and motion(wl, wu, lo2, up2) == "contrary":
                    if nx is None or nx.pitch is None:
                        if fragment or nx is not None:
                            deferred.add("CP2.PERFECT.ACCENTED")
                            continue
                    else:
                        on, on_d = melodic(f.pitch, nx.pitch)
                        if on.size == 2 and on_d == into_d:
                            continue
        elif w is None:
            continue                     # whole-note bar: the first-species rule already judged it
        if perfect_class(a) == pc_b:
            add("CP2.PERFECT.ACCENTED", params.accented_perfects, [i, i + 1], f"{a.name} -> {b.name} on successive downbeats")
        else:
            add("CP2.PERFECT.ACCENTED_DIRECT", params.accented_direct, [i, i + 1], f"{a.name} -> {b.name} by similar motion between downbeats")

    # ---- weak beat to weak beat (option) -------------------------------------
    if params.afterbeat_perfects != "off":
        for i in range(n - 1):
            e, f = weak.get(i), weak.get(i + 1)
            if e is None or f is None or e.pitch is None or f.pitch is None:
                continue
            a, b = iv_of(e), iv_of(f)
            if perfect_class(a) and perfect_class(a) == perfect_class(b):
                lo1, up1 = low_up(e)
                lo2, up2 = low_up(f)
                if motion(lo1, up1, lo2, up2) in ("similar", "parallel"):
                    add("CP2.PERFECT.AFTERBEAT", params.afterbeat_perfects, [i, i + 1], f"{a.name} -> {b.name} on successive weak beats")

    # ---- same interval on too many downbeats (S&S p.41) ----------------------
    if params.downbeat_same_run_severity != "off":
        run, prev = 0, None
        for i in range(n):
            e = down.get(i)
            v = iv_of(e) if e is not None else None
            key = v.simple if v is not None else None
            run = run + 1 if key is not None and key == prev else (1 if key is not None else 0)
            prev = key
            if run == params.downbeat_same_run + 1:
                add("CP2.DOWNBEAT.SAME_RUN", params.downbeat_same_run_severity, [i - run + 1, i], f"{run} downbeats in a row on a {key}")

    # ---- the counterpoint as a melody ---------------------------------------
    notes = [(e.bar, e.pitch) for e in sounding]          # a None pitch breaks adjacency below
    melodic_rules(notes, sounding, n, complete, params, add)

    # repetition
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
                add("CP2.MEL.REPEAT", params.repeat, [i, j], f"{p} repeated")

    # leap from weak beat across the bar line, then no change of direction (S&S p.43, p.46)
    if params.leap_across_bar != "off":
        for k in range(len(sounding) - 2):
            e, f, g = sounding[k], sounding[k + 1], sounding[k + 2]
            if e.beat != beats - 1 or f.bar != e.bar + 1 or None in (e.pitch, f.pitch, g.pitch):
                continue
            iv, d = melodic(e.pitch, f.pitch)
            iv2, d2 = melodic(f.pitch, g.pitch)
            if iv.size >= 3 and d2 == d:
                add("CP2.MEL.LEAP_ACROSS_BAR", params.leap_across_bar, [e.bar, g.bar], f"{e.pitch}-{f.pitch}-{g.pitch}")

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
            e = down.get(i) or weak.get(i)
            crossed = e is not None and e.pitch is not None and low_up(e)[0].midi > low_up(e)[1].midi
            run = run + 1 if crossed else 0
            if run == params.crossing_suggest_bars + 1:
                add("CP1.CROSSING.EXTENDED", "suggestion", [i - run + 1, i])

    # ---- mode membership --------------------------------------------------------
    last_pen = [e for e in sounding if e.bar == n - 2]
    last_pen = last_pen[-1] if last_pen else None
    for e in sounding:
        p = e.pitch
        if p is None or p.alter == 0:
            continue
        if p.step == "B" and p.alter == -1:
            continue
        cadential = final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1
        if cadential and e is last_pen and not fragment:
            continue
        if params.key_raised_degrees and key_raised(p, final):
            continue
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
        if perfect_class(iv) not in allowed and not (params.open_tonic_chord and tonic_chord_open(low_up(first)[0], iv, final)):
            add("CP2.OPEN.INTERVAL", "error", [0], iv.name)
    else:
        deferred.add("CP2.OPEN.INTERVAL")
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
        pen = iv_of(last_pen)
        want = ("M", 3) if phr else ("M", 6) if cf_position == "lower" else ("m", 3)
        unraised = "m" if cf_position == "lower" else "M"  # accepted where the raise is optional (gran-lectures)
        ok_q = pen.quality == want[0] or (params.leading_tone != "error" and pen.quality == unraised)
        if not (ok_q and pen.simple == want[1]):
            add("CP1.CAD.PENULT_INTERVAL", "error", [n - 2], f"{pen.name}, expected {want[0]}{want[1]} (or compound)")
        civ, _ = melodic(last_pen.pitch, fin.pitch)
        if civ.size != 2:
            add("CP1.CAD.APPROACH", "error", [n - 2, n - 1], f"counterpoint moves {civ.name} into the final")
        if final in CADENTIAL_RAISE and last_pen.pitch.step == CADENTIAL_RAISE[final] and last_pen.pitch.alter == 0:
            add("CP1.CAD.LEADING_TONE", params.leading_tone, [n - 2], f"{last_pen.pitch} should be raised")
    else:
        deferred.update({"CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE"})
    # a fifth on the first half of the penultimate bar, where the fifth is diatonic (Fux p.42, p.46)
    # no source gives a ternary cadence formula, so it is not applied in 3:1 [I, rulebook §8]
    pd, pw = down.get(n - 2), weak.get(n - 2)
    if not ternary and pd is not None and pw is not None and pd.pitch is not None and cf[n - 2] is not None:
        if perfect_class(iv_of(pd)) != "5" and fifth_available(cf[n - 2], cf_position):
            add("CP2.CAD.PENULT_FIFTH", params.penult_fifth, [n - 2], f"{iv_of(pd).name} where a fifth was available")
    lt_pc = (P(final + "4").midi - 1) % 12
    if last_pen is not None and last_pen.pitch is not None and last_pen.pitch.midi % 12 == lt_pc:
        k = sounding.index(last_pen)
        # the skip inside the penultimate bar (fifth, then third or sixth) is Fux's own formula
        # (p.42 Fig.25; Fig.35), so only a skip from the bar before is judged. 3:1 has no such
        # formula, so every skip up into the leading tone is judged [I, rulebook §8].
        if k > 0 and sounding[k - 1].pitch is not None and (ternary or sounding[k - 1].bar != last_pen.bar):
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


def fifth_available(cf_note: Pitch, cf_position: str) -> bool:
    """Is the natural note a fifth from the cantus note a perfect fifth? (mi contra fa, Fux p.46)"""
    steps = "CDEFGAB"
    i = steps.index(cf_note.step)
    j = (i + 4) % 7 if cf_position == "lower" else (i - 4) % 7
    other = Pitch(steps[j], 0, cf_note.octave + (1 if cf_position == "lower" and j < i else 0)
                  - (1 if cf_position == "upper" and j > i else 0))
    lo, up = (cf_note, other) if cf_position == "lower" else (other, cf_note)
    iv = interval(lo, up)
    return iv.quality == "P" and iv.simple == 5


def melodic_rules(notes, sounding, n, complete, params, add):
    """The first-species melodic rules (rulebook §3.5) applied to the line of half notes.
    notes: list of (bar, pitch or None) in order. Bar numbers are 0-based."""
    def adjacent(k):
        return notes[k][1] is not None and notes[k + 1][1] is not None

    for k in range(len(notes) - 1):
        if not adjacent(k):
            continue
        (i, p), (j, q) = notes[k], notes[k + 1]
        iv, d = melodic(p, q)
        ok = (iv.quality in ("M", "m") and iv.simple in (2, 3) and iv.size <= 3) \
            or (iv.quality == "P" and iv.size in (1, 4, 5, 8)) \
            or (iv.name == "m6" and d > 0)
        if iv.size == 1 and iv.quality != "P":
            ok = False
        if not ok and params.dim_leap_return and dim_leap_returns(p, q, notes[k + 2][1] if k + 2 < len(notes) else None):
            ok = True                     # Prout section 19
        sev = "error"
        if not ok and iv.name == "m6" and d < 0:
            # Q56: Fux leaps down a minor sixth in his second-, third- and fourth-species figures
            # (Figs.41, 42, 57, 75); species 2-5 set this per profile, first species keeps the error.
            sev = getattr(params, "minor_sixth_down", "error")
        elif not ok and iv.name == "M6" and d < 0:
            sev = params.major_sixth_down  # Prout section 17
        elif not ok and iv.name == "M6" and d > 0:
            # The masters (S&S's own settings, Mozart, Kirnberger) leap up a major sixth; species
            # 2-5 set it per profile (rule-profile-comparison.md section 10).
            sev = getattr(params, "major_sixth_up", "error")
        if not ok and sev != "off":
            add("MEL.INTERVAL.FORBIDDEN", sev, [i, j], f"{iv.name} {'up' if d > 0 else 'down'}")
        if iv.semis > params.leap_recovery_min_semis and k + 2 < len(notes) and notes[k + 2][1] is not None:
            r = notes[k + 2][1]
            _, d2 = melodic(q, r)
            if (d2 == d or d2 == 0) and not (d2 == d and accepted_outline(p, q, r)):
                add("MEL.LEAP.RECOVERY", params.mel_leap_severity, [i, notes[k + 2][0]], f"{iv.name} not followed by motion in the opposite direction")
        if k + 2 <= len(notes) - 1 and notes[k + 2][1] is not None:
            r = notes[k + 2][1]
            iv2, d2 = melodic(q, r)
            if iv.size >= 3 and iv2.size >= 3 and d == d2 and d != 0:
                if not accepted_outline(p, q, r):
                    add("MEL.LEAP.CONSECUTIVE_SAME_DIR", params.mel_leap_severity, [i, notes[k + 2][0]], f"{p}-{q}-{r}")
                else:
                    if k + 3 <= len(notes) - 1 and notes[k + 3][1] is not None:
                        _, d3 = melodic(r, notes[k + 3][1])
                        if d3 == d:
                            add("MEL.LEAP.OUTLINE_NO_TURN", params.mel_leap_severity, [i, notes[k + 3][0]], f"{p}-{q}-{r} then on")
                    if params.double_leap_strict != "off" and not (iv.size == 3 and iv2.size == 3):
                        add("MEL.LEAP.CONSECUTIVE_STRICT", params.double_leap_strict, [i, notes[k + 2][0]], f"{p}-{q}-{r}")
    run = 0
    for k in range(len(notes) - 1):
        is_skip = adjacent(k) and melodic(notes[k][1], notes[k + 1][1])[0].size >= 3
        run = run + 1 if is_skip else 0
        if run == 3:
            add("MEL.LEAP.RUN", "suggestion", [notes[k - 2][0], notes[k + 1][0]], "three skips in a row")
    moves = [(notes[k][1], notes[k + 1][1]) for k in range(len(notes) - 1) if adjacent(k)]
    leaps = sum(1 for a, b in moves if melodic(a, b)[0].size >= 3)
    if complete and moves and leaps / len(moves) > params.leap_share_suggest:
        add("MEL.STEPWISE.SHARE", "suggestion", [0, n - 1], f"{leaps}/{len(moves)} moves are skips")

    # B-flat and B-natural close together in one line (Q11) [P]; the window counts notes
    if params.flat_mixed != "off":
        for k, j in flat_mixed([(k, p) for k, (_, p) in enumerate(notes)], params.flat_mixed_window):
            add("MEL.FLAT.MIXED", params.flat_mixed, [notes[k][0], notes[j][0]], f"{notes[k][1]} and {notes[j][1]}")

    # stepwise tritone outline not continued (Mann n.9 p.35)
    k = 0
    while k < len(notes) - 1:
        start = k
        if not adjacent(k):
            k += 1
            continue
        _, d0 = melodic(notes[k][1], notes[k + 1][1])
        while (k < len(notes) - 1 and adjacent(k)
               and melodic(notes[k][1], notes[k + 1][1])[0].size == 2
               and melodic(notes[k][1], notes[k + 1][1])[1] == d0):
            k += 1
        if k > start:
            ov = interval(notes[start][1], notes[k][1])
            if ov.simple in (4, 5) and ov.quality in ("A", "d"):
                add("MEL.OUTLINE.TRITONE", "warning", [notes[start][0], notes[k][0]], f"{notes[start][1]}..{notes[k][1]}")
        else:
            k += 1

    # dissonant outline between turning points (S&S pp.7-8; Gauldin 16c p.19)
    if params.outline_dissonant != "off":
        seq = []
        for k in range(len(notes)):
            if notes[k][1] is None:
                break
            if not seq or notes[k][1].midi != seq[-1][1].midi:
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
            # A run that ends on the final is the cadential approach. With the cantus above, Fux's
            # formula (fifth, then minor third, then the final; p.42) forces the line to climb from
            # below the fifth, so the run often outlines a seventh; it is not judged (rulebook §3.6).
            ends_on_final = complete and seq[k] is seq[-1] and seq[k][0] == n - 1
            if has_skip and k - start >= 2 and not ends_on_final:
                ov = interval(seq[start][1], seq[k][1]) if d0 > 0 else interval(seq[k][1], seq[start][1])
                bad = (ov.simple in (2, 7) and ov.size > 1) or (ov.quality in ("A", "d") and not (ov.simple == 5 and ov.quality == "d"))
                if bad:
                    add("MEL.OUTLINE.DISSONANT", params.outline_dissonant, [seq[start][0], seq[k][0]], f"{seq[start][1]}..{seq[k][1]} ({ov.name})")

    if complete:
        mids = [p.midi for _, p in notes]
        amb = max(mids) - min(mids)
        if amb > params.ambitus_error_semis:
            add("MEL.RANGE.AMBITUS", "error", [0, n - 1], f"{amb} semitones")
        elif amb > params.ambitus_warn_semis:
            add("MEL.RANGE.AMBITUS", "warning", [0, n - 1], f"{amb} semitones")
        top = max(mids)
        if mids.count(top) > 1:
            add("MEL.CLIMAX.REPEATED", "suggestion", [0, n - 1], f"highest note x{mids.count(top)}")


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
        beats = fx.get("ratio", [2, 1])[0]
        found, deferred = analyse2(fx["final"], cf, parse_bars(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False), prm, beats)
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
        beats = max(len(b) for b in cpt)
        f, d = analyse2(final, cf, cpt, pos, params=profile_params(prof), beats=max(beats, 2))
        for x in sorted(f, key=lambda x: x.bars):
            print(x.severity.ljust(10), x.rule.ljust(30), x.bars, x.detail)
        print("deferred:", sorted(d))
    else:
        sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else "fixtures/second-species.json") else 0)
