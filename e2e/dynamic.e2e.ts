import { expect } from "@playwright/test";

import { both, clearLog, click, expectLog } from "./helpers.ts";

both("dynamic", "attribute added, changed, removed", async (page) => {
  await clearLog(page);

  await click(page, "attr-add");
  await expectLog(page, ["+ created BUTTON attr::alt+a"]);
  await page.keyboard.press("Alt+KeyA");
  await expect(page.getByTestId("last")).toHaveText("attr::alt+a");
  await clearLog(page);

  await click(page, "attr-change");
  await expectLog(page, ["- removed BUTTON attr::alt+a", "+ created BUTTON attr::alt+b"]);
  await clearLog(page);

  // the old one is dead, the new one works
  await page.keyboard.press("Alt+KeyA");
  await page.keyboard.press("Alt+KeyB");
  await expectLog(page, ["> detect  BUTTON attr::alt+b -> click"]);
  await clearLog(page);

  await click(page, "attr-remove");
  await expectLog(page, ["- removed BUTTON attr::alt+b"]);
});

for (const [name, lines] of [
  ["append", ["append::alt+c"]],
  ["html", ["html::alt+g"]],
  ["wrap", ["wrap-1::alt+6", "wrap-2::alt+7"]],
  ["list", ["item-1::alt+8"]],
] as const) {
  both("dynamic", `${name}: created and removed`, async (page) => {
    await clearLog(page);

    await click(page, `${name}-add`);
    await expectLog(
      page,
      lines.map((line) => `+ created BUTTON ${line}`),
    );

    await page.keyboard.press(`Alt+${lines[0].at(-1)}`);
    await expect(page.getByTestId("last")).toHaveText(lines[0]);
    await clearLog(page);

    await click(page, `${name}-remove`);
    await expectLog(
      page,
      lines.map((line) => `- removed BUTTON ${line}`),
    );
  });
}

both("dynamic", "the same shortcut: registered last wins, with a warning", async (page) => {
  const warnings: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "warning") {
      warnings.push(message.text());
    }
  });

  await click(page, "list-add");
  await click(page, "list-add");
  await expect(page.getByTestId("log")).toContainText("+ created BUTTON item-2::alt+8");

  await page.keyboard.press("Alt+Digit8");
  await expect(page.getByTestId("last")).toHaveText("item-2::alt+8");
  expect(warnings.filter((text) => text.includes('2 elements with shortcut "alt+8"'))).toHaveLength(1);
});

both("dynamic", "replaced", async (page) => {
  await clearLog(page);
  await click(page, "replace");
  await expectLog(page, ["- removed BUTTON one::alt+1", "+ created BUTTON two::alt+2"]);
});

both("dynamic", "moved: no events, still works", async (page) => {
  await clearLog(page);

  await click(page, "move");
  await expect(page.getByTestId("box-b").getByTestId("btn-move")).toBeVisible();

  await page.keyboard.press("Alt+KeyM");
  await expectLog(page, ["> detect  BUTTON move::alt+m -> click"]);
});

both("dynamic", "bulk: 1000 created, 1000 removed", async (page) => {
  await clearLog(page);

  const count = async (text: string) => {
    const log = await page.getByTestId("log").textContent();

    return log!.split("\n").filter((line) => line.startsWith(text)).length;
  };

  await click(page, "bulk-add");
  await expect.poll(() => count("+ created BUTTON bulk-")).toBe(1000);
  expect(await count("- removed")).toBe(0);

  await click(page, "bulk-remove");
  await expect.poll(() => count("- removed BUTTON bulk-")).toBe(1000);
  expect(await count("+ created")).toBe(1000);
});
