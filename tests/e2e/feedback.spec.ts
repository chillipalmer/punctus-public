import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

interface Fx {
  id: string;
  cf: string;
  cpt: string;
  cfPosition: string;
  expect: { rule: string; severity: string; bar: number }[];
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/first-species.json", "utf8")) as { fixtures: Fx[] }
).fixtures;
const fixture = (id: string): Fx => {
  const f = fixtures.find((x) => x.id === id);
  if (!f) throw new Error(`no fixture ${id}`);
  return f;
};

/** Every finding the page reports, listed or as a note, as "rule|severity|first bar". */
async function reported(page: Page) {
  return page.locator("[data-testid=feedback] [data-finding]").evaluateAll((els) =>
    els
      .map((el) => {
        const id = (el as HTMLElement).dataset.finding ?? "";
        const bar = /@(\d+)-/.exec(id)?.[1];
        const sev = (el as HTMLElement).dataset.severity ?? "info";
        return `${(el as HTMLElement).dataset.rule}|${sev}|${bar}`;
      })
      .sort(),
  );
}

const expected = (f: Fx) => f.expect.map((e) => `${e.rule}|${e.severity}|${e.bar}`).sort();

async function openCf1(page: Page, f: Fx) {
  await page.selectOption("select", "cf1");
  await page
    .getByLabel(f.cfPosition === "lower" ? "Counterpoint above" : "Counterpoint below")
    .check();
  await ready(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("AC1: a submitted traditional exercise reports the fixture's violations", async ({ page }) => {
  const f = fixture("O6-ERR-CLOSE-FIFTH");
  await openCf1(page, f);
  await page.getByLabel("Traditional (feedback on submit)", { exact: true }).check();
  await enter(page, f.cpt);
  // nothing is shown until the exercise is submitted
  await expect(page.getByTestId("feedback")).toContainText("feedback appears when you submit");
  await expect(page.locator("[data-marker]")).toHaveCount(0);

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByTestId("feedback-headline")).toHaveText("3 errors, 1 suggestion");
  expect(await reported(page)).toEqual(expected(f));
  await expect(page.locator("[data-marker]")).toHaveCount(4);

  // a change after submitting withdraws the old result
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByTestId("feedback")).toContainText("Submit again");
  await expect(page.locator("[data-marker]")).toHaveCount(0);
});

test("AC2: C4–D4 against G4–A4 highlights the parallel fifths and explains them", async ({
  page,
}) => {
  await page.selectOption("select", "cherubini-c"); // C4 D4 … with the counterpoint above
  await ready(page);
  await enter(page, "G4 A4");
  const item = page.locator('[data-finding="CP1.PERFECT.SIMILAR@1-2"]');
  await expect(item).toContainText("Parallel or direct perfect consonance");
  await expect(item).toContainText("from a perfect fifth to a perfect fifth");
  // the four notes are ringed, with a marker in the lane under the staves
  for (const id of ["cpt1", "cpt2", "cf1", "cf2"])
    await expect(page.locator(`[data-ring=${id}]`)).toHaveAttribute("data-severity", "error");

  // score → list: picking the marker opens the explanation and its sources
  const marker = page.locator('[data-marker="CP1.PERFECT.SIMILAR@1-2"] .marker-hit');
  await marker.scrollIntoViewIfNeeded();
  const box = await marker.boundingBox();
  if (!box) throw new Error("no marker");
  await page.mouse.click(box.x + 4, box.y + box.height / 2);
  await expect(item.locator(".finding-head")).toHaveAttribute("aria-expanded", "true");
  await expect(item).toContainText("Fux, Gradus ad Parnassum (1725) p.42");
  await expect(page.locator(".focus-band")).toHaveCount(2);

  // list → score: picking the entry again closes it and removes the highlight
  await item.locator(".finding-head").click();
  await expect(page.locator(".focus-band")).toHaveCount(0);
  await item.locator(".finding-head").click();
  await expect(page.locator(".focus-band")).toHaveCount(2);
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 9");
});

test("AC9: valid but repetitive writing gets a suggestion and is still correct", async ({
  page,
}) => {
  const f = fixture("O3-ABOVE-VALID-BUT-PARALLEL");
  await openCf1(page, f);
  await enter(page, f.cpt);
  await expect(page.getByTestId("feedback-headline")).toHaveText(
    "Correct: no errors. See the remarks below.",
  );
  await expect(page.locator('.finding[data-severity="suggestion"]')).toHaveCount(1);
  await expect(page.locator(".finding.sev-error, .finding.sev-warning")).toHaveCount(0);
  expect(await reported(page)).toEqual(expected(f));
});

test("AC10: a half-filled exercise shows local errors and defers the rest", async ({ page }) => {
  const f = fixture("O8-INCOMPLETE-LOCAL-ERROR");
  await openCf1(page, f);
  await enter(page, f.cpt);
  expect(await reported(page)).toEqual(expected(f));
  await expect(page.getByTestId("feedback-headline")).toHaveText(
    "1 error so far. 8 bars are still empty.",
  );
  const later = page.getByTestId("pending");
  await expect(later).toContainText("The closing interval once the last bar is filled.");
  await expect(later).toContainText("The cadence once the last two bars are filled.");
  await expect(later).toContainText("once the whole counterpoint is written");
});

test("interval and motion overlays can be switched on", async ({ page }) => {
  await page.selectOption("select", "cherubini-c");
  await ready(page);
  await enter(page, "G4 A4 B4");
  await expect(page.locator(".figure")).toHaveCount(0);
  await page.getByLabel("Intervals", { exact: true }).check();
  await expect(page.locator(".figure")).toHaveText(["5", "5", "4"]);
  await page.getByLabel("Motion", { exact: true }).check();
  await expect(page.locator(".figure")).toHaveText(["5", "par", "5", "sim", "4"]);
});
