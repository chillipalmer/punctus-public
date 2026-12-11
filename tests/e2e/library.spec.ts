// M7: the library, the generator and the other exercise types (mvp-plan M7; AC5).
import { expect, test } from "@playwright/test";
import { ready, chooseSpecies, chooseCounterpoint } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("the library lists historical cantus firmi first, then Punctus's own", async ({ page }) => {
  const groups = page.locator(".picker select").first().locator("optgroup");
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(0)).toHaveAttribute("label", "Historical");
  await expect(groups.nth(0).locator("option")).toHaveCount(8);
  await expect(groups.nth(1)).toHaveAttribute("label", "Punctus originals");
  await page.selectOption("select", "fux-e");
  await ready(page);
  await expect(page.locator(".citation").getByText(/Cantus: .*Fux/)).toBeVisible();
  await page.selectOption("select", "punctus-g1");
  await ready(page);
  await expect(page.getByText("a teacher has not reviewed it yet")).toBeVisible();
});

test("AC5: a generated cantus is checked solvable before it is shown", async ({ page }) => {
  test.setTimeout(120_000);
  await chooseCounterpoint(page, "below");
  await page.selectOption("select", "generate");
  const gen = page.getByTestId("generator");
  await gen.getByLabel("Mode").selectOption("G");
  await gen.getByLabel("Notes").selectOption("9");
  await gen.getByLabel("Level").selectOption("introductory");
  await page.getByTestId("generate").click();
  await expect(page.getByTestId("generated-note")).toContainText(
    "Generated cantus in G, 9 notes, introductory",
    { timeout: 90_000 },
  );
  await ready(page);
  await expect(page.getByTestId("generated-note")).toContainText("breaks none of your rules");
});

test("a generated cantus works in the later species too", async ({ page }) => {
  test.setTimeout(150_000);
  await chooseSpecies(page, 4);
  await ready(page);
  await page.selectOption("select", "generate");
  const gen = page.getByTestId("generator");
  await gen.getByLabel("Mode").selectOption("D");
  await gen.getByLabel("Notes").selectOption("9");
  await gen.getByLabel("Level").selectOption("standard");
  await page.getByTestId("generate").click();
  await expect(page.getByTestId("generated-note")).toContainText(
    "an answer in this species that breaks none",
    { timeout: 120_000 },
  );
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Fourth species");
  await expect(page.getByTestId("exercise-heading")).toContainText("Syncopation and suspensions");
});

test("spot the error: feedback stays hidden until the bar is found", async ({ page }) => {
  test.setTimeout(90_000);
  await page.selectOption("select", "fux-d");
  await page.getByLabel("Spot the error").check();
  const spot = page.getByTestId("spot");
  await expect(spot).toBeVisible({ timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-testid=feedback] [data-severity="error"]')).toHaveCount(0);
  const bars = spot.getByTestId("spot-bar");
  const n = await bars.count();
  expect(n).toBeGreaterThan(7);
  for (let i = 0; i < n; i++) {
    await bars.nth(i).click();
    if (await spot.getByText("Found it").isVisible()) break;
    await expect(spot.getByTestId("spot-miss")).toHaveText(
      `Bar ${i + 1} breaks no rule. Look again.`,
    );
  }
  await expect(spot.getByText("Found it")).toBeVisible();
  await expect(page.locator('[data-testid=feedback] [data-severity="error"]')).toHaveCount(1);
});

test("compose a cantus: a blank line with the cantus rules", async ({ page }) => {
  await page.getByLabel("Compose a cantus").check();
  const gen = page.getByTestId("generator");
  await gen.getByLabel("Mode").selectOption("A");
  await gen.getByLabel("Notes").selectOption("11");
  await page.getByTestId("generate").click();
  await ready(page);
  await expect(page.getByText("Write a cantus firmus of 11 notes in the A mode.")).toBeVisible();
  await expect(page.getByTestId("solutions")).toHaveCount(0);
});

test("Fux's own solution can be seen beside an exercise on his cantus", async ({ page }) => {
  await page.selectOption("select", "fux-d");
  await chooseSpecies(page, 3);
  await ready(page);
  const model = page.getByTestId("model-solution");
  await expect(model).toContainText("Fig.55");
  await expect(model).toContainText("Mann's translation (1965), p.53");
  await model.getByTestId("view-model").click();
  await expect(page.getByTestId("showing-model")).toContainText("Showing Fux’s Fig.55, read-only.");
  await page.getByTestId("showing-model").getByRole("button").click();
  await expect(page.getByTestId("showing-model")).toHaveCount(0);
  // Fux wrote no third-species counterpoint on the G cantus, and none on Punctus's own
  await page.selectOption("select", "fux-g");
  await ready(page);
  await expect(page.getByTestId("model-solution")).toHaveCount(0);
  await chooseSpecies(page, 1);
  await ready(page);
  await expect(page.getByTestId("model-solution")).toContainText("Fig.15");
  await page.selectOption("select", "cf1");
  await ready(page);
  await expect(page.getByTestId("model-solution")).toHaveCount(0);
});

test("Cherubini's major-key lessons are offered by the Salzer and Schachter profile only", async ({
  page,
}) => {
  const picker = page.locator(".picker select").first();
  // the strict profile is modal: no major-key cantus
  await expect(picker.locator("option[value=cherubini-s2]")).toHaveCount(0);
  await page.getByRole("button", { name: "Settings" }).click();
  await page
    .getByTestId("settings")
    .getByRole("radio", { name: /Salzer and Schachter/ })
    .check();
  await page.keyboard.press("Escape");
  await expect(picker.locator("optgroup[label='Historical, major and minor'] option")).toHaveCount(
    30,
  );
  await page.selectOption("select", "cherubini-s2");
  await chooseSpecies(page, 2);
  await ready(page);
  const model = page.getByTestId("model-solution");
  await expect(model).toContainText("Cherubini’s own solution");
  await expect(model).toContainText("Clarke's translation (1854), p.15");
  await model.getByTestId("view-model").click();
  await expect(page.getByTestId("showing-model")).toContainText(
    "Showing Cherubini’s Ex.48, read-only.",
  );
});
