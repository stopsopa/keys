/** Demo 1: elements present from the first render, default action (click). Twin: demo/vanilla/static.ts */
import { useEffect } from "react";

import { activate } from "../../keys/keys.ts";
import { TIP } from "../vanilla/shared.ts";
import { Count, Hash, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function Static() {
  const log = useLog();

  const counts = useCounts();

  const { write, clear } = log;

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
      onCreated(el, _prefix, attrValue) {
        write(`+ created ${el.tagName} ${attrValue}`);
      },
      onRemoved(el, _prefix, attrValue) {
        write(`- removed ${el.tagName} ${attrValue}`);
      },
      onDetect(el, _prefix, attrValue) {
        const action = "click";

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });
  }, [write, clear]);

  return (
    <Page id="static" log={log}>
      <p>Everything below is there from the first render. Press a shortcut: the element gets clicked.</p>
      <Section name="save" title="Prefix and shortcut">
        <div className="row">
          <KeyButton name="save" keybinding="save::alt+s" counts={counts}>
            Save: alt+s
          </KeyButton>
          <Count name="save" counts={counts} />
        </div>
      </Section>
      <Section name="multi" title="Alternatives">
        <div className="row">
          <KeyButton name="multi" keybinding="two alternatives ::Shift + Ctrl + 8 | alt+5" counts={counts}>
            Alternatives: alt+5 or ctrl+shift+8
          </KeyButton>
          <Count name="multi" counts={counts} />
        </div>
      </Section>
      <Section name="plain" title="No prefix, no modifier">
        <div className="row">
          <KeyButton name="plain" keybinding="g" counts={counts}>
            g
          </KeyButton>
          <Count name="plain" counts={counts} />
        </div>
      </Section>
      <Section name="link" title="Link">
        <div className="row">
          <a
            href="#pressed"
            data-testid="link"
            data-keybinding="link::alt+l"
            interestfor={TIP}
            onClick={() => counts.hit("link")}
          >
            Link: alt+l
          </a>
          <Count name="link" counts={counts} />
          <Hash />
        </div>
      </Section>
    </Page>
  );
}

render(<Static />);
