/**
 * <demo-card> - web component of demo 6 (both flavours): a slot for elements of the page and its own button
 * with a shortcut inside of the shadow root, which the library sees only with activate({ roots: [shadowRoot] }).
 */
export class DemoCard extends HTMLElement {
  constructor() {
    super();

    const root = this.attachShadow({ mode: "open" });

    root.innerHTML = `
      <style>
        :host { display: block; border: 1px solid #1a73e8; border-radius: 4px; padding: 12px; }
        div { margin-top: 12px; }
      </style>
      <slot></slot>
      <div>
        <button type="button" data-testid="btn-shadow" data-keybinding="shadow::alt+i">in the shadow root: alt+i</button>
        <output data-testid="count-shadow">0</output>
      </div>
    `;

    const count = root.querySelector("output")!;

    root.querySelector("button")!.addEventListener("click", () => {
      count.textContent = String(Number(count.textContent) + 1);
    });
  }
}

if (!customElements.get("demo-card")) {
  customElements.define("demo-card", DemoCard);
}
