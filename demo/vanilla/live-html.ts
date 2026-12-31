/**
 * Column "HTML now" of the demo pages: current html of an example in <ace-editor>, printed again after every
 * change of the DOM. Hovering over an element of the example highlights its html. Used by both flavours.
 * The idea comes from source-panel.js of https://github.com/stopsopa/gcp-css
 *
 * Everything is printed as it is in the DOM, also data-testid, counters and labels: the source below uses them.
 * Only long lists are cut.
 *
 * The address of Ace itself is in the html: <meta data-main-ace="...">
 */
import "../lib/ace-web-component.js";
import type AceEditorComponent from "../lib/ace-web-component.js";

const VOID = new Set(["input", "br", "hr", "img"]);

const MAX_LINE = 70;

// longer lists of children (1000 buttons) are cut
const MAX_CHILDREN = 20;

const SHOWN_WHEN_CUT = 3;

/** element -> its first and last line */
type Lines = Map<Element, [number, number]>;

export function createEditor(host: HTMLElement, lang: string, value: string, testId: string): AceEditorComponent {
  const editor = document.createElement("ace-editor") as AceEditorComponent;

  editor.setAttribute("lang", lang);
  editor.setAttribute("readonly", "");
  editor.setAttribute("tab-size", "2");
  editor.dataset.testid = testId;
  editor.value = value;

  host.append(editor);

  if (value !== "") {
    reservePlace(editor);
  }

  return editor;
}

/**
 * Until Ace is loaded the editor is a small box, then it grows and everything below jumps - also a button which
 * is just being clicked. So the place is taken from the start: number of lines (with wrapping) x their height.
 */
function reservePlace(editor: AceEditorComponent) {
  const LINE_HEIGHT = 16;

  const CHAR_WIDTH = 7.2;

  const GUTTER = 50;

  const columns = Math.max(20, Math.floor((editor.clientWidth - GUTTER) / CHAR_WIDTH));

  const count = editor.value
    .split("\n")
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.replaceAll("\t", "  ").length / columns)), 0);

  editor.style.height = `${count * LINE_HEIGHT}px`;
  editor.style.overflow = "hidden";

  void editor.ready.then(() => {
    // after that the component measures itself a few times, for a moment also too high: wait until it is over
    setTimeout(() => {
      editor.style.height = "";
      editor.style.overflow = "";
    }, 150);
  });
}

/** shadow root worth showing: not the ones of components used only to build the page */
function shadowOf(el: Element): ShadowRoot | null {
  return el.matches("popover-modal, alert-box") ? null : el.shadowRoot;
}

function textOf(node: Node): string {
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
}

function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}

function printChildren(parent: ParentNode & Node, indent: string, out: string[], lines: Lines) {
  const children = [...parent.childNodes].filter(
    (node) => node instanceof Element || (node.nodeType === Node.TEXT_NODE && textOf(node) !== ""),
  );

  const shown = children.length > MAX_CHILDREN ? children.slice(0, SHOWN_WHEN_CUT) : children;

  for (const child of shown) {
    if (child instanceof Element) {
      print(child, indent, out, lines);
    } else {
      out.push(indent + escapeText(textOf(child)));
    }
  }

  if (shown.length < children.length) {
    out.push(`${indent}<!-- ... ${children.length - shown.length} more -->`);
  }
}

function print(el: Element, indent: string, out: string[], lines: Lines) {
  const start = out.length;

  const tag = el.tagName.toLowerCase();

  const attributes = [...el.attributes].map(({ name, value }) =>
    value === "" ? name : `${name}="${value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`,
  );

  const end = VOID.has(tag) ? " />" : ">";

  let open = `${indent}<${[tag, ...attributes].join(" ")}${end}`;

  if (open.length > MAX_LINE && attributes.length > 1) {
    open = [`${indent}<${tag}`, ...attributes.map((text) => `${indent}  ${text}`), `${indent}${end.trim()}`].join("\n");
  }

  out.push(...open.split("\n"));

  if (!VOID.has(tag)) {
    const shadow = shadowOf(el);

    if (shadow === null && el.children.length === 0) {
      out[out.length - 1] += `${escapeText(textOf(el))}</${tag}>`;
    } else {
      if (shadow) {
        out.push(`${indent}  <template shadowrootmode="open">`);

        printChildren(shadow, `${indent}    `, out, lines);

        out.push(`${indent}  </template>`);
      }

      printChildren(el, `${indent}  `, out, lines);

      out.push(`${indent}</${tag}>`);
    }
  }

  lines.set(el, [start, out.length - 1]);
}

/** creates the editor in host and keeps it equal to the content of example. Returns function which removes it */
export function mountLiveHtml(example: HTMLElement, host: HTMLElement, testId: string): () => void {
  const editor = createEditor(host, "html", "", testId);

  let lines: Lines = new Map();

  let hovered: Element | null = null;

  let marker: number | null = null;

  let frame = 0;

  function highlight() {
    const native = editor.getEditor();

    if (!native) {
      return;
    }

    if (marker !== null) {
      native.session.removeMarker(marker);

      marker = null;
    }

    const range = hovered ? lines.get(hovered) : undefined;

    if (range) {
      const { ace } = window as unknown as {
        ace: { require: (name: string) => { Range: new (...args: number[]) => unknown } };
      };

      const { Range } = ace.require("ace/range");

      // ace_selection: styled by every theme, page css doesn't reach the shadow root of the editor
      marker = native.session.addMarker(new Range(range[0], 0, range[1], 1), "ace_selection", "fullLine");
    }
  }

  function render() {
    const out: string[] = [];

    lines = new Map();

    printChildren(example, "", out, lines);

    // again after every render, for new shadow roots. The same node observed twice is reported once
    for (const node of [example, ...lines.keys()]) {
      const root = node === example ? example : shadowOf(node);

      if (root) {
        observer.observe(root, { attributes: true, childList: true, characterData: true, subtree: true });
      }
    }

    editor.value = out.length > 0 ? out.join("\n") : "<!-- nothing here now -->";

    highlight();
  }

  // once per frame, no matter how many changes
  function schedule() {
    cancelAnimationFrame(frame);

    frame = requestAnimationFrame(render);
  }

  const onOver = (event: Event) => {
    let el = event.target instanceof Element ? event.target : null;

    while (el && !lines.has(el)) {
      el = el.parentElement;
    }

    hovered = el;

    highlight();
  };

  const onLeave = () => {
    hovered = null;

    highlight();
  };

  const observer = new MutationObserver(schedule);

  // attachShadow() and customElements.define() change the page without a mutation: they happen after a click here
  document.addEventListener("click", schedule);

  example.addEventListener("pointerover", onOver);

  example.addEventListener("pointerleave", onLeave);

  render();

  reservePlace(editor);

  return () => {
    observer.disconnect();

    document.removeEventListener("click", schedule);

    cancelAnimationFrame(frame);

    example.removeEventListener("pointerover", onOver);

    example.removeEventListener("pointerleave", onLeave);

    editor.remove();
  };
}
