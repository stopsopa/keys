/**
 * Demo 1 - static: elements present from the start are found by the initial scan, shortcuts click them.
 */
import { FLAVOURS, count, expect, logged, openDemo, sourceHas, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  test(`static ${flavour}: initial scan and clicks`, async ({ page }) => {
    await openDemo(page, flavour, "static");

    await logged(page, "+ created BUTTON save::alt+s");
    await logged(page, "+ created BUTTON open::alt+o|ctrl+shift+o");
    await logged(page, "+ created A link::alt+l");
    await logged(page, "+ created BUTTON g");

    // black label with the current shortcut on the element, text from formatShortcut()
    await expect(page.getByTestId("btn-save")).toHaveAttribute("data-shortcut-label", /^(⌥ S|Alt\+S)$/);

    // live html of the elements, without the mechanics of the demo
    await sourceHas(page, '<button type="button" data-keybinding="save::alt+s">Save</button>');

    await page.keyboard.press("Alt+KeyS");

    await expect(count(page, "btn-save")).toHaveText("1");
    await logged(page, "> detect  BUTTON save::alt+s -> click");

    // alternatives: any of them triggers the element
    await page.keyboard.press("Alt+KeyO");
    await page.keyboard.press("Control+Shift+KeyO");

    await expect(count(page, "btn-open")).toHaveText("2");

    // plain letter
    await page.keyboard.press("KeyG");

    await expect(count(page, "btn-plain")).toHaveText("1");

    // other counters untouched
    await expect(count(page, "btn-save")).toHaveText("1");
  });

  test(`static ${flavour}: link is clicked, the hash changes`, async ({ page }) => {
    await openDemo(page, flavour, "static");

    await logged(page, "+ created A link::alt+l");

    await page.keyboard.press("Alt+KeyL");

    await expect(page).toHaveURL(/#pressed$/);
    await expect(count(page, "link-pressed")).toHaveText("1");
  });

  test(`static ${flavour}: reachable from the homepage, twin and navigation linked`, async ({ page }) => {
    await page.goto("");

    await page.getByTestId(`link-static-${flavour}`).click();

    await expect(page).toHaveURL(new RegExp(`demo/${flavour}/static\\.html$`));
    await logged(page, "+ created BUTTON save::alt+s");

    await page.getByTestId("nav-dynamic").click();

    await expect(page).toHaveURL(new RegExp(`demo/${flavour}/dynamic\\.html$`));

    await page.getByTestId("nav-twin").click();

    await expect(page).toHaveURL(new RegExp(`demo/${flavour === "react" ? "vanilla" : "react"}/dynamic\\.html$`));

    await page.getByTestId("nav-home").click();

    await expect(page.getByTestId("tab-demos")).toBeVisible();
  });
}
