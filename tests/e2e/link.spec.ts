// Exercises that link the species (docs/linking-species.md): elaborating Fux's first-species
// frame into second species, and reducing one of his second-species figures to its frame.
import { expect, test } from "@playwright/test";
import { enter, ready, chooseSpecies, speciesInput } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("Fux's Fig.5 elaborated into second species, keeping the frame", async ({ page }) => {
  await page.getByLabel("Elaborate a frame").check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Elaborate a frame");
  await expect(page.getByTestId("exercise-heading")).toContainText("From first species");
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

test("step by step: a finished first species is elaborated in turn, keeping its frame", async ({
  page,
}) => {
  // Fux's Fig.5 as the student's own first species above his D cantus
  await expect(page.getByTestId("exercise-heading")).toContainText("First species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Note against note");
  await expect(page.getByTestId("chain")).toHaveCount(0);
  await enter(page, "A4 A4 G4 A4 B4 C5 C5 B4 D5 C#5 D5");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  const chain = page.getByTestId("chain");
  await expect(chain).toContainText("1. First species ✓");
  await chain.getByTestId("chain-next").click();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Elaborate a frame");
  await expect(page.getByTestId("exercise-heading")).toContainText("From first species");
  await expect(page.getByLabel("Elaborate a frame")).toBeChecked();
  await expect(speciesInput(page)).toHaveValue("2");
  await expect(chain.getByTestId("chain-step-1")).toContainText("✓");
  await expect(chain.getByTestId("chain-step-2")).toHaveAttribute("aria-current", "step");
  await expect(page.getByTestId("reference-score")).toBeVisible();
  // the same second halves as Fig.5 elaborated above
  await enter(page, "A4 B4 _ C5 _ E4 _ D5 _ G4 _ D5 _ A4 _ C5 _ A4 B4 C#5 _");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await chain.getByTestId("chain-next").click();
  await ready(page);
  await expect(speciesInput(page)).toHaveValue("3");
  await expect(chain.getByTestId("chain-step-2")).toContainText("✓");
  // the finished second step is shown under the frame
  await expect(page.getByTestId("previous-step")).toBeVisible();
  await expect(page.getByText("your second species on this frame (step 2)")).toBeVisible();
  // and the first step can be opened again
  await chain.getByTestId("chain-step-1").click();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("First species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Note against note");
});

test("a florid line Punctus writes is reduced to its frame", async ({ page }) => {
  await page.getByLabel("Reduce to the frame").check();
  await ready(page);
  await page.getByTestId("passage-origin").selectOption("punctus");
  await chooseSpecies(page, 4);
  // the solver writes the line first
  await expect(page.locator(".link-reference")).toContainText(
    "a fourth-species line Punctus wrote",
    { timeout: 30_000 },
  );
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Reduce to the frame");
  await expect(page.getByTestId("exercise-heading")).toContainText("A florid passage");
  await expect(page.getByTestId("reference-score")).toBeVisible();
  await page.getByTestId("view-reduction").click();
  await expect(page.getByTestId("reduction")).toContainText("Bar 1:");
});
