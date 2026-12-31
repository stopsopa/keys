/** Demo 3: every way of blocking an element, each with a toggle. Twin: demo/vanilla/disabled.ts */
import { useEffect, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { hideLabel, showLabel } from "../vanilla/label.ts";
import { Count, Hash, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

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
  const [invisible, setInvisible] = useState(false);

  const { write, clear } = log;

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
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
    <Page id="disabled" log={log}>
      <p>
        Every element has its own shortcut. Block it with the checkbox: the shortcut stops working, nothing is
        unregistered.
      </p>
      <Section
        name="disabled"
        title="disabled"
        controls={
          <>
            <Toggle name="disabled" label="disabled" set={setDisabled} />
          </>
        }
      >
        <div className="row">
          <KeyButton name="disabled" keybinding="disabled::alt+1" counts={counts} disabled={disabled}>
            alt+1
          </KeyButton>
          <Count name="disabled" counts={counts} />
        </div>
      </Section>
      <Section
        name="fieldset"
        title="Fieldset"
        controls={
          <>
            <Toggle name="fieldset" label="fieldset disabled" set={setFieldset} />
          </>
        }
      >
        <div className="row">
          <fieldset disabled={fieldset}>
            <KeyButton name="fieldset" keybinding="fieldset::alt+2" counts={counts}>
              alt+2
            </KeyButton>
          </fieldset>
          <Count name="fieldset" counts={counts} />
        </div>
      </Section>
      <Section
        name="aria"
        title="aria-disabled on a link"
        controls={
          <>
            <Toggle name="aria" label='aria-disabled="true"' set={setAria} />
          </>
        }
      >
        <div className="row">
          <a
            href="#pressed"
            data-testid="btn-aria"
            data-keybinding="aria::alt+3"
            aria-disabled={aria}

            onClick={() => counts.hit("aria")}
          >
            link: alt+3
          </a>
          <Count name="aria" counts={counts} />
          <Hash />
        </div>
      </Section>
      <Section
        name="inert"
        title="inert"
        controls={
          <>
            <Toggle name="inert" label="inert on the parent" set={setInert} />
          </>
        }
      >
        <div className="row">
          <div inert={inert}>
            <KeyButton name="inert" keybinding="inert::alt+4" counts={counts}>
              alt+4
            </KeyButton>
          </div>
          <Count name="inert" counts={counts} />
        </div>
      </Section>
      <Section
        name="hidden"
        title="Not visible"
        controls={
          <>
            <Toggle name="hidden" label="display: none on the parent" set={setHidden} />
          </>
        }
      >
        <div className="row">
          <div style={{ display: hidden ? "none" : undefined }}>
            <KeyButton name="hidden" keybinding="hidden::alt+5" counts={counts}>
              alt+5
            </KeyButton>
          </div>
          <Count name="hidden" counts={counts} />
        </div>
      </Section>
      <Section
        name="invisible"
        title="visibility: hidden"
        controls={
          <>
            <Toggle name="invisible" label="visibility: hidden on the parent" set={setInvisible} />
          </>
        }
      >
        <div className="row">
          <div style={{ visibility: invisible ? "hidden" : undefined }}>
            <KeyButton name="invisible" keybinding="invisible::alt+6" counts={counts}>
              alt+6
            </KeyButton>
          </div>
          <Count name="invisible" counts={counts} />
        </div>
      </Section>
    </Page>
  );
}

render(<Disabled />);
