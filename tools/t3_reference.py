#!/usr/bin/env python3
"""
Punctus three-voice note-against-note reference checker (research aid).

The executable twin of docs/rulebook-three-voice.md, like the other tools/*_reference.py:
it proves that every fixture in fixtures/three-voice-first.json produces exactly the
findings the rulebook says it should. It is not the product engine.

Two families, each judged by its own source (the project owner's rule, 2026-12-09):
  * modal: Fux, Gradus Part II ch.1 (Mann 1965 pp.71-85), for the fux-literal and strict
    profiles. Line rules come from fs_reference.analyse; the three-voice rules are new.
  * tonal: Kennan, Counterpoint (4th ed.) ch.11 pp.156-159, for kennan-tonal-1to1.
    Line rules and the harmony layer come from tn_reference; the chord is now read from
    three notes, and Kennan's doubling and omission rules (Ex.18-19) are judged on it.

Every rule has a named id and its severity comes from a profile setting, so the rule
selector can offer it (rulebook-three-voice.md section 5).

Voices are named upper, middle, lower (the written parts). One of them is the cantus.

Usage:
    python3 -I tools/t3_reference.py fixtures/three-voice-first.json
    python3 -I tools/t3_reference.py --analyse-modal fux-literal D "D4 F4 ..." "F3 A3 ..." "D3 D3 ..." upper
    python3 -I tools/t3_reference.py --analyse-tonal "C major" 4/4 "E5 D5 C5 G4 | ..." "..." "..." upper
    python3 -I tools/t3_reference.py --search-modal fux-literal D "<cantus>" lower [limit]
    python3 -I tools/t3_reference.py --search-tonal "C major" 4/4 "<cantus bars>" upper [limit]
"""
import json
import os
import sys
from dataclasses import dataclass, field, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs_reference as fs  # noqa: E402
import tn_reference as tn  # noqa: E402
from fs_reference import P, Pitch, interval, melodic, motion, classify, perfect_class  # noqa: E402

VOICES = ("upper", "middle", "lower")
PAIRS = (("middle", "upper"), ("lower", "upper"), ("lower", "middle"))
SEV_WEIGHT = tn.SEV_WEIGHT


@dataclass(frozen=True)
class Finding:
    rule: str
    severity: str
    at: int                    # 1-based bar (modal) or beat (tonal)
    voices: str = ""           # "", "middle", "lower-upper" ...
    detail: str = ""


# --------------------------------------------------------------------------
# Profile settings (rulebook-three-voice.md section 5). Each field is one named toggle.
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Params3:
    family: str = "modal"
    # T3.PERFECT.DIRECT_OUTER: similar motion into a fifth or octave between the outer voices.
    # Fux tolerates it "if there is no other possibility" (p.76, p.78 Fig.101 bars 7-8).
    direct_outer: str = "suggestion"
    # ... between the two upper voices, a diminished fifth included: Fux's critique of Joseph's
    # Fig.98 (pp.76-77, Fig.99) and of Fig.151 (p.103, Fig.152)
    direct_upper: str = "warning"
    # ... except into the final chord, where Fux allows it (pp.76-77, Fig.100; Figs.101-119)
    direct_final_free: bool = True
    # ... between the lowest and the middle voice. Mann n.7 p.103: "already permitted in three
    # part writing if the voice leading is otherwise good"; Fux's Figs.106, 115, 116, 119 have it.
    direct_inner: str = "off"
    # T3.PERFECT.CONTRARY: consecutive perfects of one kind by contrary motion (2v Q2 setting)
    perfect_contrary: str = "off"
    # T3.VERT.UNISON: an interior unison between two voices (Fux p.79: "less harmonious than the octave")
    unison: str = "suggestion"
    # T3.TRIAD.SHARE: fewer than this share of interior bars has the full triad (Fux p.71, p.78)
    triad_share: float = 0.5
    triad_share_sev: str = "suggestion"
    # T3.VERT.UPPER_TRITONE: augmented fourth or diminished fifth between the two upper voices
    upper_tritone: str = "off"
    # T3.CLOSE.MAJOR_THIRD: a major third in the final chord (Fux pp.80-82: when the fifth would
    # make fifths in a row; "otherwise omit the third")
    close_major_third: str = "info"
    # MEL.REPEAT.* in three voices: Fux repeats notes freely (Figs.109, 110); strict keeps a suggestion
    repeat: str = "off"
    # Two-voice line rules that Fux's three-voice lines do not keep (his lowest voice leaps like a
    # harmonic bass): rule -> severity in three voices. Empty = unchanged.
    line_relax: tuple = ()
    # T3.CROSSING: voices crossing (Fux Fig.113 crosses; Kennan p.38 "should not cross")
    crossing: str = "off"
    # T3.OVERLAP: a voice moves past where its neighbour just was
    overlap: str = "off"
    # T3.SPACING.UPPER: upper voices more than an octave apart for more than `upper_spacing_beats`
    # in a row (Kennan p.159: "should not continue for long")
    upper_spacing: str = "off"
    upper_spacing_beats: int = 2
    # TN3.RANGE (Kennan p.159 Ex.22)
    ranges: tuple = ()
    range_sev: str = "off"
    # Harmonic bass (Kennan's own models, Ex.2 p.36 and Ex.25 p.160): the bottom voice may leap
    # more than the upper voices. Off: MEL.LEAP.RUN, MEL.STEPWISE.SHARE and MEL.RANGE.AMBITUS for
    # the lower voice; its TN3.RANGE top goes from C4 to D4 (Ex.25 beat 3). Leap sizes unchanged.
    harmonic_bass: bool = False
    # TN3.MEL.REPEAT_MIDDLE: repeated note in the middle voice (Kennan p.159, relaxed there only)
    repeat_middle: str = "suggestion"
    # TN3.CHORD.*: Kennan Ex.18-19 (p.156-157)
    no_third: str = "error"
    doubled_fifth: str = "warning"
    doubled_fifth_contrary: str = "suggestion"
    doubled_third: str = "suggestion"
    seventh_no_third: str = "suggestion"
    seventh_bare: str = "error"
    seventh_doubled: str = "error"
    # TN3.LT.INNER: the middle voice's leading tone falls to the fifth of the tonic at the close
    lt_inner_falls: str = "suggestion"
    fs_params: fs.Params = field(default_factory=fs.Params)


