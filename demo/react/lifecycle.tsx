/** Demo 8: activate, deactivate, error of the second activate. Twin: demo/vanilla/lifecycle.ts */
import { useCallback, useEffect, useRef, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { hideAllLabels, hideLabel, showLabel } from "../vanilla/label.ts";
import { Control, Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function Lifecycle() {
  const log = useLog();

  const { write, clear } = log;

  const counts = useCounts();

  const [status, setStatus] = useState({ state: "inactive", error: "" });

  const deactivate = useRef(() => {});

  const start = useCallback(() => {
    try {
      deactivate.current = activate({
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

      setStatus({ state: "active", error: "" });
    } catch (error) {
      setStatus({ state: "active", error: (error as Error).message });
    }
  }, [write]);

  const stop = useCallback(() => {
    deactivate.current();

    hideAllLabels();

    setStatus({ state: "inactive", error: "" });
  }, []);

  useEffect(() => {
    clear();

    start();

    return stop;
  }, [clear, start, stop]);

  return (
    <Page id="lifecycle" log={log}>
      <Section
        name="target"
        title="activate / deactivate"
        controls={
          <>
            <Control id="activate" onClick={start}>
              activate()
            </Control>
            <Control id="deactivate" onClick={stop}>
              deactivate()
            </Control>
            <div>
              State: <output data-testid="state">{status.state}</output>
            </div>
            <div className="error-text" data-testid="error">
              {status.error}
            </div>
          </>
        }
      >
        <div className="row">
          <KeyButton name="target" keybinding="target::alt+j" counts={counts}>
            alt+j
          </KeyButton>
          <Count name="target" counts={counts} />
        </div>
      </Section>
    </Page>
  );
}

render(<Lifecycle />);
