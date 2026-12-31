/**
 * Live html of the demo: the column "html" of every demo page shows the code of the elements exactly
 * as they are in the DOM right now, printed again after every change (button added, attribute changed,
 * element moved, modal opened...). The idea comes from the panel "HTML of the form" of gcp-css
 * (source-panel.js), here the output goes to an <ace-editor> (skill ace-editor-web-component).
 *
 * What is printed: content of every [data-stage] element inside of the watched root, each preceded by
 * a comment with its title (value of data-stage) - one block per section of the demo.
 *
 * Not printed on purpose (mechanics of the demo page, not what a user of the library would write):
 *   - counters of clicks (.count) and elements with data-source-skip
 *   - attributes data-testid, data-shortcut-label, data-no-tooltip, class="box"
 *   - what a custom element renders in its shadow root (only its tag and light DOM children), unless
 *     that shadow root holds elements with data-keybinding: then it is printed as <template shadowrootmode>
 *   - more than BULK_LIMIT children of one element: the rest is summarised in a comment (bulk demo)
 *
 *   const stop = watchSource(document.querySelector(".rows"), document.querySelector("ace-editor"));
 */
const SKIP_ATTRIBUTES = ["data-testid", "data-shortcut-label", "data-no-tooltip", "data-stage"];

const VOID = ["input", "br", "hr", "img"];

const BULK_LIMIT = 12;

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function isSkipped(node: Node): boolean {
  return node instanceof Element && (node.classList.contains("count") || node.hasAttribute("data-source-skip"));
}

function openTag(el: Element): string {
  let attrs = "";

  for (const attr of Array.from(el.attributes)) {
    const isDemoClass = attr.name === "class" && (attr.value === "box" || attr.value === "");

    // left behind by React after the last property of the style was removed
    const isEmptyStyle = attr.name === "style" && attr.value === "";

    if (!SKIP_ATTRIBUTES.includes(attr.name) && !isDemoClass && !isEmptyStyle) {
      attrs += attr.value === "" ? ` ${attr.name}` : ` ${attr.name}="${escapeAttr(attr.value)}"`;
    }
  }

  return `<${el.tagName.toLowerCase()}${attrs}${VOID.includes(el.tagName.toLowerCase()) ? " />" : ">"}`;
}

function text(node: Node): string {
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
}

function render(node: Node, indent: string): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const content = text(node);

    return content === "" ? "" : `${indent}${escapeText(content)}\n`;
  }

  if (!(node instanceof Element) || isSkipped(node)) {
    return "";
  }

  const tag = node.tagName.toLowerCase();

  if (VOID.includes(tag)) {
    return `${indent}${openTag(node)}\n`;
  }

  // shadow root holding elements with data-keybinding: shown the way it is written as declarative shadow DOM
  const shadow = node.shadowRoot && node.shadowRoot.querySelector("[data-keybinding]") ? node.shadowRoot : null;

  if (shadow) {
    let inner = `${indent}  <template shadowrootmode="open">\n`;

    shadow.childNodes.forEach((child) => {
      if (!(child instanceof HTMLStyleElement)) {
        inner += render(child, `${indent}    `);
      }
    });

    inner += `${indent}  </template>\n`;

    node.childNodes.forEach((child) => {
      inner += render(child, `${indent}  `);
    });

    return `${indent}${openTag(node)}\n${inner}${indent}</${tag}>\n`;
  }

  const children = Array.from(node.childNodes).filter(
    (child) => !isSkipped(child) && (child instanceof Element || text(child) !== ""),
  );

  if (children.length === 0) {
    return `${indent}${openTag(node)}</${tag}>\n`;
  }

  if (children.every((child) => child.nodeType === Node.TEXT_NODE)) {
    return `${indent}${openTag(node)}${escapeText(text(node))}</${tag}>\n`;
  }

  let inner = "";

  children.slice(0, BULK_LIMIT).forEach((child) => {
    inner += render(child, `${indent}  `);
  });

  if (children.length > BULK_LIMIT) {
    inner += `${indent}  <!-- ... and ${children.length - BULK_LIMIT} more -->\n`;
  }

  return `${indent}${openTag(node)}\n${inner}${indent}</${tag}>\n`;
}

/** html of all [data-stage] sections inside of the root */
export function serialize(root: Element): string {
  let html = "";

  for (const stage of root.querySelectorAll("[data-stage]")) {
    const title = stage.getAttribute("data-stage");

    let block = "";

    stage.childNodes.forEach((child) => {
      block += render(child, "");
    });

    if (title !== "") {
      block = `<!-- ${title} -->\n${block}`;
    }

    if (block !== "") {
      html += `${html === "" ? "" : "\n"}${block}`;
    }
  }

  return html.trimEnd();
}

/**
 * Keeps the editor filled with the current html of the root: now and after every change, at most once
 * per frame no matter how many mutations.
 *
 * @param editor <ace-editor>: assigning .value is safe also before the component is initialized
 * @returns function which stops watching
 */
export function watchSource(root: Element, editor: HTMLElement): () => void {
  let scheduled = 0;

  function print() {
    scheduled = 0;

    (editor as HTMLElement & { value: string }).value = serialize(root);
  }

  const observer = new MutationObserver(() => {
    if (scheduled === 0) {
      scheduled = requestAnimationFrame(print);
    }
  });

  observer.observe(root, { attributes: true, childList: true, characterData: true, subtree: true });

  print();

  return function () {
    observer.disconnect();

    cancelAnimationFrame(scheduled);
  };
}
