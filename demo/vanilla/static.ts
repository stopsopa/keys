/** Demo 1: elements present in the html from the start, default action (click). Twin: demo/react/static.tsx */
import { activate } from "../../keys/keys.ts";
import { mountPage } from "./common.ts";
import { withLog } from "./shared.ts";

const log = mountPage("static");

activate(withLog(log.write));
