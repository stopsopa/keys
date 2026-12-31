/**
 * DOM glue of keys/keys.ts tested alone, in a real browser, without any demo around it: every case builds
 * its own small DOM in the empty page e2e/fixtures/glue.html (helpers on window are described there).
 *
 * Why it exists: the demos (and the other specs) show the library in typical use. The cases here are the
 * edges found by the audit of the two implementations (AUDIT.md in the opus clone): elements in shadow
 * roots meeting modals / inert / removal, order of modals, callbacks which throw or stop the library,
 * elements without click(), what counts as visible. One case per finding, so the behaviour stays pinned.
 *
 * Shortcuts are pressed with synthetic keydown events (press() of the fixture): the library reads only
 * code + modifiers, and a synthetic event can be dispatched in the same task as a change of the DOM -
 * needed for the cases about timing. flush() lets the MutationObserver run.
 */
import { expect, test as base } from "@playwright/test";
import type { Page } from "@playwright/test";

import { test } from "./helpers.ts";

type Modifiers = { alt?: boolean; ctrl?: boolean; shift?: boolean; meta?: boolean; repeat?: boolean };

type Fixture = {
  keys: typeof import("../keys/keys.ts");
  events: string[];
  clicks: Record<string, number>;
  errors: string[];
  start: (options?: import("../keys/keys.ts").Options) => () => void;
  press: (code: string, modifiers?: Modifiers, target?: EventTarget) => boolean;
  flush: () => Promise<void>;
  defineLate: () => void;
  ready?: boolean;
};

declare global {
  interface Window extends Fixture {}
}

async function open(page: Page) {
  await page.goto("e2e/fixtures/glue.html");

  await page.waitForFunction(() => window.ready === true);
}

// ---------------------------------------------------------------------------------------------------------
// shadow DOM
// ---------------------------------------------------------------------------------------------------------

test("glue: element in a shadow root inside of an open modal gets the press (F1)", async ({ page }) => {
  await open(page);

  const clicks = await page.evaluate(async () => {
    document.body.innerHTML = `
      <button id="page" data-keybinding="alt+s">page</button>
      <dialog id="dialog"><x-card id="card" kb="alt+s"></x-card></dialog>
    `;

    const dialog = document.querySelector("dialog") as HTMLDialogElement;

    window.start();

    window.press("KeyS", { alt: true }); // closed dialog: page

    dialog.showModal();

    await window.flush();

    window.press("KeyS", { alt: true }); // open: the button in the shadow root of the card
    window.press("KeyS", { alt: true });

    dialog.close();

    window.press("KeyS", { alt: true }); // page again

    return window.clicks;
  });

  expect(clicks).toEqual({ page: 2, "in-card": 2 });
});

test("glue: [inert] outside of the shadow root blocks the element inside of it (F2)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<div id="wrap" inert><x-card id="card" kb="alt+i"></x-card></div>`;

    window.start();

    const blocked = window.press("KeyI", { alt: true });

    (document.querySelector("#wrap") as HTMLElement).inert = false;

    const free = window.press("KeyI", { alt: true });

    return { blocked, free, clicks: window.clicks };
  });

  expect(result).toEqual({ blocked: false, free: true, clicks: { "in-card": 1 } });
});

for (const kind of ["open root, autoBindShadowDom off", "closed root"]) {
  test(`glue: root given in roots follows its host leaving and coming back - ${kind} (F3)`, async ({ page }) => {
    await open(page);

    const result = await page.evaluate(async (closed) => {
      document.body.innerHTML = closed
        ? `<x-closed id="card" kb="alt+m"></x-closed>`
        : `<x-card id="card" kb="alt+m"></x-card>`;

      const card = document.querySelector("#card") as HTMLElement & { root: ShadowRoot };

      window.start({ autoBindShadowDom: closed, roots: [card.root] });

      window.press("KeyM", { alt: true });

      card.remove();

      await window.flush();

      const afterRemoval = [...window.events];

      window.press("KeyM", { alt: true }); // gone: nothing

      document.body.append(card);

      await window.flush();

      window.press("KeyM", { alt: true });

      return { afterRemoval, events: window.events, clicks: Object.values(window.clicks) };
    }, kind === "closed root");

    expect(result.afterRemoval).toEqual(["+ alt+m", "- alt+m"]);
    expect(result.events).toEqual(["+ alt+m", "- alt+m", "+ alt+m"]);
    expect(result.clicks).toEqual([2]);
  });
}

