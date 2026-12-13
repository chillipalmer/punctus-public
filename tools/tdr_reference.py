#!/usr/bin/env python3
"""
Punctus tonal drills reference: Kennan's error detection and reduction to the 1:1 basis, for the
tonal stages (docs/rulebook-tonal-drills.md).

Research aid, like the other tools/*_reference.py: the executable twin of the chapter. It reuses
the stage checkers (tn_reference.py for 1:1, tn2_reference.py for 2:1, 3:1 and 4:1,
tn4_reference.py for syncopation) and adds two things:

  * DR.REDUCE: the 1:1 basis of a florid or syncopated line, beat by beat (the notes accepted and
    the one shown), the judgement of a student's basis (DR.REDUCE.BASIS_NOTE and its cases), and
    what the basis, read as 1:1, shows that the decoration hid (DR.REDUCE.HIDDEN).
  * DR.SPOT: which one-note changes of a clean line make a drill (exactly one error or weakness),
    and which rules they drill.

Usage:
    python3 -I tools/tdr_reference.py fixtures/tonal-drills.json    # the fixtures
    python3 -I tools/tdr_reference.py --survey                      # every kept answer in the library
    python3 -I tools/tdr_reference.py --basis "C major" 4/4 2 upper "E5 D5 | C5" "C3 E3 F3 G3 | C3"
"""
import json
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fs_reference import P, Pitch, interval, classify, STEPS  # noqa: E402
import tn_reference as tn  # noqa: E402
import tn2_reference as tn2  # noqa: E402
import tn4_reference as tn4  # noqa: E402

ROOT = os.path.dirname(HERE)

# --------------------------------------------------------------------------
# DR.REDUCE  the 1:1 basis of a beat
# --------------------------------------------------------------------------
HIDDEN_RULES = {
    "CP1.PERFECT.SIMILAR", "CP1.PERFECT.CONSECUTIVE_CONTRARY", "CP1.VERT.UNISON_INTERIOR",
    "TN.PERFECT.DIM_TO_PERFECT",
}


def essential(key, cf, p, tone, chord, cf_position):
    """A chord tone that can stand for the beat: consonant with the cantus (a tritone only in a
    seventh chord), as F.PRINCIPAL reads it (rulebook-tonal-florid.md §2)."""
    if tone is None:
        return False
    lo, hi = (cf, p) if cf_position == "lower" else (p, cf)
    iv = interval(lo, hi)
    tritone = iv.simple in (4, 5) and iv.quality in ("A", "d")
    return classify(iv) != "dissonant" or (tritone and bool(chord.seventh))


def florid_beats(key, metre, stage, cf_bars, cpt_tokens, cf_position):
    """The beats of the counterpoint and the best reading of each, as the stage's checker reads them."""
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    strength = tn.beat_strength(metre, cf_bars)
    if stage == "sync":
        beats = tn4.beats_of(cpt_tokens, n)
        cands = [tn4.beat_readings(key, cf[i], beats[i], cf_position, i == n - 1) or [None] for i in range(n)]
        path = tn4.best_path(key, cf, beats, strength, cf_position, False, cands)
    else:
        beats = tn2.group(cpt_tokens, n, stage)
        cands = [tn2.beat_readings(key, cf[i], beats[i], cf_position, i == n - 1) or [None] for i in range(n)]
        path = tn2.best_path(key, cf, beats, strength, cf_position, False, cands)
    return cf, beats, path


def basis(key, metre, stage, cf_bars, cpt_tokens, cf_position):
    """Per beat: (accepted notes, shown note, reading label). The shown note is the checker's own
    principal note (F.PRINCIPAL; F4.BASIS for syncopation); every essential chord tone the beat
    sounds is accepted."""
    cf, beats, path = florid_beats(key, metre, stage, cf_bars, cpt_tokens, cf_position)
    out = []
    for i, (b, r) in enumerate(zip(beats, path)):
        if r is None:                      # no reading: every consonant note is accepted
            acc = [p for p in b if classify(interval(*sorted([cf[i], p], key=lambda x: x.midi))) != "dissonant"]
            shown = acc[0] if acc else b[0]
            out.append((acc or [b[0]], shown, "?"))
            continue
        acc = [p for p, t in zip(b, r.tones) if essential(key, cf[i], p, t, r.chord, cf_position)]
        seen, uniq = set(), []
        for p in acc:
            if str(p) not in seen:
                seen.add(str(p))
                uniq.append(p)
        out.append((uniq, b[r.principal], r.label))
    return cf, beats, out


