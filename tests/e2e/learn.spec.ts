// The Learn section: lessons open from the top navigation, examples play, drills give feedback,
// and leaving for Practice keeps the exercise in progress. Axe covers the lesson page too.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { enter, ready, chooseCounterpoint } from "./support";

test("a lesson opens, its examples engrave and its drill answers", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Learn" }).click();
  await expect(page).toHaveURL(/#learn$/);
  await expect(page.getByTestId("unit-1")).toContainText("Intervals");
  await page.getByRole("button", { name: "1.2 Major, minor and perfect" }).click();
  await expect(page).toHaveURL(/#learn\/1\.2$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.2 Major, minor and perfect");
  await expect(page.getByTestId("draft-note")).toBeVisible();
  await expect(page.getByTestId("ex-1.2-thirds").locator("svg").first()).toBeVisible();

  // the example plays all six notes: E4 over C4, F4 over D4, Eb4 over C4
  await page.getByTestId("ex-1.2-thirds").getByRole("button", { name: "Play" }).click();
  await expect
    .poll(async () =>
      page.evaluate(() =>
        [...new Set((window.__punctusAudio?.log ?? []).map((e) => e.midi))].sort(),
      ),
    )
    .toEqual([60, 62, 63, 64, 65]);

  const drill = page.getByTestId("drill-1.2-0");
  await expect(drill).toContainText("Question 1 of 8");
  await drill.locator(".options button").first().click();
  await expect(drill.getByRole("status")).toContainText(/Correct|Not quite/);
  await drill.getByRole("button", { name: "Next question" }).click();
  await expect(drill).toContainText("Question 2 of 8");

  // an ear drill hides the notes until it is answered
  const ear = page.getByTestId("drill-1.2-1");
  await expect(ear.locator("svg")).toHaveCount(0);
  await ear.locator(".options button").first().click();
  await expect(ear.locator("svg").first()).toBeVisible();

  await page.getByRole("button", { name: /1\.3 Compound/ }).click();
  await expect(page).toHaveURL(/#learn\/1\.3$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.2 Major, minor and perfect");
});

test("a melody lesson shows good and weak lines, and the weak-spot drill explains its answer", async ({
  page,
}) => {
  await page.goto("/#learn/2.2");
  await expect(page.getByTestId("ex-2.2-recovered")).toContainText("✓ Good");
  await expect(page.getByTestId("ex-2.2-unrecovered")).toContainText("✗ Weak");
  const drill = page.getByTestId("drill-2.2-0");
  await expect(drill).toContainText("Line 1 of 6");
  await drill.locator(".options button").first().click();
  await expect(drill.getByRole("status")).toContainText(/Notes? \d/);
  await page.goto("/#learn");
  await expect(page.getByTestId("unit-3")).toContainText("3.2 The shape of a cantus");
});

test("a first-species lesson labels the motions and its motion drill names them", async ({
  page,
}) => {
  await page.goto("/#learn/4.2");
  const ex = page.getByTestId("ex-4.2-four");
  for (const label of ["par", "obl", "con", "sim"]) await expect(ex).toContainText(label);
  await expect(ex).toContainText("✓ Good");
  const drill = page.getByTestId("drill-4.2-0");
  await expect(drill).toContainText("(two voices, two bars)");
  await drill.locator(".options button").first().click();
  await expect(drill.getByRole("status")).toContainText(/Correct|Not quite: it is \w+ motion/);
  await page.goto("/#learn/4.4");
  await expect(page.getByTestId("ex-4.4-fifth")).toContainText("✗ Weak");
  await expect(page.getByRole("button", { name: "5.1 Two notes against one →" })).toBeVisible();
});

test("the Learn page suggests the lesson for the errors made in the exercises", async ({
  page,
}) => {
  await page.goto("/");
  await page.selectOption("select", "cf1");
  await chooseCounterpoint(page, "above");
  await ready(page);
  await page.getByRole("button", { name: "Learn" }).click();
  await expect(page.getByTestId("unit-1")).toBeVisible();
  await expect(page.getByTestId("suggestions")).toHaveCount(0);

  await page.getByRole("button", { name: "Practice" }).click();
  await enter(page, "D5 A4 C5 B4 D5 C5 E5 D5 C5 D5"); // C natural in bar 9: no leading tone
  // the work is saved after a short pause; reopen Learn until the suggestion is there
  await expect(async () => {
    await page.getByRole("button", { name: "Practice" }).click();
    await page.getByRole("button", { name: "Learn" }).click();
    await expect(page.getByTestId("suggestions")).toContainText("4.4 The cadence", {
      timeout: 500,
    });
  }).toPass();
  await page.getByTestId("suggestions").getByRole("button", { name: "4.4 The cadence" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4.4 The cadence");
});

test("Practice and Learn switch without losing the exercise", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Punctus" })).toBeVisible();
  await page.getByRole("button", { name: "Learn" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Punctus" })).toBeHidden();
  await page.getByRole("button", { name: "Practice" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Punctus" })).toBeVisible();
  await page.goto("/#learn/1.4");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.4 Consonance and dissonance");
});

for (const theme of ["light", "dark"] as const) {
  test(`a lesson has no WCAG A/AA violations found automatically, ${theme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/#learn/1.4");
    await expect(page.getByTestId("ex-1.4-classes").locator("svg").first()).toBeVisible();
    await page.getByTestId("drill-1.4-0").locator(".options button").first().click();
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
    // a lesson with good and weak lines and an answered weak-spot drill
    await page.goto("/#learn/2.2");
    await expect(page.getByTestId("ex-2.2-unrecovered").locator("svg").first()).toBeVisible();
    await page.getByTestId("drill-2.2-0").locator(".options button").first().click();
    const r2 = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      r2.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    ).toEqual([]);
  });
}

test("second-species lessons engrave half notes and the opening rest, and play them", async ({
  page,
}) => {
  await page.goto("/#learn/5.1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("5.1 Two notes against one");
  const ex = page.getByTestId("ex-5.1-whole");
  await expect(ex).toContainText("✓ Good");
  // 17 half notes, the rest and the final whole note, plus 10 cantus notes
  await expect(ex.locator("svg .vf-stavenote")).toHaveCount(29);
  await ex.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(async () => page.evaluate(() => (window.__punctusAudio?.log ?? []).length), {
      timeout: 15000,
    })
    .toBeGreaterThanOrEqual(28);
  await page.goto("/#learn/5.2");
  await expect(page.getByTestId("ex-5.2-neighbour")).toContainText("✗ Weak");
  await page.goto("/#learn/5.3");
  await expect(page.getByTestId("ex-5.3-saved")).toContainText("✓ Good");
  await expect(page.getByRole("button", { name: /5\.4 Three notes against one/ })).toBeVisible();
  // 3:1: Fux's Fig.46 in 3/2, three half notes a bar over dotted whole notes
  await page.goto("/#learn/5.4");
  const fux = page.getByTestId("ex-5.4-fux");
  await expect(fux.locator("svg .vf-stavenote")).toHaveCount(8);
  await expect(fux.locator("svg .vf-timesignature")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /6\.1 Four notes against one/ })).toBeVisible();
});

test("third-species lessons engrave quarter notes", async ({ page }) => {
  await page.goto("/#learn/6.1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("6.1 Four notes against one");
  const ex = page.getByTestId("ex-6.1-whole");
  await expect(ex).toContainText("✓ Good");
  // the rest, 36 quarters and the final whole note, plus 10 cantus notes
  await expect(ex.locator("svg .vf-stavenote")).toHaveCount(47);
  await page.goto("/#learn/6.2");
  await expect(page.getByTestId("ex-6.2-lower")).toContainText("✓ Good");
  await expect(page.getByTestId("ex-6.2-upper")).toContainText("✗ Weak");
  await page.goto("/#learn/6.3");
  await expect(page.getByTestId("ex-6.3-near")).toContainText("✗ Weak");
});

test("fourth-species lessons engrave ties and lead to the exercises", async ({ page }) => {
  await page.goto("/#learn/7.1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("7.1 Syncopation");
  const ex = page.getByTestId("ex-7.1-whole");
  await expect(ex).toContainText("✓ Good");
  // eight ties: every second half but the last is held over
  await expect(ex.locator("svg path.tie")).toHaveCount(8);
  await page.goto("/#learn/7.2");
  await expect(page.getByTestId("ex-7.2-sevensix")).toContainText("✓ Good");
  await expect(page.getByTestId("ex-7.2-unprepared")).toContainText("✗ Weak");
  await page.goto("/#learn/7.3");
  await expect(page.getByTestId("ex-7.3-suspended")).toContainText("✗ Weak");
  await expect(page.getByRole("button", { name: /8\.1 Mixing the values/ })).toBeVisible();
});

test("fifth-species lessons engrave mixed values and lead to the exercises", async ({ page }) => {
  await page.goto("/#learn/8.1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("8.1 Mixing the values");
  const ex = page.getByTestId("ex-8.1-whole");
  await expect(ex).toContainText("✓ Good");
  await expect(ex.locator("svg path.tie")).toHaveCount(6);
  await page.goto("/#learn/8.2");
  await expect(page.getByTestId("ex-8.2-anticipation")).toContainText("✓ Good");
  await expect(page.getByTestId("ex-8.2-decoration-dissonant")).toContainText("✗ Weak");
  await page.goto("/#learn/8.3");
  await expect(page.getByTestId("ex-8.3-cadence-below")).toContainText("✓ Good");
  await expect(page.getByRole("button", { name: /9\.1 The frame under the line/ })).toBeVisible();
});

test("linking lessons show a frame through the species, and the frame drill explains", async ({
  page,
}) => {
  await page.goto("/#learn/9.1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("9.1 The frame under the line");
  for (const id of [
    "ex-9.1-frame",
    "ex-9.1-second",
    "ex-9.1-third",
    "ex-9.1-fourth",
    "ex-9.1-fifth",
  ])
    await expect(page.getByTestId(id)).toContainText("✓ Good");
  const drill = page.getByTestId("drill-9.1-0");
  await expect(drill).toContainText("Question 1 of 8");
  await expect(drill.locator("svg").first()).toBeVisible();
  await drill.locator(".options button").first().click();
  await expect(drill.getByRole("status")).toContainText(/Correct|Not quite/);
  await expect(drill.getByRole("status")).toContainText("The frame of this bar is");
  await page.goto("/#learn/9.2");
  await expect(page.getByTestId("ex-9.2-displaced")).toContainText("✗ Weak");
  await expect(page.getByTestId("ex-9.2-reduced")).toContainText("✓ Good");
  // three voices follow, the last unit of Course A
  await expect(page.getByRole("button", { name: /13\.1 Three voices in the modes/ })).toBeVisible();
});

test("the modes lesson shows the six modes and the mode drill explains its answer", async ({
  page,
}) => {
  await page.goto("/#learn/3.3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3.3 The modes");
  for (const m of ["d", "e", "f", "g", "a", "c", "d-on-g"])
    await expect(page.getByTestId(`ex-3.3-${m}`).locator("svg").first()).toBeVisible();
  const drill = page.getByTestId("drill-3.3-0");
  await expect(drill).toContainText("Question 1 of 8");
  await expect(drill).toContainText("Which mode is it?");
  await expect(drill.locator(".options button")).toHaveCount(6);
  await drill.locator(".options button").first().click();
  await expect(drill.getByRole("status")).toContainText(/Correct|Not quite/);
  await expect(drill.getByRole("status")).toContainText("semitones fall between");
});

test("a self-test marks each answer and explains it, then gives the score", async ({ page }) => {
  await page.goto("/#learn/10.7");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "10.7 Self-test: chapters 2 and 3",
  );
  const drill = page.getByTestId("drill-10.7-0");
  await expect(drill).toContainText("Question 1 of 10");
  await expect(drill).toContainText("perfect fourth");
  await expect(drill.locator(".options button")).toHaveCount(4);
  await expect(drill.locator("svg")).toHaveCount(0);
  for (let i = 0; i < 10; i++) {
    await drill.locator(".options button").first().click();
    await expect(drill.getByRole("status")).toContainText(/Correct|Not quite: the answer is/);
    await drill.getByRole("button", { name: /Next question|See your result/ }).click();
  }
  await expect(drill.getByRole("status")).toContainText(/You got \d+ of 10 right/);
});

test("a lesson's margins carry its terms and references", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/#learn/5.1");
  const first = page.locator(".lesson .prose").first();
  await expect(first.getByTestId("gloss")).toHaveText(/second species.*downbeat.*weak beat/);
  const ref = first.getByTestId("margin-ref").first();
  await expect(ref).toHaveText("(Fux/Mann p.41)", { useInnerText: false });
  // the reference sits in the right margin, beside the text, not in it
  const [p, r] = await Promise.all([first.boundingBox(), ref.boundingBox()]);
  expect(r!.x).toBeGreaterThan(p!.x + p!.width);
  // the gloss in the left margin
  const g = await first.getByTestId("gloss").boundingBox();
  expect(g!.x + g!.width).toBeLessThan(p!.x);

  // on a phone the reference stays in its parentheses and the gloss is left out
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(first.getByTestId("gloss")).toBeHidden();
  const [p2, r2] = await Promise.all([first.boundingBox(), ref.boundingBox()]);
  expect(r2!.x + r2!.width).toBeLessThanOrEqual(p2!.x + p2!.width + 1);
  await expect(first).toContainText("the cantus (Fux/Mann p.41).");
});

test("a florid example is drawn in its own values, its eighths beamed by the beat", async ({
  page,
}) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "8.1 Mixing the values" }).click();
  const ex = page.getByTestId("ex-8.1-whole");
  await ex.scrollIntoViewIfNeeded();
  // three notes in a bar made this read as 3:1 once: a 3/2 time signature and dotted values
  await expect(ex.locator(".vf-timesignature")).toHaveCount(0);
  // its pairs of eighths share a beam, as printed music has them, rather than flags
  await expect(ex.locator(".vf-beam")).not.toHaveCount(0);
  await expect(ex.locator(".vf-flag")).toHaveCount(0);
});
