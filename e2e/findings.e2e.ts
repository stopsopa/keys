/**
 * Cases found by the audit of the library (AUDIT.md), one test for each, so they can't come back. The DOM glue has
 * no unit tests: here it runs in a real browser, on an empty page, without the demos.
 */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type Keys = typeof import("../keys/keys.ts");

/** what the code running in the page gets: see prepare() */
type Tools = {
  activate: Keys["activate"];
  /** texts of clicked buttons */
  clicks: string[];
  /** "+" created, "-" removed */
  events: string[];
  errors: string[];
  callbacks: { onCreated: () => void; onRemoved: () => void };
  button: (text: string, keybinding?: string) => string;
  /** element with an open shadow root, not on the page yet */
  host: (html: string) => HTMLElement;
  /** dispatches keydown, returns true when preventDefault() was called */
  press: (code: string, init?: KeyboardEventInit, target?: Element) => boolean;
  tick: () => Promise<void>;
};

declare global {
  var tools: Tools;
}

async function prepare(page: Page, platform: "Windows" | "macOS" = "Windows") {
  await page.addInitScript((name) => {
    Object.defineProperty(navigator, "userAgentData", { value: { platform: name }, configurable: true });
  }, platform);

  await page.goto("package.json");

  await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as Keys;

    document.body.innerHTML = "";

    const clicks: string[] = [];

    const events: string[] = [];

    const errors: string[] = [];

    const onClick = (event: Event) => {
      const [target] = event.composedPath();

      if (target instanceof Element && target.closest("[data-keybinding]")) {
        clicks.push(target.textContent);
      }
    };

    window.addEventListener("click", onClick, true);

    window.addEventListener("error", (event) => errors.push(event.message));

    window.addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));

    globalThis.tools = {
      activate,
      clicks,
      events,
      errors,
      callbacks: { onCreated: () => void events.push("+"), onRemoved: () => void events.push("-") },
      button: (text, keybinding = "alt+s") => `<button data-keybinding="${keybinding}">${text}</button>`,
      host(html) {
        const el = document.createElement("div");

        el.attachShadow({ mode: "open" }).innerHTML = html;

        return el;
      },
      press(code, init = {}, target = document.body) {
        const event = new KeyboardEvent("keydown", { code, bubbles: true, composed: true, cancelable: true, ...init });

        target.dispatchEvent(event);

        return event.defaultPrevented;
      },
      // toggle events of dialogs come in a task after the frame
      tick: () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 20))),
    };
  });
}

test.describe("shadow DOM", () => {
  test.beforeEach(({ page }) => prepare(page));

  test("component inside of an open modal gets the press, the one outside doesn't", async ({ page }) => {
    const clicks = await page.evaluate(async () => {
      document.body.innerHTML = "<dialog></dialog>";
      document.querySelector("dialog")!.append(tools.host(tools.button("inside")));
      document.body.append(tools.host(tools.button("outside")));
      document.querySelector("dialog")!.showModal();
      tools.activate();
      tools.press("KeyS", { altKey: true });

      return tools.clicks;
    });

    expect(clicks).toEqual(["inside"]);
  });

  test("inert around a component blocks it", async ({ page }) => {
    const result = await page.evaluate(() => {
      document.body.innerHTML = "<div inert></div>";
      document.querySelector("div")!.append(tools.host(tools.button("s")));
      tools.activate();

      const blocked = tools.press("KeyS", { altKey: true });

      document.querySelector("div")!.removeAttribute("inert");

      const free = tools.press("KeyS", { altKey: true });

      return { blocked, free, clicks: tools.clicks };
    });

    expect(result).toEqual({ blocked: false, free: true, clicks: ["s"] });
  });

  for (const autoBindShadowDom of [true, false]) {
    test(`host of a root given in roots removed and added back, auto ${autoBindShadowDom}`, async ({ page }) => {
      const events = await page.evaluate(async (auto) => {
        const host = tools.host(tools.button("s"));

        document.body.append(host);
        tools.activate({ ...tools.callbacks, roots: [host.shadowRoot!], autoBindShadowDom: auto });

        host.remove();
        await tools.tick();

        // changed while nobody watches: seen when it comes back
        host.shadowRoot!.innerHTML += tools.button("second", "alt+x");
        await tools.tick();

        document.body.append(host);
        await tools.tick();

        return tools.events.join("");
      }, autoBindShadowDom);

      expect(events).toBe("+-++");
    });
  }

  test("root which is not on the page: no events until it gets there", async ({ page }) => {
    const events = await page.evaluate(async () => {
      const host = tools.host(tools.button("s"));

      tools.activate({ ...tools.callbacks, roots: [host.shadowRoot!] });

      const before = tools.events.join("");

      document.body.append(host);
      await tools.tick();

      return [before, tools.events.join("")];
    });

    expect(events).toEqual(["", "+"]);
  });

  test("reserved name with a hyphen (MathML annotation-xml) gives no errors", async ({ page }) => {
    const errors = await page.evaluate(async () => {
      document.body.innerHTML =
        "<math><semantics><mi>x</mi><annotation-xml></annotation-xml></semantics></math><font-face></font-face>";
      tools.activate();
      await tools.tick();

      return tools.errors;
    });

    expect(errors).toEqual([]);
  });
});

