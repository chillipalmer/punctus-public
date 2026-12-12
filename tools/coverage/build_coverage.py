"""Build the source coverage report from the item lists, and check every link.

    python3 tools/coverage/build_coverage.py          # check, then write docs/coverage/*.md and *.json
    python3 tools/coverage/build_coverage.py --check  # check only; exit 1 if anything is wrong or stale

Checks: ids unique and well formed; status and kind from the allowed sets; every prerequisite is
an item; every rule ID occurs in src/; every lesson id is a lesson in src/learn; every doc and
fixture path exists; every question id is in docs/open-questions.md.
"""

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from kennan_items import ITEMS as KENNAN, PACKAGES as KENNAN_PACKAGES  # noqa: E402
from fux_items import ITEMS as FUX, PACKAGES as FUX_PACKAGES  # noqa: E402

SOURCES = {
    "kennan": dict(
        items=KENNAN,
        packages=KENNAN_PACKAGES,
        title="Kennan, Counterpoint (4th ed., 1999) and Counterpoint Workbook",
        chapters={
            1: "Introduction", 2: "The single melodic line", 3: "Principles of two-voice counterpoint",
            4: "Two-voice exercises, 1:1, 2:1", 5: "Chromaticism (two voices)", 6: "Two-voice exercises (concluded)",
            7: "Short two-voice pieces", 8: "Canon", 9: "Invertible counterpoint", 10: "The two-part invention",
            11: "Three-voice counterpoint", 12: "Short three-voice pieces", 13: "Imitation in three voices",
            14: "The three-part invention; the trio sonata", 15: "Fugue", 16: "Fugue (continued)",
            17: "Fugue (concluded)", 18: "Forms based on the chorale", 19: "Contrapuntal variation forms",
        },
    ),
    "fux": dict(
        items=FUX,
        packages=FUX_PACKAGES,
        title="Fux, Gradus ad Parnassum (Vienna, 1725)",
        chapters={
            0: "Book I (theory)", 1: "Exercise I: two voices", 2: "Exercise II: three voices",
            3: "Exercise III: four voices", 4: "Exercise IV: imitation",
            5: "Exercise V: fugue, double counterpoint, modes, style",
        },
    ),
}

STATUSES = ["full", "partial", "missing", "unsuitable"]
KINDS = {"concept", "rule", "technique", "exercise", "analysis", "assignment", "self-test", "background"}
ID_RE = re.compile(r"^(KEN\.\d\d\.(\d\d|A\d*|ST)|KWB\.\d{3}[A-Z]?|FUX\.\d\.\d\d)$")


def src_text() -> str:
    parts = [p.read_text(encoding="utf-8") for p in (ROOT / "src").rglob("*.ts")]
    parts += [p.read_text(encoding="utf-8") for p in (ROOT / "src").rglob("*.tsx")]
    return "\n".join(parts)


def lesson_ids() -> set:
    ids = set()
    for p in (ROOT / "src" / "learn").glob("*.ts"):
        ids |= set(re.findall(r'^\s+id: "(\d+\.\d+)",', p.read_text(encoding="utf-8"), re.M))
    return ids


def check(items) -> list:
    errs = []
    code = src_text()
    lessons = lesson_ids()
    questions = set(re.findall(r"\bQ\d+\b", (ROOT / "docs" / "open-questions.md").read_text(encoding="utf-8")))
    ids = [i["id"] for i in items]
    for d, n in Counter(ids).items():
        if n > 1:
            errs.append(f"duplicate id {d}")
    known = set(ids)
    for it in items:
        i = it["id"]
        if not ID_RE.match(i):
            errs.append(f"{i}: malformed id")
        if it.get("status") not in STATUSES:
            errs.append(f"{i}: status {it.get('status')!r}")
        if it.get("kind") not in KINDS:
            errs.append(f"{i}: kind {it.get('kind')!r}")
        for p in it.get("pre", []):
            if p not in known:
                errs.append(f"{i}: unknown prerequisite {p}")
        for r in it.get("rules", []):
            if f'"{r}' not in code and f"'{r}" not in code:
                errs.append(f"{i}: rule {r} not found in src/")
        for l in it.get("lessons", []):
            if l not in lessons:
                errs.append(f"{i}: lesson {l} not found")
        for f in it.get("docs", []) + it.get("fixtures", []):
            if not (ROOT / f).exists():
                errs.append(f"{i}: missing file {f}")
        for q in it.get("q", []):
            if q not in questions:
                errs.append(f"{i}: question {q} not in open-questions.md")
    return errs


