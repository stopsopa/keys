/**
 * Demo 4 - onDetect: the callback decides what happens with a detected shortcut (PLAN.md section 3).
 * Decision by the prefix of data-keybinding:
 *   default::  "click"
 *   cancel::   null - detected (line in the log), nothing executed
 *   focus::    "focus"
 *   enter::    the pair onCreated + onDetect: the button is focused when it appears, onDetect returns
 *              null for it, so the library does nothing and Enter makes the natural click of the browser
 */
import { activate } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { button, byTestId, page } from "./shared.ts";

const log = page("ondetect");

activate(
  loggedOptions(
    log,
    function (_el, prefix) {
      if (prefix === "cancel" || prefix === "enter") {
        return null;
      }

      return prefix === "focus" ? "focus" : "click";
    },
    function (el, prefix) {
      if (prefix === "enter") {
        (el as HTMLElement).focus();
      }
    },
  ),
);

const host = byTestId("host-enter");

byTestId("show-enter").addEventListener("click", () => {
  if (host.childElementCount === 0) {
    host.appendChild(button("btn-enter", "enter::alt+e", "press Enter"));
  }
});

byTestId("hide-enter").addEventListener("click", () => {
  host.firstElementChild?.remove();
});
