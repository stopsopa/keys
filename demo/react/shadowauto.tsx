/**
 * Demo 7 - shadow DOM auto (React twin of ../vanilla/shadowauto.html): autoBindShadowDom, on by default.
 * The same <demo-card> as in demo 6 (../shared/demo-card.ts, a button with data-keybinding in its open
 * shadow root), but nothing is handed over in `roots` and no refs are needed - the library finds the
 * shadow roots itself:
 *   - of a component rendered from the start (initial scan)
 *   - of a component rendered later (bound when its host appears, dropped with "- removed" when unmounted)
 *   - of a custom element which is rendered before its class is defined: <late-card> gets its shadow
 *     root only at customElements.define(), the library waits for that
 */
import { useEffect, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { DemoCard, defineDemoCard } from "../shared/demo-card.ts";
import { loggedOptions } from "../shared/demos.ts";

import { Page, Row, mount, useLog } from "./shared.tsx";

defineDemoCard();

function App() {
  const log = useLog();

  const { add, clear } = log;

  const [second, setSecond] = useState(false);

  useEffect(() => {
    clear();

    // autoBindShadowDom is true by default: nothing to pass
    return activate(loggedOptions(add));
  }, [add, clear]);

  return (
    <Page
      slug="shadowauto"
      log={log}
      intro={
        <alert-box type="tip">
          Nothing has to be handed over: by default (<code>autoBindShadowDom: true</code>) the library finds open shadow
          roots itself. Compare with demo 6, where it is switched off and the same component needs <code>roots</code>.
          Closed shadow roots stay invisible: those still need <code>roots</code>.
        </alert-box>
      }
    >
      <Row
        title="present from the start"
        controls={<p>Component present in the html from the start: its shadow root is found by the initial scan.</p>}
      >
        <demo-card name="first" keybinding="first::alt+1"></demo-card>
      </Row>
      <Row
        title="added later"
        controls={
          <>
            <p>Component added and removed later: its shadow root is bound when it appears, dropped when it leaves.</p>
            <button type="button" className="secondary" data-testid="card-add" onClick={() => setSecond(true)}>
              add component
            </button>
            <button type="button" className="secondary" data-testid="card-remove" onClick={() => setSecond(false)}>
              remove component
            </button>
          </>
        }
      >
        <div className="box" data-testid="host-card">
          {second && <demo-card name="second" keybinding="second::alt+2"></demo-card>}
        </div>
      </Row>
      <Row
        title="defined later"
        controls={
          <>
            <p>
              <code>&lt;late-card&gt;</code> is in the html, but its class is not defined yet: no shadow root, nothing
              to track. The library waits for the definition.
            </p>
            <button
              type="button"
              className="secondary"
              data-testid="card-define"
              onClick={() => {
                if (!customElements.get("late-card")) {
                  customElements.define("late-card", class extends DemoCard {});
                }
              }}
            >
              customElements.define("late-card")
            </button>
          </>
        }
      >
        <late-card name="late" keybinding="late::alt+3"></late-card>
      </Row>
    </Page>
  );
}

mount(<App />);
