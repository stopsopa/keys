/**
 * Shared by all specs. Every spec runs for both flavours: twins have the same data-testid and text of the log.
 * No sleeps: the observer is asynchronous, so wait for the line in the log first, then press the shortcut.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

export function both(demo: string, name: string, fn: (page: Page) => Promise<void>) {
  for (const flavour of ["vanilla", "react"]) {
    test(`${demo} ${flavour}: ${name}`, async ({ page }) => {
      const errors: string[] = [];

      page.on("pageerror", (error) => errors.push(error.message));

      await page.goto(`demo/${flavour}/${demo}.html`);

      await expect(page.getByTestId("log")).toContainText("+ created");

      await fn(page);

      expect(errors).toEqual([]);
    });
  }
}

export async function click(page: Page, testId: string) {
  await page.getByTestId(testId).click();
}

export async function clearLog(page: Page) {
  await click(page, "log-clear");

  await expect(page.getByTestId("log")).toHaveText("");
}

/** whole content of the log */
export async function expectLog(page: Page, lines: string[]) {
  await expect.poll(() => page.getByTestId("log").textContent()).toBe(lines.map((line) => `${line}\n`).join(""));
}

export async function expectCount(page: Page, name: string, count: number) {
  await expect(page.getByTestId(`count-${name}`)).toHaveText(String(count));
}
