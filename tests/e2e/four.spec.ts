// Four voices after Fux (rulebook-four-voice.md): the picker offers a fourth voice for the
// profiles that judge it, the student moves between the three voices being written with V, a
// finding names the pair of voices it is about, Fux's own setting and the kept answer show every
// voice, and the later species offer a moving voice. Unit 15 shows four-voice examples.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./support";

const ACC: Record<string, number> = { "": 0, "#": 1, b: -1 };
const SPOKEN: Record<string, number> = { "": 0, " sharp": 1, " flat": -1 };

async function current(page: Page) {
  const text = (await page.getByTestId("status").textContent()) ?? "";
  const m = /(?:Soprano|Alto|Tenor|Bass): ([A-G])( sharp| flat)? (-?\d+)\./i.exec(text);
  if (!m) throw new Error(`no note in status: ${text}`);
  return { alter: SPOKEN[m[2] ?? ""] ?? 0, octave: Number(m[3]) };
}

/** Enters one voice from the selected bar with the keyboard. */
async function enter(page: Page, notes: string) {
  await page.getByTestId("score").focus();
  for (const tok of notes.split(" ")) {
    const [, step = "C", acc = "", oct = "4"] = /^([A-G])(#|b)?(\d)$/.exec(tok) ?? [];
    await page.keyboard.press(step);
    let now = await current(page);
    while (now.octave !== Number(oct)) {
      const key = now.octave < Number(oct) ? "ArrowUp" : "ArrowDown";
      for (let i = 0; i < 7; i++) await page.keyboard.press(key);
      now = await current(page);
    }
    while (now.alter !== ACC[acc]) {
      await page.keyboard.press(now.alter < (ACC[acc] ?? 0) ? "Shift+ArrowUp" : "Shift+ArrowDown");
      now = await current(page);
    }
    await page.keyboard.press("ArrowRight");
  }
}

test("four voices: write the lower voices, switch with V, and see Fux's setting", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="4"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("First species in four voices");
  await expect(page.getByTestId("four-cantus-part").locator("input:checked")).toHaveValue(
    "soprano",
  );

  // two notes in the alto and the tenor a fifth apart, moving in parallel
  await enter(page, "A3 G3");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText(/tenor/i);
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
  await enter(page, "D3 C3");
  const item = page.locator('[data-finding^="T4.PERFECT.PARALLEL@1"]');
  await expect(item).toContainText("Parallel fifths or octaves");
  await expect(item).toContainText("alto and tenor voices: parallel fifths");

  // Fux's own setting, read-only, then back
  await page.getByRole("button", { name: /Show Fux’s Fig\.\d+/ }).click();
  await expect(page.getByText(/Showing Fux’s Fig\.\d+, read-only\./)).toBeVisible();
  await page.getByRole("button", { name: "Back to your version" }).first().click();

  // the answer Punctus keeps writes every voice
  await page.getByRole("button", { name: "Show other solutions" }).click();
  await expect(page.getByText("Punctus's answer, every voice")).toBeVisible();
});

test("four voices: a later species moves one voice", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="4"]').check();
  await ready(page);
  await page.getByTestId("four-species").locator('input[value="2"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Second species in four voices");
  await expect(page.getByTestId("four-moving-part")).toBeVisible();
});

test("unit 15 shows four-voice examples", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "15.1 Four voices, note against note" }).click();
  await expect(page.getByTestId("ex-15.1-fig160")).toBeVisible();
});

// the selected bar is in a whole-note voice ("Bar 1 of 11, tenor: ...")
const WHOLE_VOICE = /of \d+(, \w+ half)?, (tenor|bass):/;

test("four voices: a whole note may be divided in the ligature species", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="4"]').check();
  await ready(page);
  await page.getByTestId("four-species").locator('input[value="4"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Fourth species in four voices");
  await page.getByTestId("score").focus();
  for (let i = 0; i < 3; i++) {
    const text = (await page.getByTestId("status").textContent()) ?? "";
    if (WHOLE_VOICE.test(text)) break;
    await page.keyboard.press("v");
  }
  await expect(page.getByTestId("status")).toContainText(WHOLE_VOICE);
  await page.getByRole("button", { name: "Divide" }).click();
  await expect(page.getByTestId("status")).toContainText("first half");
  await page.getByRole("button", { name: "Join" }).click();
  await expect(page.getByTestId("status")).not.toContainText("first half");
});

test("four voices: the species combined, with Fux's Fig.204", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="4"]').check();
  await ready(page);
  await page.selectOption("select", "fux-d");
  await ready(page);
  await page.getByTestId("four-cantus-part").locator('input[value="bass"]').check();
  await ready(page);
  await page.getByTestId("four-combined").check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "The species combined in four voices",
  );
  await page.getByTestId("four-halves-part").locator('input[value="soprano"]').check();
  await page.getByTestId("four-quarters-part").locator('input[value="alto"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("ligatures in the tenor");
  await expect(page.getByRole("button", { name: "Divide" })).toHaveCount(0);
  await page.getByRole("button", { name: "Show Fux’s Fig.204" }).click();
  await expect(page.getByText("Showing Fux’s Fig.204, read-only.")).toBeVisible();
  await page.getByRole("button", { name: "Back to your version" }).first().click();
});
