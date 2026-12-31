import { both, clearLog, expectCount, expectLog } from "./helpers.ts";

both("webcomponents", "shadow root: ignored without roots, tracked with it", async (page) => {
  await expectLog(page, ["+ created BUTTON slotted::alt+j"]);

  await page.keyboard.press("Alt+KeyI");
  await page.keyboard.press("Alt+KeyJ");
  await expectCount(page, "slotted", 1);
  await expectCount(page, "shadow", 0);

  await page.getByTestId("roots-toggle").check();
  await expectLog(page, ["+ created BUTTON slotted::alt+j", "+ created BUTTON shadow::alt+i"]);
  await clearLog(page);

  await page.keyboard.press("Alt+KeyI");
  await expectLog(page, ["> detect  BUTTON shadow::alt+i -> click"]);
  await expectCount(page, "shadow", 1);
});
