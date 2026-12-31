/** Unit tests of the pure functions of keys/keys.ts (PLAN.md 6.1), run by node directly: xx unit */
import assert from "node:assert";
import { describe, it } from "node:test";

import {
  activate,
  eventToShortcut,
  formatShortcutValue,
  normaliseShortcut,
  parseAttr,
  pickTarget,
  shortcutWithMod,
  SYMBOLS,
  detectPlatform,
} from "../keys/keys.ts";

const none = { ctrlKey: false, altKey: false, shiftKey: false, metaKey: false };

describe("import", () => {
  it("works in node, nothing touches document", () => {
    assert.strictEqual(typeof activate, "function");
  });
});

describe("parseAttr", () => {
  it("no prefix", () => {
    assert.deepStrictEqual(parseAttr("mod+h|alt+5"), { prefix: null, shortcuts: ["mod+h", "alt+5"] });
  });

  it("prefix trimmed, only the first :: separates", () => {
    assert.deepStrictEqual(parseAttr("anything: we want ::mod+h"), {
      prefix: "anything: we want",
      shortcuts: ["mod+h"],
    });

    assert.strictEqual(parseAttr("::a").prefix, "");

    assert.throws(() => parseAttr("a::b::c"), /unknown symbol "b::c"/);
  });

  it("normalises and removes duplicates", () => {
    assert.deepStrictEqual(parseAttr(" Shift + CTRL + A | ctrl+shift+a ").shortcuts, ["ctrl+shift+a"]);
  });

  it("message names the symbol, the value and the element", () => {
    assert.throws(
      () => parseAttr("save::cmd+s", '<button id="save">'),
      (error: Error) => {
        assert.ok(
          error.message.startsWith(
            'keys: unknown symbol "cmd" in data-keybinding="save::cmd+s" on <button id="save">. Allowed: ctrl, alt,',
          ),
        );

        return true;
      },
    );
  });

  const invalid: [string, RegExp][] = [
    ["mod+shift", /has no key/],
    ["a+b", /two keys/],
    ["alt+Alt+a", /repeated modifier "alt"/],
    ["mod+ctrl+a", /repeated modifier/],
    ["mod+meta+a", /repeated modifier/],
    ["a||b", /empty shortcut/],
    ["a|", /empty shortcut/],
    ["", /empty shortcut/],
    ["save::", /empty shortcut/],
    ["alt+", /empty symbol in shortcut "alt\+"/],
    ["a++b", /empty symbol in shortcut "a\+\+b"/],
    ["+", /empty symbol/],
    ["constructor", /unknown symbol "constructor"/],
  ];

  for (const [value, message] of invalid) {
    it(`throws: "${value}"`, () => {
      assert.throws(() => parseAttr(value), message);
    });
  }
});

describe("errors", () => {
  it("every one lists the allowed symbols, names the value and keeps the cause", () => {
    for (const value of ["a+b", "mod", "a||b", "alt+alt+a", "mod+ctrl+a", "alt+", "cmd+a"]) {
      assert.throws(
        () => parseAttr(value, "<button>"),
        (error: Error) => {
          assert.ok(error.message.startsWith("keys: "));
          assert.ok(error.message.includes(` in data-keybinding="${value}" on <button>. Allowed: ctrl, alt, `));
          assert.ok(error.cause instanceof Error);

          return true;
        },
      );
    }

    assert.throws(
      () => normaliseShortcut("cmd+s", "mac"),
      /^Error: keys: unknown symbol "cmd" in "cmd\+s"\. Allowed: ctrl/,
    );
  });

  it("every symbol from the list is accepted", () => {
    for (const symbol of SYMBOLS) {
      const isModifier = ["ctrl", "alt", "shift", "meta", "mod"].includes(symbol);

      assert.doesNotThrow(() => parseAttr(isModifier ? `${symbol}+a` : symbol));
    }

    assert.strictEqual(new Set(SYMBOLS).size, 5 + 26 + 10 + 12 + 4 + 4 + 7 + 11);
  });
});

describe("normaliseShortcut", () => {
  it("resolves mod", () => {
    assert.strictEqual(normaliseShortcut("mod+s", "mac"), "meta+s");
    assert.strictEqual(normaliseShortcut("mod+s", "other"), "ctrl+s");
  });

  it("order of modifiers is fixed, also after mod is resolved", () => {
    assert.strictEqual(normaliseShortcut("Shift+Mod+ALT+s", "mac"), "alt+shift+meta+s");
    assert.strictEqual(normaliseShortcut("meta+shift+alt+ctrl+s", "other"), "ctrl+alt+shift+meta+s");
  });
});

