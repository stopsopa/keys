import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { both, click, editorValue, expectCount } from "./helpers.ts";

async function expectCounts(page: Page, counts: Record<string, number>) {
  for (const [name, count] of Object.entries(counts)) {
    await expectCount(page, name, count);
  }
}

const press = (page: Page) => page.keyboard.press("Alt+KeyK");

both("modal", "the topmost modal gets the press", async (page) => {
  await press(page);
  await expectCounts(page, { page: 1, modal: 0, second: 0, dialog: 0 });

  await click(page, "open-modal");
  await expect(page.getByTestId("btn-modal")).toBeVisible();
  await press(page);
  await expectCounts(page, { page: 1, modal: 1, second: 0, dialog: 0 });

  await click(page, "open-second");
  await expect(page.getByTestId("btn-second")).toBeVisible();
  await press(page);
  await expectCounts(page, { page: 1, modal: 1, second: 1, dialog: 0 });

  await click(page, "close-second");
  await expect(page.getByTestId("btn-second")).toBeHidden();
  await press(page);
  await expectCounts(page, { page: 1, modal: 2, second: 1, dialog: 0 });

  await click(page, "close-modal");
  await expect(page.getByTestId("btn-modal")).toBeHidden();
  await press(page);
  await expectCounts(page, { page: 2, modal: 2, second: 1, dialog: 0 });
});

both("modal", "native dialog", async (page) => {
  await click(page, "open-dialog");
  await press(page);
  await expectCounts(page, { page: 0, modal: 0, second: 0, dialog: 1 });

  await click(page, "close-dialog");
  await press(page);
  await expectCounts(page, { page: 1, modal: 0, second: 0, dialog: 1 });
});

both("modal", "opened by shortcuts, Esc closes", async (page) => {
  // its button is in a closed modal
  await page.keyboard.press("Alt+KeyI");
  await expect(page.getByTestId("btn-second")).toBeHidden();

  await page.keyboard.press("Alt+KeyJ");
  await expect(page.getByTestId("btn-modal")).toBeVisible();

  // modal.js handles opening and closing in the asynchronous "toggle" event, focus moves there too:
  // the next modal opened or Esc pressed before it would be handled wrong
  await expect(page.getByTestId("modal")).toBeFocused();

  // the button on the page is behind the modal
  await page.keyboard.press("Alt+KeyL");
  await expect(page.getByTestId("btn-dialog")).toBeHidden();

  await page.keyboard.press("Alt+KeyI");
  await expect(page.getByTestId("btn-second")).toBeVisible();
  await press(page);
  await expectCounts(page, { page: 0, modal: 0, second: 1, dialog: 0 });

  await expect(page.getByTestId("second")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("btn-second")).toBeHidden();
  await expect(page.getByTestId("modal")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("btn-modal")).toBeHidden();

  await page.keyboard.press("Alt+KeyL");
  await expect(page.getByTestId("btn-dialog")).toBeVisible();
  await press(page);
  await expectCounts(page, { page: 0, modal: 0, second: 1, dialog: 1 });
});

both("modal", "opening button is in the html", async (page) => {
  await expect.poll(() => editorValue(page, "html-modal")).toContain('data-keybinding="open-modal::alt+j"');
});
