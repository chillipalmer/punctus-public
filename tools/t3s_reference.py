#!/usr/bin/env python3
"""
Punctus three-voice species 2-5 reference checker (research aid).

The executable twin of docs/rulebook-three-voice-species.md, like the other tools/*_reference.py:
it proves that every fixture in fixtures/three-voice-species.json produces exactly the findings
the rulebook says it should. It is not the product engine.

Fux, Gradus Part II chs.2-5 (Mann 1965 pp.86-106): one voice moves in the second, third, fourth
or fifth species against two voices in whole notes, one of which is the cantus. Fux asks for
nothing new beyond the two-voice rules of each species and the three-voice harmony of chapter 1
(p.86, p.89, p.94, p.104), so the checker has three layers:

  1. the moving voice against each whole-note voice, by the two-voice species checker
     (ss/ts/s4/s5_reference), "reckoned from the bass": where the third voice sounds below
     both, their fourth is consonant (fs_reference.classify_over). Line rules are taken once;
     opening, closing, cadence, spacing and motion rules of two voices are left to layer 3.
  2. each whole-note added voice as a line (fs_reference, as in t3_reference).
  3. the three-voice rules on every vertical (every attack of any voice): parallel and hidden
     perfects between any two voices, unisons, the whole-note pair's own consonance, crossing,
     the triad, the opening, the close and the clausula (t3_reference), plus Fux's three-voice
     licences: the fifths saved by a skipped third (Fig.120), the ligature at the cadence of the
     second species (Figs.121-123), rests in a chain of ligatures (Figs.144, 151, 153), the
     dissonant ligature over a held bass (Figs.141-142) and the diminished fifth over the
     leading tone in the bass at the cadence (Figs.144, 151, 156).

Voices are named upper, middle, lower (the written parts). The moving voice is written with
values ("x/d" tokens as in s5_reference: 1 whole, 2 half, 2. dotted half, 4 quarter, 8 eighth;
"r" rest, "~" the previous note tied over); the whole-note voices one note per bar ("r" for a
silent bar).

Usage:
    python3 -I tools/t3s_reference.py fixtures/three-voice-species.json
    python3 -I tools/t3s_reference.py --analyse fux-literal D 2 upper "D4 F4 ..." "r/2 F3/2 | ..." "D3 D3 ..."
"""
import json
import os
import sys
from dataclasses import dataclass, field, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_reference as fs  # noqa: E402
import t3_reference as t3  # noqa: E402
from t3_reference import Params3  # noqa: E402
import ss_reference as ss  # noqa: E402
import ts_reference as ts  # noqa: E402
import s4_reference as s4  # noqa: E402
import s5_reference as s5  # noqa: E402
from fs_reference import P, Pitch, interval, motion, perfect_class, classify, classify_over  # noqa: E402
from t3_reference import VOICES, PAIRS, Finding, pair_name, sounding  # noqa: E402

UNIT = 8                                  # eighths per bar
DUR = {"1": 8, "2.": 6, "2": 4, "4": 2, "8": 1}


