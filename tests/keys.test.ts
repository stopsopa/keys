/**
 * Unit tests of the pure functions of keys/keys.ts (PLAN.md 6.1), run by node directly: xx unit
 *
 * No DOM here: observer and keydown wiring are covered by Playwright (e2e/).
 */
import assert from "node:assert";
import { describe, it } from "node:test";

import {
  ATTRIBUTE,
  activate,
  eventToShortcut,
  formatShortcutValue,
  normaliseShortcut,
  parseAttr,
  pickTarget,
  shortcutWithMod,
} from "../keys/keys.ts";

function event(code: string, modifiers: string[] = []) {
  return {
    code,
    ctrlKey: modifiers.includes("ctrl"),
    altKey: modifiers.includes("alt"),
    shiftKey: modifiers.includes("shift"),
    metaKey: modifiers.includes("meta"),
  };
}

describe("keys.test.ts import", () => {
  it("library is importable in node, nothing touches document at import", () => {
    assert.strictEqual(ATTRIBUTE, "data-keybinding");

    assert.strictEqual(typeof activate, "function");
  });
});

describe("keys.test.ts normaliseShortcut", () => {
  it("case, whitespace and order of modifiers don't matter", () => {
    assert.strictEqual(normaliseShortcut(" Shift + ALT+ s ", "other"), "alt+shift+s");

    assert.strictEqual(normaliseShortcut("meta+shift+alt+ctrl+f5", "mac"), "ctrl+alt+shift+meta+f5");
  });

  it("mod is meta on mac and ctrl elsewhere", () => {
    assert.strictEqual(normaliseShortcut("mod+s", "mac"), "meta+s");

    assert.strictEqual(normaliseShortcut("mod+s", "other"), "ctrl+s");

    assert.strictEqual(normaliseShortcut("mod+ctrl+s", "other"), "ctrl+s");
  });

  it("key alone", () => {
    assert.strictEqual(normaliseShortcut("space", "mac"), "space");

    assert.strictEqual(normaliseShortcut("bracketleft", "mac"), "bracketleft");
  });

  it("throws on invalid shortcut", () => {
    assert.throws(() => normaliseShortcut("cmd+s", "mac"), /unknown symbol "cmd"/);

    assert.throws(() => normaliseShortcut("mod+shift", "mac"), /has no key/);

    assert.throws(() => normaliseShortcut("a+b", "mac"), /two keys/);

    assert.throws(() => normaliseShortcut("alt+alt+a", "mac"), /repeated modifier "alt"/);

    assert.throws(() => normaliseShortcut("", "mac"), /empty shortcut/);

    assert.throws(() => normaliseShortcut("alt+", "mac"), /empty symbol/);
  });
});

describe("keys.test.ts parseAttr", () => {
  it("prefix and alternatives", () => {
    assert.deepStrictEqual(parseAttr("anything we want ::mod+h|alt+5", "other"), {
      prefix: "anything we want",
      shortcuts: ["ctrl+h", "alt+5"],
    });
  });

  it("no prefix", () => {
    assert.deepStrictEqual(parseAttr("alt+5", "mac"), { prefix: null, shortcuts: ["alt+5"] });
  });

  it("only the first :: separates the prefix, empty prefix is not null", () => {
    assert.deepStrictEqual(parseAttr("::a", "mac"), { prefix: "", shortcuts: ["a"] });

    assert.throws(() => parseAttr("a::b::c", "mac"), /unknown symbol "b::c"/);
  });

  it("the same alternative twice is one shortcut", () => {
    assert.deepStrictEqual(parseAttr("meta+s|mod+s", "mac").shortcuts, ["meta+s"]);
  });

  it("error names the symbol, the value, the element and the allowed symbols", () => {
    assert.throws(() => parseAttr("save::cmd+s", "mac", '<button id="save">'), {
      message:
        /^keys: unknown symbol "cmd" in data-keybinding="save::cmd\+s" on <button id="save">\. Allowed: ctrl, alt, /,
    });
  });

  it("empty alternatives throw", () => {
    assert.throws(() => parseAttr("a||b", "mac"), /empty shortcut/);

    assert.throws(() => parseAttr("a|", "mac"), /empty shortcut/);

    assert.throws(() => parseAttr("", "mac"), /empty shortcut/);
  });
});