test("glue: nested shadow roots are found, leave and come back with the outer host", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    window.start();

    const outer = document.createElement("x-card");

    outer.id = "outer";

    outer.setAttribute("kb", "alt+1");

    outer.setAttribute("nest", "alt+2");

    document.body.append(outer);

    await window.flush();

    window.press("Digit1", { alt: true });
    window.press("Digit2", { alt: true });

    outer.remove();

    await window.flush();

    window.press("Digit2", { alt: true }); // gone

    document.body.append(outer);

    await window.flush();

    window.press("Digit2", { alt: true });

    return { events: window.events, clicks: window.clicks };
  });

  expect(result.events).toEqual(["+ alt+1", "+ alt+2", "- alt+1", "- alt+2", "+ alt+1", "+ alt+2"]);
  expect(result.clicks).toEqual({ "in-outer": 1, "in-outer-n": 2 });
});

test("glue: host moved to another parent gives no events, element in its shadow root keeps working", async ({
  page,
}) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<div id="a"><x-card id="card" kb="alt+m" nest="alt+n"></x-card></div><div id="b"></div>`;

    window.start();

    (document.querySelector("#b") as HTMLElement).append(document.querySelector("#card") as HTMLElement);

    await window.flush();

    window.press("KeyM", { alt: true });
    window.press("KeyN", { alt: true });

    return { events: window.events, clicks: window.clicks };
  });

  expect(result.events).toEqual(["+ alt+m", "+ alt+n"]);
  expect(result.clicks).toEqual({ "in-card": 1, "in-card-n": 1 });
});

test("glue: custom element defined later is picked up, also when it is nested in a shadow root", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<x-late id="late" kb="alt+l"></x-late><div id="host"></div>`;

    (document.querySelector("#host") as HTMLElement).attachShadow({ mode: "open" }).innerHTML =
      `<x-late id="deep" kb="alt+d"></x-late>`;

    window.start();

    const before = [...window.events];

    window.defineLate();

    await window.flush();
    await window.flush();

    window.press("KeyL", { alt: true });
    window.press("KeyD", { alt: true });

    return { before, events: [...window.events].sort(), clicks: window.clicks };
  });

  expect(result.before).toEqual([]);
  expect(result.events).toEqual(["+ alt+d", "+ alt+l"]);
  expect(result.clicks).toEqual({ "in-late": 1, "in-deep": 1 });
});

test("glue: names which can never be a custom element don't end as unhandled rejections (F5)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.append(document.createElement("font-face"));

    window.start();

    const later = document.createElement("div");

    later.innerHTML = `<annotation-xml></annotation-xml><button id="ok" data-keybinding="alt+o">ok</button>`;

    document.body.append(later);

    await window.flush();
    await window.flush();

    window.press("KeyO", { alt: true });

    return { errors: window.errors, clicks: window.clicks };
  });

  expect(result).toEqual({ errors: [], clicks: { ok: 1 } });
});

