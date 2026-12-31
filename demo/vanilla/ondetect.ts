/** Demo 4: onDetect picks the action, focus in onCreated + natural Enter. Twin: demo/react/ondetect.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";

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

activate({
  onCreated(el, prefix, attrValue) {
    log.write(`+ created ${el.tagName} ${attrValue}`);
    showLabel(el);

    if (prefix === "natural") {
      el.focus();
    }
  },
  onRemoved(el, _prefix, attrValue) {
    log.write(`- removed ${el.tagName} ${attrValue}`);
    hideLabel(el);
  },
  onDetect(el, prefix, attrValue) {
    let action: "click" | "focus" | null = "click";

    if (prefix === "focus") {
      action = "focus";
    }

    // natural: the button has focus, so the browser itself clicks it on Enter
    if (prefix === "cancel" || prefix === "natural") {
      action = null;
    }

    log.write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

    return action;
  },
});
