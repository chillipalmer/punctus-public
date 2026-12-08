// Fourth species in the editor: ties over the bar line, suspensions, live feedback from the
// fourth-species rules.
import { expect, test } from "@playwright/test";
import { enter, ready, chooseSpecies } from "./support";

// O4-01 (fixtures/fourth-species.json): clean above CF1 in the strict profile. Only the second
// halves are typed ("_" skips each downbeat): the editor ties each one over as it is entered.
const O4_01 = "D5 _ A5 _ G5 _ D5 _ C5 _ F5 _ E5 _ D5 _ C#5 D5";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.selectOption("select", "cf1");
  await chooseSpecies(page, 4);
  await ready(page);
});

test("a correct syncopated counterpoint above CF1 is accepted, with its ties drawn", async ({
  page,
}) => {
  await expect(page.getByTestId("exercise-heading")).toContainText("Fourth species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Syncopation and suspensions");
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 10, second half");
  await enter(page, O4_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  // the rest, 18 half notes and the final whole note, and 10 cantus notes
  await expect(page.locator(".score-canvas svg .vf-stavenote")).toHaveCount(29);
  await expect(page.locator(".score-canvas svg path.tie")).toHaveCount(8);
  await expect(page.getByTestId("score-text")).toContainText("D 5, D 5 tied, A 5");
});

test("T breaks a tie into a struck dissonance, and restores it", async ({ page }) => {
  await enter(page, O4_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  // from the final back to the first half of bar 9, the suspended D5
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("status")).toContainText("Tied over from the note before");
  await page.keyboard.press("T");
  await expect(page.locator(".feedback")).toContainText(
    "D5 (bar 9, first half): a minor seventh struck on the downbeat.",
  );
  await expect(page.locator(".score-canvas svg path.tie")).toHaveCount(7);
  await page.keyboard.press("T");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
});

test("other syncopated solutions are found and shown", async ({ page }) => {
  await enter(page, O4_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await page.getByTestId("ask-solutions").click();
  const list = page.getByTestId("view-solution");
  await expect(list.first()).toBeVisible({ timeout: 60_000 });
  await list.first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  await expect(page.getByTestId("score-text")).toContainText("tied");
});
