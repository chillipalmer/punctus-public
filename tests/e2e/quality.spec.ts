// The "Musical shape" panel (docs/quality-analysis.md §4; Q66): shown once the line is finished
// and has no errors, and always beside Fux's own solution. Never an error.
import { expect, test } from "@playwright/test";
import { enter, ready } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("describes a finished, correct line and Fux's own solution", async ({ page }) => {
  await page.getByLabel("Counterpoint above").check();
  await page.selectOption("select", "fux-d");
  await page.getByTestId("species").selectOption("1");
  await ready(page);
  const panel = page.getByTestId("quality");
  await expect(panel.getByTestId("quality-waiting")).toContainText("finished and has no errors");

  // Fux's Fig.5, entered by the student: correct, and it reads well in every aspect
  await enter(page, "A4 A4 G4 A4 B4 C5 C5 B4 D5 C#5 D5");
  await expect(page.getByTestId("feedback-headline")).toContainText("Correct: no errors");
  await expect(panel.locator("[data-aspect]")).toHaveCount(5);
  await expect(panel.locator('[data-aspect][data-level="clear"]')).toHaveCount(5);
  await expect(panel.locator('[data-aspect="climax"]')).toContainText("Reads well");
  await panel.locator('[data-aspect="climax"] summary').click();
  await expect(panel.locator('[data-measure="Q.CLIMAX.PLACE"]')).toContainText("bar 9");
  await expect(panel.locator('[data-aspect="climax"]')).toContainText("Kennan p.5");
  // "Show on the score" shades the bar it talks about, and hides it again
  const show = panel.locator('[data-measure="Q.CLIMAX.PLACE"]').getByTestId("show-bars");
  await show.click();
  await expect(page.getByTestId("shape-band")).toHaveCount(1);
  await show.click();
  await expect(page.getByTestId("shape-band")).toHaveCount(0);
  await show.click();
  await expect(page.getByTestId("shape-band")).toHaveCount(1);
  // nothing in the panel is an error
  await expect(panel.locator(".sev-error, .finding")).toHaveCount(0);

  // a wrong last note (a sixth at the end): the panel waits again
  await page.getByTestId("score").focus();
  await page.keyboard.press("B");
  await expect(panel.getByTestId("quality-waiting")).toBeVisible();
  await expect(page.getByTestId("shape-band")).toHaveCount(0);

  // Fux's own solution is always described
  await page.getByTestId("model-solution").getByTestId("view-model").click();
  await expect(panel).toContainText("How Fux’s Fig.5 sounds");
  await expect(panel.locator("[data-aspect]")).toHaveCount(5);
});
