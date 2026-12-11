// The rule selector: the settings where the books disagree (rule-profile-comparison.md §11).
import { expect, test, type Page } from "@playwright/test";
import { chooseSpecies, enter, ready } from "./support";

/** Waits until the settings record on the device holds this text. */
async function storedSettings(page: Page, has: string) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const r = indexedDB.open("punctus");
            r.onsuccess = () => {
              const g = r.result.transaction("settings").objectStore("settings").get("settings");
              g.onsuccess = () => resolve(JSON.stringify(g.result ?? null));
            };
          }),
      ),
    )
    .toContain(has);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("rules: change a setting where the books disagree; it is kept and shown", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("customise-rules").click();
  const rules = page.getByTestId("rule-selector");
  await expect(rules).toContainText("Only the rules where the books disagree");

  // every profile's value and the sources beside each setting
  await rules.getByTestId("rules-page-3").click();
  const row = rules.locator('[data-setting="3:cambiata_up"]');
  await expect(row).toContainText("Salzer and Schachter, Prout Off");
  await expect(row).toContainText("S&S pp.62-63");
  await row.getByRole("button", { name: "Off", exact: true }).click();
  await expect(row).toContainText("Changed from Error.");
  await expect(rules.getByTestId("rules-page-3")).toContainText("1 changed");

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("rules-chip")).toContainText("1 change");

  await storedSettings(page, "cambiata_up");
  await page.reload();
  await ready(page);
  await expect(page.getByTestId("rules-chip")).toContainText("1 change");
  await page.getByTestId("rules-chip").click();
  await rules.getByTestId("rules-page-3").click();
  await rules
    .locator('[data-setting="3:cambiata_up"]')
    .getByRole("button", { name: "Reset" })
    .click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("rules-chip")).not.toContainText("change");
});

test("rules: a shared setting changes every species", async ({ page }) => {
  await page.getByTestId("rules-chip").click();
  const rules = page.getByTestId("rule-selector");
  const sixth = rules.locator('[data-setting="all:major_sixth_up"]');
  await expect(sixth).toContainText("Every species");
  await sixth.getByRole("button", { name: "Warning", exact: true }).click();
  await page.keyboard.press("Escape");
  await chooseSpecies(page, 3);
  await ready(page);
  await expect(page.getByTestId("rules-chip")).toContainText("1 change");
});

test("rules: the tonal profiles have their own settings, compared with each other", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.getByTestId("customise-rules").click();
  const rules = page.getByTestId("rule-selector");
  await expect(rules.getByTestId("rules-tonal-note")).toBeVisible();
  await expect(rules.getByTestId("rules-page-all")).toHaveCount(0);
  await expect(rules.getByTestId("rules-base").locator("option")).toHaveText([
    "Tonal (Kennan)",
    "Bach practice",
  ]);
  const repeat = rules.locator('[data-setting="t:TN.MEL.REPEAT"]');
  await expect(repeat).toContainText("Bach practice Suggestion");
  await expect(repeat).toContainText("Kennan p.38");
  await repeat.getByRole("button", { name: "Suggestion", exact: true }).click();
  await expect(repeat).toContainText("Changed from Error.");

  await rules.getByTestId("rules-page-t3").click();
  const bass = rules.locator('[data-setting="t3:harmonic_bass"]');
  await expect(bass).toContainText("Harmonic bass");
  await expect(bass.getByRole("button", { name: /On/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await ready(page);
  await expect(page.getByTestId("rules-chip")).toContainText("1 change");

  // the repeated note is now only a suggestion under Kennan's profile, and its rule can be changed
  await enter(page, "E3 F3 C3 C3 F3 A3 E3 G3 C3");
  const found = page.locator('[data-testid=feedback] [data-rule="TN.MEL.REPEAT"]').first();
  await expect(found).toHaveAttribute("data-severity", "suggestion");
  await storedSettings(page, "t:TN.MEL.REPEAT");
});