test("glue: autoBindShadowDom false, shadow roots are ignored", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<x-card id="card" kb="alt+s"></x-card><button id="light" data-keybinding="alt+l">l</button>`;

    window.start({ autoBindShadowDom: false });

    const later = document.createElement("x-card");

    later.id = "later";

    later.setAttribute("kb", "alt+t");

    document.body.append(later);

    await window.flush();

    window.press("KeyS", { alt: true });
    window.press("KeyT", { alt: true });
    window.press("KeyL", { alt: true });

    return { events: window.events, clicks: window.clicks };
  });

  expect(result).toEqual({ events: ["+ alt+l"], clicks: { light: 1 } });
});

test("glue: typing in an input inside of a shadow root is not a shortcut, a checkbox is not typing", async ({
  page,
}) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `
      <button id="plain" data-keybinding="h">h</button>
      <button id="modified" data-keybinding="alt+h">alt+h</button>
      <input type="checkbox" id="check" />
      <input type="text" id="text" />
      <div id="host"></div>
    `;

    const root = (document.querySelector("#host") as HTMLElement).attachShadow({ mode: "open" });

    root.innerHTML = `<input type="text" id="inner" />`;

    window.start();

    const inner = root.querySelector("#inner") as HTMLElement;

    const text = document.querySelector("#text") as HTMLElement;

    const check = document.querySelector("#check") as HTMLElement;

    return {
      innerPlain: window.press("KeyH", {}, inner),
      innerModified: window.press("KeyH", { alt: true }, inner),
      textPlain: window.press("KeyH", {}, text),
      checkPlain: window.press("KeyH", {}, check),
      clicks: window.clicks,
    };
  });

  expect(result).toEqual({
    innerPlain: false,
    innerModified: true,
    textPlain: false,
    checkPlain: true,
    clicks: { modified: 1, plain: 1 },
  });
});

// ---------------------------------------------------------------------------------------------------------
// modals
// ---------------------------------------------------------------------------------------------------------

test("glue: modal opened a moment ago is the topmost one, before its toggle event (F4)", async ({ page }) => {
  await open(page);

  const clicks = await page.evaluate(async () => {
    document.body.innerHTML = `
      <button id="page" data-keybinding="alt+s">page</button>
      <dialog id="first"><button id="a" data-keybinding="alt+s">a</button></dialog>
      <dialog id="second"><button id="b" data-keybinding="alt+s">b</button></dialog>
    `;

    const first = document.querySelector("#first") as HTMLDialogElement;

    const second = document.querySelector("#second") as HTMLDialogElement;

    window.start();

    first.showModal();

    await window.flush();

    window.press("KeyS", { alt: true }); // a

    second.showModal();

    window.press("KeyS", { alt: true }); // b: same task as the opening, no toggle event yet

    await window.flush();

    window.press("KeyS", { alt: true }); // b

    second.close();

    window.press("KeyS", { alt: true }); // a: same task as the closing

    await window.flush();

    first.close();

    window.press("KeyS", { alt: true }); // page

    return window.clicks;
  });

  expect(clicks).toEqual({ a: 2, b: 2, page: 1 });
});

test("glue: modal open before activate() counts, a later one goes above it", async ({ page }) => {
  await open(page);

  const clicks = await page.evaluate(async () => {
    // "second" is earlier in the document than "first": order of opening decides, not the place
    document.body.innerHTML = `
      <button id="page" data-keybinding="alt+s">page</button>
      <dialog id="second"><button id="b" data-keybinding="alt+s">b</button></dialog>
      <dialog id="first"><button id="a" data-keybinding="alt+s">a</button></dialog>
    `;

    (document.querySelector("#first") as HTMLDialogElement).showModal();

    await window.flush();

    window.start();

    window.press("KeyS", { alt: true }); // a

    (document.querySelector("#second") as HTMLDialogElement).showModal();

    await window.flush();

    window.press("KeyS", { alt: true }); // b

    return window.clicks;
  });

  expect(clicks).toEqual({ a: 1, b: 1 });
});

test("glue: open modal without the shortcut blocks the page, custom modalSelector", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `
      <button id="page" data-keybinding="alt+s">page</button>
      <div id="panel"><button id="inside" data-keybinding="alt+i">inside</button></div>
    `;

    const panel = document.querySelector("#panel") as HTMLElement;

    window.start({ modalSelector: ".open" });

    const before = window.press("KeyS", { alt: true });

    panel.className = "open";

    const blocked = window.press("KeyS", { alt: true });

    const inside = window.press("KeyI", { alt: true });

    return { before, blocked, inside, clicks: window.clicks };
  });

  expect(result).toEqual({ before: true, blocked: false, inside: true, clicks: { page: 1, inside: 1 } });
});

// ---------------------------------------------------------------------------------------------------------
// callbacks and lifecycle
// ---------------------------------------------------------------------------------------------------------

test("glue: deactivate() called from a callback stops the rest of the batch (F7)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    let stop = () => {};

    stop = window.start({
      onCreated: (_el, _prefix, attrValue) => {
        window.events.push(`+ ${attrValue}`);

        if (attrValue === "alt+2") {
          stop();
        }
      },
    });

    document.body.innerHTML = `
      <button data-keybinding="alt+1">1</button>
      <button data-keybinding="alt+2">2</button>
      <button data-keybinding="alt+3">3</button>
    `;

    await window.flush();

    const events = [...window.events];

    // really stopped: can be started again, and the new one sees all three
    window.events.length = 0;

    window.start();

    return { events, again: window.events };
  });

  expect(result.events).toEqual(["+ alt+1", "+ alt+2"]);
  expect(result.again).toEqual(["+ alt+1", "+ alt+2", "+ alt+3"]);
});

test("glue: deactivate() called right after the initial scan, from a microtask of its onCreated", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+1">1</button><button id="b" data-keybinding="alt+2">2</button>`;

    let stop = () => {};

    const calls: string[] = [];

    // activate() has not returned yet when the first callback runs: stop is called a moment later
    stop = window.keys.activate({
      onCreated: (_el, _prefix, attrValue) => {
        calls.push(attrValue);

        queueMicrotask(() => stop());
      },
    });

    return new Promise((resolve) => {
      setTimeout(() => {
        const prevented = window.press("Digit1", { alt: true });

        window.start();

        resolve({ calls, prevented, events: window.events });
      }, 0);
    });
  });

  expect(result).toEqual({ calls: ["alt+1", "alt+2"], prevented: false, events: ["+ alt+1", "+ alt+2"] });
});

