/**
 * The only tooltip of a demo page: black label with the shortcut the hovered / focused element has right now.
 * Never typed by hand, always formatShortcut(). Used by both flavours.
 *
 *   <button interestfor="shortcut-tip">                       button, link
 *   <input popovertarget="shortcut-tip" data-popover-hover>   everything else (demo/lib/popover.js)
 */
import { formatShortcut } from "../../keys/keys.ts";
import { TIP } from "./shared.ts";

/** calls show with the text each time the tooltip is about to be displayed. Returns function which stops it */
export function watchTip(tip: HTMLElement, show: (text: string) => void): () => void {
  const display = (el: Element) => show(formatShortcut(el) ?? "no shortcut");

  const onInterest = (event: Event) => display((event as Event & { source: Element }).source);

  // popovertarget has no event with the source, so the text is ready before the tooltip shows up
  const onReach = (event: Event) => {
    const el = event.target instanceof Element ? event.target.closest(`[popovertarget="${TIP}"]`) : null;

    if (el) {
      display(el);
    }
  };

  tip.addEventListener("interest", onInterest);

  document.addEventListener("pointerover", onReach);

  document.addEventListener("focusin", onReach);

  return () => {
    tip.removeEventListener("interest", onInterest);

    document.removeEventListener("pointerover", onReach);

    document.removeEventListener("focusin", onReach);
  };
}
