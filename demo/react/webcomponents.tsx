/** Demo 6: slotted element (tracked) and element in a shadow root (needs roots). Twin: demo/vanilla/webcomponents.ts */
import { useEffect, useRef, useState } from "react";

import "../lib/alert-box.js";
import "../vanilla/demo-card.ts";
import { activate } from "../../keys/keys.ts";
import { withLog } from "../vanilla/shared.ts";
import { Count, KeyButton, Page, render, useCounts, useLog } from "./common.tsx";

function WebComponents() {
  const log = useLog();

  const { write, clear } = log;

  const counts = useCounts();

  const [withRoots, setWithRoots] = useState(false);

  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    clear();

    return activate(withLog(write, { roots: withRoots ? [card.current!.shadowRoot!] : [] }));
  }, [withRoots, write, clear]);

  return (
    <Page id="webcomponents" log={log}>
      <alert-box type="important">
        Shortcut inside your web component doesn't work? Look at <code>roots</code>: elements in a shadow root are
        tracked only with <code>{"activate({ roots: [el.shadowRoot] })"}</code>.
      </alert-box>
      <p>
        <label>
          <input
            type="checkbox"
            data-testid="roots-toggle"
            checked={withRoots}
            onChange={(event) => setWithRoots(event.target.checked)}
          />{" "}
          activate with <code>roots</code>
        </label>
      </p>
      <demo-card data-testid="card" ref={card}>
        <KeyButton name="slotted" keybinding="slotted::alt+j" counts={counts}>
          slotted: alt+j
        </KeyButton>{" "}
        <Count name="slotted" counts={counts} />
      </demo-card>
    </Page>
  );
}

render(<WebComponents />);
