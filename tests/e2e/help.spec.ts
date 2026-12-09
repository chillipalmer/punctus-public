// M6: repairs, hints, the dead-end warning and other solutions (mvp-plan §6, AC3 and AC4).
import { expect, test, type Page } from "@playwright/test";
import { enter, ready, chooseCounterpoint } from "./support";

const headline = (page: Page) => page.getByTestId("feedback-headline");

async function openCf1Above(page: Page) {
  await page.selectOption("select", "cf1");
  await chooseCounterpoint(page, "above");
  await ready(page);
}

const errorIds = (page: Page) =>
  page
    .locator('[data-testid=feedback] [data-severity="error"]')
    .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.finding ?? "").sort());

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("AC3: a repair is validated in context, applied as one step, and undone as one", async ({
  page,
}) => {
  await openCf1Above(page);
  // fixture O5: C natural in the penultimate bar instead of the raised leading tone
  await enter(page, "D5 A4 C5 B4 D5 C5 E5 D5 C5 D5");
  const target = page.locator('[data-finding="CP1.CAD.PENULT_INTERVAL@9-9"]');
  await expect(target).toBeVisible();
  const before = await errorIds(page);
  await target.locator(".finding-head").click();
  await target.getByTestId("show-fix").click();
  const fixes = target.getByTestId("fixes");
  await expect(fixes).toContainText("Change bar 9 from C5 to C♯5.");
  await fixes.getByTestId("apply-fix").first().click();

  await expect(target).toHaveCount(0);
  const after = await errorIds(page);
  for (const id of after) expect(before).toContain(id); // no new error
  await expect(headline(page)).toHaveText(/^Correct/);

  // one undo restores the student's note
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator('[data-finding="CP1.CAD.PENULT_INTERVAL@9-9"]')).toBeVisible();
});

test("the hint ladder goes from where to look to a validated repair", async ({ page }) => {
  await page.selectOption("select", "cherubini-c");
  await ready(page);
  await enter(page, "G4 A4"); // the Brief's parallel fifths
  await page.getByTestId("hint-button").click();
  const hint = page.getByTestId("hint");
  await expect(hint.locator("[data-level]")).toHaveCount(1);
  await expect(hint.locator('[data-level="1"]')).toHaveText("Look at bars 1–2.");
  for (let i = 2; i <= 5; i++) {
    await hint.getByTestId("hint-more").click();
    await expect(hint.locator("[data-level]")).toHaveCount(i);
  }
  await expect(hint.locator('[data-level="3"]')).toContainText("perfect fifth to a perfect fifth");
  await expect(hint.locator('[data-level="5"]')).toContainText(
    /^Change bar [12] from [A-G]♭?♯?\d to [A-G]♭?♯?\d\. This repair has been checked/,
  );
  await hint.getByTestId("apply-fix").click();
  await expect(page.locator('[data-finding^="CP1.PERFECT.SIMILAR"]')).toHaveCount(0);
});

test("a hint opens beside the bars it is about, and Esc closes it", async ({ page }) => {
  await page.selectOption("select", "cherubini-c");
  await ready(page);
  await enter(page, "G4 A4"); // parallel fifths in bars 1-2
  await page.getByTestId("hint-button").click();
  const pop = page.getByTestId("hint-popover");
  await expect(pop.getByTestId("hint")).toBeVisible();
  await expect(pop.getByRole("group", { name: "Hint about bars 1 to 2" })).toBeVisible();
  // the inspector holds no second copy
  await expect(page.locator(".inspector [data-testid=hint]")).toHaveCount(0);
  // the pointer sits under bars 1-2, between their left and right edges on screen
  const [caret, b1, b2] = await Promise.all([
    pop.locator(".hint-pop").evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.left + parseFloat(getComputedStyle(el).getPropertyValue("--caret"));
    }),
    page.locator("[data-ring]").first().boundingBox(),
    page.locator("[data-ring]").last().boundingBox(),
  ]);
  expect(caret).toBeGreaterThan((b1?.x ?? 0) - 30);
  expect(caret).toBeLessThan((b2?.x ?? 0) + (b2?.width ?? 0) + 30);
  // the bars are marked on the score too
  await expect(page.locator(".focus-band")).not.toHaveCount(0);

  await pop.getByTestId("hint-more").focus();
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
  await expect(page.getByTestId("hint-button")).toBeFocused();
});

test("a note that breaks no rule but leads nowhere gets a warning", async ({ page }) => {
  await openCf1Above(page);
  await enter(page, "A5 A4 B4 E5 A4 F4 Bb4 C5");
  const warning = page.getByTestId("dead-end");
  await expect(warning).toContainText("The notes up to bar 8 break no rule");
  // C♯5 can follow D5, so the warning goes
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowLeft"); // back to bar 8
  await page.keyboard.press("ArrowUp"); // C5 → D5
  await expect(warning).toHaveCount(0);
});

test("AC4: two different valid solutions are both accepted, and others can be shown", async ({
  page,
}) => {
  await openCf1Above(page);
  // two answers from the reference checker's search (fixtures/solver-solutions.json)
  await enter(page, "A4 A4 G4 B4 C5 C5 E5 D5 C#5 D5");
  await expect(headline(page)).toHaveText(/^Correct/);
  await page.getByTestId("score").focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft");
  await enter(page, "A4 D5 C5 Bb4 D5 C5 G5 D5 C#5 D5");
  await expect(headline(page)).toHaveText(/^Correct/);

  await page.getByTestId("ask-solutions").click();
  const list = page.getByTestId("view-solution");
  await expect(list).toHaveCount(5, { timeout: 20_000 });
  await list.first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  // read-only: typing does not change the student's version
  const text = await page.getByTestId("score-text").textContent();
  await page.getByTestId("score").focus();
  await page.keyboard.press("C");
  await page.getByTestId("back-to-mine").click();
  await expect(page.getByTestId("showing-solution")).toHaveCount(0);
  await expect(page.getByTestId("score-text")).toHaveText(text ?? "");
});

test("other solutions can be shown before the counterpoint is finished", async ({ page }) => {
  await openCf1Above(page);
  await enter(page, "A4 A4 G4");
  await expect(page.getByTestId("ask-solutions")).toBeEnabled();
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("view-solution").first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  await page.getByTestId("back-to-mine").click();
  await expect(page.getByTestId("score-text")).toContainText("A 4, A 4, G 4");
});
