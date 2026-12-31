/**
 * Web components of demos "Web components" and "Shadow DOM auto" (both flavours). Each has a button with
 * a shortcut inside of its shadow root, where the library doesn't look by default.
 *
 *   <demo-card>     slot for elements of the page + own button
 *   <nested-card>   shadow root in a shadow root
 *   <late-card>     defined only after defineLateCard()
 *
 * Ids don't cross the border of a shadow root, so each one has its own copy of the tooltip.
 */
import { formatShortcut } from "../../keys/keys.ts";

/** button with a shortcut, counter of its clicks and a tooltip */
export function fillShadow(root: ShadowRoot, name: string, shortcut: string, before = "") {
  root.innerHTML = `
    <style>
      :host { display: block; border: 1px solid #1a73e8; border-radius: 4px; padding: 12px; }
      div { margin-top: 12px; }
      #tip {
        position-area: bottom;
        inset: auto;
        margin: 6px 0 0;
        border: 0;
        border-radius: 4px;
        padding: 4px 8px;
        background: #000;
        color: #fff;
        font: 12px system-ui, sans-serif;
      }
    </style>
    ${before}
    <div>
      <button type="button" data-testid="btn-${name}" data-keybinding="${name}::${shortcut}" interestfor="tip">in the shadow root: ${shortcut}</button>
      <output data-testid="count-${name}">0</output>
    </div>
    <span id="tip" popover="hint"></span>
  `;

  const button = root.querySelector("button")!;

  const count = root.querySelector("output")!;

  root.querySelector("#tip")!.addEventListener("interest", (event) => {
    (event.currentTarget as HTMLElement).textContent = formatShortcut(button);
  });

  button.addEventListener("click", () => {
    count.textContent = String(Number(count.textContent) + 1);
  });
}

class DemoCard extends HTMLElement {
  constructor() {
    super();

    fillShadow(this.attachShadow({ mode: "open" }), "shadow", "alt+i", "<slot></slot>");
  }
}

class InnerCard extends HTMLElement {
  constructor() {
    super();

    fillShadow(this.attachShadow({ mode: "open" }), "nested", "alt+j");
  }
}

class NestedCard extends HTMLElement {
  constructor() {
    super();

    this.attachShadow({ mode: "open" }).innerHTML = "<inner-card></inner-card>";
  }
}

class LateCard extends HTMLElement {
  constructor() {
    super();

    fillShadow(this.attachShadow({ mode: "open" }), "late", "alt+k");
  }
}

customElements.define("demo-card", DemoCard);
customElements.define("inner-card", InnerCard);
customElements.define("nested-card", NestedCard);

/** can't be undone: reload the page to start again */
export function defineLateCard() {
  if (!customElements.get("late-card")) {
    customElements.define("late-card", LateCard);
  }
}

/** shadow root attached to an element which is already on the page: nobody is told about it */
export function attachByHand(host: HTMLElement) {
  if (!host.shadowRoot) {
    fillShadow(host.attachShadow({ mode: "open" }), "byhand", "alt+l");
  }
}
