// Freer rhythm (rulebook-tonal-rhythm.md): under the Tonal profile, stages II and III offer cantus
// in mixed values in their own group; the counterpoint keeps its ratio per beat against the
// locked cantus, each beat's chord is shown, the kept answer is the solution, and lesson 11.5
// shows the examples read-only.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function openStage(page: Page, stage: "2:1" | "3:1", id: string) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("stage").locator(`input[value="${stage}"]`).check();
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator(`option[value="${id}"]`) });
  await cantus.selectOption(id);
  await ready(page);
  return cantus;
}

test("2:1 against a cantus in mixed values", async ({ page }) => {
  const cantus = await openStage(page, "2:1", "kennan-kr1");
  await expect(cantus.locator('optgroup[label="Freer rhythm (Kennan)"] option')).toHaveCount(4);
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "Two notes against one, freer rhythm",
  );
  // KR1's model below (fixtures/tonal-rhythm.json R2-KR1-MODEL)
  await enter(page, "C3 E3 D3 C3 B2 E3 F3 G3 D3 B2 E3 F3 G3 D3 E3 F3 G3 A3 E3 F3 C3 E3 F3 G3 C3");
  await expect(page.getByTestId("numeral")).toHaveText(
    "I I V6 IV V43 iii V ii6 vi ii65 I V I".split(" "),
  );
  await expect(page.locator(".finding.error")).toHaveCount(0);
  await expect(page.locator(".finding.warning")).toHaveCount(0);
  // Punctus's kept answer is the solution
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("3:1 in compound metre", async ({ page }) => {
  const cantus = await openStage(page, "3:1", "kennan-kr2");
  await expect(cantus.locator('optgroup[label="Freer rhythm (Kennan)"] option')).toHaveCount(2);
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "Three notes against one, freer rhythm",
  );
  await expect(page.getByTestId("exercise-heading")).toContainText("6/8");
});

test("lesson 11.5 shows a cantus in mixed values", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "11.5 Against a cantus in mixed values" }).click();
  await expect(page.getByTestId("ex-11.5-model").getByTestId("numeral")).toHaveCount(13);
  await expect(page.getByTestId("ex-11.5-compound").getByTestId("numeral")).toHaveCount(11);
});
