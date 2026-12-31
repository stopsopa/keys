# Audit: `keys.ts` of fable compared with opus

- audited: `keys/keys.ts` of this clone, working tree of 2026-12-31 06:35 (last commit `28dd79c`)
- compared with: `keys/keys.ts` of the opus clone, after its `autoBindShadowDom` became `true` by default
- scope: the library only. Demos, homepage and CI were not reviewed
- **written by opus, the author of the other implementation**: judge the findings by the reproductions, not by the
  verdict

How: both files were read in full, then the same 22 scenarios ran against both in Chromium 161, Firefox 162 and
WebKit 27.2 (headless, key presses were synthetic `KeyboardEvent`s). Results were the same in all three browsers,
except for timings and texts of errors. Unit tests of fable: 25 of 25 pass. Its e2e tests were not run.

## Verdict

Same architecture (pure functions + thin glue, one observer, registry, two global listeners) and the same behaviour
in ordinary use. Fable is weaker where shadow DOM meets modals, `inert` and `roots`. That matters more since shadow
roots are tracked by default. It is better in some places too (section 3). Nothing here needs a redesign: findings
1 - 4 are small, local fixes.

## 1. Defects of fable

Lines refer to `keys/keys.ts` of this clone. Opus gives the expected result in all of these.

| #   | severity | defect                                                                                                                               | line     | fix                                                                                |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------- |
| 1   | high     | Component inside an open modal: the button in its shadow root is dead, `contains()` doesn't cross a shadow root                      | 713      | climb through `getRootNode().host` until the modal contains the node               |
| 2   | high     | `inert` around a component is ignored: the button in its shadow root is clicked                                                      | 420      | the same climbing for `closest("[inert]")`                                         |
| 3   | medium   | `annotation-xml` (MathML, printed by some math renderers) on the page: unhandled promise rejection, `whenDefined()` rejects the name | 625      | wait only for elements matching `:not(:defined)`, add a rejection handler          |
| 4   | medium   | Root given in `roots`, its host removed and added back: no `onRemoved`, no second `onCreated`. Elements stay in the registry         | 564, 573 | treat given roots like found ones when the host goes away, scan again on return    |
| 5   | low      | Shortcut pressed right after a second modal opens, before its `toggle` event: the modal below gets it                                | 665      | a modal without a `toggle` event yet goes on top, ones open at start are put first |
| 6   | low      | Dialog in a shadow root opened above a dialog of the page: the lower one gets the press, `toggle` doesn't leave the shadow root      | 665      | see 2.1, opus fails in the opposite order                                          |
| 7   | low      | `deactivate()` called in `onCreated`: callbacks still come for the rest of the batch (3 instead of 1)                                | 637      | check `stopped` in the loop                                                        |
| 8   | low      | `roots` with a shadow root which is not on the page: `onCreated` for elements which are not there                                    | 770      | check `isConnected` in the initial scan                                            |
| 9   | low      | Invalid `modalSelector` is accepted, then every matching shortcut throws                                                             | 665      | run the selector once in `activate()`                                              |

## 2. Defects of opus

1. **Order of modals in shadow roots** (low): dialog in a shadow root opened first, dialog of the page above it: the
   lower one gets the press. Mirror image of finding 6: each library guesses, each guesses wrong in one order. Real
   fix for both: a capturing `toggle` listener on every tracked root.
2. **Cost of removals** (low): any removal checks the whole registry. 300 additions and removals of an unrelated
   element with 5000 registered ones took 84 - 116 ms, fable 4 - 33 ms.
3. **Checkbox, radio, range...** (low): treated as places where the user types, so a plain `h` is dead while a
   checkbox has focus. It is the letter of PLAN.md 4.2 (`<input>`), but fable's list of types is the better behaviour.

## 3. What fable does better

- plain shortcuts work with focus on inputs which take no text (2.3)
- unrelated removals cost less (2.2)
- `parseAttr()` returns shortcuts ready for the platform, one step less for the caller, and every error lists the
  allowed symbols and keeps its `cause`
- `shortcutWithMod()` is a unit tested function of the library, in opus the same logic sits in the homepage code
- `roots` accepts also an `Element`

Opus is faster when many components appear at once: 2000 added in 18 - 26 ms, fable 39 - 46 ms.

## 4. Defects of both

Not caught by either test suite, so worth fixing in whichever version wins.