describe("eventToShortcut", () => {
  it("uses code and modifiers", () => {
    assert.strictEqual(eventToShortcut({ ...none, code: "Digit5", altKey: true }), "alt+5");
    assert.strictEqual(
      eventToShortcut({ code: "BracketLeft", ctrlKey: true, altKey: true, shiftKey: true, metaKey: true }),
      "ctrl+alt+shift+meta+bracketleft",
    );
  });

  it("gives the same text as normaliseShortcut", () => {
    assert.strictEqual(
      eventToShortcut({ ...none, code: "KeyS", shiftKey: true, metaKey: true }),
      normaliseShortcut("mod+shift+s", "mac"),
    );
  });

  it("null for modifiers alone and for keys not on the list", () => {
    assert.strictEqual(eventToShortcut({ ...none, code: "ShiftLeft", shiftKey: true }), null);
    assert.strictEqual(eventToShortcut({ ...none, code: "CapsLock" }), null);
  });
});

describe("shortcutWithMod", () => {
  it("primary modifier of the platform becomes mod", () => {
    assert.strictEqual(shortcutWithMod("shift+meta+s", "mac"), "mod+shift+s");
    assert.strictEqual(shortcutWithMod("ctrl+shift+s", "other"), "mod+shift+s");
  });

  it("the rest stays as it is", () => {
    assert.strictEqual(shortcutWithMod("ctrl+s", "mac"), "ctrl+s");
    assert.strictEqual(shortcutWithMod("meta+s", "other"), "meta+s");
    assert.strictEqual(shortcutWithMod("alt+s", "mac"), "alt+s");
    // mod+ctrl and mod+meta are not valid
    assert.strictEqual(shortcutWithMod("ctrl+meta+s", "mac"), "ctrl+meta+s");
    assert.strictEqual(shortcutWithMod("ctrl+meta+s", "other"), "ctrl+meta+s");
  });

  it("result is valid and means the same", () => {
    for (const platform of ["mac", "other"] as const) {
      for (const shortcut of ["ctrl+s", "meta+s", "ctrl+alt+shift+s", "ctrl+meta+s", "f5"]) {
        assert.strictEqual(normaliseShortcut(shortcutWithMod(shortcut, platform), platform), shortcut);
      }
    }
  });
});

describe("detectPlatform", () => {
  it("other without navigator", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "navigator")!;

    try {
      Object.defineProperty(globalThis, "navigator", { value: undefined, configurable: true });

      assert.strictEqual(detectPlatform(), "other");
    } finally {
      Object.defineProperty(globalThis, "navigator", original);
    }
  });
});

describe("pickTarget", () => {
  const deps = (modals: string[] = []) => ({
    isActionable: (el: string) => !el.includes("disabled"),
    modals,
    isInside: (el: string, modal: string) => el.startsWith(modal),
  });

  it("nothing to pick", () => {
    assert.deepStrictEqual(pickTarget([], deps()), { target: null, candidates: [] });
    assert.deepStrictEqual(pickTarget(["disabled"], deps()), { target: null, candidates: [] });
  });

  it("the last registered wins, not actionable skipped", () => {
    assert.deepStrictEqual(pickTarget(["a", "b", "disabled"], deps()), { target: "b", candidates: ["a", "b"] });
  });

  it("only the topmost modal counts", () => {
    const candidates = ["m2-button", "m1-button", "page"];

    assert.strictEqual(pickTarget(candidates, deps(["m1", "m2"])).target, "m2-button");
    assert.strictEqual(pickTarget(["m1-button", "page"], deps(["m1", "m2"])).target, null);
  });
});

describe("formatShortcutValue", () => {
  it("convention of the platform", () => {
    assert.strictEqual(formatShortcutValue("save::mod+s", "mac"), "⌘ S");
    assert.strictEqual(formatShortcutValue("save::mod+s", "other"), "Ctrl+S");
  });

  it("alternatives joined with /, named keys", () => {
    assert.strictEqual(formatShortcutValue("shift+up|f5|alt+bracketleft", "other"), "Shift+↑ / F5 / Alt+[");
  });

  it("throws on invalid value", () => {
    assert.throws(() => formatShortcutValue("cmd+s", "mac"), /unknown symbol "cmd"/);
  });
});
