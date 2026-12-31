/**
 * Frame of every React demo page - the React twin of ../vanilla/shared.ts. The twins render the same
 * elements with the same data-testid and write the same text to the event log, so one Playwright spec
 * covers both flavours (PLAN.md section 6):
 *   - mount(<App />): renders the page into #root
 *   - useLog(): lines of the event log
 *   - useKeys(log, decide, created): activate() in an effect, the returned deactivate() is the cleanup
 *     (StrictMode runs the effect twice in dev: activate, deactivate, activate - no double handling)
 *   - <Page slug log>: navigation to the other demos and to the vanilla twin, title, the event log
 *   - <KeyButton> / <KeyLink>: element with data-keybinding + counter of its clicks + the raw attribute
 *   - <Count>: counter alone
 *
 * Styles and the pieces of the skills are imported here once: gcp-css, tooltip (popover.css, popover.js,
 * interestfor polyfill - skill popover-react-tooltip), <alert-box>.
 */
import "../../libs/gcp-css.css";
import "../../libs/popover.css";
import "../demo.css";

import "interestfor";
import "../../libs/popover.js";
import "../../libs/alert-box.js";

import { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { activate } from "../../keys/keys.ts";
import { DEMOS, loggedOptions } from "../shared/demos.ts";
import type { Decide } from "../shared/demos.ts";

export function mount(app: ReactNode) {
  createRoot(document.getElementById("root")!).render(<StrictMode>{app}</StrictMode>);
}

export type Log = {
  lines: string[];
  add: (line: string) => void;
  clear: () => void;
};

export function useLog(): Log {
  const [lines, setLines] = useState<string[]>([]);

  const add = useCallback((line: string) => setLines((current) => [...current, line]), []);

  const clear = useCallback(() => setLines([]), []);

  return useMemo(() => ({ lines, add, clear }), [lines, add, clear]);
}

/**
 * The library active for the whole life of the page, feeding the event log.
 *
 * @param decide onDetect of the demo, default: always "click". Read once, at the first render
 * @param created extra work of the demo in onCreated
 */
export function useKeys(log: Log, decide?: Decide, created?: (el: Element, prefix: string | null) => void) {
  const { add, clear } = log;

  useEffect(() => {
    clear();

    return activate(loggedOptions(add, decide, created));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- decide and created: only the ones of the first render
  }, [add, clear]);
}

export function Page({ slug, log, children }: { slug: string; log: Log; children: ReactNode }) {
  const index = DEMOS.findIndex((demo) => demo.slug === slug);

  return (
    <>
      <nav className="nav">
        <a href="../../index.html" data-testid="nav-home">
          keys
        </a>
        {DEMOS.map((demo, i) => (
          <a
            key={demo.slug}
            href={`./${demo.slug}.html`}
            data-testid={`nav-${demo.slug}`}
            className={demo.slug === slug ? "current" : ""}
          >
            {i + 1}. {demo.title}
          </a>
        ))}
        <a href={`../vanilla/${slug}.html`} data-testid="nav-twin" className="twin">
          the same demo in native JS
        </a>
      </nav>
      <main className="demo">
        <section>
          <h1>
            {index + 1}. {DEMOS[index].title} - React
          </h1>
          {children}
        </section>
        <aside className="log">
          <div className="log-head">
            <strong>event log</strong>
            <button type="button" className="secondary gcp-small" data-testid="log-clear" onClick={log.clear}>
              clear
            </button>
          </div>
          <pre data-testid="log">{log.lines.map((line) => `${line}\n`).join("")}</pre>
        </aside>
      </main>
    </>
  );
}

export function Count({ testid, value }: { testid: string; value: number }) {
  return (
    <output className="count" data-testid={`count-${testid}`}>
      {value}
    </output>
  );
}

/** number + function incrementing it: counter of clicks */
export function useCount(): [number, () => void] {
  const [value, setValue] = useState(0);

  const increment = useCallback(() => setValue((current) => current + 1), []);

  return [value, increment];
}

type KeyProps = {
  testid: string;
  /** value of data-keybinding, without it the element has no shortcut */
  keybinding?: string;
  /** false: only the element and the counter */
  code?: boolean;
  children: ReactNode;
};

/** <button data-keybinding> + counter of its clicks + the raw attribute as text */
export function KeyButton({
  testid,
  keybinding,
  code = true,
  children,
  onClick,
  ...rest
}: KeyProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  const [count, increment] = useCount();

  return (
    <>
      <button
        type="button"
        data-testid={testid}
        data-keybinding={keybinding}
        onClick={(event) => {
          increment();

          onClick?.(event);
        }}
        {...rest}
      >
        {children}
      </button>
      <Count testid={testid} value={count} />
      {code && keybinding !== undefined && <code>data-keybinding="{keybinding}"</code>}
    </>
  );
}

/** <a data-keybinding> + counter of its clicks + the raw attribute as text */
export function KeyLink({
  testid,
  keybinding,
  code = true,
  children,
  onClick,
  ...rest
}: KeyProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const [count, increment] = useCount();

  return (
    <>
      <a
        data-testid={testid}
        data-keybinding={keybinding}
        onClick={(event) => {
          increment();

          onClick?.(event);
        }}
        {...rest}
      >
        {children}
      </a>
      <Count testid={testid} value={count} />
      {code && keybinding !== undefined && <code>data-keybinding="{keybinding}"</code>}
    </>
  );
}
