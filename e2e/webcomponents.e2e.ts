/**
 * Demo 6 - web components: slotted button is tracked, button in the shadow root only with roots (PLAN.md 4.3).
 */
import { FLAVOURS, count, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`webcomponents ${flavour}: shadow root ignored without roots, tracked with it`, async ({ page }) => {
    await openDemo(page, flavour, "webcomponents");

    await logged(page, "+ created BUTTON slotted::alt+s");
    await expect(page.getByTestId("state-roots")).toHaveText("without roots");
    await expect(page.getByTestId("log")).not.toContainText("shadow::alt+w");

    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-slotted")).toHaveText("1");

    await page.keyboard.press("Alt+KeyW");

    await expect(count(page, "btn-shadow")).toHaveText("0");

    await page.getByTestId("toggle-roots").click();
    await expect(page.getByTestId("state-roots")).toHaveText("with roots");
    await logged(page, "+ created BUTTON shadow::alt+w");

    await page.keyboard.press("Alt+KeyW");

    await expect(count(page, "btn-shadow")).toHaveText("1");
    await logged(page, "> detect  BUTTON shadow::alt+w -> click");

    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-slotted")).toHaveText("2");

    // and back
    await page.getByTestId("toggle-roots").click();
    await expect(page.getByTestId("state-roots")).toHaveText("without roots");

    await page.keyboard.press("Alt+KeyW");

    await expect(count(page, "btn-shadow")).toHaveText("1");
  });
}
