/**
 * <demo-card> - web component of demo 6 (both flavours): a slot for elements of the page and its own button
 * with a shortcut inside of the shadow root, which the library sees only with activate({ roots: [shadowRoot] }).
 * Ids don't cross the border of a shadow root, so it has its own copy of the tooltip.
 */
import { formatShortcut } from "../../keys/keys.ts";

export class DemoCard extends HTMLElement {
  constructor() {
    super();

    const root = this.attachShadow({ mode: "open" });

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
      <slot></slot>
      <div>
        <button type="button" data-testid="btn-shadow" data-keybinding="shadow::alt+i" interestfor="tip">in the shadow root: alt+i</button>
        <output data-testid="count-shadow">0</output>
      </div>
      <span id="tip" popover="hint"></span>
    `;

    const count = root.querySelector("output")!;

    const button = root.querySelector("button")!;

    root.querySelector("#tip")!.addEventListener("interest", (event) => {
      (event.currentTarget as HTMLElement).textContent = formatShortcut(button);
    });

    button.addEventListener("click", () => {
      count.textContent = String(Number(count.textContent) + 1);
    });
  }
}

if (!customElements.get("demo-card")) {
  customElements.define("demo-card", DemoCard);
}
