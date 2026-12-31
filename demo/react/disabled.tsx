/** Demo 3: every way of blocking an element, each with a toggle. Twin: demo/vanilla/disabled.ts */
import { useState } from "react";

import { TIP } from "../vanilla/shared.ts";
import { Count, Hash, KeyButton, Page, render, useCounts, useKeys, useLog } from "./common.tsx";

function Toggle({ name, label, set }: { name: string; label: string; set: (checked: boolean) => void }) {
  return (
    <label>
      <input type="checkbox" data-testid={`toggle-${name}`} onChange={(event) => set(event.target.checked)} /> {label}
    </label>
  );
}

function Disabled() {
  const log = useLog();

  const counts = useCounts();

  const [disabled, setDisabled] = useState(false);
  const [fieldset, setFieldset] = useState(false);
  const [aria, setAria] = useState(false);
  const [inert, setInert] = useState(false);
  const [hidden, setHidden] = useState(false);

  useKeys(log);

  return (
    <Page id="disabled" log={log}>
      <p>
        Every element has its own shortcut. Block it with the checkbox: the shortcut stops working, nothing is
        unregistered.
      </p>
      <div className="row">
        <Toggle name="disabled" label="disabled" set={setDisabled} />
        <KeyButton name="disabled" keybinding="disabled::alt+1" counts={counts} disabled={disabled}>
          alt+1
        </KeyButton>
        <Count name="disabled" counts={counts} />
      </div>
      <div className="row">
        <Toggle name="fieldset" label="fieldset disabled" set={setFieldset} />
        <fieldset disabled={fieldset}>
          <KeyButton name="fieldset" keybinding="fieldset::alt+2" counts={counts}>
            alt+2
          </KeyButton>
        </fieldset>
        <Count name="fieldset" counts={counts} />
      </div>
      <div className="row">
        <Toggle name="aria" label='aria-disabled="true"' set={setAria} />
        <a
          href="#pressed"
          data-testid="btn-aria"
          data-keybinding="aria::alt+3"
          aria-disabled={aria}
          interestfor={TIP}
          onClick={() => counts.hit("aria")}
        >
          link: alt+3
        </a>
        <Count name="aria" counts={counts} />
        hash: <Hash />
      </div>
      <div className="row">
        <Toggle name="inert" label="inert on the parent" set={setInert} />
        <div inert={inert}>
          <KeyButton name="inert" keybinding="inert::alt+4" counts={counts}>
            alt+4
          </KeyButton>
        </div>
        <Count name="inert" counts={counts} />
      </div>
      <div className="row">
        <Toggle name="hidden" label="display: none on the parent" set={setHidden} />
        <div style={{ display: hidden ? "none" : undefined }}>
          <KeyButton name="hidden" keybinding="hidden::alt+5" counts={counts}>
            alt+5
          </KeyButton>
        </div>
        <Count name="hidden" counts={counts} />
      </div>
    </Page>
  );
}

render(<Disabled />);
