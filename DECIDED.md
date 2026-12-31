# Decided

Points of [SUGGESTED_CHANGES.md](SUGGESTED_CHANGES.md) which were reviewed: accepted, changed or parked.
Numbers are the original numbers from SUGGESTED_CHANGES.md. Accepted ones are already in [PLAN.md](PLAN.md).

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
