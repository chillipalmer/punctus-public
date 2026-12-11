// AC8: complete, generate, check and get hints with no network (and no AI) after the first visit.
import { expect, test } from "@playwright/test";
import { enter, ready, chooseCounterpoint } from "./support";

test("AC8: everything works offline once the app has been opened", async ({
  page: first,
  context,
  browserName,
}) => {
  // Playwright supports service workers only in Chromium-based browsers
  // (https://playwright.dev/docs/service-workers); in WebKit an offline navigation fails inside
  // the test harness ("WebKit encountered an internal error") before the app is involved. Safari
  // itself is to be checked by hand (mvp-plan §6).
  test.skip(
    browserName === "webkit",
    "Playwright cannot emulate offline with a service worker in WebKit",
  );
  let page = first;
  test.setTimeout(120_000);
  await page.goto("/");
  await ready(page);
  // the service worker has stored the app and controls the page
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r));
  });

  // a fresh visit with no network: the page and everything it needs come from the cache
  await context.setOffline(true);
  await page.close();
  page = await context.newPage();
  await page.goto("/");
  await ready(page);

  // check and hints
  await page.selectOption("select", "cherubini-c");
  await ready(page);
  await enter(page, "G4 A4"); // parallel fifths
  await expect(page.locator('[data-finding="CP1.PERFECT.SIMILAR@1-2"]')).toBeVisible();
  await page.getByTestId("hint-button").click();
  await expect(page.getByTestId("hint").locator('[data-level="1"]')).toHaveText(
    "Look at bars 1–2.",
  );

  // the solver worker: generate a new exercise
  await chooseCounterpoint(page, "above");
  await page.selectOption("select", "generate");
  await page.getByTestId("generator").getByLabel("Level").selectOption("introductory");
  await page.getByTestId("generate").click();
  await expect(page.getByTestId("generated-note")).toContainText("breaks none of your rules", {
    timeout: 90_000,
  });
  await context.setOffline(false);
});