test.describe("order of modals", () => {
  test.beforeEach(({ page }) => prepare(page));

  test("second one pressed right after opening, before its toggle event", async ({ page }) => {
    const clicks = await page.evaluate(async () => {
      // the second one is earlier in the document: its order doesn't help
      document.body.innerHTML = `
        <dialog id="second">${tools.button("second")}</dialog>
        <dialog id="first">${tools.button("first")}</dialog>`;
      tools.activate();
      document.querySelector<HTMLDialogElement>("#first")!.showModal();
      await tools.tick();
      document.querySelector<HTMLDialogElement>("#second")!.showModal();
      tools.press("KeyS", { altKey: true });

      return tools.clicks;
    });

    expect(clicks).toEqual(["second"]);
  });

  for (const order of [
    ["light", "shadow"],
    ["shadow", "light"],
  ]) {
    for (const when of ["at start", "added later"]) {
      test(`${order[1]} dialog above the ${order[0]} one, component ${when}`, async ({ page }) => {
        const clicks = await page.evaluate(
          async ([names, whenAdded]) => {
            document.body.innerHTML = `<dialog>${tools.button("light")}</dialog>`;

            const host = tools.host(`<dialog>${tools.button("shadow")}</dialog>`);

            if (whenAdded === "at start") {
              document.body.append(host);
            }

            tools.activate();
            document.body.append(host);
            await tools.tick();

            const dialogs: Record<string, HTMLDialogElement> = {
              light: document.querySelector("dialog")!,
              shadow: host.shadowRoot!.querySelector("dialog")!,
            };

            // no press between them: only the toggle events say what the order is
            for (const name of names) {
              dialogs[name].showModal();
              await tools.tick();
            }

            tools.press("KeyS", { altKey: true });
            dialogs[names[1]].close();
            tools.press("KeyS", { altKey: true });

            return tools.clicks;
          },
          [order, when] as [string[], string],
        );

        expect(clicks).toEqual([order[1], order[0]]);
      });
    }
  }

  test("invalid modalSelector: activate throws and can be called again", async ({ page }) => {
    const message = await page.evaluate(() => {
      let text = "";

      try {
        tools.activate({ modalSelector: ":::" });
      } catch (error) {
        text = (error as Error).message;
      }

      tools.activate()();

      return text;
    });

    expect(message).toContain(":::");
  });
});

test.describe("typing", () => {
  test("AltGr types a character: ignored in a field, ctrl + alt still works", async ({ page }) => {
    await prepare(page, "Windows");

    const result = await page.evaluate(() => {
      document.body.innerHTML = `<input>${tools.button("ctrl+alt", "ctrl+alt+a")}${tools.button("plain", "a")}`;
      tools.activate();

      const input = document.querySelector("input")!;

      return {
        // Windows: AltGr is reported as ctrl + alt
        altGrInField: tools.press("KeyA", { ctrlKey: true, altKey: true, modifierAltGraph: true }, input),
        altGrOnPage: tools.press("KeyA", { ctrlKey: true, altKey: true, modifierAltGraph: true }),
        ctrlAltInField: tools.press("KeyA", { ctrlKey: true, altKey: true }, input),
        // Linux, Firefox: only AltGraph. It is not a plain "a"
        onlyAltGraph: tools.press("KeyA", { modifierAltGraph: true }),
        clicks: tools.clicks,
      };
    });

    expect(result).toEqual({
      altGrInField: false,
      altGrOnPage: true,
      ctrlAltInField: true,
      onlyAltGraph: false,
      clicks: ["ctrl+alt", "ctrl+alt"],
    });
  });

  test("mac: Option reported as AltGraph is still alt", async ({ page }) => {
    await prepare(page, "macOS");

    const prevented = await page.evaluate(() => {
      document.body.innerHTML = `<input>${tools.button("s")}`;
      tools.activate();

      return tools.press("KeyS", { altKey: true, modifierAltGraph: true }, document.querySelector("input")!);
    });

    expect(prevented).toBe(true);
  });

  test("inputs which take no text: plain shortcuts work, keys operating the input don't", async ({ page }) => {
    await prepare(page);

    const result = await page.evaluate(() => {
      const types = ["button", "checkbox", "color", "file", "image", "radio", "range", "reset", "submit"];

      const textual = ["text", "search", "email", "password", "number", "date", "url", "tel"];

      document.body.innerHTML =
        [...types, ...textual].map((type) => `<input type="${type}">`).join("") +
        `<select></select><textarea></textarea>${tools.button("h", "h")}${tools.button("space", "space|left")}`;
      tools.activate();

      const worksIn = (code: string) =>
        [...document.querySelectorAll("input, select, textarea")]
          .filter((el) => tools.press(code, {}, el))
          .map((el) => (el as HTMLInputElement).type);

      return { types, h: worksIn("KeyH"), space: worksIn("Space"), left: worksIn("ArrowLeft") };
    });

    expect(result.h).toEqual(result.types);
    expect(result.space).toEqual([]);
    expect(result.left).toEqual([]);
  });
});

