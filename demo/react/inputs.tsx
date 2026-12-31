/**
 * Demo 8 - inputs (React twin of ../vanilla/inputs.html): typing is not a shortcut (PLAN.md 4.2).
 * Two buttons: plain "h" and "alt+k". With focus in a field where the user types (input, textarea,
 * contenteditable) "h" is ignored by the library, in a plain focusable div it is registered.
 * "alt+k" is registered in all of them.
 *
 * The status next to every field is fed by this demo, not by the library: onKeyDown of the field
 * remembers the counter of the button, and after the event went through the whole page (the library
 * listens on the document) checks if the counter moved.
 */
import { useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

import { eventToShortcut } from "../../keys/keys.ts";

import { Count, Page, Row, mount, useKeys, useLog } from "./shared.tsx";

/** shortcut => prefix of the testid of the status */
const WATCHED: Record<string, string> = {
  h: "status",
  "alt+k": "status-altk",
};

type Status = { text: string; className: string };

function App() {
  const log = useLog();

  useKeys(log);

  /** presses of the two buttons, by shortcut. In a ref too: read in a timeout, after the press */
  const presses = useRef<Record<string, number>>({ h: 0, "alt+k": 0 });

  const [counts, setCounts] = useState<Record<string, number>>({ h: 0, "alt+k": 0 });

  const [statuses, setStatuses] = useState<Record<string, Status>>({});

  function press(shortcut: string) {
    presses.current[shortcut] += 1;

    setCounts({ ...presses.current });
  }

  function onKeyDown(field: string, event: KeyboardEvent) {
    const shortcut = eventToShortcut(event) ?? "";

    if (WATCHED[shortcut] && !event.repeat) {
      const before = presses.current[shortcut];

      setTimeout(() => {
        const registered = presses.current[shortcut] > before;

        setStatuses((current) => ({
          ...current,
          [`${WATCHED[shortcut]}-${field}`]: registered
            ? { text: `${shortcut} pressed here → registered`, className: "status registered" }
            : { text: `${shortcut} pressed here → ignored, you are typing`, className: "status ignored" },
        }));
      }, 0);
    }
  }

  function field(name: string, render: (handler: (event: KeyboardEvent) => void) => ReactNode) {
    return (
      <div className="controls wide no-gcp-css">
        {render((event) => onKeyDown(name, event))}
        {["status", "status-altk"].map((prefix) => {
          const status = statuses[`${prefix}-${name}`] ?? { text: "-", className: "status" };

          return (
            <span key={prefix} className={status.className} data-testid={`${prefix}-${name}`}>
              {status.text}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <Page
      slug="inputs"
      log={log}
      intro={
        <alert-box type="note">
          Typing is not a shortcut. With focus in a field (input, textarea, select, contenteditable) shortcuts without{" "}
          <code>ctrl</code> / <code>meta</code> / <code>alt</code> are ignored: <code>h</code> is just a letter there.
          Shortcuts with one of those modifiers (<code>alt+k</code>) work everywhere. Focus each field below and press
          both.
        </alert-box>
      }
    >
      <Row title="plain letter" controls={<p>Ignored while typing.</p>}>
        <button type="button" data-testid="btn-h" data-keybinding="plain::h" onClick={() => press("h")}>
          plain h
        </button>
        <Count testid="btn-h" value={counts.h} />
      </Row>
      <Row title="with a modifier" controls={<p>Works everywhere.</p>}>
        <button type="button" data-testid="btn-altk" data-keybinding="alt::alt+k" onClick={() => press("alt+k")}>
          alt+k
        </button>
        <Count testid="btn-altk" value={counts["alt+k"]} />
      </Row>
      {field("field-input", (handler) => (
        <input type="text" className="field" data-testid="field-input" placeholder="input" onKeyDown={handler} />
      ))}
      {field("field-textarea", (handler) => (
        <textarea className="field" data-testid="field-textarea" placeholder="textarea" onKeyDown={handler} />
      ))}
      {field("field-editable", (handler) => (
        <div
          className="field"
          data-testid="field-editable"
          contentEditable
          suppressContentEditableWarning
          onKeyDown={handler}
        />
      ))}
      {field("field-div", (handler) => (
        <div className="field" data-testid="field-div" tabIndex={0} onKeyDown={handler}>
          plain focusable div
        </div>
      ))}
    </Page>
  );
}

mount(<App />);
