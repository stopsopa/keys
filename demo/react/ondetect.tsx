/**
 * Demo 4 - onDetect (React twin of ../vanilla/ondetect.html): the callback decides what happens with a
 * detected shortcut (PLAN.md section 3). Decision by the prefix of data-keybinding:
 *   default::  "click"
 *   cancel::   null - detected (line in the log), nothing executed
 *   focus::    "focus"
 *   enter::    the pair onCreated + onDetect: the button is focused when it appears, onDetect returns
 *              null for it, so the library does nothing and Enter makes the natural click of the browser
 */
import { useState } from "react";

import { Count, KeyButton, Page, Row, mount, useCount, useKeys, useLog } from "./shared.tsx";

function decide(_el: Element, prefix: string | null) {
  if (prefix === "cancel" || prefix === "enter") {
    return null;
  }

  return prefix === "focus" ? "focus" : "click";
}

function created(el: Element, prefix: string | null) {
  if (prefix === "enter") {
    (el as HTMLElement).focus();
  }
}

function App() {
  const log = useLog();

  useKeys(log, decide, created);

  const [enter, setEnter] = useState(false);

  // the counter has to survive hiding of the button: it lives here, not in the button
  const [enterCount, enterPress] = useCount();

  return (
    <Page
      slug="ondetect"
      log={log}
      intro={
        <p>
          <code>onDetect</code> decides what happens with the detected shortcut. Here it decides by the prefix.
        </p>
      }
    >
      <Row
        title="default"
        controls={
          <p>
            returns <code>"click"</code>
          </p>
        }
      >
        <KeyButton testid="btn-default" keybinding="default::alt+d">
          default
        </KeyButton>
      </Row>
      <Row
        title="cancel"
        controls={
          <p>
            returns <code>null</code>: detected, nothing happens
          </p>
        }
      >
        <KeyButton testid="btn-cancel" keybinding="cancel::alt+c">
          cancel
        </KeyButton>
      </Row>
      <Row
        title="focus"
        controls={
          <p>
            returns <code>"focus"</code>
          </p>
        }
      >
        <KeyButton testid="btn-focus" keybinding="focus::alt+f">
          focus
        </KeyButton>
      </Row>
      <Row
        title="focus in onCreated + null from onDetect"
        controls={
          <>
            <p>
              The button is focused when it appears. The library does nothing for its shortcut, Enter makes the natural
              click of the browser.
            </p>
            <button type="button" className="secondary" data-testid="show-enter" onClick={() => setEnter(true)}>
              show
            </button>
            <button type="button" className="secondary" data-testid="hide-enter" onClick={() => setEnter(false)}>
              hide
            </button>
          </>
        }
      >
        <div className="box" data-testid="host-enter">
          {enter && (
            <button type="button" data-testid="btn-enter" data-keybinding="enter::alt+e" onClick={enterPress}>
              press Enter
            </button>
          )}
        </div>
        <Count testid="btn-enter" value={enterCount} />
      </Row>
    </Page>
  );
}

mount(<App />);
