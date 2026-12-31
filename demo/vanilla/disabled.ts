/** Demo 3: every way of blocking an element, each with a toggle. Twin: demo/react/disabled.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";

const log = mountPage("disabled");

function onToggle(name: string, fn: (checked: boolean) => void) {
  const input = byTestId<HTMLInputElement>(`toggle-${name}`);

  input.addEventListener("change", () => fn(input.checked));

  // the browser may restore the state of the checkbox after reload
  fn(input.checked);
}

onToggle("disabled", (checked) => byTestId("btn-disabled").toggleAttribute("disabled", checked));
onToggle("fieldset", (checked) => byTestId("fieldset").toggleAttribute("disabled", checked));
onToggle("aria", (checked) => byTestId("btn-aria").setAttribute("aria-disabled", String(checked)));
onToggle("inert", (checked) => byTestId("inert").toggleAttribute("inert", checked));
onToggle("hidden", (checked) => {
  byTestId("hidden").style.display = checked ? "none" : "";
});
onToggle("invisible", (checked) => {
  byTestId("invisible").style.visibility = checked ? "hidden" : "";
});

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
    const action = "click";

    log.write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

    return action;
  },
});
