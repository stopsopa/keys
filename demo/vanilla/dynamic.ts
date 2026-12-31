/**
 * Demo 2 - dynamic: every way an element with data-keybinding can appear on / disappear from the page
 * after activate(). The library has to follow all of them (PLAN.md 4.3), the event log shows it:
 *   - appendChild / remove
 *   - attribute added / changed / removed on an existing button
 *   - element moved to another parent: no events at all
 *   - innerHTML
 *   - wrapper with the button inside added at once (only the wrapper is reported to the observer)
 *   - replaceWith
 *   - list growing and shrinking
 *   - bulk: 1000 buttons nested in a wrapper set with one innerHTML, removed with the wrapper
 */
import { activate } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { button, byTestId, page } from "./shared.ts";

const log = page("dynamic");

activate(loggedOptions(log));

function on(testid: string, handler: () => void) {
  byTestId(testid).addEventListener("click", handler);
}

// appendChild / remove
const hostDyn = byTestId("host-dyn");

on("add", () => {
  if (hostDyn.childElementCount === 0) {
    hostDyn.appendChild(button("btn-dyn", "dyn::alt+d", "dynamic"));
  }
});

on("remove", () => {
  hostDyn.firstElementChild?.remove();
});

// attribute
const btnAttr = byTestId("btn-attr");

on("attr-add", () => btnAttr.setAttribute("data-keybinding", "attr::alt+a"));

on("attr-change", () => btnAttr.setAttribute("data-keybinding", "attr::alt+b"));

on("attr-remove", () => btnAttr.removeAttribute("data-keybinding"));

// move
const btnMove = byTestId("btn-move");

on("move", () => {
  const target = btnMove.parentElement === byTestId("box-a") ? byTestId("box-b") : byTestId("box-a");

  target.appendChild(btnMove);
});

// innerHTML
const hostHtml = byTestId("host-html");

on("html-add", () => {
  hostHtml.innerHTML = `<button type="button" data-testid="btn-html" data-keybinding="html::alt+h">from innerHTML</button>`;
});

on("html-clear", () => {
  hostHtml.innerHTML = "";
});

// wrapper
const hostWrapper = byTestId("host-wrapper");

on("wrapper-add", () => {
  if (hostWrapper.childElementCount === 0) {
    const wrapper = document.createElement("div");

    const inner = document.createElement("div");

    inner.appendChild(button("btn-wrapped", "wrapped::alt+w", "wrapped"));

    wrapper.appendChild(inner);

    hostWrapper.appendChild(wrapper);
  }
});

on("wrapper-remove", () => {
  hostWrapper.firstElementChild?.remove();
});

// replaceWith
on("replace", () => {
  const current = byTestId("host-replace").firstElementChild as HTMLElement;

  if (current.dataset.testid === "btn-old") {
    current.replaceWith(button("btn-new", "new::alt+n", "new"));
  } else {
    current.replaceWith(button("btn-old", "old::alt+r", "old"));
  }
});

// list
const hostList = byTestId("host-list");

let next = 1;

on("list-add", () => {
  if (next <= 9) {
    hostList.appendChild(button(`btn-item-${next}`, `item-${next}::alt+${next}`, `item ${next}`));

    next += 1;
  }
});

on("list-remove-first", () => {
  hostList.firstElementChild?.remove();
});

// bulk
const hostBulk = byTestId("host-bulk");

on("bulk-add", () => {
  let buttons = "";

  for (let i = 1; i <= 1000; i += 1) {
    buttons += `<button type="button" data-keybinding="bulk-${i}::ctrl+shift+b">${i}</button>`;
  }

  hostBulk.innerHTML = `<div class="bulk"><div>${buttons}</div></div>`;
});

on("bulk-remove", () => {
  hostBulk.firstElementChild?.remove();
});
