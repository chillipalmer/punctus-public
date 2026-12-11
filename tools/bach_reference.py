#!/usr/bin/env python3
"""
Punctus "Bach practice" reference checker.

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-bach-practice.md. Bach practice is Kennan's tonal profile with the settings that
Bach's own two- and three-voice writing does not bear out moved to what Bach does. The evidence
is a measurement of 48 movements (rulebook-bach-practice.md section 1).

Every finding is first made by the Kennan checker for the stage (tn, tn2, tn4, tnd or
t3_reference.py), so the implied harmony is read exactly as Kennan's profile reads it (Q132).
The findings are then judged under Bach practice:

* a severity table (SEVERITY, and LINES_3V for the added voices in three voices);
* a crossing that lasts one beat is a suggestion; a longer one stays an error (CROSSING);
* the leading tone of a dominant may leave by leap or fall in a voice other than the bass,
  except at the final cadence (LT_FREE);
* CP1.IMPERFECT.RUN counts up to IMPERFECT_RUN parallel thirds or sixths before it warns
  (two voices, note against note, where the Kennan checker runs it).

Usage:
    python3 -I tools/bach_reference.py fixtures/bach-practice.json
    python3 -I tools/bach_reference.py --sweep     # every Kennan fixture: what Bach practice changes
"""
import json
import os
import sys
from dataclasses import replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tn_reference as tn  # noqa: E402
import tn2_reference as tn2  # noqa: E402
import tn4_reference as tn4  # noqa: E402
import tnd_reference as tnd  # noqa: E402
import t3_reference as t3  # noqa: E402

PROFILE = "bach-practice"

# Severity changes, by rule, in every stage that reports the rule (rulebook section 3).
SEVERITY = {
    "CP1.VERT.UNISON_INTERIOR": "suggestion",   # two voices: Kennan's provisional warning (Q7)
    "T3.VERT.UNISON": "suggestion",             # three voices
    "CP1.LEAP.SIMULTANEOUS": "off",             # Gauldin 18c p.45
    "TN.MEL.REPEAT": "suggestion",              # Kennan p.38 (an error for the rhythmic ratio)
    "MEL.RANGE.AMBITUS": "suggestion",
}
# The line rules for every added voice in three voices (the harmonic bass already skips the
# first, third and fourth in the lower voice).
LINES_3V = {
    "MEL.LEAP.RUN": "suggestion",
    "MEL.LEAP.RECOVERY": "suggestion",
    "MEL.STEPWISE.SHARE": "suggestion",
    "MEL.RANGE.AMBITUS": "suggestion",
}
CROSSING = {"brief": "suggestion", "long": "error"}
LT_FREE = "suggestion"
IMPERFECT_RUN = 6

TOOLS = ("tn", "tn2", "tn4", "tnd", "t3")


# --------------------------------------------------------------------------
# running the Kennan checkers
# --------------------------------------------------------------------------
def run_kennan(tool, fx, bach=False):
    """The Kennan checker's findings for one fixture (with Bach practice's run length if asked)."""
    if tool == "tn":
        params = tn.params_for(fx)
        if bach:
            params = replace(params, max_parallel_imperfect_run=IMPERFECT_RUN)
        found, _ = tn.analyse(tn.parse_key(fx["key"]), fx["metre"], tn.parse_bars(fx["cf"]), tn.parse_bars(fx["cpt"]),
                              fx["cfPosition"], fx.get("fragment", False), tn.parse_pins(fx.get("harmony")), params)
        return found
    if tool == "tn2":
        found, _ = tn2.analyse(tn2.parse_key(fx["key"]), fx["metre"], fx["ratio"], tn2.parse_bars(fx["cf"]),
                               tn2.parse_tokens(fx["cpt"]), fx["cfPosition"], fx.get("fragment", False),
                               tn2.parse_pins(fx.get("harmony")))
        return found
    if tool == "tn4":
        found, _ = tn4.analyse(tn4.parse_key(fx["key"]), fx["metre"], tn4.parse_bars(fx["cf"]), tn4.parse_tokens(fx["cpt"]),
                               fx["cfPosition"], fx.get("fragment", False), tn4.parse_pins(fx.get("harmony")))
        return found
    if tool == "tnd":
        found, _ = tnd.analyse(tnd.parse_key(fx["key"]), fx["metre"], fx["pulse"], tnd.parse_bars(fx["basis"]["upper"]),
                               tnd.parse_bars(fx["basis"]["lower"]), fx["upper"], fx["lower"],
                               fx.get("fragment", False), fx.get("cantus", "upper"))
        return found
    if tool == "t3":
        found, _ = t3.run_one(dict(fx, params=dict(fx.get("params", {}))))
        return found
    raise ValueError(tool)


def norm(found):
    """(rule, severity, at, voices, detail) for any checker's findings."""
    out = []
    for f in found:
        if hasattr(f, "at"):
            out.append((f.rule, f.severity, f.at, f.voices, f.detail))
        else:
            out.append((f.rule, f.severity, f.bars[0], "", f.detail))
    return out


# --------------------------------------------------------------------------
# where things are in a fixture
# --------------------------------------------------------------------------
def beats_of(tool, fx):
    if tool == "t3":
        return len(t3.parse_line(fx["voices"][fx["cf"]]))
    if tool == "tnd":
        return len(tnd.parse_bars(fx["basis"]["upper"]) and [p for b in tnd.parse_bars(fx["basis"]["upper"]) for p in b])
    return len([p for b in tn.parse_bars(fx["cf"]) for p in b])