describe("keys.test.ts eventToShortcut", () => {
  it("by physical position of the key", () => {
    assert.strictEqual(eventToShortcut(event("KeyS", ["meta"])), "meta+s");

    assert.strictEqual(eventToShortcut(event("Digit5", ["alt"])), "alt+5");

    assert.strictEqual(eventToShortcut(event("ArrowUp", ["shift", "ctrl"])), "ctrl+shift+up");

    assert.strictEqual(eventToShortcut(event("F12")), "f12");

    assert.strictEqual(
      eventToShortcut(event("BracketRight", ["meta", "shift", "alt", "ctrl"])),
      "ctrl+alt+shift+meta+bracketright",
    );
  });

  it("modifier alone and unknown keys give null", () => {
    assert.strictEqual(eventToShortcut(event("ShiftLeft", ["shift"])), null);

    assert.strictEqual(eventToShortcut(event("AudioVolumeUp")), null);
  });

  it("gives what normaliseShortcut gives", () => {
    assert.strictEqual(eventToShortcut(event("KeyK", ["shift", "ctrl"])), normaliseShortcut("shift+mod+k", "other"));
  });
});

describe("keys.test.ts shortcutWithMod", () => {
  it("primary modifier of the platform becomes mod", () => {
    assert.strictEqual(shortcutWithMod("shift+meta+k", "mac"), "mod+shift+k");

    assert.strictEqual(shortcutWithMod("ctrl+shift+k", "other"), "mod+shift+k");
  });

  it("other shortcuts stay", () => {
    assert.strictEqual(shortcutWithMod("ctrl+k", "mac"), "ctrl+k");

    assert.strictEqual(shortcutWithMod("alt+k", "other"), "alt+k");
  });
});

describe("keys.test.ts pickTarget", () => {
  const deps = {
    isActionable: (el: string) => !el.startsWith("disabled"),
    modals: [] as string[],
    contains: (modal: string, el: string) => el.startsWith(modal),
  };

  it("registered last wins, tie visible in candidates", () => {
    assert.deepStrictEqual(pickTarget(["a", "b"], deps), { target: "b", candidates: ["a", "b"] });
  });

  it("not actionable are dropped", () => {
    assert.deepStrictEqual(pickTarget(["a", "disabled-b"], deps), { target: "a", candidates: ["a"] });

    assert.deepStrictEqual(pickTarget(["disabled-a"], deps), { target: null, candidates: [] });
  });

  it("only elements inside the topmost modal", () => {
    const result = pickTarget(["page", "m1-save", "m2-save", "page-2"], { ...deps, modals: ["m1", "m2"] });

    assert.deepStrictEqual(result, { target: "m2-save", candidates: ["m2-save"] });
  });

  it("open modal without the shortcut blocks the page", () => {
    assert.deepStrictEqual(pickTarget(["page"], { ...deps, modals: ["m1"] }), { target: null, candidates: [] });
  });

  it("nothing registered", () => {
    assert.deepStrictEqual(pickTarget([], deps), { target: null, candidates: [] });
  });
});

describe("keys.test.ts formatShortcutValue", () => {
  it("convention of the platform, mod resolved", () => {
    assert.strictEqual(formatShortcutValue("save::mod+s", "mac"), "⌘ S");

    assert.strictEqual(formatShortcutValue("save::mod+s", "other"), "Ctrl+S");
  });

  it("alternatives joined with /, prefix not included", () => {
    assert.strictEqual(formatShortcutValue("x::mod+shift+k|alt+5", "mac"), "⇧ ⌘ K / ⌥ 5");

    assert.strictEqual(formatShortcutValue("x::mod+shift+k|alt+5", "other"), "Ctrl+Shift+K / Alt+5");
  });

  it("named keys", () => {
    assert.strictEqual(formatShortcutValue("alt+up|escape|ctrl+slash|f5", "other"), "Alt+↑ / Esc / Ctrl+/ / F5");
  });

  it("invalid value throws", () => {
    assert.throws(() => formatShortcutValue("cmd+s", "mac"), /unknown symbol "cmd"/);
  });
});
