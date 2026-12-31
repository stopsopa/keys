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

Changed later: open shadow roots are found automatically, `autoBindShadowDom` is `true` by default.
`roots` stays for the ones which can't be found.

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

## 14. No demo covers bulk changes - ACCEPTED (links part still open)

Problem: subtree added / removed at once is reported as one top node, naive implementation misses nested
buttons or leaves removed ones in the registry.

Decision (PLAN.md 5, demo 2): "add 1000 in a wrapper" / "remove wrapper", test asserts exactly 1000
`+ created` and 1000 `- removed`.

## 15. `xx e2e` headed can't run in CI - ACCEPTED

Problem: CI has no display, headed Playwright fails there.

Decision (PLAN.md 7): one set of tests, one config, same built site. `xx e2e` headed (human, local),
`pnpm e2e` headless (CI, and AI agent working locally - always headless). `xx test` = everything CI runs.

## 16. Project layout: two package.json, two lockfiles - ACCEPTED

Problem: root has pnpm package, `keys/` has vite scaffold with npm lockfile.

Decision (PLAN.md 7.1): one pnpm package in the root, scaffold deleted, library moved to `keys/keys.ts`.
Skill: later, not part of this plan (library directory can be hardlinked anywhere).

## 17. `.nvmrc` and `.tool-versions` don't exist - ACCEPTED

Problem: node version not pinned, CI has nothing to read.

Decision (PLAN.md 7.2): both files created with current LTS 26.15.1, asdf locally, CI reads `.tool-versions`.

## 14. No demo covers links - ACCEPTED

Problem: `el.click()` on `<a href>` navigates away from the log; link has only `aria-disabled`.

Decision (PLAN.md 5): link `href="#pressed"` in demo 1, test asserts the hash. Link with
`aria-disabled="true"` in demo 3, hash must not change.

## 18. What is `keys.js`: committed or generated? - DECIDED: generated

Problem: plan didn't say if `keys.js` is in git.

Decision (PLAN.md 7): changed from the suggestion: `*.js` + `*.d.ts` generated by the build, gitignored, not
committed. Build always first: locally (`xx build`), in CI before tests and before the Pages artifact.
Added `xx type`.

## 19. `clean.sh` treats a symptom - REJECTED

Suggestion was: upload only `dist/`. Decision (PLAN.md 8): keep it simple - build, `.github/clean.sh`, pack
the rest of the repository to the artifact, deploy.

## After the audit (AUDIT.md) - DECIDED

1. plain shortcuts work with focus on inputs which take no text, except of the keys operating them (PLAN.md 4.2)
2. AltGr is typing, not `ctrl+alt`, in editable elements (PLAN.md 4.2)
3. `visibility: hidden` is not visible, `opacity: 0` is (PLAN.md 4.4)
4. SVG elements are supported: `click` is dispatched as an event, they have no `click()`
5. `toggle` is listened to also on tracked shadow roots. Constraint of point 7 stays: no listeners on tracked elements
6. `keydown` stays in the bubble phase: a component calling `stopPropagation()` keeps the key for itself
