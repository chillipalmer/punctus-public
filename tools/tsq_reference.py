#!/usr/bin/env python3
"""
Punctus sequence reference checker, after Kennan's treatment of sequence (Counterpoint 4th ed.
pp.16-17 Ex.25-28, p.20, p.22, p.24, pp.61-65, p.75, pp.134-136; Workbook p.11, p.43, pp.55-56).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-sequence.md, used to prove that every fixture in fixtures/tonal-sequence.json
produces exactly the findings the rulebook says it should. It is not the product engine.

Four parts:

* SQ.FIND: the sequences in one line. A sequence is a figure of three or more notes that comes
  back at once, in the same rhythm, on another scale step (p.16): every statement has the same
  intervals in scale steps and starts the same number of steps from the one before. A real
  sequence also keeps the semitones; a tonal one keeps the key. The last note of a statement
  may change (the link into the next one), but then the figure needs four notes.
* TSQ.LIMIT: "three may be considered a safe limit" (p.17): a fourth statement in a row.
* TSQ.ANSWER: "where a sequence occurs in the given voice, use one in the added voice as well"
  (Workbook p.11).
* TSQ.PATTERN / TSQ.ALTERED / TSQ.SHORT: completing a sequential pattern (Workbook p.43, 55-56):
  the student continues a given statement by sequential repetition in every voice, up to a
  given point. Every note must be the model's note moved by the step. The completed passage is
  then judged as counterpoint by the stage checker (tnd_reference.py for two voices,
  t3k_reference.py for three) against the model's 1:1 basis moved by the same step, with the
  sequence licence (TSQ.LICENSED, pp.16, 24, 61-65, 75): an unusual feature that comes back in
  the same place in two statements or more is shown as information, not marked.

Voices are written one token per pulse, as in tnd_reference.py: a pitch where a note starts, "-"
where the note before is held; "|" bar lines are ignored except as bar marks.

Usage:
    python3 -I tools/tsq_reference.py fixtures/tonal-sequence.json
    python3 -I tools/tsq_reference.py --find "C major" 4/4 2 "C5 E5 D5 F5 E5 G5 F5 A5 | G5"
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Pitch, Finding  # noqa: E402
from tn_reference import parse_key, Key, SEV_WEIGHT  # noqa: E402
import tnd_reference as tnd  # noqa: E402
import t3k_reference as t3k  # noqa: E402
import tml_reference as tml  # noqa: E402
import tn2_reference as tn2  # noqa: E402

STEPS = "CDEFGAB"


# --------------------------------------------------------------------------
# Parameters (rulebook-tonal-sequence.md section 8)
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class SeqParams:
    min_notes: int = 3            # a two-note figure "is not enough to qualify as a sequence" (p.134)
    min_notes_loose: int = 4      # with a changed last note (the link), the figure needs four
    max_notes: int = 16           # longest figure looked for
    limit: int = 3                # "three may be considered a safe limit" (p.17)
    limit_severity: str = "suggestion"
    answer_severity: str = "suggestion"


DEFAULT = SeqParams()


@dataclass(frozen=True)
class Tone:
    onset: int        # pulse (or any monotone time unit)
    dur: int
    dia: int          # diatonic index (letter and octave)
    midi: int


@dataclass(frozen=True)
class Run:
    start: int        # index of the first note of the first statement
    notes: int        # notes per statement
    count: int        # statements
    step: int         # scale steps from one statement to the next
    span: int         # time from one statement to the next
    loose: bool       # the last note of a statement differs (a link)
    real: bool        # every statement keeps the semitones too

    @property
    def end(self):    # index after the last note of the last statement
        return self.start + self.notes * self.count

    def statement(self, k):
        return range(self.start + k * self.notes, self.start + (k + 1) * self.notes)


def tones(notes):
    """Tone list from tml/tnd-style notes (anything with pitch and onset/start)."""
    out = []
    for n in notes:
        on = getattr(n, "onset", None)
        if on is None:
            on = n.start
        dur = getattr(n, "dur", None)
        if dur is None:
            dur = n.end - n.start
        out.append(Tone(on, dur, n.pitch.dia, n.pitch.midi))
    return out


def _runs_from(T, i, m, loose, params):
    """The longest run of statements of m notes starting at note i (None if fewer than two)."""
    n = len(T)
    if i + 2 * m > n:
        return None
    span = T[i + m].onset - T[i].onset
    if span <= 0:
        return None
    cmp = m - 1 if loose else m          # notes compared in each statement
    base = [T[i + j] for j in range(m)]
    rel_on = [b.onset - base[0].onset for b in base]
    rel_dia = [b.dia - base[0].dia for b in base]
    rel_midi = [b.midi - base[0].midi for b in base]
    if rel_on[-1] >= span:
        return None
    step = None
    real = True
    k = 1
    while i + (k + 1) * m <= n:
        s = i + k * m
        if T[s].onset - T[i].onset != k * span:
            break
        t = T[s].dia - T[s - m].dia
        if t == 0 or (step is not None and t != step):
            break
        ok = True
        for j in range(1, m):
            if T[s + j].onset - T[s].onset != rel_on[j]:
                ok = False
                break
        if ok:
            for j in range(1, cmp):
                if T[s + j].dia - T[s].dia != rel_dia[j]:
                    ok = False
                    break
        if not ok:
            break
        if any(T[s + j].midi - T[s].midi != rel_midi[j] for j in range(1, cmp)):
            real = False
        step = t
        k += 1
    if k < 2:
        return None
    # the statements before the last must be followed at once: the last statement ends where its
    # last note ends (no time check needed). A strict run also needs each statement's last note
    # to keep its interval into the next statement's first note equal (true by construction).
    return Run(i, m, k, step, span, loose, real)


def _trivial(T, r: Run):
    """A plain scale, or a line by one repeated interval, is not a figure."""
    ivs = {T[j + 1].dia - T[j].dia for j in range(r.start, r.end - 1)}
    return len(ivs) <= 1


def find_sequences(T, params: SeqParams = DEFAULT):
    """SQ.FIND: the sequences of one line, as non-overlapping runs (most notes covered first;
    among equals, the shorter figure, so more statements)."""
    cands = []
    for i in range(len(T)):
        for m in range(params.min_notes, params.max_notes + 1):
            for loose in (False, True):
                if loose and m < params.min_notes_loose:
                    continue
                r = _runs_from(T, i, m, loose, params)
                if r is None or _trivial(T, r):
                    continue
                cands.append(r)
    cands.sort(key=lambda r: (-(r.notes * r.count), r.loose, r.notes, r.start))
    taken = [False] * len(T)
    out = []
    for r in cands:
        if any(taken[j] for j in range(r.start, r.end)):
            continue
        for j in range(r.start, r.end):
            taken[j] = True
        out.append(r)
    return sorted(out, key=lambda r: r.start)


def limit_findings(T, runs, params: SeqParams = DEFAULT, where=lambda tone: tone.onset):
    """TSQ.LIMIT (p.17): a statement beyond the safe limit, marked at its first note."""
    out = []
    for r in runs:
        if r.count > params.limit:
            first = T[r.start + params.limit * r.notes]
            out.append(Finding("TSQ.LIMIT", params.limit_severity, (where(first),),
                               f"{r.count} statements of a {r.notes}-note figure"))
    return out


# --------------------------------------------------------------------------
# Moving a pitch by scale steps in a key (a tonal sequence)
# --------------------------------------------------------------------------
def _sig(key: Key):
    """The key's scale as {letter: alter} (natural minor for a minor key)."""
    out = {}
    for letter in STEPS:
        d, diff = key.degree(Pitch(letter, 0, 4))
        out[letter] = -diff
    return out


