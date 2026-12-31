/**
 * Demo 7 - inputs: typing is not a shortcut (PLAN.md 4.2). Two buttons: plain "h" and "alt+k".
 * With focus in a field where the user types (input, textarea, contenteditable) "h" is ignored by the
 * library, in a plain focusable div it is registered. "alt+k" is registered in all of them.
 *
 * The status next to every field is fed by this demo, not by the library: its own keydown listener on
 * the field remembers the counter of the button, and after the event went through the whole page
 * (the library listens on the document) checks if the counter moved.
 */
import { activate, eventToShortcut } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

const log = page("inputs");

activate(loggedOptions(log));

/** shortcut => testid of its button and prefix of the testid of the status */
const watched: Record<string, { button: string; status: string }> = {
  h: { button: "btn-h", status: "status" },
  "alt+k": { button: "btn-altk", status: "status-altk" },
};

function presses(buttonTestid: string): number {
  return Number(byTestId(`count-${buttonTestid}`).textContent);
}

for (const field of ["field-input", "field-textarea", "field-editable", "field-div"]) {
  byTestId(field).addEventListener("keydown", (event) => {
    const shortcut = eventToShortcut(event) ?? "";

    const target = watched[shortcut];

    if (target && !event.repeat) {
      const before = presses(target.button);

      setTimeout(() => {
        const status = byTestId(`${target.status}-${field}`);

        if (presses(target.button) > before) {
          status.textContent = `${shortcut} pressed here → registered`;

          status.className = "status registered";
        } else {
          status.textContent = `${shortcut} pressed here → ignored, you are typing`;

          status.className = "status ignored";
        }
      }, 0);
    }
  });
}
