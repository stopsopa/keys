/**
 * Demo 1 - static: buttons and links which are in the html from the start. activate() finds them with
 * the initial scan (one "+ created" line each), a shortcut clicks its element.
 * The link doesn't leave the page (href="#pressed"): the press is visible as the changed hash.
 */
import { activate } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { page } from "./shared.ts";

const log = page("static");

activate(loggedOptions(log));
