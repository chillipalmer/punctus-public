#!/usr/bin/env python3
"""
Punctus "Bach florid" reference checker: two florid voices in Bach's style, the student writing
one against Bach's other voice and Bach's harmony (docs/rulebook-bach-florid.md, Q199).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-bach-florid.md, used to prove that every fixture in fixtures/bach-florid.json
produces exactly the findings the rulebook says it should. It is not the product engine.

Kennan's florid checkers read one chord a beat and let a non-chord tone resolve only by step to
the next note. Bach's two-voice writing does not fit that grammar (docs/bach-florid.md). Here:

* **the harmony is given** with the exercise, as chord symbols, one per beat (the project
  owner's decision, 2026-12-12). It is Bach's own harmony, read once with `read` and checked:
  a chord may last a beat, half a bar or a bar, keys may change, and among the readings the one
  that explains the most notes is kept (the charitable reading an analyst gives);
* every note of the written voice that is not in its beat's chord is explained by a figuration
  model wider than Kennan's (`explain`): a run of non-chord tones joined by steps between chord
  tones (passing, neighbour, chains of them, one leap of a third inside the run for the double
  neighbour), entered by step or leap; an anticipation, also within the line's strand; an
  escape tone; a resolution by step in the line's own strand within three notes (compound
  melody); a suspension; a pedal;
* a chord seventh on the beat, or held half a beat, falls by step (or stays) when the chord
  changes; a note foreign to every nearby key with that chord moves on by semitone;
* the rules Bach keeps (rulebook-bach-practice.md section 2) are judged on the surface:
  parallel fifths and octaves between adjacent notes (not between strands of a broken line),
  perfect intervals beat to beat, d5 to P5 across a change of chord, similar motion into a
  perfect interval on a downbeat with a leap in the upper voice.

Both voices are in tnf_reference.py's beat notation. Chord symbols: a root (C, F#, Bb ...) and
a kind: "" major, "m" minor, "dim", "aug", "7", "m7", "maj7", "m7b5", "dim7"; "-" repeats the
chord before.

Usage:
    python3 -I tools/bf_reference.py fixtures/bach-florid.json
    python3 -I tools/bf_reference.py --read "D minor" 4/4 "<lower>" "<upper>"   # Bach's harmony
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, interval, melodic  # noqa: E402
import tnf_reference as tnf  # noqa: E402
import tnr_reference as tnr  # noqa: E402
from tn2_reference import cstep  # noqa: E402

Q = 24                     # pulses a beat: halves, thirds, quarters, sixths and eighths of it
WEIGHTS = (1, 2, 3, 4, 6, 8)

CHORDS = {  # name: pitch classes from the root
    "M": (0, 4, 7), "m": (0, 3, 7), "d": (0, 3, 6), "A": (0, 4, 8),
    "7": (0, 4, 7, 10), "7b9": (0, 4, 7, 10, 1), "m7": (0, 3, 7, 10), "M7": (0, 4, 7, 11), "o/7": (0, 3, 6, 10), "o7": (0, 3, 6, 9),
}
SIMPLE = {"M": 0.0, "m": 0.0, "d": 0.3, "A": 1.5, "7": 0.7, "7b9": 1.2, "m7": 1.0, "M7": 1.8, "o/7": 1.0, "o7": 0.7}
CANDS = [(r, k, frozenset((r + x) % 12 for x in v)) for r in range(12) for k, v in CHORDS.items()]
SEVENTH = {ch: (r + CHORDS[k][3]) % 12 for r, k, ch in CANDS if len(CHORDS[k]) >= 4}
PCN = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7,
       "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11, "E#": 5, "B#": 0, "Fb": 4}


def key_vocab(key):
    """Chords a key uses in Bach's two-voice writing: diatonic triads and sevenths, applied
    dominants and leading-tone chords of each diatonic major or minor triad, the Neapolitan,
    and in minor both forms of the sixth and seventh degrees. Also the key's scale."""
    tonic, mode = key.split()
    t = PCN[tonic]
    if mode == "major":
        scale = [0, 2, 4, 5, 7, 9, 11]
        extra = []
    else:
        scale = [0, 2, 3, 5, 7, 8, 10]
        extra = [9, 11]
    pcs = set((t + x) % 12 for x in scale + extra)
    chords = set()
    deg = [(t + x) % 12 for x in scale]
    forms = [deg]
    if mode == "minor":
        forms.append([(t + x) % 12 for x in [0, 2, 3, 5, 7, 9, 11]])
        forms.append([(t + x) % 12 for x in [0, 2, 3, 5, 7, 8, 11]])
    for f in forms:
        for i in range(7):
            tri = frozenset((f[i], f[(i + 2) % 7], f[(i + 4) % 7]))
            sev = frozenset(tri | {f[(i + 6) % 7]})
            chords |= {tri, sev}
    targets = [c for c in list(chords) if len(c) == 3]
    for tri in targets:
        for r in tri:
            # roots of major or minor triads only
            if ((r + 4) % 12 in tri or (r + 3) % 12 in tri) and (r + 7) % 12 in tri:
                d = (r + 7) % 12
                chords.add(frozenset((d, (d + 4) % 12, (d + 7) % 12)))
                chords.add(frozenset((d, (d + 4) % 12, (d + 7) % 12, (d + 10) % 12)))
                if (r + 3) % 12 in tri:
                    # to a minor triad: the dominant minor ninth (vii°7 over the dominant's root)
                    chords.add(frozenset((d, (d + 4) % 12, (d + 7) % 12, (d + 10) % 12, (d + 1) % 12)))
                l = (r - 1) % 12
                chords.add(frozenset((l, (l + 3) % 12, (l + 6) % 12)))
                chords.add(frozenset((l, (l + 3) % 12, (l + 6) % 12, (l + 9) % 12)))
                chords.add(frozenset((l, (l + 3) % 12, (l + 6) % 12, (l + 10) % 12)))
    n = (t + 1) % 12
    chords.add(frozenset((n, (n + 4) % 12, (n + 7) % 12)))
    return pcs, chords


