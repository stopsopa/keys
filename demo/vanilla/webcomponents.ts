/** Demo 6: slotted element (tracked) and element in a shadow root (needs roots). Twin: demo/react/webcomponents.tsx */
import "./demo-card.ts";
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";

const log = mountPage("webcomponents");

const toggle = byTestId<HTMLInputElement>("roots-toggle");

const root = byTestId("card").shadowRoot!;

let deactivate = () => {};

function start() {
  deactivate();

  log.clear();

  deactivate = activate({
    // default is true, off here to show binding by hand
    autoBindShadowDom: false,
    roots: toggle.checked ? [root] : [],
    onCreated(el, _prefix, attrValue) {
      log.write(`+ created ${el.tagName} ${attrValue}`);
    },
    onRemoved(el, _prefix, attrValue) {
      log.write(`- removed ${el.tagName} ${attrValue}`);
    },
    onDetect(el, _prefix, attrValue) {
      const action = "click";

      log.write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

      return action;
    },
  });
}

toggle.addEventListener("change", start);

start();
