/**
 * Script of the homepage (index.html), bundled by vite. Four things (PLAN.md section 5):
 *   0. the active tab is kept in the url (?p=...), so reload / shared link / back button keep the place
 *   1. tab Demos: rows of the table from the shared list of demos, links to both flavours
 *   2. tab Format: rows of the table of problematic shortcuts (PLAN.md 2.3) - the same data the generator
 *      uses for its warnings, so the two can't drift apart
 *   3. tab Generator: captures a pressed combination and shows ready data-keybinding="...". It reads
 *      the event with eventToShortcut() - the very function the library uses on keydown - so what it
 *      shows is exactly what the library will match
 *
 * The library itself is NOT activated here: the generator needs only its pure functions.
 */
import {
  detectPlatform,
  eventToShortcut,
  formatShortcutValue,
  normaliseShortcut,
  shortcutWithMod,
} from "../keys/keys.ts";
import type { Platform } from "../keys/keys.ts";

import { createLocationStore } from "../libs/queryparams/core/locationStore.ts";
import { createQueryParams } from "../libs/queryparams/core/queryParams.ts";

import { DEMOS } from "./shared/demos.ts";

const platform = detectPlatform();

function byTestId<T extends HTMLElement = HTMLElement>(testid: string): T {
  return document.querySelector(`[data-testid="${testid}"]`) as T;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ---------------------------------------------------------------------------------------------------------
// 0. navigation of the page (the active tab) lives in the url: ?p=format, ?p=generator (skill queryparams-vanilla)
//    reload, shared link and the back button of the browser land on the same tab. Default tab: no parameter
// ---------------------------------------------------------------------------------------------------------

/** names of the tabs in the url, in the order of the buttons in index.html */
const TABS = ["demos", "format", "generator"];

const qp = createQueryParams({
  tab: {
    default: TABS[0],
    key: "p",
    history: "push",
    encode: (value) => value,
    decode: (value) => (TABS.includes(value) ? value : TABS[0]),
  },
});

const store = createLocationStore(qp);

const tabs = byTestId("tabs");

/** libs/vanilla-tabs.esm.js, enabled by the inline script of index.html which runs before this module */
const vanillaTabs = (window as unknown as { vanillaTabs: { activeByIndex: (element: Element, index: number) => void } })
  .vanillaTabs;

// url -> tabs (also back / forward of the browser)
function renderTab() {
  vanillaTabs.activeByIndex(tabs, TABS.indexOf(store.getParams().tab));
}

store.subscribe(renderTab);

renderTab();

// tabs -> url
document.addEventListener("vanilla-tabs:change", (event) => {
  const detail = (event as CustomEvent<{ parent: Element; index: number }>).detail;

  if (detail.parent === tabs) {
    store.setParam("tab", TABS[detail.index]);
  }
});

// ---------------------------------------------------------------------------------------------------------
// 1. table of the demos
// ---------------------------------------------------------------------------------------------------------

byTestId("demos").innerHTML = DEMOS.map((demo, i) => {
  return `
    <tr>
      <td>${i + 1}</td>
      <td>${escapeHtml(demo.title)}</td>
      <td>${escapeHtml(demo.description)}</td>
      <td><a href="./demo/react/${demo.slug}.html" data-testid="link-${demo.slug}-react">React</a></td>
      <td><a href="./demo/vanilla/${demo.slug}.html" data-testid="link-${demo.slug}-vanilla">Native JS</a></td>
    </tr>
  `;
}).join("");

// ---------------------------------------------------------------------------------------------------------
// 2. problematic shortcuts
// ---------------------------------------------------------------------------------------------------------

type Problem = {
  level: string;
  /** html of the cell "shortcuts" */
  shortcuts: string;
  problem: string;
  /** is the normalised shortcut on this row, on the given platform */
  match: (shortcut: string, platform: Platform) => boolean;
};

/** matcher of a fixed list of shortcuts written in the format of the library */
function oneOf(list: string[], only?: Platform): Problem["match"] {
  return function (shortcut, platform) {
    if (only !== undefined && only !== platform) {
      return false;
    }

    return list.some((item) => normaliseShortcut(item, platform) === shortcut);
  };
}

function codes(list: string[]): string {
  return list.map((item) => `<code>${escapeHtml(item)}</code>`).join(" ");
}

const NEVER_MAC = [
  "meta+h",
  "meta+q",
  "meta+tab",
  "meta+space",
  "meta+backquote",
  "ctrl+up",
  "ctrl+down",
  "ctrl+left",
  "ctrl+right",
  "meta+shift+3",
  "meta+shift+4",
  "meta+shift+5",
];

const NEVER_WINDOWS = ["alt+tab", "alt+f4", "alt+space"];

const CANT_CANCEL = ["mod+w", "mod+t", "mod+n", "mod+shift+t", "mod+shift+n", "ctrl+tab", "ctrl+shift+tab"];

const RISKY = ["f11", "f12", "mod+l", "mod+shift+i", "alt+left", "alt+right"];

const RISKY_MAC = ["meta+left", "meta+right"];

const STEALS = ["mod+s", "mod+p", "mod+f", "mod+r", "f5", "mod+a", "mod+c", "mod+v", "mod+x", "mod+z"];

const STEALS_PLAIN = [
  "tab",
  "enter",
  "space",
  "escape",
  "up",
  "down",
  "left",
  "right",
  "backspace",
  "home",
  "end",
  "pageup",
  "pagedown",
];

const PROBLEMS: Problem[] = [
  {
    level: "never arrives",
    shortcuts: `macOS: ${codes(NEVER_MAC)}`,
    problem:
      "handled by the operating system (hide, quit, app switcher, Spotlight, Mission Control, screenshot), the page gets no keydown",
    match: oneOf(NEVER_MAC, "mac"),
  },
  {
    level: "never arrives",
    shortcuts: `Windows: <code>meta+&lt;anything&gt;</code> ${codes(NEVER_WINDOWS)}`,
    problem: "Windows key combinations and window management belong to the system",
    match: (shortcut, platform) => {
      return platform === "other" && (shortcut.split("+").includes("meta") || oneOf(NEVER_WINDOWS)(shortcut, platform));
    },
  },
  {
    level: "can't cancel",
    shortcuts: codes(CANT_CANCEL),
    problem:
      "reserved by the browser: keydown may arrive, preventDefault() is ignored - tab / window closes or opens anyway",
    match: oneOf(CANT_CANCEL),
  },
  {
    level: "risky",
    shortcuts: `${codes(RISKY)} (mac: ${codes(RISKY_MAC)})`,
    problem:
      "fullscreen, devtools, address bar, history back / forward - depends on the browser if it can be cancelled",
    match: (shortcut, platform) => oneOf(RISKY)(shortcut, platform) || oneOf(RISKY_MAC, "mac")(shortcut, platform),
  },
  {
    level: "steals",
    shortcuts: codes(STEALS),
    problem: "works, but takes away what the user expects (save, print, find, reload, clipboard, undo)",
    match: oneOf(STEALS),
  },
  {
    level: "steals",
    shortcuts: `${codes(["tab", "enter", "space", "escape"])} arrows ${codes(["backspace", "home", "end", "pageup", "pagedown"])} without modifier`,
    problem: "works, but breaks keyboard navigation, scrolling, activating the focused element, closing of dialogs",
    match: oneOf(STEALS_PLAIN),
  },
  {
    level: "layout",
    shortcuts: "<code>alt+&lt;letter&gt;</code> <code>alt+&lt;digit&gt;</code>",
    problem:
      "macOS: types a character (alt+h → ˙) - fine outside inputs. Windows: collides with browser menu / accesskey",
    match: (shortcut) => /^alt\+[a-z0-9]$/.test(shortcut),
  },
];

byTestId("problems").innerHTML = PROBLEMS.map((row) => {
  return `<tr><td>${escapeHtml(row.level)}</td><td>${row.shortcuts}</td><td>${escapeHtml(row.problem)}</td></tr>`;
}).join("");

// ---------------------------------------------------------------------------------------------------------
// 3. generator
// ---------------------------------------------------------------------------------------------------------

const capture = byTestId<HTMLInputElement>("gen-capture");

const prefix = byTestId<HTMLInputElement>("gen-prefix");

const useMod = byTestId<HTMLInputElement>("gen-mod");

/** <ace-editor> with the generated attribute: assigning .value is safe also before it is initialized */
const output = byTestId<HTMLElement & { value: string }>("gen-output");

/** the generated attribute, what the copy button copies */
let generated = "";

/** captured shortcuts, normalised. The next press replaces the one at `slot` */
let shortcuts: string[] = [];

let slot = 0;

function written(shortcut: string): string {
  return useMod.checked ? shortcutWithMod(shortcut, platform) : shortcut;
}

function render() {
  if (shortcuts.length === 0) {
    capture.value = "";

    generated = "";

    output.value = generated;

    byTestId("gen-preview").textContent = "-";

    byTestId("gen-warnings").innerHTML = "";

    return;
  }

  const value = shortcuts.map(written).join("|");

  const label = prefix.value.trim();

  capture.value = shortcuts.map(written).join(" | ");

  generated = `data-keybinding="${label === "" ? "" : `${label}::`}${value}"`;

  output.value = generated;

  byTestId("gen-preview").textContent = formatShortcutValue(value, platform);

  let warnings = "";

  for (const shortcut of shortcuts) {
    for (const row of PROBLEMS) {
      if (row.match(shortcut, platform)) {
        warnings += `
          <alert-box type="warning" alert="${escapeHtml(row.level)}" data-testid="gen-warning">
            <code>${escapeHtml(written(shortcut))}</code>: ${escapeHtml(row.problem)}
          </alert-box>
        `;
      }
    }
  }

  byTestId("gen-warnings").innerHTML = warnings;
}

capture.addEventListener("keydown", (event) => {
  event.preventDefault();

  const shortcut = eventToShortcut(event);

  // null: a modifier alone, wait for the key
  if (shortcut !== null && !event.repeat) {
    shortcuts[slot] = shortcut;

    render();
  }
});

prefix.addEventListener("input", render);

useMod.addEventListener("change", render);

byTestId("gen-add").addEventListener("click", () => {
  if (shortcuts[slot] !== undefined) {
    slot += 1;
  }

  capture.focus();
});

byTestId("gen-reset").addEventListener("click", () => {
  shortcuts = [];

  slot = 0;

  render();
});

let copiedTimer = 0;

byTestId("gen-copy").addEventListener("click", async (event) => {
  // read before the await: currentTarget of an event is gone once its dispatch has finished
  const button = event.currentTarget as HTMLElement;

  if (generated !== "") {
    await navigator.clipboard.writeText(generated);

    // tooltip "copied" anchored to the button (source = implicit anchor, placed by libs/popover.css)
    const tooltip = byTestId("gen-copied");

    tooltip.showPopover({ source: button });

    clearTimeout(copiedTimer);

    copiedTimer = setTimeout(() => {
      // closed already by Esc or a click outside: hidePopover() would throw
      if (tooltip.matches(":popover-open")) {
        tooltip.hidePopover();
      }
    }, 1500);
  }
});
