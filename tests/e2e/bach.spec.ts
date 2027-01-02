// Bach practice (docs/rulebook-bach-practice.md): Kennan's tonal exercises, judged with the
// settings Bach's own counterpoint relaxes. A repeated note is an error under Kennan's profile
// and only a suggestion here.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function choose(page: Page, name: RegExp) {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name }).check();
  await page.keyboard.press("Escape");
  await ready(page);
}

const repeat = (page: Page) => page.locator('[data-testid=feedback] [data-rule="TN.MEL.REPEAT"]');

test("Bach practice offers the tonal exercises and points out a repeat only as a suggestion", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  await choose(page, /Bach practice/);
  await expect(page.getByTestId("exercise-heading")).toContainText("Note against note");
  await expect(page.getByTestId("exercise-heading")).toContainText("C major, 4/4");
  // K1's model below, with its fourth note repeated
  await enter(page, "E3 F3 C3 C3 F3 A3 E3 G3 C3");
  await expect(repeat(page).first()).toHaveAttribute("data-severity", "suggestion");

  // the same line under Kennan's profile: an error
  await choose(page, /Tonal/);
  await expect(repeat(page).first()).toHaveAttribute("data-severity", "error");
});

test("Bach practice offers its own key plans, and Kennan's rules do not", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await choose(page, /Bach practice/);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-km1"]') });
  await cantus.selectOption("kennan-km9");
  await ready(page);
  await expect(cantus).toHaveValue("kennan-km9");

  // Kennan's rules do not offer this cantus: one of his exercises opens instead
  await choose(page, /Tonal/);
  await expect(cantus).toHaveValue("kennan-k1");
  await expect(page.locator('option[value="kennan-km9"]')).toHaveCount(0);
});
