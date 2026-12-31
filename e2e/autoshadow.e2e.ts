import { expect } from "@playwright/test";

import { both, clearLog, click, editorValue, expectCount, expectLog } from "./helpers.ts";

for (const [name, line, key] of [
  ["card", "shadow::alt+i", "KeyI"],
  ["nested", "nested::alt+j", "KeyJ"],
] as const) {
  both("autoshadow", `${name}: found when added, forgotten when removed, found again`, async (page) => {
    await expectLog(page, ["+ created BUTTON page::alt+m"]);
    await clearLog(page);

    for (let i = 0; i < 2; i += 1) {
      await click(page, `${name}-add`);
      await expectLog(page, [`+ created BUTTON ${line}`]);
      await clearLog(page);

      await page.keyboard.press(`Alt+${key}`);
      await expectLog(page, [`> detect  BUTTON ${line} -> click`]);
      await expectCount(page, line.split("::")[0], 1);
      await expect.poll(() => editorValue(page, `html-${name}`)).toContain(`data-keybinding="${line}"`);
      await clearLog(page);

      await click(page, `${name}-remove`);
      await expectLog(page, [`- removed BUTTON ${line}`]);
      await clearLog(page);
    }
  });
}

both("autoshadow", "component defined later", async (page) => {
  await clearLog(page);
  await click(page, "late-define");
  await expectLog(page, ["+ created BUTTON late::alt+k"]);
  await page.keyboard.press("Alt+KeyK");
  await expectCount(page, "late", 1);
});

both("autoshadow", "attachShadow on an element of the page is not found", async (page) => {
  await clearLog(page);
  await click(page, "byhand-attach");
  await expect(page.getByTestId("btn-byhand")).toBeVisible();
  await page.keyboard.press("Alt+KeyL");
  await page.keyboard.press("Alt+KeyM");
  await expectLog(page, ["> detect  BUTTON page::alt+m -> click"]);
  await expectCount(page, "byhand", 0);
});
