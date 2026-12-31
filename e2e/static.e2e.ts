import { expect } from "@playwright/test";

import { both, clearLog, expectCount, expectLog, expectLabel } from "./helpers.ts";

both("static", "initial scan, click, alternatives", async (page) => {
  await expectLog(page, [
    "+ created BUTTON save::alt+s",
    "+ created BUTTON two alternatives ::Shift + Ctrl + 8 | alt+5",
    "+ created BUTTON g",
    "+ created A link::alt+l",
  ]);
  await clearLog(page);

  await page.keyboard.press("Alt+KeyS");
  await expectLog(page, ["> detect  BUTTON save::alt+s -> click"]);
  await expectCount(page, "save", 1);

  await page.keyboard.press("Alt+Digit5");
  await expectCount(page, "multi", 1);
  await page.keyboard.press("Control+Shift+Digit8");
  await expectCount(page, "multi", 2);

  await page.keyboard.press("KeyG");
  await expectCount(page, "plain", 1);

  // one more modifier: another shortcut
  await page.keyboard.press("Alt+Shift+KeyS");
  await page.keyboard.press("KeyG");
  await expectCount(page, "plain", 2);
  await expectCount(page, "save", 1);
});

both("static", "link", async (page) => {
  await expect(page.getByTestId("hash")).toHaveText("(empty)");

  await page.keyboard.press("Alt+KeyL");

  await expect(page.getByTestId("hash")).toHaveText("#pressed");
  await expectCount(page, "link", 1);
});

both("static", "key held down counts once", async (page) => {
  await page.keyboard.down("KeyG");
  await page.keyboard.down("KeyG");
  await page.keyboard.up("KeyG");
  await page.keyboard.press("Alt+KeyS");

  await expectCount(page, "save", 1);
  await expectCount(page, "plain", 1);
});

both("static", "labels are always visible, without touching anything", async (page) => {
  await expectLabel(page, "btn-save", "⌥ S", "Alt+S");
  await expectLabel(page, "btn-multi", "⌃ ⇧ 8 / ⌥ 5", "Ctrl+Shift+8 / Alt+5");
  await expectLabel(page, "btn-plain", "G", "G");
  await expectLabel(page, "link", "⌥ L", "Alt+L");
});
