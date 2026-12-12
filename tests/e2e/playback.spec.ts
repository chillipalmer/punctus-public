import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  expect(page.locator(".score-canvas")).toHaveAttribute("data-ready", "true");

interface Logged {
  eventId: string;
  voiceId: string;
  midi: number;
  when: number;
  duration: number;
  due: number;
}
const audio = (page: Page) =>
  page.evaluate(() => {
    const a = window.__punctusAudio;
    return a
      ? { log: [...a.log] as Logged[], gains: { ...a.gains }, barSeconds: a.barSeconds }
      : null;
  });

async function enter(page: Page, keys: string[]) {
  await page.getByTestId("score").focus();
  for (const k of keys) await page.keyboard.press(k);
}

/** Sets the tempo slider to its fastest so the tests stay short. */
async function fast(page: Page) {
  await page.getByRole("slider", { name: /Tempo/ }).fill("200");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("plays both voices bar by bar on the audio clock, with a moving playhead", async ({
  page,
  browserName,
}) => {
  await enter(page, ["A", "ArrowRight", "F", "ArrowRight", "G"]);
  await fast(page);
  await page.getByTestId("play").click();
  await expect(page.getByTestId("play")).toHaveAttribute("aria-pressed", "true");
  // the playhead moves on (a slow runner can sample it after bar 3 has already passed)
  await expect
    .poll(async () => Number(await page.getByTestId("playhead").getAttribute("data-bar")), {
      timeout: 5000,
    })
    .toBeGreaterThanOrEqual(3);

  const a = await audio(page);
  if (!a) throw new Error("no audio");
  expect(a.barSeconds).toBeCloseTo(0.6, 9); // 200 half notes a minute: 0.6 s a bar
  const cf = a.log.filter((x) => x.voiceId === "cf");
  const cpt = a.log.filter((x) => x.voiceId === "cpt");
  expect(cpt.map((x) => x.midi)).toEqual([69, 65, 67]); // A4 F4 G4; empty bars are silent
  // each bar is due exactly one bar after the last, and the voices start together
  for (let i = 1; i < cf.length; i++)
    expect((cf[i]?.due ?? 0) - (cf[i - 1]?.due ?? 0)).toBeCloseTo(0.6, 6);
  // and sounds when it is due. Under WebKit on the CI runner the audio clock can jump ahead
  // by half a second with the page otherwise idle (no main-thread stall, measured 2026-12-06);
  // a note overtaken that way starts at once, and the notes after it are on time again.
  const late = cf.filter((x) => x.when > x.due + 1e-9);
  if (browserName === "webkit") expect(late.length).toBeLessThanOrEqual(1);
  else expect(late).toEqual([]);
  for (const x of cf) expect(x.when).toBeGreaterThanOrEqual(x.due - 1e-9);
  expect(cpt[1]?.due).toBeCloseTo(cf[1]?.due ?? -1, 9);

  // it stops by itself at the end of the score (11 bars)
  await expect(page.getByTestId("play")).toHaveAttribute("aria-pressed", "false", {
    timeout: 10000,
  });
  await expect(page.getByTestId("playhead")).toHaveCount(0);
});

test("stop is immediate and nothing more is queued", async ({ page }) => {
  await fast(page);
  await page.getByTestId("play").click();
  await expect(page.getByTestId("playhead")).toHaveAttribute("data-bar", "2");
  await page.getByTestId("play").click();
  await expect(page.getByTestId("playhead")).toHaveCount(0);
  const n = (await audio(page))?.log.length ?? 0;
  await page.waitForTimeout(800);
  expect((await audio(page))?.log.length).toBe(n);
});

test("loops back to the start", async ({ page }) => {
  await fast(page);
  await page.getByLabel("Loop").check();
  await page.getByTestId("play").click();
  // 11 bars at 0.6 s: the first bar comes round again after 6.6 s
  await expect
    .poll(async () => (await audio(page))?.log.filter((x) => x.eventId === "cf1").length, {
      timeout: 12000,
    })
    .toBe(2);
  const starts = (await audio(page))?.log.filter((x) => x.eventId === "cf1").map((x) => x.when);
  expect((starts?.[1] ?? 0) - (starts?.[0] ?? 0)).toBeCloseTo(6.6, 6);
  await page.getByTestId("play").click();
});

test("AC6: isolate voices and compare two versions at the same tempo", async ({ page }) => {
  await page.getByText("Voices and comparison").click();
  await page.getByLabel("Mute cantus").check();
  await page.getByTestId("play").click();
  await expect.poll(async () => (await audio(page))?.gains).toEqual({ cpt: 0.8, cf: 0 });
  await page.getByLabel("Solo cantus").check();
  await expect.poll(async () => (await audio(page))?.gains).toEqual({ cpt: 0, cf: 0.8 });
  await page.getByLabel("Solo cantus").uncheck();
  await page.getByLabel("Mute cantus").uncheck();
  await page.getByTestId("play").click();

  // A/B: keep a version, change a note, and switch while playing
  await enter(page, ["A", "ArrowRight", "F", "ArrowRight", "G", "ArrowRight", "A"]);
  await page.getByRole("button", { name: "Keep this version as B" }).click();
  await enter(page, ["ArrowLeft", "B"]); // bar 3: G4 → B4 in version A
  await fast(page);
  await page.getByLabel("Loop").check();
  await page.getByTestId("play").click();
  await expect(page.getByTestId("playhead")).toHaveAttribute("data-bar", "2");
  await page.getByLabel("B: the kept version").check();
  await expect(page.getByTestId("showing-b")).toBeVisible();
  await expect
    .poll(async () =>
      (await audio(page))?.log.filter((x) => x.eventId === "cpt3").map((x) => x.midi),
    )
    .toContain(67); // B's G4 is heard after the switch
  const a = await audio(page);
  // (notes restarted part-way through a bar at the switch are shorter and left out)
  const bars =
    a?.log
      .filter((x) => x.voiceId === "cf" && Math.abs(x.duration - 0.6) < 1e-6)
      .map((x) => x.when) ?? [];
  // the switch did not move the beat: every whole cantus note starts a whole number of bars
  // after the first. (The log keeps notes queued ahead and then cut at the switch, so a bar can
  // appear twice, and the note restarted part-way is left out, so a bar can be missing.)
  expect(bars.length).toBeGreaterThan(2);
  for (const t of bars) {
    const n = (t - (bars[0] ?? 0)) / 0.6;
    expect(n - Math.round(n)).toBeCloseTo(0, 4);
  }
  // version B cannot be edited
  await page.getByTestId("score").focus();
  await page.keyboard.press("C");
  await page.getByLabel("A: your current version").check();
  await expect(page.getByTestId("score-text")).toContainText("Counterpoint: A 4, F 4, B 4, A 4");
  await page.getByTestId("play").click();
});

test("plays with the piano by default, then the chosen sound, and remembers it", async ({
  page,
}) => {
  await enter(page, ["A", "ArrowRight", "F"]);
  await fast(page);
  await expect(page.getByTestId("sound").first()).toHaveValue("piano");
  await page.getByTestId("play").click();
  await expect
    .poll(() => page.evaluate(() => window.__punctusAudio?.sound() ?? null), { timeout: 10_000 })
    .toBe("piano");
  await page.getByTestId("play").click();
  await page.getByTestId("sound").first().selectOption("strings");
  await page.reload();
  await ready(page);
  await expect(page.getByTestId("sound").first()).toHaveValue("strings");
  await page.getByTestId("play").click();
  await expect
    .poll(() => page.evaluate(() => window.__punctusAudio?.sound() ?? null), { timeout: 10_000 })
    .toBe("strings");
  await page.getByTestId("play").click();
});

/** Is the playhead inside the visible part of the score box? */
const playheadInView = (page: Page) =>
  page.evaluate(() => {
    const line = document.querySelector('[data-testid="playhead"]');
    const box = document.querySelector(".score-scroller");
    if (!line || !box) return null;
    const l = line.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    return l.left >= b.left - 1 && l.right <= b.right + 1;
  });
const scrollLeft = (page: Page) =>
  page
    .locator(".score-scroller")
    .first()
    .evaluate((el) => el.scrollLeft);

test("the view follows the playhead across a score wider than the screen", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 900 });
  await ready(page);
  await fast(page);
  await page.getByTestId("play").click();
  await expect(page.getByTestId("playhead")).toHaveAttribute("data-bar", "1");
  const seen: (boolean | null)[] = [];
  let moved = 0;
  // sample through the 11 bars (6.6 s); each sample waits out a page turn (smooth scroll)
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(500);
    if ((await page.getByTestId("playhead").count()) === 0) break;
    seen.push(await playheadInView(page));
    moved = Math.max(moved, await scrollLeft(page));
  }
  expect(moved).toBeGreaterThan(100);
  expect(seen.filter((v) => v === false).length).toBeLessThanOrEqual(1); // at most mid-turn once
});

test("scrolling the score by hand stops the following until the next play", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 900 });
  await ready(page);
  await page.getByRole("slider", { name: /Tempo/ }).fill("60");
  await page.getByTestId("play").click();
  await expect(page.getByTestId("playhead")).toHaveAttribute("data-bar", "1");
  const box = page.locator(".score-scroller").first();
  const b = await box.boundingBox();
  if (!b) throw new Error("no score box");
  // a sideways swipe or trackpad scroll towards the end of the score
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(2000, 0);
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(100);
  // WebKit eases a wheel scroll over several frames: wait until it has come to rest
  let held = -1;
  await expect
    .poll(async () => {
      const prev = held;
      held = await scrollLeft(page);
      return held === prev;
    })
    .toBe(true);
  await page.waitForTimeout(1200);
  expect(await scrollLeft(page)).toBe(held); // not pulled back to bar 1
  await page.getByTestId("play").click(); // stop
  await page.getByTestId("play").click(); // play again: following resumes from the start
  await expect.poll(() => scrollLeft(page)).toBeLessThan(held);
  await page.getByTestId("play").click();
});