def judge(beats, rows, student):
    """DR.REDUCE.BASIS_NOTE: the case of each student note (None when accepted)."""
    cases = []
    for i, (b, (acc, _, _), s) in enumerate(zip(beats, rows, student)):
        if s is None:
            cases.append((i + 1, "missing"))
            continue
        if any(str(s) == str(p) for p in acc):
            continue
        if any(str(s) == str(p) for p in b):
            cases.append((i + 1, "not-essential"))      # a non-harmonic tone, or a dissonant chord tone
        elif any(s.midi % 12 == p.midi % 12 and s.step == p.step for p in acc):
            cases.append((i + 1, "octave"))
        else:
            cases.append((i + 1, "absent"))
    return cases


def hidden(key, metre, cf_bars, cf_position, shown):
    """DR.REDUCE.HIDDEN: what the 1:1 rules find in the basis on perfect intervals (shown as notes),
    and the whole 1:1 verdict (for calibration)."""
    sizes = [len(b) for b in cf_bars]
    bars, k = [], 0
    for s in sizes:
        bars.append(shown[k:k + s])
        k += s
    F, _ = tn.analyse(key, metre, cf_bars, bars, cf_position)
    return ([f for f in F if f.rule in HIDDEN_RULES],
            [f for f in F if f.severity in ("error", "warning")])


# --------------------------------------------------------------------------
# DR.SPOT  one-note changes that make a drill
# --------------------------------------------------------------------------
DRILLED = {
    1: {
        "CP1.PERFECT.SIMILAR", "CP1.PERFECT.CONSECUTIVE_CONTRARY", "TN.VERT.DISSONANT", "TN.LT.RESOLUTION",
        "TN.VERT.DOUBLED_LT", "TN.MEL.INTERVAL", "TN.MEL.REPEAT", "TN.HARM.SIX_FOUR", "TN.HARM.RETROGRESSION",
        "TN.SEVENTH.RESOLUTION", "TN.PERFECT.DIM_TO_PERFECT", "TN.HARM.HELD", "TN.CROSSING",
        "TN.MINOR.SIX_SEVEN", "MEL.LEAP.RECOVERY", "MEL.OUTLINE.TRITONE", "TN.HARM.NO_CHORD",
    },
}


def scale_pitches(key, lo, hi):
    """The key's notes (minor: with both forms of 6 and 7) between two MIDI numbers."""
    out = []
    for octave in range(1, 7):
        for s in STEPS:
            nat = Pitch(s, 0, octave)
            d, diff = key.degree(nat)
            alts = [-diff]
            if key.mode == "minor" and d in (5, 6):
                alts.append(-diff + 1)
            for a in alts:
                if -2 <= a <= 2:
                    p = Pitch(s, a, octave)
                    if lo <= p.midi <= hi and key.in_key(p):
                        out.append(p)
    return out


def verdict(key, metre, stage, cf_bars, cpt, cf_position):
    """The stage checker's findings at error and warning."""
    if stage == 1:
        sizes = [len(b) for b in cf_bars]
        bars, k = [], 0
        for s in sizes:
            bars.append(cpt[k:k + s])
            k += s
        F, _ = tn.analyse(key, metre, cf_bars, bars, cf_position, p4=True)
    elif stage == "sync":
        F, _ = tn4.analyse(key, metre, cf_bars, cpt, cf_position)
    else:
        F, _ = tn2.analyse(key, metre, stage, cf_bars, cpt, cf_position, p4=True)
    return [f for f in F if f.severity in ("error", "warning")]


