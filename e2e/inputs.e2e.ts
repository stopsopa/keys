/**
 * Demo 8 - inputs: shortcut without ctrl / meta / alt is ignored while typing, with alt it works
 * everywhere (PLAN.md 4.2).
 */
import { FLAVOURS, count, expect, logged, openDemo, test } from "./helpers.ts";

for (const flavour of FLAVOURS) {
  for (const field of ["field-input", "field-textarea", "field-editable"]) {
    test(`inputs ${flavour}: ${field}, h is typing, alt+k is a shortcut`, async ({ page }) => {
      await openDemo(page, flavour, "inputs");

      await logged(page, "+ created BUTTON alt::alt+k");

      await page.getByTestId(field).click();

      await page.keyboard.press("KeyH");

      await expect(page.getByTestId(`status-${field}`)).toHaveText("h pressed here → ignored, you are typing");
      await expect(count(page, "btn-h")).toHaveText("0");

      if (field === "field-editable") {
        await expect(page.getByTestId(field)).toHaveText("h");
      } else {
        await expect(page.getByTestId(field)).toHaveValue("h");
      }

      await page.keyboard.press("Alt+KeyK");

      await expect(page.getByTestId(`status-altk-${field}`)).toHaveText("alt+k pressed here → registered");
      await expect(count(page, "btn-altk")).toHaveText("1");
    });
  }

  test(`inputs ${flavour}: plain focusable div, both are shortcuts`, async ({ page }) => {
    await openDemo(page, flavour, "inputs");

    await logged(page, "+ created BUTTON plain::h");

    await page.getByTestId("field-div").click();

    await page.keyboard.press("KeyH");

    await expect(page.getByTestId("status-field-div")).toHaveText("h pressed here → registered");
    await expect(count(page, "btn-h")).toHaveText("1");

    await page.keyboard.press("Alt+KeyK");

    await expect(page.getByTestId("status-altk-field-div")).toHaveText("alt+k pressed here → registered");
    await expect(count(page, "btn-altk")).toHaveText("1");
  });
}
