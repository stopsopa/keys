/**
 * Demo 6 - web components (React twin of ../vanilla/webcomponents.html, PLAN.md 4.3). <demo-card>
 * (../shared/demo-card.ts) has a button in its shadow root and takes a slotted button:
 *   - slotted button is rendered by React into the light DOM: tracked, nothing to do
 *   - button in the shadow root: the library doesn't see it until the root is handed over with
 *     activate({ roots: [card.shadowRoot] })
 * The toggle is a dependency of the effect: cleanup deactivate(), then activate() without / with roots.
 */
import { useEffect, useRef, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { defineDemoCard } from "../shared/demo-card.ts";
import { loggedOptions } from "../shared/demos.ts";

import { Count, Page, Row, mount, useCount, useLog } from "./shared.tsx";

defineDemoCard();

function App() {
  const log = useLog();

  const { add } = log;

  const card = useRef<HTMLElement>(null);

  const [withRoots, setWithRoots] = useState(false);

  const [slottedCount, slottedPress] = useCount();

  useEffect(() => {
    return activate({
      ...loggedOptions(add),
      roots: withRoots ? [card.current!.shadowRoot!] : [],
    });
  }, [add, withRoots]);

  return (
    <Page
      slug="webcomponents"
      log={log}
      intro={
        <alert-box type="warning">
          Shortcut inside your web component doesn't work? Look at <code>roots</code>: the library doesn't see inside
          shadow roots until you hand them over: <code>{"activate({ roots: [element.shadowRoot] })"}</code>. Or let the
          library find them: demo 7.
        </alert-box>
      }
    >
      <Row
        title="web component"
        controls={
          <>
            <p>Restarts the library without / with the shadow root of the component.</p>
            <button
              type="button"
              className="secondary"
              data-testid="toggle-roots"
              onClick={() => setWithRoots(!withRoots)}
            >
              toggle roots
            </button>
            <span className="status" data-testid="state-roots">
              {withRoots ? "with roots" : "without roots"}
            </span>
            <p>Presses of the slotted button:</p>
            <Count testid="btn-slotted" value={slottedCount} />
          </>
        }
      >
        <demo-card data-testid="card" ref={card}>
          <button type="button" data-testid="btn-slotted" data-keybinding="slotted::alt+s" onClick={slottedPress}>
            slotted
          </button>
        </demo-card>
      </Row>
    </Page>
  );
}

mount(<App />);