base("glue: throwing onRemoved doesn't cost the element its new shortcut (F7)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+1">a</button><button id="b" data-keybinding="alt+5">b</button>`;

    window.start({
      onRemoved: () => {
        throw new Error("onRemoved of the page is broken");
      },
    });

    (document.querySelector("#a") as HTMLElement).setAttribute("data-keybinding", "alt+2");

    (document.querySelector("#b") as HTMLElement).setAttribute("data-keybinding", "alt+6");

    await window.flush();

    return {
      old: window.press("Digit1", { alt: true }),
      fresh: window.press("Digit2", { alt: true }),
      other: window.press("Digit6", { alt: true }),
      events: window.events,
      errors: window.errors,
    };
  });

  expect(result.old).toBe(false);
  expect(result.fresh).toBe(true);
  expect(result.other).toBe(true);
  expect(result.events).toEqual(["+ alt+1", "+ alt+5", "+ alt+2", "+ alt+6"]);
  expect(result.errors).toHaveLength(2);
  expect(result.errors[0]).toContain("onRemoved of the page is broken");
});

test("glue: element taken away by onCreated of the initial scan is never announced (F8)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+1">a</button><button id="b" data-keybinding="alt+2">b</button>`;

    const b = document.querySelector("#b") as HTMLElement;

    window.start({
      onCreated: (el, _prefix, attrValue) => {
        window.events.push(`+ ${attrValue}`);

        if (el.id === "a") {
          b.remove();
        }
      },
    });

    await window.flush();

    const first = [...window.events];

    const gone = window.press("Digit2", { alt: true });

    document.body.append(b);

    await window.flush();

    return { first, gone, events: window.events, back: window.press("Digit2", { alt: true }) };
  });

  expect(result).toEqual({ first: ["+ alt+1"], gone: false, events: ["+ alt+1", "+ alt+2"], back: true });
});

base("glue: invalid value on an element created later is reported, the rest of the batch works", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    window.start();

    document.body.innerHTML = `
      <button id="bad" data-keybinding="save::cmd+s">bad</button>
      <button id="good" data-keybinding="alt+g">good</button>
    `;

    await window.flush();

    const errors = [...window.errors];

    const good = window.press("KeyG", { alt: true });

    // corrected: registered now
    (document.querySelector("#bad") as HTMLElement).setAttribute("data-keybinding", "save::alt+s");

    await window.flush();

    return { errors, good, fixed: window.press("KeyS", { alt: true }), events: window.events };
  });

  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toContain(
    'keys: unknown symbol "cmd" in data-keybinding="save::cmd+s" on <button id="bad">. Allowed: ctrl, alt,',
  );
  expect(result.good).toBe(true);
  expect(result.fixed).toBe(true);
  expect(result.events).toEqual(["+ alt+g", "+ save::alt+s"]);
});

test("glue: failed activate() leaves nothing running", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    const messages: string[] = [];

    function attempt(run: () => void) {
      try {
        run();

        messages.push("no error");
      } catch (e) {
        messages.push((e as Error).message);
      }
    }

    // 1. invalid value present on the page
    document.body.innerHTML = `<button id="ok" data-keybinding="alt+o">ok</button><button id="bad" data-keybinding="mod+ctrl+s">bad</button>`;

    attempt(() => window.start());

    const afterInvalid = { events: [...window.events], prevented: window.press("KeyO", { alt: true }) };

    (document.querySelector("#bad") as HTMLElement).remove();

    // 2. not a shadow root in roots
    attempt(() => window.start({ roots: [{} as ShadowRoot] }));

    // 3. onCreated of the initial scan throws
    attempt(() =>
      window.keys.activate({
        onCreated: () => {
          throw new Error("onCreated of the page is broken");
        },
      }),
    );

    const afterAll = window.press("KeyO", { alt: true });

    // 4. and now it starts: none of the failures left the library "already active"
    attempt(() => window.start());

    return { messages, afterInvalid, afterAll, events: window.events, works: window.press("KeyO", { alt: true }) };
  });

  expect(result.messages[0]).toContain('"mod" together with "ctrl"');
  expect(result.messages[0]).toContain('on <button id="bad">');
  expect(result.messages[1]).not.toBe("no error");
  expect(result.messages[2]).toBe("onCreated of the page is broken");
  expect(result.messages[3]).toBe("no error");
  expect(result.afterInvalid).toEqual({ events: [], prevented: false });
  expect(result.afterAll).toBe(false);
  expect(result.events).toEqual(["+ alt+o"]);
  expect(result.works).toBe(true);
});

