/** Demo 6: slotted element (tracked) and element in a shadow root (needs roots). Twin: demo/vanilla/webcomponents.ts */
import { useEffect, useRef, useState } from "react";

import "../lib/alert-box.js";
import "../vanilla/demo-card.ts";
import { activate } from "../../keys/keys.ts";
import { hideAllLabels, hideLabel, showLabel } from "../vanilla/label.ts";
import { Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function WebComponents() {
  const log = useLog();

  const { write, clear } = log;

  const counts = useCounts();

  const [withRoots, setWithRoots] = useState(false);

  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    clear();

    const deactivate = activate({
      // default is true, off here to show binding by hand
      autoBindShadowDom: false,
      roots: withRoots ? [card.current!.shadowRoot!] : [],
      onCreated(el, _prefix, attrValue) {
        write(`+ created ${el.tagName} ${attrValue}`);
        showLabel(el);
      },
      onRemoved(el, _prefix, attrValue) {
        write(`- removed ${el.tagName} ${attrValue}`);
        hideLabel(el);
      },
      onDetect(el, _prefix, attrValue) {
        const action = "click";

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });

    return () => {
      deactivate();

      hideAllLabels();
    };
  }, [withRoots, write, clear]);

  return (
    <Page id="webcomponents" log={log}>
      <alert-box type="important">
        This demo runs with <code>autoBindShadowDom: false</code>: elements in a shadow root are tracked only when the
        root is given in <code>roots</code>. By default the library finds open shadow roots by itself: see the demo{" "}
        <a href="./autoshadow.html" data-testid="link-autoshadow">
          Shadow DOM auto
        </a>
        .
      </alert-box>
      <Section
        name="card"
        title="Slotted button and button in the shadow root"
        controls={
          <>
            <label>
              <input
                type="checkbox"
                data-testid="roots-toggle"
                checked={withRoots}
                onChange={(event) => setWithRoots(event.target.checked)}
              />{" "}
              activate with <code>roots</code>
            </label>
          </>
        }
      >
        <demo-card data-testid="card" ref={card}>
          <KeyButton name="slotted" keybinding="slotted::alt+j" counts={counts}>
            slotted: alt+j
          </KeyButton>{" "}
          <Count name="slotted" counts={counts} />
        </demo-card>
      </Section>
    </Page>
  );
}

render(<WebComponents />);
