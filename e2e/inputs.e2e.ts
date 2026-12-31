import { expect } from "@playwright/test";

import { both, expectCount } from "./helpers.ts";

for (const field of ["input", "textarea", "contenteditable", "checkbox", "div", "page"]) {
  const isTyping = !["checkbox", "div", "page"].includes(field);

  both("inputs", `${field}: h ${isTyping ? "ignored" : "registered"}, alt+k registered`, async (page) => {
    const status = page.getByTestId(`status-${field}`);

    if (field !== "page") {
      await page.getByTestId(`field-${field}`).focus();
    }

    await page.keyboard.press("KeyH");
    await expect(status).toHaveText(`h pressed here → ${isTyping ? "ignored, you are typing" : "registered"}`);
    await expectCount(page, "h", isTyping ? 0 : 1);

    if (field === "input" || field === "textarea") {
      await expect(page.getByTestId(`field-${field}`)).toHaveValue("h");
    }

    await page.keyboard.press("Alt+KeyK");
    await expect(status).toHaveText("alt+k pressed here → registered");
    await expectCount(page, "altk", 1);
  });
}
