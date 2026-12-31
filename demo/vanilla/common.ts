/**
 * Frame of every vanilla demo page: navigation, event log, tooltip with the shortcut, counters.
 * Twin: demo/react/common.tsx
 *
 * Conventions in the html:
 *   <button data-counter="save" ...> <output data-testid="count-save">   clicks are counted
 *   <a href="#pressed">                                                  hash is shown in data-testid="hash"
 *   interestfor="shortcut-tip"                                           tooltip built by formatShortcut()
 */
import { formatShortcut } from "../../keys/keys.ts";
import { DEMOS, TIP } from "./shared.ts";
import type { DemoId } from "./shared.ts";

export function byTestId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.querySelector<T>(`[data-testid="${id}"]`);

  if (el) {
    return el;
  }

  throw new Error(`common.ts error: no element with data-testid="${id}"`);
}

export function onClick(testId: string, fn: () => void) {
  byTestId(testId).addEventListener("click", fn);
}

export type Log = { write: (line: string) => void; clear: () => void };

/** call it before activate() */
export function mountPage(id: DemoId): Log {
  const { title } = DEMOS.find((demo) => demo.id === id)!;

  const header = document.createElement("header");

  header.className = "page-header gcp-css";

  header.innerHTML = `
    <nav>
      <a href="../../index.html" data-testid="nav-home">home</a>
      ${DEMOS.map(
        (demo) =>
          `<a href="./${demo.id}.html" data-testid="nav-${demo.id}"${demo.id === id ? ' aria-current="page"' : ""}>${demo.title}</a>`,
      ).join("\n")}
    </nav>
    <h1>${title} - native JS</h1>
    <a href="../react/${id}.html" data-testid="nav-twin">the same demo in React</a>
  `;

  document.body.prepend(header);

  const section = document.createElement("section");

  section.innerHTML = `
    <h2>Event log</h2>
    <button type="button" class="secondary" data-testid="log-clear">Clear log</button>
    <pre class="log" data-testid="log"></pre>
  `;

  document.querySelector("main")!.append(section);

  const pre = byTestId("log");

  const log: Log = {
    write: (line) => pre.append(`${line}\n`),
    clear: () => pre.replaceChildren(),
  };

  onClick("log-clear", log.clear);

  mountTip();

  document.addEventListener("click", (event) => {
    const el = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-counter]") : null;

    if (el) {
      const output = byTestId(`count-${el.dataset.counter}`);

      output.textContent = String(Number(output.textContent) + 1);
    }
  });

  const hash = document.querySelector('[data-testid="hash"]');

  if (hash) {
    const show = () => {
      hash.textContent = location.hash || "(empty)";
    };

    window.addEventListener("hashchange", show);

    show();
  }

  return log;
}

function mountTip() {
  const tip = document.createElement("span");

  tip.id = TIP;
  tip.className = "bottom shortcut-tip";
  tip.setAttribute("popover", "hint");
  tip.setAttribute("data-popover", "");

  // interest: the tooltip is about to be shown for event.source
  tip.addEventListener("interest", (event) => {
    const { source } = event as Event & { source: Element };

    tip.textContent = formatShortcut(source) ?? "no shortcut";
  });

  document.body.append(tip);
}