def lower_names(tool, fx, beat):
    """The written lower voice's notes in a beat (1-based), as text, for the leading-tone case."""
    i = beat - 1
    if tool == "t3":
        p = t3.parse_line(fx["voices"]["lower"])[i]
        return {str(p)} if p else set()
    if tool == "tnd":
        p = [x for b in tnd.parse_bars(fx["basis"]["lower"]) for x in b][i]
        return {str(p)}
    cf = [p for b in tn.parse_bars(fx["cf"]) for p in b]
    if fx["cfPosition"] == "lower":
        return {str(cf[i])}
    return None        # the counterpoint is the lower voice: "not the cantus note" decides


def lt_in_lower(tool, fx, beat, detail):
    p = detail.split(" to ")[0].strip()
    names = lower_names(tool, fx, beat)
    if names is not None:
        return p in names
    cf = [x for b in tn.parse_bars(fx["cf"]) for x in b]
    return p != str(cf[beat - 1])


# --------------------------------------------------------------------------
# Bach practice
# --------------------------------------------------------------------------
def judge(tool, fx, found):
    """Kennan's findings for a fixture, judged under Bach practice."""
    F = norm(found)
    n = beats_of(tool, fx)
    crossed = {}
    for rule, sev, at, voices, _ in F:
        if rule in ("TN.CROSSING", "T3.CROSSING"):
            crossed.setdefault(voices, set()).add(at)
    out = []
    for rule, sev, at, voices, detail in F:
        new = SEVERITY.get(rule, sev)
        if tool == "t3" and rule in LINES_3V and voices in ("middle", "lower", "upper"):
            new = LINES_3V[rule]
        if rule in ("TN.CROSSING", "T3.CROSSING"):
            beats = crossed[voices]
            new = CROSSING["brief"] if (at - 1 not in beats and at + 1 not in beats) else CROSSING["long"]
        if rule == "TN.LT.RESOLUTION" and at != n - 1 and not lt_in_lower(tool, fx, at, detail):
            new = LT_FREE
        if new != "off":
            out.append((rule, new, at, voices, detail))
    return out


def bach_findings(tool, fx):
    return judge(tool, fx, run_kennan(tool, fx, bach=True))


def key_of(tool, f):
    return (f[0], f[1], f[2], f[3]) if tool == "t3" else (f[0], f[1], f[2])


def exp_key(tool, e):
    return (e["rule"], e["severity"], e.get("at", e.get("beat")), e.get("voices", "")) if tool == "t3" \
        else (e["rule"], e["severity"], e.get("beat", e.get("at")))


def load_fixture(entry, base_dir):
    """A fixture is written out in full, or taken from another fixture file by id."""
    if "from" not in entry:
        return entry
    path = os.path.join(base_dir, entry["from"])
    src = next(f for f in json.load(open(path))["fixtures"] if f["id"] == entry["fixture"])
    fx = dict(src)
    fx.update({k: v for k, v in entry.items() if k not in ("from", "fixture")})
    return fx


def run_fixtures(path):
    data = json.load(open(path))
    base = os.path.dirname(os.path.abspath(path))
    failures = 0
    for entry in data["fixtures"]:
        fx = load_fixture(entry, base)
        tool = fx["tool"]
        ok = True
        msgs = []
        # Kennan first, when the fixture states it: the comparison is the point
        if "expectKennan" in fx:
            got = {key_of(tool, f) for f in norm(run_kennan(tool, fx))}
            exp = {exp_key(tool, e) for e in fx["expectKennan"]}
            if got != exp:
                ok = False
                msgs += [f"    kennan unexpected: {g}" for g in sorted(got - exp)]
                msgs += [f"    kennan missing:    {e}" for e in sorted(exp - got)]
        got = {key_of(tool, f) for f in bach_findings(tool, fx)}
        exp = {exp_key(tool, e) for e in fx["expect"]}
        if got != exp:
            ok = False
            msgs += [f"    unexpected: {g}" for g in sorted(got - exp)]
            msgs += [f"    missing:    {e}" for e in sorted(exp - got)]
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        for m in msgs:
            print(m)
        failures += not ok
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


SWEEP = {
    "tn": "tonal-first.json",
    "tn2": "tonal-florid.json",
    "tn4": "tonal-fourth.json",
    "tnd": "tonal-divided.json",
    "t3": "three-voice-first.json",
}


def sweep(fixtures_dir):
    """Every Kennan fixture of every stage: the findings Bach practice judges differently."""
    total = changed = 0
    for tool, name in SWEEP.items():
        for fx in json.load(open(os.path.join(fixtures_dir, name)))["fixtures"]:
            if tool == "t3" and fx.get("profile") != "kennan-tonal-1to1":
                continue
            total += 1
            k = sorted(key_of(tool, f) for f in norm(run_kennan(tool, fx)))
            b = sorted(key_of(tool, f) for f in bach_findings(tool, fx))
            if k != b:
                changed += 1
                print(f"{name} {fx['id']}")
                for x in sorted(set(k) - set(b)):
                    print("    kennan only:", x)
                for x in sorted(set(b) - set(k)):
                    print("    bach only:  ", x)
    print(f"\n{changed} of {total} Kennan fixtures are judged differently under Bach practice")


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    if len(sys.argv) > 1 and sys.argv[1] == "--sweep":
        sweep(os.path.join(here, "..", "fixtures"))
        sys.exit(0)
    sys.exit(1 if run_fixtures(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, "..", "fixtures", "bach-practice.json")) else 0)
