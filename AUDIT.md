# AUDIT - two implementations of `keys/keys.ts`

Comparison of the library built from the same [PLAN.md](PLAN.md) by two models, each in its own clone:

| name in this document | model    | file                                               | lines |
| --------------------- | -------- | -------------------------------------------------- | ----- |
| **Opus**              | Opus 5.6 | `keys/keys.ts` of this repository                  | 800   |
| **Fable**             | Fable    | `keys/keys.ts` of the clone `STOPSOPA__keys/fable` | 831   |

Written by Fable, so one of the two files is the author's own: its defects are listed with the same weight
as the other one's.

**How it was done:** both files read in full, line by line, and compared against PLAN.md. Nothing was
executed for this audit: every finding below comes from reading the code and from the DOM specification,
none was reproduced in a browser. Each finding says what to do to see it. Scope is `keys.ts` only - demos,
tests and tooling of the two clones were not compared.

Line numbers: state of both files on 2026-12-31.

## 1. Verdict

Both files implement the plan: same public API, same format of the attribute, same pure / glue split, same
`autoBindShadowDom` (default `true`). The pure parts are nearly equivalent. **The DOM glue of Opus is the
more robust one**, and the difference is concentrated in one area: everything that happens across a shadow
root boundary and everything that happens when a callback misbehaves.

- Fable has **3 real defects** Opus does not have (F1, F2, F3), all in shadow DOM handling, all reachable
  with the default options. Plus 6 smaller ones.
- Opus has **no defect of that class**. Its weak points are 1 behaviour which is questionable (O1), 1
  scaling cost (O2) and small things.
- 5 gaps are shared by both (section 5).

If one file is to be kept: **Opus**, with 3 things taken from Fable (section 6).

## 2. Summary table

Severity: **high** = wrong behaviour with default options in a plausible page, **medium** = wrong behaviour
in a less common setup or missing event, **low** = edge case, noise or cost.

| id  | where | severity | what                                                                                                   |
| --- | ----- | -------- | ------------------------------------------------------------------------------------------------------ |
| F1  | Fable | high     | open modal blocks shortcuts of elements which sit in a shadow root inside of that modal                |
| F2  | Fable | medium   | `[inert]` outside of a shadow root doesn't block the element inside of it                              |
| F3  | Fable | medium   | host of a root given in `roots` removed: no `onRemoved`, elements stay in the registry                 |
| F4  | Fable | medium   | two modals: one opened a moment ago is treated as the oldest, the lower one gets the press             |
| F5  | Fable | low      | `customElements.whenDefined()` rejection not handled: unhandled rejection in the console               |
| F6  | Fable | low      | `mod+ctrl+s` accepted: means two different shortcuts depending on the platform                         |
| F7  | Fable | low      | callbacks keep firing after `deactivate()` called from inside of a callback                            |
| F8  | Fable | low      | initial scan: registry incomplete while `onCreated` runs, element removed there stays registered       |
| F9  | Fable | low      | list of roots is an array: linear search per element, quadratic with many shadow roots                 |
| F10 | Fable | low      | `eventToShortcut()` looks the code up in a plain object: `code: "toString"` gives garbage              |
| O1  | Opus  | medium   | every `<input>` counts as typing: plain shortcuts dead with focus on a checkbox / radio / button input |
| O2  | Opus  | low      | any removed node (also a text node) = scan of the whole registry                                       |
| O3  | Opus  | low      | `alt+` reported as `unknown symbol ""`                                                                 |
| O4  | Opus  | low      | `detectPlatform()` throws without `navigator`                                                          |
| S1  | both  | medium   | SVG element with `data-keybinding`: `click is not a function` on keydown                               |
| S2  | both  | medium   | `visibility: hidden` / `opacity: 0` element is still triggered                                         |
| S3  | both  | low      | all open shadow roots of the page are observed, also the ones of unrelated components                  |
| S4  | both  | low      | keydown listener in the bubble phase: `stopPropagation()` of a component kills the shortcut            |
| S5  | both  | low      | DOM glue has no unit tests, only Playwright                                                            |

## 3. Findings in Fable

### F1 - modal filter doesn't cross the shadow boundary (high)

`fable/keys/keys.ts:713`:

```ts
contains: (modal, el) => modal.contains(el),
```

