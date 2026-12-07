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
    for (const s of ["Settings", "Your progress", "The score as text", "Keyboard and touch"])
      await page.getByText(s, { exact: true }).click();
    await page.getByText("For teachers: make a class link").click();
    expect(await violations(page)).toEqual([]);
  });
}
