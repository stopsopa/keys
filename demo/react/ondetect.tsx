/** Demo 4: onDetect picks the action, focus in onCreated + natural Enter. Twin: demo/vanilla/ondetect.ts */
import { useEffect, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { TIP } from "../vanilla/shared.ts";
import { Control, Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function OnDetect() {
  const log = useLog();

  const counts = useCounts();

  const [natural, setNatural] = useState(false);

  const { write, clear } = log;

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
      onCreated(el, prefix, attrValue) {
        write(`+ created ${el.tagName} ${attrValue}`);

        if (prefix === "natural") {
          el.focus();
        }
      },
      onRemoved(el, _prefix, attrValue) {
        write(`- removed ${el.tagName} ${attrValue}`);
      },
      onDetect(el, prefix, attrValue) {
        let action: "click" | "focus" | null = "click";

        if (prefix === "focus") {
          action = "focus";
        }

        // natural: the button has focus, so the browser itself clicks it on Enter
        if (prefix === "cancel" || prefix === "natural") {
          action = null;
        }

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });
  }, [write, clear]);

  return (
    <Page id="ondetect" log={log}>
      <p>
        <code>onDetect</code> decides by the prefix: default click, focus, or nothing at all.
      </p>
      <Section name="default" title="Click">
        <div className="row">
          <KeyButton name="default" keybinding="default::alt+j" counts={counts}>
            click: alt+j
          </KeyButton>
          <Count name="default" counts={counts} />
        </div>
      </Section>
      <Section name="cancel" title="Cancelled">
        <div className="row">
          <KeyButton name="cancel" keybinding="cancel::alt+k" counts={counts}>
            cancelled: alt+k
          </KeyButton>
          <Count name="cancel" counts={counts} />
        </div>
      </Section>
      <Section name="focus" title="Focus">
        <div className="input-wrapper">
          <input
            type="text"
            id="focus"
            placeholder=" "
            data-testid="input-focus"
            data-keybinding="focus::alt+i"
            popoverTarget={TIP}
            data-popover-hover=""
          />
          <label htmlFor="focus">focused by alt+i</label>
        </div>
      </Section>
      <Section
        name="natural"
        title="Natural Enter"
        text={
          <>
            The button gets focus in <code>onCreated</code>, <code>onDetect</code> returns <code>null</code> for it:
            Enter is handled by the browser.
          </>
        }
        controls={
          <>
            <Control id="natural-toggle" onClick={() => setNatural(!natural)}>
              create / remove
            </Control>
          </>
        }
      >
        <div className="row">
          <div className="box">
            {natural && (
              <KeyButton name="natural" keybinding="natural::enter" counts={counts}>
                press Enter
              </KeyButton>
            )}
          </div>
          <Count name="natural" counts={counts} />
        </div>
      </Section>
    </Page>
  );
}

render(<OnDetect />);
