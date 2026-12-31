/** Demo 4: onDetect picks the action, focus in onCreated + natural Enter. Twin: demo/vanilla/ondetect.ts */
import { useState } from "react";

import type { ActivateOptions } from "../../keys/keys.ts";
import { decide } from "../vanilla/shared.ts";
import { Control, Count, KeyButton, Page, render, useCounts, useKeys, useLog } from "./common.tsx";

const options: ActivateOptions = {
  onCreated(el, prefix) {
    if (prefix === "natural") {
      el.focus();
    }
  },
  onDetect: (_el, prefix) => decide(prefix),
};

function OnDetect() {
  const log = useLog();

  const counts = useCounts();

  const [natural, setNatural] = useState(false);

  useKeys(log, options);

  return (
    <Page id="ondetect" log={log}>
      <p>
        <code>onDetect</code> decides by the prefix: default click, focus, or nothing at all.
      </p>
      <div className="row">
        <KeyButton name="default" keybinding="default::alt+j" counts={counts}>
          click: alt+j
        </KeyButton>
        <Count name="default" counts={counts} />
      </div>
      <div className="row">
        <KeyButton name="cancel" keybinding="cancel::alt+k" counts={counts}>
          cancelled: alt+k
        </KeyButton>
        <Count name="cancel" counts={counts} />
      </div>
      <div className="input-wrapper">
        <input type="text" id="focus" placeholder=" " data-testid="input-focus" data-keybinding="focus::alt+i" />
        <label htmlFor="focus">focused by alt+i</label>
      </div>
      <h2>Natural Enter</h2>
      <p>
        The button gets focus in <code>onCreated</code>, <code>onDetect</code> returns <code>null</code> for it: Enter
        is handled by the browser.
      </p>
      <div className="row">
        <Control id="natural-toggle" onClick={() => setNatural(!natural)}>
          create / remove
        </Control>
        <div className="box">
          {natural && (
            <KeyButton name="natural" keybinding="natural::enter" counts={counts}>
              press Enter
            </KeyButton>
          )}
        </div>
        <Count name="natural" counts={counts} />
      </div>
    </Page>
  );
}

render(<OnDetect />);
