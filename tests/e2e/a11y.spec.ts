// M8 accessibility pass (Brief §27): automated checks (axe, WCAG 2.1 A and AA) in both themes
// with every panel open. A keyboard-only run-through and a screen-reader check are manual.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function violations(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

for (const theme of ["light", "dark"] as const) {
  test(`no WCAG A/AA violations found automatically, ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    await ready(page);
    await page.selectOption("select", "cherubini-c");
    await ready(page);
    await enter(page, "G4 A4 B4"); // findings on the score and in the panel
    await page.getByTestId("hint-button").click();
    await page.getByText("The score as text", { exact: true }).click();
    await page.getByRole("button", { name: "Keyboard and touch" }).click();
    expect(await violations(page)).toEqual([]);
    // Progress and Settings open as sheets over the page, one at a time
    await page.getByRole("button", { name: "Progress" }).click();
    await expect(page.getByTestId("progress-summary")).toBeVisible();
    expect(await violations(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByText("For teachers: make a class link").click();
    expect(await violations(page)).toEqual([]);
  });
}
