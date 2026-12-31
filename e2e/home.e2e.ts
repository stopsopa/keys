import { expect, test } from "@playwright/test";

import { editorValue } from "./helpers.ts";

const demos = [
  "static",
  "dynamic",
  "disabled",
  "ondetect",
  "modal",
  "webcomponents",
  "autoshadow",
  "inputs",
  "lifecycle",
];

test("home: every demo reachable, twins linked with each other", async ({ page }) => {
  for (const demo of demos) {
    await page.goto("");
    await page.getByTestId(`link-${demo}-react`).click();
    await expect(page.getByTestId("log")).toContainText("+ created");

    await page.getByTestId("nav-twin").click();
    await expect(page).toHaveURL(new RegExp(`/demo/vanilla/${demo}.html$`));
    await expect(page.getByTestId("log")).toContainText("+ created");
  }
});

test("home: format", async ({ page }) => {
  await page.goto("");
  await page.getByTestId("tab-format").click();
  await expect(page.getByTestId("problems")).toBeVisible();
  await expect(page.getByTestId("problems")).toContainText("never arrives");
});

test("home: generator", async ({ page }) => {
  await page.goto("");
  await page.getByTestId("tab-generator").click();

  const capture = page.getByTestId("gen-capture");
  const expectOutput = (text: string) => expect.poll(() => editorValue(page, "gen-output")).toBe(text);

  await capture.press("Alt+Shift+KeyY");
  await expectOutput('data-keybinding="alt+shift+y"');
  await expect(page.getByTestId("gen-warnings").locator("alert-box")).toHaveCount(0);

  await page.getByTestId("gen-prefix").fill("save");
  await expectOutput('data-keybinding="save::alt+shift+y"');

  await page.getByTestId("gen-add").click();
  await capture.press("Alt+Digit5");
  await expectOutput('data-keybinding="save::alt+shift+y|alt+5"');
  await expect(page.getByTestId("gen-warnings").locator("alert-box")).toHaveCount(1);

  // the platform reported by the browser of the test decides which one is the primary modifier
  await capture.press("Control+Shift+KeyY");
  const isCtrl = await page.evaluate(async () => {
    const { detectPlatform } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    return detectPlatform() === "other";
  });
  if (!isCtrl) {
    await capture.press("Meta+Shift+KeyY");
  }
  await page.getByTestId("gen-mod").check();
  await expectOutput('data-keybinding="save::mod+shift+y"');

  await page.getByTestId("gen-prefix").fill("a::b");
  await expectOutput("");
  await expect(page.getByTestId("gen-error")).toContainText("unknown symbol");
});

test("home: selected tab is kept in ?p=", async ({ page }) => {
  const selected = (name: string) => expect(page.getByTestId(`tab-${name}`)).toHaveAttribute("aria-selected", "true");

  await page.goto("");
  await selected("demos");

  await page.getByTestId("tab-format").click();
  await expect(page).toHaveURL(/\?p=format$/);
  await page.getByTestId("tab-generator").click();
  await expect(page).toHaveURL(/\?p=generator$/);

  await page.reload();
  await selected("generator");
  await expect(page.getByTestId("gen-capture")).toBeVisible();

  await page.goBack();
  await selected("format");
  await expect(page.getByTestId("problems")).toBeVisible();
  await page.goForward();
  await selected("generator");

  // default tab: no parameter
  await page.getByTestId("tab-demos").click();
  await expect(page).not.toHaveURL(/p=/);

  // leaving to a demo and back
  await page.getByTestId("tab-format").click();
  await page.getByTestId("format-webcomponents").click();
  await expect(page.getByTestId("log")).toContainText("+ created");
  await page.goBack();
  await selected("format");

  await page.goto("?p=nonsense");
  await selected("demos");
});
