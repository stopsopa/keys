/**
 * What both flavours of the demo site (demo/vanilla, demo/react) and the homepage have in common, so the
 * twins can't drift apart (PLAN.md section 5):
 *   - the list of demos: navigation of every demo page and the table on the homepage are built from it
 *   - the fixed format of the lines of the event log (Playwright asserts on that text)
 *   - options for activate() which feed the event log and attach the tooltip with the shortcut
 *
 * Transpiled to demos.js next to this file for the vanilla pages (tsconfig.build.json), imported as
 * typescript by the React pages and the homepage (vite).
 */
import type { DetectContext, Options } from "../../keys/keys.ts";

import { addTooltip, removeTooltip } from "./tooltip.ts";

export type Demo = {
  /** name of the html file in demo/vanilla and demo/react */
  slug: string;
  title: string;
  description: string;
  /** how the library is used by the demo: javascript shown in the column with the code */
  code: string;
};

export const DEMOS: Demo[] = [
  {
    slug: "static",
    title: "static",
    description: "buttons and links present in the html from the start, shortcut clicks them",
    code: `import { activate } from "./keys.js";

// scans the page, every [data-keybinding] is tracked,
// a pressed shortcut clicks its element
activate();`,
  },
  {
    slug: "dynamic",
    title: "dynamic",
    description: "buttons / links created and destroyed in different ways, the log follows every change",
    code: `import { activate } from "./keys.js";

// elements created / removed / changed later are followed
// by a MutationObserver, nothing more to call
activate({
  onCreated: (el, prefix, attrValue) => log("+ created", el, attrValue),
  onRemoved: (el, prefix, attrValue) => log("- removed", el, attrValue),
});`,
  },
  {
    slug: "disabled",
    title: "disabled",
    description:
      "every way of blocking a button, each with a toggle: disabled, fieldset, aria-disabled, inert, display: none",
    code: `import { activate } from "./keys.js";

// nothing special: at the moment of the press the library skips
// elements which are :disabled, aria-disabled="true",
// inside [inert] or not visible (checkVisibility())
activate();`,
  },
  {
    slug: "ondetect",
    title: "onDetect",
    description: "focus in onCreated + null from onDetect, cancel, focus, default",
    code: `import { activate } from "./keys.js";

activate({
  onCreated: (el, prefix) => {
    if (prefix === "enter") {
      el.focus(); // user presses Enter: natural click
    }
  },
  onDetect: (el, prefix, attrValue, ctx) => {
    if (prefix === "cancel" || prefix === "enter") {
      return null; // detected, nothing happens
    }

    return prefix === "focus" ? "focus" : "click";
  },
});`,
  },
  {
    slug: "modal",
    title: "modal",
    description: "page button and button in a modal with the same shortcut: the open modal wins",
    code: `import { activate } from "./keys.js";

// default modalSelector: "dialog:modal, popover-modal:popover-open"
// modal open: only elements inside of the topmost one get the press
activate();

// modal built in another way:
// activate({ modalSelector: ".my-modal.open" });`,
  },
  {
    slug: "webcomponents",
    title: "web components",
    description: "slotted button (tracked) and button in a shadow root: ignored without roots, tracked with it",
    code: `import { activate } from "./keys.js";

// without roots: the button in the shadow root is invisible
let deactivate = activate();

// with roots: tracked like the document
deactivate();

deactivate = activate({
  roots: [document.querySelector("demo-card").shadowRoot],
});`,
  },
  {
    slug: "inputs",
    title: "inputs",
    description: "shortcuts while typing: where the press is registered and where (input, textarea) it is not",
    code: `import { activate } from "./keys.js";

// nothing special: with focus in input / textarea / select /
// contenteditable shortcuts without ctrl / meta / alt are ignored
activate();`,
  },
  {
    slug: "lifecycle",
    title: "lifecycle",
    description: "activate / deactivate, second activate shows the error, shortcuts dead while deactivated",
    code: `import { activate } from "./keys.js";

const deactivate = activate();

activate(); // throws: already active

deactivate(); // observer and listeners removed

// React:
// useEffect(() => activate(), []);`,
  },
];

export function createdLine(el: Element, attrValue: string): string {
  return `+ created ${el.tagName} ${attrValue}`;
}

export function removedLine(el: Element, attrValue: string): string {
  return `- removed ${el.tagName} ${attrValue}`;
}

/** @param action what onDetect returned: anything which is not a string is shown as null (nothing executed) */
export function detectLine(el: Element, attrValue: string, action: unknown): string {
  return `> detect  ${el.tagName} ${attrValue} -> ${typeof action === "string" ? action : "null"}`;
}

/** onDetect of a demo: the same arguments, returns the action */
export type Decide = (el: Element, prefix: string | null, attrValue: string, ctx: DetectContext) => unknown;

/**
 * Options for activate() used by every demo: each callback writes its line to the event log, created
 * elements get the tooltip with their shortcut (built with formatShortcut(), never typed by hand).
 *
 * @param add appends one line to the event log
 * @param decide onDetect of the demo, default: always "click"
 * @param created extra work of the demo in onCreated
 */
export function loggedOptions(
  add: (line: string) => void,
  decide: Decide = () => "click",
  created: (el: Element, prefix: string | null) => void = () => {},
): Options {
  return {
    onCreated: function (el, prefix, attrValue) {
      add(createdLine(el, attrValue));

      addTooltip(el);

      created(el, prefix);
    },
    onRemoved: function (el, _prefix, attrValue) {
      add(removedLine(el, attrValue));

      removeTooltip(el);
    },
    onDetect: function (el, prefix, attrValue, ctx) {
      const action = decide(el, prefix, attrValue, ctx);

      add(detectLine(el, attrValue, action));

      return action;
    },
  };
}