HARMONIC_BASS_OFF = ("MEL.LEAP.RUN", "MEL.STEPWISE.SHARE", "MEL.RANGE.AMBITUS")
HARMONIC_BASS_HIGH = "D4"


def ranges_of(params):
    """The TN3.RANGE limits in force: the harmonic bass reaches D4 (Kennan Ex.25 p.160)."""
    return tuple((v, lo, HARMONIC_BASS_HIGH if v == "lower" and params.harmonic_bass else hi)
                 for v, lo, hi in params.ranges)


FUX_RELAX = (("MEL.LEAP.RECOVERY", "suggestion"), ("MEL.LEAP.OUTLINE_NO_TURN", "suggestion"),
             ("MEL.LEAP.CONSECUTIVE_SAME_DIR", "suggestion"), ("MEL.OUTLINE.DISSONANT", "suggestion"),
             ("MEL.OUTLINE.TRITONE", "suggestion"), ("MEL.RANGE.AMBITUS", "suggestion"))
FUX_LITERAL = Params3(line_relax=FUX_RELAX,
                      fs_params=replace(fs.Params(), minor_sixth_down="off", major_sixth_down="error"))
STRICT = replace(FUX_LITERAL, direct_outer="warning", repeat="suggestion", crossing="suggestion",
                 overlap="suggestion", upper_tritone="suggestion", line_relax=(),
                 fs_params=replace(fs.Params(), minor_sixth_down="warning"))
KENNAN3 = Params3(
    family="tonal", direct_outer="error", direct_upper="off", direct_inner="off", perfect_contrary="error",
    unison="warning", triad_share_sev="off", crossing="error", overlap="off",
    upper_spacing="suggestion", ranges=(("upper", "C4", "A5"), ("middle", "F3", "E5"), ("lower", "E2", "C4")),
    range_sev="warning", close_major_third="off", harmonic_bass=True, fs_params=tn.KENNAN,
)
PROFILES = {"fux-literal": FUX_LITERAL, "strict": STRICT, "kennan-tonal-1to1": KENNAN3}


# --------------------------------------------------------------------------
# Shared helpers
# --------------------------------------------------------------------------
def sounding(chord):
    """Voices sorted low to high by pitch; ties keep the written order (lower, middle, upper)."""
    order = {"lower": 0, "middle": 1, "upper": 2}
    return sorted(chord.items(), key=lambda kv: (kv[1].midi, order[kv[0]]))


def pair_name(a, b):
    return "-".join(sorted((a, b), key=lambda v: VOICES.index(v), reverse=True))


def outer_pair(chord):
    s = sounding(chord)
    return {s[0][0], s[-1][0]}


