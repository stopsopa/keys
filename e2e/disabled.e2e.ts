import { expect } from "@playwright/test";

import { both, clearLog, expectCount, expectLog } from "./helpers.ts";

["disabled", "fieldset", "aria", "inert", "hidden", "invisible"].forEach((name, i) => {
  both("disabled", `${name}: blocked and unblocked`, async (page) => {
    const press = () => page.keyboard.press(`Alt+Digit${i + 1}`);

    await clearLog(page);

    await page.getByTestId(`toggle-${name}`).check();
    await press();
    // blocking gives no events, the press gives nothing
    await expectLog(page, []);
    await expectCount(page, name, 0);
    await expect(page.getByTestId("hash")).toHaveText("(empty)");

    await page.getByTestId(`toggle-${name}`).uncheck();
    await press();
    await expectCount(page, name, 1);
    await expect(page.getByTestId("hash")).toHaveText(name === "aria" ? "#pressed" : "(empty)");
  });
});