def assign(items, packages) -> list:
    """Give each item its package: an exact id wins over a prefix, a longer prefix over a shorter."""
    errs = []
    for it in items:
        best = None
        for pkg, pats in packages.items():
            for pat in pats:
                if pat == it["id"]:
                    score = 1000
                elif pat.startswith("*") and it["id"].endswith(pat[1:]):
                    score = 500
                elif pat.endswith("*") and it["id"].startswith(pat[:-1]):
                    score = len(pat)
                else:
                    continue
                if best is None or score > best[0]:
                    best = (score, pkg)
        it["package"] = best[1] if best else ""
        if it["status"] in ("partial", "missing") and not best:
            errs.append(f"{it['id']}: {it['status']} but in no work package")
    return errs


def cell(s) -> str:
    return str(s).replace("|", "\\|").replace("\n", " ")


def render(name: str, spec: dict) -> str:
    items = spec["items"]
    out = [f"# Source coverage: {spec['title']}", ""]
    out.append(f"Generated by `tools/coverage/build_coverage.py` from `tools/coverage/{name}_items.py`. Do not edit by hand.")
    out.append("Status is the implementation status; independent musical review is recorded separately and is pending for every item.")
    out.append("")
    # tallies
    def tally(sub):
        c = Counter(i["status"] for i in sub)
        return c, len(sub)
    out.append("## Tallies")
    out.append("")
    out.append("Denominator = every item listed below. Items are counted, not weighted: a rule group and a whole fugue chapter section each count one, so these figures show breadth, not effort.")
    out.append("")
    out.append("| Part | Items | Full | Partial | Missing | Unsuitable |")
    out.append("|---|---|---|---|---|---|")
    wb = [i for i in items if i["id"].startswith("KWB")]
    text = [i for i in items if not i["id"].startswith("KWB")]
    parts = (("Text", text), ("Workbook", wb), ("All", items)) if wb else (("All", items),)
    for label, sub in parts:
        c, n = tally(sub)
        out.append(f"| {label} | {n} | " + " | ".join(str(c[s]) for s in STATUSES) + " |")
    out.append("")
    out.append("| Chapter | Items | Full | Partial | Missing | Unsuitable |")
    out.append("|---|---|---|---|---|---|")
    by_ch = defaultdict(list)
    for i in items:
        by_ch[i["ch"]].append(i)
    for ch in sorted(by_ch):
        c, n = tally(by_ch[ch])
        out.append(f"| {ch}. {spec['chapters'].get(ch, '')} | {n} | " + " | ".join(str(c[s]) for s in STATUSES) + " |")
    out.append("")
    # matrix
    for label, sub in (("Text", text), ("Workbook", wb)):
        if not sub:
            continue
        out.append(f"## {label}")
        out.append("")
        out.append("| ID | Pages | Ex. | Item | Kind | Status | Lessons | Rules / docs | Exercise and answers | Gaps and questions | Needs | Package |")
        out.append("|---|---|---|---|---|---|---|---|---|---|---|---|")
        for i in sub:
            rules = ", ".join(f"`{r}`" for r in i.get("rules", []))
            docs = ", ".join(f"[{Path(d).name}](../{Path(d).name})" if d.startswith("docs/") else f"`{d}`" for d in i.get("docs", []) + i.get("fixtures", []))
            ex = "; ".join(x for x in (i.get("exercise", ""), i.get("answers", "")) if x)
            gq = i.get("gap", "")
            if i.get("q"):
                gq += (" " if gq else "") + "(" + ", ".join(i["q"]) + ")"
            out.append(
                f"| {i['id']} | {i['pp']} | {i.get('ex', '')} | {cell(i['title'])} | {i['kind']} | **{i['status']}** | "
                f"{', '.join(i.get('lessons', []))} | {cell('; '.join(x for x in (rules, docs) if x))} | {cell(ex)} | {cell(gq)} | {', '.join(i.get('pre', []))} | {i.get('package', '')} |"
            )
        out.append("")
    return "\n".join(out) + "\n"


def main() -> int:
    only_check = "--check" in sys.argv
    bad = False
    for name, spec in SOURCES.items():
        errs = assign(spec["items"], spec["packages"]) + check(spec["items"])
        for e in errs:
            print(f"{name}: {e}")
        bad |= bool(errs)
        md = render(name, spec)
        js = json.dumps(spec["items"], indent=1, ensure_ascii=False) + "\n"
        md_path = ROOT / "docs" / "coverage" / f"{name}.md"
        js_path = ROOT / "docs" / "coverage" / f"{name}.json"
        if only_check:
            for p, body in ((md_path, md), (js_path, js)):
                if not p.exists() or p.read_text(encoding="utf-8") != body:
                    print(f"{p.relative_to(ROOT)} is stale: run tools/coverage/build_coverage.py")
                    bad = True
        elif not errs:
            md_path.write_text(md, encoding="utf-8")
            js_path.write_text(js, encoding="utf-8")
            c = Counter(i["status"] for i in spec["items"])
            print(f"{name}: {len(spec['items'])} items, " + ", ".join(f"{s} {c[s]}" for s in STATUSES))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
