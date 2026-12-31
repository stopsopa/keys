/** Demo 7: where a press is registered and where the user is just typing. Twin: demo/vanilla/inputs.ts */
import { useEffect, useState } from "react";

import "../lib/alert-box.js";
import { activate } from "../../keys/keys.ts";
import { describePress } from "../vanilla/shared.ts";
import type { Press } from "../vanilla/shared.ts";
import { hideLabel, showLabel } from "../vanilla/label.ts";
import { Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

let detected = false;

function Status({ field, presses }: { field: string; presses: Record<string, Press> }) {
  const press = presses[field];

  return (
    <span className="status" data-testid={`status-${field}`} data-registered={press?.registered}>
      {press?.text ?? "-"}
    </span>
  );
}

function Inputs() {
  const log = useLog();

  const counts = useCounts();

  const [presses, setPresses] = useState<Record<string, Press>>({});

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
        detected = true;

        const action = "click";

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });
  }, [write, clear]);

  useEffect(() => {
    const onKeydown = (event: KeyboardEvent) => {
      const press = describePress(event, detected);

      detected = false;

      if (press) {
        setPresses((before) => ({ ...before, [press.field]: press }));
      }
    };

    // window: runs after the listener of the library, which is on the document
    window.addEventListener("keydown", onKeydown);

    return () => window.removeEventListener("keydown", onKeydown);
  }, []);

  return (
    <Page id="inputs" log={log}>
      <alert-box type="note">
        Focus one of the fields and press <kbd>h</kbd>, then <kbd>alt+k</kbd>. In a field where you type, shortcuts
        without ctrl, meta or alt are ignored. The others work everywhere.
      </alert-box>
      <Section name="buttons" title="Buttons">
        <div className="row">
          <KeyButton name="h" keybinding="plain::h" counts={counts}>
            h
          </KeyButton>
          <Count name="h" counts={counts} />
          <KeyButton name="altk" keybinding="modified::alt+k" counts={counts}>
            alt+k
          </KeyButton>
          <Count name="altk" counts={counts} />
        </div>
      </Section>
      <Section name="fields" title="Fields">
        <div className="field" data-field="input">
          <div className="input-wrapper">
            <input type="text" id="field-input" placeholder=" " data-testid="field-input" />
            <label htmlFor="field-input">input</label>
          </div>
          <Status field="input" presses={presses} />
        </div>
        <div className="field" data-field="textarea">
          <div className="input-wrapper">
            <textarea id="field-textarea" placeholder=" " data-testid="field-textarea" />
            <label htmlFor="field-textarea">textarea</label>
          </div>
          <Status field="textarea" presses={presses} />
        </div>
        <div className="field" data-field="contenteditable">
          <div
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-label="contenteditable"
            data-testid="field-contenteditable"
          >
            contenteditable
          </div>
          <Status field="contenteditable" presses={presses} />
        </div>
        <div className="field" data-field="checkbox">
          <label>
            <input type="checkbox" data-testid="field-checkbox" /> checkbox: takes no text, only space operates it
          </label>
          <Status field="checkbox" presses={presses} />
        </div>
        <div className="field" data-field="div">
          <div tabIndex={0} data-testid="field-div">
            focusable div
          </div>
          <Status field="div" presses={presses} />
        </div>
        <div className="field">
          <div>the page, nothing focused</div>
          <Status field="page" presses={presses} />
        </div>
      </Section>
    </Page>
  );
}

render(<Inputs />);
