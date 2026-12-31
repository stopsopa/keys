/**
 * Homepage: tabs, table of the demos with links to both flavours, generator of the attribute.
 */
import { DEMOS } from "../demo/shared/demos.ts";

import { FLAVOURS, expect, test } from "./helpers.ts";

test("home: table links every demo in both flavours", async ({ page }) => {
  await page.goto("");

  for (const demo of DEMOS) {
    for (const flavour of FLAVOURS) {
      await expect(page.getByTestId(`link-${demo.slug}-${flavour}`)).toHaveAttribute(
        "href",
        `./demo/${flavour}/${demo.slug}.html`,
      );
    }
  }
});

for (const demo of DEMOS) {
  for (const flavour of FLAVOURS) {
    test(`home: page of ${demo.slug} ${flavour} loads`, async ({ page }) => {
      await page.goto(`demo/${flavour}/${demo.slug}.html`);

      await expect(page.getByTestId(`nav-${demo.slug}`)).toBeVisible();
      await expect(page.getByTestId("log")).toBeVisible();
    });
  }
}

test("home: link up to the root page with both versions", async ({ page }) => {
  await page.goto("");

  // relative: /keys/fable/ -> /keys/ on GitHub Pages
  await expect(page.getByTestId("link-versions")).toHaveAttribute("href", "../");
});

test("home: format tab", async ({ page }) => {
  await page.goto("");

  await page.getByTestId("tab-format").click();

  await expect(page.getByTestId("problems")).toContainText("never arrives");
  await expect(page.getByTestId("problems")).toContainText("can't cancel");
});

test("home: generator", async ({ page }) => {
  await page.goto("");

  await page.getByTestId("tab-generator").click();

  // the attribute is shown in <ace-editor>: its content is the property value of the element
  const output = {
    toHaveText: (text: string) =>
      expect
        .poll(() => page.getByTestId("gen-output").evaluate((el) => (el as HTMLElement & { value: string }).value))
        .toBe(text),
    toBeEmpty: () =>
      expect
        .poll(() => page.getByTestId("gen-output").evaluate((el) => (el as HTMLElement & { value: string }).value))
        .toBe(""),
  };

  await page.getByTestId("gen-capture").click();

  // modifier alone is not a shortcut yet
  await page.keyboard.press("Shift");

  await output.toBeEmpty();

  await page.keyboard.press("Control+Shift+KeyK");

  await output.toHaveText('data-keybinding="ctrl+shift+k"');

  // the next press replaces it
  await page.keyboard.press("Alt+KeyS");

  await output.toHaveText('data-keybinding="alt+s"');
  await expect(page.getByTestId("gen-warning")).toContainText("alt+s");

  await page.getByTestId("gen-prefix").fill("save");

  await output.toHaveText('data-keybinding="save::alt+s"');

  await page.getByTestId("gen-add").click();

  await page.keyboard.press("ControlOrMeta+Shift+KeyK");

  await page.getByTestId("gen-mod").check();

  await output.toHaveText('data-keybinding="save::alt+s|mod+shift+k"');
  await expect(page.getByTestId("gen-preview")).not.toHaveText("-");

  // copy: the attribute lands in the clipboard, tooltip "copied" shows up on the button
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);

  await expect(page.getByTestId("gen-copied")).toBeHidden();

  await page.getByTestId("gen-copy").click();

  await expect(page.getByTestId("gen-copied")).toBeVisible();
  await expect(page.getByTestId("gen-copied")).toHaveText("copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('data-keybinding="save::alt+s|mod+shift+k"');

  await page.getByTestId("gen-reset").click();

  await output.toBeEmpty();
});

test("home: active tab is kept in the url (?p=)", async ({ page }) => {
  await page.goto("");

  await expect(page.getByTestId("demos")).toBeVisible();

  await page.getByTestId("tab-format").click();

  await expect(page).toHaveURL(/\?p=format$/);
  await expect(page.getByTestId("problems")).toBeVisible();

  await page.getByTestId("tab-generator").click();

  await expect(page).toHaveURL(/\?p=generator$/);

  // reload lands on the same tab
  await page.reload();

  await expect(page.getByTestId("gen-capture")).toBeVisible();
  await expect(page.getByTestId("demos")).toBeHidden();

  // back button of the browser goes through the tabs
  await page.goBack();

  await expect(page).toHaveURL(/\?p=format$/);
  await expect(page.getByTestId("problems")).toBeVisible();

  await page.goBack();

  await expect(page).not.toHaveURL(/p=/);
  await expect(page.getByTestId("demos")).toBeVisible();

  // link straight to a tab, unknown value falls back to the first one
  await page.goto("?p=generator");

  await expect(page.getByTestId("gen-capture")).toBeVisible();

  await page.goto("?p=nonsense");

  await expect(page.getByTestId("demos")).toBeVisible();
});
