#!/usr/bin/env python3
"""
Punctus tonal divided-activity reference checker: Kennan's "rhythmic activity divided between
the voices" (Counterpoint 4th ed. pp.77-78, Ex.32; Workbook pp.29-30).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-divided.md, used to prove that every fixture in fixtures/tonal-divided.json
produces exactly the findings the rulebook says it should. It is not the product engine.

The exercise gives a clean 1:1 setting (the basis) and a pulse: 2, 3 or 4 notes a beat
(eighths, triplets or sixteenths in a quarter-note beat). The student rewrites both voices so
that together they keep the pulse, "with the motion distributed between the voices as desired"
(Workbook p.29). Each beat keeps its basis vertical and its chord (D.BASIS); every other note is
a chord tone or a non-harmonic tone of 2:1's kinds (rulebook-tonal-florid.md F.NHT).

Each voice is written one token per pulse: a pitch where a note starts, "-" where the note
before it is held, "r" for a rest (only at the opening, within the first beat). The last beat
has one token: the final. Bar lines "|" are ignored.

Usage:
    python3 -I tools/tnd_reference.py fixtures/tonal-divided.json
    python3 -I tools/tnd_reference.py --analyse "C major" 4/4 2 "E5 D5 | C5" "C3 B2 | C3" \\
        "E5 - D5 - | C5" "C3 D3 B2 - | C3"
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Pitch, Finding, interval, melodic, motion, classify  # noqa: E402
from tn_reference import (  # noqa: E402
    parse_key, readings, melodic_interval_rule, SEV_WEIGHT, analyse as analyse_11,
)
from tn2_reference import FLORID_VOCAB, step, direction, nht_kind  # noqa: E402


@dataclass(frozen=True)
class Note:
    pitch: Pitch
    start: int        # pulse
    end: int          # pulse (exclusive)


def parse_voice(s, n, p):
    """The notes of a voice (rests dropped) and the pulse of its first note."""
    toks = [t for t in s.split() if t != "|"]
    if len(toks) != (n - 1) * p + 1:
        raise ValueError(f"a voice needs {(n - 1) * p + 1} pulses, has {len(toks)}")
    notes, cur, opening = [], None, 0
    for t, tok in enumerate(toks):
        end = t + 1
        if tok == "r":
            if cur is not None or t >= p:
                raise ValueError("a rest only at the opening, within the first beat")
            opening = t + 1
            continue
        if tok == "-":
            if cur is None:
                raise ValueError("a held pulse with nothing to hold")
            cur = Note(cur.pitch, cur.start, end)
            notes[-1] = cur
            continue
        cur = Note(P(tok), t, end)
        notes.append(cur)
    if notes and notes[-1].start != (n - 1) * p:
        raise ValueError("the last beat needs a note of its own (the final)")
    return notes, opening


def basis_readings(key, metre, upper_bars, lower_bars, fragment=False, cantus="upper", basis_check=True):
    """The basis's chords, read as 1:1 reads them (tn_reference.analyse, most charitable).
    basis_check=False: a basis that the exercise derives (a sequence moved by its step,
    tsq_reference.py) is read without being judged."""
    up = [P(x) for bar in upper_bars for x in bar]
    lo = [P(x) for bar in lower_bars for x in bar]
    ub = [[P(x) for x in bar] for bar in upper_bars]
    lb = [[P(x) for x in bar] for bar in lower_bars]
    cf_bars, cpt_bars = (ub, lb) if cantus == "upper" else (lb, ub)
    F, labels = analyse_11(key, metre, cf_bars, cpt_bars, cantus, fragment)
    bad = [f for f in F if f.severity in ("error", "warning")]
    if bad and basis_check:
        raise ValueError(f"the basis is not clean: {[f.rule for f in bad]}")
    out = []
    for i, lab in enumerate(labels):
        rs = [r for r in readings(key, lo[i], up[i]) if r.label == lab]
        if not rs:
            raise ValueError(f"no reading {lab} at beat {i + 1}")
        out.append(rs[0])
    return up, lo, out, labels


def perf(iv):
    if iv.quality != "P":
        return None
    return "5" if iv.simple == 5 else ("8" if iv.simple in (1, 8) else None)


def resolution(line, k, b, hi, role_at, delayed=True):
    """The note that resolves line[k], held into beat b (rulebook-tonal-suspensions.md SU.FIND).

    Directly: the next note, struck within the beat (before pulse hi), a step away and a chord
    tone. Delayed (p.69 Ex.19): with `delayed`, the first note struck later in the beat that is a
    step below and a chord tone; failing that, one a step above (a retardation). The beat bounds
    the delay. Returns (note, delayed?) or (None, False)."""
    nt = line[k]
    later = [x for x in line[k + 1:] if x.start < hi]
    if not later:
        return None, False
    first = later[0]
    direct = step(nt.pitch, first.pitch) and role_at(b, first.pitch) is not None
    if not delayed:
        return (first, False) if direct else (None, False)
    for want in (-1, 1):
        for j, x in enumerate(later):
            if step(nt.pitch, x.pitch) and direction(nt.pitch, x.pitch) == want and role_at(b, x.pitch) is not None:
                return x, j > 0
    return None, False


def analyse(key, metre, p, basis_upper, basis_lower, upper_s, lower_s, fragment=False, cantus="upper",
            basis_check=True, delayed=True, out=None):
    """delayed: accept delayed resolutions (rulebook-tonal-suspensions.md SU.DELAYED; on since Q251).
    out: a dict that receives the suspensions found, the readings and the parsed voices."""
    up_b, lo_b, rd, labels = basis_readings(key, metre, basis_upper, basis_lower, fragment, cantus, basis_check)
    n = len(up_b)
    total = (n - 1) * p + 1
    voices = {}
    for name, s in (("upper", upper_s), ("lower", lower_s)):
        voices[name] = parse_voice(s, n, p)
    basis = {"upper": up_b, "lower": lo_b}
    F = []
    found = []          # suspensions: (voice, beat, suspended note, resolution, delayed?)

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    def beat_of(t):
        return min(t // p, n - 1)

    def role(i, x):
        return rd[i].chord.role(key, x)

    def sounding(name, t):
        for nt in voices[name][0]:
            if nt.start <= t < nt.end:
                return nt
        return None

    # ---- D.BASIS: each beat keeps its basis notes: the bass as its first chord tone ------------
    for name in ("upper", "lower"):
        notes = voices[name][0]
        for i in range(n):
            lo_t, hi_t = i * p, (i + 1) * p if i < n - 1 else total
            inside = [nt for nt in notes if nt.start < hi_t and nt.end > lo_t]
            cts = [nt for nt in inside if role(i, nt.pitch) is not None]
            if name == "upper":
                # the upper voice may hold another chord tone first (p.72 Ex.24)
                if any(nt.pitch.midi == basis[name][i].midi for nt in cts):
                    continue
            if not cts or cts[0].pitch.midi != basis[name][i].midi:
                got = str(cts[0].pitch) if cts else "no chord tone"
                add("TND.BASIS", "error", i + 1, f"{name}: {got} for {basis[name][i]}")

    # ---- each voice as a line ----------------------------------------------------------------
    for name in ("upper", "lower"):
        notes = voices[name][0]
        bass = name == "lower"
        for a, b in zip(notes, notes[1:]):
            i = beat_of(b.start) + 1
            if a.pitch.midi == b.pitch.midi:
                add("TN.MEL.REPEAT", "error", i, f"{name} {b.pitch}")            # p.38
                continue
            iv, d = melodic(a.pitch, b.pitch)
            sev = melodic_interval_rule(iv, d)
            if sev:
                add("TN.MEL.INTERVAL", sev, i, f"{name} {iv.name} {'up' if d > 0 else 'down'}")
            if key.mode == "minor":
                dg, diff = key.degree(a.pitch)
                if dg == 5 and diff == 1 and d < 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", beat_of(a.start) + 1, f"raised 6th {a.pitch} falls")
                if dg == 6 and diff == 0 and d > 0:
                    add("TN.MINOR.SIX_SEVEN", "warning", beat_of(a.start) + 1, f"lowered 7th {a.pitch} rises")
        for nt in notes:
            if not key.in_key(nt.pitch):
                add("TN.KEY.CHROMATIC", "error", beat_of(nt.start) + 1, str(nt.pitch))
        for k in range(len(notes) - 2):
            a, b, c = (x.pitch for x in notes[k:k + 3])
            i2 = beat_of(notes[k + 2].start) + 1
            on_beat = notes[k + 2].start % p == 0
            short = notes[k + 1].end - notes[k + 1].start < p      # a rule of fast values (p.61)
            if short and step(a, b) and not step(b, c) and b.midi != c.midi and direction(a, b) == direction(b, c):
                add("TN2.MEL.STEP_LEAP", "warning" if on_beat else "suggestion", i2, f"{name} {a} {b} {c}")
            l1, l2 = not step(a, b) and a.midi != b.midi, not step(b, c) and b.midi != c.midi
            if l1 and l2 and direction(a, b) == direction(b, c):
                if abs(b.midi - a.midi) >= 8 and abs(c.midi - b.midi) >= 8:
                    add("TN2.MEL.LEAPS", "warning", i2, f"{name} two large leaps one way")
                elif not any(all(ch.role(key, x) for x in (a, b, c)) for ch in FLORID_VOCAB[key.mode]):
                    add("TN2.MEL.LEAPS", "warning", i2, f"{name} {a} {b} {c} outline no chord")
            if abs(b.midi - a.midi) >= 8 and direction(b, c) == direction(a, b):
                add("TN2.MEL.LEAP_TURN", "suggestion", i2, f"{name} {a} {b} {c}")

        # ---- D.NHT: chord tones and non-harmonic tones -------------------------------------
        def ct_at(nt):
            i = beat_of(nt.start)
            if role(i, nt.pitch) is not None:
                return True
            # an anticipation: held into the next beat, where it is a chord tone (p.71)
            j = beat_of(nt.end - 1) if nt.end > nt.start else i
            return j > i and role(j, nt.pitch) is not None

        seq = [(nt.pitch, ct_at(nt)) for nt in notes]
        for k, nt in enumerate(notes):
            i = beat_of(nt.start)
            if seq[k][1]:
                continue
            if nht_kind(seq, k) is None:
                add("TN2.NHT.UNRESOLVED", "error", i + 1, f"{name} {nt.pitch}")       # pp.39-43
        # held over a beat: a chord tone of the new beat, or a suspension (pp.67-68)
        for k, nt in enumerate(notes):
            i0, i1 = beat_of(nt.start), beat_of(nt.end - 1)
            for b in range(i0 + 1, i1 + 1):
                if b * p == nt.start:
                    continue
                if role(b, nt.pitch) is not None:
                    continue
                hi = (b + 1) * p if b < n - 1 else total
                nxt, late = resolution(notes, k, b, hi, role, delayed)
                if nxt is None:
                    add("TND.TIE.UNUSABLE", "error", b + 1, f"{name} {nt.pitch}")             # p.73 Ex.25a
                    continue
                found.append((name, b, nt, nxt, late))
                if direction(nt.pitch, nxt.pitch) > 0:
                    lt = key.is_lt(nt.pitch) and key.is_tonic(nxt.pitch)
                    if bass:
                        add("TN4.RETARDATION", "warning", b + 1, f"{name} {nt.pitch}")       # p.73 Ex.25c
                    elif not lt:
                        add("TN4.RETARDATION", "suggestion", b + 1, f"{name} {nt.pitch}")    # p.67
        # a tie into a longer value (p.78)
        for nt in notes:
            if nt.start % p == 0:
                continue
            boundary = (nt.start // p + 1) * p
            if nt.end > boundary and nt.end - boundary > boundary - nt.start:
                add("TND.TIE.LONGER", "warning", beat_of(boundary) + 1, f"{name} {nt.pitch}")
        # short-long: a note of one pulse on the beat, then one of three or more (p.77)
        for a, b in zip(notes, notes[1:]):
            if a.start % p == 0 and a.end - a.start == 1 and b.start == a.end and b.end - b.start >= 3 \
                    and beat_of(b.start) < n - 1:
                add("TND.RHYTHM.SNAP", "warning", beat_of(a.start) + 1, f"{name} {a.pitch} {b.pitch}")

    # ---- verticals ---------------------------------------------------------------------------
    attacks = sorted({nt.start for name in voices for nt in voices[name][0]})
    verts = []
    for t in attacks:
        u, l = sounding("upper", t), sounding("lower", t)
        if u is None or l is None:
            continue
        verts.append((t, u, l))
    for t, u, l in verts:
        i = beat_of(t)
        if l.pitch.midi > u.pitch.midi:
            add("TN.CROSSING", "error", i + 1)                                          # p.38
        iv = interval(l.pitch, u.pitch)
        if classify(iv) == "dissonant" and role(i, u.pitch) is None and role(i, l.pitch) is None:
            add("TND.NHT.CLASH", "warning", i + 1, f"{l.pitch}-{u.pitch}")
    for (t1, u1, l1), (t2, u2, l2) in zip(verts, verts[1:]):
        i = beat_of(t2)
        a, b = perf(interval(l1.pitch, u1.pitch)), perf(interval(l2.pitch, u2.pitch))
        moved = u1.pitch.midi != u2.pitch.midi and l1.pitch.midi != l2.pitch.midi
        m = motion(l1.pitch, u1.pitch, l2.pitch, u2.pitch)
        if a and a == b and moved and m in ("parallel", "contrary"):
            add("TND.PARALLEL", "error", i + 1, "fifths" if a == "5" else "octaves")      # p.48, p.73
        if b and t2 % p == 0 and m == "similar":
            ok = b == "8" and step(u1.pitch, u2.pitch) and not step(l1.pitch, l2.pitch)
            if not ok:
                add("TN2.PERFECT.DIRECT", "error", i + 1, f"similar motion into a {'fifth' if b == '5' else 'octave'}")

    # ---- the pulse (p.77) ----------------------------------------------------------------------
    starts = set(attacks)
    opening = max(voices["upper"][1], voices["lower"][1])
    t = opening
    run = []
    gaps = []
    for t in range(opening, (n - 1) * p):
        if t in starts:
            if run:
                gaps.append(run)
            run = []
        else:
            run.append(t)
    if run:
        gaps.append(run)
    for g in gaps:
        add("TND.PULSE.GAP", "warning" if len(g) > 1 else "suggestion", beat_of(g[0]) + 1,
            f"{len(g)} pulse{'s' if len(g) > 1 else ''} without a note")

    # ---- the division (Workbook p.29; p.77) --------------------------------------------------
    def pattern(i):
        return tuple(tuple(nt.start - i * p for nt in voices[name][0] if i * p <= nt.start < (i + 1) * p)
                     for name in ("upper", "lower"))

    pats = [pattern(i) for i in range(n - 1)]
    moving = [tuple(len(x) > 1 for x in pt) for pt in pats]
    if not fragment and n > 2 and (all(not m[0] for m in moving) or all(not m[1] for m in moving)):
        add("TND.UNDIVIDED", "suggestion", 1, "one voice carries all the motion")
    # "the alternation must not occur with mathematical regularity" (p.77): four beats or more
    # in which one voice moves at a time, the other each time
    mover = [("upper" if m[0] else "lower") if m[0] != m[1] else None for m in moving]
    i = 0
    while i + 3 < len(mover):
        j = i + 1
        while j < len(mover) and mover[j] is not None and mover[j - 1] is not None and mover[j] != mover[j - 1]:
            j += 1
        if mover[i] is not None and j - i >= 4:
            add("TND.ALTERNATION", "suggestion", i + 1, f"beats {i + 1}-{j}")
            i = j
        else:
            i += 1
    if out is not None:
        out.update(suspensions=found, readings=rd, voices=voices, n=n, basis=basis)
    return F, labels


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def parse_bars(s):
    return [bar.split() for bar in s.split("|")]


def run_fixtures(path):
    data = json.load(open(path))
    ok = True
    for fx in data["fixtures"]:
        key = parse_key(fx["key"])
        F, labels = analyse(key, fx["metre"], fx["pulse"], parse_bars(fx["basis"]["upper"]),
                            parse_bars(fx["basis"]["lower"]), fx["upper"], fx["lower"],
                            fx.get("fragment", False), fx.get("cantus", "upper"))
        got = sorted((f.rule, f.severity, f.bars[0]) for f in F)
        want = sorted((e["rule"], e["severity"], e["beat"]) for e in fx["expect"])
        if got != want:
            ok = False
            print(f"FAIL {fx['id']}\n  got  {got}\n  want {want}")
            for f in F:
                print("   ", f)
        else:
            print(f"ok   {fx['id']}  {' '.join(labels)}")
    return ok


def main(argv):
    if len(argv) >= 2 and argv[1] == "--analyse":
        key, metre, p, bu, bl, u, lo = argv[2:9]
        F, labels = analyse(parse_key(key), metre, int(p), parse_bars(bu), parse_bars(bl), u, lo)
        print(" ".join(labels))
        for f in sorted(F, key=lambda f: (f.bars, -SEV_WEIGHT.get(f.severity, 0))):
            print(f"  {f.rule:22} {f.severity:10} beat {f.bars[0]}  {f.detail}")
        return 0
    ok = all(run_fixtures(p) for p in argv[1:])
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
