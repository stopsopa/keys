/**
 * Tooltip with the shortcut of an element, shown on hover and keyboard focus. Used by both flavours of
 * the demos, called from onCreated / onRemoved of the library (demos.ts).
 *
 * The text comes from formatShortcut() of the library ("⌥ S" on macOS, "Alt+S" elsewhere), it is never
 * typed by hand. The library ends there: displaying is done here with the tooltip of the popover skills
 * (popover-vanilla-tooltip / popover-react-tooltip): <span popover="hint" data-popover> + interestfor on
 * the button / link. Needs libs/popover.css and the interestfor polyfill on the page. Never `title`.
 */
import { formatShortcut } from "../../keys/keys.ts";

const tooltips = new WeakMap<Element, HTMLElement>();

let counter = 0;

/**
 * Elements inside [data-no-tooltip] (the 1000 buttons of the bulk demo) and inside a shadow root (an id
 * can't be referenced across its border) are skipped.
 */
export function addTooltip(el: Element): void {
  if (el.closest("[data-no-tooltip]") !== null || el.getRootNode() !== document) {
    return;
  }

  const text = formatShortcut(el);

  if (text === null) {
    return;
  }

  // registered again after deactivate() + activate(): the old tooltip is still there
  removeTooltip(el);

  counter += 1;

  const tooltip = document.createElement("span");

  tooltip.id = `keys-tooltip-${counter}`;

  tooltip.setAttribute("popover", "hint");

  tooltip.setAttribute("data-popover", "");

  tooltip.className = "bottom tooltip";

  tooltip.textContent = text;

  document.body.append(tooltip);

  el.setAttribute("interestfor", tooltip.id);

  tooltips.set(el, tooltip);
}

export function removeTooltip(el: Element): void {
  const tooltip = tooltips.get(el);

  if (tooltip) {
    tooltip.remove();

    tooltips.delete(el);

    el.removeAttribute("interestfor");
  }
}
