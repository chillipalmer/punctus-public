#!/usr/bin/env python3
"""
Punctus tonal task-variety reference: the exercise formats of Kennan's Workbook that reuse the
stage checkers with something added (docs/rulebook-tonal-task-variety.md).

Research aid, like the other tools/*_reference.py: the executable twin of the chapter. It adds
no new counterpoint rules. It adds what each format asks for on top of a stage checker:

  * elaborate (TV.ELABORATE): a 2:1, 3:1 or 4:1 line written from a 1:1 counterpoint, the
    student's own or a given one (Kennan pp.46-48 Ex.14, 18; p.64 Ex.10; Workbook p.19 n.).
    The florid line is judged by tn2_reference.py; TV.ELABORATE.FRAME asks that each beat still
    carries the 1:1 note: on the beat itself, or as a chord tone the beat can stand for after an
    accented non-harmonic tone (the basis of tdr_reference.py, DR.REDUCE).
  * convert: the student's own 1:1 turned into divided activity (Workbook p.30). No new rule:
    tnd_reference.py with the 1:1 as the basis. TV.CHAIN.FRAME: the 1:1 must have no error or
    warning before it is converted or elaborated (Kennan p.48: parallels in a 1:1 version are
    not cured by the notes added between).
  * marked (TV.MARKED): a diatonic cantus with beats marked * where the student implies an
    altered harmony, "in most cases a secondary dominant" (Workbook p.15); a mark in brackets is
    optional and asks nothing. Judged by tn_reference.py (1:1) or tn2_reference.py (2:1) with
    chromatic=True; TV.MARKED.ALTERED when the marked beat is read as a diatonic chord.
  * chorale (TV.FERMATA): a chorale tune as the cantus, quarters with some eighths, the phrases
    ended by fermatas (Workbook pp.17-18, 23-26). Judged by tnr_reference.py on the pulse grid.
    "At fermatas within a chorale melody, the motion may either continue or pause" (Workbook
    p.17): a pause on the fermata beat is not a TND.PULSE.GAP. The fermata ends a phrase:
    TN.CAD.INTERIOR as in rulebook-tonal-harmonic-rhythm.md, read from the beat's numeral.

Usage:
    python3 -I tools/ttv_reference.py fixtures/tonal-task-variety.json
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fs_reference import P, Finding  # noqa: E402
import tn_reference as tn  # noqa: E402
import tn2_reference as tn2  # noqa: E402
import tnd_reference as tnd  # noqa: E402
import tnr_reference as tnr  # noqa: E402
import tdr_reference as tdr  # noqa: E402

TONIC = {"major": "I", "minor": "i"}


def bars_of(s):
    """Pitch bars, as tn_reference reads a cantus."""
    return tn.parse_bars(s)


def line_of(s):
    return [P(x) for x in s.replace("|", " ").split()]


def regroup(line, cf_bars):
    out, k = [], 0
    for b in cf_bars:
        out.append(line[k:k + len(b)])
        k += len(b)
    return out


def is_altered(label):
    """An altered harmony (rulebook-tonal-chromatic.md §2): an applied chord or the Neapolitan."""
    return "/" in label or label.startswith("N")


# --------------------------------------------------------------------------
# TV.CHAIN  the 1:1 a chained exercise starts from
# --------------------------------------------------------------------------
def chain_frame(key, metre, cf_bars, frame, cf_position, chromatic=False):
    """TV.CHAIN.FRAME: the student's 1:1, judged as Stage I. Only a 1:1 with no error or
    warning goes on to be elaborated or converted."""
    F, an = tn.analyse(key, metre, cf_bars, regroup(frame, cf_bars), cf_position, p4=True,
                       chromatic=chromatic)
    bad = [f for f in F if f.severity in ("error", "warning")]
    return bad, an


# --------------------------------------------------------------------------
# TV.ELABORATE  a florid line from a 1:1
# --------------------------------------------------------------------------
def elaborate(key, metre, ratio, cf_bars, frame, cpt, cf_position):
    """The florid line judged as its stage (tn2, the harmonic-rhythm rules on), and
    TV.ELABORATE.FRAME on each beat whose 1:1 note the line neither strikes on the beat nor
    carries as an essential chord tone. Cases as DR.REDUCE.BASIS_NOTE: not-essential (in the beat, but as a
    non-harmonic tone or a dissonance), octave (the note's class in another octave), absent."""
    F, an = tn2.analyse(key, metre, ratio, cf_bars, cpt, cf_position, p4=True)
    cf, beats, rows = tdr.basis(key, metre, ratio, cf_bars, cpt, cf_position)
    for beat, kase in tdr.judge(beats, rows, frame):
        if str(beats[beat - 1][0]) == str(frame[beat - 1]):
            continue                       # on the beat itself: kept, whatever chord is read
        F.append(Finding("TV.ELABORATE.FRAME", "error", (beat,), f"{frame[beat - 1]}: {kase}"))
    return F, an


# --------------------------------------------------------------------------
# TV.MARKED  imply an altered harmony at the marked beats
# --------------------------------------------------------------------------
def marked(key, metre, ratio, cf_bars, cpt, cf_position, marks):
    """marks: 1-based beats that must carry an altered harmony."""
    if ratio == 1:
        F, an = tn.analyse(key, metre, cf_bars, regroup(cpt, cf_bars), cf_position, p4=True,
                           chromatic=True)
    else:
        F, an = tn2.analyse(key, metre, ratio, cf_bars, cpt, cf_position, p4=True, chromatic=True)
    for b in marks:
        lab = an[b - 1] if an and b - 1 < len(an) else "?"
        if not is_altered(lab):
            F.append(Finding("TV.MARKED.ALTERED", "error", (b,), f"read as {lab}"))
    return F, an


# --------------------------------------------------------------------------
# TV.FERMATA  a chorale tune as the cantus
# --------------------------------------------------------------------------
def cadence(key, prev, cur):
    """The cadence at a phrase end, from the numerals (tn_reference.cadence_kind): authentic (V
    or V7 in root position, then the tonic in root position), deceptive (V then vi), half (V in
    root position, no seventh)."""
    if cur is None:
        return None
    if prev in ("V", "V7") and cur == TONIC[key.mode]:
        return "authentic"
    if prev in ("V", "V7") and cur.rstrip("0123456789") in ("vi", "VI"):
        return "deceptive"
    if cur == "V":
        return "half"
    return None


def fermata_beats(cf_s, ratio, at):
    """The beats (1-based) that the fermata note struck on beat `at` sounds on."""
    notes, _, total, _ = tnr.parse_voice(cf_s, ratio)
    t = (at - 1) * ratio
    nt = next(x for x in notes if x.start == t)
    return set(range(nt.start // ratio + 1, (max(nt.end, nt.start + 1) - 1) // ratio + 2))


def chorale(key, metre, ratio, cf_s, cpt_s, cf_position, fermatas, chromatic=False):
    """fermatas: the 1-based beat each phrase's fermata note is struck on (the phrase ends there).
    A TND.PULSE.GAP that starts on a beat the fermata note sounds on is a pause at the fermata,
    which Workbook p.17 allows. Each fermata but the final one ends an interior phrase:
    TN.CAD.INTERIOR."""
    F, an = tnr.analyse(key, metre, ratio, cf_s, cpt_s, cf_position, chromatic=chromatic)
    held = set()
    for at in fermatas:
        held |= fermata_beats(cf_s, ratio, at)
    F = [f for f in F if not (f.rule == "TND.PULSE.GAP" and f.bars[0] in held)]
    n = len(an)
    for end in fermatas:
        if end >= n:
            continue                       # the final: the ordinary cadence rules judge it
        kind = cadence(key, an[end - 2] if end >= 2 else None, an[end - 1])
        if kind is None:
            F.append(Finding("TN.CAD.INTERIOR", "warning", (end,), f"{an[end - 1]} at the fermata"))
    return F, an


# --------------------------------------------------------------------------
# fixtures
# --------------------------------------------------------------------------
def run_one(fx):
    key = tn.parse_key(fx["key"])
    kind = fx["kind"]
    pos = fx["cantus"]
    if kind == "chain":
        F, an = chain_frame(key, fx["metre"], bars_of(fx["cf"]), line_of(fx["frame"]), pos)
        F = [f if f.rule.startswith("TV.") else Finding("TV.CHAIN.FRAME", f.severity, f.bars, f.rule)
             for f in F]
    elif kind == "elaborate":
        F, an = elaborate(key, fx["metre"], fx["ratio"], bars_of(fx["cf"]), line_of(fx["frame"]),
                          line_of(fx["cpt"]), pos)
    elif kind == "convert":
        frame_bad, _ = chain_frame(key, fx["metre"], bars_of(fx["cf"]), line_of(fx["frame"]), pos)
        F = [Finding("TV.CHAIN.FRAME", f.severity, f.bars, f.rule) for f in frame_bad]
        if F:                              # the chain stops at the 1:1 (tnd judges only a clean basis)
            return F, []
        sizes = [len(b.split()) for b in fx["cf"].split("|")]
        fr, k, parts = fx["frame"].replace("|", " ").split(), 0, []
        for sz in sizes:
            parts.append(" ".join(fr[k:k + sz]))
            k += sz
        frame_s = " | ".join(parts)
        bu, bl = (fx["cf"], frame_s) if pos == "upper" else (frame_s, fx["cf"])
        G, an = tnd.analyse(key, fx["metre"], fx["pulse"], tnd.parse_bars(bu), tnd.parse_bars(bl),
                            fx["upper"], fx["lower"], cantus=pos)
        F += G
    elif kind == "marked":
        F, an = marked(key, fx["metre"], fx["ratio"], bars_of(fx["cf"]), line_of(fx["cpt"]), pos,
                       fx["marks"])
    elif kind == "chorale":
        F, an = chorale(key, fx["metre"], fx["ratio"], fx["cf"], fx["cpt"], pos, fx["fermatas"],
                        fx.get("chromatic", False))
    else:
        raise ValueError(kind)
    return F, an


def run_fixtures(path):
    data = json.load(open(path))
    ok = True
    for fx in data["fixtures"]:
        F, an = run_one(fx)
        got = sorted((f.rule, f.severity, f.bars[0]) for f in F if f.severity in ("error", "warning"))
        want = sorted((e["rule"], e["severity"], e["beat"]) for e in fx["expect"])
        lab = " ".join(an or [])
        if got != want or ("analysis" in fx and fx["analysis"] != lab):
            ok = False
            print(f"FAIL {fx['id']}\n  got  {got}\n  want {want}\n  analysis {lab}")
            for f in F:
                print("   ", f)
        else:
            print(f"ok   {fx['id']}  {lab}")
    return ok


if __name__ == "__main__":
    a = sys.argv[1:]
    sys.exit(0 if run_fixtures(a[0] if a else os.path.join(HERE, "..", "fixtures", "tonal-task-variety.json")) else 1)
