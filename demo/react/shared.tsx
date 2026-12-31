/**
 * Frame of every React demo page - the React twin of ../vanilla/shared.ts. The twins render the same
 * elements with the same data-testid and write the same text to the event log, so one Playwright spec
 * covers both flavours (PLAN.md section 6):
 *   - mount(<App />): renders the page into #root
 *   - useLog(): lines of the event log
 *   - useKeys(log, decide, created): activate() in an effect, the returned deactivate() is the cleanup
 *     (StrictMode runs the effect twice in dev: activate, deactivate, activate - no double handling)
 *   - <Page slug log intro>: navigation, title, and the columns of the page: the demo (rows of
 *     controls | elements), the code (live html of the elements + how the library is called, both in
 *     <ace-editor>), the event log
 *   - <Row title controls>: one row of the demo, children are the elements with data-keybinding
 *   - <KeyButton> / <KeyLink>: element with data-keybinding + counter of its clicks
 *   - <Count>: counter alone
 *
 * Styles and the pieces of the skills are imported here once: gcp-css, <alert-box>, <ace-editor>.
 */
import "../../libs/gcp-css.css";
import "../demo.css";

import "../../libs/alert-box.js";
import "../../libs/ace-web-component.js";

import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { activate } from "../../keys/keys.ts";
import { DEMOS, loggedOptions } from "../shared/demos.ts";
import type { Decide } from "../shared/demos.ts";
import { watchSource } from "../shared/source.ts";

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

/**
 * @param intro text / alert above the rows
 * @param children the rows of the demo: <Row> (or anything with className "wide" to span both columns)
 */
export function Page({
  slug,
  log,
  intro,
  children,
}: {
  slug: string;
  log: Log;
  intro: ReactNode;
  children: ReactNode;
}) {
  const index = DEMOS.findIndex((demo) => demo.slug === slug);

  const rows = useRef<HTMLElement>(null);

  const source = useRef<HTMLElement>(null);

  const pre = useRef<HTMLPreElement>(null);

  // the event log follows its end: the newest line is always in view
  useEffect(() => {
    pre.current!.scrollTop = pre.current!.scrollHeight;
  }, [log.lines]);

  // live html of the elements: printed again after every change of the DOM, whoever made it
  useEffect(() => watchSource(rows.current!, source.current!), []);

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
        <section className="rows" ref={rows}>
          <h1 className="wide">
            {index + 1}. {DEMOS[index].title} - React
          </h1>
          <div className="wide">{intro}</div>
          <div className="head">controls</div>
          <div className="head">elements</div>
          {children}
        </section>
        <aside className="source">
          <div className="panel-head">
            <strong>html of the elements, right now</strong>
          </div>
          <ace-editor id="source-html" data-testid="source" lang="html" readonly ref={source}></ace-editor>
          <div className="panel-head">
            <strong>javascript</strong>
          </div>
          <ace-editor id="source-js" lang="javascript" readonly value={DEMOS[index].code}></ace-editor>
        </aside>
        <aside className="log">
          <div className="panel-head">
            <strong>event log</strong>
            <button type="button" className="secondary gcp-small" data-testid="log-clear" onClick={log.clear}>
              clear
            </button>
          </div>
          <pre data-testid="log" ref={pre}>
            {log.lines.map((line) => `${line}\n`).join("")}
          </pre>
        </aside>
      </main>
    </>
  );
}

/**
 * One row of the demo: controls on the left, elements with data-keybinding on the right.
 *
 * @param title name of the row in the live html (comment above its code), "" for none
 */
export function Row({ title, controls, children }: { title: string; controls: ReactNode; children?: ReactNode }) {
  return (
    <>
      <div className="controls">{controls}</div>
      <div className="stage" data-stage={title}>
        {children}
      </div>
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
  children: ReactNode;
};

/** <button data-keybinding> + counter of its clicks */
export function KeyButton({
  testid,
  keybinding,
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
    </>
  );
}

/** <a data-keybinding> + counter of its clicks */
export function KeyLink({
  testid,
  keybinding,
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
    </>
  );
}
