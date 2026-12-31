/** Demo 5: one shortcut on the page and in modals, the topmost modal wins. Twin: demo/react/modal.tsx */
import "../lib/modal.js";
import type { ModalElement } from "../lib/modal.js";
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";

const log = mountPage("modal");

const modal = byTestId<ModalElement>("modal");
const second = byTestId<ModalElement>("second");
const dialog = byTestId<HTMLDialogElement>("dialog");

onClick("open-modal", () => modal.show());
onClick("close-modal", () => modal.close());
onClick("open-second", () => second.show());
onClick("close-second", () => second.close());
onClick("open-dialog", () => dialog.showModal());
onClick("close-dialog", () => dialog.close());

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
