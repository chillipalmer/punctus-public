// Kennan's task formats (rulebook-tonal-task-variety.md): beats marked * that imply an altered
// harmony, chorale tunes with fermatas, elaborating a 1:1 into 2:1, and Stage V on the student's
// own 1:1.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function tonal(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
}
const cantusSelect = (page: Page, id: string) =>
  page.locator("select").filter({ has: page.locator(`option[value="${id}"]`) });

test("a beat marked * asks for an altered harmony", async ({ page }) => {
  await tonal(page);
  await page.getByTestId("stage").locator('input[value="1:1"]').check();
  await ready(page);
  const cantus = cantusSelect(page, "kennan-k1m");
  await expect(
    cantus.locator('optgroup[label="Imply altered harmonies at * (Kennan Workbook)"] option'),
  ).toHaveCount(8);
  await cantus.selectOption("kennan-k1m");
  await ready(page);
  await expect(page.locator(".mark-sign")).toHaveCount(1);
  // fixtures/tonal-task-variety.json TV-MARK-K1
  await enter(page, "E3 F3 C3 E3 C#3 D3 E3 G3 C3");
  await expect(page.getByTestId("numeral").nth(4)).toHaveText("V6/ii");
  await expect(page.locator(".finding.error")).toHaveCount(0);
  await expect(page.locator(".finding.warning")).toHaveCount(0);
});

test("2:1 below a chorale tune with fermatas", async ({ page }) => {
  await tonal(page);
  await page.getByTestId("stage").locator('input[value="2:1"]').check();
  await ready(page);
  const cantus = cantusSelect(page, "chorale-jesus");
  await expect(
    cantus.locator('optgroup[label="Chorale tunes (Kennan Workbook)"] option'),
  ).toHaveCount(4);
  await cantus.selectOption("chorale-jesus");
  await ready(page);
  await expect(page.locator("path.fermata")).toHaveCount(2);
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("elaborate the given 1:1 into 2:1", async ({ page }) => {
  await tonal(page);
  await page.getByRole("radio", { name: "Elaborate a frame" }).check();
  await ready(page);
  await cantusSelect(page, "kennan-k1").selectOption("kennan-k1");
  await ready(page);
  await page.getByTestId("position").getByRole("radio", { name: "Below" }).check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Elaborate into 2:1");
  await page.getByTestId("ask-solutions").click();
  // the search runs first; the kept answer is listed with what it finds
  await expect(page.getByTestId("view-solution").first()).toBeVisible({ timeout: 30_000 });
});

test("Stage V on your own 1:1 waits for a finished Stage I", async ({ page }) => {
  await tonal(page);
  await page.getByTestId("stage").locator('input[value="div"]').check();
  await ready(page);
  await page.getByTestId("basis").getByRole("radio", { name: /Mine/ }).check();
  await expect(page.locator("p.hint[role=status]")).toContainText("Stage I");
});
