// Kennan's harmonic rhythm and cadences (rulebook-tonal-harmonic-rhythm.md): under the Tonal
// profile the picker offers the two-phrase cantus with a breath mark where the first phrase ends,
// an interior cadence there is judged, and lesson 10.6 shows a held beat and a split one.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function openKP1(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-kp1"]') });
  await expect(cantus.locator('optgroup[label="Two phrases (Kennan ch. 3)"] option')).toHaveCount(
    3,
  );
  await cantus.selectOption("kennan-kp1");
  await ready(page);
}

test("a two-phrase cantus shows a breath mark and wants a cadence there", async ({ page }) => {
  await openKP1(page);
  await expect(page.locator(".breath-mark")).toHaveCount(1);
  // KP1's interior cadence V-I (fixtures/tonal-harmonic-rhythm.json HR1-CAD-KP1)
  await enter(page, "C4 A3 B3 G3 C4 A3 G3 B3 C4 A3 D4 G3 C4");
  await expect(page.locator(".finding.error")).toHaveCount(0);
  await expect(page.locator(".finding.warning")).toHaveCount(0);
});

test("no cadence where the first phrase ends is a warning", async ({ page }) => {
  await openKP1(page);
  // HR1-CAD-FAULT: V then I6 on beat 5
  await enter(page, "C4 A3 B3 G3 E3 A3 G3 B3 C4 A3 D4 G3 C4");
  await expect(
    page.getByRole("button", { name: /Warning Phrase ends without a cadence beat 5/ }),
  ).toBeVisible();
});

test("lesson 10.6 shows a chord over two beats and two chords in a beat", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "10.6 Harmonic rhythm and cadences" }).click();
  await expect(page.getByTestId("ex-10.6-held").getByTestId("numeral").nth(4)).toHaveText("(V)");
  await expect(page.getByTestId("ex-10.6-split").getByTestId("numeral").nth(6)).toHaveText("I64+V");
  await expect(page.getByTestId("ex-10.6-authentic").locator(".breath-mark")).toHaveCount(1);
});
