/** Demo 9: shadow roots found automatically with autoBindShadowDom. Twin: demo/vanilla/autoshadow.ts */
import { useEffect, useRef, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { attachByHand, defineLateCard } from "../vanilla/demo-card.ts";
import { hideLabel, showLabel } from "../vanilla/label.ts";
import { Control, Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function AutoShadow() {
  const log = useLog();

  const { write, clear } = log;

  const counts = useCounts();

  const [card, setCard] = useState(false);

  const [nested, setNested] = useState(false);

  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
      // autoBindShadowDom: true is the default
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
  }, [write, clear]);

  return (
    <Page id="autoshadow" log={log}>
      <p>
        <code>activate()</code> is enough: open shadow roots are found by the library, <code>autoBindShadowDom</code> is
        on by default.
      </p>
      <p>
        <KeyButton name="page" keybinding="page::alt+m" counts={counts}>
          ordinary button: alt+m
        </KeyButton>{" "}
        <Count name="page" counts={counts} />
      </p>
      <Section
        name="card"
        title="Component added and removed"
        text={
          <>
            Its button is in the shadow root, nobody listed the root in <code>roots</code>.
          </>
        }
        controls={
          <>
            <Control id="card-add" onClick={() => setCard(true)}>
              add
            </Control>
            <Control id="card-remove" onClick={() => setCard(false)}>
              remove
            </Control>
          </>
        }
      >
        <div className="box">{card && <demo-card />}</div>
      </Section>
      <Section
        name="nested"
        title="Shadow root in a shadow root"
        text={<>The button is two levels deep.</>}
        controls={
          <>
            <Control id="nested-add" onClick={() => setNested(true)}>
              add
            </Control>
            <Control id="nested-remove" onClick={() => setNested(false)}>
              remove
            </Control>
          </>
        }
      >
        <div className="box">{nested && <nested-card />}</div>
      </Section>
      <Section
        name="late"
        title="Component defined later"
        text={
          <>The element is on the page from the start, its class comes after a click. Reload the page to start again.</>
        }
        controls={
          <>
            <Control id="late-define" onClick={defineLateCard}>
              define late-card
            </Control>
          </>
        }
      >
        <late-card />
      </Section>
      <Section
        name="byhand"
        title="Not found: attachShadow() on an element of the page"
        text={
          <>
            The browser reports it in no way, so alt+l does nothing. Here <code>roots</code> is needed.
          </>
        }
        controls={
          <>
            <Control id="byhand-attach" onClick={() => attachByHand(host.current!)}>
              attach
            </Control>
          </>
        }
      >
        <div data-testid="byhand-host" ref={host} />
      </Section>
    </Page>
  );
}

render(<AutoShadow />);