@dataclass
class Params:
    span_cost: float = 1.2       # cost of each new chord (prefers Bach's slower harmonic rhythm)
    strand: int = 3              # compound melody: a resolution within this many notes
    charitable: bool = True       # read the chords that explain the most notes


def beat_tokens(beat, last=False):
    """One beat as Q grid tokens (one for the final). Like tnf_reference.beat_tokens, with
    sixths and eighths of the beat too (sextuplets, 32nds) and rests anywhere."""
    parts = beat.split("+")
    if last:
        if len(parts) != 1 or ":" in parts[0]:
            raise ValueError(f"the last beat holds one note, the final: {beat!r}")
        return [parts[0]]
    names, weights = [], []
    for x in parts:
        name, _, w = x.partition(":")
        names.append(name)
        weights.append(int(w) if w else 1)
    total = sum(weights)
    if total not in WEIGHTS or min(weights) < 1:
        raise ValueError(f"a beat divides in 1, 2, 3, 4, 6 or 8: {beat!r}")
    unit = Q // total
    out = []
    for name, w in zip(names, weights):
        out += [name] + [("r" if name == "r" else "-")] * (w * unit - 1)
    return out


def notes_of(s):
    """A voice in beat notation: its notes on the grid, its pulse count, the beats of its first
    bar. A rest ("r") may stand anywhere: it ends the note before."""
    bars = [b.split() for b in s.split("|")]
    flat = [x for b in bars for x in b]
    toks, k = [], 0
    for b in bars:
        for x in b:
            toks += beat_tokens(x, last=k == len(flat) - 1)
            k += 1
    notes, cur = [], None
    for t, tok in enumerate(toks):
        if tok == "r":
            cur = None
            continue
        if tok == "-":
            if cur is None:
                raise ValueError("a held pulse with nothing to hold")
            cur = tnr.Note(cur.pitch, cur.start, t + 1)
            notes[-1] = cur
            continue
        cur = tnr.Note(P(tok), t, t + 1)
        notes.append(cur)
    first = len(bars[0]) if len(bars) > 1 else len(flat)
    return notes, len(toks), first


