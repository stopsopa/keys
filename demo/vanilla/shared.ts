/**
 * Frame of every vanilla demo page, so the html of a demo holds only the demo itself (PLAN.md section 5):
 *   1. page(slug): navigation to the other demos and to the React twin, title, and the two columns on
 *      the right of the demo:
 *        - code: live html of the elements (shared/source.ts) + how the library is called, in <ace-editor>
 *        - the event log (<pre data-testid="log"> + button data-testid="log-clear")
 *   2. counters: a click on any element with data-testid="x" increments data-testid="count-x" - shows
 *      which element was triggered by the shortcut
 *   3. button(): creates a button with data-keybinding for the demos building the DOM
 *
 * Expected html (rows of two cells: controls | elements, the elements in [data-stage="title of the row"]):
 *
 *   <body class="gcp-css">
 *     <main class="demo">
 *       <section class="rows">
 *         <div class="controls">...</div>
 *         <div class="stage" data-stage="">...elements with data-keybinding...</div>
 *       </section>
 *     </main>
 *     <script type="module" src="./static.js"></script>
 *
 * and in the script:
 *
 *   const log = page("static");
 *   activate(loggedOptions(log));
 */
import { DEMOS } from "../shared/demos.ts";
import { watchSource } from "../shared/source.ts";

function link(href: string, text: string, testid: string, className: string = ""): HTMLAnchorElement {
  const a = document.createElement("a");

  a.href = href;

  a.textContent = text;

  a.dataset.testid = testid;

  a.className = className;

  return a;
}

/**
 * Renders the frame of the page.
 *
 * @returns function appending one line to the event log
 */
export function page(slug: string): (line: string) => void {
  const index = DEMOS.findIndex((demo) => demo.slug === slug);

  const main = document.querySelector("main.demo") as HTMLElement;

  const section = main.querySelector("section") as HTMLElement;

  const nav = document.createElement("nav");

  nav.className = "nav";

  nav.append(link("../../index.html", "keys", "nav-home"));

  DEMOS.forEach((demo, i) => {
    nav.append(
      link(`./${demo.slug}.html`, `${i + 1}. ${demo.title}`, `nav-${demo.slug}`, demo.slug === slug ? "current" : ""),
    );
  });

  nav.append(link(`../react/${slug}.html`, "the same demo in React", "nav-twin", "twin"));

  main.before(nav);

  const h1 = document.createElement("h1");

  h1.className = "wide";

  h1.textContent = `${index + 1}. ${DEMOS[index].title} - native JS`;

  section.prepend(h1);

  const source = document.createElement("aside");

  source.className = "source";

  source.innerHTML = `
    <div class="panel-head"><strong>html of the elements, right now</strong></div>
    <ace-editor id="source-html" data-testid="source" lang="html" readonly></ace-editor>
    <div class="panel-head"><strong>javascript</strong></div>
    <ace-editor id="source-js" lang="javascript" readonly></ace-editor>
  `;

  (source.querySelector("#source-js") as HTMLElement & { value: string }).value = DEMOS[index].code;

  const aside = document.createElement("aside");

  aside.className = "log";

  aside.innerHTML = `
    <div class="panel-head">
      <strong>event log</strong>
      <button type="button" class="secondary gcp-small" data-testid="log-clear">clear</button>
    </div>
    <pre data-testid="log"></pre>
  `;

  main.append(source, aside);

  watchSource(section, source.querySelector("#source-html") as HTMLElement);

  const pre = aside.querySelector("pre") as HTMLPreElement;

  (aside.querySelector("button") as HTMLButtonElement).addEventListener("click", () => {
    pre.textContent = "";
  });

  document.addEventListener("click", (event) => {
    const el = (event.target as Element).closest("[data-testid]");

    if (el) {
      const count = document.querySelector(`[data-testid="count-${el.getAttribute("data-testid")}"]`);

      if (count) {
        count.textContent = String(Number(count.textContent) + 1);
      }
    }
  });

  return function (line: string) {
    pre.append(`${line}\n`);

    pre.scrollTop = pre.scrollHeight;
  };
}

/** <button data-testid data-keybinding>label</button> */
export function button(testid: string, keybinding: string | null, label: string): HTMLButtonElement {
  const el = document.createElement("button");

  el.type = "button";

  el.dataset.testid = testid;

  el.textContent = label;

  if (keybinding !== null) {
    el.setAttribute("data-keybinding", keybinding);
  }

  return el;
}

/** <output class="count" data-testid="count-<testid>">0</output>: counter of clicks of the element with the testid */
export function count(testid: string): HTMLOutputElement {
  const el = document.createElement("output");

  el.className = "count";

  el.dataset.testid = `count-${testid}`;

  el.textContent = "0";

  return el;
}

export function byTestId<T extends HTMLElement = HTMLElement>(testid: string): T {
  return document.querySelector(`[data-testid="${testid}"]`) as T;
}