def drills(key, metre, stage, cf_bars, cpt, cf_position, span=7):
    """Every one-note change (not the first or last note) within `span` semitones that leaves
    exactly one error or warning: [(index, new pitch, finding)]."""
    base = verdict(key, metre, stage, cf_bars, cpt, cf_position)
    if base:
        return None
    out = []
    for k in range(1, len(cpt) - 1):
        for p in scale_pitches(key, cpt[k].midi - span, cpt[k].midi + span):
            if p.midi == cpt[k].midi:
                continue
            line = cpt[:k] + [p] + cpt[k + 1:]
            F = verdict(key, metre, stage, cf_bars, line, cf_position)
            if len(F) == 1:
                out.append((k, p, F[0]))
    return out


# --------------------------------------------------------------------------
# The library's kept answers (src/library/kennan.ts)
# --------------------------------------------------------------------------
def load_library():
    src = open(os.path.join(ROOT, "src/library/kennan.ts")).read()
    cantus = {}
    for m in re.finditer(r'original\(\s*"(kennan-k\d+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"(above|below)"', src):
        cantus[m.group(1)] = dict(key=m.group(2), metre=m.group(3), cf=m.group(4), side=m.group(5))

    def table(name):
        body = src.split(f"export const {name}", 1)[1].split("};", 1)[0]
        return {k: v for k, v in re.findall(r'"([^"]+)":\s*"([^"]+)"', body)}

    return cantus, table("KENNAN_BASES"), table("KENNAN_FLORID_ANSWERS"), table("KENNAN_SYNC_ANSWERS")


def survey():
    cantus, bases, florid, sync = load_library()
    jobs = []
    for cid, c in cantus.items():
        pos = "upper" if c["side"] == "below" else "lower"     # where the cantus is
        if cid in bases:
            jobs.append((cid, 1, c, pos, bases[cid]))
        for r in (2, 3, 4):
            a = florid.get(f"{cid}-{c['side']}-{r}to1")
            if a:
                jobs.append((cid, r, c, pos, a))
        a = sync.get(f"{cid}-{c['side']}-sync")
        if a:
            jobs.append((cid, "sync", c, pos, a))
    by_stage = {}
    reduce_rows = []
    for cid, stage, c, pos, ans in jobs:
        key, cf_bars, cpt = tn.parse_key(c["key"]), tn.parse_bars(c["cf"]), [P(x) for x in ans.split()]
        d = drills(key, c["metre"], stage, cf_bars, cpt, pos)
        st = by_stage.setdefault(stage, {"answers": 0, "dirty": 0, "drills": 0, "rules": Counter(), "lines": 0})
        st["answers"] += 1
        if d is None:
            st["dirty"] += 1
        else:
            st["drills"] += len(d)
            st["lines"] += 1 if d else 0
            st["rules"].update(f"{f.rule} ({f.severity})" for _, _, f in d)
        if stage != 1:
            cf, beats, rows = basis(key, c["metre"], stage, cf_bars, cpt, pos)
            shown = [s for _, s, _ in rows]
            hid, whole = hidden(key, c["metre"], cf_bars, pos, shown)
            multi = sum(1 for acc, _, _ in rows if len(acc) > 1)
            reduce_rows.append((cid, stage, len(rows), multi, hid, whole))
    print("DR.SPOT: one-note drills per stage, from the library's kept answers")
    for stage, st in by_stage.items():
        print(f"  stage {stage}: {st['answers']} answers ({st['dirty']} not clean at error/warning), "
              f"{st['drills']} drills on {st['lines']} lines")
        for rule, k in st["rules"].most_common():
            print(f"      {k:5d}  {rule}")
    print("\nDR.REDUCE: the basis of every florid and syncopated kept answer")
    for cid, stage, n, multi, hid, whole in reduce_rows:
        h = ", ".join(f"{f.rule}@{f.bars[0]}" for f in hid) or "-"
        w = ", ".join(f"{f.rule}@{f.bars[0]}" for f in whole if f.rule not in HIDDEN_RULES) or "-"
        print(f"  {cid:11s} {str(stage):4s} beats {n:2d}, {multi:2d} with a choice | hidden: {h} | other 1:1: {w}")


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------
def stage_of(x):
    return x if x == "sync" else int(x)