def accent(t, strength):
    if t % Q:
        return 0.6 if t % (Q // 2) == 0 else 0.4
    b = strength[t // Q]
    return 1.6 if b == "S" else (1.3 if b == "s" else 1.0)


def span_fit(voices, lo, hi, strength, ch, root=None, kind=None):
    """How well chord ch (a pitch-class set) explains what sounds in [lo, hi). With the root
    given, a sounding root counts for the chord, and a missing third or seventh counts against
    it, more so when a note a semitone away sounds instead (C against A7's C#)."""
    s = 0.0
    heard = set()
    for vi, notes in enumerate(voices):
        for nt in notes:
            a, b = max(nt.start, lo), min(nt.end, hi)
            if a >= b:
                continue
            w = (b - a) / Q * accent(a if nt.start < lo else nt.start, strength)
            if nt.start < lo:
                w *= 0.7
            heard.add(nt.pitch.midi % 12)
            s += w if nt.pitch.midi % 12 in ch else -w
    bass = next((nt for nt in voices[0] if nt.start <= lo < nt.end), None)
    if bass is not None:
        s += 1.0 if bass.pitch.midi % 12 in ch else -1.0
        if len(ch) == 4 and bass.pitch.midi % 12 == SEVENTH.get(ch):
            s -= 0.8                 # a seventh in the bass is rare: it needs strong evidence
    if root is not None:
        if root in heard:
            s += 0.4
        for x in CHORDS[kind][1:]:
            pc = (root + x) % 12
            if x == 7 or pc in heard:
                continue
            s -= 0.35
            if any(q in heard and q not in ch for q in ((pc + 1) % 12, (pc - 1) % 12)):
                s -= 0.8
    return s


KEYS = [f"{n} {m}" for n in ("C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B") for m in ("major", "minor")]
VOCAB = {}


def vocab(k):
    if k not in VOCAB:
        VOCAB[k] = key_vocab(k)
    return VOCAB[k]


def in_some_key(pc, ch, near):
    """True if pc belongs to the scale of some nearby key whose vocabulary has chord ch."""
    for k in near:
        sc, vo = vocab(k)
        if ch in vo and pc in sc:
            return True
    return False


def key_distance(a, b):
    """Steps round the circle of fifths between two keys (relative keys share a place)."""
    def pos(k):
        t, m = k.split()
        p = PCN[t] if m == "major" else (PCN[t] + 3) % 12
        return (p * 7) % 12
    d = abs(pos(a) - pos(b)) % 12
    return min(d, 12 - d)


def read_harmony(voices, n, metre, strength, prm, home=None):
    """Spans, chords and keys by dynamic programming over beats: a chord may last a beat, half a
    bar or a bar; each span's chord comes from its key's vocabulary; a change of key costs more
    the further it goes. Returns per beat (root, kind, pitch classes, key)."""
    per = tnr.beats_per_bar(metre)
    first = strength.index("S") if "S" in strength else 0
    keys = KEYS if home is None else sorted(KEYS, key=lambda k: key_distance(k, home))[:15]
    fit_cache = {}

    def best_chord(lo, hi, k):
        sc_v = vocab(k)[1]
        key_ = (lo, hi, k)
        if key_ not in fit_cache:
            fit_cache[key_] = max((span_fit(voices, lo, hi, strength, ch, r, kd) - SIMPLE[kd], (r, kd, ch, k))
                                  for r, kd, ch in CANDS if ch in sc_v)
        return fit_cache[key_]

    NEG = -1e9
    best = [{k: (NEG, None) for k in keys} for _ in range(n + 1)]
    for k in keys:
        best[0][k] = (0.0 if home is None or k == home else -2.0 - key_distance(k, home), None)
    for i in range(n):
        pos = (i - first) % per
        lens = {1}
        if per == 4 and pos in (0, 2):
            lens.add(2)
        if pos == 0:
            lens.add(per)
        for k1 in keys:
            v1 = best[i][k1][0]
            if v1 <= NEG / 2:
                continue
            for k2 in keys:
                change = 0.0 if k1 == k2 else 2.5 + 1.0 * key_distance(k1, k2)
                for L in lens:
                    j = i + L
                    if j > n:
                        continue
                    sc, ch = best_chord(i * Q, j * Q, k2)
                    tot = v1 + sc - prm.span_cost - change
                    if tot > best[j][k2][0]:
                        best[j][k2] = (tot, (i, k1, ch))
    k = max(keys, key=lambda k: best[n][k][0])
    out = [None] * n
    j = n
    while j > 0:
        i, k1, ch = best[j][k][1]
        for b in range(i, j):
            out[b] = ch
        j, k = i, k1
    return out


def ct(nt, chords, t=None):
    b = min((nt.start if t is None else t) // Q, len(chords) - 1)
    return nt.pitch.midi % 12 in chords[b][2]


def stretch_of(notes, k, total):
    """The stretch of the line between rests that holds notes[k], k's index in it, and whether
    the stretch reaches the end of the passage. A rest of half a beat or less does not break the
    line: Bach's sighing figures resolve across it."""
    a = k
    while a > 0 and notes[a].start - notes[a - 1].end <= Q // 2:
        a -= 1
    b = k
    while b + 1 < len(notes) and notes[b + 1].start - notes[b].end <= Q // 2:
        b += 1
    return notes[a:b + 1], k - a, notes[b].end >= total


def explain(notes, chords, k, prm, open_end=True):
    """Why notes[k], a non-chord tone, is there; None if it is not explained. `notes` is one
    stretch of the line between rests; `open_end` says whether it runs to the end of the passage."""
    x = notes[k]
    prv = notes[k - 1] if k else None
    nxt = notes[k + 1] if k + 1 < len(notes) else None
    # a pedal: a note held two beats or more that belongs to the chord where it starts or ends
    if x.end - x.start >= 2 * Q and (ct(x, chords, x.start) or ct(x, chords, x.end - 1)):
        return "pedal"
    # anticipation
    if nxt is not None and nxt.pitch.midi == x.pitch.midi and ct(nxt, chords):
        return "anticipation"
    # a run of non-chord tones joined by steps (one leap of a third allowed inside the run: the
    # double neighbour and cambiata), ending by step at a chord tone
    def third(a, b):
        return interval(a.pitch, b.pitch).size == 3
    j, thirds = k, 0
    while j + 1 < len(notes) and not ct(notes[j + 1], chords) and j - k < 4:
        a, b = notes[j], notes[j + 1]
        if cstep(a.pitch, b.pitch):
            j += 1
        elif third(a, b) and thirds == 0:
            thirds += 1
            j += 1
        else:
            break
    if j + 1 < len(notes) and ct(notes[j + 1], chords) and cstep(notes[j].pitch, notes[j + 1].pitch):
        return "step run" if not thirds else "double neighbour"
    # the same pitch returns as a chord tone within the line's strand (anticipation in a strand)
    for m in range(k + 2, min(len(notes), k + 2 + prm.strand)):
        if notes[m].pitch.midi == x.pitch.midi and ct(notes[m], chords):
            return "strand anticipation"
    if j + 1 >= len(notes):
        return "end" if open_end else None      # beyond the passage; a rest does not resolve
    # escape tone: step in from a chord tone, leap out to a chord tone
    if prv is not None and nxt is not None and cstep(prv.pitch, x.pitch) and ct(nxt, chords) and x.start % Q:
        return "escape"
    # compound melody: a step within the next few notes, the notes between being chord tones
    for m in range(k + 2, min(len(notes), k + 2 + prm.strand)):
        if cstep(x.pitch, notes[m].pitch) and ct(notes[m], chords):
            if all(ct(notes[q], chords) for q in range(k + 1, m)):
                return "strand"
    # suspension by the other voice's chord: a note tied over, resolving by step down later
    if nxt is not None and x.start // Q < nxt.start // Q and nxt.pitch.midi < x.pitch.midi and cstep(x.pitch, nxt.pitch):
        return "suspension"
    return None


@dataclass
class Finding:
    rule: str
    severity: str
    beat: int
    detail: str = ""


def perfect(lo, hi):
    iv = interval(lo, hi)
    if iv.quality == "P" and iv.simple in (1, 8):
        return "8"
    if iv.quality == "P" and iv.simple == 5:
        return "5"
    return None


def refine(chords, judge, voices, n, strength, home, base, top_k=10, passes=3):
    """Local search: change one span's chord (or one beat's) at a time to the one that leaves
    fewest findings."""
    keys = KEYS if home is None else sorted(KEYS, key=lambda k: key_distance(k, home))[:15]
    allowed = {}
    for k in keys:
        for ch in vocab(k)[1]:
            allowed.setdefault(ch, k)
    cands = [(r, kd, ch) for r, kd, ch in CANDS if ch in allowed]
    best = base

    def alts(lo, hi):
        sc = sorted(((span_fit(voices, lo, hi, strength, ch, r, kd) - SIMPLE[kd], (r, kd, ch, allowed[ch])) for r, kd, ch in cands),
                    key=lambda x: -x[0])
        return [c for _, c in sc[:top_k]]

    for _ in range(passes):
        improved = False
        i = 0
        while i < n and best:
            j = i
            while j + 1 < n and chords[j + 1][2] == chords[i][2]:
                j += 1
            tries = [(i, j)] + ([(b, b) for b in range(i, j + 1)] if j > i else [])
            for (p, q) in tries:
                for c in alts(p * Q, (q + 1) * Q):
                    if c[2] == chords[p][2] and p == i and q == j:
                        continue
                    trial = chords[:p] + [c] * (q - p + 1) + chords[q + 1:]
                    m = len(judge(trial))
                    if m < best:
                        best, chords, improved = m, trial, True
            i = j + 1
        if not improved:
            break
    # two beats at once, where one change alone is no better (a note explained by a strand to a
    # chord tone a beat or two later): each beat with a finding and one of the three before it.
    # A beat's candidates are its best fits and the chords that take in a note now foreign there.
    def wider(t):
        c0 = chords[t][2]
        foreign = {x.pitch.midi % 12 for v in voices for x in v if x.start < (t + 1) * Q and x.end > t * Q} - c0
        extra = sorted(((span_fit(voices, t * Q, (t + 1) * Q, strength, ch, r, kd) - SIMPLE[kd], (r, kd, ch, allowed[ch]))
                        for r, kd, ch in cands if ch & foreign), key=lambda x: -x[0])
        out = alts(t * Q, (t + 1) * Q)
        return out + [c for _, c in extra if c not in out][:12]

    if 0 < best <= 2:
        tried = set()
        for f in judge(chords):
            b = f.beat - 1
            for d in range(1, 4):
                a = b - d
                if a < 0 or b >= n or (a, b) in tried or not best:
                    continue
                tried.add((a, b))
                wa, wb = wider(a), wider(b)
                for ca in wa:
                    for cb in wb:
                        trial = list(chords)
                        trial[a], trial[b] = ca, cb
                        m = len(judge(trial))
                        if m < best:
                            best, chords = m, trial
    return chords


def simplify(chords, judge, loose=False):
    """One chord rather than two where it explains as much: a beat whose chord is part of its
    neighbour's (Edim inside A7b9, G inside G7) takes the neighbour's chord, and a beat between
    two beats of one chord takes it, when that leaves no more findings. With `loose`, any beat may
    keep the chord before it on the same terms: the slowest harmony that explains Bach's notes."""
    base = len(judge(chords))
    changed = True
    while changed:
        changed = False
        for i in range(len(chords)):
            for j in (i - 1, i + 1):
                if not 0 <= j < len(chords) or chords[j][2] == chords[i][2]:
                    continue
                between = 0 < i < len(chords) - 1 and chords[i - 1][2] == chords[i + 1][2]
                if not (chords[i][2] <= chords[j][2] or between or (j == i - 1 and loose)):
                    continue
                trial = chords[:i] + [chords[j]] + chords[i + 1:]
                m = len(judge(trial))
                if m <= base:
                    chords, base, changed = trial, m, True
                    break
    return chords


def analyse(metre, lower_s, upper_s, written="upper", prm=Params(), key=None, fixed=None, out=None, whole=False):
    lower, total, first = notes_of(lower_s)
    upper, total2, _ = notes_of(upper_s)
    if total != total2:
        raise ValueError("voices differ in length")
    n = (total - 1) // Q + 1
    strength = tnr.strengths(metre, n, first)
    chords = fixed if fixed is not None else read_harmony([lower, upper], n, metre, strength, prm, key)

    near = KEYS if key is None else sorted(KEYS, key=lambda k: key_distance(k, key))[:15]

    def judge(chords):
        F = []
        for vi, notes in enumerate((lower, upper)):
            name = ("lower", "upper")[vi]
            given = name != written
            for k, x in enumerate(notes):
                if ct(x, chords):
                    c = chords[min(x.start // Q, n - 1)]
                    accented = x.start % Q == 0 or x.end - x.start >= Q // 2
                    if accented and SEVENTH.get(c[2]) == x.pitch.midi % 12:
                        # it resolves by step down when the chord changes (or stays as a common tone)
                        b0 = min(x.start // Q, n - 1)
                        bc = next((b for b in range(b0 + 1, n) if chords[b][2] != c[2]), None)
                        if bc is None:
                            held = True
                            down = False
                        else:
                            lo_, hi_ = bc * Q, bc * Q + Q
                            there = [y for y in notes if y.start < hi_ and y.end > lo_]
                            held = x.pitch.midi % 12 in chords[bc][2] or any(y is x for y in there)
                            # by step down, or to the step below in another octave of the
                            # same voice (Bach's arpeggios move a resolution up or down an octave)
                            down = any((x.pitch.midi - y.pitch.midi) % 12 in (1, 2) for y in there)
                        nx = notes[k + 1] if k + 1 < len(notes) else None
                        if nx is not None and 0 < x.pitch.midi - nx.pitch.midi <= 2:
                            down = True      # it falls by step straight away
                        if not (held or down or x.end >= total - 1):
                            F.append(Finding("BF.GIVEN.SEVENTH" if given else "BF.SEVENTH.RESOLUTION", "error",
                                             x.start // Q + 1, f"{x.pitch}"))
                    continue
                seg, kk, open_end = stretch_of(notes, k, total)
                why = explain(seg, chords, kk, prm, open_end)
                cb = chords[min(x.start // Q, n - 1)]
                if why is not None and not in_some_key(x.pitch.midi % 12, cb[2], near):
                    # a chromatic note resolves by semitone, next or within its strand (Kennan p.55)
                    nxts = seg[kk + 1:kk + 1 + prm.strand]
                    if not given and why != "end" and not any(abs(y.pitch.midi - x.pitch.midi) == 1 and ct(y, chords) for y in nxts) \
                            and not (nxts and abs(nxts[0].pitch.midi - x.pitch.midi) == 1):
                        F.append(Finding("BF.KEY.CHROMATIC", "error", x.start // Q + 1, f"{x.pitch}"))
                    continue
                if why is None:
                    F.append(Finding("BF.GIVEN.UNEXPLAINED" if given else "BF.NHT.UNEXPLAINED", "error",
                                     x.start // Q + 1, f"{x.pitch}"))
        return F

    F = judge(chords)
    if prm.charitable and fixed is None:
        chords = refine(chords, judge, [lower, upper], n, strength, key, len(F))
        chords = simplify(chords, judge)
        F = judge(chords)
    F += line_rules(upper if written == "upper" else lower, chords)
    if out is not None:
        out['chords'] = chords
    # surface: parallels between adjacent notes
    times = sorted({nt.start for nt in lower + upper})

    def at(notes, t):
        for nt in notes:
            if nt.start <= t < nt.end:
                return nt
        return None
    prev = None
    for t in times:
        a, b = at(lower, t), at(upper, t)
        if a is None or b is None:
            prev = None
            continue
        if prev is not None:
            pa, pb = prev
            if pa is not a and pb is not b:
                p1, p2 = perfect(pa.pitch, pb.pitch), perfect(a.pitch, b.pitch)
                strand = abs(b.pitch.midi - pb.pitch.midi) >= 8 or abs(a.pitch.midi - pa.pitch.midi) >= 8 \
                    or (abs(b.pitch.midi - pb.pitch.midi) >= 5 and abs(a.pitch.midi - pa.pitch.midi) >= 5)
                if p1 and p1 == p2 and (pa.pitch.midi != a.pitch.midi) and not strand:
                    F.append(Finding("BF.PARALLEL", "error", t // Q + 1, f"{p1} {pa.pitch}-{pb.pitch} to {a.pitch}-{b.pitch}"))
                iv1, iv2 = interval(pa.pitch, pb.pitch), interval(a.pitch, b.pitch)
                if iv1.simple == 5 and iv1.quality == "d" and iv2.simple == 5 and iv2.quality == "P" and b.start == t \
                        and chords[min(t // Q, n - 1)][2] != chords[min(max(pa.start, pb.start) // Q, n - 1)][2]:
                    F.append(Finding("BF.DIM_TO_PERFECT", "error", t // Q + 1))
                if p2 and t % Q == 0 and strength[t // Q] == "S" and not p1:
                    up = b.pitch.midi - pb.pitch.midi
                    dn = a.pitch.midi - pa.pitch.midi
                    if up * dn > 0 and abs(up) > 2:
                        F.append(Finding("BF.PERFECT.DIRECT", "warning", t // Q + 1, f"into {p2}"))
        prev = (a, b)
    # beat to beat
    for i in range(n - 1):
        a1, b1 = at(lower, i * Q), at(upper, i * Q)
        a2, b2 = at(lower, (i + 1) * Q), at(upper, (i + 1) * Q)
        if None in (a1, b1, a2, b2) or a1 is a2 or b1 is b2:
            continue
        p1, p2 = perfect(a1.pitch, b1.pitch), perfect(a2.pitch, b2.pitch)
        if p1 and p1 == p2 and a1.pitch.midi != a2.pitch.midi:
            # notes between the two beats in the written line: Bach's practice (a suggestion)
            w = upper if written == "upper" else lower
            between = any(i * Q < nt.start < (i + 1) * Q for nt in w)
            F.append(Finding("BF.PARALLEL.BEAT", "suggestion" if between else "warning", i + 2, p1))
    if whole:
        F += cadence(lower, upper, written, key)
    return F, [spelled(c, i, key, lower + upper) for i, c in enumerate(chords)]


RARE = {"A2", "d3", "d4", "A5"}       # under 0.2% of Bach's two-voice moves each (rulebook §4)


def line_rules(notes, chords):
    """The written line's melodic rules. Bach's two-voice lines use every interval Kennan warns
    against (sevenths 1.8% of moves, d5 1.0%, d7 0.5%, A4 0.5%), so only the rarest are noted,
    as suggestions, and a leap of a sixth or more followed by another leap the same way that
    does not arpeggiate one chord."""
    F = []
    prev = None
    for k, (a, b) in enumerate(zip(notes, notes[1:])):
        if b.start - a.end > Q // 2:
            prev = None
            continue
        if a.pitch.midi == b.pitch.midi:
            prev = None
            continue
        iv, d = melodic(a.pitch, b.pitch)
        if iv.name in RARE or iv.semis > 12:
            F.append(Finding("BF.MEL.RARE", "suggestion", b.start // Q + 1, f"{iv.name} {a.pitch}-{b.pitch}"))
        trio = notes[k - 1:k + 2] if k else []
        one_chord = len(trio) == 3 and all(ct(x, chords, trio[1].start) for x in trio)
        if prev is not None and prev[0].semis >= 8 and d == prev[1] and iv.semis >= 3 and not one_chord:
            F.append(Finding("BF.MEL.LEAP_ON", "suggestion", b.start // Q + 1, f"{prev[0].name} then {iv.name}"))
        prev = (iv, d)
    return F


def cadence(lower, upper, written, key):
    """A whole exercise ends at Bach's cadence in `key`: the bass holds the dominant at the last
    beat (on the beat or as its last note: Bach often fills the beat, A-E-C# to D) and ends on the tonic, the upper voice ends on the tonic or the third, and a leading tone in
    the last beat rises to the tonic (rulebook-bach-practice.md section 2)."""
    F = []
    t = PCN[key.split()[0]]
    third = (t + (4 if key.endswith("major") else 3)) % 12
    lo, up = lower[-1], upper[-1]
    n = lo.start // Q + 1
    on_beat = next((x for x in lower if x.start <= lo.start - Q < x.end), None)   # the bass at the last beat
    fifth = any(x is not None and (x.pitch.midi - t) % 12 == 7 for x in (on_beat, lower[-2] if len(lower) > 1 else None))
    if lo.pitch.midi % 12 != t or not fifth:
        F.append(Finding("BF.CAD.BASS", "error", n, "the bass moves 5-1 into the final"))
    if up.pitch.midi % 12 not in (t, third):
        F.append(Finding("BF.CAD.FINAL", "error", n, "the upper voice ends on the tonic or the third"))
    w = upper if written == "upper" else lower
    if len(w) >= 2:
        a, b = w[-2], w[-1]
        if a.pitch.midi % 12 == (t - 1) % 12 and b.pitch.midi - a.pitch.midi != 1:
            F.append(Finding("BF.CAD.LEADING_TONE", "error", n, f"{a.pitch} to {b.pitch}"))
    return F


# --------------------------------------------------------------------------
# Chord symbols, the given harmony, fixtures
# --------------------------------------------------------------------------
KIND_SYMBOL = {"M": "", "m": "m", "d": "dim", "A": "aug", "7": "7", "7b9": "7b9", "m7": "m7", "M7": "maj7", "o/7": "m7b5", "o7": "dim7"}
SYMBOL_KIND = {v: k for k, v in KIND_SYMBOL.items()}
FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
SHARP_KEYS = {"G major", "D major", "A major", "E major", "B major", "F# major", "E minor", "B minor",
              "F# minor", "C# minor", "G# minor", "D# minor"}


def symbol(c, key=None):
    """A chord symbol, spelled for the key: sharps in sharp keys (E# and B# for the root of a
    diminished or dominant chord leading to F# or C#), else flats, except the raised degrees of
    a minor key."""
    key = key or c[3]
    names = list(SHARPS if key in SHARP_KEYS else FLATS)
    if key in SHARP_KEYS and c[1] in ("d", "o7", "o/7", "7"):
        names[5], names[0] = "E#", "B#"
    if key not in SHARP_KEYS and key.endswith("minor"):
        t = PCN[key.split()[0]]
        for d in (11, 4, 6):      # the leading tone, V's third of V/V's ... raised degrees
            pc = (t + d) % 12
            if pc in (1, 3, 6, 8, 10):
                names[pc] = SHARPS[pc]
    return names[c[0]] + KIND_SYMBOL[c[1]]


def spelled(c, i, key, notes):
    """The chord symbol, its root spelled as Bach spells that note in or near the beat."""
    sym = symbol(c, key)
    names = [str(nt.pitch)[:-1] for nt in notes
             if nt.pitch.midi % 12 == c[0] and nt.start < (i + 2) * Q and nt.end > (i - 1) * Q]
    names = [x for x in names if not x[-1].isdigit()]
    if names:
        root = max(set(names), key=names.count)
        return root + KIND_SYMBOL[c[1]]
    return sym


def parse_symbol(s, key):
    root = s[:2] if len(s) > 1 and s[1] in "#b" else s[:1]
    kind = SYMBOL_KIND[s[len(root):]]
    r = PCN[root]
    return (r, kind, frozenset((r + x) % 12 for x in CHORDS[kind]), key)


def parse_harmony(s, key):
    """Chord symbols per beat ("|" bar lines ignored, "-" repeats the chord before)."""
    out = []
    for tok in s.replace("|", " ").split():
        out.append(out[-1] if tok == "-" else parse_symbol(tok, key))
    return out


def run(fx):
    written = fx["written"]
    fixed = parse_harmony(fx["harmony"], fx["key"]) if fx.get("harmony") else None
    found, labels = analyse(fx["metre"], fx["lower"], fx["upper"], written, key=fx["key"], fixed=fixed,
                            whole=fx.get("whole", False))
    return found, labels


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, labels = run(fx)
        got = {(f.rule, f.severity, f.beat) for f in found}
        exp = {(e["rule"], e["severity"], e["beat"]) for e in fx.get("expect", [])}
        ok = got == exp
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for x in sorted(got - exp):
                print("    unexpected:", x, [f.detail for f in found if (f.rule, f.severity, f.beat) == x])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def read(key, metre, lower, upper):
    """Bach's harmony for a passage: the reading that leaves fewest findings in either voice."""
    best = None
    for written in ("upper", "lower"):
        found, labels = analyse(metre, lower, upper, written, key=key)
        if best is None or len(found) < len(best[0]):
            best = (found, labels)
    return best


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--read":
        found, labels = read(*a[1:5])
        print(" ".join(labels))
        for f in found:
            print(f.beat, f.rule, f.severity, f.detail)
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/bach-florid.json") else 0)
