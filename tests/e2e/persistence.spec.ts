// M8: autosave and restore, settings, the class link and progress (mvp-plan M8; AC7).
import { expect, test, type Page } from "@playwright/test";
import { enter, ready, chooseCounterpoint } from "./support";

const scoreText = (page: Page) => page.getByTestId("score-text").textContent();

async function openCf1Above(page: Page) {
  await page.selectOption("select", "cf1");
  await chooseCounterpoint(page, "above");
  await ready(page);
}

/** Waits until the debounced save has run, by reading the stored record back. */
async function saved(page: Page, key: string, has: string) {
  await expect
    .poll(() =>
      page.evaluate(
        ([k]) =>
          new Promise<string>((resolve) => {
            const r = indexedDB.open("punctus");
            r.onsuccess = () => {
              const g = r.result
                .transaction("work")
                .objectStore("work")
                .get(k as string);
              g.onsuccess = () => resolve(JSON.stringify(g.result ?? null));
            };
          }),
        [key],
      ),
    )
    .toContain(has);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("AC7: close and reopen an unfinished exercise; notes and settings come back", async ({
  page,
}) => {
  await openCf1Above(page);
  await enter(page, "D5 A4 C5");
  await page.getByLabel("Traditional (feedback on submit)", { exact: true }).check();
  await page.getByLabel("Intervals", { exact: true }).check();
  const before = await scoreText(page);
  await saved(page, "fixture-cf1-above", "C");

  await page.reload();
  await ready(page);
  await expect(page.getByTestId("restored")).toBeVisible();
  expect(await scoreText(page)).toBe(before);
  await expect(page.getByLabel("Traditional (feedback on submit)", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Intervals", { exact: true })).toBeChecked();
  await expect(page.getByTestId("position").locator('input[value="above"]')).toBeChecked();
  await expect(page.locator(".picker select").first()).toHaveValue("cf1");
});

test("an exercise opened again comes back as it was left, or can start again", async ({ page }) => {
  await openCf1Above(page);
  await enter(page, "D5 A4");
  const withNotes = await scoreText(page);
  await page.selectOption("select", "fux-d");
  await ready(page);
  await expect(page.getByTestId("restored")).toHaveCount(0);
  await page.selectOption("select", "cf1");
  await ready(page);
  await expect(page.getByTestId("restored")).toBeVisible();
  expect(await scoreText(page)).toBe(withNotes);
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByTestId("restored")).toHaveCount(0);
  expect(await scoreText(page)).not.toBe(withNotes);
});

test("settings: the profile, theme and text size are kept", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByTestId("settings");
  await expect(settings).toContainText("Use this with Fux's Gradus, or if you are not sure.");
  await expect(settings.getByRole("radio", { name: /Tonal 1:1/ })).toBeDisabled();
  await settings.getByRole("radio", { name: /Fux, literal/ }).check();
  await settings.getByLabel("Dark").check();
  await settings.getByLabel("Larger").check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-text-size", "larger");

  await page.reload();
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(settings.getByRole("radio", { name: /Fux, literal/ })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  // the generated differences: Fux literal allows a fifth at the close
  await settings.getByText("How it differs from the strict profile").first().click();
  await expect(settings).toContainText("closing classes: 1, 8 → 1, 5, 8");
});

test("settings: the lecture-series profile can be chosen and lists its differences", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByTestId("settings");
  await settings.getByRole("radio", { name: /Gran lectures/ }).check();
  await expect(settings).toContainText("The raised leading tone is optional");
  const gran = settings.locator("details.profile-diff").filter({ hasText: "leading tone" });
  await gran.first().click();
  await expect(settings).toContainText("crossing suggest bars: 4 → 0");
});

test("settings: the Salzer and Schachter profile can be chosen and lists its differences", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Settings" }).click();
  const settings = page.getByTestId("settings");
  await settings.getByRole("radio", { name: /Salzer and Schachter/ }).check();
  await expect(settings).toContainText("the double neighbour");
  const ss = settings.locator("details.profile-diff").filter({ hasText: /overlap/i });
  await ss.first().click();
  await expect(settings).toContainText("crossing suggest bars: 4 → 0");
});

