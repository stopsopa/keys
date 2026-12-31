/**
 * Unit tests of the pure functions of keys/keys.ts (PLAN.md 6.1), run by node directly: xx unit
 *
 * PLACEHOLDER: proves that the unit test pipeline works. Replace with real tests.
 */
import assert from "node:assert";
import { describe, it } from "node:test";

import { ATTRIBUTE, activate } from "../keys/keys.ts";

describe("keys.test.ts pipeline", () => {
  it("library is importable in node, nothing touches document at import", () => {
    assert.strictEqual(ATTRIBUTE, "data-keybinding");

    assert.strictEqual(typeof activate, "function");
  });
});
