// Bach's chorale phrases (docs/bach-chorales.md): under Bach practice the tonal stage offers them,
// and Bach's own bass is shown beside the exercise as his solution.
import { expect, test } from "@playwright/test";
import { ready } from "./support";

test("a Bach chorale phrase shows Bach's own answer", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page
    .getByTestId("settings")
    .getByRole("radio", { name: /Bach practice/ })
    .check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.selectOption("select", "bach-bwv16.6-p2");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("A minor");
  const model = page.getByTestId("model-solution");
  await expect(model).toContainText("Bach’s own solution");
  await expect(model).toContainText("chorale BWV 16.6, phrase 2");
  await model.getByTestId("view-model").click();
  await expect(page.getByTestId("showing-model")).toContainText(
    "Showing Bach’s chorale BWV 16.6, phrase 2, read-only.",
  );
});
