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
};

export const DEMOS: Demo[] = [
  {
    slug: "static",
    title: "static",
    description: "buttons and links present in the html from the start, shortcut clicks them",
  },
  {
    slug: "dynamic",
    title: "dynamic",
    description: "buttons / links created and destroyed in different ways, the log follows every change",
  },
  {
    slug: "disabled",
    title: "disabled",
    description:
      "every way of blocking a button, each with a toggle: disabled, fieldset, aria-disabled, inert, display: none",
  },
  {
    slug: "ondetect",
    title: "onDetect",
    description: "focus in onCreated + null from onDetect, cancel, focus, default",
  },
  {
    slug: "modal",
    title: "modal",
    description: "page button and button in a modal with the same shortcut: the open modal wins",
  },
  {
    slug: "webcomponents",
    title: "web components",
    description: "slotted button (tracked) and button in a shadow root: ignored without roots, tracked with it",
  },
  {
    slug: "inputs",
    title: "inputs",
    description: "shortcuts while typing: where the press is registered and where (input, textarea) it is not",
  },
  {
    slug: "lifecycle",
    title: "lifecycle",
    description: "activate / deactivate, second activate shows the error, shortcuts dead while deactivated",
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
