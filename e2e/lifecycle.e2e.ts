import { expect } from "@playwright/test";

import { both, clearLog, click, expectCount, expectLog } from "./helpers.ts";

both("lifecycle", "second activate, deactivate, activate again", async (page) => {
  await expect(page.getByTestId("state")).toHaveText("active");

  await click(page, "activate");
  await expect(page.getByTestId("error")).toContainText("keys: already active");

  // the failed activate didn't break the first one
  await page.keyboard.press("Alt+KeyJ");
  await expectCount(page, "target", 1);
  await clearLog(page);

  await click(page, "deactivate");
  await expect(page.getByTestId("state")).toHaveText("inactive");
  await page.keyboard.press("Alt+KeyJ");
  await expectCount(page, "target", 1);
  // no onRemoved on deactivate
  await expectLog(page, []);

  await click(page, "activate");
  await expectLog(page, ["+ created BUTTON target::alt+j"]);
  await page.keyboard.press("Alt+KeyJ");
  await expectCount(page, "target", 2);
});
