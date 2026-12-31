/**
 * Demo 3 - disabled (React twin of ../vanilla/disabled.html): every way of blocking an element, each
 * with a toggle (PLAN.md 4.4): disabled attribute, <fieldset disabled> around, aria-disabled="true" on a
 * link, [inert] around, display: none on a parent. All start blocked: the shortcut does nothing.
 * The elements stay mounted and registered the whole time, only props change.
 */
import { useState } from "react";
import type { ReactNode } from "react";

import { KeyButton, KeyLink, Page, mount, useKeys, useLog } from "./shared.tsx";

function Row({
  name,
  blocked,
  toggle,
  label,
  children,
}: {
  name: string;
  blocked: boolean;
  toggle: (name: string) => void;
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="row">
      <button type="button" className="secondary" data-testid={`toggle-${name}`} onClick={() => toggle(name)}>
        toggle
      </button>
      {children}
      <span className="status" data-testid={`state-${name}`}>
        {blocked ? "blocked" : "active"}
      </span>
      <span>{label}</span>
    </div>
  );
}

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

  function toggle(name: string) {
    setBlocked((current) => ({ ...current, [name]: !current[name] }));
  }

  return (
    <Page slug="disabled" log={log}>
      <p>
        Every way of blocking an element. Blocked element stays registered, it is only skipped when the shortcut is
        pressed.
      </p>
      <Row
        name="disabled"
        blocked={blocked.disabled}
        toggle={toggle}
        label={
          <>
            <code>disabled</code> attribute, <code>alt+1</code>
          </>
        }
      >
        <KeyButton testid="btn-disabled" keybinding="disabled::alt+1" code={false} disabled={blocked.disabled}>
          button
        </KeyButton>
      </Row>
      <Row
        name="fieldset"
        blocked={blocked.fieldset}
        toggle={toggle}
        label={
          <>
            <code>&lt;fieldset disabled&gt;</code> around, <code>alt+2</code>
          </>
        }
      >
        <FieldsetRow blocked={blocked.fieldset} />
      </Row>
      <Row
        name="aria"
        blocked={blocked.aria}
        toggle={toggle}
        label={
          <>
            <code>aria-disabled="true"</code> on a link, <code>alt+3</code>
          </>
        }
      >
        <KeyLink testid="link-aria" keybinding="aria::alt+3" code={false} href="#aria" aria-disabled={blocked.aria}>
          link to #aria
        </KeyLink>
      </Row>
      <Row
        name="inert"
        blocked={blocked.inert}
        toggle={toggle}
        label={
          <>
            inside <code>[inert]</code>, <code>alt+4</code>
          </>
        }
      >
        <Wrapped testid="btn-inert" keybinding="inert::alt+4">
          {(button) => (
            <div data-testid="wrap-inert" inert={blocked.inert}>
              {button}
            </div>
          )}
        </Wrapped>
      </Row>
      <Row
        name="hidden"
        blocked={blocked.hidden}
        toggle={toggle}
        label={
          <>
            inside <code>display: none</code>, <code>alt+5</code>
          </>
        }
      >
        <Wrapped testid="btn-hidden" keybinding="hidden::alt+5">
          {(button) => (
            <div data-testid="wrap-hidden" style={{ display: blocked.hidden ? "none" : undefined }}>
              {button}
            </div>
          )}
        </Wrapped>
      </Row>
    </Page>
  );
}

function FieldsetRow({ blocked }: { blocked: boolean }) {
  return (
    <Wrapped testid="btn-fieldset" keybinding="fieldset::alt+2">
      {(button) => (
        <fieldset data-testid="wrap-fieldset" disabled={blocked}>
          {button}
        </fieldset>
      )}
    </Wrapped>
  );
}

/** button with data-keybinding inside of a wrapper given by the caller, its counter outside of the wrapper */
function Wrapped({
  testid,
  keybinding,
  children,
}: {
  testid: string;
  keybinding: string;
  children: (button: ReactNode) => ReactNode;
}) {
  const [count, setCount] = useState(0);

  return (
    <>
      {children(
        <button type="button" data-testid={testid} data-keybinding={keybinding} onClick={() => setCount(count + 1)}>
          button
        </button>,
      )}
      <output className="count" data-testid={`count-${testid}`}>
        {count}
      </output>
    </>
  );
}

mount(<App />);
