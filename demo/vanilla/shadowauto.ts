/**
 * Demo 7 - shadow DOM auto: autoBindShadowDom, on by default. The same <demo-card> as in demo 6
 * (../shared/demo-card.ts, a button with data-keybinding in its open shadow root), but nothing is handed
 * over in `roots` - the library finds the shadow roots itself:
 *   - of a component present in the html from the start (initial scan)
 *   - of a component added later (bound when its host appears, dropped with "- removed" when it leaves)
 *   - of a custom element which is in the html before its class is defined: <late-card> gets its shadow
 *     root only at customElements.define(), the library waits for that
 */
import { activate } from "../../keys/keys.ts";
import { DemoCard, defineDemoCard } from "../shared/demo-card.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

defineDemoCard();

const log = page("shadowauto");

// autoBindShadowDom is true by default: nothing to pass
activate(loggedOptions(log));

const host = byTestId("host-card");

byTestId("card-add").addEventListener("click", () => {
  if (host.childElementCount === 0) {
    const card = document.createElement("demo-card");

    card.setAttribute("name", "second");

    card.setAttribute("keybinding", "second::alt+2");

    host.appendChild(card);
  }
});

byTestId("card-remove").addEventListener("click", () => {
  host.firstElementChild?.remove();
});

byTestId("card-define").addEventListener("click", () => {
  if (!customElements.get("late-card")) {
    customElements.define("late-card", class extends DemoCard {});
  }
});
