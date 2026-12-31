/**
 * Everything both flavours of the demos (vanilla and React) have to do in the same way: list of demos,
 * format of the event log, texts. One e2e spec runs against both twins, so these must not drift apart.
 *
 * It lives in demo/vanilla because this directory is transpiled for the browser. React pages import it too.
 */
import type { ActivateOptions } from "../../keys/keys.ts";

export const DEMOS = [
  { id: "static", title: "Static", what: "buttons and links present in the html from the start" },
  { id: "dynamic", title: "Dynamic", what: "elements created, changed, moved and destroyed in different ways" },
  { id: "disabled", title: "Disabled", what: "every way of blocking an element" },
  { id: "ondetect", title: "onDetect", what: "default action, focus, cancel, natural Enter" },
  { id: "modal", title: "Modal", what: "the same shortcut on the page and in modals" },
  { id: "webcomponents", title: "Web components", what: "slotted element and element in a shadow root" },
  { id: "inputs", title: "Inputs", what: "shortcuts while typing" },
  { id: "lifecycle", title: "Lifecycle", what: "activate, deactivate, second activate" },
] as const;

export type DemoId = (typeof DEMOS)[number]["id"];

/** id of the only tooltip of the page, shared by all elements with interestfor */
export const TIP = "shortcut-tip";

export const BULK = 1000;

/** one innerHTML with all buttons nested in a wrapper */
export function bulkHtml(): string {
  const buttons = Array.from(
    { length: BULK },
    (_, i) => `<button type="button" data-keybinding="bulk-${i}::alt+9">${i}</button>`,
  );

  return `<div><div>${buttons.join("")}</div></div>`;
}

/** callbacks of the demo + a line of the event log for each of them (format: PLAN.md section 5) */
export function withLog(write: (line: string) => void, options: ActivateOptions = {}): ActivateOptions {
  return {
    ...options,
    onCreated(el, prefix, attrValue, ctx) {
      write(`+ created ${el.tagName} ${attrValue}`);

      options.onCreated?.(el, prefix, attrValue, ctx);
    },
    onRemoved(el, prefix, attrValue, ctx) {
      write(`- removed ${el.tagName} ${attrValue}`);

      options.onRemoved?.(el, prefix, attrValue, ctx);
    },
    onDetect(el, prefix, attrValue, ctx) {
      const action = options.onDetect ? options.onDetect(el, prefix, attrValue, ctx) : "click";

      write(`> detect  ${el.tagName} ${attrValue} -> ${action ?? null}`);

      return action;
    },
  };
}

/** demo 4: what onDetect returns, by the prefix */
export function decide(prefix: string | null) {
  if (prefix === "focus") {
    return "focus";
  }

  if (prefix === "cancel" || prefix === "natural") {
    return null;
  }

  return "click";
}

export type Press = { field: string; text: string; registered: boolean };

/** demo 7: status of the field in which h or alt+k was pressed, null for other keys */
export function describePress(event: KeyboardEvent, detected: boolean): Press | null {
  const isH = event.code === "KeyH" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

  const isAltK = event.code === "KeyK" && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

  if (event.repeat || !(isH || isAltK)) {
    return null;
  }

  const field = document.activeElement?.closest<HTMLElement>("[data-field]")?.dataset.field ?? "page";

  return {
    field,
    registered: detected,
    text: `${isH ? "h" : "alt+k"} pressed here → ${detected ? "registered" : "ignored, you are typing"}`,
  };
}
