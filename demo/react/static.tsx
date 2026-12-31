/**
 * Demo 1 - static (React twin of ../vanilla/static.html): buttons and links rendered from the start.
 * activate() runs in an effect, after the first render is in the DOM: the initial scan finds them
 * (one "+ created" line each), a shortcut clicks its element.
 * The link doesn't leave the page (href="#pressed"): the press is visible as the changed hash.
 */
import { KeyButton, KeyLink, Page, Row, mount, useKeys, useLog } from "./shared.tsx";

function App() {
  const log = useLog();

  useKeys(log);

  return (
    <Page
      slug="static"
      log={log}
      intro={
        <p>
          Everything in the column "elements" is in the html from the start. Press a shortcut: its element gets clicked,
          the counter next to it goes up.
        </p>
      }
    >
      <Row title="button" controls={<p>One shortcut, with a prefix.</p>}>
        <KeyButton testid="btn-save" keybinding="save::alt+s">
          Save
        </KeyButton>
      </Row>
      <Row
        title="alternatives"
        controls={
          <p>
            Two alternative shortcuts separated by <code>|</code>, any of them works.
          </p>
        }
      >
        <KeyButton testid="btn-open" keybinding="open::alt+o|ctrl+shift+o">
          Open
        </KeyButton>
      </Row>
      <Row
        title="link"
        controls={
          <p>
            A link is clicked too: the hash of the page changes to <code>#pressed</code>.
          </p>
        }
      >
        <KeyLink testid="link-pressed" keybinding="link::alt+l" href="#pressed">
          link to #pressed
        </KeyLink>
      </Row>
      <Row title="plain letter" controls={<p>No modifier and no prefix.</p>}>
        <KeyButton testid="btn-plain" keybinding="g">
          plain letter
        </KeyButton>
      </Row>
    </Page>
  );
}

mount(<App />);
