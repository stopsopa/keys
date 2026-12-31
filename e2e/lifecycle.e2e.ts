/**
 * Demo 8 - lifecycle: nothing works before activate(), second activate() throws, deactivate() stops
 * everything and fires no onRemoved (PLAN.md 4.5).
 */
import { FLAVOURS, count, countLines, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`lifecycle ${flavour}: activate, second activate, deactivate`, async ({ page }) => {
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

    await expect(page.getByTestId("error")).toContainText("keys: activate() called while already active");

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