# --------------------------------------------------------------------------
# Profile settings (rulebook-three-voice-species.md section 5). Each field is one named toggle.
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class ParamsS:
    # The three-voice settings of note against note (t3_reference): direct perfects by pair,
    # unison, triad, crossing, overlap, line relaxations, cadence.
    t3: Params3 = t3.FUX_LITERAL
    # The two-voice species profile whose rules judge the moving voice against each whole note.
    species_profile: str = "fux-literal"
    # Changes to that profile in three voices, per species: {species: {field: value}}.
    species_extra: tuple = ()
    # classify_over: the tritone between two voices above the bass counts as consonant (Fux Fig.110
    # in first species; T3.VERT.UPPER_TRITONE reports it where the profile asks).
    floor_tritone: bool = True
    # T3S.LIGATURE.PLACE: second species: a ligature (tie) is allowed into these bars, counted from
    # the end (2 = the next-to-last bar), "to avoid a bad unison or an empty octave" (Fux pp.87-88,
    # Figs.121-123, 126-128).
    ligature_bars: tuple = (2,)
    # T3S.SYNC.REST: fourth species: a rest that breaks the chain of ligatures (Fux p.103, Fig.151
    # bar 6 and Fig.153: "The rule to use a ligature in every measure is to be observed only where it
    # is possible").
    sync_rest: str = "off"
    # T3S.SYNC.OPEN_BAR_REST: fourth species: a whole bar of rest at the beginning (Fig.144). Fux
    # accepts it but shows a better way, another voice taking the bass for a bar (p.100, Fig.145).
    open_bar_rest: str = "suggestion"
    # Fourth species: a dissonant first note of a ligature over a held bass (pedal point) (Fux
    # pp.98-99, Fig.141 bar 3, Fig.142).
    pedal_ligature: bool = True
    # T3S.WHOLE.PEDAL_PASSING: over a held bass (pedal point), the other whole-note voice passes by
    # step through a dissonance with it, "as in the third species" (Fux p.98, Fig.142 bar 4: C over
    # the held G between D and B; Mann n.3 p.98). Otherwise the two whole notes must be consonant
    # (T3.VERT.DISSONANT). "off" = accepted silently.
    pedal_passing: str = "off"
    # T3S.CAD.DIM_FIFTH: the moving bass resolves its last suspension onto the raised leading tone,
    # a diminished fifth below an upper voice (Figs.123, 144, 151, 156).
    cadence_dim_fifth: str = "off"
    # CP1.MODE.FICTA_NONCADENTIAL lowered to this severity when the raised note rises a semitone
    # (Figs.130, 133, 154, 155, 158: C-sharp to D and G-sharp to A inside the line). "" = unchanged.
    ficta_step_up: str = "suggestion"
    # T3S.WHOLE.FOURTH: the two whole-note voices a fourth apart, consonant only while the moving
    # voice is below them (Mann n.4 p.92: the whole-note part "should, if possible, contain only
    # notes consonant with the cantus").
    whole_fourth: str = "off"
    # T3.TRIAD.SHARE for the moving species: the least share of interior bars with the full triad
    # in the bar's essential notes (section 4.4), per species. Fux's own lowest shares: 4/9 (Fig.121),
    # 7/9 (Figs.131-132), 3/9 (Fig.141; p.102: "the restrictions of this species make it impossible
    # to have a harmony perfect in all parts"), 5/9 (Fig.155).
    triad_share: tuple = ((2, 0.4), (3, 0.5), (4, 0.3), (5, 0.5))
    # T3.CAD.CLAUSULA when no pair closes by contrary steps but the bass steps down to the final
    # (Fig.125, mode on E with the cantus in the bass: the upper voices close on the fifth and the
    # major third). Other closes without a clausula stay errors.
    clausula_bass_step: str = "suggestion"


FUX_EXTRA = (
    (2, (("accented_save_leap", 3),)),                 # Fig.120: a skipped third saves the fifths
    (3, (("dissonant_neighbour", "lower"),)),          # Fig.132 bar 10, Mann n.2 p.92
)
FUX_LITERAL = ParamsS(t3=t3.FUX_LITERAL, species_profile="fux-literal", species_extra=FUX_EXTRA)
STRICT = ParamsS(t3=t3.STRICT, species_profile="strict-fux-2v",
                 species_extra=((2, (("accented_save_leap", 3),)), (3, (("dissonant_neighbour", "lower"),))),
                 sync_rest="suggestion", cadence_dim_fifth="warning", pedal_passing="warning", ficta_step_up="", clausula_bass_step="warning",
                 whole_fourth="suggestion")
PROFILES = {"fux-literal": FUX_LITERAL, "strict": STRICT}

ANALYSERS = {2: (ss.analyse2, ss.profile_params), 3: (ts.analyse3, ts.profile_params),
             4: (s4.analyse4, s4.profile_params), 5: (s5.analyse5, s5.profile_params)}

# Two-voice findings judged by layer 3 instead, or not used in three voices.
DROP = ("CP1.CLOSE.", "CP1.CAD.", "CP2.CAD.", "CP4.CAD.", "CP5.CAD.", "CP2.OPEN.", "CP3.OPEN.",
        "CP4.OPEN.", "CP5.OPEN.", "CP1.SPACING.", "CP1.CROSSING.", "CP1.OVERLAP", "CP1.MOTION.",
        "CP1.CLIMAX.", "CP1.PERFECT.", "CP1.LEAP.SIMULTANEOUS", "CP1.CROSS_RELATION.", "CP1.BATTUTA",
        "CP2.VERT.UNISON", "CP3.VERT.UNISON", "CP4.VERT.UNISON", "CP5.VERT.UNISON")
