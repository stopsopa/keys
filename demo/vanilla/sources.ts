/**
 * "Source of this page": real files of the running demo in <ace-editor>, read from the server, not copies made
 * for presentation. So nothing is hidden and the shown code can't differ from the code which works.
 * Files of the demo itself are visible at once, helpers are loaded when unfolded. Used by both flavours.
 */
import { createEditor } from "./live-html.ts";
import type { DemoId } from "./shared.ts";

type Source = { url: string; about: string; helper: boolean };

function sourcesOf(id: DemoId, flavour: "vanilla" | "react"): Source[] {
  const ext = flavour === "vanilla" ? "ts" : "tsx";

  const card: Source[] =
    id === "webcomponents" || id === "autoshadow"
      ? [{ url: "../vanilla/demo-card.ts", about: "the web components", helper: false }]
      : [];

  return [
    { url: `./${id}.${ext}`, about: "this demo", helper: false },
    ...card,
    { url: `./common.${ext}`, about: "writing to the log, counters, frame of the page", helper: true },
    { url: "../vanilla/shared.ts", about: "shared by native JS and React", helper: true },
    { url: "../vanilla/label.ts", about: "dark labels with the current shortcut", helper: true },
    { url: "../vanilla/live-html.ts", about: "column HTML now", helper: true },
  ];
}

async function load(url: string): Promise<string> {
  // ?raw: vite dev server would answer with compiled code. Any other server ignores it
  const response = await fetch(`${url}?raw`);

  if (!response.ok) {
    return `// ${url}: ${response.status}`;
  }

  const text = await response.text();

  // vite answers with a module: export default "content"
  const wrapped = text.match(/^export default (".*")/);

  return wrapped ? JSON.parse(wrapped[1]) : text;
}

/** returns function which removes everything from host */
export function mountSources(host: HTMLElement, id: DemoId, flavour: "vanilla" | "react"): () => void {
  for (const { url, about, helper } of sourcesOf(id, flavour)) {
    const name = url.split("/").pop()!;

    const details = document.createElement("details");

    const summary = document.createElement("summary");

    summary.dataset.testid = `summary-${name}`;

    summary.textContent = `${name} - ${about}`;

    details.append(summary);

    let isLoaded = false;

    // fires also for the ones open from the start
    details.addEventListener("toggle", async () => {
      if (isLoaded || !details.open) {
        return;
      }

      isLoaded = true;

      const text = await load(url);

      createEditor(details, name.endsWith(".tsx") ? "tsx" : "typescript", text.trimEnd(), `source-${name}`);
    });

    details.open = !helper;

    host.append(details);
  }

  return () => host.replaceChildren();
}