test("a teacher's class link sets the profile, the mode and the exercises", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("For teachers: make a class link").click();
  const maker = page.getByTestId("class-maker");
  await maker.getByLabel("Class name").fill("Year 11");
  await maker.getByLabel("Profile").selectOption("fux-literal");
  await maker.getByLabel("Feedback").selectOption("traditional");
  await maker.getByLabel("Fux, D mode").check();
  const link = await maker.getByTestId("class-link").inputValue();
  expect(link).toContain("#class=");

  await page.goto(link);
  await ready(page);
  await expect(page.getByTestId("class-joined")).toContainText("Year 11");
  expect(new URL(page.url()).hash).toBe(""); // the link is not left in the address bar
  const traditional = page.getByLabel("Traditional (feedback on submit)", { exact: true });
  await expect(traditional).toBeChecked();
  await expect(traditional).toBeDisabled();
  await expect(page.locator('.picker optgroup[label="Your class"] option')).toHaveText([
    "Fux, D mode",
  ]);
  // Settings is still open from making the link: the link only changed the address's hash
  await expect(page.getByTestId("class-banner")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Fux, literal/ })).toBeChecked();

  await page.getByRole("button", { name: "Leave the class" }).click();
  await expect(page.getByTestId("class-banner")).toHaveCount(0);
  await expect(traditional).toBeEnabled();
});

test("progress keeps each exercise's attempts, errors and hints", async ({ page }) => {
  await openCf1Above(page);
  await enter(page, "D5 A4 C5 B4 D5 C5 E5 D5 C5 D5"); // C natural in bar 9: an error
  await page.getByTestId("hint-button").click();
  await page.getByTestId("hint-button").click();
  await page.getByTestId("score").focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowUp"); // C♯5
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);

  await page.getByRole("button", { name: "Progress" }).click();
  await expect(page.getByTestId("progress-summary")).toContainText("1 of 1 exercise completed");
  await expect(page.getByTestId("progress-summary")).toContainText("1 hint used");
  const cf1 = page.locator('[data-testid=progress-history] li[data-key="fixture-cf1-above"]');
  await expect(cf1).toContainText("Punctus 1, D mode");
  await expect(cf1).toContainText("done");
  await expect(cf1).toContainText("1 attempt, 1 finished, 1 hint");
  await expect(cf1.getByTestId("history-errors")).toContainText("Errors: ");
  await expect(page.getByTestId("progress-rules")).not.toBeEmpty();
  await page.keyboard.press("Escape");

  // opening a finished exercise again starts a new attempt; the finished one stays in the history
  await page.selectOption("select", "fux-d");
  await ready(page);
  await page.selectOption("select", "cf1");
  await ready(page);
  await expect(page.getByTestId("restored")).toHaveCount(0);
  await enter(page, "A4");
  await page.getByRole("button", { name: "Progress" }).click();
  await expect(cf1).toContainText("2 attempts, 1 finished, 1 hint");
  await expect(cf1).toContainText("in progress");
});

test("a backup carries progress to another device", async ({ page, browser }, testInfo) => {
  await openCf1Above(page);
  await enter(page, "D5 A4 C5");
  await page.getByRole("button", { name: "Progress" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByTestId("backup-save").click();
  const file = testInfo.outputPath("backup.json");
  await (await downloading).saveAs(file);

  // another device: a fresh browser profile
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto("/");
  await ready(p2);
  await p2.getByRole("button", { name: "Progress" }).click();
  await p2.getByTestId("backup-restore").setInputFiles(file);
  await expect(p2.getByTestId("backup-restored")).toContainText("1 exercise brought up to date");
  await ready(p2);
  await p2.getByRole("button", { name: "Progress" }).click();
  await expect(
    p2.locator('[data-testid=progress-history] li[data-key="fixture-cf1-above"]'),
  ).toContainText("1 attempt");
  await other.close();
});
