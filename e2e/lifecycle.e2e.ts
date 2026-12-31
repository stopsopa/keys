/**
 * Demo 9 - lifecycle: nothing works before activate(), second activate() is ignored with a console.log, deactivate() stops
 * everything and fires no onRemoved (PLAN.md 4.5).
 */
import { FLAVOURS, count, countLines, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`lifecycle ${flavour}: activate, second activate, deactivate`, async ({ page }) => {
    const consoleLines: string[] = [];

    page.on("console", (message) => consoleLines.push(message.text()));

    await openDemo(page, flavour, "lifecycle");

    await expect(page.getByTestId("state-active")).toHaveText("inactive");

    await page.keyboard.press("Alt+KeyP");

    await expect(count(page, "btn-ping")).toHaveText("0");
    await expect(page.getByTestId("log")).toBeEmpty();

    await page.getByTestId("btn-activate").click();
    await logged(page, "+ created BUTTON ping::alt+p");
    await expect(page.getByTestId("state-active")).toHaveText("active");

    await page.keyboard.press("Alt+KeyP");

    await expect(count(page, "btn-ping")).toHaveText("1");

    await page.getByTestId("btn-activate").click();

    await expect(page.getByTestId("error")).toContainText("second activate() ignored");
    expect(consoleLines.filter((line) => line.includes("keys: activate() called while already active"))).toHaveLength(
      1,
    );

    // nothing was started again: the element was not announced a second time
    expect(await countLines(page, "+ created BUTTON ping::alt+p")).toBe(1);

    // still one handler: one press = one click
    await page.keyboard.press("Alt+KeyP");

    await expect(count(page, "btn-ping")).toHaveText("2");

    await page.getByTestId("btn-deactivate").click();
    await expect(page.getByTestId("state-active")).toHaveText("inactive");

    await page.keyboard.press("Alt+KeyP");

    await expect(count(page, "btn-ping")).toHaveText("2");
    expect(await countLines(page, "- removed")).toBe(0);

    await page.getByTestId("btn-activate").click();
    await expect(page.getByTestId("state-active")).toHaveText("active");

    await page.keyboard.press("Alt+KeyP");

    await expect(count(page, "btn-ping")).toHaveText("3");
    expect(await countLines(page, "+ created BUTTON ping::alt+p")).toBe(2);
  });
}