def run_fixtures(path):
    data = json.load(open(path))
    failures = total = 0
    for fx in data["reduce"]:
        total += 1
        key, cf_bars = tn.parse_key(fx["key"]), tn.parse_bars(fx["cf"])
        cpt = [P(x) for x in fx["cpt"].split()]
        stage = stage_of(fx["stage"])
        cf, beats, rows = basis(key, fx["metre"], stage, cf_bars, cpt, fx["cfPosition"])
        problems = []
        shown = " ".join(str(s) for _, s, _ in rows)
        if shown != fx["shown"]:
            problems.append(f"shown {shown}, expected {fx['shown']}")
        acc = " | ".join(" ".join(str(p) for p in a) for a, _, _ in rows)
        if acc != fx["accepted"]:
            problems.append(f"accepted {acc}, expected {fx['accepted']}")
        labels = " ".join(lab for _, _, lab in rows)
        if fx.get("analysis") and labels != fx["analysis"]:
            problems.append(f"analysis {labels}, expected {fx['analysis']}")
        hid, _ = hidden(key, fx["metre"], cf_bars, fx["cfPosition"], [s for _, s, _ in rows])
        got_h = sorted(f"{f.rule}@{f.bars[0]}" for f in hid)
        if got_h != sorted(fx.get("hidden", [])):
            problems.append(f"hidden {got_h}, expected {sorted(fx.get('hidden', []))}")
        for ans in fx.get("answers", []):
            student = [None if x == "_" else P(x) for x in ans["basis"].split()]
            got = sorted(f"{c}@{b}" for b, c in judge(beats, rows, student))
            if got != sorted(ans["expect"]):
                problems.append(f"answer {ans['basis']}: {got}, expected {sorted(ans['expect'])}")
        print(f"{'PASS' if not problems else 'FAIL'} {fx['id']}")
        for p in problems:
            print("    " + p)
        failures += bool(problems)
    for fx in data["spot"]:
        total += 1
        key, cf_bars = tn.parse_key(fx["key"]), tn.parse_bars(fx["cf"])
        stage = stage_of(fx["stage"])
        clean = [P(x) for x in fx["clean"].split()]
        drill = [P(x) for x in fx["cpt"].split()]
        problems = []
        if verdict(key, fx["metre"], stage, cf_bars, clean, fx["cfPosition"]):
            problems.append("the clean line is not clean")
        changed = [k for k, (a, b) in enumerate(zip(clean, drill)) if str(a) != str(b)]
        if len(changed) != 1 or len(clean) != len(drill):
            problems.append(f"drill differs from the clean line in {len(changed)} notes")
        F = verdict(key, fx["metre"], stage, cf_bars, drill, fx["cfPosition"])
        got = sorted(f"{f.rule} {f.severity} {f.bars[0]}" for f in F)
        want = [f"{fx['answer']['rule']} {fx['answer']['severity']} {fx['answer']['beat']}"]
        if got != want:
            problems.append(f"found {got}, expected {want}")
        print(f"{'PASS' if not problems else 'FAIL'} {fx['id']}")
        for p in problems:
            print("    " + p)
        failures += bool(problems)
    print(f"\n{total - failures}/{total} fixtures pass")
    return failures


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--survey":
        survey()
    elif a and a[0] == "--basis":
        k, metre, stage, pos, cf, cpt = a[1:7]
        key, cf_bars = tn.parse_key(k), tn.parse_bars(cf)
        cf_, beats, rows = basis(key, metre, stage_of(stage), cf_bars, [P(x) for x in cpt.replace("|", " ").split()], pos)
        for i, (acc, s, lab) in enumerate(rows):
            print(i + 1, lab, "shown", s, "accepted", " ".join(str(p) for p in acc))
        hid, whole = hidden(key, metre, cf_bars, pos, [s for _, s, _ in rows])
        print("hidden:", ", ".join(f"{f.rule}@{f.bars[0]}" for f in hid) or "-")
        print("1:1 errors/warnings:", ", ".join(f"{f.rule}@{f.bars[0]}" for f in whole) or "-")
    else:
        sys.exit(1 if run_fixtures(a[0] if a else os.path.join(ROOT, "fixtures/tonal-drills.json")) else 0)
