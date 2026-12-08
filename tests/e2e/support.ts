// Shared helpers for the end-to-end tests: entering notes with the keyboard, as a student would.
import { expect, type Page } from "@playwright/test";

/** Waits until the exercise is open and drawn (not while another one is still being opened). */
export const ready = async (page: Page) => {
  await expect(page.locator("main.workspace[aria-busy=true]")).toHaveCount(0);
  await expect(page.getByTestId("score").locator(".score-canvas")).toHaveAttribute(
    "data-ready",
    "true",
  );
};

const ACC: Record<string, number> = { "": 0, "#": 1, b: -1 };
const SPOKEN: Record<string, number> = { "": 0, " sharp": 1, " flat": -1 };

/** Reads the selected counterpoint note from the live status line. */
export async function current(page: Page) {
  const text = (await page.getByTestId("status").textContent()) ?? "";
  const m = /counterpoint: ([A-G])( sharp| flat)? (-?\d+)\./.exec(text);
  if (!m) throw new Error(`no note in status: ${text}`);
  return { step: m[1], alter: SPOKEN[m[2] ?? ""] ?? 0, octave: Number(m[3]) };
}

/** Enters a counterpoint ("D5 A4 C#5 _") from bar 1 with the keyboard, as a student would. */
export async function enter(page: Page, cpt: string) {
  await page.getByTestId("score").focus();
  for (const tok of cpt.split(" ")) {
    if (tok !== "_") {
      const m = /^([A-G])(#|b)?(-?\d+)$/.exec(tok);
      if (!m) throw new Error(tok);
      const [, step = "C", acc = "", oct = "4"] = m;
      await page.keyboard.press(step);
      let now = await current(page);
      while (now.octave !== Number(oct)) {
        const key = now.octave < Number(oct) ? "ArrowUp" : "ArrowDown";
        for (let i = 0; i < 7; i++) await page.keyboard.press(key);
        now = await current(page);
      }
      while (now.alter !== ACC[acc]) {
        await page.keyboard.press(
          now.alter < (ACC[acc] ?? 0) ? "Shift+ArrowUp" : "Shift+ArrowDown",
        );
        now = await current(page);
      }
    }
    await page.keyboard.press("ArrowRight");
  }
}
