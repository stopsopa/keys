/**
 * Demo 7 - shadow DOM auto: with autoBindShadowDom the library finds open shadow roots itself - present
 * at activation, of components added later, of custom elements defined later.
 */
import { FLAVOURS, count, countLines, expect, logged, openDemo, sourceHas, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`shadowauto ${flavour}: shadow root present at activation`, async ({ page }) => {
    await openDemo(page, flavour, "shadowauto");

    await logged(page, "+ created BUTTON first::alt+1");

    await page.keyboard.press("Alt+Digit1");

    await expect(count(page, "btn-shadow-first")).toHaveText("1");
    await logged(page, "> detect  BUTTON first::alt+1 -> click");

    // label inside of the shadow root, the shadow root in the live html
    await expect(page.getByTestId("btn-shadow-first")).toHaveAttribute("data-shortcut-label", /^(⌥ 1|Alt\+1)$/);
    await sourceHas(page, '<template shadowrootmode="open">');
    await sourceHas(page, 'data-keybinding="first::alt+1"');
  });

  test(`shadowauto ${flavour}: component added and removed later`, async ({ page }) => {
    await openDemo(page, flavour, "shadowauto");

    await logged(page, "+ created BUTTON first::alt+1");

    await page.keyboard.press("Alt+Digit2");

    expect(await countLines(page, "> detect")).toBe(0);

    await page.getByTestId("card-add").click();
    await logged(page, "+ created BUTTON second::alt+2");

    await page.keyboard.press("Alt+Digit2");

    await expect(count(page, "btn-shadow-second")).toHaveText("1");

    await page.getByTestId("card-remove").click();
    await logged(page, "- removed BUTTON second::alt+2");

    await page.keyboard.press("Alt+Digit2");

    expect(await countLines(page, "> detect")).toBe(1);

    // and again: a new component, a new shadow root
    await page.getByTestId("card-add").click();

    await expect.poll(() => countLines(page, "+ created BUTTON second::alt+2")).toBe(2);

    await page.keyboard.press("Alt+Digit2");

    await expect(count(page, "btn-shadow-second")).toHaveText("1");
    expect(await countLines(page, "> detect")).toBe(2);
  });

  test(`shadowauto ${flavour}: custom element defined later`, async ({ page }) => {
    await openDemo(page, flavour, "shadowauto");

    await logged(page, "+ created BUTTON first::alt+1");
    await expect(page.getByTestId("log")).not.toContainText("late::alt+3");

    await page.keyboard.press("Alt+Digit3");

    expect(await countLines(page, "> detect")).toBe(0);

    await page.getByTestId("card-define").click();
    await logged(page, "+ created BUTTON late::alt+3");

    await page.keyboard.press("Alt+Digit3");

    await expect(count(page, "btn-shadow-late")).toHaveText("1");
  });
}
