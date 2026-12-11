// Kennan's later three-voice exercises (rulebook-three-voice-kennan.md): under the Tonal profile
// the picker offers them beside three-voice note against note; the given voices are locked, the
// chords are fixed under the staves, the value buttons split a beat, V moves round the voices
// being written, and Punctus's kept answer is shown on request. Lessons 14.2-14.5 show them.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./support";

async function kennanThree(page: Page, kind: string) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="3"]').check();
  await ready(page);
  await page.getByTestId("kennan3-kind").locator("select").selectOption(kind);
  await ready(page);
}

test("add a suspension to a given three-voice setting", async ({ page }) => {
  await kennanThree(page, "susp");
  await expect(page.getByTestId("exercise-heading")).toContainText("Add a suspension");
  await expect(page.getByTestId("numeral")).toHaveCount(9);
  await expect(page.getByTestId("numeral").first()).toBeDisabled();
  // the setting as given has no suspension yet
  await expect(page.locator('[data-finding^="T3K.SUSP.NONE"]')).toContainText("no suspension");
  await expect(page.getByTestId("status")).toContainText("middle voice");
  // only the middle voice is written: V has nowhere to go
  await page.getByTestId("score").focus();
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("no other voice");

  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution")).toHaveCount(1);
  await page.getByTestId("view-solution").click();
  await expect(page.locator(".finding.error")).toHaveCount(0);
});

test("convert a three-voice setting to two notes a beat", async ({ page }) => {
  await kennanThree(page, "conv2");
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "Two notes a beat in three voices",
  );
  await expect(page.getByRole("button", { name: /1 of the 2 notes a beat/ })).toBeVisible();
  await page.getByTestId("score").focus();
  await expect(page.getByTestId("status")).toContainText("upper voice");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("middle voice");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("lower voice");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("upper voice");
  // split the top voice's first beat and add a passing note
  await page.keyboard.press("1");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("status")).toContainText("pulse 2 of 2");

  // Punctus's kept answer: all three voices rewritten, free of errors
  await page.getByTestId("ask-solutions").click();
  await page.getByTestId("view-solution").click();
  await expect(page.locator(".finding.error")).toHaveCount(0);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("write the middle voice between given outer voices", async ({ page }) => {
  await kennanThree(page, "middle");
  await expect(page.getByTestId("exercise-heading")).toContainText("Write the middle voice");
  await expect(page.getByTestId("status")).toContainText("middle voice");
  await page.getByTestId("ask-solutions").click();
  await page.getByTestId("view-solution").click();
  await expect(page.locator(".finding.error")).toHaveCount(0);
});

test("lessons 14.2 to 14.5 show Kennan's later three-voice exercises", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "14.2 Suspensions in three voices" }).click();
  await expect(page.getByTestId("ex-14.2-seven-six")).toBeVisible();
  await page.goto("/#learn");
  await page.getByRole("button", { name: "14.5 Two voices below a melody" }).click();
  await expect(page.getByTestId("ex-14.5-model")).toBeVisible();
});
