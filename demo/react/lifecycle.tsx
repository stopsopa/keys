/** Demo 8: activate, deactivate, error of the second activate. Twin: demo/vanilla/lifecycle.ts */
import { useCallback, useEffect, useRef, useState } from "react";

import { activate } from "../../keys/keys.ts";
import { withLog } from "../vanilla/shared.ts";
import { Control, Count, KeyButton, Page, render, useCounts, useLog } from "./common.tsx";

function Lifecycle() {
  const log = useLog();

  const { write, clear } = log;

  const counts = useCounts();

  const [status, setStatus] = useState({ state: "inactive", error: "" });

  const deactivate = useRef(() => {});

  const start = useCallback(() => {
    try {
      deactivate.current = activate(withLog(write));

      setStatus({ state: "active", error: "" });
    } catch (error) {
      setStatus({ state: "active", error: (error as Error).message });
    }
  }, [write]);

  const stop = useCallback(() => {
    deactivate.current();

    setStatus({ state: "inactive", error: "" });
  }, []);

  useEffect(() => {
    clear();

    start();

    return stop;
  }, [clear, start, stop]);

  return (
    <Page id="lifecycle" log={log}>
      <p>
        State: <output data-testid="state">{status.state}</output>
      </p>
      <div className="row">
        <Control id="activate" onClick={start}>
          activate()
        </Control>
        <Control id="deactivate" onClick={stop}>
          deactivate()
        </Control>
      </div>
      <p className="error-text" data-testid="error">
        {status.error}
      </p>
      <div className="row">
        <KeyButton name="target" keybinding="target::alt+j" counts={counts}>
          alt+j
        </KeyButton>
        <Count name="target" counts={counts} />
      </div>
    </Page>
  );
}

render(<Lifecycle />);
