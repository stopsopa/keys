/** Demo 7: where a press is registered and where the user is just typing. Twin: demo/react/inputs.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";
import { describePress } from "./shared.ts";

const log = mountPage("inputs");

let detected = false;

activate({
  onCreated(el, _prefix, attrValue) {
    log.write(`+ created ${el.tagName} ${attrValue}`);
    showLabel(el);
  },
  onRemoved(el, _prefix, attrValue) {
    log.write(`- removed ${el.tagName} ${attrValue}`);
    hideLabel(el);
  },
  onDetect(el, _prefix, attrValue) {
    detected = true;

    const action = "click";

    log.write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

    return action;
  },
});

// window: runs after the listener of the library, which is on the document
window.addEventListener("keydown", (event) => {
  const press = describePress(event, detected);

  detected = false;

  if (press) {
    const status = byTestId(`status-${press.field}`);

    status.textContent = press.text;
    status.dataset.registered = String(press.registered);
  }
});
