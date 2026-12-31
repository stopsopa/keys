import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { both, click, expectCount } from "./helpers.ts";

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