| #   | severity | defect                                                                                                                                                                                                                                     |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | high     | **AltGr on Windows** reports `ctrl` + `alt`. With `ctrl+alt+a` on the page, a Polish user typing `ą` in an input triggers the shortcut and the letter is lost. Fix: in editable elements ignore events with `getModifierState("AltGraph")` |
| 2   | medium   | Typing in an input of a **closed** shadow root is not recognised: plain `h` fires and the letter is lost. The page sees only the host, so there is no full fix: document it                                                                |
| 3   | medium   | `visibility: hidden` elements are triggered. PLAN.md 4.4 asks for `checkVisibility()` without options, but section 2 says "not visible is never triggered". Fix: `checkVisibility({ visibilityProperty: true })`                           |
| 4   | low      | SVG element with the attribute: `TypeError`, it has no `click()`. Fix: `dispatchEvent(new MouseEvent("click", ...))`, or reject it at registration                                                                                         |

4.1 was reproduced with a synthetic event, not on Windows with a Polish keyboard: confirm it there.

Similar to 4.1 on macOS: Option + letter types characters (`ą` is Option+A), so `alt+a` takes a letter away from
Polish users in inputs. PLAN.md 4.2 allows it on purpose. The decision deserves a second look.

## 5. Different decisions, not defects

| case               | fable                                                      | opus                                                            |
| ------------------ | ---------------------------------------------------------- | --------------------------------------------------------------- |
| `mod+ctrl+s`       | accepted: `ctrl+meta+s` on mac, only `ctrl+s` elsewhere    | throws on every platform                                        |
| type of `onDetect` | returns `unknown`: a typo is found when the key is pressed | returns `"click" \| "focus" \| null...`: a typo doesn't compile |

PLAN.md 2.4 forbids a repeated modifier. `mod+ctrl` is one only on Windows / Linux, so both readings are defensible.

## 6. Recommendation

Take opus as the base: it has none of the defects of section 1. Move into it fable's list of input types and
`shortcutWithMod()`. Then fix section 4 (AltGr first) and add the `toggle` listener on tracked roots.

If fable is the base: fix 1 - 4 of section 1 first, then the same list.

Tests missing in both: AltGr, modal inside of a shadow root, `inert` around a component, component inside of a modal.

## 7. What to bring from fable into opus

Only things fable does better, in the order of value. Lines refer to `keys/keys.ts` of this clone. Nothing of it is
done yet.

| #   | what                                                               | line      | gain for opus                                                                                      | how to adapt it                                                                                                                                                                          |
| --- | ------------------------------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | List of input types which take no text (`checkbox`, `radio`, ...)  | 435       | Fixes 2.3: plain shortcuts are not dead after a click on a checkbox                                | Take the list into `isEditable()`. Update PLAN.md 4.2. Mind that `space` and arrows operate these controls: a plain shortcut on them would now take the key away, so leave these ignored |
| 2   | Removals looked up in the removed nodes, not in the whole registry | 564, 572  | Fixes 2.2: cost depends on what was removed, not on how many elements are registered               | Collect from `removedNodes` and from tracked roots whose host is gone. Include roots given in `roots`: fable forgets them (defect 4 of section 1)                                        |
| 3   | `shortcutWithMod()` as a pure, exported function with unit tests   | 317       | The same logic in `demo/home.ts` (`toMod()`) has no unit tests                                     | Move `toMod()` into `keys.ts`, keep its refusal when both `ctrl` and `meta` are pressed: opus rejects `mod+ctrl`                                                                         |
| 4   | Every validation error lists the allowed symbols, `cause` is kept  | 281 - 284 | Friendlier message also for "two keys" or "no key", opus lists the symbols only for an unknown one | One place which adds the element, the value and the list, instead of the `where` text passed down                                                                                        |
| 5   | `SYMBOLS` exported                                                 | 147       | One source for documentation and tools built on the library                                        | Export the list, use it in the error message                                                                                                                                             |
| 6   | `detectPlatform()` works without `navigator`                       | 193       | No `ReferenceError` in a runtime without it (server rendering in old Node.js)                      | Add the guard, keep `userAgentData` first                                                                                                                                                |

Not worth taking:

- `roots` accepting an `Element`: the document and shadow roots cover every case known so far
- `onDetect` returning `unknown`: the closed type of opus finds typos at compile time
- `parseAttr()` resolving `mod` by itself: convenient, but opus can validate a value without knowing the platform
