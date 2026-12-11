// Chromatic exercises (rulebook-tonal-chromatic.md): under the Tonal profile the picker offers the
// chromatic cantus in their own group; applied chords appear under the staves with the figure
// before the slash, a cross relation is judged, and lesson 10.4 shows them read-only.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function openKC1(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-kc1"]') });
  await expect(cantus.locator('optgroup[label="Chromatic (Kennan ch. 5)"] option')).toHaveCount(3);
  await cantus.selectOption("kennan-kc1");
  await ready(page);
}

test("a chromatic exercise reads applied chords under the staves", async ({ page }) => {
  await openKC1(page);
  // KC1's model below (fixtures/tonal-chromatic.json C1-KC1-MODEL)
  await enter(page, "E3 F3 E3 F3 G3 A3 F3 G3 C3");
  await expect(page.getByTestId("numeral")).toHaveText([
    "I6",
    "IV",
    "V65/IV",
    "IV",
    "V",
    "V/ii",
    "ii6",
    "V",
    "I",
  ]);
  await expect(page.locator(".finding.error")).toHaveCount(0);
  // Punctus's kept answer is offered
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
});

test("a chromatic exercise judges a cross relation", async ({ page }) => {
  await openKC1(page);
  // B3 under A4, then the cantus's B flat: B natural and B flat in different voices
  await enter(page, "E3 B3 E3 F3 G3 A3 F3 G3 C3");
  await expect(page.locator('[data-finding^="TN.CROSS_RELATION"]').first()).toBeVisible();
});

test("lesson 10.4 shows applied chords under its examples", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "10.4 Chromatic notes: applied chords" }).click();
  const model = page.getByTestId("ex-10.4-model");
  await expect(model.getByTestId("numeral")).toHaveCount(9);
  await expect(model.getByTestId("numeral").nth(2)).toHaveText("V65/IV");
});
