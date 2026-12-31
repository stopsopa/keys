/**
 * keys - keyboard shortcuts declared in the DOM.
 *
 * An element says which shortcut triggers it: <button data-keybinding="save::mod+s|alt+5">.
 * After activate() the library tracks such elements (MutationObserver) and on keydown "clicks" the one
 * which should get the press. Importing this file does nothing by itself.
 *
 * Design, format of the attribute, API and all decisions: PLAN.md
 *
 * PLACEHOLDER: only what the build / test pipeline needs to prove it works (transpilation to keys.js,
 * typecheck, unit test, vanilla and React demo pages importing it). Implementation: PLAN.md section 9.
 */

/** name of the attribute by which elements declare their shortcut */
export const ATTRIBUTE = "data-keybinding";

/** starts the library, returns function which stops it (PLAN.md 4.5) */
export function activate(): () => void {
  throw new Error("keys: activate() is not implemented yet, see PLAN.md");
}
