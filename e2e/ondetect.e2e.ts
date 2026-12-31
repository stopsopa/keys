import { expect } from "@playwright/test";

import { both, clearLog, click, expectCount, expectLog } from "./helpers.ts";

both("ondetect", "click, focus, cancel", async (page) => {
  await clearLog(page);

  await page.keyboard.press("Alt+KeyJ");
  await page.keyboard.press("Alt+KeyK");
  await page.keyboard.press("Alt+KeyI");

  await expectLog(page, [
    "> detect  BUTTON default::alt+j -> click",
    "> detect  BUTTON cancel::alt+k -> null",
    "> detect  INPUT focus::alt+i -> focus",
  ]);
  await expectCount(page, "default", 1);
  await expectCount(page, "cancel", 0);
  await expect(page.getByTestId("input-focus")).toBeFocused();
  // focus = preventDefault(): the pressed key is not typed
  await expect(page.getByTestId("input-focus")).toHaveValue("");
});

both("ondetect", "natural Enter: one click made by the browser", async (page) => {
  await clearLog(page);
  await click(page, "natural-toggle");
  await expect(page.getByTestId("btn-natural")).toBeFocused();

  await page.keyboard.press("Enter");

  await expectLog(page, ["+ created BUTTON natural::enter", "> detect  BUTTON natural::enter -> null"]);
  await expectCount(page, "natural", 1);
});
