#!/usr/bin/env python3
"""
Punctus tonal fourth-species reference checker: Kennan's syncopation (Counterpoint 4th ed.
pp.65-75).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-fourth.md, used to prove that every fixture in fixtures/tonal-fourth.json
produces exactly the findings the chapter says it should. It is not the product engine.

The cantus has one note per beat, as in 1:1. The counterpoint is "simply a 1:1 counterpoint
with one of the voices shifted by half a beat" (p.66): it rests for the first half beat, then
each note enters half-way through a beat and is tied over into the next; the note entering on
the second-last beat lasts half a beat, and the last note falls on the last beat. So beat i
(0-based, 0 < i < n-1) holds two counterpoint notes: the tied note on the beat (the previous
note held over) and the note entering off the beat. Every beat implies one chord, read as in
2:1 (tn2_reference.beat_readings: the principal vertical is the first consonant chord tone).

The tied note on a beat is one of Kennan's three devices (p.67): a chord tone of the new beat,
a suspension (a non-chord tone resolving down by step to the offbeat note), or the arrival of
an anticipation (the offbeat note before it was a non-chord tone of its own beat). Upward
resolution (a retardation, p.67-68) is allowed above, a warning below (p.73 Ex.25c).

Usage:
    python3 -I tools/tn4_reference.py fixtures/tonal-fourth.json
    python3 -I tools/tn4_reference.py --analyse "C major" 4/4 upper "C5 B4 A4 G4 | C5" "C4 D4 F4 ..."
    (the counterpoint lists the notes as they enter: n of them, the first off the first beat)
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Finding, interval, melodic, motion, classify  # noqa: E402
from tn_reference import (  # noqa: E402
    parse_key, TONIC, DOMINANTS, beat_strength, Ctx, rules_at, trans_pref, parse_label,
    melodic_interval_rule, SEV_WEIGHT, FIG,
)
from tn2_reference import FLORID_VOCAB, BeatReading, step, direction, principal_lines  # noqa: E402
from tn_reference import Reading  # noqa: E402

RESOLVED_HERE = {"TN.LT.RESOLUTION", "TN.SEVENTH.RESOLUTION"}


def beats_of(cpt, n, prefix=False):
    """The counterpoint notes of each beat: [a0], [a0, a1], ..., [a(n-3), a(n-2)], [z].

    prefix: the first beats of an exercise (for the search); every beat after the first full."""
    if prefix:
        return [[cpt[0]]] + [[cpt[i - 1], cpt[i]] for i in range(1, len(cpt))]
    if len(cpt) != n:
        raise ValueError(f"counterpoint has {len(cpt)} notes, expected {n}")
    return [[cpt[0]]] + [[cpt[i - 1], cpt[i]] for i in range(1, n - 1)] + [[cpt[n - 1]]]


def beat_readings(key, cf, notes, cf_position, last):
    """F4.READING: as 2:1 (tn2_reference.beat_readings), but the principal vertical is the 1:1
    basis (p.66): the offbeat note when it is a consonant chord tone (the voice shifted later:
    a suspension's resolution, or a chord tone after a retained one), else the tied note."""
    out = []
    for ch in FLORID_VOCAB[key.mode]:
        rc = ch.role(key, cf)
        if rc is None:
            continue
        tones = tuple(ch.role(key, p) for p in notes)
        if ch.seventh and "7" not in tones and rc != "7":
            continue
        principal = None
        for j in reversed(range(len(notes))):
            p, r = notes[j], tones[j]
            if r is None:
                continue
            lo, hi = (cf, p) if cf_position == "lower" else (p, cf)
            iv = interval(lo, hi)
            tritone = iv.simple in (4, 5) and iv.quality in ("A", "d")
            if classify(iv) == "dissonant" and not (tritone and ch.seventh):
                continue
            principal = j
            break
        if principal is None:
            continue
        rp = tones[principal]
        rb, ru = (rc, rp) if cf_position == "lower" else (rp, rc)
        pref = ch.pref + 0.6 * sum(1 for t in tones if t is None)
        if rb == "3":
            pref += 0.3
        if rb == "5":
            pref += 1.0
        if rb == ru == "3":
            pref += 1.0
        if ch.seventh:
            pref += 1.0
        if ch.name.startswith("vii") and rb == "R":
            pref += 2.0
        if last and tones[0] is None:
            continue
        out.append(BeatReading(Reading(ch, rb, ru, pref), principal, tones))
    return out


def perf(iv):
    if iv.quality != "P":
        return None
    return "5" if iv.simple == 5 else ("8" if iv.simple in (1, 8) else None)


def analyse(key, metre, cf_bars, cpt, cf_position, fragment=False, pins=None, prefix=False, info=None):
    """prefix: the first notes of an exercise, as entered (for the search); no cadence.
    info: a dict that receives the beats and the best reading (tsu_reference.py labels from them)."""
    cf_all = [p for bar in cf_bars for p in bar]
    cf = cf_all[:len(cpt)] if prefix else cf_all
    n = len(cf)
    if prefix:
        fragment = True
    beats = beats_of(cpt, n, prefix)
    strength = beat_strength(metre, cf_bars)
    F = []

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    def vertical(i, p):
        return interval(cf[i], p) if cf_position == "lower" else interval(p, cf[i])

    # ---- the counterpoint as a line of entering notes (1:1's line rules, p.38) -------------
    for i in range(len(cpt) - 1):
        p, q = cpt[i], cpt[i + 1]
        at = i + 2                      # the beat on which q is heard first (tied) or enters
        if p.midi == q.midi:
            if not (i + 1 == n - 1 and not prefix):                 # the final may be anticipated (p.71)
                add("TN.MEL.REPEAT", "error", at, str(p))          # a tie of two beats: no ratio
            continue
        iv, d = melodic(p, q)
        sev = melodic_interval_rule(iv, d)
        if sev:
            add("TN.MEL.INTERVAL", sev, at, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor":
            dg, diff = key.degree(p)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {p} falls")
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {p} rises")
    for i, p in enumerate(cpt):
        if not key.in_key(p):
            add("TN.KEY.CHROMATIC", "error", i + 1, str(p))
    for k in range(len(cpt) - 2):
        a, b, c = cpt[k:k + 3]
        l1, l2 = not step(a, b) and a.midi != b.midi, not step(b, c) and b.midi != c.midi
        if l1 and l2 and direction(a, b) == direction(b, c):
            if abs(b.midi - a.midi) >= 8 and abs(c.midi - b.midi) >= 8:
                add("TN2.MEL.LEAPS", "warning", k + 3, "two large leaps one way")
            elif not any(all(ch.role(key, x) for x in (a, b, c)) for ch in FLORID_VOCAB[key.mode]):
                add("TN2.MEL.LEAPS", "warning", k + 3, f"{a} {b} {c} outline no chord")
        if abs(b.midi - a.midi) >= 8 and direction(b, c) == direction(a, b):
            add("TN2.MEL.LEAP_TURN", "suggestion", k + 3, f"{a} {b} {c}")

    # ---- verticals (p.38 direction 2) ----------------------------------------------------
    for i, b in enumerate(beats):
        for p in b:
            lo, hi = (cf[i], p) if cf_position == "lower" else (p, cf[i])
            if lo.midi > hi.midi:
                add("TN.CROSSING", "error", i + 1)
                break
        if vertical(i, b[-1]).semis > 24:
            add("TN.SPACING.WIDE", "warning", i + 1, vertical(i, b[-1]).name)

    # ---- the harmony layer -----------------------------------------------------------------
    cands = []
    for i in range(n):
        rs = beat_readings(key, cf[i], beats[i], cf_position, i == n - 1 and not prefix)
        pin = pins[i] if pins else None
        if pin:
            name, fig = parse_label(pin)
            keep = [r for r in rs if r.chord.name == name and (fig is None or FIG[r.chord.seventh][r.reading.bass] == fig)]
            if keep:
                rs = keep
            else:
                add("TN.HARM.PIN", "error", i + 1, f"{pin} does not fit")
        cands.append(rs or [None])
    path = best_path(key, cf, beats, strength, cf_position, fragment, cands, prefix)
    for i in range(n - 1 if prefix else n):
        for rule, sev, detail in beat_rules(key, cf, beats, strength, cf_position, fragment, path, i, prefix):
            add(rule, sev, i + 1, detail)
    if info is not None:
        info.update(beats=beats, path=path, cf=cf)
    return F, [r.label if r else "?" for r in path]


def basis(cf, beats, cf_position, path, i):
    """F4.BASIS: beat i's vertical in the 1:1 basis: its principal vertical (F4.READING)."""
    r, b = path[i], beats[i]
    p = b[r.principal] if r is not None else b[-1]
    return (cf[i], p) if cf_position == "lower" else (p, cf[i])


def beat_rules(key, cf, beats, strength, cf_position, fragment, path, i, prefix=False):
    """The findings of beat i, given the readings of its neighbours."""
    n = len(cf)
    out = []
    cur = path[i]
    prev = path[i - 1] if i > 0 else None
    nxt = path[i + 1] if i < n - 1 else None
    if cur is None:
        out.append(("TN2.BEAT.ESSENTIAL", "error", "no chord holds the cantus note and a consonant counterpoint note"))
    lower, upper = principal_lines(cf, beats, cf_position, path)
    ctx = Ctx(key, lower, upper, strength, n, fragment)
    for rule, sev, detail in rules_at(ctx, i, prev and prev.reading, cur and cur.reading, nxt and nxt.reading):
        if rule not in RESOLVED_HERE:
            out.append((rule, sev, detail))

    def vertical(x, p):
        return interval(cf[x], p) if cf_position == "lower" else interval(p, cf[x])

    # ---- syncopated parallels (p.73 Ex.26): fifths or octaves in the 1:1 basis -------------
    if i > 0 and cf[i - 1].midi != cf[i].midi:
        lo1, hi1 = basis(cf, beats, cf_position, path, i - 1)
        lo2, hi2 = basis(cf, beats, cf_position, path, i)
        a, b = perf(interval(lo1, hi1)), perf(interval(lo2, hi2))
        if a and a == b and motion(lo1, hi1, lo2, hi2) in ("parallel", "contrary"):
            out.append(("TN4.PARALLEL", "error", f"{'fifths' if a == '5' else 'octaves'} in the 1:1 basis"))
        iv1, iv2 = interval(lo1, hi1), interval(lo2, hi2)
        if iv1.simple == 5 and iv1.quality == "d" and iv2.simple == 5 and iv2.quality == "P":
            out.append(("TN.PERFECT.DIM_TO_PERFECT", "error", "in the 1:1 basis"))
    if cur is None:
        return out
    b = beats[i]

    # ---- the leading tone is never doubled (p.24, p.37) --------------------------------------
    for j, p in enumerate(b):
        if cur.tones[j] is not None and key.is_lt(p) and key.is_lt(cf[i]):
            out.append(("TN.VERT.DOUBLED_LT", "error", str(p)))

    # ---- the tied note: chord tone, suspension or retardation (pp.67-73) ---------------------
    if len(b) == 2:
        t, a = b
        s_iv, r_iv = vertical(i, t), vertical(i, a)
        if step(t, a) and direction(t, a) < 0 and cur.tones[1] is not None:
            # the suspensions to avoid: the offbeat note is heard as the resolution (p.68 Ex.16-17)
            if r_iv.size == 1 and s_iv.size == 2:
                out.append(("TN4.SUSP.AVOIDED", "error", "2-1"))                       # Ex.16a
            elif r_iv.simple == 5 and r_iv.quality == "P" and s_iv.simple == 4:
                out.append(("TN4.SUSP.FOUR_FIVE", "warning", "4-5"))                   # Ex.17b
            elif r_iv.simple == 8 and s_iv.simple == 2 and s_iv.quality == "m" and s_iv.size > 8:
                out.append(("TN4.SUSP.MINOR_NINTH", "suggestion", "minor 9-8"))        # p.68
        if cur.tones[0] is None:
            if not step(t, a) or cur.tones[1] is None:
                out.append(("TN4.TIE.UNUSABLE", "error", f"{t} is neither a chord tone nor resolves by step"))
            elif direction(t, a) > 0:
                if cf_position == "upper":
                    out.append(("TN4.RETARDATION", "warning", f"{t} rises to {a} in the bass"))  # Ex.25c
                elif classify(s_iv) == "dissonant" and not (key.is_lt(t) and key.is_tonic(a)):
                    out.append(("TN4.RETARDATION", "suggestion", f"{t} rises to {a}"))          # pp.67-68

    # a tied seventh is prepared like a suspension and resolves like one (p.67, Ex.15)
    if len(b) == 2 and cur.tones[0] == "7" and cur.chord.seventh:
        iv, d = melodic(b[0], b[1])
        if not (d < 0 and iv.size == 2):
            out.append(("TN.SEVENTH.RESOLUTION", "error", f"{b[0]} to {b[1]}"))

    # ---- the offbeat note: chord tone or anticipation (p.71) --------------------------------
    j = len(b) - 1
    if i < n - 1 and cur.tones[j] is None:
        a = b[j]
        if nxt is None or nxt.tones[0] is None or beats[i + 1][0].midi != a.midi:
            r_iv = vertical(i, a)
            if len(b) == 2 and step(b[0], a) and direction(b[0], a) < 0 and r_iv.simple == 4 and r_iv.quality == "P":
                # heard as a suspension resolving to a fourth (p.68 Ex.16b-c)
                out.append(("TN4.SUSP.AVOIDED", "error", f"{vertical(i, b[0]).simple}-4"))
            else:
                out.append(("TN4.OFFBEAT.UNUSABLE", "error", f"{a} is neither a chord tone nor an anticipation"))
        elif i > 0 and prev is not None and prev.tones[-1] is None:
            out.append(("TN4.ANTICIPATION.CHAIN", "suggestion", "anticipations on successive beats"))  # p.71

    # ---- the leading tone and the seventh resolve (pp.13-14, p.21) ---------------------------
    if nxt is not None:
        tonic = TONIC[key.mode]
        for voice in ("cf", "cp"):
            if voice == "cf":
                p, q, role = cf[i], cf[i + 1], cur.chord.role(key, cf[i])
            else:
                j = max(x for x in range(len(b)) if cur.tones[x] is not None)
                p, role = b[j], cur.tones[j]
                nb = beats[i + 1]
                if j < len(b) - 1:
                    q = b[j + 1]                                   # an anticipation follows
                elif len(nb) == 2 and nxt.tones[0] is None:
                    q = nb[1]                                      # held as a suspension, resolved
                else:
                    q = nb[-1] if len(nb) == 1 else nb[0]         # held as a chord tone, or the last note
            if role is None or (voice == "cp" and len(b) == 2 and j == 0 and role == "7"):
                continue                                           # a tied seventh: judged above
            if cur.chord.name in DOMINANTS and nxt.chord.name in (tonic, "vi", "VI") and key.is_lt(p) \
                    and not (key.is_tonic(q) and 0 < q.midi - p.midi <= 2):
                out.append(("TN.LT.RESOLUTION", "error", f"{p} to {q}"))
            if cur.chord.seventh and role == "7":
                iv, d = melodic(p, q)
                if not (d < 0 and iv.size == 2):
                    out.append(("TN.SEVENTH.RESOLUTION", "error", f"{p} to {q}"))
    return out


def best_path(key, cf, beats, strength, cf_position, fragment, cands, prefix=False):
    """Viterbi over pairs of beat readings, as tn2_reference.best_path."""
    n = len(cf)

    def score(window, i):
        path = [None] * n
        for x, r in window.items():
            path[x] = r
        return sum(SEV_WEIGHT[s] for _, s, _ in beat_rules(key, cf, beats, strength, cf_position, fragment, path, i, prefix))

    states = {}
    for c in cands[0]:
        states[(None, c)] = ((c.reading.pref + trans_pref(None, c.reading) if c else 0.0), [c])
    for i in range(1, n + 1):
        new = {}
        for (a, b), (cs, path) in states.items():
            for c in (cands[i] if i < n else [None]):
                window = {i - 1: b}
                if i - 2 >= 0:
                    window[i - 2] = a
                if i < n:
                    window[i] = c
                total = cs + score(window, i - 1)
                if c is not None:
                    total += c.reading.pref + trans_pref(b.reading if b else None, c.reading)
                k = (b, c)
                if k not in new or total < new[k][0] - 1e-9:
                    new[k] = (total, path + ([c] if i < n else []))
        states = new
    return min(states.values(), key=lambda v: v[0])[1]


def search(key, metre, cf_bars, cf_position, lo, hi, limit=5, seed=1):
    """Counterpoints with no error or warning (for writing fixtures), in random order."""
    import random
    from fs_reference import STEPS
    rng = random.Random(seed)
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    lo_m, hi_m = P(lo).midi, P(hi).midi
    pool = [p for o in range(1, 7) for st in STEPS for acc in ("", "#", "b")
            for p in [P(f"{st}{acc}{o}")] if lo_m <= p.midi <= hi_m and key.in_key(p)]
    found, bad = [], ("error", "warning")

    def ok_prefix(t):
        F, _ = analyse(key, metre, cf_bars, t, cf_position, prefix=True)
        return not any(f.severity in bad and f.bars[0] < len(t) for f in F)

    def rec(t):
        if len(found) >= limit:
            return
        if len(t) == n:
            F, an = analyse(key, metre, cf_bars, t, cf_position)
            if not any(f.severity in bad for f in F):
                found.append((list(t), an, F))
            return
        for p in rng.sample(pool, len(pool)):
            if t and abs(p.midi - t[-1].midi) > 7:
                continue
            if ok_prefix(t + [p]):
                rec(t + [p])
                if len(found) >= limit:
                    return

    rec([])
    return found


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def parse_bars(s):
    return [[P(x) for x in bar.split()] for bar in s.split("|")]


def parse_tokens(s):
    return [P(x) for x in s.replace("|", " ").split()]


def parse_pins(s):
    if not s:
        return None
    return [None if x in ("_", "?") else x for bar in s.split("|") for x in bar.split()]


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], parse_bars(fx["cf"]), parse_tokens(fx["cpt"]),
                                  fx["cfPosition"], fx.get("fragment", False), parse_pins(fx.get("harmony")))
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["beat"]) for e in fx.get("expect", [])}
        ok = got == exp
        want = fx.get("analysis")
        if want:
            ok = ok and analysis == want.replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if want and analysis != want.replace("|", " ").split():
                print("    analysis:  ", " ".join(analysis or []), "expected", want)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--analyse":
        k, metre, pos, cf, cpt = a[1:6]
        F, an = analyse(parse_key(k), metre, parse_bars(cf), parse_tokens(cpt), pos)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--search":
        k, metre, pos, cf, lo, hi = a[1:7]
        limit = int(a[7]) if len(a) > 7 else 3
        seed = int(a[8]) if len(a) > 8 else 1
        for t, an, F in search(parse_key(k), metre, parse_bars(cf), pos, lo, hi, limit, seed):
            print(" ".join(str(p) for p in t), "|", " ".join(an), "|", ", ".join(f"{f.rule}@{f.bars[0]}" for f in F))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-fourth.json") else 0)
