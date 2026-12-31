/**
 * <demo-card>: web component of demo 6 (web components), the same one for both flavours.
 *
 * Shows the two places where an element with data-keybinding can live in a web component (PLAN.md 4.3):
 *   - light DOM, slotted into the component: tracked by the library, nothing to do
 *   - inside of the (open) shadow root: invisible for the observer of the document, tracked only with
 *     activate({ roots: [card.shadowRoot] })
 *
 * The button in the shadow root has its own counter next to it: clicks inside of a shadow root are
 * the business of the component.
 *
 *   <demo-card>
 *     <button data-keybinding="slotted::alt+s">slotted</button>
 *   </demo-card>
 */
export class DemoCard extends HTMLElement {
  constructor() {
    super();

    const root = this.attachShadow({ mode: "open" });

    root.innerHTML = `
      <style>
        :host {
          display: block;
          border: 1px solid #9aa0a6;
          border-radius: 4px;
          padding: 12px;
        }
        .row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 12px 0 18px;
        }
        [data-shortcut-label] {
          position: relative;
        }
        /* label with the current shortcut, the same as in demo.css: page css doesn't reach here */
        [data-shortcut-label]::after {
          content: attr(data-shortcut-label);
          position: absolute;
          top: calc(100% + 4px);
          left: 50%;
          transform: translateX(-50%);
          padding: 2px 6px;
          border-radius: 4px;
          background: #000;
          color: #fff;
          font: 11px/1.3 system-ui, sans-serif;
          white-space: nowrap;
          pointer-events: none;
        }
        output {
          font-family: monospace;
          padding: 2px 8px;
          border-radius: 10px;
          background: #e8f0fe;
        }
      </style>
      <div>light DOM, slotted: <slot></slot></div>
      <div class="row">
        shadow root:
        <button type="button" data-testid="btn-shadow" data-keybinding="shadow::alt+w">in shadow root (alt+w)</button>
        <output data-testid="count-btn-shadow">0</output>
      </div>
    `;

    const output = root.querySelector("output") as HTMLOutputElement;

    (root.querySelector("button") as HTMLButtonElement).addEventListener("click", () => {
      output.textContent = String(Number(output.textContent) + 1);
    });
  }
}

export function defineDemoCard(): void {
  if (!customElements.get("demo-card")) {
    customElements.define("demo-card", DemoCard);
  }
}
