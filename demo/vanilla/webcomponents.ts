/** Demo 6: slotted element (tracked) and element in a shadow root (needs roots). Twin: demo/react/webcomponents.tsx */
import "./demo-card.ts";
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage } from "./common.ts";
import { withLog } from "./shared.ts";

const log = mountPage("webcomponents");

const toggle = byTestId<HTMLInputElement>("roots-toggle");

const root = byTestId("card").shadowRoot!;

let deactivate = () => {};

function start() {
  deactivate();

  log.clear();

  deactivate = activate(withLog(log.write, { roots: toggle.checked ? [root] : [] }));
}

toggle.addEventListener("change", start);

start();
