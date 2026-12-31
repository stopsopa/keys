/**
 * Demo 9 - lifecycle (PLAN.md 4.5): the library does nothing until activate(), which returns
 * deactivate(). Second activate() without deactivate() throws: the error is shown on the page.
 * While deactivated the shortcut is dead. The page starts NOT activated.
 */
import { activate } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

const log = page("lifecycle");

let deactivate: (() => void) | null = null;

byTestId("btn-activate").addEventListener("click", () => {
  try {
    deactivate = activate(loggedOptions(log));

    byTestId("error").textContent = "";

    byTestId("state-active").textContent = "active";
  } catch (e) {
    byTestId("error").textContent = (e as Error).message;
  }
});

byTestId("btn-deactivate").addEventListener("click", () => {
  deactivate?.();

  deactivate = null;

  byTestId("error").textContent = "";

  byTestId("state-active").textContent = "inactive";
});
