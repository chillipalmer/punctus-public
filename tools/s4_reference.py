#!/usr/bin/env python3
"""
Punctus fourth-species (syncopation) reference checker (research aid, stage 5 of the roadmap).

Like the first- to third-species checkers, this is NOT the application engine. It is a small,
dependency-free executable version of docs/rulebook-fourth-species.md, used to prove that every
fixture in fixtures/fourth-species.json produces exactly the findings the rulebook says it should.
The TypeScript engine must later reproduce these results; the JSON fixtures are the shared contract.

It reuses the theory layer of fs_reference.py and the melodic rules of ss_reference.py unchanged.

Usage:
    python3 -I tools/s4_reference.py fixtures/fourth-species.json
    python3 -I tools/s4_reference.py --analyse D "D4 F4 ..." "r A4 | ~ G4 | ... | D5" lower [profile]

Counterpoint notation: bars separated by "|". A bar holds two half notes; the last bar one whole
note; the penultimate bar one whole note only where the profile allows it. "r" is a half rest
(first half of the first bar only). "~" on the first half of a bar is the note of the previous
half, tied over (a ligature). A pitch written there instead is struck again. "_" is a note not
yet entered.
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import (  # noqa: E402
    classify_over,
    key_raised, tonic_chord_open, tonic_pc,
    CADENTIAL_RAISE, Finding, P, Params, Pitch, classify, interval, melodic, motion, perfect_class,
)
from ss_reference import melodic_rules  # noqa: E402


@dataclass
class Params4(Params):
    """First-species parameters (inherited) plus the fourth-species ones (rulebook §5).
    The defaults are the strict-fux-2v profile."""
    # Added 2026-12-10 for the prout profile: a dissonant suspension of the leading tone may
    # resolve up by step to the tonic (Prout sections 255, 298). Off: every suspension steps down.
    lt_suspension_up: bool = False
    # CP4.RHYTHM.OPEN_REST: the line should begin after a half rest (Fux Figs.74-78; S&S p.87
    # "must always"); Jeppesen p.133 rule 6 and Cherubini p.18 make it a permission.
    open_rest: str = "suggestion"              # off | suggestion | warning
    # CP4.RHYTHM.BAR: a whole note in the penultimate bar "where it is demanded by the cantus
    # firmus" (Jeppesen p.134). Fux and S&S always end with a suspension.
    penult_whole: bool = False
    # CP4.SYNC.BROKEN_RUN: syncopation may be deferred "for one, or two bars, at most"
    # (Cherubini p.18); Fux p.60 "wherever possible"; S&S p.86 "to a minimum".
    max_untied_run: int = 2
    broken_run: str = "warning"                # off | suggestion | warning
    # CP4.SYNC.SHARE [P]: the share of possible ligatures actually written.
    sync_share_min: float = 0.75
    sync_share: str = "suggestion"             # off | suggestion
    # CP4.SUSP.KIND: the less good suspension forms. 7-6 and 4-3 (counterpoint above), 2-3 and
    # 9-10 (counterpoint below) are always good (all four sources).
    susp_9_8: str = "suggestion"               # S&S p.81 "only when justified by melodic requirements"
    susp_2_1: str = "warning"                  # S&S p.81 "excluded or at best reserved for emergencies"
    susp_4_5: str = "suggestion"               # S&S pp.81-82 "less than completely satisfactory"
    susp_7_8: str = "error"                    # Fux p.58; Jeppesen p.132; S&S p.82 "altogether excluded"
    # CP4.SUSP.ALTERED: an augmented or diminished suspension (Jeppesen p.132 n.12 avoids them;
    # S&S p.81, Ex.4-8, accepts them).
    susp_altered: str = "off"                  # off | suggestion | warning
    # CP4.SUSP.CHAIN: no more than three statements in a row of one suspension form (S&S p.84).
    susp_chain_max: int = 3
    susp_chain: str = "suggestion"             # off | suggestion
    # CP4.SYNC.CONSONANT_SHARE: consonant syncopations should not predominate (S&S p.83;
    # Jeppesen p.132 rule 3 "as many suspension dissonances as possible").
    consonant_share: str = "suggestion"        # off | suggestion
    # CP4.PERFECT.WEAK_RUN: the same perfect consonance on the second half of consecutive bars,
    # with consonances between (S&S p.84: at most two when one is reached by a leap, three when all
    # move by step). 0 = off.
    weak_perfect_run: int = 3
    weak_perfect_run_severity: str = "warning"
    # CP4.CAD.SUSPENSION: the penultimate bar holds 7-6 (counterpoint above) or 2-3 / 9-10
    # (below): Fux p.60 "should"; Jeppesen p.133 rule 7 "best", "the rule"; Cherubini p.18
    # "invariably"; S&S p.87 "most effective".
    cad_suspension: str = "warning"            # off | suggestion | warning | error
    # CP4.MEL.REPEAT: a note struck again where a tie belongs. "inherit" keeps the first-species
    # repetition rules.
    repeat: str = "error"                      # error | warning | inherit
    mel_leap_severity: str = "warning"         # warning | suggestion
    lt_skip_up: str = "warning"
    # MEL.INTERVAL.FORBIDDEN for a descending minor sixth (open question Q56; the maintainer
    # 2026-12-08): Fux writes it (Figs.57, 75), so a warning here, off in fux-literal.
    minor_sixth_down: str = "warning"
    # CP4.PERFECT.SUSPENDED where the dissonance is a 4-5 suspension below and the perfects are
    # fifths (open question Q57; the maintainer 2026-12-08): Fux writes it (Fig.76).
    suspended_fifths_4_5: str = "warning"


PROFILES4 = {
    "strict-fux-2v": {},
    "fux-literal": {
        "minor_sixth_down": "off",
        "suspended_fifths_4_5": "off",
        "closing_classes": ("1", "5", "8"),
        "susp_9_8": "off",
        "susp_2_1": "off",
        "susp_4_5": "off",
        "susp_chain": "off",
        "consonant_share": "off",
        "weak_perfect_run": 0,
        "sync_share": "off",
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
        # "A rest always occupies the first half of the opening measure" (p.78; p.87: "must always")
        "open_rest": "warning",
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
        # the opening rest (section 266); the suspended leading tone may rise to the tonic (section 255); the 7-8
        # suspension (the ninth inverted) is "possible" (section 277)
        "open_rest": "warning",
        "lt_suspension_up": True,
        "susp_7_8": "warning",
    },
    "renaissance-vocal": {
        # Gauldin 16c p.29: the voices are "never" more than a twelfth apart (profile audit 2026-12-10)
        "spacing_max_twelfth": "warning",
        # The masters' own exceptions, accepted by the project owner (rule-profile-comparison.md section 10)
        "phrygian_fifth_close": True,
        "minor_sixth_down": "error",
        "suspended_fifths_4_5": "error",
        "open_rest": "off",
        "penult_whole": True,
        "susp_9_8": "error",
        "susp_2_1": "error",
        "susp_4_5": "error",
        "susp_altered": "warning",
        "susp_chain": "off",
        "cad_suspension": "suggestion",
        "mel_leap_severity": "suggestion",
    },
}


def profile_params(name: str, extra: dict = None) -> Params4:
    prm = replace(Params4(), **PROFILES4[name])
    return replace(prm, **(extra or {}))


@dataclass
class Ev:
    bar: int          # 0-based bar index
    beat: int         # 0 = first half (downbeat), 1 = second half
    pitch: Pitch      # None = rest or not yet entered
    rest: bool = False
    tied: bool = False   # held over from the previous half (no new attack)
    whole: bool = False


def parse_bars(s: str):
    return [b.split() for b in s.split("|")]


def events_from(bars):
    evs, prev = [], None
    for i, toks in enumerate(bars):
        halves = toks[:1] if len(toks) == 1 else toks[:2]
        for beat, t in enumerate(halves):
            if t == "~":
                pitch = prev.pitch if prev is not None else None
                e = Ev(i, beat, pitch, tied=True, whole=len(toks) == 1)
            elif t == "r":
                e = Ev(i, beat, None, rest=True)
            else:
                e = Ev(i, beat, None if t in ("_", "?") else P(t), whole=len(toks) == 1)
            evs.append(e)
            prev = e
    return evs


def lt_up(p, q, final, params) -> bool:
    """lt_suspension_up (Prout sections 255, 298): the suspended leading tone rises a step to the tonic."""
    t = tonic_pc(final)
    return (params.lt_suspension_up and p.midi % 12 == (t + 11) % 12 and q.midi % 12 == t
            and q.midi - p.midi in (1, 2) and melodic(p, q)[0].size == 2)


def susp_form(cpt: Pitch, cf: Pitch):
    """Name the suspension form of a dissonant tied note resolving down by step (rulebook T4.FORM)."""
    iv = interval(cpt, cf)
    above = cpt.midi > cf.midi or (cpt.midi == cf.midi and cpt.dia >= cf.dia)
    s = iv.simple
    if above:
        if iv.size == 2:
            return "2-1"
        if s == 2:
            return "9-8"
        return {4: "4-3", 7: "7-6", 5: "5-4"}.get(s, f"{s}-{s - 1}")
    if iv.size == 2:
        return "2-3"
    if s == 2:
        return "9-10"
    return {4: "4-5", 7: "7-8", 5: "5-6"}.get(s, f"{s}-{s + 1}")


def analyse4(final: str, cf, bars, cf_position: str, fragment: bool = False, params: Params4 = None,
             floor=None, floor_tritone: bool = False):
    """cf: list of Pitch (or None). bars: list of token lists (see parse_bars).
    Returns (findings, deferred_rule_ids). Bar numbers in findings are 1-based."""
    params = params or Params4()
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
        # floor: one note a bar (a whole-note voice), or a function of the event for a moving voice
        under = floor(e) if callable(floor) else floor[e.bar]
        return classify_over(iv, cf[e.bar], e.pitch, under, floor_tritone)

    def diss(e: Ev):
        iv = iv_of(e)
        return iv is not None and vclass(e, iv) == "dissonant"

    complete = not fragment and all(e.pitch is not None or e.rest for e in evs) and len(bars) == n

    # ---- rhythm and texture ------------------------------------------------
    for i, toks in enumerate(bars):
        last = i == n - 1 and not fragment
        if last:
            if len(toks) != 1:
                add("CP4.RHYTHM.LAST_BAR", "error", [i], "the last bar holds one whole note")
            elif toks[0] == "~":
                add("CP4.RHYTHM.LAST_BAR", "error", [i], "the final is struck, not tied over")
            continue
        if "r" in toks[1:] or ("r" in toks and i > 0) or (len(toks) == 1 and toks[0] == "r"):
            add("CP4.RHYTHM.REST", "error", [i], "only the first half of the first bar may be a rest")
        if len(toks) == 1:
            if fragment or i != n - 2 or not params.penult_whole or toks[0] == "~":
                add("CP4.RHYTHM.BAR", "error", [i], "two half notes expected")
        elif len(toks) != 2:
            add("CP4.RHYTHM.BAR", "error", [i], "two half notes expected")
        if i == 0 and toks and toks[0] == "~":
            add("CP4.RHYTHM.BAR", "error", [i], "nothing to tie from")
    if not fragment and bars and bars[0] and bars[0][0] != "r":
        add("CP4.RHYTHM.OPEN_REST", params.open_rest, [0], "begin after a half rest")

    by = {(e.bar, e.beat): e for e in evs}
    down = {e.bar: e for e in evs if e.beat == 0 and not e.rest}
    weak = {e.bar: e for e in evs if e.beat == 1}
    attacks = [e for e in evs if not e.rest and not e.tied]

    # ligatures: the first half of bars 2 .. penultimate (0-based 1 .. n-2) can be tied over
    tie_slots = range(1, (n - 1) if not fragment else len(bars))
    if not fragment:
        run = 0
        for i in tie_slots:
            e = down.get(i)
            if e is None or e.pitch is None:
                run = 0
                continue
            if e.tied or e.whole:
                run = 0
                continue
            run += 1
            if run == params.max_untied_run + 1:
                add("CP4.SYNC.BROKEN_RUN", params.broken_run, [i - run + 1, i], f"{run} bars in a row without a ligature")
        if complete and params.sync_share != "off":
            slots = [down.get(i) for i in tie_slots if down.get(i) is not None and not down.get(i).whole]
            tied = sum(1 for e in slots if e.tied)
            if slots and tied / len(slots) < params.sync_share_min:
                add("CP4.SYNC.SHARE", params.sync_share, [0, n - 1], f"{tied} ligatures in {len(slots)} places")

    # ---- verticals ----------------------------------------------------------
    resolutions = set()       # second halves that resolve a suspension (judged by CP4.SUSP.RESOLUTION)
    forms = {}                # bar -> suspension form
    for i in sorted(down):
        e = down[i]
        if e.pitch is None or cf[i] is None:
            continue
        if not diss(e):
            continue
        iv = iv_of(e)
        if not e.tied:
            if e.whole and i == n - 1:
                continue      # the final is judged by the close rules
            before = weak.get(i - 1)
            if before is not None and not before.rest and before.pitch is None:
                deferred.add("CP4.SUSP.UNPREPARED")   # the note before may still be tied over
                continue
            add("CP4.SUSP.UNPREPARED", "error", [i], f"{iv.name} struck, not tied over from a consonance")
            continue
        prep = weak.get(i - 1)
        if prep is not None and diss(prep):
            continue          # reported on the preparation (CP4.VERT.WEAK_DISSONANCE)
        w = weak.get(i)
        if w is None or w.pitch is None:
            deferred.add("CP4.SUSP.RESOLUTION")
            continue
        resolutions.add(i)
        step, d = melodic(e.pitch, w.pitch)
        if lt_up(e.pitch, w.pitch, final, params):
            if diss(w):
                add("CP4.SUSP.RESOLUTION", "error", [i], f"{iv.name} resolves to a dissonance ({iv_of(w).name})")
            else:
                forms[i] = "LT"   # the leading tone rising to the tonic (Prout section 255)
            continue
        if step.size != 2 or d >= 0:
            how = "up" if d > 0 else "by skip" if step.size > 2 else "not at all"
            add("CP4.SUSP.RESOLUTION", "error", [i], f"{iv.name} resolves {how}; it must step down")
            continue
        if diss(w):
            add("CP4.SUSP.RESOLUTION", "error", [i], f"{iv.name} resolves to a dissonance ({iv_of(w).name})")
            continue
        form = susp_form(e.pitch, cf[i])
        forms[i] = form
        sev = {"9-8": params.susp_9_8, "2-1": params.susp_2_1, "4-5": params.susp_4_5, "7-8": params.susp_7_8}.get(form)
        if sev:
            add("CP4.SUSP.KIND", sev, [i], f"a {form} suspension")
        if iv.quality in ("A", "d", "AA", "dd"):
            add("CP4.SUSP.ALTERED", params.susp_altered, [i], f"{iv.name} ({form})")

    for e in evs:
        if e.beat != 1 or e.pitch is None or cf[e.bar] is None or e.bar in resolutions:
            continue
        if not diss(e):
            continue
        iv = iv_of(e)
        nxt = by.get((e.bar + 1, 0))
        k = attacks.index(e) if e in attacks else -1
        prev = attacks[k - 1] if k > 0 else None
        if nxt is not None and nxt.tied:
            add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} tied over: a suspension must be prepared by a consonance")
            continue
        if prev is None or prev.pitch is None:
            deferred.add("CP4.VERT.WEAK_DISSONANCE")
            continue
        a_iv, a_d = melodic(prev.pitch, e.pitch)
        if a_iv.size != 2:
            add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} approached by skip")
            continue
        if nxt is None or nxt.pitch is None:
            deferred.add("CP4.VERT.WEAK_DISSONANCE")
            continue
        b_iv, b_d = melodic(e.pitch, nxt.pitch)
        if b_iv.size != 2:
            add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} left by skip")
        elif a_d != b_d:
            add("CP4.VERT.WEAK_DISSONANCE", "error", [e.bar], f"{iv.name} is a neighbour note, not a passing note")

    for e in evs:
        iv = iv_of(e)
        if iv is None:
            continue
        if e.beat == 0 and not e.tied and iv.size == 1 and (fragment or 0 < e.bar < n - 1):
            add("CP4.VERT.UNISON_STRUCK", "error", [e.bar], "a unison struck on the first half")
        if params.spacing_max_twelfth != "off" and iv.semis > 19:
            add("CP1.SPACING.TWELFTH", params.spacing_max_twelfth, [e.bar], iv.name)
        if iv.semis > params.spacing_warn_semis:
            add("CP1.SPACING.WIDE", "warning", [e.bar], iv.name)

    # ---- suspension chains (S&S p.84) -------------------------------------------
    if params.susp_chain != "off":
        run, prev_form = 0, None
        for i in range(len(bars)):
            f = forms.get(i)
            run = run + 1 if f is not None and f == prev_form else (1 if f is not None else 0)
            prev_form = f
            if run == params.susp_chain_max + 1:
                add("CP4.SUSP.CHAIN", params.susp_chain, [i - run + 1, i], f"{run} {f} suspensions in a row")

    # ---- fifths, octaves and unisons in consecutive bars (Fux p.57; S&S p.84; Cherubini p.18) ----
    for i in range(len(bars) - 1):
        a, b = weak.get(i), weak.get(i + 1)
        mid = down.get(i + 1)
        ia, ib = iv_of(a), iv_of(b)
        if ia is None or ib is None or mid is None or mid.pitch is None:
            continue
        pa = perfect_class(ia)
        if pa and pa == perfect_class(ib) and diss(mid) and mid.tied:
            sev = params.suspended_fifths_4_5 if pa == "5" and forms.get(i + 1) == "4-5" else "error"
            if sev == "off":
                continue
            add("CP4.PERFECT.SUSPENDED", sev, [i, i + 1], f"{ia.name}, {iv_of(mid).name}-{ib.name}: the dissonance does not separate them")
    if params.weak_perfect_run:
        i = 0
        while i < len(bars):
            j = i
            while (j + 1 < len(bars) and iv_of(weak.get(j)) is not None and iv_of(weak.get(j + 1)) is not None
                   and perfect_class(iv_of(weak[j])) is not None
                   and perfect_class(iv_of(weak[j])) == perfect_class(iv_of(weak[j + 1]))
                   and down.get(j + 1) is not None and down[j + 1].pitch is not None and not diss(down[j + 1])):
                j += 1
            length = j - i + 1
            if length >= 2:
                leapt = False
                for k in range(i, j + 1):
                    w = weak[k]
                    kk = attacks.index(w) if w in attacks else -1
                    if kk > 0 and attacks[kk - 1].pitch is not None and melodic(attacks[kk - 1].pitch, w.pitch)[0].size > 2:
                        leapt = True
                limit = params.weak_perfect_run if not leapt else params.weak_perfect_run - 1
                if length > limit:
                    cls = perfect_class(iv_of(weak[i]))
                    add("CP4.PERFECT.WEAK_RUN", params.weak_perfect_run_severity, [i, j],
                        f"{length} second halves in a row on a {'unison' if cls == '1' else cls}" + (", one reached by a leap" if leapt else ""))
            i = j + 1

    # ---- moves where both voices move at once (a struck first half) ---------------------
    for k in range(len(attacks) - 1):
        e, f = attacks[k], attacks[k + 1]
        if f.beat != 0 or f.bar != e.bar + 1:
            continue
        if e.pitch is None or f.pitch is None or cf[e.bar] is None or cf[f.bar] is None:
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
        if pc_b in ("1", "8") and mo == "contrary" and a.semis > b.semis and cpt_iv.size >= 3:
            add("CP1.PERFECT.LEAP_INTO_OCTAVE", "error", [e.bar, f.bar], f"cpt skips {cpt_iv.name}")

    # cross relations at every change of cantus note
    for i in range(len(bars) - 1):
        e, f = weak.get(i), down.get(i + 1)
        if e is None or f is None or e.pitch is None or f.pitch is None or cf[i] is None or cf[i + 1] is None:
            continue
        lo1, up1 = low_up(e)
        lo2, up2 = low_up(f)
        for x, y in ((lo1, up2), (up1, lo2)):
            if x.step == y.step and x.alter != y.alter:
                add("CP1.CROSS_RELATION.CHROMATIC", "error", [i, i + 1], f"{x}/{y}")

    # ---- the counterpoint as a melody: the struck notes ---------------------------
    notes = [(e.bar, e.pitch) for e in attacks]

    def add_melodic(rule, sev, bar_list, detail=""):
        # A stepwise outline that ends on the raised leading tone of the penultimate bar is the
        # cadential descent of a 7-6 chain (Fux Figs.74-78; Jeppesen p.134). Its outline is a
        # diminished fourth only because of the cadential sharp, so it is not judged [I].
        if rule == "MEL.OUTLINE.TRITONE" and not fragment and bar_list[-1] == n - 2:
            p = pen_last_pitch()
            if p is not None and final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1:
                return
        add(rule, sev, bar_list, detail)

    def pen_last_pitch():
        e = weak.get(n - 2) or down.get(n - 2)
        return e.pitch if e is not None else None

    melodic_rules(notes, attacks, n, complete, params, add_melodic)
    for k in range(len(evs) - 1):
        e, f = evs[k], evs[k + 1]
        if f.tied or f.rest or e.pitch is None or f.pitch is None or params.repeat == "inherit":
            continue
        if e.pitch.midi == f.pitch.midi and e.pitch.dia == f.pitch.dia:
            if f.beat == 0:
                add("CP4.MEL.REPEAT", params.repeat, [e.bar, f.bar], f"{f.pitch} struck again; tie it over")
            else:
                add("CP4.MEL.REPEAT", params.repeat, [f.bar], f"{f.pitch} repeated within the bar")
    if params.repeat == "inherit":
        reps = 0
        for k in range(len(notes) - 1):
            (i, p), (j, q) = notes[k], notes[k + 1]
            if p is not None and q is not None and p.midi == q.midi and p.dia == q.dia:
                reps += 1
                if k > 0 and notes[k - 1][1] is not None and notes[k - 1][1].midi == p.midi:
                    add("MEL.REPEAT.TRIPLE", "error", [notes[k - 1][0], j])
        if reps > params.max_repetitions_total:
            add("MEL.REPEAT.COUNT", "warning", [0, n - 1], f"{reps} repetitions")

    if complete:
        cons = sum(1 for i, e in down.items() if e.tied and not diss(e))
        dis = len(forms)
        if cons > dis:
            add("CP4.SYNC.CONSONANT_SHARE", params.consonant_share, [0, n - 1], f"{cons} consonant syncopations, {dis} dissonant suspensions")
        mids = [p.midi for _, p in notes]
        top = max(mids)
        cf_m = [p.midi for p in cf]
        if notes[mids.index(top)][0] == cf_m.index(max(cf_m)):
            add("CP1.CLIMAX.COINCIDENT", "suggestion", [notes[mids.index(top)][0]])
        run = 0
        for i in range(n):
            e = weak.get(i) or down.get(i)
            crossed = e is not None and e.pitch is not None and low_up(e)[0].midi > low_up(e)[1].midi
            run = run + 1 if crossed else 0
            if run == params.crossing_suggest_bars + 1:
                add("CP1.CROSSING.EXTENDED", "suggestion", [i - run + 1, i])

    # ---- mode membership --------------------------------------------------------
    pen_last = weak.get(n - 2) or down.get(n - 2)
    for e in attacks:
        p = e.pitch
        if p is None or p.alter == 0:
            continue
        if p.step == "B" and p.alter == -1:
            continue
        cadential = final in CADENTIAL_RAISE and p.step == CADENTIAL_RAISE[final] and p.alter == 1
        if cadential and e is pen_last and not fragment:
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
    if first is not None and first.pitch is not None and cf[first.bar] is not None:
        iv = iv_of(first)
        allowed = ("1", "5", "8") if cf_position == "lower" else ("1", "8")
        if perfect_class(iv) not in allowed \
                and not (params.open_tonic_chord and tonic_chord_open(low_up(first)[0], iv, final)):
            add("CP4.OPEN.INTERVAL", "error", [first.bar], iv.name)
    else:
        deferred.add("CP4.OPEN.INTERVAL")
    fin = down.get(n - 1)
    # the masters' Phrygian close on a fifth (phrygian_fifth_close; Jeppesen p.112 rule 2)
    phr = (params.phrygian_fifth_close and final == "E" and cf_position == "lower" and fin is not None
           and fin.pitch is not None and iv_of(fin).quality == "P" and iv_of(fin).simple == 5)
    if fin is not None and fin.pitch is not None:
        if perfect_class(iv_of(fin)) not in params.closing_classes and not phr:
            add("CP1.CLOSE.INTERVAL", "error", [n - 1], iv_of(fin).name)
    else:
        deferred.add("CP1.CLOSE.INTERVAL")
    if pen_last is not None and pen_last.pitch is not None and fin is not None and fin.pitch is not None:
        pen = iv_of(pen_last)
        want = ("M", 3) if phr else ("M", 6) if cf_position == "lower" else ("m", 3)
        unraised = "m" if cf_position == "lower" else "M"  # accepted where the raise is optional (gran-lectures)
        ok_q = pen.quality == want[0] or (params.leading_tone != "error" and pen.quality == unraised)
        if not (ok_q and pen.simple == want[1]):
            add("CP1.CAD.PENULT_INTERVAL", "error", [n - 2], f"{pen.name}, expected {want[0]}{want[1]} (or compound)")
        civ, _ = melodic(pen_last.pitch, fin.pitch)
        if civ.size != 2:
            add("CP1.CAD.APPROACH", "error", [n - 2, n - 1], f"counterpoint moves {civ.name} into the final")
        if final in CADENTIAL_RAISE and pen_last.pitch.step == CADENTIAL_RAISE[final] and pen_last.pitch.alter == 0:
            add("CP1.CAD.LEADING_TONE", params.leading_tone, [n - 2], f"{pen_last.pitch} should be raised")
        pd = down.get(n - 2)
        if pd is not None and not pd.whole:
            good = ("7-6",) if cf_position == "lower" else ("2-3", "9-10")
            if forms.get(n - 2) not in good:
                add("CP4.CAD.SUSPENSION", params.cad_suspension, [n - 2],
                    f"{'a ' + forms[n - 2] if n - 2 in forms else 'no'} suspension; expected {' or '.join(good)}")
    else:
        deferred.update({"CP1.CAD.PENULT_INTERVAL", "CP1.CAD.APPROACH", "CP1.CAD.LEADING_TONE", "CP4.CAD.SUSPENSION"})
    lt_pc = (P(final + "4").midi - 1) % 12
    if pen_last is not None and pen_last.pitch is not None and pen_last.pitch.midi % 12 == lt_pc and pen_last in attacks:
        k = attacks.index(pen_last)
        if k > 0 and attacks[k - 1].pitch is not None:
            liv, ld = melodic(attacks[k - 1].pitch, pen_last.pitch)
            if liv.size >= 3 and ld > 0:
                add("MEL.LEADING_TONE.SKIP_UP", params.lt_skip_up, [attacks[k - 1].bar, n - 2], f"{attacks[k - 1].pitch} up to {pen_last.pitch}")
    if complete:
        top = max(p.midi for _, p in notes)
        if top % 12 == lt_pc:
            add("MEL.CLIMAX.LEADING_TONE", "warning", [notes[[p.midi for _, p in notes].index(top)][0]])
    else:
        deferred.update({"MEL.CLIMAX.LEADING_TONE", "MEL.RANGE.AMBITUS", "MEL.CLIMAX.REPEATED", "MEL.STEPWISE.SHARE",
                         "CP1.CLIMAX.COINCIDENT", "CP1.CROSSING.EXTENDED", "CP4.SYNC.SHARE", "CP4.SYNC.CONSONANT_SHARE"})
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
        found, deferred = analyse4(fx["final"], cf, parse_bars(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False), prm)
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
        f, d = analyse4(final, cf, cpt, pos, params=profile_params(prof))
        for x in sorted(f, key=lambda x: x.bars):
            print(x.severity.ljust(10), x.rule.ljust(30), x.bars, x.detail)
        print("deferred:", sorted(d))
    else:
        sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else "fixtures/fourth-species.json") else 0)