def diatonic(key: Key, p: Pitch, steps: int) -> Pitch:
    """p moved by scale steps, on the key's own note."""
    sig = _sig(key)
    d = p.dia + steps
    letter = STEPS[d % 7]
    return Pitch(letter, sig[letter], d // 7)


def move(key: Key, p: Pitch, steps: int) -> Pitch:
    """p moved by scale steps in a tonal sequence: its distance from the key's note is kept where
    the result stays in the key (G# in A minor a step lower is F#, the raised sixth), otherwise
    the key's own note (G# a third lower is E, not E#)."""
    sig = _sig(key)
    carried = Pitch(STEPS[(p.dia + steps) % 7], 0, (p.dia + steps) // 7)
    carried = Pitch(carried.step, sig[carried.step] + p.alter - sig[p.step], carried.octave)
    return carried if key.in_key(carried) else diatonic(key, p, steps)


def allowed(key: Key, model: Pitch, steps: int, got: Pitch) -> bool:
    """A continued note may take any spelling of its letter that is in the key (in minor, the
    natural or raised sixth and seventh); a chromatic note is TSQ.ALTERED (section 4)."""
    return got.dia == model.dia + steps and key.in_key(got)


# --------------------------------------------------------------------------
# TSQ.PATTERN: completing a sequential pattern (Workbook p.43, pp.55-56)
# --------------------------------------------------------------------------
def tokens(s):
    return [t for t in s.split() if t != "|"]


def bars_like(toks, per_bar, first=None):
    """Tokens back into a bar-lined string (for the stage checkers)."""
    out, bar = [], []
    for t in toks:
        bar.append(t)
        if len(bar) == per_bar:
            out.append(" ".join(bar))
            bar = []
    if bar:
        out.append(" ".join(bar))
    return " | ".join(out)


def expected_passage(key, model_toks, sb, p, step, n):
    """The model statement (sb beats of p pulses) continued by `step` scale steps a statement,
    over n beats (the last beat one token, the first note of the next statement)."""
    L = sb * p
    out = []
    for t in range((n - 1) * p + 1):
        k, o = divmod(t, L)
        tok = model_toks[o]
        out.append(tok if tok in ("-", "r") else str(move(key, P(tok), k * step)))
    return out


def complete_check(fx, params: SeqParams = DEFAULT):
    key = parse_key(fx["key"])
    p, sb, step, n = fx["pulse"], fx["statementBeats"], fx["step"], fx["beats"]
    names = list(fx["model"]["voices"].keys())
    L = sb * p
    F = []
    basis = {}
    for v in names:
        model = tokens(fx["model"]["voices"][v])
        if len(model) != L:
            raise ValueError(f"{fx['id']}: the model's {v} has {len(model)} pulses, not {L}")
        want = expected_passage(key, model, sb, p, step, n)
        got = tokens(fx["voices"][v])
        if len(got) != len(want):
            raise ValueError(f"{fx['id']}: {v} has {len(got)} pulses, expected {len(want)}")
        if got[:L] != model:
            raise ValueError(f"{fx['id']}: {v} does not start with the given statement")
        bad = set()
        for t in range(L, len(want)):
            k, o = divmod(t, L)
            a, b = got[t], want[t]
            beat = t // p + 1
            if a in ("-", "r") or b in ("-", "r"):
                if a != b:
                    bad.add(beat)
                continue
            pa, pm = P(a), P(model[o])
            if pa.dia != pm.dia + k * step:
                bad.add(beat)
            elif not allowed(key, pm, k * step, pa):
                F.append(Finding("TSQ.ALTERED", "warning", (beat,), f"{v} {pa}"))
        for beat in sorted(bad):
            F.append(Finding("TSQ.PATTERN", "error", (beat,), f"{v} leaves the pattern"))
        # the basis, moved; a basis note takes the student's spelling where the letter agrees
        mb = fx["model"]["basis"][v].split()
        if len(mb) != sb:
            raise ValueError(f"{fx['id']}: the basis of {v} needs {sb} notes")
        bs = []
        for i in range(n):
            k, o = divmod(i, sb)
            q = move(key, P(mb[o]), k * step)
            at = got[i * p] if i * p < len(got) else None
            if at not in (None, "-", "r") and P(at).dia == q.dia and key.in_key(P(at)):
                q = P(at)
            bs.append(str(q))
        basis[v] = bs
    # ---- the stage checker on the whole passage, with the sequence licence -------------------
    if len(names) == 2:
        per_bar = tml.beats_per_bar(fx["metre"])
        found, labels = tnd.analyse(key, fx["metre"], p, tnd.parse_bars(bars_like(basis["upper"], per_bar)),
                                    tnd.parse_bars(bars_like(basis["lower"], per_bar)),
                                    fx["voices"]["upper"], fx["voices"]["lower"], fragment=True,
                                    cantus=fx.get("cantus", "upper"), basis_check=False)
        stage = [(f.rule, f.severity, f.bars[0], f.detail) for f in found]
    else:
        per_bar = tml.beats_per_bar(fx["metre"])
        f3 = {"id": fx["id"], "key": fx["key"], "metre": fx["metre"], "kind": "convert", "pulse": p,
              "fragment": True, "basisCheck": False, "basis_cf": fx.get("cantus", "upper"), "cf": fx.get("cantus", "upper"),
              "basis": {v: bars_like(basis[v], per_bar) for v in names}, "voices": fx["voices"]}
        found, labels = t3k.analyse(f3)
        stage = [(f.rule, f.severity, f.at, f.detail) for f in found]
    F += licence(stage, sb, n)
    return F, labels


# --------------------------------------------------------------------------
# TSQ.LICENSED: what a sequence justifies (pp.16-17, 24, 61-65, 75)
# --------------------------------------------------------------------------
# "merely unusual" features (licensable) - never parallels, dissonance, spelling or harmony
LICENSABLE = {
    "TN.MEL.REPEAT",          # repeated notes, p.61 (c), p.75 Ex.29, Ex.27
    "TN2.MEL.ANTICIPATED",    # p.65 (e)
    "TN2.MEL.STEP_LEAP",      # Ex.26 "the step-leap succession ... is also exceptional"
    "TN2.MEL.LEAP_TURN",      # Ex.26 the leap of a 7th not turned
    "TN2.MEL.LEAPS",
    "TN.VERT.OCTAVE",         # "sequences often justify the use of a doubling" (p.24)
    "TN.VERT.DOUBLED_THIRD",
    "TND.TIE.UNUSABLE",       # p.75 ties between groups (halting) - repeated notes better
    "TND.RHYTHM.SNAP",        # p.78 the dotted pattern "sometimes used in a sequential pattern"
    "TML.RHYTHM.WEAK_LONG",   # Ex.26 "an unexpectedly long value on the top note"
}
# TN.MEL.INTERVAL only where it is a warning (a 7th, a diminished interval), never an augmented one
LICENSABLE_IF_WARNING = {"TN.MEL.INTERVAL"}


def licensable(rule, sev):
    return rule in LICENSABLE or (rule in LICENSABLE_IF_WARNING and sev == "warning")


def licence(stage, sb, n):
    """stage: [(rule, severity, beat(1-based), detail)]. A licensable finding that comes back at
    the same place of another statement becomes information."""
    out = []
    where = {}
    for rule, sev, beat, detail in stage:
        k, o = divmod(beat - 1, sb)
        where.setdefault((rule, o), set()).add(k)
    for rule, sev, beat, detail in stage:
        k, o = divmod(beat - 1, sb)
        if licensable(rule, sev) and len(where[(rule, o)]) >= 2:
            out.append(Finding(rule, "info", (beat,), f"{detail} (justified by the sequence)".strip()))
        else:
            out.append(Finding(rule, sev, (beat,), detail))
    return out


# --------------------------------------------------------------------------
# TSQ.ANSWER: a sequence in the given voice answered by one in the added voice (Workbook p.11)
# --------------------------------------------------------------------------
def answer_check(fx, params: SeqParams = DEFAULT):
    key = parse_key(fx["key"])
    ratio = fx["ratio"]
    cf_bars = tn2.parse_bars(fx["cf"])
    cpt = tn2.parse_tokens(fx["cpt"])
    found, labels = tn2.analyse(key, fx["metre"], ratio, cf_bars, cpt, fx["cfPosition"], fx.get("fragment", False))
    F = list(found)
    cf = [x for bar in cf_bars for x in bar]
    Tcf = [Tone(i * ratio, ratio, x.dia, x.midi) for i, x in enumerate(cf)]
    Tcp = [Tone(i, 1, x.dia, x.midi) for i, x in enumerate(cpt)]
    runs_cf = find_sequences(Tcf, params)
    runs_cp = find_sequences(Tcp, params)
    for r in runs_cf:
        a, b = Tcf[r.start].onset, Tcf[r.end - 1].onset + ratio
        covered = 0
        for q in runs_cp:
            if q.span != r.span:
                continue                     # an answer moves with the cantus, statement by statement
            qa, qb = Tcp[q.start].onset, Tcp[q.end - 1].onset + 1
            covered = max(covered, min(b, qb) - max(a, qa))
        if covered * 2 < b - a:
            beat = r.start + r.notes + 1          # the second statement, where the sequence is heard
            F.append(Finding("TSQ.ANSWER", params.answer_severity, (beat,),
                             f"the cantus has a {r.count}-statement sequence"))
    F += limit_findings(Tcp, runs_cp, params, where=lambda t: t.onset // ratio + 1)
    return F, labels


# --------------------------------------------------------------------------
# A melody (tml_reference) with the sequence limit
# --------------------------------------------------------------------------
def melody_check(fx, params: SeqParams = DEFAULT):
    key = parse_key(fx["key"])
    found, labels = tml.analyse(key, fx["metre"], fx["melody"], fx.get("grid"),
                                params=tml.MelodyParams(sequence_corroborates=True))
    notes, first_bar, total = tml.parse_melody(fx["melody"], fx["metre"], fx.get("grid") or tml.default_grid(fx["metre"]))
    T = tones(notes)
    runs = find_sequences(T, params)
    index = {t: k for k, t in enumerate(T)}
    F = list(found) + limit_findings(T, runs, params, where=lambda t: index[t] + 1)
    return F, labels


def check(fx):
    kind = fx["kind"]
    if kind == "complete":
        return complete_check(fx)
    if kind == "answer":
        return answer_check(fx)
    if kind == "melody":
        return melody_check(fx)
    raise ValueError(kind)


def describe(T, r: Run):
    def name(d):
        return STEPS[d % 7] + str(d // 7)
    return " / ".join(" ".join(name(T[j].dia) for j in r.statement(k)) for k in range(r.count))


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, labels = check(fx)
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["at"]) for e in fx.get("expect", [])}
        ok = got == exp
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}  {' '.join(labels)}")
        if not ok:
            failures += 1
            for x in sorted(got - exp):
                print("    unexpected:", x, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == x])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def main(argv):
    if len(argv) >= 2 and argv[1] == "--find":
        key, metre, grid, s = argv[2:6]
        notes, _, _ = tml.parse_melody(s, metre, int(grid))
        T = tones(notes)
        for r in find_sequences(T):
            print(f"  note {r.start + 1}: {r.count} statements of {r.notes} notes, step {r.step:+d}"
                  f"{' real' if r.real else ''}{' (link changed)' if r.loose else ''}: {describe(T, r)}")
        return 0
    return 1 if sum(run_fixtures(p) for p in argv[1:]) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