test("glue: second activate() is ignored with a console.log, its deactivate() does nothing", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+a">a</button>`;

    const logged: string[] = [];

    const original = console.log;

    console.log = (...args: unknown[]) => logged.push(args.join(" "));

    const before = window.keys.isActive();

    const first = window.start();

    // options of the ignored call are not used: no onCreated, no onDetect
    const second = window.keys.activate({
      onCreated: () => window.events.push("second: created"),
      onDetect: () => null,
    });

    console.log = original;

    const during = window.keys.isActive();

    second(); // must not stop the first one

    const alive = window.press("KeyA", { alt: true });

    first();

    return {
      before,
      during,
      after: window.keys.isActive(),
      logged,
      alive,
      events: window.events,
      clicks: window.clicks,
    };
  });

  expect(result.logged).toHaveLength(1);
  expect(result.logged[0]).toContain("keys: activate() called while already active");
  expect(result).toMatchObject({
    before: false,
    during: true,
    after: false,
    alive: true,
    events: ["+ alt+a"],
    clicks: { a: 1 },
  });
});

test("glue: stale deactivate() doesn't switch off a later activate()", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+a">a</button>`;

    const first = window.start();

    first();

    const dead = window.press("KeyA", { alt: true });

    window.start();

    first(); // again: must do nothing

    return { dead, alive: window.press("KeyA", { alt: true }), clicks: window.clicks };
  });

  expect(result).toMatchObject({ dead: false, alive: true, clicks: { a: 1 } });
});

// ---------------------------------------------------------------------------------------------------------
// keydown
// ---------------------------------------------------------------------------------------------------------

test("glue: preventDefault only when an action was executed, repeat ignored", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `
      <button id="click" data-keybinding="click::alt+1">1</button>
      <button id="cancel" data-keybinding="cancel::alt+2">2</button>
      <button id="focus" data-keybinding="focus::alt+3">3</button>
      <button id="disabled" data-keybinding="alt+4" disabled>4</button>
    `;

    window.start({
      onDetect: (_el, prefix) => {
        if (prefix === "cancel") {
          return null;
        }

        return prefix === "focus" ? "focus" : "click";
      },
    });

    return {
      click: window.press("Digit1", { alt: true }),
      repeat: window.press("Digit1", { alt: true, repeat: true }),
      cancel: window.press("Digit2", { alt: true }),
      focus: window.press("Digit3", { alt: true }),
      focused: document.activeElement?.id,
      disabled: window.press("Digit4", { alt: true }),
      nobody: window.press("Digit9", { alt: true }),
      modifierAlone: window.press("AltLeft", { alt: true }),
      clicks: window.clicks,
    };
  });

  expect(result).toEqual({
    click: true,
    repeat: false,
    cancel: false,
    focus: true,
    focused: "focus",
    disabled: false,
    nobody: false,
    modifierAlone: false,
    clicks: { click: 1 },
  });
});

base("glue: unknown action returned by onDetect throws, nothing is executed", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+a">a</button>`;

    window.start({ onDetect: () => "explode" });

    const prevented = window.press("KeyA", { alt: true });

    return { prevented, errors: window.errors, clicks: window.clicks };
  });

  expect(result.prevented).toBe(false);
  expect(result.clicks).toEqual({});
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toContain('keys: onDetect returned unknown action "explode"');
});

