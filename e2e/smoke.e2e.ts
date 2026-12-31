/**
 * PLACEHOLDER: proves that the whole pipeline works for both flavours - the vanilla page loads the
 * transpiled keys/keys.js as native ES module, the React page is built by vite, both are served by
 * scripts/serve.ts under the urls they will have on GitHub Pages.
 *
 * Shows the pattern for real specs (PLAN.md section 6): one spec, loop over flavours, identical data-testid.
 */
import { expect, test } from "@playwright/test";

for (const flavour of ["vanilla", "react"]) {
  test(`smoke ${flavour}: page loads the library`, async ({ page }) => {
    await page.goto(`demo/${flavour}/smoke.html`);

    await expect(page.getByTestId("status")).toHaveText("keys loaded: data-keybinding");
  });

  test(`smoke ${flavour}: reachable from the homepage`, async ({ page }) => {
    await page.goto("");

    await page.getByTestId(`link-smoke-${flavour}`).click();

    await expect(page.getByTestId("status")).toHaveText("keys loaded: data-keybinding");
  });
}
