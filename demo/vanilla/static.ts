/** Demo 1: elements present in the html from the start, default action (click). Twin: demo/react/static.tsx */
import { activate } from "../../keys/keys.ts";
import { mountPage } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";

const log = mountPage("static");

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
