// Three voices, note against note (rulebook-three-voice.md): the picker offers a third voice for
// the profiles that judge it, the student writes two voices and switches between them with V,
// a finding names the voices it is about, and Fux's own figure and the solver's answers show
// both voices. Units 13 and 14 show three-voice examples.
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

/** Enters one voice from bar 1 with the keyboard. */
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

test("three voices: write two voices, switch with V, and see a finding name its voices", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);
  await page.getByTestId("voices").locator('input[value="3"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("First species in three voices");
  await expect(page.getByTestId("cantus-part").locator("input:checked")).toHaveValue("upper");

  // Fux's Fig.101 with the middle voice in octaves with the bass in bars 5-6
  await enter(page, "F3 A3 C4 A3 E4 D4 C4 E4 D4 C#4 D4");
  await page.keyboard.press("v");
  await expect(page.getByTestId("status")).toContainText("lower voice");
  for (let i = 0; i < 11; i++) await page.keyboard.press("ArrowLeft");
  await enter(page, "D3 D3 A3 F3 E3 D3 F3 C3 D3 A3 D3");

  const item = page.locator('[data-finding^="T3.PERFECT.PARALLEL@5"]');
  await expect(item).toContainText("Parallel fifths or octaves");
  await expect(item).toContainText("Bars 5–6, middle and lower voices: parallel octaves");

  // Fux's own setting, read-only, then back
  await page.getByRole("button", { name: "Show Fux’s Fig.101" }).click();
  await expect(page.getByText("Showing Fux’s Fig.101, read-only.")).toBeVisible();
  await page.getByRole("button", { name: "Back to your version" }).first().click();

  // the solver writes both voices
  await page.getByRole("button", { name: "Show other solutions" }).click();
  await expect(page.getByText("Punctus's answer, both voices")).toBeVisible();
});

test("units 13 and 14 show three-voice examples", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "13.1 Three voices in the modes" }).click();
  await expect(page.getByTestId("ex-13.1-fig101")).toBeVisible();
  await page.goto("/#learn");
  await page.getByRole("button", { name: "14.1 Three voices in a key" }).click();
  const model = page.getByTestId("ex-14.1-model");
  await expect(model.getByTestId("numeral")).toHaveCount(9);
});