def progression_rules(lines, n, params, add, tonal=False):
    """Rules between successive verticals, for each pair of voices."""
    for i in range(n - 1):
        cur = {v: lines[v][i] for v in VOICES}
        nxt = {v: lines[v][i + 1] for v in VOICES}
        if any(p is None for p in list(cur.values()) + list(nxt.values())):
            continue
        snd = [v for v, _ in sounding(nxt)]
        outer, upper = {snd[0], snd[2]}, {snd[1], snd[2]}
        for a, b in PAIRS:
            x1, y1, x2, y2 = cur[a], cur[b], nxt[a], nxt[b]
            iv1, iv2 = interval(x1, y1), interval(x2, y2)
            mo = motion(x1, y1, x2, y2)
            pc1, pc2 = perfect_class(iv1), perfect_class(iv2)
            name = pair_name(a, b)
            is_outer = {a, b} == outer
            is_upper = {a, b} == upper
            dim_fifth = iv2.simple == 5 and iv2.quality == "d" and is_upper and not tonal
            if (pc2 or dim_fifth) and mo in ("similar", "parallel"):
                if pc1 == pc2 and pc2:
                    add("T3.PERFECT.PARALLEL", "error", i + 1, name, f"{iv1.name}->{iv2.name}")
                elif dim_fifth and iv1.simple == 5:
                    pass                       # P5 -> d5 by similar motion: not a hidden fifth
                elif tonal and iv1.simple == 5 and iv1.quality == "d":
                    pass                       # d5 -> P5: TN.PERFECT.DIM_TO_PERFECT judges it (p.158)
                else:
                    sev = params.direct_outer if is_outer else params.direct_upper if is_upper else params.direct_inner
                    if tonal and is_outer:
                        # Kennan p.21 Ex.4d: an octave reached with the upper voice by step and the
                        # lower by leap is acceptable (tn_reference keeps the same exception)
                        hi_line = y1 if y2.midi >= x2.midi else x1
                        hi_next = y2 if y2.midi >= x2.midi else x2
                        lo_line = x1 if hi_line is y1 else y1
                        lo_next = x2 if hi_next is y2 else y2
                        if iv2.simple == 8 and interval(hi_line, hi_next).size == 2 and interval(lo_line, lo_next).size > 2:
                            sev = "off"
                    if i + 2 == n and params.direct_final_free and not tonal:
                        sev = "off"            # into the final chord "because there is no other possibility" (Fux pp.76-77)
                    if sev != "off":
                        where = "outer" if is_outer else "upper" if is_upper else "inner"
                        add("T3.PERFECT.DIRECT", sev, i + 1, name, f"{where} {iv1.name}->{iv2.name}")
            if pc2 and pc1 == pc2 and mo == "contrary" and params.perfect_contrary != "off":
                add("T3.PERFECT.CONTRARY", params.perfect_contrary, i + 1, name, f"{iv1.name}->{iv2.name}")
            # chromatic cross relation between two voices (Fux p.39 'harsh relation')
            for p, q in ((x1, y2), (y1, x2)):
                if p.step == q.step and p.alter != q.alter:
                    add("T3.CROSS_RELATION", "error", i + 1, name, f"{p}/{q}")
            # overlap: a voice passes where its neighbour just was (adjacent written voices only)
            if params.overlap != "off" and (a, b) != ("lower", "upper"):
                if x1.midi < y1.midi and x2.midi < y2.midi and (x2.midi > y1.midi or y2.midi < x1.midi):
                    add("T3.OVERLAP", params.overlap, i + 1, name)


def crossing_rules(lines, n, params, add):
    if params.crossing == "off":
        return
    for i in range(n):
        for a, b in (("middle", "upper"), ("lower", "middle")):
            p, q = lines[a][i], lines[b][i]
            if p is not None and q is not None and p.midi > q.midi:
                add("T3.CROSSING", params.crossing, i + 1, pair_name(a, b))


def spacing_rules(lines, n, params, add):
    if params.upper_spacing == "off":
        return
    run = 0
    for i in range(n + 1):
        wide = False
        if i < n and all(lines[v][i] is not None for v in VOICES):
            s = sounding({v: lines[v][i] for v in VOICES})
            wide = s[2][1].midi - s[1][1].midi > 12
        if wide:
            run += 1
        else:
            if run > params.upper_spacing_beats:
                add("T3.SPACING.UPPER", params.upper_spacing, i - run + 1, "", f"{run} in a row")
            run = 0


def range_rules(lines, added, n, params, add):
    if params.range_sev == "off":
        return
    for v, lo, hi in ranges_of(params):
        if v not in added:
            continue
        for i, p in enumerate(lines[v]):
            if p is not None and not (P(lo).midi <= p.midi <= P(hi).midi):
                add("TN3.RANGE", params.range_sev, i + 1, v, f"{p} outside {lo}-{hi}")


# --------------------------------------------------------------------------
# Modal (Fux)
# --------------------------------------------------------------------------
LINE_KEEP_MODAL = ("MEL.", "CP1.MODE.")


