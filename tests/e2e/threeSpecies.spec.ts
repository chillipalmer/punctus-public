// Three voices with one moving in species 2-5 (rulebook-three-voice-species.md): the picker
// offers the species and the moving voice, the student writes half notes in one voice and
// whole notes in the other, a finding names the voices and bars it is about, and Fux's figure
// shows beside the exercise. Lesson 13.2 shows a three-voice example in half notes.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./support";

const ACC: Record<string, number> = { "": 0, "#": 1, b: -1 };
const SPOKEN: Record<string, number> = { "": 0, " sharp": 1, " flat": -1 };

async function current(page: Page) {
  const text = (await page.getByTestId("status").textContent()) ?? "";
  const m = /(?:upper|middle|lower) voice: ([A-G])( sharp| flat)? (-?\d+)\./.exec(text);
  if (!m) throw new Error(`no note in status: ${text}`);
  return { alter: SPOKEN[m[2] ?? ""] ?? 0, octave: Number(m[3]) };
}

/** Enters notes one after another from the selected position. */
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

test("three voices, second species: half notes against two whole-note voices", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="3"]').check();
  await ready(page);
  await page.getByTestId("three-species").locator('input[value="2"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText(
    "Second species in three voices",
  );
  await expect(page.getByTestId("moving-part").locator("input:checked")).toHaveValue("middle");

  // Fux's Fig.121, changed so that the half notes make fifths with the bass from bar 4 into 5
  await expect(page.getByTestId("status")).toContainText("middle voice");
  await enter(page, "F3 A3 B3 C4 A3 B3 D4 B3");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("lower voice");
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
  await enter(page, "D3 D3 C3 G3 E3");

  const item = page.locator('[data-finding^="T3.PERFECT.PARALLEL@4"]');
  await expect(item).toContainText("Bars 4–5, middle and lower voices: parallel fifths");

  // a tie in the whole-note voice is refused
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("t");
  await expect(page.getByTestId("status")).toContainText("whole notes");

  // Fux's own setting, read-only, then back
  await page.getByRole("button", { name: "Show Fux’s Fig.121" }).click();
  await expect(page.getByText("Showing Fux’s Fig.121, read-only.")).toBeVisible();
  await page.getByRole("button", { name: "Back to your version" }).first().click();

  // the solver writes both voices
  await page.getByRole("button", { name: "Show other solutions" }).click();
  await expect(page.getByText("Punctus's answer, both voices")).toBeVisible();
});

test("lesson 13.2 shows half notes in three voices", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "13.2 Half notes in three voices" }).click();
  await expect(page.getByTestId("ex-13.2-fig121")).toBeVisible();
});

test("three voices, mixed values: quarters and half notes together (Fux Fig.134)", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="3"]').check();
  await ready(page);
  await page.getByTestId("three-species").getByTestId("three-mixed").check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Mixed values in three voices");
  await expect(page.getByTestId("moving-part")).toContainText("Quarters in");

  // Punctus's answer for both moving voices
  await page.getByRole("button", { name: "Show other solutions" }).click();
  await expect(page.getByText("Punctus's answer, both voices")).toBeVisible();
});

test("lesson 13.6 shows quarters, half notes and whole notes together", async ({ page }) => {
  await page.goto("/#learn");
  await page
    .getByRole("button", { name: "13.6 Quarters, half notes and whole notes together" })
    .click();
  await expect(page.getByTestId("ex-13.6-fig134")).toBeVisible();
  // the notes are drawn once the music font has loaded: wait for the drawing, not just the box
  await expect(page.getByTestId("ex-13.6-fig134").locator(".score-canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
  // notes that sound together line up across the staves: in each bar the whole note in the bass,
  // the first half note and the first quarter stand one above the other, at the start of the bar
  const heads = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="ex-13.6-fig134"] [id^="vf-ev-"]')].map((g) => {
      const q = g.querySelector(".vf-notehead text")?.getBoundingClientRect();
      return { id: g.id, x: q ? q.x + q.width / 2 : NaN };
    }),
  );
  for (let bar = 1; bar <= 10; bar++) {
    const together = heads.filter((h) => h.id === `vf-ev-l${bar}` || h.id === `vf-ev-cpt${bar}p0`);
    expect(together, `bar ${bar}`).toHaveLength(3);
    const xs = together.map((h) => h.x);
    expect(Math.max(...xs) - Math.min(...xs), `bar ${bar}`).toBeLessThan(1.5);
    // and the quarter after it comes later, not stacked over the half note
    const next = heads.find((h) => h.id === `vf-ev-cpt${bar}p2`);
    expect((next?.x ?? 0) - (xs[0] ?? 0), `bar ${bar}`).toBeGreaterThan(5);
  }
});
