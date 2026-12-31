/**
 * Demo 5 - modal: the same shortcut on the page and in the modal, the open modal wins (PLAN.md 4.1).
 */
import { FLAVOURS, count, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`modal ${flavour}: page button, then modal button, then page button again`, async ({ page }) => {
    await openDemo(page, flavour, "modal");

    await logged(page, "+ created BUTTON page::alt+s");
    await logged(page, "+ created BUTTON modal::alt+s");
    await logged(page, "+ created BUTTON close::alt+c");

    // closed: the button in the modal is not visible, the page one gets the press
    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-page-save")).toHaveText("1");
    await expect(count(page, "btn-modal-save")).toHaveText("0");

    // opened by its shortcut
    await page.keyboard.press("Alt+KeyO");

    await expect(page.getByTestId("btn-modal-save")).toBeVisible();

    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-modal-save")).toHaveText("1");
    await expect(count(page, "btn-page-save")).toHaveText("1");
    await logged(page, "> detect  BUTTON modal::alt+s -> click");

    // shortcut of the page is blocked while the modal is open
    await page.keyboard.press("Alt+KeyO");

    await expect(count(page, "btn-open")).toHaveText("1");

    // closed by the shortcut of the button inside
    await page.keyboard.press("Alt+KeyC");

    await expect(page.getByTestId("btn-modal-save")).toBeHidden();

    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-page-save")).toHaveText("2");
    await expect(count(page, "btn-modal-save")).toHaveText("1");
  });
}
