/**
 * Demo 2 - dynamic (React twin of ../vanilla/dynamic.html): every way an element with data-keybinding
 * can appear on / disappear from the page after activate(), done the React way:
 *   - conditional rendering (appendChild / remove of the vanilla twin)
 *   - prop data-keybinding added / changed / removed on a mounted button
 *   - element moved to another parent: React has no such operation, the DOM node is moved by hand
 *     through refs (the point is the library: no events at all)
 *   - dangerouslySetInnerHTML
 *   - whole component with the button inside mounted / unmounted
 *   - element replaced by another one (different key)
 *   - list with keys
 *   - bulk: 1000 buttons nested in a wrapper mounted at once, unmounted with the wrapper
 */
import { useRef, useState } from "react";

import { Count, KeyButton, Page, Row, mount, useCount, useKeys, useLog } from "./shared.tsx";

function Control({ testid, onClick, children }: { testid: string; onClick: () => void; children: string }) {
  return (
    <button type="button" className="secondary" data-testid={testid} onClick={onClick}>
      {children}
    </button>
  );
}

/** component unmounted as a whole: the button is nested, only the top div is reported to the observer */
function Wrapper({ onPress }: { onPress: () => void }) {
  return (
    <div>
      <div>
        <button type="button" data-testid="btn-wrapped" data-keybinding="wrapped::alt+w" onClick={onPress}>
          wrapped
        </button>
      </div>
    </div>
  );
}

const BULK = Array.from({ length: 1000 }, (_, i) => i + 1);

