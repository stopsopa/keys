/**
 * Demo 9 - lifecycle (React twin of ../vanilla/lifecycle.html, PLAN.md 4.5): the library does nothing
 * until activate(), which returns deactivate(). Second activate() without deactivate() is ignored
 * (console.log, nothing started): said on the page. While deactivated the shortcut is dead. The page starts NOT activated.
 *
 * Here activate() is called from the buttons, not from an effect: deactivate() is kept in a ref and
 * called also when the component unmounts.
 */
import { useEffect, useRef, useState } from "react";

import { activate, isActive } from "../../keys/keys.ts";
import { loggedOptions } from "../shared/demos.ts";

import { KeyButton, Page, Row, mount, useLog } from "./shared.tsx";

function App() {
  const log = useLog();

  const deactivate = useRef<(() => void) | null>(null);

  const [active, setActive] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    return () => deactivate.current?.();
  }, []);

  function onActivate() {
    if (isActive()) {
      // ignored by the library: nothing is started, only a console.log. Its returned function does nothing,
      // so it must not replace the deactivate() we keep
      activate(loggedOptions(log.add));

      setError("second activate() ignored: already active, see the console");
    } else {
      deactivate.current = activate(loggedOptions(log.add));

      setError("");

      setActive(true);
    }
  }

  function onDeactivate() {
    deactivate.current?.();

    deactivate.current = null;

    setError("");

    setActive(false);
  }

  return (
    <Page
      slug="lifecycle"
      log={log}
      intro={
        <p>
          The library does nothing until <code>activate()</code>. Second <code>activate()</code> without{" "}
          <code>deactivate()</code> is ignored: nothing is started, the console says so.
        </p>
      }
    >
      <Row
        title=""
        controls={
          <>
            <button type="button" data-testid="btn-activate" onClick={onActivate}>
              activate()
            </button>
            <button type="button" className="secondary" data-testid="btn-deactivate" onClick={onDeactivate}>
              deactivate()
            </button>
            <span className="status" data-testid="state-active">
              {active ? "active" : "inactive"}
            </span>
            <div className="error-text" data-testid="error">
              {error}
            </div>
          </>
        }
      >
        <KeyButton testid="btn-ping" keybinding="ping::alt+p">
          ping
        </KeyButton>
      </Row>
    </Page>
  );
}

mount(<App />);
