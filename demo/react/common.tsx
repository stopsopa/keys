/**
 * Frame of every React demo page: navigation, event log, tooltip with the shortcut, counters.
 * Twin: demo/vanilla/common.ts. The same data-testid and the same text of the log: one e2e spec tests both.
 */
import "interestfor";
import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { activate, formatShortcut } from "../../keys/keys.ts";
import type { ActivateOptions } from "../../keys/keys.ts";
import { DEMOS, TIP, withLog } from "../vanilla/shared.ts";
import type { DemoId } from "../vanilla/shared.ts";

export type Log = { text: string; write: (line: string) => void; clear: () => void };

export function useLog(): Log {
  const [text, setText] = useState("");

  const write = useCallback((line: string) => setText((before) => `${before}${line}\n`), []);

  const clear = useCallback(() => setText(""), []);

  return { text, write, clear };
}

/** library active as long as the component is mounted. options: read once, keep them outside of the component */
export function useKeys({ write, clear }: Log, options?: ActivateOptions) {
  const initial = useRef(options);

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate(withLog(write, initial.current));
  }, [write, clear]);
}

export function Page({ id, log, children }: { id: DemoId; log: Log; children: ReactNode }) {
  const { title } = DEMOS.find((demo) => demo.id === id)!;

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
      <main className="gcp-css">
        {children}
        <section>
          <h2>Event log</h2>
          <button type="button" className="secondary" data-testid="log-clear" onClick={log.clear}>
            Clear log
          </button>
          <pre className="log" data-testid="log">
            {log.text}
          </pre>
        </section>
      </main>
      <Tip />
    </>
  );
}

/** the only tooltip of the page: filled when it is about to be shown for event.source */
function Tip() {
  const ref = useRef<HTMLSpanElement>(null);

  const [text, setText] = useState("");

  useEffect(() => {
    const tip = ref.current!;

    const onInterest = (event: Event) => {
      const { source } = event as Event & { source: Element };

      setText(formatShortcut(source) ?? "no shortcut");
    };

    tip.addEventListener("interest", onInterest);

    return () => tip.removeEventListener("interest", onInterest);
  }, []);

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

  return <output data-testid="hash">{hash || "(empty)"}</output>;
}

export function render(node: ReactNode) {
  createRoot(document.getElementById("root")!).render(<StrictMode>{node}</StrictMode>);
}
