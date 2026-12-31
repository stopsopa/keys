/**
 * Demo 3 - disabled: not actionable elements are skipped (PLAN.md 4.4), after the toggle they work.
 */
import { FLAVOURS, count, countLines, expect, logged, openDemo, test } from "./helpers.ts";

const ROWS = [
  { name: "disabled", key: "Alt+Digit1", target: "btn-disabled", line: "BUTTON disabled::alt+1" },
  { name: "fieldset", key: "Alt+Digit2", target: "btn-fieldset", line: "BUTTON fieldset::alt+2" },
  { name: "aria", key: "Alt+Digit3", target: "link-aria", line: "A aria::alt+3" },
  { name: "inert", key: "Alt+Digit4", target: "btn-inert", line: "BUTTON inert::alt+4" },
  { name: "hidden", key: "Alt+Digit5", target: "btn-hidden", line: "BUTTON hidden::alt+5" },
];

for (const flavour of FLAVOURS) {
  for (const row of ROWS) {
    test(`disabled ${flavour}: ${row.name}`, async ({ page }) => {
      await openDemo(page, flavour, "disabled");

      // registered even though it is blocked
      await logged(page, `+ created ${row.line}`);
      await expect(page.getByTestId(`state-${row.name}`)).toHaveText("blocked");

      await page.keyboard.press(row.key);

      await expect(count(page, row.target)).toHaveText("0");
      expect(await countLines(page, "> detect")).toBe(0);
      expect(page.url()).not.toContain("#aria");

      await page.getByTestId(`toggle-${row.name}`).click();
      await expect(page.getByTestId(`state-${row.name}`)).toHaveText("active");

      await page.keyboard.press(row.key);

      await expect(count(page, row.target)).toHaveText("1");
      await logged(page, `> detect  ${row.line} -> click`);

      if (row.name === "aria") {
        await expect(page).toHaveURL(/#aria$/);
      }

      // the toggle itself is not a creation / removal
      expect(await countLines(page, "- removed")).toBe(0);

      await page.getByTestId(`toggle-${row.name}`).click();
      await expect(page.getByTestId(`state-${row.name}`)).toHaveText("blocked");

      await page.keyboard.press(row.key);

      await expect(count(page, row.target)).toHaveText("1");
    });
  }
}