function App() {
  const log = useLog();

  useKeys(log);

  const [dyn, setDyn] = useState(false);
  const [dynCount, dynPress] = useCount();

  const [attr, setAttr] = useState<string | undefined>(undefined);

  const boxA = useRef<HTMLDivElement>(null);
  const boxB = useRef<HTMLDivElement>(null);
  const [moveCount, movePress] = useCount();

  const [html, setHtml] = useState(false);
  const [htmlCount, htmlPress] = useCount();

  const [wrapper, setWrapper] = useState(false);
  const [wrappedCount, wrappedPress] = useCount();

  const [replaced, setReplaced] = useState(false);
  const [oldCount, oldPress] = useCount();
  const [newCount, newPress] = useCount();

  const [items, setItems] = useState<number[]>([]);
  const next = useRef(1);

  const [bulk, setBulk] = useState(false);

  function move() {
    const button = document.querySelector('[data-testid="btn-move"]') as HTMLElement;

    const target = button.parentElement === boxA.current ? boxB.current : boxA.current;

    target?.appendChild(button);
  }

  function addItem() {
    if (next.current <= 9) {
      const item = next.current;

      next.current += 1;

      setItems((current) => [...current, item]);
    }
  }

  return (
    <Page
      slug="dynamic"
      log={log}
      intro={
        <p>
          Elements with <code>data-keybinding</code> created and destroyed in different ways. The html and the event log
          follow every change.
        </p>
      }
    >
      <Row
        title="appendChild / remove"
        controls={
          <>
            <p>appendChild / remove</p>
            <Control testid="add" onClick={() => setDyn(true)}>
              add
            </Control>
            <Control testid="remove" onClick={() => setDyn(false)}>
              remove
            </Control>
          </>
        }
      >
        <div className="box" data-testid="host-dyn">
          {dyn && (
            <button type="button" data-testid="btn-dyn" data-keybinding="dyn::alt+d" onClick={dynPress}>
              dynamic
            </button>
          )}
        </div>
        <Count testid="btn-dyn" value={dynCount} />
      </Row>

      <Row
        title="attribute added / changed / removed"
        controls={
          <>
            <p>attribute added / changed / removed on an existing button</p>
            <Control testid="attr-add" onClick={() => setAttr("attr::alt+a")}>
              add alt+a
            </Control>
            <Control testid="attr-change" onClick={() => setAttr("attr::alt+b")}>
              change to alt+b
            </Control>
            <Control testid="attr-remove" onClick={() => setAttr(undefined)}>
              remove
            </Control>
          </>
        }
      >
        <KeyButton testid="btn-attr" keybinding={attr}>
          existing button
        </KeyButton>
      </Row>

      <Row
        title="moved to another parent"
        controls={
          <>
            <p>moved to another parent: the log stays silent</p>
            <Control testid="move" onClick={move}>
              move
            </Control>
          </>
        }
      >
        <div className="box" data-testid="box-a" ref={boxA}>
          <button type="button" data-testid="btn-move" data-keybinding="move::alt+m" onClick={movePress}>
            move me
          </button>
        </div>
        <div className="box" data-testid="box-b" ref={boxB}></div>
        <Count testid="btn-move" value={moveCount} />
      </Row>

      <Row
        title="innerHTML"
        controls={
          <>
            <p>innerHTML</p>
            <Control testid="html-add" onClick={() => setHtml(true)}>
              set
            </Control>
            <Control testid="html-clear" onClick={() => setHtml(false)}>
              clear
            </Control>
          </>
        }
      >
        <div
          className="box"
          data-testid="host-html"
          onClick={(event) => {
            if ((event.target as Element).closest('[data-testid="btn-html"]')) {
              htmlPress();
            }
          }}
          dangerouslySetInnerHTML={{
            __html: html
              ? `<button type="button" data-testid="btn-html" data-keybinding="html::alt+h">from innerHTML</button>`
              : "",
          }}
        />
        <Count testid="btn-html" value={htmlCount} />
      </Row>

      <Row
        title="wrapper with the button inside"
        controls={
          <>
            <p>wrapper with the button inside, added at once</p>
            <Control testid="wrapper-add" onClick={() => setWrapper(true)}>
              add
            </Control>
            <Control testid="wrapper-remove" onClick={() => setWrapper(false)}>
              remove
            </Control>
          </>
        }
      >
        <div className="box" data-testid="host-wrapper">
          {wrapper && <Wrapper onPress={wrappedPress} />}
        </div>
        <Count testid="btn-wrapped" value={wrappedCount} />
      </Row>

      <Row
        title="replaceWith"
        controls={
          <>
            <p>replaceWith</p>
            <Control testid="replace" onClick={() => setReplaced((current) => !current)}>
              replace
            </Control>
          </>
        }
      >
        <div className="box" data-testid="host-replace">
          {replaced ? (
            <button key="new" type="button" data-testid="btn-new" data-keybinding="new::alt+n" onClick={newPress}>
              new
            </button>
          ) : (
            <button key="old" type="button" data-testid="btn-old" data-keybinding="old::alt+r" onClick={oldPress}>
              old
            </button>
          )}
        </div>
        <Count testid="btn-old" value={oldCount} />
        <Count testid="btn-new" value={newCount} />
      </Row>

      <Row
        title="list"
        controls={
          <>
            <p>list</p>
            <Control testid="list-add" onClick={addItem}>
              add item
            </Control>
            <Control testid="list-remove-first" onClick={() => setItems((current) => current.slice(1))}>
              remove first
            </Control>
          </>
        }
      >
        <div className="box" data-testid="host-list">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              data-testid={`btn-item-${item}`}
              data-keybinding={`item-${item}::alt+${item}`}
            >
              item {item}
            </button>
          ))}
        </div>
      </Row>

      <Row
        title="bulk"
        controls={
          <>
            <p>bulk: 1000 buttons nested in a wrapper, one innerHTML</p>
            <Control testid="bulk-add" onClick={() => setBulk(true)}>
              add 1000 in a wrapper
            </Control>
            <Control testid="bulk-remove" onClick={() => setBulk(false)}>
              remove wrapper
            </Control>
          </>
        }
      >
        <div className="box" data-testid="host-bulk" data-no-tooltip>
          {bulk && (
            <div className="bulk">
              <div>
                {BULK.map((i) => (
                  <button key={i} type="button" data-keybinding={`bulk-${i}::ctrl+shift+b`}>
                    {i}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Row>
    </Page>
  );
}

mount(<App />);
