// Kennan's sequences (rulebook-tonal-sequence.md): under the Tonal profile, "Melody and sequence"
// offers "Complete the sequence" (Workbook pp.43, 55-56) and "Answer the sequence" (Workbook p.11),
// each with the exact continuation or a kept answer as Punctus's solution; lesson 16.3 teaches it.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./support";

async function tonalSequences(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByRole("radio", { name: "Melody and sequence" }).check();
  await ready(page);
}

test("complete a two-voice sequence", async ({ page }) => {
  await tonalSequences(page);
  await page.getByTestId("melody").selectOption("seq:SQ-C");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Complete the sequence");
  await expect(page.getByTestId("exercise-heading")).toContainText("C major");
  await expect(page.locator(".finding.sev-error")).toHaveCount(0);
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("complete a three-voice sequence", async ({ page }) => {
  await tonalSequences(page);
  await page.getByTestId("melody").selectOption("seq:SQ3-C");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("three voices");
  await expect(page.locator(".finding.sev-error")).toHaveCount(0);
});

test("answer a sequence in the cantus", async ({ page }) => {
  await tonalSequences(page);
  await page.getByTestId("melody").selectOption("seq-cantus-1");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toBeVisible();
  await expect(page.getByTestId("exercise-heading")).toContainText("Answer the sequence");
  await page.getByTestId("ask-solutions").click();
  // the search runs first; the kept answer is listed with what it finds
  await expect(page.getByTestId("view-solution").first()).toBeVisible({ timeout: 30_000 });
});

test("lesson 16.3 shows a sequence and its limit", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "16.3 Sequence" }).click();
  await expect(page.getByText("three may be considered a safe limit").first()).toBeVisible();
});
