/** Columns of the demo pages: live html of the examples, snippet, tooltip with the current shortcut. */
import { readFileSync } from "node:fs";

import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { both, click, editorValue, hoverTip } from "./helpers.ts";

const tip = (page: Page) => page.locator("#shortcut-tip");

both("dynamic", "html now follows the changes", async (page) => {
  const attr = () => editorValue(page, "html-attr");

  await expect.poll(attr).toContain("attribute: alt+a / alt+b</button>");
  expect(await attr()).not.toContain("data-keybinding");
  await click(page, "attr-add");
  await expect.poll(attr).toContain('data-keybinding="attr::alt+a"');
  await click(page, "attr-change");
  await expect.poll(attr).toContain('data-keybinding="attr::alt+b"');
  await click(page, "attr-remove");
  await expect.poll(attr).not.toContain("data-keybinding");

  await click(page, "bulk-add");
  await expect.poll(() => editorValue(page, "html-bulk")).toContain("<!-- ... 997 more -->");
});

both("dynamic", "editors are rendered, hover highlights the html", async (page) => {
  await expect(page.getByTestId("html-replace").locator(".ace_line").first()).toBeVisible();

  await page.getByTestId("btn-one").hover();
  await expect(page.getByTestId("html-replace").locator(".ace_marker-layer .ace_selection")).not.toHaveCount(0);
});

both("dynamic", "tooltip shows the current shortcut", async (page) => {
  const hover = () => hoverTip(page, "btn-attr", tip(page));

  await hover();
  await expect(tip(page)).toHaveText("no shortcut");
  await click(page, "attr-add");
  await hover();
  await expect(tip(page)).toHaveText(/^(Alt\+A|⌥ A)$/);
  await click(page, "attr-change");
  await hover();
  await expect(tip(page)).toHaveText(/^(Alt\+B|⌥ B)$/);
  await expect(tip(page)).toHaveCSS("background-color", "rgb(0, 0, 0)");
});

both("ondetect", "tooltip on an input", async (page) => {
  await hoverTip(page, "input-focus", tip(page));
  await expect(tip(page)).toHaveText(/^(Alt\+I|⌥ I)$/);
});

both("webcomponents", "tooltip and html of the shadow root", async (page) => {
  expect(await editorValue(page, "html-card")).toContain('<template shadowrootmode="open">');

  await hoverTip(page, "btn-shadow", page.getByTestId("card").locator("#tip"));
  await expect(page.getByTestId("card").locator("#tip")).toHaveText(/^(Alt\+I|⌥ I)$/);
});

both("disabled", "wide screen: controls, example, html and log side by side", async (page) => {
  await page.setViewportSize({ width: 1920, height: 1000 });

  const section = page.locator('[data-section="disabled"]');

  const boxes = [];

  for (const column of [
    section.locator(".controls"),
    section.locator(".example"),
    section.locator(".code"),
    page.getByTestId("log"),
  ]) {
    boxes.push((await column.boundingBox())!);
  }

  for (let i = 1; i < boxes.length; i += 1) {
    expect(boxes[i].x).toBeGreaterThanOrEqual(boxes[i - 1].x + boxes[i - 1].width);
  }

  expect(boxes[3].x + boxes[3].width).toBeGreaterThan(1850);

  // JavaScript: the same column as the html, below it
  const snippet = (await page.locator(".snippet .code").boundingBox())!;

  expect(Math.abs(snippet.x - boxes[2].x)).toBeLessThan(1);
  expect(Math.abs(snippet.width - boxes[2].width)).toBeLessThan(1);
  expect(snippet.y).toBeGreaterThan(boxes[2].y + boxes[2].height);

  await page.getByTestId("toggle-disabled").check();
  await expect.poll(() => editorValue(page, "html-disabled")).toMatch(/\sdisabled(\s|>)/);
});

both("dynamic", "log: 2/3 of the window, always scrolled to the newest line", async (page) => {
  await page.setViewportSize({ width: 1600, height: 900 });

  const log = page.getByTestId("log");

  const box = (await log.boundingBox())!;

  expect(Math.abs(box.height - 600)).toBeLessThan(2);
  // the whole log is on the screen without scrolling the page
  expect(box.y + box.height).toBeLessThanOrEqual(900);

  const fromBottom = () => log.evaluate((el) => Math.round(el.scrollHeight - el.clientHeight - el.scrollTop));

  await click(page, "bulk-add");
  await expect(log).toContainText("bulk-999::");
  expect(await log.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect.poll(fromBottom).toBeLessThanOrEqual(1);

  // also after the user scrolled up
  await log.evaluate((el) => el.scrollTo(0, 0));
  await page.keyboard.press("Alt+KeyM");
  await expect(log).toContainText("> detect  BUTTON move::alt+m");
  await expect.poll(fromBottom).toBeLessThanOrEqual(1);
});

for (const demo of [
  "static",
  "dynamic",
  "disabled",
  "ondetect",
  "modal",
  "webcomponents",
  "autoshadow",
  "inputs",
  "lifecycle",
]) {
  both(demo, "source: real file with the code writing to the log, helpers unfolded on demand", async (page) => {
    const isReact = page.url().includes("/react/");

    const ext = isReact ? "tsx" : "ts";

    const own = `${demo}.${ext}`;

    await expect(page.getByTestId(`source-${own}`).locator(".ace_line").first()).toBeVisible();

    const real = readFileSync(`demo/${isReact ? "react" : "vanilla"}/${own}`, "utf8");

    expect(await editorValue(page, `source-${own}`)).toBe(real.trimEnd());

    for (const text of ["activate({", "`+ created ", "`- removed ", "`> detect  "]) {
      expect(real).toContain(text);
    }

    await click(page, `summary-common.${ext}`);
    await expect(page.getByTestId(`source-common.${ext}`).locator(".ace_line").first()).toBeVisible();
  });
}
