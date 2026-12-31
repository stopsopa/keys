/** Demo 3: every way of blocking an element, each with a toggle. Twin: demo/react/disabled.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";
import { withLog } from "./shared.ts";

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

activate(withLog(log.write));
