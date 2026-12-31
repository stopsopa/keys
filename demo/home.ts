/**
 * Homepage (index.html): table of demos, table of problematic shortcuts and the generator of the attribute.
 * Built by vite. The generator reads keys with the same function the library uses: eventToShortcut().
 */
import "./lib/alert-box.js";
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

vanillaTabs.autoenable();

// ---- generator ----

const platform = detectPlatform();

const capture = byTestId<HTMLInputElement>("gen-capture");
const prefix = byTestId<HTMLInputElement>("gen-prefix");
const useMod = byTestId<HTMLInputElement>("gen-mod");
const add = byTestId<HTMLButtonElement>("gen-add");
const copy = byTestId<HTMLButtonElement>("gen-copy");
const output = byTestId("gen-output");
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

  output.textContent = "";
  error.textContent = "";

  if (captured.length > 0) {
    try {
      parseAttr(value);

      const escaped = value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

      output.textContent = `${ATTRIBUTE}="${escaped}"`;
    } catch (e) {
      error.textContent = (e as Error).message;
    }
  }

  copy.disabled = output.textContent === "";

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
  await navigator.clipboard.writeText(output.textContent);

  copy.textContent = "Copied";

  setTimeout(() => {
    copy.textContent = "Copy";
  }, 1500);
});

refresh();