# Findings about the moving line itself: taken once, from its pair with the cantus.
LINE = ("MEL.", "CP1.MODE.", "CP2.MEL.", "CP3.MEL.", "CP4.MEL.", "CP5.MEL.", "CP2.RHYTHM.",
        "CP3.RHYTHM.", "CP4.RHYTHM.", "CP5.RHYTHM.", "CP5.EIGHTH.", "CP5.TIE.", "CP4.SYNC.SHARE",
        "CP4.SYNC.BROKEN_RUN")


# --------------------------------------------------------------------------
# Parsing: every voice becomes a list of events on a grid of eighths
# --------------------------------------------------------------------------
@dataclass
class Ev:
    bar: int
    pos: int              # eighths from the start of the bar
    dur: int
    pitch: Pitch          # None = rest or not entered
    tied: bool = False    # held over from the previous note
    rest: bool = False
    token: str = ""


def parse_voice(s):
    """'D4 F4 ...' (one whole note per bar) or 'r/2 A4/2 | ~/2 G4/2 | ...' (moving voice)."""
    evs, prev = [], None
    if "/" not in s:
        for i, t in enumerate(s.replace("|", " ").split()):
            rest = t == "r"
            evs.append(Ev(i, 0, UNIT, None if rest or t in ("_", "?") else P(t), rest=rest, token=t + "/1"))
        return evs
    for i, bar in enumerate(s.split("|")):
        pos = 0
        for t in bar.split():
            x, _, d = t.partition("/")
            dur = DUR.get(d, 2)
            if x == "~":
                e = Ev(i, pos, dur, prev.pitch if prev is not None else None, tied=True, token=t)
            elif x == "r":
                e = Ev(i, pos, dur, None, rest=True, token=t)
            else:
                e = Ev(i, pos, dur, None if x in ("_", "?") else P(x), token=t)
            evs.append(e)
            prev = e
            pos += dur
    return evs


def species_bars(evs, species):
    """The moving voice in the two-voice checker's own notation."""
    bars = {}
    for e in evs:
        bars.setdefault(e.bar, []).append(e)
    out = []
    for i in sorted(bars):
        b = bars[i]
        if species == 5:
            out.append([e.token for e in b])
            continue
        toks = []
        for e in b:
            x = e.token.partition("/")[0]
            if species in (2, 3) and x == "~":
                x = str(e.pitch) if e.pitch is not None else "_"   # a ligature: judged in layer 3
            if species == 4 and x == "r" and e.dur == UNIT:
                toks += ["r", "r"]
                continue
            toks.append(x)
        out.append(toks)
    return out


def at(evs, bar, pos):
    """The event sounding at (bar, pos), or None."""
    t = bar * UNIT + pos
    for e in evs:
        s = e.bar * UNIT + e.pos
        if s <= t < s + e.dur:
            return e
    return None


