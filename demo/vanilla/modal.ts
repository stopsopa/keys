/**
 * Demo 5 - modal: the same shortcut (alt+s) on a button of the page and on a button in the modal
 * (PLAN.md 4.1). Modal closed: the page button gets the press (the button in the closed modal is not
 * visible = not actionable). Modal open: only elements inside of the topmost modal are left, so the
 * modal button gets it and alt+o of the page is blocked.
 *
 * The modal is <popover-modal> of libs/modal.js (skill popover-vanilla-modal-dialog).
 */
import { activate } from "../../keys/keys.ts";
import type { ModalElement } from "../../libs/modal.js";
import { loggedOptions } from "../shared/demos.ts";

import { byTestId, page } from "./shared.ts";

const log = page("modal");

activate(loggedOptions(log));

const modal = byTestId<ModalElement>("modal");

byTestId("btn-open").addEventListener("click", () => modal.show());

byTestId("btn-close").addEventListener("click", () => modal.close());
