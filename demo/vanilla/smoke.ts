/**
 * PLACEHOLDER vanilla page: proves that the browser loads the transpiled library as native ES module
 * (this file -> smoke.js, the import below -> ../../keys/keys.js). Replace with real demos, PLAN.md section 5.
 */
import { ATTRIBUTE } from "../../keys/keys.ts";

const status = document.querySelector<HTMLElement>('[data-testid="status"]');

if (status) {
  status.textContent = `keys loaded: ${ATTRIBUTE}`;
}
