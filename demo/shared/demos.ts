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
  /**
   * How the library is used by the demo, complete and explicit: javascript shown in the column with the
   * code. Nothing hidden in helpers: the callbacks collecting the event log and the label with the
   * shortcut are always written out, exactly what loggedOptions() below does.
   */
  code: string;
};

export const DEMOS: Demo[] = [
  {
    slug: "static",
    title: "static",
    description: "buttons and links present in the html from the start, shortcut clicks them",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// scans the page: every [data-keybinding] is tracked, a pressed shortcut clicks its element
activate(options);`,
  },
  {
    slug: "dynamic",
    title: "dynamic",
    description: "buttons / links created and destroyed in different ways, the log follows every change",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// elements created / removed / changed later are followed by a MutationObserver:
// nothing more to call, onCreated / onRemoved report every change
activate(options);`,
  },
  {
    slug: "disabled",
    title: "disabled",
    description:
      "every way of blocking a button, each with a toggle: disabled, fieldset, aria-disabled, inert, display: none",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// nothing special: at the moment of the press the library skips elements which are
// :disabled, aria-disabled="true", inside [inert] or not visible (checkVisibility()).
// onDetect is not called for them, so a blocked press leaves no line in the log
activate(options);`,
  },
  {
    slug: "ondetect",
    title: "onDetect",
    description: "focus in onCreated + null from onDetect, cancel, focus, default",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));

    if (prefix === "enter") {
      el.focus(); // the user presses Enter: natural click of the browser
    }
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    // decision by the prefix of data-keybinding
    let action = "click";

    if (prefix === "cancel" || prefix === "enter") {
      action = null; // detected, nothing happens
    }

    if (prefix === "focus") {
      action = "focus";
    }

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

activate(options);`,
  },
  {
    slug: "modal",
    title: "modal",
    description: "page button and button in a modal with the same shortcut: the open modal wins",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// default modalSelector: "dialog:modal, popover-modal:popover-open"
// modal open: only elements inside of the topmost one get the press
activate(options);

// modal built in another way:
// activate({ ...options, modalSelector: ".my-modal.open" });`,
  },
  {
    slug: "webcomponents",
    title: "web components",
    description:
      "manual way (autoBindShadowDom: false): button in a shadow root ignored without roots, tracked with it",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// autoBindShadowDom is on by default: switched off, this demo shows the manual way.
// Without roots the button in the shadow root is invisible for the library
let deactivate = activate({
  ...options,
  autoBindShadowDom: false,
});

// button "toggle roots": restart with the shadow root handed over (and back)
function withRoots() {
  deactivate();

  deactivate = activate({
    ...options,
    autoBindShadowDom: false,
    roots: [document.querySelector("demo-card").shadowRoot],
  });
}`,
  },
  {
    slug: "shadowauto",
    title: "shadow DOM auto",
    description: "default: open shadow roots found by the library itself, also of components added or defined later",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// autoBindShadowDom is true by default, nothing to pass: open shadow roots are found
// by the library - the ones on the page now, the ones of components added later
// (nested too) and of custom elements defined later.
// Not seen: closed shadow roots - hand those over in roots: [...]
// Switch it off: activate({ ...options, autoBindShadowDom: false });
activate(options);`,
  },
  {
    slug: "inputs",
    title: "inputs",
    description: "shortcuts while typing: where the press is registered and where (input, textarea) it is not",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

// nothing special: with focus in input / textarea / select / contenteditable
// shortcuts without ctrl / meta / alt are ignored (onDetect is not called)
activate(options);`,
  },
  {
    slug: "lifecycle",
    title: "lifecycle",
    description: "activate / deactivate, second activate is ignored, shortcuts dead while deactivated",
    code: `import { activate, formatShortcut } from "./keys.js";

const pre = document.querySelector('[data-testid="log"]');

function log(line) {
  pre.append(line + "\\n");

  pre.scrollTop = pre.scrollHeight;
}

// the three callbacks of the library: every line of the event log comes from here
const options = {
  // element with data-keybinding appeared (also found by the initial scan)
  onCreated: (el, prefix, attrValue, ctx) => {
    log(\`+ created \${el.tagName} \${attrValue}\`);

    // black label under the element: "⌥ S" on macOS, "Alt+S" elsewhere
    el.setAttribute("data-shortcut-label", formatShortcut(el));
  },
  // element left the page or lost the attribute
  onRemoved: (el, prefix, attrValue, ctx) => {
    log(\`- removed \${el.tagName} \${attrValue}\`);

    el.removeAttribute("data-shortcut-label");
  },
  // shortcut pressed and its element found: the returned action is executed
  onDetect: (el, prefix, attrValue, ctx) => {
    const action = "click";

    log(\`> detect  \${el.tagName} \${attrValue} -> \${action}\`);

    return action;
  },
};

let deactivate = null;

// button "activate()": a second call without deactivate() is ignored - nothing is started,
// the library only says it with console.log, and the function it returns does nothing.
// isActive() (import { isActive } from "./keys.js") tells before calling
function onActivate() {
  if (isActive()) {
    activate(options); // ignored

    document.querySelector('[data-testid="error"]').textContent = "second activate() ignored";
  } else {
    deactivate = activate(options);
  }
}

// button "deactivate()": observer and listeners removed, no onRemoved fired
function onDeactivate() {
  deactivate?.();

  deactivate = null;
}

// React: useEffect(() => activate(options), []);`,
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
