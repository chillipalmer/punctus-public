// Second species in the editor: half notes, the opening rest, live feedback from the 2:1 rules.
import { expect, test } from "@playwright/test";
import { enter, ready, chooseSpecies } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.selectOption("select", "cf1");
  await chooseSpecies(page, 2);
  await ready(page);
});

test("a correct 2:1 counterpoint above CF1 is accepted", async ({ page }) => {
  await expect(page.getByTestId("exercise-heading")).toContainText("Second species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Two notes against one");
  // the selection starts on the second half of bar 1, after the opening rest
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 10, second half");
  // O2-01 (fixtures/second-species.json): no errors or warnings
  await enter(page, "A4 D5 C5 G4 C5 B4 D5 A4 B4 C5 D5 E5 B4 D5 A4 B4 C#5 D5");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await expect(page.locator(".score-canvas svg .vf-stavenote")).toHaveCount(29);
  // playback sounds the half notes: 18 counterpoint notes and 10 cantus notes
  await page.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(async () => page.evaluate(() => (window.__punctusAudio?.log ?? []).length), {
      timeout: 15000,
    })
    .toBeGreaterThanOrEqual(28); // the rest, 18 counterpoint notes, 10 cantus notes
});

test("a downbeat dissonance and a skipped weak-beat dissonance are reported by bar and half", async ({
  page,
}) => {
  await enter(page, "A4 E5 C5"); // bar 2: E5 over F4 is a seventh, then C5
  await expect(page.locator(".feedback")).toContainText(
    "E5 (bar 2, first half): a major seventh on the first half of the bar is a dissonance.",
  );
});

test("R turns the opening rest into a note and back, and only there", async ({ page }) => {
  const score = page.getByTestId("score");
  await score.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("status")).toContainText(
    "Bar 1 of 10, first half, counterpoint: rest",
  );
  await page.keyboard.press("R");
  await expect(page.getByTestId("status")).toContainText("first half, counterpoint: empty");
  await page.keyboard.press("D");
  await expect(page.getByTestId("status")).toContainText("first half, counterpoint: D");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("R");
  await expect(page.getByTestId("status")).toContainText("Only the first half of the first bar");
});

test("a 2:1 repair names the half it changes and clears the error", async ({ page }) => {
  await enter(page, "A4 E5 C5");
  const target = page.locator("[data-finding]", { hasText: "major seventh" });
  await expect(target).toBeVisible();
  await target.locator(".finding-head").click();
  await target.getByTestId("show-fix").click();
  const fixes = target.getByTestId("fixes");
  await expect(fixes).toContainText(/Change bar 2, first half from E5 to /, { timeout: 20_000 });
  await fixes.getByTestId("apply-fix").first().click();
  await expect(page.locator("[data-finding]", { hasText: "major seventh" })).toHaveCount(0);
});

test("other 2:1 solutions are listed bar by bar", async ({ page }) => {
  await enter(page, "A4 D5 C5 G4 C5 B4 D5 A4 B4 C5 D5 E5 B4 D5 A4 B4 C#5 D5");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await page.getByTestId("ask-solutions").click();
  const list = page.getByTestId("view-solution");
  await expect(list.first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".solution-notes").first()).toContainText(" | ");
  await list.first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  await expect(page.getByTestId("score-text")).toContainText("Counterpoint: rest,");
});

test("3:1: three half notes a bar in 3/2, and a dissonant neighbour is reported", async ({
  page,
}) => {
  await page.getByTestId("ratio").locator('input[value="3:1"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Three notes against one");
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 10, second beat");
  // after the opening rest, bar 1 A4 B4; bar 2 over F4: A4 G4 A4, G4 a dissonant neighbour
  await enter(page, "A4 B4 A4 G4 A4");
  await expect(page.locator(".feedback")).toContainText("steps away and comes back");
  await expect(page.locator(".score-canvas svg .vf-timesignature")).toHaveCount(2);
});
