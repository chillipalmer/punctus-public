#!/usr/bin/env python3
"""
Punctus tonal florid reference checker: Kennan's 2:1, 3:1 and 4:1 (his "second" and "third
species", Counterpoint 4th ed. pp.38-49, 60-65).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-florid.md, used to prove that every fixture in fixtures/tonal-florid.json
produces exactly the findings the chapter says it should. It is not the product engine.

The cantus has one note per beat, as in 1:1 (tn_reference.py); the counterpoint has `ratio`
notes against each beat and one note on the last beat. Every beat implies one chord (Kennan
p.64: "no more than one chord to a beat"). Each note of the counterpoint is a chord tone of
its beat's chord or a non-harmonic tone of one of Kennan's kinds (pp.39-43), and the
harmony rules of 1:1 judge the succession of chords, read from each beat's principal
vertical: the cantus note against the first consonant chord tone of the beat (F.PRINCIPAL).

Usage:
    python3 -I tools/tn2_reference.py fixtures/tonal-florid.json
    python3 -I tools/tn2_reference.py --analyse "C major" 4/4 2 upper "E5 D5 | C5" "C3 E3 F3 G3 | C3"
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Pitch, Finding, interval, melodic, motion, classify  # noqa: E402
from tn_reference import (  # noqa: E402
    Key, parse_key, triad, VOCAB, Reading, TONIC, DOMINANTS, beat_strength, strong, Ctx, rules_at,
    same_harmony, trans_pref, parse_label, melodic_interval_rule, SEV_WEIGHT, FIG,
    CHROMATIC_VOCAB, applied_rules, leading_role, chromatic_semitone, cross_relations,
)

# --------------------------------------------------------------------------
# F.VOCAB  1:1's chords plus the supertonic seventh (Kennan p.45 Ex.13)
# --------------------------------------------------------------------------
FLORID_VOCAB = {
    "major": VOCAB["major"] + [triad("ii", 1, (0, 0, 0), 2.0, seventh=0)],
    "minor": VOCAB["minor"] + [triad("ii°", 1, (0, 0, 0), 2.0, seventh=0)],
}

# The rules that rules_at (1:1) applies and this checker replaces for the counterpoint line
RESOLVED_HERE = {"TN.LT.RESOLUTION", "TN.SEVENTH.RESOLUTION", "TN.CHROM.RESOLUTION", "TN.VERT.DOUBLED_LT"}


def step(a: Pitch, b: Pitch) -> bool:
    return a.midi != b.midi and interval(a, b).size == 2


def cstep(a: Pitch, b: Pitch) -> bool:
    """A step in a chromatic exercise: a second or a chromatic semitone (C to C#, Kennan p.55)."""
    return step(a, b) or chromatic_semitone(a, b)


def direction(a: Pitch, b: Pitch) -> int:
    return (b.midi > a.midi) - (b.midi < a.midi)


@dataclass(frozen=True)
class BeatReading:
    """A beat's chord, with the roles of its principal vertical (for the 1:1 harmony rules)."""
    reading: Reading              # chord, bass role, upper role (principal vertical)
    principal: int                # index of the principal counterpoint note in the beat
    tones: tuple                  # per counterpoint note: its role in the chord, or None (NHT)

    @property
    def chord(self):
        return self.reading.chord

    @property
    def label(self):
        return self.reading.label


def beat_readings(key: Key, cf: Pitch, notes, cf_position: str, last: bool, chromatic=False):
    """F.READING: every chord that holds the cantus note and at least one consonant chord tone.

    chromatic: the altered chords too, when a note of the beat is outside the key or no diatonic
    chord reads the beat (rulebook-tonal-chromatic.md C.READING)."""
    out = _beat_readings(key, cf, notes, cf_position, last, FLORID_VOCAB[key.mode])
    if chromatic and (not out or not all(key.in_key(p) for p in [cf] + list(notes))):
        out += _beat_readings(key, cf, notes, cf_position, last, CHROMATIC_VOCAB[key.mode])
    return out


def _beat_readings(key, cf, notes, cf_position, last, vocab):
    out = []
    for ch in vocab:
        rc = ch.role(key, cf)
        if rc is None:
            continue
        tones = tuple(ch.role(key, p) for p in notes)
        if ch.seventh and "7" not in tones and rc != "7":
            continue                         # without its seventh, the triad reading covers it
        principal = None
        for j, (p, r) in enumerate(zip(notes, tones)):
            if r is None:
                continue
            lo, hi = (cf, p) if cf_position == "lower" else (p, cf)
            iv = interval(lo, hi)
            tritone = iv.simple in (4, 5) and iv.quality in ("A", "d")
            if classify(iv) == "dissonant" and not (tritone and ch.seventh):
                continue                     # a fourth over the bass or a second is never essential
            principal = j
            break
        if principal is None:
            continue
        rp = tones[principal]
        rb, ru = (rc, rp) if cf_position == "lower" else (rp, rc)
        if ch.name == "N" and rb == "5":
            continue                         # the Neapolitan in first inversion or root position only
        pref = ch.pref + 0.6 * sum(1 for t in tones if t is None)
        # a chromatic note is heard as part of the harmony where a chord can hold it (Kennan p.56):
        # it is read as a non-harmonic tone only where that avoids a warning or an error
        pref += 5 * SEV_WEIGHT["suggestion"] * sum(1 for p, t in zip(notes, tones) if t is None and not key.in_key(p))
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


# --------------------------------------------------------------------------
# F.NHT  non-harmonic tones (Kennan pp.39-43)
# --------------------------------------------------------------------------
def nht_kind(seq, k, chromatic=False):
    """The kind of the non-harmonic tone at position k of the counterpoint line, or None.

    seq: list of (pitch, is_chord_tone) for the whole line (the reading of each beat decided).
    chromatic: a chromatic semitone counts as a step (chromatic passing and neighbour tones)."""
    step = cstep if chromatic else globals()["step"]
    x, _ = seq[k]
    p, p_ct = seq[k - 1] if k > 0 else (None, False)
    q, q_ct = seq[k + 1] if k + 1 < len(seq) else (None, False)
    r, r_ct = seq[k + 2] if k + 2 < len(seq) else (None, False)
    if p is None or q is None:
        return None
    # passing: steps on in one direction from a chord tone (or a passing tone) to a chord tone
    # (or a passing tone that then reaches one): "two in succession" (Ex.7)
    if step(p, x) and step(x, q) and direction(p, x) == direction(x, q):
        pp = seq[k - 2][0] if k > 1 else None
        from_ok = p_ct or (pp is not None and step(pp, p) and direction(pp, p) == direction(p, x)
                           and k > 1 and seq[k - 2][1])
        to_ok = q_ct or (r is not None and r_ct and step(q, r) and direction(q, r) == direction(x, q))
        if from_ok and to_ok:
            return "P"
    # neighbour: a step away from a chord tone and back to it
    if p_ct and step(p, x) and q.midi == p.midi:
        return "N"
    # changing tones: two neighbours of one chord tone, on either side, then that tone
    if r is not None and r_ct and not q_ct and step(x, r) and step(q, r) and direction(x, r) != direction(q, r):
        return "Ch"
    if q_ct and p is not None and not p_ct and step(p, q) and step(x, q) and direction(p, q) != direction(x, q):
        return "Ch"
    # appoggiatura (or incomplete neighbour): leapt to, then resolved by step to a chord tone
    if not step(p, x) and p.midi != x.midi and step(x, q) and q_ct:
        return "App"
    # escape tone: a step from a chord tone, then a leap the other way to a chord tone
    if p_ct and step(p, x) and q_ct and not step(x, q) and q.midi != x.midi \
            and direction(p, x) != direction(x, q):
        return "E"
    return None


# --------------------------------------------------------------------------
# The analysis
# --------------------------------------------------------------------------
def group(cpt_tokens, n, ratio, prefix=False):
    beats, k = [], 0
    for i in range(n):
        size = 1 if (i == n - 1 and not prefix) else ratio
        beats.append(cpt_tokens[k:k + size])
        k += size
    if k != len(cpt_tokens):
        raise ValueError(f"counterpoint has {len(cpt_tokens)} notes, expected {k}")
    return beats


def analyse(key: Key, metre: str, ratio: int, cf_bars, cpt_tokens, cf_position, fragment=False, pins=None,
            prefix=False, chromatic=False):
    """prefix: the first beats of an exercise, every beat full (for the search); no harmony.
    chromatic: a chromatic exercise (Kennan ch.5; rulebook-tonal-chromatic.md)."""
    cf = [p for bar in cf_bars for p in bar]
    if prefix:
        cf = cf[:len(cpt_tokens) // ratio]
    n = len(cf)
    beats = group(cpt_tokens, n, ratio, prefix)
    strength = beat_strength(metre, cf_bars)
    line = [(i, j, p) for i, b in enumerate(beats) for j, p in enumerate(b)]   # the counterpoint
    F = []

    def add(rule, sev, beat, detail=""):
        F.append(Finding(rule, sev, (beat,), detail))

    def vertical(i, p):
        return interval(cf[i], p) if cf_position == "lower" else interval(p, cf[i])

    # ---- the counterpoint as a line (F.LINE) ------------------------------------------------
    for (i, j, p), (i2, j2, q) in zip(line, line[1:]):
        if p.midi == q.midi:
            add("TN.MEL.REPEAT", "error", i2 + 1, f"{p}")                   # p.38; p.61 (c)
            continue
        iv, d = melodic(p, q)
        sev = melodic_interval_rule(iv, d, chromatic)
        if sev:
            add("TN.MEL.INTERVAL", sev, i2 + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor" and not (chromatic and chromatic_semitone(p, q)):
            dg, diff = key.degree(p)
            if dg == 5 and diff == 1 and d < 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"raised 6th {p} falls")      # p.14
            if dg == 6 and diff == 0 and d > 0:
                add("TN.MINOR.SIX_SEVEN", "warning", i + 1, f"lowered 7th {p} rises")
    for i, j, p in line:
        if not key.in_key(p) and not chromatic:
            add("TN.KEY.CHROMATIC", "error", i + 1, str(p))
    if chromatic:
        cpv = [(i * 12 + j * 12 // len(beats[i]), i, p) for i, j, p in line]
        cfv = [(i * 12, i, p) for i, p in enumerate(cf) if i < len(beats)]
        for beat, detail in cross_relations(key, [cfv, cpv]):
            add("TN.CROSS_RELATION", "error", beat + 1, detail)             # p.55 Ex.9
    step = cstep if chromatic else globals()["step"]       # a chromatic semitone is not a leap
    # step then leap in one direction (p.15 item 5; p.61 Ex.3a; p.64 Ex.8a)
    for k in range(len(line) - 2):
        (i0, _, a), (i1, _, b), (i2, j2, c) = line[k:k + 3]
        if step(a, b) and not step(b, c) and b.midi != c.midi and direction(a, b) == direction(b, c):
            across = j2 == 0
            add("TN2.MEL.STEP_LEAP", "warning" if across else "suggestion", i2 + 1, f"{a} {b} {c}")
    # consecutive leaps in one direction outline one chord; two large leaps are avoided (p.15)
    for k in range(len(line) - 2):
        (_, _, a), (_, _, b), (i2, _, c) = line[k:k + 3]
        l1, l2 = not step(a, b) and a.midi != b.midi, not step(b, c) and b.midi != c.midi
        if l1 and l2 and direction(a, b) == direction(b, c):
            if abs(b.midi - a.midi) >= 8 and abs(c.midi - b.midi) >= 8:
                add("TN2.MEL.LEAPS", "warning", i2 + 1, "two large leaps one way")
            elif not any(all(ch.role(key, x) for x in (a, b, c))
                         for ch in FLORID_VOCAB[key.mode] + (CHROMATIC_VOCAB[key.mode] if chromatic else [])):
                add("TN2.MEL.LEAPS", "warning", i2 + 1, f"{a} {b} {c} outline no chord")
    # after a leap of a sixth or more, turn (p.15 item 4)
    for k in range(len(line) - 2):
        (_, _, a), (_, _, b), (i2, _, c) = line[k:k + 3]
        if abs(b.midi - a.midi) >= 8 and direction(b, c) == direction(a, b):
            add("TN2.MEL.LEAP_TURN", "suggestion", i2 + 1, f"{a} {b} {c}")
    # 4:1: the third note of a group anticipates the next beat's first note (p.64 Ex.8e)
    if ratio == 4:
        for i in range(n - 1):
            b, nb = beats[i], beats[i + 1]
            if len(b) == 4 and nb and b[2].midi == nb[0].midi:
                add("TN2.MEL.ANTICIPATED", "warning", i + 2, str(nb[0]))

    # ---- verticals and motion (F.VERT, F.PARALLEL) -----------------------------------------
    for i, j, p in line:
        iv = vertical(i, p)
        lo, hi = (cf[i], p) if cf_position == "lower" else (p, cf[i])
        if lo.midi > hi.midi:
            add("TN.CROSSING", "error", i + 1)                                # p.38 direction 2
        if j == 0 and iv.semis > 24:
            add("TN.SPACING.WIDE", "warning", i + 1, iv.name)                 # p.38 direction 2

    def perf(iv):
        if iv.quality != "P":
            return None
        return "5" if iv.simple == 5 else ("8" if iv.simple in (1, 8) else None)

    for i in range(n - 1):
        if cf[i].midi == cf[i + 1].midi:
            continue
        nxt = beats[i + 1][0]
        b = perf(vertical(i + 1, nxt))
        for j, p in enumerate(beats[i]):
            a = perf(vertical(i, p))
            if a and a == b and p.midi != nxt.midi:
                m = motion(*((cf[i], p, cf[i + 1], nxt) if cf_position == "lower" else (p, cf[i], nxt, cf[i + 1])))
                if m == "parallel" or (m == "contrary" and j == len(beats[i]) - 1):
                    sev = "warning" if (ratio == 4 and j == 1) else "error"   # p.65 Ex.9
                    add("TN2.PARALLEL", sev, i + 2, f"{'fifths' if a == '5' else 'octaves'} from note {j + 1}")
        # similar motion into a perfect interval on the beat (p.21; Ex.4d: step above, leap below)
        last = beats[i][-1]
        lo1, hi1 = (cf[i], last) if cf_position == "lower" else (last, cf[i])
        lo2, hi2 = (cf[i + 1], nxt) if cf_position == "lower" else (nxt, cf[i + 1])
        if b and motion(lo1, hi1, lo2, hi2) == "similar":
            ok = b == "8" and step(hi1, hi2) and not step(lo1, lo2)
            if not ok:
                add("TN2.PERFECT.DIRECT", "error", i + 2, f"similar motion into a {'fifth' if b == '5' else 'octave'}")
        # the diminished fifth to a perfect fifth (p.20)
        iv1, iv2 = vertical(i, last), vertical(i + 1, nxt)
        if iv1.simple == 5 and iv1.quality == "d" and iv2.simple == 5 and iv2.quality == "P":
            add("TN.PERFECT.DIM_TO_PERFECT", "error", i + 2)
        # symmetrical parallels between weak parts of the beat (p.48 item 2b and n.3)
        for j in range(1, min(len(beats[i]), len(beats[i + 1]))):
            a, c = perf(vertical(i, beats[i][j])), perf(vertical(i + 1, beats[i + 1][j]))
            if a and a == c and beats[i][j].midi != beats[i + 1][j].midi:
                dissonant = any(classify(vertical(x, beats[x][0])) == "dissonant" for x in (i, i + 1))
                add("TN2.PARALLEL.OFFBEAT", "warning" if dissonant else "suggestion", i + 2,
                    f"{'fifths' if a == '5' else 'octaves'} on note {j + 1}")

    # ---- the harmony layer (F.READING, F.NHT, then 1:1's harmony rules) --------------------
    have = prefix or all(len(b) == (1 if i == n - 1 else ratio) for i, b in enumerate(beats))
    if prefix:
        fragment = True
    analysis = None
    if have:
        cands = []
        for i in range(n):
            rs = beat_readings(key, cf[i], beats[i], cf_position, i == n - 1 and not prefix, chromatic)
            pin = pins[i] if pins else None
            if pin:
                name, fig = parse_label(pin)
                keep = [r for r in rs if r.chord.name == name and (fig is None or FIG[r.chord.seventh][r.reading.bass] == fig)]
                if keep:
                    rs = keep
                else:
                    add("TN.HARM.PIN", "error", i + 1, f"{pin} does not fit")
            cands.append(rs or [None])
        path = best_path(key, cf, beats, strength, cf_position, fragment, cands, chromatic)
        for i in range(n - 1 if prefix else n):
            for rule, sev, detail in beat_rules(key, cf, beats, strength, cf_position, fragment, path, i, chromatic):
                add(rule, sev, i + 1, detail)
        analysis = [r.label if r else "?" for r in path]
    return F, analysis


def principal_lines(cf, beats, cf_position, path):
    """The lower and upper principal notes per beat, under the readings in `path` (None: unknown)."""
    lower, upper = [], []
    for i, r in enumerate(path):
        p = beats[i][r.principal] if r is not None else beats[i][0]
        lo, hi = (cf[i], p) if cf_position == "lower" else (p, cf[i])
        lower.append(lo)
        upper.append(hi)
    return lower, upper


def beat_rules(key, cf, beats, strength, cf_position, fragment, path, i, chromatic=False):
    """Harmony and non-harmonic-tone findings of beat i, given the readings of its neighbours."""
    n = len(cf)
    out = []
    cur = path[i]
    prev = path[i - 1] if i > 0 else None
    nxt = path[i + 1] if i < n - 1 else None
    if cur is None:
        out.append(("TN2.BEAT.ESSENTIAL", "error", "no chord holds the cantus note and a consonant counterpoint note"))
    lower, upper = principal_lines(cf, beats, cf_position, path)
    ctx = Ctx(key, lower, upper, strength, n, fragment, chromatic)
    for rule, sev, detail in rules_at(ctx, i, prev and prev.reading, cur and cur.reading, nxt and nxt.reading):
        if rule not in RESOLVED_HERE or (rule == "TN.VERT.DOUBLED_LT" and "leading tone of" not in detail):
            out.append((rule, sev, detail))
    if cur is None:
        return out
    # the leading tone is never doubled (p.24, p.37), wherever in the beat
    for j, p in enumerate(beats[i]):
        if cur.tones[j] is not None and key.is_lt(p) and key.is_lt(cf[i]):
            out.append(("TN.VERT.DOUBLED_LT", "error", str(p)))
        elif (cur.chord.target is not None and cur.tones[j] == leading_role(cur.chord)
              and cur.chord.role(key, cf[i]) == leading_role(cur.chord)):
            out.append(("TN.VERT.DOUBLED_LT", "error", f"leading tone of {cur.label}"))
    # non-harmonic tones of this beat (needs the chord-tone status of the notes either side)
    seq, mine = [], []
    for x in range(max(0, i - 1), min(n, i + 2)):
        r = path[x]
        for j, p in enumerate(beats[x]):
            ct = r is not None and r.tones[j] is not None
            if x == i:
                mine.append(len(seq))
            seq.append((p, ct))
    for k in mine:
        p, ct = seq[k]
        if ct:
            continue
        kind = nht_kind(seq, k, chromatic)
        if kind is None:
            out.append(("TN2.NHT.UNRESOLVED", "error", f"{p} is not a chord tone and does not resolve by step"))
        elif chromatic and not key.in_key(p) and k + 1 < len(seq):
            q = seq[k + 1][0]
            iv = interval(p, q)
            if not (iv.size == 2 and iv.quality == "m"):
                # spelled by where it goes: raised going up, lowered going down (p.55 Ex.7-8)
                out.append(("TN.CHROM.SPELLING", "error", f"{p} moves to {q}: spell it as the note it leads to"))
    # the leading tone and the seventh: the last active tone of the beat resolves (pp.13-14, p.21)
    if nxt is not None:
        tonic = TONIC[key.mode]
        for voice in ("cf", "cp"):
            if voice == "cf":
                p, q, role = cf[i], cf[i + 1], cur.chord.role(key, cf[i])
            else:
                j = len(beats[i]) - 1
                p, q, role = beats[i][j], beats[i + 1][0], cur.tones[j]
            if role is None:
                continue
            if cur.chord.name in DOMINANTS and nxt.chord.name in (tonic, "vi", "VI") and key.is_lt(p) \
                    and not (key.is_tonic(q) and 0 < q.midi - p.midi <= 2):
                out.append(("TN.LT.RESOLUTION", "error", f"{p} to {q}"))
            if cur.chord.seventh and role == "7":
                iv, d = melodic(p, q)
                if not (d < 0 and iv.size == 2):
                    out.append(("TN.SEVENTH.RESOLUTION", "error", f"{p} to {q}"))
        if cur.chord.target is not None:
            j = len(beats[i]) - 1
            moves = [(cf[i], cf[i + 1])]
            if cur.tones[j] is not None:
                moves.append((beats[i][j], beats[i + 1][0]))
            out += [f for f in applied_rules(key, cur.reading, nxt.reading, moves) if f[0] == "TN.CHROM.RESOLUTION"]
    # too many beats of chord tones alone (p.46; p.64)
    if i >= 2 and all(path[x] is not None and all(t is not None for t in path[x].tones) and len(beats[x]) > 1
                      for x in (i - 2, i - 1, i)):
        if not (i >= 3 and path[i - 3] is not None and all(t is not None for t in path[i - 3].tones)
                and len(beats[i - 3]) > 1):
            out.append(("TN2.LINE.ARPEGGIO", "suggestion", "three beats of chord tones alone"))
    return out


def best_path(key, cf, beats, strength, cf_position, fragment, cands, chromatic=False):
    """Viterbi over pairs of beat readings, as in tn_reference.best_reading."""
    n = len(cf)

    def score(path_window, i):
        # findings of beat i need readings i-1, i, i+1: build a full path with them in place
        path = [None] * n
        for x, r in path_window.items():
            path[x] = r
        return sum(SEV_WEIGHT[s] for _, s, _ in beat_rules(key, cf, beats, strength, cf_position, fragment, path, i,
                                                            chromatic))

    # findings of beat i are scored when the reading of beat i+1 is chosen; they look back two
    # beats only through TN2.LINE.ARPEGGIO, which is scored on the readings in the window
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
                for x in (i - 3,):
                    if x >= 0:
                        window[x] = path[x]
                total = cs + score(window, i - 1)
                if c is not None:
                    total += c.reading.pref + trans_pref(b.reading if b else None, c.reading)
                k = (b, c)
                if k not in new or total < new[k][0] - 1e-9:
                    new[k] = (total, path + ([c] if i < n else []))
        states = new
    return min(states.values(), key=lambda v: v[0])[1]


TRIES = int(os.environ.get("TN2_TRIES", "3"))


def search(key, metre, ratio, cf_bars, cf_position, lo, hi, limit=5, seed=1, chromatic=False):
    """Counterpoints with no error or warning (for writing fixtures), in random order."""
    import random
    rng = random.Random(seed)
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    lo_m, hi_m = P(lo).midi, P(hi).midi
    from fs_reference import STEPS
    pool = [p for o in range(1, 7) for st in STEPS for acc in ("", "#", "b")
            for p in [P(f"{st}{acc}{o}")] if lo_m <= p.midi <= hi_m and (key.in_key(p) or chromatic)]
    found = []
    bad = ("error", "warning")

    def ok_prefix(tokens):
        F, _ = analyse(key, metre, ratio, cf_bars, tokens, cf_position, prefix=True, chromatic=chromatic)
        last = len(tokens) // ratio
        return not any(f.severity in bad and f.bars[0] < last for f in F) and \
            not any(f.severity in bad and f.bars[0] == last and not f.rule.startswith(("TN2.NHT", "TN.HARM", "TN2.BEAT", "TN.LT", "TN.SEVENTH"))
                    for f in F)

    def beats_options(tokens):
        opts = [tokens + list(c) for c in _combos(pool, ratio, rng)]
        return opts

    def rec(tokens, beat):
        if len(found) >= limit:
            return
        if beat == n - 1:
            for p in rng.sample(pool, len(pool)):
                t = tokens + [p]
                F, an = analyse(key, metre, ratio, cf_bars, t, cf_position, chromatic=chromatic)
                if not any(f.severity in bad for f in F):
                    found.append((t, an, [f for f in F]))
                    return
            return
        tries = 0
        for t in beats_options(tokens):
            if ok_prefix(t):
                tries += 1
                rec(t, beat + 1)
                if len(found) >= limit or tries > TRIES:
                    return

    rec([], 0)
    return found


def _combos(pool, ratio, rng):
    import itertools
    combos = [c for c in itertools.product(pool, repeat=ratio)
              if all(abs(a.midi - b.midi) <= (4 if ratio == 4 else 7) and a.midi != b.midi for a, b in zip(c, c[1:]))]
    rng.shuffle(combos)
    return combos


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
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], fx["ratio"], parse_bars(fx["cf"]),
                                  parse_tokens(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False),
                                  parse_pins(fx.get("harmony")), chromatic=fx.get("chromatic", False))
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
    chrom = "--chromatic" in a
    a = [x for x in a if x != "--chromatic"]
    if a and a[0] == "--analyse":
        k, metre, ratio, pos, cf, cpt = a[1:7]
        F, an = analyse(parse_key(k), metre, int(ratio), parse_bars(cf), parse_tokens(cpt), pos, chromatic=chrom)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(an or []))
    elif a and a[0] == "--search":
        k, metre, ratio, pos, cf, lo, hi = a[1:8]
        limit = int(a[8]) if len(a) > 8 else 3
        for t, an, F in search(parse_key(k), metre, int(ratio), parse_bars(cf), pos, lo, hi, limit, chromatic=chrom):
            print(" ".join(str(p) for p in t), "|", " ".join(an), "|", ", ".join(f"{f.rule}@{f.bars[0]}" for f in F))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-florid.json") else 0)
