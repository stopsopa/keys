/**
 * Demo 2: ways of creating, changing, moving and destroying elements, the log follows every change.
 * Twin: demo/react/dynamic.tsx
 */
import { activate } from "../../keys/keys.ts";
import { byTestId, mountPage, onClick } from "./common.ts";
import { hideLabel, showLabel } from "./label.ts";
import { bulkHtml } from "./shared.ts";

const log = mountPage("dynamic");

function button(name: string, shortcut: string): HTMLButtonElement {
  const el = document.createElement("button");

  el.type = "button";
  el.textContent = `${name}: ${shortcut}`;
  el.dataset.testid = `btn-${name}`;
  el.dataset.keybinding = `${name}::${shortcut}`;

  return el;
}

document.addEventListener("click", (event) => {
  const el = (event.target as Element).closest<HTMLElement>("[data-keybinding]");

  if (el) {
    byTestId("last").textContent = el.dataset.keybinding!;
  }
});

const attr = byTestId("btn-attr");

onClick("attr-add", () => attr.setAttribute("data-keybinding", "attr::alt+a"));
onClick("attr-change", () => attr.setAttribute("data-keybinding", "attr::alt+b"));
onClick("attr-remove", () => attr.removeAttribute("data-keybinding"));

const appended = button("append", "alt+c");

onClick("append-add", () => byTestId("append-box").appendChild(appended));
onClick("append-remove", () => appended.remove());

onClick("html-add", () => {
  byTestId("html-box").innerHTML =
    '<button type="button" data-testid="btn-html" data-keybinding="html::alt+g">html: alt+g</button>';
});
onClick("html-remove", () => {
  byTestId("html-box").innerHTML = "";
});

const wrapper = document.createElement("div");

wrapper.append(button("wrap-1", "alt+6"), button("wrap-2", "alt+7"));

onClick("wrap-add", () => byTestId("wrap-box").append(wrapper));
onClick("wrap-remove", () => wrapper.remove());

let item = 0;

onClick("list-add", () => {
  item += 1;

  byTestId("list-box").append(button(`item-${item}`, "alt+8"));
});
onClick("list-remove", () => byTestId("list-box").firstElementChild?.remove());

let current: HTMLElement = byTestId("btn-one");

let other: HTMLElement = button("two", "alt+2");

onClick("replace", () => {
  current.replaceWith(other);

  [current, other] = [other, current];
});

onClick("move", () => {
  const el = byTestId("btn-move");

  const target = el.parentElement === byTestId("box-a") ? "box-b" : "box-a";

  byTestId(target).append(el);
});

onClick("bulk-add", () => {
  byTestId("bulk-box").innerHTML = bulkHtml();
});
onClick("bulk-remove", () => byTestId("bulk-box").firstElementChild?.remove());

activate({
  onCreated(el, _prefix, attrValue) {
    log.write(`+ created ${el.tagName} ${attrValue}`);
    showLabel(el);
  },
  onRemoved(el, _prefix, attrValue) {
    log.write(`- removed ${el.tagName} ${attrValue}`);
    hideLabel(el);
  },
  onDetect(el, _prefix, attrValue) {
    const action = "click";

    log.write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

    return action;
  },
});