`Node.contains()` stops at a shadow root. An element which lives in the shadow root of a component placed
inside of the modal is "not inside", so rule 4.1 of the plan (modal open → only elements inside of the
topmost one) throws it away. Since `autoBindShadowDom` is on by default such elements **are** registered,
and they are dead exactly while their modal is open.

Opus walks up through hosts (`containsComposed`, `keys/keys.ts:370`), which is correct.

To see it: `<popover-modal>` with a `<demo-card>` inside, open the modal, press the shortcut of the button
in the shadow root of the card. Opus clicks, Fable does nothing.

### F2 - `[inert]` is searched only inside of the element's own tree (medium)

`fable/keys/keys.ts:420`: `el.closest("[inert]")`. `closest()` also stops at the shadow root, and
`checkVisibility()` (the last check) doesn't know about `inert`. A component placed inside of an `[inert]`
container: the button in its shadow root is triggered although the whole area is inert.

Opus: `closestComposed(el, "[inert]")` (`keys/keys.ts:351`, used at `391`).

### F3 - root given in `roots`: removal of its host is not noticed (medium)

Two things add up:

1. removed nodes are collected with `querySelectorAll` on the removed subtree (`fable/keys/keys.ts:547`),
   which doesn't enter shadow roots. Roots found by `autoBindShadowDom` are covered separately
   (`572`, check of `root.host.isConnected`), roots handed over in `options.roots` are not in that set.
2. `isTracked()` (`502`) compares `el.getRootNode()` with the list of roots and never checks
   `isConnected`. For an element in a shadow root whose host was removed, `getRootNode()` is still that
   shadow root, so it would count as tracked even if it was looked at.

Result: host removed → no `onRemoved`, elements stay in the registry until `deactivate()`. They are not
triggered (not visible), so the damage is the missing event and the leak, not a wrong click.

Opus: `isTracked()` requires `el.isConnected` (`keys/keys.ts:442`), and after any removal the whole
registry is checked (`623`). Host coming back is handled too (`connectedRoots`, `581`).

To see it: `activate({ autoBindShadowDom: false, roots: [card.shadowRoot] })`, then `card.remove()`.

### F4 - a modal the toggle event has not reported yet is put under the others (medium)

`fable/keys/keys.ts:665`: open modals not known from `toggle` events "go first" = are treated as the oldest.
The `toggle` event is asynchronous, so a modal opened in the same task as the keydown, or one inside of a
shadow root (`toggle` is not composed, the capture listener on the document never sees it), is not on the
stack. With two modals open the press then goes to the lower one.

Opus assumes the opposite (`keys/keys.ts:661`: not on the stack yet = opened a moment ago = on top) and
seeds the stack at activation (`774`). That is the right default.

### F5 - rejected `whenDefined()` (low)

`fable/keys/keys.ts:625`: `customElements.whenDefined(name).then(...)` without a rejection handler. The
promise is rejected for names which contain a hyphen but can never be a custom element (`font-face`,
`annotation-xml` and the other reserved names). A page with such an element (inline SVG font, MathML) gets
an unhandled rejection. Opus passes an empty handler with a comment (`keys/keys.ts:506`).

### F6 - `mod` together with `ctrl` or `meta` (low)

Fable resolves `mod` first and collapses duplicates: `mod+ctrl+s` is `ctrl+s` on Windows and
`ctrl+meta+s` on macOS - one attribute, two different shortcuts. Fable's own unit test fixes this
behaviour. Opus rejects the combination on every platform with a message which explains why
(`keys/keys.ts:207`). Opus is right: the point of the validation is that a value valid on the developer's
machine is valid everywhere.

### F7 - `deactivate()` called from a callback (low)

`reconcileAll()` (`fable/keys/keys.ts:637`) doesn't look at `stopped`. A callback which calls
`deactivate()` in the middle of a batch: the rest of the batch still fires `onCreated` / `onRemoved` and
writes into the registry of the stopped instance. Opus checks `stopped` before every guarded step
(`keys/keys.ts:612`).

Related: in Fable `reconcile()` runs `onRemoved` and `onCreated` of a changed attribute in one `try`. When
`onRemoved` throws, the new value is not registered and the element silently loses its shortcut. Opus
guards the two steps separately (`638`, `642`).

### F8 - initial scan registers one by one (low)

`fable/keys/keys.ts:819`: every element is registered and its `onCreated` called before the next one is
registered, while the observer already runs. An `onCreated` which removes an element further down the list:
the observer finds it not registered and does nothing, then the loop registers the detached element anyway.
Opus fills the whole registry first, then calls the callbacks (`keys/keys.ts:785`).

