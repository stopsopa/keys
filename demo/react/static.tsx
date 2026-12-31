/** Demo 1: elements present from the first render, default action (click). Twin: demo/vanilla/static.ts */
import { TIP } from "../vanilla/shared.ts";
import { Count, Hash, KeyButton, Page, render, useCounts, useKeys, useLog } from "./common.tsx";

function Static() {
  const log = useLog();

  const counts = useCounts();

  useKeys(log);

  return (
    <Page id="static" log={log}>
      <p>Everything below is there from the first render. Press a shortcut: the element gets clicked.</p>
      <div className="row">
        <KeyButton name="save" keybinding="save::alt+s" counts={counts}>
          Save: alt+s
        </KeyButton>
        <Count name="save" counts={counts} />
      </div>
      <div className="row">
        <KeyButton name="multi" keybinding="two alternatives ::Shift + Ctrl + 8 | alt+5" counts={counts}>
          Alternatives: alt+5 or ctrl+shift+8
        </KeyButton>
        <Count name="multi" counts={counts} />
      </div>
      <div className="row">
        <KeyButton name="plain" keybinding="g" counts={counts}>
          No prefix, no modifier: g
        </KeyButton>
        <Count name="plain" counts={counts} />
      </div>
      <div className="row">
        <a
          href="#pressed"
          data-testid="link"
          data-keybinding="link::alt+l"
          interestfor={TIP}
          onClick={() => counts.hit("link")}
        >
          Link: alt+l
        </a>
        <Count name="link" counts={counts} />
        hash: <Hash />
      </div>
    </Page>
  );
}

render(<Static />);
