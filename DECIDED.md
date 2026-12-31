# Decided

Points of [SUGGESTED_CHANGES.md](SUGGESTED_CHANGES.md) which were reviewed: accepted, changed or parked.
Numbers are the original numbers from SUGGESTED_CHANGES.md. Accepted ones are already in [PLAN.md](PLAN.md).

## 1. Two buttons, one shortcut - no rule who wins - ACCEPTED

Problem: same shortcut on the page and in the modal, plan did not say which element gets the press.

Decision (PLAN.md 4.1): filters on keydown: same shortcut → not disabled + `checkVisibility()` → inside the
topmost open modal (`modalSelector`, default `dialog:modal, popover-modal:popover-open`) → registered last (`console.warn` on a tie) → `onDetect` with
`ctx.candidates`.

## 2. Shortcut syntax is not defined - ACCEPTED, changed

Problem: `meta+h` was the only example. Unknown: allowed modifiers, order, case, named keys, mac vs windows.

Decision (PLAN.md 2.1, 2.2, 2.4):

1. format `[<prefix>::]<shortcut>[|<shortcut>...]`, `|` = alternatives
2. modifiers `ctrl`, `alt`, `shift`, `meta`, `mod` (= `meta` on mac, `ctrl` elsewhere)
3. closed list of key symbols, case / order / whitespace normalised
4. matched by `event.code`
5. changed from the suggestion: unknown symbol **throws** with clear message (not `console.warn`)
6. added: homepage tab Format (tables + explanation of `mod`) and tab Generator (press shortcut → ready attribute)

## 3. Some shortcuts can't be intercepted, `meta+h` among them - ACCEPTED

Problem: system and browser take some shortcuts before / regardless of the page.

Decision (PLAN.md 2.3):

1. table of problematic shortcuts with levels (never arrives / can't cancel / risky / steals / layout) and
   explanation, shown on the homepage next to the list of symbols
2. generator warns when the captured shortcut is on the list
3. library doesn't throw for them
4. demos and e2e use only safe shortcuts
5. `preventDefault()` only when an action was executed

## 4. Typing in inputs triggers shortcuts - ACCEPTED

Problem: shortcut `h` or `shift+a` fires while the user writes in `<input>`, `<textarea>`, `contenteditable`.

Decision (PLAN.md 4.2, demo 7): focus in editable element → shortcuts without `ctrl` / `meta` / `alt` ignored.
`event.repeat` and `event.isComposing` ignored always. Own demo with alert explaining it.

## 5. Observer misses three real cases - ACCEPTED

Problem: `childList` + `subtree` alone misses attribute changes, reports a moved element as removed + created,
sees nothing in shadow DOM.

Decision (PLAN.md 4.3): observer also watches attribute `data-keybinding`; mutations processed per batch and
compared with the registry by `el.isConnected` (move = no events); shadow DOM not tracked by default, opt-in
`activate({ roots: [shadowRoot] })`, documented prominently.

## 6. `disabled` attribute is too narrow - ACCEPTED

Problem: `<fieldset disabled>`, `aria-disabled`, `inert`, hidden elements should be skipped, none has `disabled`.

Decision (PLAN.md 4.4, demo 3): one function `isActionable(el)`, checked at keydown.

## 7. Lifecycle of `activate()` is not defined - ACCEPTED, with constraint

Problem: no way to stop. React StrictMode runs effects twice → two observers, double clicks.

Decision (PLAN.md 4.5): `activate()` returns `deactivate()`, second `activate()` throws, initial scan fires
`onCreated`, `deactivate()` fires no `onRemoved`, nothing touches `document` at import.
Constraint: no listeners bound to tracked elements, ever. Events only global (document). Registry is used
only to know what exists and who has priority; element has to exist at the moment of the event.

## 8. Callbacks get too little - ACCEPTED, changed

Problem: `(el, attrValue)`: no keyboard event, prefix parsed by hand, open ended list of actions.

Decision (PLAN.md 3): signature `(el, prefix, attrValue, ctx)`, `prefix` = text before `::` or `null`
(changed from the suggestion: positional, not in `ctx`). `ctx` carries the event, matched shortcut and
candidates. Actions closed for v1: `"click"`, `"focus"`, not a string = nothing. Unknown string throws.

## 9. Tooltip repeats the shortcut by hand - ACCEPTED, changed

Problem: shortcut written twice, in `data-keybinding` and in the tooltip text.

Decision (PLAN.md 3.1): `formatShortcut(element)` returns the text (changed: takes the element, not the
value). Library ends there, rendering of the tooltip belongs to the developer. Demos use tooltip skills.

## 10. Split `keys.ts` into pure functions + DOM glue - ACCEPTED

Problem: without the split nothing is testable in node.

Decision (PLAN.md 6.1): five exported pure functions covered by unit tests, observer and keydown wiring
covered by Playwright only (no jsdom).

## 11. Event log must be machine readable - ACCEPTED, simplified

Problem: coloured `<pre>` is fragile for Playwright.

Decision (PLAN.md 5): plain `<pre data-testid="log">` with raw text, one line per event in fixed format, no
elements per line, no data attributes. Tests assert on the text.

## 12. Observer is asynchronous - tests will be flaky - ACCEPTED

Problem: observer callback runs in a microtask, test presses the shortcut right after adding the button.

Decision (PLAN.md 6): tests never sleep, they wait for the line in the log, then press.

## 13. One spec, two flavours - ACCEPTED

Problem: separate specs for vanilla and React twins = double maintenance, twins drift.

Decision (PLAN.md 6): twins share identical `data-testid`s, each spec loops over both flavours.