### F9 - roots kept in an array (low)

`roots.includes()` / `roots.some()` on every `isTracked()` and for every shadow root found. With the
default `autoBindShadowDom` every open shadow root of the page is on that list, so a page with hundreds of
components pays hundreds of comparisons per touched element, and `findShadowRoots()` + `includes()` at
activation is quadratic. `bindShadowRoots()` also walks `querySelectorAll("*")` of the added subtree two to
three times, and after a late definition rescans every root. Opus uses a `Set` and one pass
(`keys/keys.ts:425`, `450`).

### F10 - plain object as lookup table (low)

`CODES[event.code]` in the exported pure function `eventToShortcut()`. A real keyboard event never has
`code: "toString"`, a hand made object given to the function can: the result is a string built from a
function. Opus uses a `Map`, with a comment saying exactly this (`keys/keys.ts:135`).

## 4. Findings in Opus

### O1 - every `<input>` is "typing" (medium)

`keys/keys.ts:400`: `target.matches("input, textarea, select")`. Follows the plan literally (4.2 says
`<input>`), but a checkbox, radio, range, colour picker or `<input type="button">` takes no text. With focus
on one of them shortcuts without `ctrl` / `meta` / `alt` (`h`, `space`, `shift+a`) are ignored: on a form
page the plain shortcut works or not depending on where the user clicked last.

Fable excludes the non text types (`fable/keys/keys.ts:433`). This is a deviation from the letter of the
plan, so it is a decision for the human: either copy the list or write into the plan that it is intended.

### O2 - removal = full scan of the registry (low)

`keys/keys.ts:576` sets `anyRemoved` for any removed node, also a text node (`el.textContent = "..."`
removes one). Each such batch walks the whole registry and calls `getRootNode()` on every element (`623`).
Correct and simple, and it is what makes F3 impossible here - but the cost grows with the number of
shortcuts on the page, not with the size of the change. A page with 1000 registered elements and a text
updated 60 times a second does 60 000 checks a second for nothing.

Cheap fix which keeps the correctness: set `anyRemoved` only when a removed node is an `Element`.

### O3 - message for an empty symbol (low)

`alt+` or `a++b`: `unknown symbol "" in ...`, followed by the whole list of allowed symbols. Fable says
`empty symbol in shortcut "alt+"` (`fable/keys/keys.ts:221`).

### O4 - `detectPlatform()` needs `navigator` (low)

`keys/keys.ts:329` destructures `navigator` without a check, so `formatShortcut()` and `activate()` throw a
`ReferenceError` where it doesn't exist. Both are DOM functions, so this matters only for a mistaken call
on the server - but then the error says nothing about the cause. Fable returns `"other"`
(`fable/keys/keys.ts:193`). Also: Opus prefers `navigator.userAgentData.platform`, Fable reads
`navigator.platform` + the user agent; both give `mac` on macOS and iPad.

## 5. Shared gaps

Present in both files, neither is better here.

- **S1 - SVG elements.** Any element may carry `data-keybinding`. Both cast the target to `HTMLElement`
  and call `.click()`, which `SVGElement` doesn't have: `TypeError` from the keydown listener. Either
  dispatch a `MouseEvent("click")` when there is no `click()`, or reject such elements at registration
  with a clear message.
- **S2 - what "visible" means.** `el.checkVisibility()` without options checks `display` and
  `content-visibility` only. An element hidden with `visibility: hidden` or `opacity: 0` is still
  triggered. `checkVisibility({ visibilityProperty: true })` covers the first; the plan (4.4) lists only
  `display: none`, so this needs a decision.
- **S3 - cost of the default.** With `autoBindShadowDom: true` one observer watches every open shadow root
  of the page, including the internals of components which have nothing to do with shortcuts. The callback
  runs for all their DOM changes. Worth a line in the documentation next to the option.
- **S4 - bubble phase.** A component which calls `stopPropagation()` on `keydown` hides the press from the
  library. Capture phase would fix it, at the price of acting before the component does.
- **S5 - tests.** Observer, modal filter and shadow DOM handling are covered only end to end. F1 - F4 are
  the kind of defect a unit test of the glue (or a Playwright case per finding) would have caught.

Not counted as defects, both documented by both files: closed shadow roots and `attachShadow()` on an
element which is already on the page can't be detected.

## 6. Design differences which are not defects

