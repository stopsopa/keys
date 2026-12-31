/**
 * Demo 3 - disabled: every way of blocking an element, each with a toggle (PLAN.md 4.4):
 * disabled attribute, <fieldset disabled> around, aria-disabled="true" on a link, [inert] around,
 * display: none on a parent. All start blocked: the shortcut does nothing (not even onDetect is called).
 * The elements stay registered the whole time, the log shows no "+ created" / "- removed" on a toggle.
 */
import { activate } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

const log = page("disabled");

activate(loggedOptions(log));

/** name of the row => switches the blocking, returns true when the element is blocked after it */
const toggles: Record<string, () => boolean> = {
  disabled: () => byTestId("btn-disabled").toggleAttribute("disabled"),
  fieldset: () => byTestId("wrap-fieldset").toggleAttribute("disabled"),
  aria: () => {
    const link = byTestId("link-aria");

    const blocked = link.getAttribute("aria-disabled") !== "true";

    link.setAttribute("aria-disabled", String(blocked));

    return blocked;
  },
  inert: () => byTestId("wrap-inert").toggleAttribute("inert"),
  hidden: () => {
    const wrap = byTestId("wrap-hidden");

    wrap.style.display = wrap.style.display === "none" ? "" : "none";

    return wrap.style.display === "none";
  },
};

for (const [name, toggle] of Object.entries(toggles)) {
  byTestId(`toggle-${name}`).addEventListener("click", () => {
    byTestId(`state-${name}`).textContent = toggle() ? "blocked" : "active";
  });
}
