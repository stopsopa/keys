/**
 * Homepage (index.html): table of demos, table of problematic shortcuts and the generator of the attribute.
 * Built by vite. The generator reads keys with the same function the library uses: eventToShortcut().
 */
import "./lib/ace-web-component.js";
import type AceEditorComponent from "./lib/ace-web-component.js";
import "./lib/alert-box.js";
import { createLocationStore } from "./lib/queryparams/core/locationStore.ts";
import { createQueryParams } from "./lib/queryparams/core/queryParams.ts";
import vanillaTabs from "./lib/vanilla-tabs.esm.js";
import { ATTRIBUTE, detectPlatform, eventToShortcut, parseAttr } from "../keys/keys.ts";
import { PROBLEMS, findProblems } from "./problems.ts";
import { DEMOS } from "./vanilla/shared.ts";

function byTestId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.querySelector<T>(`[data-testid="${id}"]`)!;
}

function cell(...content: (string | Node)[]): HTMLTableCellElement {
  const td = document.createElement("td");

  td.append(...content);

  return td;
}

function link(href: string, testId: string, text: string): HTMLAnchorElement {
  const a = document.createElement("a");

  a.href = href;
  a.dataset.testid = testId;
  a.textContent = text;

  return a;
}

DEMOS.forEach(({ id, title, what }, i) => {
  const tr = document.createElement("tr");

  tr.append(
    cell(String(i + 1)),
    cell(title),
    cell(what),
    cell(link(`./demo/react/${id}.html`, `link-${id}-react`, "React")),
    cell(link(`./demo/vanilla/${id}.html`, `link-${id}-vanilla`, "Native JS")),
  );

  byTestId("demos").append(tr);
});

for (const { level, platform, shortcuts, problem } of PROBLEMS) {
  const tr = document.createElement("tr");

  const where = platform === null ? "all" : platform === "mac" ? "macOS" : "Windows / Linux";

  tr.append(cell(level), cell(where), cell(shortcuts.join(", ")), cell(problem));

  byTestId("problems").append(tr);
}

// ---- selected tab in the url: ?p=format, ?p=generator, no p = demos ----

// order of the tabs in index.html
const PAGES = ["demos", "format", "generator"];

const store = createLocationStore(
  createQueryParams({
    page: {
      default: "demos",
      key: "p",
      history: "push", // back button returns to the previous tab
      encode: (value) => value,
      decode: (value) => (PAGES.includes(value) ? value : "demos"),
    },
  }),
);

const tabs = byTestId("tabs");

function showPage() {
  const buttons = [...tabs.querySelectorAll("[data-buttons] > *")];

  const index = PAGES.indexOf(store.getParams().page);

  if (!buttons[index].classList.contains("active")) {
    vanillaTabs.activeByIndex(tabs, index);
  }
}

vanillaTabs.autoenable();

showPage();

store.subscribe(showPage);

// registered after the initial tab is shown: only later changes are written to the url
tabs.addEventListener("vanilla-tabs:change", (event) => {
  const { index } = (event as CustomEvent<{ index: number }>).detail;

  if (PAGES[index] !== store.getParams().page) {
    store.setParam("page", PAGES[index]);
  }
});

// ---- generator ----

const platform = detectPlatform();

const capture = byTestId<HTMLInputElement>("gen-capture");
const prefix = byTestId<HTMLInputElement>("gen-prefix");
const useMod = byTestId<HTMLInputElement>("gen-mod");
const add = byTestId<HTMLButtonElement>("gen-add");
const copy = byTestId<HTMLButtonElement>("gen-copy");
const output = byTestId<AceEditorComponent>("gen-output");
const error = byTestId("gen-error");
const warnings = byTestId("gen-warnings");

// as captured: "mod" is applied when the output is built, so the checkbox works also after capturing
let captured: string[] = [];

let isAppending = false;

function toMod(shortcut: string): string {
  const symbols = shortcut.split("+");

  const [primary, other] = platform === "mac" ? ["meta", "ctrl"] : ["ctrl", "meta"];

  // mod can't be combined with ctrl / meta
  if (!symbols.includes(primary) || symbols.includes(other)) {
    return shortcut;
  }

  return ["mod", ...symbols.filter((symbol) => symbol !== primary)].join("+");
}

function refresh() {
  const shortcuts = captured.map((shortcut) => (useMod.checked ? toMod(shortcut) : shortcut)).join("|");

  const label = prefix.value.trim();

  const value = label === "" ? shortcuts : `${label}::${shortcuts}`;

  capture.value = shortcuts;

  let result = "";

  error.textContent = "";

  if (captured.length > 0) {
    try {
      parseAttr(value);

      const escaped = value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

      result = `${ATTRIBUTE}="${escaped}"`;
    } catch (e) {
      error.textContent = (e as Error).message;
    }
  }

  output.value = result;

  copy.disabled = result === "";

  add.disabled = captured.length === 0 || isAppending;

  warnings.replaceChildren(
    ...captured.flatMap((shortcut) =>
      findProblems(shortcut, platform).map(({ level, problem }) => {
        const box = document.createElement("alert-box");

        box.setAttribute("type", "warning");

        box.textContent = `${shortcut} - ${level}: ${problem}`;

        return box;
      }),
    ),
  );
}

capture.addEventListener("keydown", (event) => {
  const shortcut = eventToShortcut(event);

  // Tab and Shift+Tab have to leave the field, otherwise it would be a trap for people using only the keyboard
  if (shortcut === null || shortcut === "tab" || shortcut === "shift+tab") {
    return;
  }

  event.preventDefault();

  if (event.repeat) {
    return;
  }

  captured = isAppending ? [...new Set([...captured, shortcut])] : [shortcut];

  isAppending = false;

  refresh();
});

prefix.addEventListener("input", refresh);

useMod.addEventListener("change", refresh);

add.addEventListener("click", () => {
  isAppending = true;

  refresh();

  capture.focus();
});

copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText(output.value);

  copy.textContent = "Copied";

  setTimeout(() => {
    copy.textContent = "Copy";
  }, 1500);
});

refresh();