| topic                        | Opus                                                          | Fable                                                              | comment                                                                                              |
| ---------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `parseAttr` signature        | `parseAttr(value, on)`, `mod` left unresolved                 | `parseAttr(value, platform, where)`, `mod` resolved at parsing     | Opus matches PLAN.md 6.1 and keeps parsing independent of the platform. Fable deviates from the plan |
| removal detection            | registry compared with the DOM after any removal              | only what the mutation records name                                | Opus trades cost (O2) for correctness, Fable the other way round (F3)                                |
| errors in observer callbacks | `reportError()`, each step guarded                            | collected, rethrown in a microtask                                 | same effect in the console, Opus is finer grained (F7)                                               |
| failed activation            | one `try` around the whole start, `deactivate()` on any error | validation before anything is started, `try` only around callbacks | Opus also cleans up when `observe()` itself throws (bad value in `roots`)                            |
| types of elements            | `HTMLElement` in callbacks                                    | `Element` in callbacks                                             | Fable is honest about what can arrive, Opus is more convenient to use. See S1                        |
| `roots`                      | `ShadowRoot[]`                                                | `(ShadowRoot \| Element)[]`                                        | plan says shadow roots; Fable's extra is not documented anywhere                                     |
| `pickTarget` generics        | separate types for element and modal                          | one type                                                           | cosmetic                                                                                             |
| extra exports                | `MODAL_SELECTOR`, `detectPlatform`                            | also `isActionable`, `SYMBOLS`, `shortcutWithMod`                  | `shortcutWithMod` is used by Fable's generator and unit tested                                       |
| error `cause`                | no                                                            | original error attached as `cause`                                 | cosmetic                                                                                             |

## 7. Recommendation

Keep Opus's `keys.ts` as the base. Take from Fable:

1. the list of input types which are not typing (O1) - after deciding that it is wanted
2. the message for an empty symbol (O3)
3. the guard for a missing `navigator` (O4)

Then in the kept file:

4. O2: count a removal only when an `Element` was removed
5. S1 and S2: decide and implement
6. add one Playwright case per finding F1 - F4, so the behaviour Opus already has is pinned down: button in
   a shadow root inside of an open modal, inside of `[inert]`, in a manual root whose host is removed, and
   two stacked modals with the press right after opening the second one

If instead Fable's file is kept, F1, F2, F3 and F4 have to be fixed first: with shadow roots tracked by
default they are reachable without any special option.

## 8. What Opus did better and should be brought into Fable's implementation

The other direction of section 7: Fable's file stays, these are the things worth porting from Opus. Ordered
by what they fix, the most important first. Line numbers: Opus `keys/keys.ts` → place in
`fable/keys/keys.ts`.

### 8.1 Must have: correctness across the shadow boundary

Since `autoBindShadowDom` is on by default, elements in shadow roots are ordinary citizens of the
registry. Opus treats them so everywhere, Fable only at registration.

| #   | what Opus does                                                                                          | Opus  | where in Fable                           | fixes |
| --- | ------------------------------------------------------------------------------------------------------- | ----- | ---------------------------------------- | ----- |
| 1   | `containsComposed(container, el)`: like `contains()`, but walks up through hosts of shadow roots        | `370` | `contains:` given to `pickTarget`, `713` | F1    |
| 2   | `closestComposed(el, selector)`: like `closest()`, continues from the host                              | `351` | `isActionable()`, `420`                  | F2    |
| 3   | `isTracked()` requires `el.isConnected`                                                                 | `442` | `isTracked()`, `502`                     | F3    |
| 4   | after a removal the registry is compared with the DOM, not only the nodes named by the mutation records | `623` | `onMutations()`, `543`                   | F3    |
| 5   | `connectedRoots`: a manual root whose host comes back is scanned again                                  | `581` | `onMutations()`                          | F3    |

Both helpers (1, 2) are a few lines and have no dependencies: copy them as they are.

For 4 don't copy the cost (O2): scan the registry only when a removed node is an `Element`. Fable's
`collect()` on removed nodes can then go, one mechanism instead of two (records for the light DOM +
`autoRoots` for shadow roots) - also less code.

### 8.2 Must have: order of modals

