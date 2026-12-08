// Exercises that link the species (docs/linking-species.md): elaborating Fux's first-species
// frame into second species, and reducing one of his second-species figures to its frame.
import { expect, test } from "@playwright/test";
import { enter, ready } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("Fux's Fig.5 elaborated into second species, keeping the frame", async ({ page }) => {
  await page.getByLabel("Elaborate a frame").check();
  await ready(page);
  await expect(
    page.getByText("Linking the species: elaborate a first-species frame."),
  ).toBeVisible();
  await expect(page.getByTestId("reference-score")).toBeVisible();
  // the frame repeats its first note, so the exercise begins on the downbeat
  await expect(page.getByTestId("generated-note")).toContainText("begins on the downbeat");
  // a locked frame note cannot be changed
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("G");
  await expect(page.getByTestId("status")).toContainText("This note of the frame is given");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  // second halves only ("_" skips each locked downbeat); the penultimate bar is free
  await enter(page, "A4 B4 _ C5 _ E4 _ D5 _ G4 _ D5 _ A4 _ C5 _ A4 B4 C#5 _");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
});

test("Fux's Fig.33 reduced to its frame, with a dissonance caught on the way", async ({ page }) => {
  await page.getByLabel("Reduce to the frame").check();
  await ready(page);
  await expect(page.getByTestId("figure")).toHaveValue("X-FUX-FIG33");
  await enter(page, "A4 B4");
  await expect(page.locator(".feedback")).toContainText(
    "Bar 2: B4 is a dissonance against the cantus",
  );
  // back to bar 1, and the whole frame
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await enter(page, "A4 A4 C5 A4 B4 D5 C5 E5 D5 C#5 D5");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  // the answer can be shown at any time
  await page.getByTestId("view-reduction").click();
  await expect(page.getByTestId("showing-reference")).toContainText("the frame Punctus reads");
  await expect(page.getByTestId("reduction")).toContainText("Bar 10: C♯5, the note the cadence");
});
