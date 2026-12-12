// The mixed-ratio florid stage (rulebook-tonal-mixed.md): under the Tonal profile, stage VI
// offers the metred cantus with a figure per beat; the figure buttons divide the selected beat,
// the kept answer is the solution, and lesson 11.6 shows the examples read-only.
import { expect, test } from "@playwright/test";
import { enter, ready } from "./support";

test("stage VI: a figure per beat", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("stage").locator('input[value="florid"]').check();
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-k1"]') });
  await cantus.selectOption("kennan-k1");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "Florid: the figure changes from beat to beat",
  );
  // the first beat as a dotted eighth and a sixteenth, then the second as an eighth and two
  // sixteenths: K1's model (fixtures/tonal-mixed.json M-K1-MODEL) begins C4:3+B3 A3:2+C4+D4
  await page.getByRole("button", { name: "A dotted eighth and a sixteenth" }).click();
  await enter(page, "C4 B3");
  await page.getByRole("button", { name: "An eighth and two sixteenths" }).click();
  await enter(page, "A3 C4 D4");
  await expect(page.locator(".finding.error")).toHaveCount(0);
  // Punctus's kept answer is the solution
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("lesson 11.6 shows a florid line", async ({ page }) => {
  await page.goto("/#learn");
  await page
    .getByRole("button", { name: "11.6 Florid: the figure changes from beat to beat" })
    .click();
  await expect(page.getByTestId("ex-11.6-model")).toBeVisible();
  await expect(page.getByTestId("ex-11.6-model").getByTestId("numeral")).toHaveCount(9);
});
