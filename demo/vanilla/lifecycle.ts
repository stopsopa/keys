/** Demo 8: activate, deactivate, error of the second activate. Twin: demo/react/lifecycle.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { hideAllLabels, hideLabel, showLabel } from "./label.ts";

const log = mountPage("lifecycle");

let deactivate = () => {};

function show(state: string, error = "") {
  byTestId("state").textContent = state;
  byTestId("error").textContent = error;
}

function start() {
  try {
    deactivate = activate({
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

    show("active");
  } catch (error) {
    show("active", (error as Error).message);
  }
}

onClick("activate", start);

onClick("deactivate", () => {
  deactivate();

  hideAllLabels();

  show("inactive");
});

start();
