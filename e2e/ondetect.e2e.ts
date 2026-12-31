/**
 * Demo 4 - onDetect: "click", null (cancel), "focus" and the pair onCreated (focus) + null + Enter.
 */
import { FLAVOURS, count, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`ondetect ${flavour}: click, cancel, focus`, async ({ page }) => {
    await openDemo(page, flavour, "ondetect");

    await logged(page, "+ created BUTTON focus::alt+f");

    await page.keyboard.press("Alt+KeyD");

    await expect(count(page, "btn-default")).toHaveText("1");
    await logged(page, "> detect  BUTTON default::alt+d -> click");

    await page.keyboard.press("Alt+KeyC");

    await logged(page, "> detect  BUTTON cancel::alt+c -> null");
    await expect(count(page, "btn-cancel")).toHaveText("0");

    await page.keyboard.press("Alt+KeyF");

    await logged(page, "> detect  BUTTON focus::alt+f -> focus");
    await expect(page.getByTestId("btn-focus")).toBeFocused();
    await expect(count(page, "btn-focus")).toHaveText("0");
  });

  test(`ondetect ${flavour}: focused in onCreated, Enter makes the natural click`, async ({ page }) => {
    await openDemo(page, flavour, "ondetect");

    await page.getByTestId("show-enter").click();
    await logged(page, "+ created BUTTON enter::alt+e");

    await expect(page.getByTestId("btn-enter")).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(count(page, "btn-enter")).toHaveText("1");

    await page.keyboard.press("Alt+KeyE");

    await logged(page, "> detect  BUTTON enter::alt+e -> null");
    await expect(count(page, "btn-enter")).toHaveText("1");

    await page.getByTestId("hide-enter").click();
    await logged(page, "- removed BUTTON enter::alt+e");
  });
}