# --------------------------------------------------------------------------
# Analysis
# --------------------------------------------------------------------------
def analyse(final, species, voices, cf, params=FUX_LITERAL, fragment=False):
    """voices: {voice: string}. Returns findings (t3_reference.Finding, 'at' = 1-based bar)."""
    F = []
    p3 = params.t3

    def add(rule, sev, bar, vv="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, bar, vv, detail))

    evs = {v: parse_voice(voices[v]) for v in VOICES}
    moving = [v for v in VOICES if "/" in voices[v]]
    if len(moving) != 1:
        raise ValueError("exactly one moving voice expected")
    mv = moving[0]
    whole = [v for v in VOICES if v != mv]
    n = len(evs[cf])
    wline = {v: [e.pitch for e in evs[v]] for v in whole}
    final_pc = P(final + "4").midi % 12
    complete = not fragment and all(e.pitch is not None or e.rest for v in VOICES for e in evs[v])

    # ---- moments: every attack of any voice ------------------------------------------------
    times = sorted({e.bar * UNIT + e.pos for v in VOICES for e in evs[v] if not e.tied})
    moments = []
    for t in times:
        bar, pos = divmod(t, UNIT)
        if bar >= n:
            continue
        snd = {}
        for v in VOICES:
            e = at(evs[v], bar, pos)
            snd[v] = e.pitch if e is not None and not e.rest else None
        moments.append((bar, pos, snd))

    # ---- layer 1: the moving voice against each whole-note voice ---------------------------
    analyser, prof = ANALYSERS[species]
    extra = dict(dict(params.species_extra).get(species, ()))
    sp_params = prof(params.species_profile, extra)
    sbars = species_bars(evs[mv], species)
    ligatures = [e.bar for e in evs[mv] if e.tied and e.pos == 0] if species in (2, 3) else []
    pedal = set()
    for w in whole:
        other = [x for x in whole if x != w][0]
        position = "lower" if VOICES.index(w) > VOICES.index(mv) else "upper"
        found, _ = analyser(final, wline[w], sbars, position, fragment, sp_params,
                            floor=wline[other], floor_tritone=params.floor_tritone)
        for f in found:
            if f.rule.startswith(DROP):
                continue
            if f.rule.startswith(LINE) and w != cf:
                continue
            b = f.bars[0] - 1
            if b in ligatures and f.rule in ("CP2.VERT.DOWNBEAT_DISSONANCE", "CP2.MEL.REPEAT", "MEL.REPEAT.NOTE",
                                             "CP3.VERT.DOWNBEAT_DISSONANCE", "CP3.MEL.REPEAT"):
                continue                       # the cadence ligature (T3S.LIGATURE.*)
            if b + 1 in ligatures and f.rule in ("MEL.REPEAT.NOTE", "CP2.MEL.REPEAT", "CP3.MEL.REPEAT"):
                continue
            if species == 4 and f.rule == "CP4.RHYTHM.REST":
                continue                       # T3S.SYNC.REST / T3S.SYNC.OPEN_BAR_REST
            if species == 4 and f.rule == "CP4.RHYTHM.OPEN_REST" and any(e.rest for e in evs[mv] if e.bar == 0):
                continue
            if (params.pedal_ligature and f.rule == "CP4.VERT.WEAK_DISSONANCE" and b + 1 < n
                    and wline[w][b] is not None and wline[w][b] == wline[w][b + 1]):
                e = at(evs[mv], b, UNIT // 2)
                nx = at(evs[mv], b + 1, 0)
                if e is not None and nx is not None and nx.tied:
                    pedal.add(b)
                    continue                   # Fux pp.98-99, Fig.141 bar 3: the ligature over a held bass
            if (f.rule in ("CP4.SUSP.RESOLUTION", "CP5.SUSP.RESOLUTION", "CP2.VERT.WEAK_DISSONANCE",
                           "CP3.VERT.WEAK_DISSONANCE", "CP4.VERT.WEAK_DISSONANCE", "CP5.VERT.WEAK_DISSONANCE")
                    and complete and b == n - 2
                    and cadence_dim_fifth(evs[mv], wline, mv, w, n, final_pc)):
                add("T3S.CAD.DIM_FIFTH", params.cadence_dim_fifth, b + 1, pair_name(mv, w),
                    "the leading tone in the bass under a diminished fifth")
                continue
            sev = f.severity
            if f.rule.startswith(("MEL.REPEAT", "CP2.MEL.REPEAT")) and p3.repeat == "off" and sev != "error":
                continue
            relax = dict(p3.line_relax)
            if f.rule in relax and sev != "error":
                sev = relax[f.rule]
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                kept = ficta_judged(f, evs, mv, wline, whole, params, n)
                if kept is None:
                    continue
                sev = kept
            vv = mv if f.rule.startswith(LINE) else pair_name(mv, w)
            add(f.rule, sev, f.bars[0], vv, f.detail)

        if species == 2:
            accented_similar(evs[mv], wline[w], n, sp_params, lambda b1, b2, d: add(
                "CP2.PERFECT.ACCENTED", sp_params.accented_perfects, b1, pair_name(mv, w), d))

    # ---- layer 2: each whole-note added voice as a line (as t3_reference) -------------------
    for v in whole:
        if v == cf:
            continue
        found, _ = fs.analyse(final, wline[cf], wline[v], "lower" if v != "lower" else "upper",
                              fragment=not complete, params=p3.fs_params)
        for f in found:
            if not f.rule.startswith(t3.LINE_KEEP_MODAL):
                continue
            sev = f.severity
            if f.rule.startswith("MEL.REPEAT"):
                if p3.repeat == "off":
                    continue
                sev = p3.repeat
            relax = dict(p3.line_relax)
            if f.rule in relax and sev != "error":
                sev = relax[f.rule]
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                kept = ficta_judged(f, evs, v, wline, whole, params, n)
                if kept is None:
                    continue
                sev = kept
            add(f.rule, sev, f.bars[0], v, f.detail)

    # ---- layer 3: verticals ---------------------------------------------------------------
    a, b = whole
    seen = set()
    for bar, pos, snd in moments:
        x, y = snd[a], snd[b]
        if x is None or y is None:
            continue
        others = [snd[mv]] if snd[mv] is not None else []
        floor = min(others, key=lambda p: p.midi) if others else None
        iv = interval(x, y)
        c = classify_over(iv, x, y, floor, params.floor_tritone)
        if c == "dissonant" and (bar, "d") not in seen:
            seen.add((bar, "d"))
            if pedal_passing(wline, a, b, bar, n):
                add("T3S.WHOLE.PEDAL_PASSING", params.pedal_passing, bar + 1, pair_name(a, b), iv.name)
            else:
                add("T3.VERT.DISSONANT", "error", bar + 1, pair_name(a, b), iv.name)
        if iv.simple == 4 and iv.quality == "P" and (bar, "4") not in seen and pos == 0:
            seen.add((bar, "4"))
            add("T3S.WHOLE.FOURTH", params.whole_fourth, bar + 1, pair_name(a, b))
    for bar, pos, snd in moments:
        if any(snd[v] is None for v in VOICES):
            continue
        s = sounding(snd)
        up = interval(s[1][1], s[2][1])
        if up.simple in (4, 5) and up.quality in ("A", "d") and up.semis % 12 == 6:
            if all(classify(interval(s[0][1], q)) != "dissonant" for _, q in s[1:]) and (bar, "t") not in seen:
                seen.add((bar, "t"))
                add("T3.VERT.UPPER_TRITONE", p3.upper_tritone, bar + 1, pair_name(s[1][0], s[2][0]), up.name)
        if pos == 0 and (0 < bar < n - 1 or fragment):
            for v1, v2 in PAIRS:
                if snd[v1].midi == snd[v2].midi and (bar, "u", v1, v2) not in seen:
                    seen.add((bar, "u", v1, v2))
                    add("T3.VERT.UNISON", p3.unison, bar + 1, pair_name(v1, v2))
    progression(moments, n, p3, add)
    crossing(moments, p3, add)

    # ---- the triad (Fux p.71, p.78; p.91 for the quarters) ------------------------------------
    full = interior = 0
    for i in range(1, n - 1):
        cand = [snd for bar, pos, snd in moments if bar == i and essential(species, pos, i, evs[mv])]
        if not cand or any(snd[v] is None for snd in cand for v in whole):
            continue
        interior += 1
        if any(all(snd[v] is not None for v in VOICES) and t3.has_full_triad(*[p for _, p in sounding(snd)])
               for snd in cand):
            full += 1
    if complete and interior and full / interior < dict(params.triad_share)[species]:
        add("T3.TRIAD.SHARE", p3.triad_share_sev, 1, "", f"{full}/{interior} bars with the full triad")

    # ---- rests, ligatures -----------------------------------------------------------------
    for e in evs[mv]:
        if species == 4 and e.rest and e.bar > 0:
            add("T3S.SYNC.REST", params.sync_rest, e.bar + 1, mv)
        if species == 4 and e.rest and e.bar == 0 and e.dur == UNIT:
            add("T3S.SYNC.OPEN_BAR_REST", params.open_bar_rest, 1, mv)
    for lb in ligatures:
        if n - lb not in params.ligature_bars:
            add("T3S.LIGATURE.PLACE", "error", lb + 1, mv, "a ligature only at the cadence")
        e = at(evs[mv], lb, 0)
        nxt = next((x for x in evs[mv] if x.bar * UNIT + x.pos > lb * UNIT and not x.tied), None)
        sn = next((snd for bar, pos, snd in moments if bar == lb and pos == 0), None)
        if e is None or e.pitch is None or sn is None:
            continue
        diss = vertical_dissonant(mv, sn, params)
        if diss and (nxt is None or nxt.pitch is None or fs.melodic(e.pitch, nxt.pitch)[0].size != 2
                     or nxt.pitch.midi > e.pitch.midi):
            add("T3S.LIGATURE.RESOLUTION", "error", lb + 1, mv, "a dissonant ligature resolves down by step")
    if fragment:
        return F

    # ---- opening (Figs.121-159: the lowest sounding voice holds the final) -------------------
    first = [snd for bar, pos, snd in moments if bar == 0]
    if first:
        s0 = sounding({v: p for v, p in first[0].items() if p is not None})
        if s0 and s0[0][1].midi % 12 != final_pc:
            add("T3.OPEN.BASS", "error", 1, s0[0][0], str(s0[0][1]))
        for v, p in s0[1:]:
            iv = interval(s0[0][1], p)
            if iv.simple not in (1, 3, 5, 8):
                add("T3.OPEN.INTERVAL", "error", 1, pair_name(s0[0][0], v), iv.name)
        entry = next((e for e in evs[mv] if e.bar == 0 and e.pos > 0 and e.pitch is not None), None)
        if entry is not None and first[0][mv] is None:
            low = min((p for p in first[0].values() if p is not None), key=lambda p: p.midi)
            if entry.pitch.midi < low.midi:
                if entry.pitch.midi % 12 != final_pc:
                    add("T3.OPEN.BASS", "error", 1, mv, str(entry.pitch))
            else:
                iv = interval(low, entry.pitch)
                if iv.simple not in (1, 3, 5, 8):
                    add("T3.OPEN.INTERVAL", "error", 1, mv, iv.name)
    # ---- close and cadence (t3_reference) ----------------------------------------------------
    last = {v: at(evs[v], n - 1, 0) for v in VOICES}
    pen = {v: last_note(evs[v], n - 2) for v in VOICES}
    if all(last[v] is not None and last[v].pitch is not None for v in VOICES):
        s = sounding({v: last[v].pitch for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T3.CLOSE.BASS", "error", n, s[0][0], str(s[0][1]))
        for v, p in s[1:]:
            iv = interval(s[0][1], p)
            if iv.simple == 3 and iv.quality == "m":
                add("T3.CLOSE.MINOR_THIRD", "error", n, pair_name(s[0][0], v))
            elif iv.simple == 3:
                add("T3.CLOSE.MAJOR_THIRD", p3.close_major_third, n, pair_name(s[0][0], v))
            elif perfect_class(iv) is None:
                add("T3.CLOSE.INTERVAL", "error", n, pair_name(s[0][0], v), iv.name)
        if all(pen[v] is not None for v in VOICES):
            if not any(t3.clausula(pen[x], pen[y], last[x].pitch, last[y].pitch, final_pc) for x, y in PAIRS):
                bv = s[0][0]
                step = fs.melodic(pen[bv], last[bv].pitch)
                sev = params.clausula_bass_step if step[0].size == 2 and step[1] < 0 else "error"
                add("T3.CAD.CLAUSULA", sev, n - 1, "", "no pair of voices closes 2-1 against 7-1")
            if final in fs.CADENTIAL_RAISE:
                for v in VOICES:
                    p, q = pen[v], last[v].pitch
                    if q.midi % 12 == final_pc and p.step == fs.CADENTIAL_RAISE[final] and p.alter == 0 and q.midi > p.midi:
                        add("T3.CAD.LEADING_TONE", p3.fs_params.leading_tone, n - 1, v, f"{p} should be raised")
    return F


def accented_similar(mevs, wl, n, sp, report):
    """CP2.PERFECT.ACCENTED where the second downbeat is also reached by similar motion from the
    weak beat. ss_reference leaves that case to CP1.PERFECT.SIMILAR, which three voices replace by
    T3.PERFECT.DIRECT (off between some pairs), so it is judged here with the two-voice setting
    and Fux's saving skip (Fig.120)."""
    for i in range(n - 1):
        bar = [e for e in mevs if e.bar == i and e.pitch is not None]
        d1 = at(mevs, i, 0)
        d2 = at(mevs, i + 1, 0)
        if (d1 is None or d2 is None or d1.pitch is None or d2.pitch is None or d2.tied or d1.rest
                or wl[i] is None or wl[i + 1] is None or len(bar) < 2 or bar[0].pos != 0):
            continue
        a, b = interval(wl[i], d1.pitch), interval(wl[i + 1], d2.pitch)
        pa, pb = perfect_class(a), perfect_class(b)
        if not pb or pa != pb or motion(wl[i], d1.pitch, wl[i + 1], d2.pitch) not in ("similar", "parallel"):
            continue
        w = bar[-1]
        if motion(wl[i], w.pitch, wl[i + 1], d2.pitch) not in ("similar", "parallel"):
            continue                       # judged by ss_reference itself
        leap = max(fs.melodic(x.pitch, y.pitch)[0].size for x, y in zip(bar, bar[1:]))
        if sp.accented_save_leap and leap >= sp.accented_save_leap:
            continue
        report(i + 1, i + 2, f"{a.name} -> {b.name} on successive downbeats")


def last_note(evs, bar):
    notes = [e for e in evs if e.bar == bar and e.pitch is not None]
    return notes[-1].pitch if notes else None


def essential(species, pos, bar, mevs):
    """The notes that carry the bar's harmony (section 4.4): the downbeat in the second species
    (the marginal note on p.87: "the downbeat should always have full chords"), any of the first
    three quarters in the third (p.91), the second half in the fourth (Mann n.1 p.95: "the
    essential part is the upbeat"), and in the fifth the downbeat, or the second half after a
    ligature."""
    if species == 2:
        return pos == 0
    if species == 3:
        return pos in (0, 2, 4)
    if species == 4:
        return pos == UNIT // 2
    e = at(mevs, bar, 0)
    return pos == (UNIT // 2 if e is not None and e.tied else 0)


def vertical_dissonant(v, snd, params):
    """Is voice v dissonant against another sounding voice (reckoned from the bass)?"""
    p = snd[v]
    rest = [q for x, q in snd.items() if x != v and q is not None]
    for q in rest:
        third = [r for r in rest if r is not q]
        floor = third[0] if third else None
        if classify_over(interval(p, q), p, q, floor, params.floor_tritone) == "dissonant":
            return True
    return False


def cadence_dim_fifth(mevs, wline, mv, w, n, final_pc):
    """Figs.144, 151, 156: the moving voice is the bass; its last suspension resolves onto the
    leading tone a semitone below the final, a diminished fifth below the whole note w."""
    r = last_note(mevs, n - 2)
    q = wline[w][n - 2]
    if r is None or q is None or (r.midi - final_pc + 1) % 12 != 0:
        return False
    others = [wline[x][n - 2] for x in wline if wline[x][n - 2] is not None]
    if any(o.midi < r.midi for o in others):
        return False
    iv = interval(r, q)
    return iv.simple == 5 and iv.quality == "d"


def ficta_judged(f, evs, v, wline, whole, params, n):
    """t3_reference's two exceptions to CP1.MODE.FICTA_NONCADENTIAL (a raised note that avoids a
    tritone against another voice; the raised third of the final chord), plus the raised note
    rising a semitone (ficta_step_up). Returns the severity to report, or None."""
    i = f.bars[0] - 1
    notes = [e for e in evs[v] if e.bar == i and e.pitch is not None and e.pitch.alter != 0]
    for e in notes:
        p = e.pitch
        nat = Pitch(p.step, 0, p.octave)
        others = []
        for x in VOICES:
            if x == v:
                continue
            o = at(evs[x], e.bar, e.pos)
            if o is not None and o.pitch is not None:
                others.append(o.pitch)
        if any(interval(nat, o).simple in (4, 5) and interval(nat, o).quality in ("A", "d") for o in others):
            return None
        if i == n - 1 and others:
            bass = min(others + [p], key=lambda q: q.midi)
            if interval(bass, p).simple == 3:
                return None
        k = evs[v].index(e)
        nxt = next((x for x in evs[v][k + 1:] if not x.tied), None)
        if params.ficta_step_up and nxt is not None and nxt.pitch is not None and nxt.pitch.midi - p.midi == 1:
            return params.ficta_step_up
    return f.severity


def progression(moments, n, p3, add):
    """t3_reference.progression_rules between successive verticals (attacks) instead of bars."""
    for (b1, _, cur), (b2, pos2, nxt) in zip(moments, moments[1:]):
        full = all(nxt[v] is not None for v in VOICES)
        snd = [v for v, _ in sounding({v: p for v, p in nxt.items() if p is not None})]
        outer = {snd[0], snd[-1]}
        upper = {snd[-2], snd[-1]} if len(snd) == 3 else outer
        for a, b in PAIRS:
            x1, y1, x2, y2 = cur[a], cur[b], nxt[a], nxt[b]
            if None in (x1, y1, x2, y2):
                continue
            iv1, iv2 = interval(x1, y1), interval(x2, y2)
            mo = motion(x1, y1, x2, y2)
            pc1, pc2 = perfect_class(iv1), perfect_class(iv2)
            name = pair_name(a, b)
            is_outer = {a, b} == outer or not full
            is_upper = {a, b} == upper and full
            dim_fifth = iv2.simple == 5 and iv2.quality == "d" and is_upper
            if (pc2 or dim_fifth) and mo in ("similar", "parallel"):
                if pc1 == pc2 and pc2:
                    add("T3.PERFECT.PARALLEL", "error", b2 + 1, name, f"{iv1.name}->{iv2.name}")
                elif dim_fifth and iv1.simple == 5:
                    pass
                else:
                    sev = p3.direct_outer if is_outer else p3.direct_upper if is_upper else p3.direct_inner
                    if b2 == n - 1 and p3.direct_final_free:
                        sev = "off"
                    if sev != "off":
                        where = "outer" if is_outer else "upper" if is_upper else "inner"
                        add("T3.PERFECT.DIRECT", sev, b2 + 1, name, f"{where} {iv1.name}->{iv2.name}")
            if pc2 and pc1 == pc2 and mo == "contrary" and p3.perfect_contrary != "off":
                add("T3.PERFECT.CONTRARY", p3.perfect_contrary, b2 + 1, name, f"{iv1.name}->{iv2.name}")
            for p, q in ((x1, y2), (y1, x2)):
                if p.step == q.step and p.alter != q.alter:
                    add("T3.CROSS_RELATION", "error", b2 + 1, name, f"{p}/{q}")
            if p3.overlap != "off" and (a, b) != ("lower", "upper"):
                if x1.midi < y1.midi and x2.midi < y2.midi and (x2.midi > y1.midi or y2.midi < x1.midi):
                    add("T3.OVERLAP", p3.overlap, b2 + 1, name)


def crossing(moments, p3, add):
    if p3.crossing == "off":
        return
    seen = set()
    for bar, _, snd in moments:
        for a, b in (("middle", "upper"), ("lower", "middle")):
            p, q = snd[a], snd[b]
            if p is not None and q is not None and p.midi > q.midi and (bar, a) not in seen:
                seen.add((bar, a))
                add("T3.CROSSING", p3.crossing, bar + 1, pair_name(a, b))


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def pedal_passing(wline, a, b, bar, n):
    """The lower of the two whole-note voices holds its note through bars bar-1..bar+1 (a pedal)
    while the upper passes by step in one direction (Fux Fig.142)."""
    if not 0 < bar < n - 1:
        return False
    xs, ys = wline[a], wline[b]
    if any(v[k] is None for v in (xs, ys) for k in (bar - 1, bar, bar + 1)):
        return False
    lo, hi = (xs, ys) if xs[bar].midi < ys[bar].midi else (ys, xs)
    if not (lo[bar - 1].midi == lo[bar].midi == lo[bar + 1].midi):
        return False
    d1, d2 = hi[bar].dia - hi[bar - 1].dia, hi[bar + 1].dia - hi[bar].dia
    return d1 == d2 and abs(d1) == 1


def params_for(fx):
    base = PROFILES[fx["profile"]]
    over = dict(fx.get("params", {}))
    t3o = over.pop("t3", None)
    p = replace(base, **over) if over else base
    if t3o:
        p = replace(p, t3=replace(p.t3, **t3o))
    return p


def key_of(f):
    return (f.rule, f.severity, f.at, f.voices)


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found = analyse(fx["final"], fx["species"], fx["voices"], fx["cf"], params_for(fx), fx.get("fragment", False))
        got = {key_of(f) for f in found}
        exp = {(e["rule"], e["severity"], e["at"], e.get("voices", "")) for e in fx.get("expect", [])}
        ok = got == exp
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if key_of(f) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--analyse":
        prof, final, species, cf, up, mid, low = a[1:8]
        found = analyse(final, int(species), {"upper": up, "middle": mid, "lower": low}, cf, PROFILES[prof])
        for f in sorted(found, key=lambda f: f.at):
            print(f.at, f.rule, f.severity, f.voices, f.detail)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/three-voice-species.json") else 0)
