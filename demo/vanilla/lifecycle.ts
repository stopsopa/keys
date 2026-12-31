/** Demo 8: activate, deactivate, error of the second activate. Twin: demo/react/lifecycle.tsx */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { withLog } from "./shared.ts";

const log = mountPage("lifecycle");

let deactivate = () => {};

function show(state: string, error = "") {
  byTestId("state").textContent = state;
  byTestId("error").textContent = error;
}

function start() {
  try {
    deactivate = activate(withLog(log.write));

    show("active");
  } catch (error) {
    show("active", (error as Error).message);
  }
}

onClick("activate", start);

onClick("deactivate", () => {
  deactivate();

  show("inactive");
});

start();
