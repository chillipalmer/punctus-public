import { expect, test, type Page } from "@playwright/test";
import { chooseCounterpoint } from "./support";

const ready = async (page: Page) => {
  await expect(page.locator(".score-canvas")).toHaveAttribute("data-ready", "true");
};

const scoreText = (page: Page) => page.getByTestId("score-text").textContent();
const counterpoint = async (page: Page) =>
  /Counterpoint: ([^.]*)\./.exec((await scoreText(page)) ?? "")?.[1]?.split(", ") ?? [];

/** Centre of an element in page pixels. */
const centre = async (page: Page, selector: string) => {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** One staff space in page pixels (the slot boxes are three spaces tall). */
const spacePx = async (page: Page) => {
  const box = await page.locator("[data-slot]").first().boundingBox();
  if (!box) throw new Error("no slot");
  return box.height / 3;
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await ready(page);
});

test("VexFlow draws every notehead where the layout puts it", async ({ page }) => {
  const options = await page
    .locator(".picker select")
    .first()
    .locator("option")
    .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  for (const id of options) {
    for (const pos of ["above", "below"]) {
      await page.selectOption("select", id);
      await chooseCounterpoint(page, pos as "above" | "below");
      await page.getByTestId("score").focus();
      // a few notes in the counterpoint, one with an accidental
      for (const k of ["A", "ArrowRight", "C", "Shift+ArrowUp", "ArrowRight", "E"])
        await page.keyboard.press(k);
      await ready(page);
      const offsets = await page.evaluate(() =>
        [...document.querySelectorAll<SVGCircleElement>("[data-anchor]")].map((a) => {
          const head = document.querySelector(`#vf-ev-${a.dataset.anchor} .vf-notehead text`);
          const r = a.getBoundingClientRect();
          const q = head?.getBoundingClientRect();
          if (!q) return { id: a.dataset.anchor, dx: Infinity, dy: Infinity };
          return {
            id: a.dataset.anchor,
            dx: q.x + q.width / 2 - (r.x + r.width / 2),
            dy: q.y + q.height / 2 - (r.y + r.height / 2),
          };
        }),
      );
      expect(offsets.length, `${id} ${pos}`).toBeGreaterThan(8);
      for (const o of offsets) {
        expect(Math.abs(o.dx), `${id} ${pos} ${o.id} x`).toBeLessThan(1.5);
        // the glyph box is taller than the notehead, so allow a little more in y
        expect(Math.abs(o.dy), `${id} ${pos} ${o.id} y`).toBeLessThan(3);
      }
    }
  }
});

test("clicking or tapping an empty bar places a note where it lands", async ({
  page,
  isMobile,
}) => {
  const slot = await centre(page, "[data-slot=cpt4]");
  // the slot box is centred on the middle line: B4 on the treble staff
  if (isMobile) await page.touchscreen.tap(slot.x, slot.y);
  else await page.mouse.click(slot.x, slot.y);
  await expect(page.getByTestId("status")).toContainText("Bar 4 of 11, counterpoint: B 4.");
  expect((await counterpoint(page))[3]).toBe("B 4");
});

test("dragging a note moves it by staff steps", async ({ page, isMobile }) => {
  await page.getByTestId("score").focus();
  await page.keyboard.press("A"); // bar 1: A4
  await ready(page);
  const from = await centre(page, "[data-anchor=cpt1]");
  const space = await spacePx(page);
  const to = { x: from.x, y: from.y - space * 1.5 }; // three steps up: D5
  if (isMobile) {
    const cdp = await page.context().newCDPSession(page);
    const touch = async (
      type: "touchStart" | "touchMove" | "touchEnd",
      p: { x: number; y: number } | null,
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [],
      });
    await touch("touchStart", from);
    for (let i = 1; i <= 6; i++)
      await touch("touchMove", { x: from.x, y: from.y + ((to.y - from.y) * i) / 6 });
    await touch("touchEnd", null);
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await expect(page.locator(".ghost")).toBeVisible();
    await page.mouse.up();
  }
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect((await counterpoint(page))[0]).toBe("D 5");
  await expect(page.getByTestId("status")).toContainText("Interval: perfect octave.");
});

test("a tap on a note without dragging only selects it", async ({ page, isMobile }) => {
  await page.getByTestId("score").focus();
  for (const k of ["A", "ArrowRight", "F"]) await page.keyboard.press(k);
  await ready(page);
  const note = await centre(page, "[data-anchor=cpt1]");
  if (isMobile) await page.touchscreen.tap(note.x, note.y);
  else await page.mouse.click(note.x, note.y);
  await expect(page.getByTestId("status")).toContainText("Bar 1 of 11, counterpoint: A 4.");
  expect((await counterpoint(page)).slice(0, 2)).toEqual(["A 4", "F 4"]);
});

test("keyboard entry, accidentals, delete, undo and redo", async ({ page }) => {
  await page.getByTestId("score").focus();
  const keys = ["A", "ArrowRight", "F", "ArrowUp", "ArrowRight", "C", "Shift+ArrowUp"];
  for (const k of keys) await page.keyboard.press(k);
  expect((await counterpoint(page)).slice(0, 3)).toEqual(["A 4", "G 4", "C sharp 5"]);
  await expect(page.getByTestId("status")).toContainText("C sharp 5");

  await page.keyboard.press("Shift+ArrowUp");
  await expect(page.getByTestId("status")).toContainText("at most one sharp or flat");

  await page.keyboard.press("Delete");
  expect((await counterpoint(page))[2]).toBe("empty");
  await page.keyboard.press("Control+z");
  expect((await counterpoint(page))[2]).toBe("C sharp 5");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  expect((await counterpoint(page)).slice(0, 3)).toEqual(["A 4", "G 4", "empty"]);
  await page.keyboard.press("Control+Shift+z");
  await page.keyboard.press("Control+y");
  expect((await counterpoint(page)).slice(0, 3)).toEqual(["A 4", "G 4", "C sharp 5"]);
});

test("the toolbar edits the selected bar", async ({ page }) => {
  await page.getByRole("button", { name: "Step up" }).click(); // an empty bar gets a starting note
  const first = (await counterpoint(page))[0];
  expect(first).not.toBe("empty");
  const sharp = page.getByRole("button", { name: "Sharp (press again for natural)" });
  const flat = page.getByRole("button", { name: "Flat (press again for natural)" });
  await sharp.click();
  expect((await counterpoint(page))[0]).toContain("sharp");
  await sharp.click(); // a second press returns to natural
  expect((await counterpoint(page))[0]).toBe(first);
  await flat.click();
  expect((await counterpoint(page))[0]).toContain("flat");
  await flat.click();
  expect((await counterpoint(page))[0]).toBe(first);
  await page.getByRole("button", { name: "Undo" }).click();
  expect((await counterpoint(page))[0]).toContain("flat");
  await page.getByRole("button", { name: "Next bar" }).click();
  await expect(page.getByTestId("status")).toContainText("Bar 2 of 11");
});

test("the cantus cannot be changed", async ({ page, isMobile }) => {
  const before = await scoreText(page);
  const note = await centre(page, "[data-anchor=cf5]");
  if (isMobile) await page.touchscreen.tap(note.x, note.y);
  else await page.mouse.click(note.x, note.y);
  await expect(page.getByTestId("status")).toContainText(
    "The cantus is given and cannot be changed.",
  );
  expect(await scoreText(page)).toBe(before);
});
