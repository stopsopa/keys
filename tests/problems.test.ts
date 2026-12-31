/** Unit tests of demo/problems.ts: warnings of the generator on the homepage */
import assert from "node:assert";
import { describe, it } from "node:test";

import { findProblems } from "../demo/problems.ts";

const levels = (shortcut: string, platform: "mac" | "other") =>
  findProblems(shortcut, platform).map(({ level }) => level);

describe("findProblems", () => {
  it("depends on the platform", () => {
    assert.deepStrictEqual(levels("meta+h", "mac"), ["never arrives"]);
    assert.deepStrictEqual(levels("shift+meta+3", "mac"), ["never arrives"]);
    assert.deepStrictEqual(levels("shift+meta+y", "other"), ["never arrives"]);
    assert.deepStrictEqual(levels("ctrl+s", "other"), ["steals"]);
    assert.deepStrictEqual(levels("ctrl+s", "mac"), []);
  });

  it("alt + letter or digit, nothing more", () => {
    assert.deepStrictEqual(levels("alt+h", "mac"), ["layout"]);
    assert.deepStrictEqual(levels("alt+5", "other"), ["layout"]);
    assert.deepStrictEqual(levels("alt+shift+h", "mac"), []);
    assert.deepStrictEqual(levels("alt+f2", "mac"), []);
  });
});
