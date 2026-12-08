// Third species in the editor: quarter notes, the opening rest, live feedback from the 4:1 rules.
import { expect, test } from "@playwright/test";
import { enter, ready, chooseSpecies } from "./support";

// O3-01 (fixtures/third-species.json): clean above CF1 in the strict profile
const O3_01 =
  "A4 B4 C5 D5 C5 A4 B4 C5 D5 E5 D5 E5 F5 G5 E5 D5 C5 D5 E5 F5 E5 C5 D5 E5 D5 E5 B4 C5 B4 C5 D5 E5 D5 B4 C#5 D5";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.selectOption("select", "cf1");
  await chooseSpecies(page, 3);
  await ready(page);
});

test("a correct 4:1 counterpoint above CF1 is accepted", async ({ page }) => {
  await expect(page.getByTestId("exercise-heading")).toContainText("Third species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Four notes against one");
  // the selection starts on the second quarter of bar 1, after the opening rest
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 10, second quarter");
  await enter(page, O3_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  // the rest, 36 counterpoint notes and 10 cantus notes
  await expect(page.locator(".score-canvas svg .vf-stavenote")).toHaveCount(47);
});

test("a skipped dissonance on a weak quarter is reported by bar and quarter", async ({ page }) => {
  // bar 2 over F4: D5 then G5 (a ninth, reached by a skip)
  await enter(page, "A4 B4 C5 D5 G5");
  await expect(page.locator(".feedback")).toContainText(
    "G5 (bar 2, second quarter): a major ninth (compound second) is a dissonance reached by a skip.",
  );
});

test("R grows the opening rest from the first quarter, and only there", async ({ page }) => {
  const score = page.getByTestId("score");
  await score.focus();
  // the second quarter can become a rest after the first
  await page.keyboard.press("R");
  await expect(page.getByTestId("status")).toContainText(
    "Bar 1 of 10, second quarter, counterpoint: rest",
  );
  // the rule reports a rest longer than the strict profile's one quarter
  await expect(page.locator(".feedback")).toContainText("the opening rest is too long");
  await page.keyboard.press("R");
  await expect(page.getByTestId("status")).toContainText("second quarter, counterpoint: empty");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("R");
  await expect(page.getByTestId("status")).toContainText(
    "Only the opening quarters of the first bar can be rests",
  );
});

test("other 4:1 solutions are found and shown", async ({ page }) => {
  await enter(page, O3_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await page.getByTestId("ask-solutions").click();
  const list = page.getByTestId("view-solution");
  await expect(list.first()).toBeVisible({ timeout: 60_000 });
  await list.first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  await expect(page.getByTestId("score-text")).toContainText("Counterpoint: rest,");
});
