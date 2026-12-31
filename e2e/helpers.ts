/**
 * Shared pieces of the e2e specs (PLAN.md section 6):
 *   - FLAVOURS: every spec loops over them and opens demo/<flavour>/<demo>.html. The twins have identical
 *     data-testid and identical text of the event log, so a difference between them fails the test
 *   - test: playwright test which also fails when the page threw an uncaught error
 *   - no sleeps: the observer of the library is asynchronous, so after every change of the DOM a spec
 *     first waits for its line in the event log (logged()), only then presses the shortcut
 *
 * Elements are found only by data-testid.
 */
import { expect, test as base } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

export const FLAVOURS = ["vanilla", "react"] as const;

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];

    page.on("pageerror", (error) => errors.push(error.message));

    await use(page);

    expect(errors, "uncaught errors on the page").toEqual([]);
  },
});

export { expect };

export async function openDemo(page: Page, flavour: string, demo: string) {
  await page.goto(`demo/${flavour}/${demo}.html`);
}

/** waits until the event log contains the line */
export async function logged(page: Page, line: string) {
  await expect(page.getByTestId("log")).toContainText(line);
}

/** counter of the presses of the element with the testid */
export function count(page: Page, testid: string): Locator {
  return page.getByTestId(`count-${testid}`);
}

/** live html of the elements, shown in <ace-editor data-testid="source"> */
export async function sourceHas(page: Page, text: string) {
  await expect
    .poll(() => page.getByTestId("source").evaluate((el) => (el as HTMLElement & { value?: string }).value ?? ""))
    .toContain(text);
}

/** how many lines of the event log start with the text */
export async function countLines(page: Page, start: string): Promise<number> {
  const text = await page.getByTestId("log").textContent();

  return (text ?? "").split("\n").filter((line) => line.startsWith(start)).length;
}
