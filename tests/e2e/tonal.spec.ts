// The tonal stage (Kennan, note against note): the Tonal profile offers its own exercises, the
// workspace writes the implied harmony under the staves, a numeral can be pinned, and Course B's
// lessons show their numerals read-only.
import { expect, test } from "@playwright/test";
import { enter, ready } from "./support";

test("a Kennan exercise shows the implied harmony and takes a pinned chord", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Note against note");
  await expect(page.getByTestId("exercise-heading")).toContainText("C major, 4/4");

  // K1's model counterpoint below: the numerals Kennan's reading gives
  await enter(page, "E3 F3 C3 E3 F3 A3 E3 G3 C3");
  await expect(page.getByTestId("numeral")).toHaveText([
    "I6",
    "ii6",
    "I",
    "I6",
    "IV",
    "IV6",
    "I6",
    "V",
    "I",
  ]);

  // hear beat 5 as ii6 without its root instead: the pinned chord is judged
  await page.locator('[data-testid=numeral][data-beat="5"]').click();
  const options = page.getByTestId("pin-option");
  await expect(options.first()).toBeVisible();
  await options.filter({ hasText: /^ii6/ }).first().click();
  await expect(page.locator('[data-testid=numeral][data-beat="5"]')).toHaveClass(/pinned/);
  await expect(page.locator('[data-testid=numeral][data-beat="5"]')).toHaveText("ii6");

  // the harmony row can be hidden
  await page.getByTestId("show-numerals").click();
  await expect(page.getByTestId("numeral")).toHaveCount(0);
});

test("Course B's lessons show the harmony under their examples", async ({ page }) => {
  await page.goto("/#learn");
  await expect(page.getByTestId("course-b")).toContainText("Tonal counterpoint");
  await page.getByRole("button", { name: "10.1 Two voices, one harmony" }).click();
  const model = page.getByTestId("ex-10.1-model");
  await expect(model.getByTestId("numeral")).toHaveCount(9);
  await expect(model.getByTestId("numeral").first()).toBeDisabled();
});

test("stage II: two notes a beat, judged by the chord each beat implies", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("stage").locator('input[value="2:1"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Two notes against one");
  // K1's 2:1 model below (fixtures/tonal-florid.json F2-K1-MODEL)
  await enter(page, "E3 G3 F3 D3 E3 C3 E3 G3 F3 G3 A3 F3 E3 F3 G3 D3 C3");
  await expect(page.getByTestId("numeral")).toHaveText([
    "I6",
    "ii6",
    "I6",
    "I6",
    "IV",
    "IV6",
    "I6",
    "V",
    "I",
  ]);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("stage IV: syncopation, read from the 1:1 basis under the ties", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("stage").locator('input[value="sync"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Syncopation");
  // K1's fourth-species model below (fixtures/tonal-fourth.json F4-K1-MODEL): only the notes
  // entering off the beat are typed, and the editor ties each one over
  await enter(page, "C4 _ B3 _ A3 _ G3 _ F3 _ C3 _ D3 _ G3 C3");
  await expect(page.getByTestId("numeral")).toHaveText([
    "I",
    "V6",
    "IV6",
    "I64",
    "IV",
    "IV",
    "I",
    "V",
    "I",
  ]);
  await expect(page.locator(".score-canvas svg path.tie")).toHaveCount(7);
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("stage V: divided activity converts a given 1:1 setting", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  await page.getByTestId("stage").locator('input[value="div"]').check();
  await ready(page);
  await expect(page.getByTestId("pulse")).toBeVisible();
  await expect(page.getByTestId("exercise-heading")).toContainText("Divided activity");
  // K1 and its 1:1 model below (T1-K1-MODEL): the basis chords, given and not pinned
  await expect(page.getByTestId("numeral")).toHaveText([
    "I6",
    "ii6",
    "I",
    "I6",
    "IV",
    "IV6",
    "I6",
    "V",
    "I",
  ]);
  await expect(page.getByTestId("numeral").first()).toBeDisabled();

  // halve the upper voice's first note and add a passing F5, then do the same in the bass
  await page.getByTestId("score").focus();
  await page.keyboard.press("1");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("F");
  await expect(page.getByTestId("status")).toContainText(
    "Beat 1 of 9, pulse 2 of 2 (bar 1, beat 1), upper voice: F 5",
  );
  await page.keyboard.press("v");
  await page.keyboard.press("1");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("G");
  await expect(page.getByTestId("status")).toContainText(
    "pulse 2 of 2 (bar 1, beat 1), lower voice: G 3",
  );
  await expect(page.locator(".finding.error")).toHaveCount(0);

  // Punctus's own answer, both voices rewritten
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution")).toHaveCount(1);
  await page.getByTestId("view-solution").click();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });

  // the answer plays each note once: the playhead's re-renders must not restart the playback
  await page.getByTestId("play").click();
  await expect
    .poll(async () => page.evaluate(() => window.__punctusAudio?.log.length ?? 0))
    .toBeGreaterThan(8);
  await page.waitForTimeout(1000);
  const ids = await page.evaluate(() => (window.__punctusAudio?.log ?? []).map((e) => e.eventId));
  expect(ids.length).toBeGreaterThan(8);
  expect(new Set(ids).size).toBe(ids.length);
  await page.getByTestId("play").click();
});