test.describe("target", () => {
  test.beforeEach(({ page }) => prepare(page));

  test("visibility: hidden is not triggered, opacity: 0 is", async ({ page }) => {
    const clicks = await page.evaluate(() => {
      document.body.innerHTML = `
        <div style="visibility: hidden">${tools.button("hidden", "alt+a")}</div>
        <div style="opacity: 0">${tools.button("transparent", "alt+b")}</div>`;
      tools.activate();
      tools.press("KeyA", { altKey: true });
      tools.press("KeyB", { altKey: true });

      return tools.clicks;
    });

    expect(clicks).toEqual(["transparent"]);
  });

  test("svg: element clicked, link followed, focus", async ({ page }) => {
    const result = await page.evaluate(() => {
      document.body.innerHTML = `
        <svg width="100" height="100">
          <g data-keybinding="alt+s"><rect width="9" height="9" /></g>
          <a href="#svg" data-keybinding="alt+l"><rect width="9" height="9" /></a>
          <g data-keybinding="focus::alt+f" tabindex="0"><rect width="9" height="9" /></g>
        </svg>`;
      tools.activate({ onDetect: (_el, prefix) => (prefix === "focus" ? "focus" : "click") });
      tools.press("KeyS", { altKey: true });
      tools.press("KeyL", { altKey: true });
      tools.press("KeyF", { altKey: true });

      return {
        clicks: tools.clicks.length,
        hash: location.hash,
        focused: document.activeElement!.getAttribute("data-keybinding"),
        errors: tools.errors,
      };
    });

    expect(result).toEqual({ clicks: 2, hash: "#svg", focused: "focus::alt+f", errors: [] });
  });
});

