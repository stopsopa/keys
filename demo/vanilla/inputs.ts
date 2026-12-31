/** Demo 7: where a press is registered and where the user is just typing. Twin: demo/react/inputs.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";
import { describePress, withLog } from "./shared.ts";

const log = mountPage("inputs");

let detected = false;

activate(
  withLog(log.write, {
    onDetect() {
      detected = true;

      return "click";
    },
  }),
);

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
