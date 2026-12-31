/**
 * Demo 9 - lifecycle (PLAN.md 4.5): the library does nothing until activate(), which returns
 * deactivate(). Second activate() without deactivate() is ignored (console.log, nothing started): said on the page.
 * While deactivated the shortcut is dead. The page starts NOT activated.
 */
import { activate, isActive } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

const log = page("lifecycle");

let deactivate: (() => void) | null = null;

byTestId("btn-activate").addEventListener("click", () => {
  if (isActive()) {
    // ignored by the library: nothing is started, only a console.log. Its returned function does nothing,
    // so it must not replace the deactivate() we keep
    activate(loggedOptions(log));

    byTestId("error").textContent = "second activate() ignored: already active, see the console";
  } else {
    deactivate = activate(loggedOptions(log));

    byTestId("error").textContent = "";

    byTestId("state-active").textContent = "active";
  }
});

byTestId("btn-deactivate").addEventListener("click", () => {
  deactivate?.();

  deactivate = null;

  byTestId("error").textContent = "";

  byTestId("state-active").textContent = "inactive";
});
