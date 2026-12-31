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

import { KeyButton, Page, mount, useKeys, useLog } from "./shared.tsx";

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

  return (
    <Page slug="ondetect" log={log}>
      <p>
        <code>onDetect</code> decides what happens with the detected shortcut. Here it decides by the prefix.
      </p>
      <div className="row">
        <KeyButton testid="btn-default" keybinding="default::alt+d">
          default
        </KeyButton>
        <span>
          returns <code>"click"</code>
        </span>
      </div>
      <div className="row">
        <KeyButton testid="btn-cancel" keybinding="cancel::alt+c">
          cancel
        </KeyButton>
        <span>
          returns <code>null</code>: detected, nothing happens
        </span>
      </div>
      <div className="row">
        <KeyButton testid="btn-focus" keybinding="focus::alt+f">
          focus
        </KeyButton>
        <span>
          returns <code>"focus"</code>
        </span>
      </div>
      <h2>focus in onCreated + null from onDetect</h2>
      <p>
        The button is focused when it appears. The library does nothing for <code>alt+e</code>, Enter makes the natural
        click of the browser.
      </p>
      <div className="row">
        <button type="button" className="secondary" data-testid="show-enter" onClick={() => setEnter(true)}>
          show
        </button>
        <button type="button" className="secondary" data-testid="hide-enter" onClick={() => setEnter(false)}>
          hide
        </button>
        <EnterHost visible={enter} />
      </div>
    </Page>
  );
}

/** the counter has to survive hiding of the button: it lives here, not in the button */
function EnterHost({ visible }: { visible: boolean }) {
  const [count, setCount] = useState(0);

  return (
    <>
      <div className="box" data-testid="host-enter">
        {visible && (
          <button
            type="button"
            data-testid="btn-enter"
            data-keybinding="enter::alt+e"
            onClick={() => setCount(count + 1)}
          >
            press Enter
          </button>
        )}
      </div>
      <output className="count" data-testid="count-btn-enter">
        {count}
      </output>
    </>
  );
}

mount(<App />);
