/**
 * Margin notes for a lesson's prose (docs/interface-design.md, "Margin notes"). Nothing here is
 * written by hand: a paragraph's defined terms (`**term**`) become its gloss in the left margin,
 * and a parenthesis that holds only a reference ("(Fux/Mann p.41)", "(S&S pp.84–85; Cherubini
 * p.18)") moves to the right margin beside its line. A parenthesis that says anything else stays
 * in the text. So does a bare "(p.42)": its source is the one named in the sentence ("Jeppesen
 * allows it (p.114)"), which need not be the previous reference, so in the margin it would read
 * as the wrong book.
 */

/** One reference: a source name, then pages, figures or Mann's notes. */
const ATOM = String.raw`(?:(?:pp?|Figs?|n)\.\s?\d+(?:–\d+)?|(?:Mann's )?note(?: \d+)?)`;
const REF = String.raw`(?:[A-Z][\w&/]*(?: \d+c?)? )?${ATOM}(?:,? ${ATOM}|, \d+)*`;
const ONLY_REFS = new RegExp(String.raw`^${REF}(?:; ${REF})*$`);

export type Run =
  | { kind: "text"; text: string }
  | { kind: "term"; text: string }
  /**
   * `lead` is the space before the parenthesis, kept so the text reads the same inline;
   * `margin` is false for a reference that stays in the text (see movesToMargin).
   */
  | { kind: "ref"; text: string; lead: string; margin: boolean };

/** True when a parenthesis's content is references and nothing else. */
export function isReference(inner: string): boolean {
  return ONLY_REFS.test(inner);
}

/** True when a parenthesis goes to the margin: references that begin with their source's name. */
export function movesToMargin(inner: string): boolean {
  return isReference(inner) && /^[A-Z]/.test(inner);
}

/** A paragraph as runs of text, defined terms and references. */
export function parseParagraph(text: string): Run[] {
  const runs: Run[] = [];
  const push = (r: Run) => {
    const last = runs[runs.length - 1];
    if (r.kind === "text" && last?.kind === "text") last.text += r.text;
    else if (r.kind !== "text" || r.text) runs.push(r);
  };
  for (const part of text.split(/(\*\*[^*]+\*\*)/)) {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      push({ kind: "term", text: part.slice(2, -2) });
      continue;
    }
    let at = 0;
    for (const m of part.matchAll(/(\s?)\(([^()]*)\)/g)) {
      const inner = m[2] ?? "";
      if (!isReference(inner)) continue;
      push({ kind: "text", text: part.slice(at, m.index) });
      push({ kind: "ref", text: inner, lead: m[1] ?? "", margin: movesToMargin(inner) });
      at = m.index + m[0].length;
    }
    push({ kind: "text", text: part.slice(at) });
  }
  return runs;
}

/** The terms a paragraph defines, in order and without repeats: its gloss. */
export function glossOf(runs: readonly Run[]): string[] {
  return [...new Set(runs.flatMap((r) => (r.kind === "term" ? [r.text] : [])))];
}
