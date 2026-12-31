/** Cases of the DOM glue which have no demo: the library loaded to an empty page of the site. */
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("demo/vanilla/static.html");
  // away from the active library of the demo: the same origin, no scripts
  await page.goto("package.json");
});

test("library: invalid value - activate throws and can be called again", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    document.body.innerHTML = '<button id="save" data-keybinding="save::cmd+s"></button>';

    let message = "";

    try {
      activate();
    } catch (error) {
      message = (error as Error).message;
    }

    document.body.innerHTML = "";

    activate()();

    return message;
  });

  expect(result).toContain('keys: unknown symbol "cmd" in data-keybinding="save::cmd+s" on <button id="save">');
});

test("library: invalid element added later - uncaught error, the rest of the batch registered", async ({ page }) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));

  const created = await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    const values: string[] = [];

    activate({ onCreated: (_el, _prefix, value) => void values.push(value) });

    document.body.innerHTML = '<button data-keybinding="cmd+s"></button><button data-keybinding="alt+s"></button>';

    await new Promise((resolve) => setTimeout(resolve));

    return values;
  });

  expect(created).toEqual(["alt+s"]);
  await expect.poll(() => errors.length).toBe(1);
  expect(errors[0]).toContain('unknown symbol "cmd"');
});

test("library: unknown action throws, preventDefault only when an action was executed", async ({ page }) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));

  const prevented = await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    document.body.innerHTML = '<button data-keybinding="alt+s"></button>';

    let action: unknown;

    activate({ onDetect: () => action as "click" });

    const press = (code: string) => {
      const event = new KeyboardEvent("keydown", { code, altKey: true, bubbles: true, cancelable: true });

      document.body.dispatchEvent(event);

      return event.defaultPrevented;
    };

    const results: boolean[] = [];

    for (action of ["click", "focus", null, undefined, "explode"]) {
      results.push(press("KeyS"));
    }

    results.push(press("KeyX"));

    return results;
  });

  expect(prevented).toEqual([true, true, false, false, false, false]);
  await expect.poll(() => errors).toEqual([expect.stringContaining('unknown action "explode"')]);
});

test("library: host of a tracked shadow root removed and added again", async ({ page }) => {
  const log = await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    const lines: string[] = [];

    const host = document.createElement("div");

    const root = host.attachShadow({ mode: "open" });

    root.innerHTML = '<button data-keybinding="alt+s"></button>';

    document.body.replaceChildren(host);

    activate({ roots: [root], onCreated: () => void lines.push("+"), onRemoved: () => void lines.push("-") });

    const tick = () => new Promise((resolve) => setTimeout(resolve));

    host.remove();
    await tick();
    document.body.append(host);
    await tick();

    return lines;
  });

  expect(log).toEqual(["+", "-", "+"]);
});

test("library: autoBindShadowDom - present at start, changed inside, moved, off by default", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { activate } = (await import(`${location.origin}/keys/keys.js`)) as typeof import("../keys/keys.ts");

    const tick = () => new Promise((resolve) => setTimeout(resolve));

    document.body.innerHTML = "<main></main><aside></aside>";

    const host = document.createElement("div");

    const root = host.attachShadow({ mode: "open" });

    root.innerHTML = '<button data-keybinding="alt+a"></button>';

    document.querySelector("main")!.append(host);

    const lines: string[] = [];

    const options = {
      onCreated: (_el: HTMLElement, _prefix: string | null, value: string) => void lines.push(`+${value}`),
      onRemoved: (_el: HTMLElement, _prefix: string | null, value: string) => void lines.push(`-${value}`),
    };

    activate(options)();

    const off = lines.splice(0);

    const deactivate = activate({ ...options, autoBindShadowDom: true });

    root.querySelector("button")!.setAttribute("data-keybinding", "alt+b");
    await tick();

    // moved: no events, still tracked
    document.querySelector("aside")!.append(host);
    await tick();
    root.append(Object.assign(document.createElement("div"), { innerHTML: '<i data-keybinding="alt+c"></i>' }));
    await tick();

    deactivate();
    root.replaceChildren();
    await tick();

    return { off, lines };
  });

  expect(result).toEqual({ off: [], lines: ["+alt+a", "-alt+a", "+alt+b", "+alt+c"] });
});
