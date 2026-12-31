/**
 * Demo 6 - web components (PLAN.md 4.3). <demo-card> (../shared/demo-card.ts) has a button in its
 * shadow root and takes a slotted button:
 *   - slotted button lives in the light DOM: tracked, nothing to do
 *   - button in the shadow root: tracked automatically by default (demo 7). Here that is switched off
 *     (autoBindShadowDom: false) to show the manual way: the library doesn't see it until the root is
 *     handed over with activate({ roots: [card.shadowRoot] }) - the only way for closed shadow roots
 * The toggle restarts the library (deactivate() + activate()) without / with roots.
 */
import { activate } from "../../keys/keys.ts";
import { defineDemoCard } from "../shared/demo-card.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

defineDemoCard();

const log = page("webcomponents");

const card = byTestId("card");

let withRoots = false;

// autoBindShadowDom is on by default: switched off here, this demo shows the manual way
let deactivate = activate({ ...loggedOptions(log), autoBindShadowDom: false });

byTestId("toggle-roots").addEventListener("click", () => {
  withRoots = !withRoots;

  deactivate();

  deactivate = activate({
    ...loggedOptions(log),
    autoBindShadowDom: false,
    roots: withRoots ? [card.shadowRoot as ShadowRoot] : [],
  });

  byTestId("state-roots").textContent = withRoots ? "with roots" : "without roots";
});