test("glue: two elements with one shortcut, registered last wins, both in ctx.candidates", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<button id="first" data-keybinding="alt+t">1</button>`;

    const seen: string[][] = [];

    window.start({
      onDetect: (_el, _prefix, _attrValue, ctx) => {
        seen.push(ctx.candidates.map((candidate) => candidate.id));

        return "click";
      },
    });

    // registered later, although it is earlier in the document
    document.body.insertAdjacentHTML("afterbegin", `<button id="second" data-keybinding="alt+t">2</button>`);

    await window.flush();

    window.press("KeyT", { alt: true });

    (document.querySelector("#second") as HTMLButtonElement).disabled = true;

    window.press("KeyT", { alt: true });

    return { seen, clicks: window.clicks };
  });

  expect(result).toEqual({ seen: [["first", "second"], ["first"]], clicks: { second: 1, first: 1 } });
});

test("glue: mod is the primary modifier of the platform, the other one doesn't match", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `<button id="k" data-keybinding="mod+k">k</button>`;

    window.start();

    const mac = window.keys.detectPlatform() === "mac";

    return {
      primary: window.press("KeyK", mac ? { meta: true } : { ctrl: true }),
      other: window.press("KeyK", mac ? { ctrl: true } : { meta: true }),
      label: window.keys.formatShortcut(document.querySelector("#k") as Element),
      mac,
    };
  });

  expect(result.primary).toBe(true);
  expect(result.other).toBe(false);
  expect(result.label).toBe(result.mac ? "⌘ K" : "Ctrl+K");
});

// ---------------------------------------------------------------------------------------------------------
// what can be triggered
// ---------------------------------------------------------------------------------------------------------

test("glue: svg element has no click(), it is clicked anyway (S1)", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `
      <svg width="40" height="40">
        <circle id="dot" data-keybinding="alt+v" cx="20" cy="20" r="10"></circle>
        <a id="link" data-keybinding="focus::alt+f" href="#svg"><text x="0" y="35">link</text></a>
      </svg>
    `;

    window.start({ onDetect: (_el, prefix) => (prefix === "focus" ? "focus" : "click") });

    return {
      prevented: window.press("KeyV", { alt: true }),
      focus: window.press("KeyF", { alt: true }),
      focused: document.activeElement?.id,
      clicks: window.clicks,
      errors: window.errors,
    };
  });

  expect(result).toEqual({ prevented: true, focus: true, focused: "link", clicks: { dot: 1 }, errors: [] });
});

test("glue: visibility: hidden is not visible, also inherited through the host of a shadow root (S2)", async ({
  page,
}) => {
  await open(page);

  const result = await page.evaluate(() => {
    document.body.innerHTML = `
      <button id="own" data-keybinding="alt+1" style="visibility: hidden">1</button>
      <div id="wrap" style="visibility: hidden"><x-card id="card" kb="alt+2"></x-card></div>
      <div id="none" style="display: none"><x-card id="gone" kb="alt+3"></x-card></div>
      <button id="faint" data-keybinding="alt+4" style="opacity: 0">4</button>
    `;

    window.start();

    const hidden = [
      window.press("Digit1", { alt: true }),
      window.press("Digit2", { alt: true }),
      window.press("Digit3", { alt: true }),
    ];

    for (const id of ["own", "wrap", "none"]) {
      (document.querySelector(`#${id}`) as HTMLElement).removeAttribute("style");
    }

    const visible = [
      window.press("Digit1", { alt: true }),
      window.press("Digit2", { alt: true }),
      window.press("Digit3", { alt: true }),
    ];

    // opacity is a look, not visibility: transparent buttons over an image are a common, intended pattern
    const transparent = window.press("Digit4", { alt: true });

    return { hidden, visible, transparent, events: window.events };
  });

  expect(result.hidden).toEqual([false, false, false]);
  expect(result.visible).toEqual([true, true, true]);
  expect(result.transparent).toBe(true);
  // hidden elements are registered all the time, visibility is checked at the press
  expect(result.events).toEqual(["+ alt+1", "+ alt+4", "+ alt+2", "+ alt+3"]);
});

test("glue: removed text nodes and unrelated elements don't disturb the registry", async ({ page }) => {
  await open(page);

  const result = await page.evaluate(async () => {
    document.body.innerHTML = `<button id="a" data-keybinding="alt+a">a</button><p id="text">one</p><div id="box"><span>x</span></div>`;

    window.start();

    (document.querySelector("#text") as HTMLElement).textContent = "two";

    (document.querySelector("#box") as HTMLElement).innerHTML = "";

    (document.querySelector("#a") as HTMLElement).textContent = "renamed";

    await window.flush();

    return { events: window.events, works: window.press("KeyA", { alt: true }) };
  });

  expect(result).toEqual({ events: ["+ alt+a"], works: true });
});