test.describe("registry", () => {
  test.beforeEach(({ page }) => prepare(page));

  test("deactivate called in a callback: nothing more fires", async ({ page }) => {
    const count = await page.evaluate(async () => {
      let calls = 0;

      const deactivate = tools.activate({
        onCreated() {
          calls += 1;

          deactivate();
        },
      });

      document.body.innerHTML = tools.button("1") + tools.button("2") + tools.button("3");
      await tools.tick();

      return calls;
    });

    expect(count).toBe(1);
  });

  test("throwing onRemoved doesn't take the new shortcut away", async ({ page }) => {
    const result = await page.evaluate(async () => {
      document.body.innerHTML = tools.button("s", "alt+a");
      tools.activate({
        onRemoved() {
          throw new Error("from callback");
        },
      });
      document.querySelector("button")!.setAttribute("data-keybinding", "alt+b");
      await tools.tick();
      tools.press("KeyB", { altKey: true });

      return { clicks: tools.clicks, errors: tools.errors.length };
    });

    expect(result).toEqual({ clicks: ["s"], errors: 1 });
  });

  test("onCreated removing an element which is next on the list", async ({ page }) => {
    const events = await page.evaluate(async () => {
      document.body.innerHTML = tools.button("1") + tools.button("2");

      const events: string[] = [];

      tools.activate({
        onCreated(el) {
          events.push(`+${el.textContent}`);
          document.querySelectorAll("button")[1]?.remove();
        },
        onRemoved: (el) => void events.push(`-${el.textContent}`),
      });
      await tools.tick();

      return events;
    });

    expect(events).toEqual(["+1", "+2", "-2"]);
  });

  test("component moved to the document of an iframe is gone", async ({ page }) => {
    const events = await page.evaluate(async () => {
      document.body.innerHTML = "<iframe></iframe>";

      const host = tools.host(tools.button("s"));

      document.body.append(host);
      tools.activate(tools.callbacks);
      document.querySelector("iframe")!.contentDocument!.body.append(host);
      await tools.tick();

      return tools.events.join("");
    });

    expect(events).toBe("+-");
  });

  /**
   * Random changes of the page (light DOM, nested components, moves, changes made in removed parts), many in one
   * batch. After each batch: what the callbacks reported = what is found by searching the whole page, and nothing
   * is reported about elements which stayed as they were.
   */
  for (const autoBindShadowDom of [true, false]) {
    test(`random changes: events agree with the page, auto ${autoBindShadowDom}`, async ({ page }) => {
      const result = await page.evaluate(async (auto) => {
        let seed = 20_261_231;

        const random = (max: number) => {
          seed = (seed * 48_271) % 2_147_483_647;

          return seed % max;
        };

        const pick = <T>(list: T[]) => list[random(list.length)];

        const value = () => `p${random(1000)}::alt+${pick([..."abcdefgh"])}`;

        const givenHosts = [tools.host("<p></p>"), tools.host("<p></p>")];

        const roots = auto ? [] : givenHosts.map((host) => host.shadowRoot!);

        // nodes stay on the list also when they are removed from the page
        const nodes: Element[] = [document.body, ...givenHosts];

        document.body.append(givenHosts[0]);

        const reported = new Map<Element, string>();

        const problems: string[] = [];

        const mentioned = new Set<Element>();

        tools.activate({
          roots,
          autoBindShadowDom: auto,
          onCreated(el, _prefix, attrValue) {
            if (reported.has(el)) {
              problems.push("created twice");
            }

            mentioned.add(el);
            reported.set(el, attrValue);
          },
          onRemoved(el, _prefix, attrValue) {
            if (reported.get(el) !== attrValue) {
              problems.push("removed with a wrong value");
            }

            mentioned.add(el);
            reported.delete(el);
          },
        });

        const search = (root: Document | ShadowRoot, found = new Map<Element, string>()) => {
          for (const el of root.querySelectorAll("*")) {
            if (el.hasAttribute("data-keybinding")) {
              found.set(el, el.getAttribute("data-keybinding")!);
            }

            if (el.shadowRoot && (auto || roots.includes(el.shadowRoot))) {
              search(el.shadowRoot, found);
            }
          }

          return found;
        };

        const change = () => {
          // hosts of the given roots more often than the rest, the list of nodes gets long
          const el = random(8) === 0 ? pick(givenHosts) : pick(nodes);

          const parent = random(4) === 0 ? pick(givenHosts) : pick(nodes);

          const kind = random(10);

          if (kind < 3) {
            const fresh = document.createElement("div");

            if (random(2) === 0) {
              fresh.setAttribute("data-keybinding", value());
            }

            if (random(3) === 0) {
              fresh.attachShadow({ mode: "open" }).innerHTML = `<b data-keybinding="${value()}"></b><p></p>`;
              nodes.push(...fresh.shadowRoot!.children);
            }

            fresh.innerHTML = random(3) === 0 ? `<i><u data-keybinding="${value()}"></u></i>` : "";
            nodes.push(fresh, ...fresh.querySelectorAll("*"));
            parent.append(fresh);
          } else if (kind < 5 && el !== document.body) {
            el.remove();
          } else if (kind < 7 && el !== document.body) {
            try {
              // given hosts stay near the top, otherwise they take most of the page away with them
              const target = givenHosts.includes(el as HTMLElement) ? document.body : parent;

              (random(2) === 0 ? target : (target.shadowRoot ?? target)).append(el);
            } catch {
              // into itself: not possible
            }
          } else if (kind < 9 && el !== document.body) {
            el.setAttribute("data-keybinding", value());
          } else if (el !== document.body) {
            el.removeAttribute("data-keybinding");
          }
        };

        let before = search(document);

        let biggest = 0;

        let insideGiven = 0;

        for (let batch = 0; batch < 1500 && problems.length === 0; batch += 1) {
          mentioned.clear();

          for (let i = random(8); i >= 0; i -= 1) {
            change();
          }

          await Promise.resolve();
          await Promise.resolve();

          const now = search(document);

          biggest = Math.max(biggest, now.size);

          insideGiven += [...now.keys()].filter((el) =>
            givenHosts.some((host) => host.shadowRoot === el.getRootNode()),
          ).length;

          for (const [el, attrValue] of now) {
            if (reported.get(el) !== attrValue) {
              problems.push(`batch ${batch}: not reported`);
            }

            if (before.get(el) === attrValue && mentioned.has(el)) {
              problems.push(`batch ${batch}: event without a change`);
            }
          }

          if (reported.size !== now.size) {
            problems.push(`batch ${batch}: ${reported.size} reported, ${now.size} on the page`);
          }

          before = now;
        }

        return { problems: problems.slice(0, 5), errors: tools.errors, isBusy: biggest > 20 && insideGiven > 100 };
      }, autoBindShadowDom);

      expect(result).toEqual({ problems: [], errors: [], isBusy: true });
    });
  }
});