| #   | what Opus does                                                                                      | Opus  | where in Fable        | fixes |
| --- | --------------------------------------------------------------------------------------------------- | ----- | --------------------- | ----- |
| 6   | open modal which is not on the stack yet goes **on top** (toggle is asynchronous: it is the newest) | `661` | `openModals()`, `665` | F4    |
| 7   | stack seeded at activation with the modals already open                                             | `774` | start of `activate()` | F4    |
| 8   | `onToggle` puts on the stack only elements matching `modalSelector`                                 | `670` | `onToggle()`, `671`   | -     |

8 is not a defect in Fable (non modals are filtered out later), but Fable's stack collects every tooltip
and `<details>` which was toggled until the next keydown.

### 8.3 Should have: robustness when a callback or a page misbehaves

| #   | what Opus does                                                                                  | Opus        | where in Fable                  | fixes |
| --- | ----------------------------------------------------------------------------------------------- | ----------- | ------------------------------- | ----- |
| 9   | every step of a batch guarded on its own, `onRemoved` and `onCreated` of one element separately | `611`-`648` | `reconcile()`, `reconcileAll()` | F7    |
| 10  | the guard checks `stopped`: nothing fires after `deactivate()` called from a callback           | `612`       | `reconcileAll()`, `637`         | F7    |
| 11  | initial scan: whole registry filled first, callbacks after                                      | `785`       | step 3 of `activate()`, `819`   | F8    |
| 12  | one `try` around the whole start, `deactivate()` on any error (also a bad value in `roots`)     | `754`-`797` | steps 0 - 3 of `activate()`     | -     |
| 13  | rejection of `customElements.whenDefined()` handled (reserved names like `font-face`)           | `506`       | `bindShadowRoots()`, `625`      | F5    |
| 14  | `reportError()` instead of rethrowing in a microtask                                            | `619`       | `reconcileAll()`, `650`         | -     |

14 is the same result with the standard function made for it, and the error keeps its original stack.

### 8.4 Should have: validation and pure functions

| #   | what Opus does                                                                             | Opus         | where in Fable               | fixes |
| --- | ------------------------------------------------------------------------------------------ | ------------ | ---------------------------- | ----- |
| 15  | `mod` together with `ctrl` or `meta` rejected on every platform, message says why          | `207`        | `normaliseShortcut()`, `225` | F6    |
| 16  | `parseAttr(value, on)` independent of the platform, `mod` resolved later by `resolveMod()` | `223`, `239` | `parseAttr()`, `257`         | -     |
| 17  | lookup tables are `Map`s (`KEYS`, `CODES`), with the reason in a comment                   | `135`        | `CODES`, used in `295`       | F10   |

15 changes behaviour: Fable's unit test "mod is meta on mac and ctrl elsewhere" asserts that
`mod+ctrl+s` is accepted and has to be turned around.

16 is the signature PLAN.md 6.1 asks for. It also removes Fable's double parsing in `formatShortcut()`
(`403`-`405`) and lets one parsed value be formatted for any platform. It touches the callers: the
generator of the homepage, `formatShortcutValue()` and the unit tests of `parseAttr`.

### 8.5 Nice to have: cost

| #   | what Opus does                                                                               | Opus  | where in Fable                            | fixes |
| --- | -------------------------------------------------------------------------------------------- | ----- | ----------------------------------------- | ----- |
| 18  | tracked roots in a `Set`                                                                     | `425` | `roots` array, `485`                      | F9    |
| 19  | `discover()`: one walk of the added subtree finds shadow roots and undefined custom elements | `450` | `findShadowRoots()` + `bindShadowRoots()` | F9    |
| 20  | after a late definition only elements of that name are looked at (`querySelectorAll(name)`)  | `496` | callback of `whenDefined`, `627`          | F9    |
| 21  | undefined custom elements found with `:not(:defined)`                                        | `472` | `customElements.get()`, `622`             | -     |

### 8.6 What to keep from Fable while porting

Porting must not lose these, Opus doesn't have them:

- input types which are not typing in `isEditable()` (O1)
- message `empty symbol in shortcut "alt+"` (O3)
- `detectPlatform()` working without `navigator` (O4)
- `shortcutWithMod()` and its unit tests, used by the generator
- callbacks typed with `Element`, not `HTMLElement` (S1: an SVG element can arrive)

### 8.7 Suggested order of work

1. tests first: one Playwright case per F1 - F4 (list in section 7, point 6), all four red in Fable today
2. 8.1 and 8.2 - they turn the four cases green
3. 8.3
4. 8.4, together with the changed unit tests
5. 8.5 last: no change of behaviour, only cost
