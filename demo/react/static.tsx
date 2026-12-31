/**
 * Demo 1 - static (React twin of ../vanilla/static.html): buttons and links rendered from the start.
 * activate() runs in an effect, after the first render is in the DOM: the initial scan finds them
 * (one "+ created" line each), a shortcut clicks its element.
 * The link doesn't leave the page (href="#pressed"): the press is visible as the changed hash.
 */
import { KeyButton, KeyLink, Page, mount, useKeys, useLog } from "./shared.tsx";

function App() {
  const log = useLog();

  useKeys(log);

  return (
    <Page slug="static" log={log}>
      <p>
        Everything below is in the html from the start. Press a shortcut: its element gets clicked, the counter goes up.
      </p>
      <div className="row">
        <KeyButton testid="btn-save" keybinding="save::alt+s">
          Save
        </KeyButton>
      </div>
      <div className="row">
        <KeyButton testid="btn-open" keybinding="open::alt+o|ctrl+shift+o">
          Open
        </KeyButton>
      </div>
      <div className="row">
        <KeyLink testid="link-pressed" keybinding="link::alt+l" href="#pressed">
          link to #pressed
        </KeyLink>
      </div>
      <div className="row">
        <KeyButton testid="btn-plain" keybinding="g">
          plain letter
        </KeyButton>
      </div>
    </Page>
  );
}

mount(<App />);
