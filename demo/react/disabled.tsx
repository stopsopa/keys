/**
 * Demo 3 - disabled (React twin of ../vanilla/disabled.html): every way of blocking an element, each
 * with a toggle (PLAN.md 4.4): disabled attribute, <fieldset disabled> around, aria-disabled="true" on a
 * link, [inert] around, display: none on a parent. All start blocked: the shortcut does nothing.
 * The elements stay mounted and registered the whole time, only props change.
 */
import { useState } from "react";
import type { ReactNode } from "react";

import { Count, KeyButton, KeyLink, Page, Row, mount, useCount, useKeys, useLog } from "./shared.tsx";

function App() {
  const log = useLog();

  useKeys(log);

  const [blocked, setBlocked] = useState<Record<string, boolean>>({
    disabled: true,
    fieldset: true,
    aria: true,
    inert: true,
    hidden: true,
  });

  const [fieldsetCount, fieldsetPress] = useCount();
  const [inertCount, inertPress] = useCount();
  const [hiddenCount, hiddenPress] = useCount();

  function controls(name: string, label: ReactNode) {
    return (
      <>
        <p>{label}</p>
        <button
          type="button"
          className="secondary"
          data-testid={`toggle-${name}`}
          onClick={() => setBlocked((current) => ({ ...current, [name]: !current[name] }))}
        >
          toggle
        </button>
        <span className="status" data-testid={`state-${name}`}>
          {blocked[name] ? "blocked" : "active"}
        </span>
      </>
    );
  }

  return (
    <Page
      slug="disabled"
      log={log}
      intro={
        <p>
          Every way of blocking an element. Blocked element stays registered (it keeps its label), it is only skipped
          when the shortcut is pressed.
        </p>
      }
    >
      <Row
        title="disabled"
        controls={controls(
          "disabled",
          <>
            <code>disabled</code> attribute
          </>,
        )}
      >
        <KeyButton testid="btn-disabled" keybinding="disabled::alt+1" disabled={blocked.disabled}>
          button
        </KeyButton>
      </Row>
      <Row
        title="fieldset"
        controls={controls(
          "fieldset",
          <>
            <code>&lt;fieldset disabled&gt;</code> around
          </>,
        )}
      >
        <fieldset data-testid="wrap-fieldset" disabled={blocked.fieldset}>
          <button type="button" data-testid="btn-fieldset" data-keybinding="fieldset::alt+2" onClick={fieldsetPress}>
            button
          </button>
        </fieldset>
        <Count testid="btn-fieldset" value={fieldsetCount} />
      </Row>
      <Row
        title="aria"
        controls={controls(
          "aria",
          <>
            <code>aria-disabled="true"</code> on a link
          </>,
        )}
      >
        <KeyLink testid="link-aria" keybinding="aria::alt+3" href="#aria" aria-disabled={blocked.aria}>
          link to #aria
        </KeyLink>
      </Row>
      <Row
        title="inert"
        controls={controls(
          "inert",
          <>
            inside <code>[inert]</code>
          </>,
        )}
      >
        <div data-testid="wrap-inert" inert={blocked.inert}>
          <button type="button" data-testid="btn-inert" data-keybinding="inert::alt+4" onClick={inertPress}>
            button
          </button>
        </div>
        <Count testid="btn-inert" value={inertCount} />
      </Row>
      <Row
        title="hidden"
        controls={controls(
          "hidden",
          <>
            inside <code>display: none</code> (<code>alt+5</code>)
          </>,
        )}
      >
        <div data-testid="wrap-hidden" style={{ display: blocked.hidden ? "none" : undefined }}>
          <button type="button" data-testid="btn-hidden" data-keybinding="hidden::alt+5" onClick={hiddenPress}>
            button
          </button>
        </div>
        <Count testid="btn-hidden" value={hiddenCount} />
      </Row>
    </Page>
  );
}

mount(<App />);
