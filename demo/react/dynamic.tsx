/**
 * Demo 2: ways of creating, changing, moving and destroying elements, the log follows every change.
 * React means: conditional rendering, list with keys, unmounting of a component. Twin: demo/vanilla/dynamic.ts
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { activate } from "../../keys/keys.ts";
import { bulkHtml } from "../vanilla/shared.ts";
import { hideLabel, showLabel } from "../vanilla/label.ts";
import { Control, Page, Section, render, useLog } from "./common.tsx";

const htmlButton = {
  __html: '<button type="button" data-testid="btn-html" data-keybinding="html::alt+g">html: alt+g</button>',
};

const empty = { __html: "" };

const bulk = { __html: bulkHtml() };

function Button({ name, shortcut }: { name: string; shortcut: string }) {
  return (
    <button type="button" data-testid={`btn-${name}`} data-keybinding={`${name}::${shortcut}`}>
      {name}: {shortcut}
    </button>
  );
}

function Wrapper() {
  return (
    <div>
      <Button name="wrap-1" shortcut="alt+6" />
      <Button name="wrap-2" shortcut="alt+7" />
    </div>
  );
}

/**
 * React can't move an element to another parent, it would create a new one. So children are rendered to
 * a detached host element, and the host is what moves.
 */
function Movable({ inB, children }: { inB: boolean; children: ReactNode }) {
  const [host] = useState(() => document.createElement("div"));

  const a = useRef<HTMLDivElement>(null);

  const b = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    (inB ? b : a).current!.append(host);
  }, [inB, host]);

  return (
    <>
      <div className="box" data-testid="box-a" ref={a} />
      <div className="box" data-testid="box-b" ref={b} />
      {createPortal(children, host)}
    </>
  );
}

function Dynamic() {
  const log = useLog();

  const [last, setLast] = useState("-");
  const [attr, setAttr] = useState<string>();
  const [appended, setAppended] = useState(false);
  const [html, setHtml] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [items, setItems] = useState<{ next: number; ids: number[] }>({ next: 1, ids: [] });
  const [isTwo, setIsTwo] = useState(false);
  const [inB, setInB] = useState(false);
  const [isBulk, setIsBulk] = useState(false);

  const { write, clear } = log;

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
      onCreated(el, _prefix, attrValue) {
        write(`+ created ${el.tagName} ${attrValue}`);
        showLabel(el);
      },
      onRemoved(el, _prefix, attrValue) {
        write(`- removed ${el.tagName} ${attrValue}`);
        hideLabel(el);
      },
      onDetect(el, _prefix, attrValue) {
        const action = "click";

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });
  }, [write, clear]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const el = (event.target as Element).closest<HTMLElement>("[data-keybinding]");

      if (el) {
        setLast(el.dataset.keybinding!);
      }
    };

    document.addEventListener("click", onClick);

    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <Page id="dynamic" log={log}>
      <p>
        Last pressed: <output data-testid="last">{last}</output>
      </p>
      <Section
        name="attr"
        title="Attribute on an existing button"
        controls={
          <>
            <Control id="attr-add" onClick={() => setAttr("attr::alt+a")}>
              add
            </Control>
            <Control id="attr-change" onClick={() => setAttr("attr::alt+b")}>
              change
            </Control>
            <Control id="attr-remove" onClick={() => setAttr(undefined)}>
              remove
            </Control>
          </>
        }
      >
        <button type="button" data-testid="btn-attr" data-keybinding={attr}>
          attribute: alt+a / alt+b
        </button>
      </Section>
      <Section
        name="append"
        title="Conditional rendering"
        controls={
          <>
            <Control id="append-add" onClick={() => setAppended(true)}>
              render
            </Control>
            <Control id="append-remove" onClick={() => setAppended(false)}>
              remove
            </Control>
          </>
        }
      >
        <div className="box">{appended && <Button name="append" shortcut="alt+c" />}</div>
      </Section>
      <Section
        name="html"
        title="dangerouslySetInnerHTML"
        controls={
          <>
            <Control id="html-add" onClick={() => setHtml(true)}>
              set
            </Control>
            <Control id="html-remove" onClick={() => setHtml(false)}>
              empty
            </Control>
          </>
        }
      >
        <div className="box" dangerouslySetInnerHTML={html ? htmlButton : empty} />
      </Section>
      <Section
        name="wrap"
        title="Whole component"
        controls={
          <>
            <Control id="wrap-add" onClick={() => setWrapped(true)}>
              mount
            </Control>
            <Control id="wrap-remove" onClick={() => setWrapped(false)}>
              unmount
            </Control>
          </>
        }
      >
        <div className="box">{wrapped && <Wrapper />}</div>
      </Section>
      <Section
        name="list"
        title="List with keys"
        controls={
          <>
            <Control
              id="list-add"
              onClick={() => setItems(({ next, ids }) => ({ next: next + 1, ids: [...ids, next] }))}
            >
              add item
            </Control>
            <Control id="list-remove" onClick={() => setItems(({ next, ids }) => ({ next, ids: ids.slice(1) }))}>
              remove first
            </Control>
          </>
        }
      >
        <div className="box">
          {items.ids.map((id) => (
            <Button key={id} name={`item-${id}`} shortcut="alt+8" />
          ))}
        </div>
      </Section>
      <Section
        name="replace"
        title="Different key: element replaced"
        controls={
          <>
            <Control id="replace" onClick={() => setIsTwo(!isTwo)}>
              replace
            </Control>
          </>
        }
      >
        {isTwo ? <Button key="two" name="two" shortcut="alt+2" /> : <Button key="one" name="one" shortcut="alt+1" />}
      </Section>
      <Section
        name="move"
        title="Move to another parent (no events)"
        controls={
          <>
            <Control id="move" onClick={() => setInB(!inB)}>
              move
            </Control>
          </>
        }
      >
        <div className="row">
          <Movable inB={inB}>
            <Button name="move" shortcut="alt+m" />
          </Movable>
        </div>
      </Section>
      <Section
        name="bulk"
        title="Bulk"
        controls={
          <>
            <Control id="bulk-add" onClick={() => setIsBulk(true)}>
              add 1000 in a wrapper
            </Control>
            <Control id="bulk-remove" onClick={() => setIsBulk(false)}>
              remove wrapper
            </Control>
          </>
        }
      >
        <div className="wrapper" data-no-label>
          {isBulk && <div dangerouslySetInnerHTML={bulk} />}
        </div>
      </Section>
    </Page>
  );
}

render(<Dynamic />);
