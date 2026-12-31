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
    ["alt+", /unknown symbol ""/],
    ["constructor", /unknown symbol "constructor"/],
  ];

  for (const [value, message] of invalid) {
    it(`throws: "${value}"`, () => {
      assert.throws(() => parseAttr(value), message);
    });
  }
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
