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
  resolveMod,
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

    assert.strictEqual(normaliseShortcut("alt+mod+shift+s", "mac"), "alt+shift+meta+s");

    assert.strictEqual(normaliseShortcut("alt+mod+shift+s", "other"), "ctrl+alt+shift+s");
  });

  it("mod together with ctrl or meta is rejected on every platform", () => {
    // otherwise one value would be two different shortcuts: ctrl+s on windows, ctrl+meta+s on mac
    for (const platform of ["mac", "other"] as const) {
      assert.throws(() => normaliseShortcut("mod+ctrl+s", platform), /"mod" together with "ctrl"/);

      assert.throws(() => normaliseShortcut("meta+mod+s", platform), /"mod" together with "meta"/);
    }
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

    assert.throws(() => normaliseShortcut("alt+", "mac"), /^Error: keys: empty symbol in shortcut "alt\+"$/);

    assert.throws(() => normaliseShortcut("a++b", "mac"), /empty symbol/);

    assert.throws(() => normaliseShortcut("mod+mod+a", "mac"), /repeated modifier "mod"/);
  });

  it("names of properties of objects are not symbols", () => {
    assert.throws(() => normaliseShortcut("constructor", "mac"), /unknown symbol "constructor"/);

    assert.throws(() => normaliseShortcut("alt+tostring", "mac"), /unknown symbol "tostring"/);
  });
});

describe("keys.test.ts resolveMod", () => {
  it("mod becomes the primary modifier, order of modifiers stays normalised", () => {
    assert.strictEqual(resolveMod("mod+shift+s", "mac"), "shift+meta+s");

    assert.strictEqual(resolveMod("mod+shift+s", "other"), "ctrl+shift+s");

    assert.strictEqual(resolveMod("mod+s", "mac"), "meta+s");
  });

  it("shortcut without mod is returned as it is", () => {
    assert.strictEqual(resolveMod("ctrl+alt+s", "mac"), "ctrl+alt+s");

    assert.strictEqual(resolveMod("space", "other"), "space");
  });
});

describe("keys.test.ts parseAttr", () => {
  it("prefix and alternatives, independent of the platform: mod stays mod", () => {
    assert.deepStrictEqual(parseAttr("anything we want ::Shift + MOD+h|alt+5"), {
      prefix: "anything we want",
      shortcuts: ["mod+shift+h", "alt+5"],
    });
  });

  it("no prefix", () => {
    assert.deepStrictEqual(parseAttr("alt+5"), { prefix: null, shortcuts: ["alt+5"] });
  });

  it("only the first :: separates the prefix, empty prefix is not null", () => {
    assert.deepStrictEqual(parseAttr("::a"), { prefix: "", shortcuts: ["a"] });

    assert.throws(() => parseAttr("a::b::c"), /unknown symbol "b::c"/);
  });

  it("the same alternative twice is one shortcut", () => {
    assert.deepStrictEqual(parseAttr("alt+s|ALT + S|s+alt").shortcuts, ["alt+s"]);

    // the same only on one of the platforms: both kept here, joined when resolved (formatShortcutValue)
    assert.deepStrictEqual(parseAttr("meta+s|mod+s").shortcuts, ["meta+s", "mod+s"]);
  });

  it("error names the symbol, the value, the element and the allowed symbols", () => {
    assert.throws(() => parseAttr("save::cmd+s", '<button id="save">'), {
      message:
        /^keys: unknown symbol "cmd" in data-keybinding="save::cmd\+s" on <button id="save">\. Allowed: ctrl, alt, shift, meta, mod, /,
    });
  });

  it("other errors name the value and the element, without the list of symbols", () => {
    assert.throws(() => parseAttr("x::mod+shift", "<a>"), {
      message: 'keys: shortcut "mod+shift" has no key, only modifiers in data-keybinding="x::mod+shift" on <a>',
    });

    assert.throws(() => parseAttr("mod+ctrl+s"), /"mod" together with "ctrl" .* in data-keybinding="mod\+ctrl\+s"$/);
  });

  it("empty alternatives throw", () => {
    assert.throws(() => parseAttr("a||b"), /empty shortcut/);

    assert.throws(() => parseAttr("a|"), /empty shortcut/);

    assert.throws(() => parseAttr(""), /empty shortcut/);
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

    assert.strictEqual(eventToShortcut(event("")), null);
  });

  it("names of properties of objects are not codes", () => {
    assert.strictEqual(eventToShortcut(event("toString")), null);

    assert.strictEqual(eventToShortcut(event("constructor", ["alt"])), null);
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

  it("ctrl and meta together stay: mod next to one of them would not be valid", () => {
    assert.strictEqual(shortcutWithMod("ctrl+meta+k", "mac"), "ctrl+meta+k");

    assert.strictEqual(shortcutWithMod("ctrl+meta+k", "other"), "ctrl+meta+k");
  });

  it("the result is always a valid shortcut meaning the same on that platform", () => {
    for (const platform of ["mac", "other"] as const) {
      for (const shortcut of ["ctrl+k", "meta+k", "ctrl+alt+shift+k", "alt+shift+meta+k", "ctrl+meta+k", "k"]) {
        assert.strictEqual(normaliseShortcut(shortcutWithMod(shortcut, platform), platform), shortcut);
      }
    }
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

  it("alternatives which are the same shortcut on the platform are shown once", () => {
    assert.strictEqual(formatShortcutValue("meta+s|mod+s", "mac"), "⌘ S");

    assert.strictEqual(formatShortcutValue("meta+s|mod+s", "other"), "Win+S / Ctrl+S");
  });

  it("invalid value throws", () => {
    assert.throws(() => formatShortcutValue("cmd+s", "mac"), /unknown symbol "cmd"/);
  });
});
