/**
 * Demo 2 - dynamic: the registry follows every way of creating / destroying elements (PLAN.md 4.3),
 * including the bulk case: 1000 buttons nested in a wrapper added and removed at once.
 */
import { FLAVOURS, count, countLines, expect, logged, openDemo, sourceHas, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`dynamic ${flavour}: add / remove`, async ({ page }) => {
    await openDemo(page, flavour, "dynamic");

    await page.keyboard.press("Alt+KeyD");

    await page.getByTestId("add").click();
    await logged(page, "+ created BUTTON dyn::alt+d");

    await page.keyboard.press("Alt+KeyD");

    await expect(count(page, "btn-dyn")).toHaveText("1");

    await page.getByTestId("remove").click();
    await logged(page, "- removed BUTTON dyn::alt+d");

    await page.keyboard.press("Alt+KeyD");

    await expect(count(page, "btn-dyn")).toHaveText("1");
    expect(await countLines(page, "> detect")).toBe(1);
  });

  test(`dynamic ${flavour}: attribute added / changed / removed`, async ({ page }) => {
    await openDemo(page, flavour, "dynamic");

    await page.getByTestId("attr-add").click();
    await logged(page, "+ created BUTTON attr::alt+a");

    await sourceHas(page, 'data-keybinding="attr::alt+a">existing button</button>');
    await expect(page.getByTestId("btn-attr")).toHaveAttribute("data-shortcut-label", /^(⌥ A|Alt\+A)$/);

    await page.keyboard.press("Alt+KeyA");

    await expect(count(page, "btn-attr")).toHaveText("1");

    await page.getByTestId("attr-change").click();
    await logged(page, "- removed BUTTON attr::alt+a");
    await logged(page, "+ created BUTTON attr::alt+b");

    await page.keyboard.press("Alt+KeyA");
    await page.keyboard.press("Alt+KeyB");

    await expect(count(page, "btn-attr")).toHaveText("2");

    // the label and the html follow the current value
    await expect(page.getByTestId("btn-attr")).toHaveAttribute("data-shortcut-label", /^(⌥ B|Alt\+B)$/);
    await sourceHas(page, 'data-keybinding="attr::alt+b">existing button</button>');

    await page.getByTestId("attr-remove").click();
    await logged(page, "- removed BUTTON attr::alt+b");

    await expect(page.getByTestId("btn-attr")).not.toHaveAttribute("data-shortcut-label");
    await sourceHas(page, '<button type="button">existing button</button>');

    await page.keyboard.press("Alt+KeyB");

    await expect(count(page, "btn-attr")).toHaveText("2");
  });

  test(`dynamic ${flavour}: moved element produces no events`, async ({ page }) => {
    await openDemo(page, flavour, "dynamic");

    await logged(page, "+ created BUTTON move::alt+m");

    await page.getByTestId("log-clear").click();
    await expect(page.getByTestId("log")).toBeEmpty();

    await page.getByTestId("move").click();
    await expect(page.getByTestId("box-b").getByTestId("btn-move")).toBeVisible();

    // sentinel: a later change is in the log, so the mutations of the move were processed before it
    await page.getByTestId("add").click();
    await logged(page, "+ created BUTTON dyn::alt+d");

    await expect(page.getByTestId("log")).not.toContainText("move::alt+m");

    await page.keyboard.press("Alt+KeyM");

    await expect(count(page, "btn-move")).toHaveText("1");
  });

  test(`dynamic ${flavour}: innerHTML, wrapper, replaceWith, list`, async ({ page }) => {
    await openDemo(page, flavour, "dynamic");

    // innerHTML
    await page.getByTestId("html-add").click();
    await logged(page, "+ created BUTTON html::alt+h");

    await page.keyboard.press("Alt+KeyH");

    await expect(count(page, "btn-html")).toHaveText("1");

    await page.getByTestId("html-clear").click();
    await logged(page, "- removed BUTTON html::alt+h");

    // wrapper: the button is nested, only the wrapper is reported to the observer
    await page.getByTestId("wrapper-add").click();
    await logged(page, "+ created BUTTON wrapped::alt+w");

    await page.keyboard.press("Alt+KeyW");

    await expect(count(page, "btn-wrapped")).toHaveText("1");

    await page.getByTestId("wrapper-remove").click();
    await logged(page, "- removed BUTTON wrapped::alt+w");

    // replaceWith
    await logged(page, "+ created BUTTON old::alt+r");

    await page.keyboard.press("Alt+KeyR");

    await expect(count(page, "btn-old")).toHaveText("1");

    await page.getByTestId("replace").click();
    await logged(page, "- removed BUTTON old::alt+r");
    await logged(page, "+ created BUTTON new::alt+n");

    await page.keyboard.press("Alt+KeyR");
    await page.keyboard.press("Alt+KeyN");

    await expect(count(page, "btn-old")).toHaveText("1");
    await expect(count(page, "btn-new")).toHaveText("1");

    // list
    await page.getByTestId("list-add").click();
    await page.getByTestId("list-add").click();
    await logged(page, "+ created BUTTON item-1::alt+1");
    await logged(page, "+ created BUTTON item-2::alt+2");

    await page.getByTestId("list-remove-first").click();
    await logged(page, "- removed BUTTON item-1::alt+1");

    await expect(page.getByTestId("log")).not.toContainText("- removed BUTTON item-2::alt+2");

    await page.keyboard.press("Alt+Digit2");
    await logged(page, "> detect  BUTTON item-2::alt+2 -> click");
  });

  test(`dynamic ${flavour}: bulk, 1000 nested buttons added and removed at once`, async ({ page }) => {
    await openDemo(page, flavour, "dynamic");

    await logged(page, "+ created BUTTON move::alt+m");

    await page.getByTestId("log-clear").click();
    await expect(page.getByTestId("log")).toBeEmpty();

    await page.getByTestId("bulk-add").click();
    await logged(page, "+ created BUTTON bulk-1000::ctrl+shift+b");

    expect(await countLines(page, "+ created BUTTON bulk-")).toBe(1000);
    expect(await countLines(page, "- removed")).toBe(0);

    await page.getByTestId("bulk-remove").click();
    await logged(page, "- removed BUTTON bulk-1000::ctrl+shift+b");

    expect(await countLines(page, "- removed BUTTON bulk-")).toBe(1000);
    expect(await countLines(page, "+ created BUTTON bulk-")).toBe(1000);
  });
}
