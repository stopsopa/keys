/**
 * Frame of every React demo page: navigation, event log, tooltip with the shortcut, counters.
 * Twin: demo/vanilla/common.ts. The same data-testid and the same text of the log: one e2e spec tests both.
 */
import "interestfor";
import "../lib/popover.js";
import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { mountLiveHtml } from "../vanilla/live-html.ts";
import { DEMOS, TIP } from "../vanilla/shared.ts";
import type { DemoId } from "../vanilla/shared.ts";
import { mountSources } from "../vanilla/sources.ts";
import { watchTip } from "../vanilla/tip.ts";

export type Log = { text: string; write: (line: string) => void; clear: () => void };

export function useLog(): Log {
  const [text, setText] = useState("");

  const write = useCallback((line: string) => setText((before) => `${before}${line}\n`), []);

  const clear = useCallback(() => setText(""), []);

  return { text, write, clear };
}

export function Page({ id, log, children }: { id: DemoId; log: Log; children: ReactNode }) {
  const { title } = DEMOS.find((demo) => demo.id === id)!;

  const pre = useRef<HTMLPreElement>(null);

  const snippet = useRef<HTMLDivElement>(null);

  // the newest line visible
  useEffect(() => {
    pre.current!.scrollTop = pre.current!.scrollHeight;
  }, [log.text]);

  useEffect(() => mountSources(snippet.current!, id, "react"), [id]);

  return (
    <>
      <header className="page-header gcp-css">
        <nav>
          <a href="../../index.html" data-testid="nav-home">
            home
          </a>
          {DEMOS.map((demo) => (
            <a
              key={demo.id}
              href={`./${demo.id}.html`}
              data-testid={`nav-${demo.id}`}
              aria-current={demo.id === id ? "page" : undefined}
            >
              {demo.title}
            </a>
          ))}
        </nav>
        <h1>{title} - React</h1>
        <a href={`../vanilla/${id}.html`} data-testid="nav-twin">
          the same demo in native JS
        </a>
      </header>
      <main className="gcp-css demo">
        <div className="sections">
          {children}
          {/* last row, in the same column as the html of the examples */}
          <section className="snippet">
            <div className="code" ref={snippet} />
          </section>
        </div>
        <aside>
          <div className="aside-title">
            <h2>Event log</h2>
            <button type="button" className="secondary gcp-small" data-testid="log-clear" onClick={log.clear}>
              Clear log
            </button>
          </div>
          <pre className="log" data-testid="log" ref={pre}>
            {log.text}
          </pre>
        </aside>
      </main>
      <Tip />
    </>
  );
}

type SectionProps = {
  name: string;
  title: string;
  text?: ReactNode;
  /** first column, none: the section has only the example and its html */
  controls?: ReactNode;
  children: ReactNode;
};

/** one row of the page: controls | example | live html of the example */
export function Section({ name, title, text, controls, children }: SectionProps) {
  const example = useRef<HTMLDivElement>(null);

  const code = useRef<HTMLDivElement>(null);

  useEffect(() => mountLiveHtml(example.current!, code.current!, `html-${name}`), [name]);

  return (
    <section data-section={name}>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {controls && <div className="controls">{controls}</div>}
      <div className="example" ref={example}>
        {children}
      </div>
      <div className="code" ref={code} />
    </section>
  );
}

/** the only tooltip of the page */
function Tip() {
  const ref = useRef<HTMLSpanElement>(null);

  const [text, setText] = useState("");

  useEffect(() => watchTip(ref.current!, setText), []);

  return (
    <span ref={ref} id={TIP} popover="hint" data-popover className="bottom shortcut-tip">
      {text}
    </span>
  );
}

/** counters of clicks by name */
export function useCounts() {
  const [counts, setCounts] = useState<Record<string, number>>({});

  const hit = useCallback(
    (name: string) => setCounts((before) => ({ ...before, [name]: (before[name] ?? 0) + 1 })),
    [],
  );

  return { counts, hit };
}

export type Counts = ReturnType<typeof useCounts>;

type KeyButtonProps = ComponentProps<"button"> & { name: string; keybinding: string; counts: Counts };

/** button with a shortcut, its clicks are counted */
export function KeyButton({ name, keybinding, counts, ...rest }: KeyButtonProps) {
  return (
    <button
      type="button"
      data-testid={`btn-${name}`}
      data-keybinding={keybinding}
      interestfor={TIP}
      onClick={() => counts.hit(name)}
      {...rest}
    />
  );
}

export function Count({ name, counts }: { name: string; counts: Counts }) {
  return <output data-testid={`count-${name}`}>{counts.counts[name] ?? 0}</output>;
}

/** button which drives the demo, without a shortcut */
export function Control({ id, ...rest }: Omit<ComponentProps<"button">, "id"> & { id: string }) {
  return <button type="button" className="secondary" data-testid={id} {...rest} />;
}

export function Hash() {
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const show = () => setHash(location.hash);

    window.addEventListener("hashchange", show);

    return () => window.removeEventListener("hashchange", show);
  }, []);

  return (
    <span>
      hash: <output data-testid="hash">{hash || "(empty)"}</output>
    </span>
  );
}

export function render(node: ReactNode) {
  createRoot(document.getElementById("root")!).render(<StrictMode>{node}</StrictMode>);
}