def analyse_modal(final, lines, cf, params=FUX_LITERAL, fragment=False):
    """lines: {voice: [Pitch|None]*n}. Returns findings."""
    F = []
    n = len(lines[cf])

    def add(rule, sev, at, voices="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, at, voices, detail))

    added = [v for v in VOICES if v != cf]
    complete = all(p is not None for v in VOICES for p in lines[v]) and not fragment
    # ---- each added voice as a line: the two-voice melodic rules (fs_reference) --------------
    for v in added:
        other = lines[cf]
        found, _ = fs.analyse(final, other, lines[v], "lower" if v != "lower" else "upper",
                              fragment=not complete, params=params.fs_params)
        for f in found:
            if not f.rule.startswith(LINE_KEEP_MODAL):
                continue
            if f.rule.startswith("MEL.REPEAT"):
                if params.repeat == "off":
                    continue
                f = replace(f, severity=params.repeat)
            relax = dict(params.line_relax)
            if f.rule in relax and f.severity != "error":
                f = replace(f, severity=relax[f.rule])
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL":
                # musica ficta that avoids a tritone against another voice (Fux Figs.113-114 bar 11:
                # F-sharp over B)
                i = f.bars[0] - 1
                p = lines[v][i]
                nat = Pitch(p.step, 0, p.octave)
                others = [lines[x][i] for x in VOICES if x != v and lines[x][i] is not None]
                if any(interval(nat, o).simple in (4, 5) and interval(nat, o).quality in ("A", "d") for o in others):
                    continue
            if f.rule == "CP1.MODE.FICTA_NONCADENTIAL" and complete and f.bars[0] == n:
                # the raised third of the final chord (Fux pp.81-82, Figs.106, 108): judged by
                # T3.CLOSE.MAJOR_THIRD instead
                bass = sounding({x: lines[x][n - 1] for x in VOICES})[0][1]
                if interval(bass, lines[v][n - 1]).simple == 3:
                    continue
            add(f.rule, f.severity, f.bars[0], v, f.detail)
    # ---- verticals ------------------------------------------------------------------------
    full = interior = 0
    for i in range(n):
        if any(lines[v][i] is None for v in VOICES):
            continue
        chord = {v: lines[v][i] for v in VOICES}
        s = sounding(chord)
        (bv, bass), (mv, mid), (tv, top) = s
        for v, p in ((mv, mid), (tv, top)):
            iv = interval(bass, p)
            if classify(iv) == "dissonant":
                add("T3.VERT.DISSONANT", "error", i + 1, pair_name(bv, v), iv.name)
        up = interval(mid, top)
        if iv_dissonant_upper(up):
            add("T3.VERT.DISSONANT", "error", i + 1, pair_name(mv, tv), up.name)
        elif up.simple in (4, 5) and up.quality in ("A", "d"):
            add("T3.VERT.UPPER_TRITONE", params.upper_tritone, i + 1, pair_name(mv, tv), up.name)
        if 0 < i < n - 1 or fragment:
            for a, b in PAIRS:
                if chord[a].midi == chord[b].midi:
                    add("T3.VERT.UNISON", params.unison, i + 1, pair_name(a, b))
            interior += 1
            if has_full_triad(bass, mid, top):
                full += 1
    if complete and interior and full / interior < params.triad_share:
        add("T3.TRIAD.SHARE", params.triad_share_sev, 1, "", f"{full}/{interior} bars with the full triad")
    progression_rules(lines, n, params, add)
    crossing_rules(lines, n, params, add)
    if fragment:
        return F
    final_pc = P(final + "4").midi % 12
    # ---- opening (Fux Figs.101-119: the lowest voice always sounds the final) ---------------
    if all(lines[v][0] is not None for v in VOICES):
        s = sounding({v: lines[v][0] for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T3.OPEN.BASS", "error", 1, s[0][0], str(s[0][1]))
        for v, p in s[1:]:
            iv = interval(s[0][1], p)
            if iv.simple not in (1, 3, 5, 8):
                add("T3.OPEN.INTERVAL", "error", 1, pair_name(s[0][0], v), iv.name)
    # ---- close ---------------------------------------------------------------------------
    if all(lines[v][n - 1] is not None for v in VOICES):
        s = sounding({v: lines[v][n - 1] for v in VOICES})
        if s[0][1].midi % 12 != final_pc:
            add("T3.CLOSE.BASS", "error", n, s[0][0], str(s[0][1]))
        for v, p in s[1:]:
            iv = interval(s[0][1], p)
            if iv.simple == 3 and iv.quality == "m":
                add("T3.CLOSE.MINOR_THIRD", "error", n, pair_name(s[0][0], v))
            elif iv.simple == 3:
                add("T3.CLOSE.MAJOR_THIRD", params.close_major_third, n, pair_name(s[0][0], v))
            elif perfect_class(iv) is None:
                add("T3.CLOSE.INTERVAL", "error", n, pair_name(s[0][0], v), iv.name)
    # ---- cadence: the two-voice clausula between some pair (Fux p.78; Figs.101-119) ---------
    if n >= 2 and all(lines[v][k] is not None for v in VOICES for k in (n - 2, n - 1)):
        found_clausula = False
        for a, b in PAIRS:
            if clausula(lines[a][n - 2], lines[b][n - 2], lines[a][n - 1], lines[b][n - 1], final_pc):
                found_clausula = True
        if not found_clausula:
            add("T3.CAD.CLAUSULA", "error", n - 1, "", "no pair of voices closes 2-1 against 7-1")
        if final in fs.CADENTIAL_RAISE:
            for v in VOICES:
                p, q = lines[v][n - 2], lines[v][n - 1]
                if q.midi % 12 == final_pc and p.step == fs.CADENTIAL_RAISE[final] and p.alter == 0 and q.midi > p.midi:
                    add("T3.CAD.LEADING_TONE", params.fs_params.leading_tone, n - 1, v, f"{p} should be raised")
    return F


def iv_dissonant_upper(iv):
    """Between the upper voices the fourth is consonant (Kennan p.157; Fux p.71 counts only from
    the bass); seconds, sevenths and ninths are not."""
    return iv.simple in (2, 7) and not (iv.size == 1)


def has_full_triad(bass, mid, top):
    """Fux's harmonic triad (p.71), with the sixth counted as equal to the fifth (Mann n.3 p.72)."""
    pcs = {p.midi % 12 for p in (bass, mid, top)}
    if len(pcs) < 3:
        return False
    sims = {interval(bass, p).simple for p in (mid, top)}
    return 3 in sims and (5 in sims or 6 in sims)


def clausula(a1, b1, a2, b2, final_pc):
    """One voice steps down to the final, the other steps up to it, from a sixth to an octave or
    a third to a unison (compound intervals included)."""
    if a2.midi % 12 != final_pc or b2.midi % 12 != final_pc:
        return False
    da, db = a2.midi - a1.midi, b2.midi - b1.midi
    if not (interval(a1, a2).size == 2 and interval(b1, b2).size == 2 and da * db < 0):
        return False
    iv1 = interval(a1, b1)
    return iv1.simple in (3, 6) and classify(iv1) == "imperfect"


# --------------------------------------------------------------------------
# Tonal (Kennan): the harmony layer on three notes
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Reading3(tn.Reading):
    roles: tuple = ()          # (lower, middle, upper) roles in sounding order: R 3 5 7

    @property
    def rootless(self):
        return "R" not in self.roles and not self.chord.seventh and self.bass != "5"


def is_dissonant_pair(x, y, lowest):
    """A dissonant pair of a three-voice vertical: against the lowest note every interval but a
    third, fifth, sixth or octave; between the upper notes the fourth is consonant (p.157)."""
    iv = interval(x, y)
    if lowest:
        return classify(iv) == "dissonant"
    return classify(iv) == "dissonant" and not (iv.simple == 4 and iv.quality == "P")


def readings3(key, notes):
    """All implied chords for one three-note vertical, notes sounding low to high. A dissonant
    pair is allowed only where the chord explains it: the seventh of a seventh chord against
    another member (Kennan p.157 Ex.19-20) or the tritone of a diminished triad or of V7 (p.31,
    Ex.19d). A perfect fourth above the lowest note is never essential (p.157)."""
    out = []
    pairs = [(a, b, a == 0) for a in range(3) for b in range(a + 1, 3)]
    for ch in tn.VOCAB[key.mode]:
        roles = tuple(ch.role(key, p) for p in notes)
        if None in roles:
            continue
        if ch.seventh and "7" not in roles:
            continue
        ok = True
        for a, b, low in pairs:
            if not is_dissonant_pair(notes[a], notes[b], low):
                continue
            iv = interval(notes[a], notes[b])
            tritone = iv.simple in (4, 5) and iv.quality in ("A", "d")
            if low and iv.simple == 4 and iv.quality == "P":
                ok = False
            elif "7" in (roles[a], roles[b]) and ch.seventh:
                pass
            elif tritone and (ch.name.endswith("°") or ch.seventh):
                pass
            else:
                ok = False
        if not ok:
            continue
        pref = ch.pref
        if roles[0] == "3":
            pref += 0.3
        if roles[0] == "5" and not ch.seventh:
            pref += 1.0
        if ch.seventh and "3" not in roles:
            pref += 1.0
        if "3" not in roles:
            pref += 2.0
        if ch.name.endswith("°") and roles[0] == "R":
            pref += 2.0
        out.append(Reading3(ch, roles[0], roles[-1], pref, roles))
    return out


class Ctx3(tn.Ctx):
    def __init__(self, key, lower, middle, upper, strength, n, fragment):
        super().__init__(key, lower, upper, strength, n, fragment)
        self.middle = middle


def structure_rules(ctx, i, cur, params):
    """Kennan Ex.18-19 (pp.156-157): which chord members are present, which doubled."""
    out = []
    roles = cur.roles
    key, n = ctx.key, ctx.n
    count = {r: roles.count(r) for r in set(roles)}
    edge = i in (0, n - 1) and not ctx.fragment
    if cur.chord.seventh:
        if "3" not in roles and "5" not in roles:
            out.append(("TN3.SEVENTH.BARE", params.seventh_bare, cur.label))
        elif "3" not in roles:
            out.append(("TN3.SEVENTH.NO_THIRD", params.seventh_no_third, cur.label))
        if count.get("7", 0) > 1:
            out.append(("TN3.SEVENTH.DOUBLED", params.seventh_doubled, cur.label))
        return out
    if "3" not in roles:
        if not (edge and count.get("R", 0) == 3):
            out.append(("TN3.CHORD.NO_THIRD", params.no_third, cur.label))
        return out
    # a tripled third or fifth has no third or no root: a single pitch class is read as a root
    # and judged by TN3.CHORD.NO_THIRD (Kennan p.156: "tripled thirds and fifths are avoided")
    lines = (ctx.lower, ctx.middle, ctx.upper)
    contrary_steps = (0 < i < n - 1 and all(interval(l[i - 1], l[i]).size == 2 and interval(l[i], l[i + 1]).size == 2
                                            for l in (ctx.lower, ctx.upper))
                      and motion(ctx.lower[i - 1], ctx.upper[i - 1], ctx.lower[i], ctx.upper[i]) == "contrary")
    if "R" not in roles and count.get("5", 0) == 2:
        out.append(("TN3.CHORD.DOUBLED_FIFTH", params.doubled_fifth_contrary if contrary_steps else params.doubled_fifth, cur.label))
    if count.get("3", 0) == 2:
        lt_doubled = any(key.is_lt(l[i]) for l in lines) and cur.chord.name in tn.DOMINANTS
        if not lt_doubled:
            secondary = cur.chord.name not in (tn.TONIC[key.mode], "IV", "iv", "V")
            if not (contrary_steps or secondary):
                out.append(("TN3.CHORD.DOUBLED_THIRD", params.doubled_third, cur.label))
    return out


def rules3_at(ctx, i, prev, cur, nxt, params):
    out = []
    if cur is not None:
        out += structure_rules(ctx, i, cur, params)
    for rule, sev, detail in tn.rules_at(ctx, i, prev, cur, nxt):
        if rule == "TN.VERT.DOUBLED_THIRD":
            continue                   # judged on three notes by TN3.CHORD.DOUBLED_THIRD
        out.append((rule, sev, detail))
    # the middle voice: leading tone and seventh (tn.rules_at looks at the outer voices only)
    if cur is not None and nxt is not None and i < ctx.n - 1:
        key = ctx.key
        p, q = ctx.middle[i], ctx.middle[i + 1]
        if cur.chord.name in tn.DOMINANTS and nxt.chord.name in (tn.TONIC[key.mode], "vi", "VI") and key.is_lt(p):
            if not (key.is_tonic(q) and q.midi - p.midi in (1, 2)):
                falls_to_fifth = (i + 1 == ctx.n - 1 and not ctx.fragment and nxt.chord.role(key, q) == "5"
                                  and p.midi - q.midi in (3, 4))
                if falls_to_fifth:
                    out.append(("TN3.LT.INNER", params.lt_inner_falls, f"{p} to {q}"))
                else:
                    out.append(("TN.LT.RESOLUTION", "error", f"{p} to {q}"))
        if cur.chord.seventh and cur.chord.role(key, p) == "7":
            iv, d = melodic(p, q)
            if not (d < 0 and iv.size == 2):
                out.append(("TN.SEVENTH.RESOLUTION", "error", f"{p} to {q}"))
    return out


def best_reading3(ctx, cands, params):
    n = ctx.n
    states = {}
    for c in cands[0]:
        states[(None, c)] = ((c.pref + tn.trans_pref(None, c) if c else 0.0), [c])
    for i in range(1, n + 1):
        new = {}
        for (a, b), (cs, path) in states.items():
            for c in (cands[i] if i < n else [None]):
                f = rules3_at(ctx, i - 1, a, b, c, params)
                total = cs + tn.cost(f) + (c.pref + tn.trans_pref(b, c) if c is not None else 0.0)
                k = (b, c)
                if k not in new or total < new[k][0] - 1e-9:
                    new[k] = (total, path + ([c] if i < n else []))
        states = new
    return min(states.values(), key=lambda v: v[0])[1]


def analyse_tonal(key, metre, bars, cf, params=KENNAN3, pins=None, fragment=False):
    """bars: {voice: [[Pitch|None]]} grouped by bar. Returns (findings, analysis or None)."""
    lines = {v: [p for bar in bars[v] for p in bar] for v in VOICES}
    n = len(lines[cf])
    strength = tn.beat_strength(metre, bars[cf])
    F = []

    def add(rule, sev, at, voices="", detail=""):
        if sev != "off":
            F.append(Finding(rule, sev, at, voices, detail))

    added = [v for v in VOICES if v != cf]
    complete = all(p is not None for v in VOICES for p in lines[v]) and not fragment
    # ---- lines ---------------------------------------------------------------------------
    for v in added:
        line = lines[v]
        found, _ = fs.analyse(key.tonic, lines[cf], line, "lower" if v != "lower" else "upper",
                              fragment=not complete, params=params.fs_params)
        for f in found:
            if f.rule.startswith("MEL.") and f.rule in tn.KEEP:
                if v == "lower" and params.harmonic_bass and f.rule in HARMONIC_BASS_OFF:
                    continue
                add(f.rule, f.severity, f.bars[0], v, f.detail)
        notes = [(i, p) for i, p in enumerate(line) if p is not None]
        for (i, p), (j, q) in zip(notes, notes[1:]):
            if j != i + 1:
                continue
            if p.midi == q.midi:
                if v == "middle":
                    add("TN3.MEL.REPEAT_MIDDLE", params.repeat_middle, i + 1, v)   # p.159
                else:
                    add("TN.MEL.REPEAT", "error", i + 1, v)                        # p.38
                continue
            iv, d = melodic(p, q)
            sev = tn.melodic_interval_rule(iv, d)
            if sev:
                add("TN.MEL.INTERVAL", sev, i + 1, v, f"{iv.name} {'up' if d > 0 else 'down'}")
            if key.mode == "minor":
                dg, diff = key.degree(p)
                if dg == 5 and diff == 1 and d < 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", i + 1, v, f"raised 6th {p} falls")
                if dg == 6 and diff == 0 and d > 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", i + 1, v, f"lowered 7th {p} rises")
        for i, p in notes:
            if not key.in_key(p):
                add("TN.KEY.CHROMATIC", "error", i + 1, v, str(p))
    range_rules(lines, added, n, params, add)
    # ---- verticals -----------------------------------------------------------------------
    have = [all(lines[v][i] is not None for v in VOICES) for i in range(n)]
    cands = []
    for i in range(n):
        if not have[i]:
            cands.append([None])
            continue
        s = sounding({v: lines[v][i] for v in VOICES})
        notes = [p for _, p in s]
        rs = readings3(key, notes)
        if not rs:
            # a dissonance no chord of the key explains (p.157; the fourth above the bass, p.32)
            for a, b, low in ((0, 1, True), (0, 2, True), (1, 2, False)):
                if is_dissonant_pair(s[a][1], s[b][1], low):
                    add("TN.VERT.DISSONANT", "error", i + 1, pair_name(s[a][0], s[b][0]),
                        interval(s[a][1], s[b][1]).name)
        if not rs and all(key.in_key(p) for p in notes) and not any(f.rule == "TN.VERT.DISSONANT" and f.at == i + 1 for f in F):
            add("TN.HARM.NO_CHORD", "warning", i + 1, "", " ".join(map(str, notes)))
        if any(key.is_lt(p) for p in notes) and sum(1 for p in notes if key.is_lt(p)) > 1:
            add("TN.VERT.DOUBLED_LT", "error", i + 1)
        if 0 < i < n - 1:
            for a, b in PAIRS:
                if lines[a][i].midi == lines[b][i].midi:
                    add("T3.VERT.UNISON", params.unison, i + 1, pair_name(a, b))
        # d5 -> P5: acceptable between the upper voices only (p.158 Ex.21)
        if i + 1 < n and have[i + 1]:
            for a, b in PAIRS:
                x = interval(lines[a][i], lines[b][i])
                y = interval(lines[a][i + 1], lines[b][i + 1])
                if x.simple == 5 and x.quality == "d" and y.simple == 5 and y.quality == "P":
                    lowest = s[0][0]
                    if lowest in (a, b):
                        add("TN.PERFECT.DIM_TO_PERFECT", "error", i + 1, pair_name(a, b))
        pin = pins[i] if pins else None
        if pin and rs:
            name, fig = tn.parse_label(pin)
            keep = [r for r in rs if r.chord.name == name and (fig is None or tn.FIG[r.chord.seventh][r.bass] == fig)]
            if keep:
                rs = keep
            else:
                add("TN.HARM.PIN", "error", i + 1, "", f"{pin} does not fit")
        cands.append(rs or [None])
    progression_rules(lines, n, params, add, tonal=True)
    crossing_rules(lines, n, params, add)
    spacing_rules(lines, n, params, add)
    # ---- harmony -------------------------------------------------------------------------
    upto = n
    while upto > 0 and not have[upto - 1]:
        upto -= 1
    if upto == 0 or not all(have[:upto]):
        return F, None
    frag = fragment or upto < n
    ctx = Ctx3(key, lines["lower"][:upto], lines["middle"][:upto], lines["upper"][:upto], strength[:upto], upto, frag)
    # with crossing (an error in Kennan) the written lower voice is still read as the bass
    path = best_reading3(ctx, cands[:upto], params)
    for i in range(upto):
        prev = path[i - 1] if i > 0 else None
        nxt = path[i + 1] if i < upto - 1 else None
        for rule, sev, detail in rules3_at(ctx, i, prev, path[i], nxt, params):
            add(rule, sev, i + 1, "", detail)
    return F, ([r.label if r else "?" for r in path] if upto == n else None)


# --------------------------------------------------------------------------
# Fixtures, search and command line
# --------------------------------------------------------------------------
def parse_line(s):
    return [None if x in ("_", "?") else P(x) for x in s.replace("|", " ").split()]


def parse_bars(s):
    return [[None if x in ("_", "?") else P(x) for x in bar.split()] for bar in s.split("|")]


def params_for(fx):
    base = PROFILES[fx["profile"]]
    over = fx.get("params", {})
    fsp = over.pop("fs", None) if over else None
    p = replace(base, **over) if over else base
    if fsp:
        p = replace(p, fs_params=replace(p.fs_params, **fsp))
    return p


def run_one(fx):
    params = params_for(dict(fx, params=dict(fx.get("params", {}))))
    if params.family == "modal":
        lines = {v: parse_line(fx["voices"][v]) for v in VOICES}
        found = analyse_modal(fx["final"], lines, fx["cf"], params, fx.get("fragment", False))
        return found, None
    bars = {v: parse_bars(fx["voices"][v]) for v in VOICES}
    pins = [None if x in ("_", "?") else x for x in fx["harmony"].replace("|", " ").split()] if fx.get("harmony") else None
    return analyse_tonal(tn.parse_key(fx["key"]), fx["metre"], bars, fx["cf"], params, pins, fx.get("fragment", False))


def key_of(f):
    return (f.rule, f.severity, f.at, f.voices)


def run_fixtures(path, verbose=False):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = run_one(fx)
        got = {key_of(f) for f in found}
        exp = {(e["rule"], e["severity"], e["at"], e.get("voices", "")) for e in fx.get("expect", [])}
        ok = got == exp
        if fx.get("analysis"):
            ok = ok and analysis == fx["analysis"].replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if key_of(f) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if fx.get("analysis") and analysis != fx["analysis"].replace("|", " ").split():
                print("    analysis:  ", " ".join(analysis or []), "expected", fx["analysis"])
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def pool_for(lo, hi, ok):
    out = []
    for octave in range(1, 7):
        for step in fs.STEPS:
            for acc in ("", "#", "b"):
                p = P(f"{step}{acc}{octave}")
                if P(lo).midi <= p.midi <= P(hi).midi and ok(p):
                    out.append(p)
    return out


def search(check, cf_line, cf, ranges, pool_ok, limit=10, budget=200000, vertical_ok=None, seed=None):
    """Depth-first search for two added voices with no error or warning. check(lines, fragment)
    returns findings. ranges: {voice: (lo, hi)}."""
    n = len(cf_line)
    added = [v for v in VOICES if v != cf]
    pools = {v: pool_for(*ranges[v], pool_ok) for v in added}
    found, tries = [], [0]

    def rec(k, lines):
        if len(found) >= limit or tries[0] > budget:
            return
        if k == n:
            F = check(lines, False)
            if not any(f.severity in ("error", "warning") for f in F):
                found.append({v: lines[v][:] for v in added})
            return
        pairs = [(p, q) for p in pools[added[0]] for q in pools[added[1]]
                 if vertical_ok is None or vertical_ok(k, {added[0]: p, added[1]: q, cf: cf_line[k]})]
        if seed is not None:
            import random
            random.Random(seed * 1000 + k).shuffle(pairs)
        for p, q in pairs:
            if True:
                tries[0] += 1
                lines[added[0]][k], lines[added[1]][k] = p, q
                F = check(lines, True)
                if not any(f.severity in ("error", "warning") and f.at <= k + 1 for f in F):
                    rec(k + 1, lines)
                lines[added[0]][k] = lines[added[1]][k] = None
                if len(found) >= limit:
                    return

    lines = {v: ([None] * n if v != cf else cf_line[:]) for v in VOICES}
    rec(0, lines)
    return found


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--analyse-modal":
        prof, final, up, mid, low, cf = a[1:7]
        lines = {"upper": parse_line(up), "middle": parse_line(mid), "lower": parse_line(low)}
        for f in sorted(analyse_modal(final, lines, cf, PROFILES[prof]), key=lambda f: f.at):
            print(f.at, f.rule, f.severity, f.voices, f.detail)
    elif a and a[0] == "--analyse-tonal":
        k, metre, up, mid, low, cf = a[1:7]
        bars = {"upper": parse_bars(up), "middle": parse_bars(mid), "lower": parse_bars(low)}
        F, an = analyse_tonal(tn.parse_key(k), metre, bars, cf)
        for f in sorted(F, key=lambda f: f.at):
            print(f.at, f.rule, f.severity, f.voices, f.detail)
        print("analysis:", " ".join(an or []))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/three-voice-first.json") else 0)
