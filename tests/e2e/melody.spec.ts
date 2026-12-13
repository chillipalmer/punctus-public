// Kennan's single melodic line (rulebook-tonal-melody.md): under the Tonal profile, "Write a
// melody" offers a key, metre and length on the pulse grid, judged by the melody checker, with a
// model melody as Punctus's answer; "A melody with one mistake" is a find-the-error drill.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function tonalMelody(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByRole("radio", { name: "Melody and sequence" }).check();
  await ready(page);
}

test("write a melody", async ({ page }) => {
  await tonalMelody(page);
  await page.getByTestId("melody").selectOption("tm4");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Write a melody");
  await expect(page.getByTestId("exercise-heading")).toContainText("F major, 2/4");
  // the opening of the model (fixtures/tonal-melody.json ML-TM4-MODEL), one note a pulse
  await enter(page, "F4 G4 A4 F4 C5");
  await expect(page.locator(".finding.sev-error")).toHaveCount(0);
  await expect(page.locator(".finding.sev-warning")).toHaveCount(0);
  await expect(page.getByTestId("numeral").first()).toBeVisible();
  // an augmented fourth up is an error
  await enter(page, "F4 B4");
  await expect(page.getByTestId("feedback")).toContainText("Awkward leap");
  await expect(page.getByTestId("feedback")).toContainText(/note \d+/);
  // the model melody is the solution
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("find the error in a melody", async ({ page }) => {
  await tonalMelody(page);
  await page.getByTestId("melody").selectOption("melody-spot");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Find the error in a melody");
  await expect(page.getByTestId("spot")).toContainText("Which note has the");
  const buttons = page.getByTestId("spot-bar");
  const n = await buttons.count();
  expect(n).toBeGreaterThan(10);
  for (let i = 0; i < n; i++) {
    await buttons.nth(i).click();
    if ((await page.getByTestId("spot").textContent())?.includes("Found it")) break;
  }
  await expect(page.getByTestId("spot")).toContainText("Found it: note");
  await expect(page.locator(".finding").first()).toBeVisible();
});

test("lesson 16.1 shows a melody with its implied harmony", async ({ page }) => {
  await page.goto("/#learn");
  await page
    .getByRole("button", { name: "16.1 A melody in a key: its shape, its start and its end" })
    .click();
  const arch = page.getByTestId("ex-16.1-arch");
  await expect(arch).toBeVisible();
  // six bars of 4/4: a numeral on each of the twenty beats before the final, and the final's
  await expect(arch.getByTestId("numeral")).toHaveCount(21);
  if (process.env.SHOT2) await arch.screenshot({ path: process.env.SHOT2 });
});
