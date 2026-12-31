/** Demo 4: onDetect picks the action, focus in onCreated + natural Enter. Twin: demo/react/ondetect.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { decide, withLog } from "./shared.ts";

const log = mountPage("ondetect");

onClick("natural-toggle", () => {
  const box = byTestId("natural-box");

  if (box.firstElementChild) {
    box.replaceChildren();
  } else {
    box.innerHTML =
      '<button type="button" data-testid="btn-natural" data-counter="natural" data-keybinding="natural::enter">press Enter</button>';
  }
});

activate(
  withLog(log.write, {
    onCreated(el, prefix) {
      if (prefix === "natural") {
        el.focus();
      }
    },
    onDetect: (_el, prefix) => decide(prefix),
  }),
);
