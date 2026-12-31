import { expect, test } from "@playwright/test";

const demos = ["static", "dynamic", "disabled", "ondetect", "modal", "webcomponents", "inputs", "lifecycle"];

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
  const output = page.getByTestId("gen-output");

  await capture.press("Alt+Shift+KeyY");
  await expect(output).toHaveText('data-keybinding="alt+shift+y"');
  await expect(page.getByTestId("gen-warnings").locator("alert-box")).toHaveCount(0);

  await page.getByTestId("gen-prefix").fill("save");
  await expect(output).toHaveText('data-keybinding="save::alt+shift+y"');

  await page.getByTestId("gen-add").click();
  await capture.press("Alt+Digit5");
  await expect(output).toHaveText('data-keybinding="save::alt+shift+y|alt+5"');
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
  await expect(output).toHaveText('data-keybinding="save::mod+shift+y"');

  await page.getByTestId("gen-prefix").fill("a::b");
  await expect(output).toHaveText("");
  await expect(page.getByTestId("gen-error")).toContainText("unknown symbol");
});
