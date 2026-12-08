// Fifth species in the editor: note values from the keyboard, ties, eighths and dotted halves
// drawn, live feedback from the fifth-species rules, and other solutions with their own rhythm.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready, chooseSpecies } from "./support";

// O5-01 (fixtures/fifth-species.json): clean above CF1 in the strict profile.
const O5_01 =
  "r/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | ~/2 C5/2 | ~/4 B4/8 A4/8 B4/2 | D5/4 E5/4 F5/2 | ~/4 E5/4 C5/2 | E5/2 D5/2 | ~/4 C5/4 D5/2 | ~/4 C#5/8 B4/8 C#5/2 | D5/1";
const KEY: Record<string, string> = { "1": "1", "2.": ".", "2": "2", "4": "4", "8": "8" };

/** Enters a florid line from bar 1, as a student would: the value first, then the note. */
async function enter5(page: Page, line: string) {
  await page.getByTestId("score").focus();
  for (const t of line.split(/\s+/).filter((x) => x !== "|")) {
    const [x = "", d = ""] = t.split("/");
    await page.keyboard.press(KEY[d] ?? "2");
    if (x === "~") {
      await page.keyboard.press("T");
      await page.keyboard.press("ArrowRight");
    } else if (x === "r") await page.keyboard.press("ArrowRight");
    else await enter(page, x);
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.selectOption("select", "cf1");
  await chooseSpecies(page, 5);
  await ready(page);
});

test("a correct florid counterpoint above CF1 is accepted, with its ties drawn", async ({
  page,
}) => {
  await expect(page.getByTestId("exercise-heading")).toContainText("Fifth species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Florid counterpoint");
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 10, second half, half note");
  // the opening rest is already there: start on the second half
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowLeft");
  await enter5(page, O5_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await expect(page.locator(".score-canvas svg path.tie")).toHaveCount(6);
});

test("note values change from the keyboard, and a value that does not fit is refused", async ({
  page,
}) => {
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowRight"); // bar 2, first half
  await page.keyboard.press("4");
  await expect(page.getByTestId("status")).toContainText("Bar 2 of 10, first quarter, quarter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("8");
  await expect(page.getByTestId("status")).toContainText(
    "Bar 2 of 10, first eighth of the second quarter, eighth",
  );
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("status")).toContainText("Bar 2 of 10, second half");
  await page.keyboard.press("1");
  await expect(page.getByTestId("status")).toContainText("would cross the bar line");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(page.getByTestId("status")).toContainText("Bar 2 of 10, second half");
});

test("other florid solutions are found and shown", async ({ page }) => {
  await page.getByTestId("score").focus();
  await page.keyboard.press("ArrowLeft");
  await enter5(page, O5_01);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  await page.getByTestId("ask-solutions").click();
  const list = page.getByTestId("view-solution");
  await expect(list.first()).toBeVisible({ timeout: 90_000 });
  await list.first().click();
  await expect(page.getByTestId("showing-solution")).toContainText("Showing solution 1");
  await expect(page.locator(".score-canvas svg path.tie").first()).toBeVisible();
});
