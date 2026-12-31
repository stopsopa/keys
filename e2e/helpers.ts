/**
 * Shared by all specs. Every spec runs for both flavours: twins have the same data-testid and text of the log.
 * No sleeps: the observer is asynchronous, so wait for the line in the log first, then press the shortcut.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Editors keep a reserved height (inline style, demo/vanilla/live-html.ts) until they are loaded and measured. The page
 * can still move a little when they get the real one, and a click made in that moment lands next to its target.
 */
export async function settled(page: Page) {
  await expect(page.locator('ace-editor[style*="height"]')).toHaveCount(0, { timeout: 15_000 });
}

export function both(demo: string, name: string, fn: (page: Page) => Promise<void>) {
  for (const flavour of ["vanilla", "react"]) {
    test(`${demo} ${flavour}: ${name}`, async ({ page }) => {
      const errors: string[] = [];

      page.on("pageerror", (error) => errors.push(error.message));

      await page.goto(`demo/${flavour}/${demo}.html`);

      await expect(page.getByTestId("log")).toContainText("+ created");

      await settled(page);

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

/** content of <ace-editor>: the rendered text is only the visible part of it */
export async function editorValue(page: Page, testId: string): Promise<string> {
  return page.getByTestId(testId).evaluate((el) => (el as HTMLElement & { value: string }).value);
}

/** the label under the element: what is really drawn, null when there is none. Shadow roots included */
export async function labelOf(page: Page, testId: string): Promise<string | null> {
  return page.getByTestId(testId).evaluate((el) => {
    const carrier = el.matches("input") ? el.parentElement! : el;

    const style = getComputedStyle(carrier, "::after");

    const isDrawn = carrier.hasAttribute("data-shortcut-label") && style.position === "absolute";

    return isDrawn && style.backgroundColor === "rgb(0, 0, 0)" ? carrier.getAttribute("data-shortcut-label") : null;
  });
}

/** text of the label on macOS and elsewhere: the browser of the test decides which one it is */
export async function expectLabel(page: Page, testId: string, mac: string, other: string) {
  await expect.poll(async () => [mac, other].includes((await labelOf(page, testId)) ?? "")).toBe(true);
}

export async function expectNoLabel(page: Page, testId: string) {
  await expect.poll(() => labelOf(page, testId)).toBeNull();
}
