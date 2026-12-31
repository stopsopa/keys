/**
 * Everything both flavours of the demos (vanilla and React) have to do in the same way: list of demos,
 * texts, bulk html. One e2e spec runs against both twins, so these must not drift apart.
 *
 * It lives in demo/vanilla because this directory is transpiled for the browser. React pages import it too.
 */
export const DEMOS = [
  { id: "static", title: "Static", what: "buttons and links present in the html from the start" },
  { id: "dynamic", title: "Dynamic", what: "elements created, changed, moved and destroyed in different ways" },
  { id: "disabled", title: "Disabled", what: "every way of blocking an element" },
  { id: "ondetect", title: "onDetect", what: "default action, focus, cancel, natural Enter" },
  { id: "modal", title: "Modal", what: "the same shortcut on the page and in modals" },
  { id: "webcomponents", title: "Web components", what: "shadow root given by hand: autoBindShadowDom: false + roots" },
  {
    id: "autoshadow",
    title: "Shadow DOM auto",
    what: "autoBindShadowDom: shadow roots found automatically, also of components added or defined later",
  },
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
    (_, i) => `<button type="button" data-keybinding="bulk-${i}::alt+9" interestfor="${TIP}">${i}</button>`,
  );

  return `<div><div>${buttons.join("")}</div></div>`;
}

export type Press = { field: string; text: string; registered: boolean };

/** demo 7: status of the field in which h or alt+k was pressed, null for other keys */
export function describePress(event: KeyboardEvent, detected: boolean): Press | null {
  const isH = event.code === "KeyH" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

  const isAltK = event.code === "KeyK" && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

  // the code editors of the page are not a part of the demo
  if (event.repeat || !(isH || isAltK) || document.activeElement?.localName === "ace-editor") {
    return null;
  }

  const field = document.activeElement?.closest<HTMLElement>("[data-field]")?.dataset.field ?? "page";

  return {
    field,
    registered: detected,
    text: `${isH ? "h" : "alt+k"} pressed here → ${detected ? "registered" : "ignored, you are typing"}`,
  };
}
