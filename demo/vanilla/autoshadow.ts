/** Demo 9: shadow roots found automatically with autoBindShadowDom. Twin: demo/react/autoshadow.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";
import { attachByHand, defineLateCard } from "./demo-card.ts";

const log = mountPage("autoshadow");

onClick("card-add", () => {
  byTestId("card-box").innerHTML = "<demo-card></demo-card>";
});
onClick("card-remove", () => byTestId("card-box").replaceChildren());

onClick("nested-add", () => {
  byTestId("nested-box").innerHTML = "<nested-card></nested-card>";
});
onClick("nested-remove", () => byTestId("nested-box").replaceChildren());

onClick("late-define", defineLateCard);

onClick("byhand-attach", () => attachByHand(byTestId("byhand-host")));

activate({
  // autoBindShadowDom: true is the default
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
