/**
 * keys - keyboard shortcuts declared in the DOM.
 *
 * An element says which shortcut triggers it: <button data-keybinding="save::mod+s|alt+5">.
 * After activate() the library tracks such elements (MutationObserver) and on keydown "clicks" the one
 * which should get the press. Importing this file does nothing by itself.
 *
 * Design, format of the attribute, API and all decisions: PLAN.md
 *
 * The file has two parts (PLAN.md 6.1):
 *   1. pure functions: no DOM, exported, covered by unit tests in node (tests/keys.test.ts)
 *        parseAttr, normaliseShortcut, resolveMod, eventToShortcut, pickTarget, formatShortcutValue,
 *        shortcutWithMod
 *   2. thin DOM glue calling them: activate(), formatShortcut(), isActionable() - covered by Playwright
 *      (e2e/glue.e2e.ts for the library alone, the other specs through the demos)
 *
 * How activate() works:
 *   1. scans the document (and shadow roots) for [data-keybinding], validates and registers every element
 *   2. one MutationObserver keeps the registry up to date (added / removed / moved nodes, changed attribute)
 *   3. one keydown listener on the document: event -> shortcut -> registered elements with it -> the one
 *      which should get the press (actionable, inside the topmost modal, registered last)
 *   4. onDetect() decides about the action (default "click"), the action is executed
 *
 * Shadow DOM: the observer of the document doesn't see inside of shadow roots, so by default the library
 * finds the open ones itself and tracks them like the document (autoBindShadowDom, default true).
 * Closed ones have to be handed over: activate({ roots }). An element in a shadow root is a full member
 * everywhere: "inside of the modal" and "inside of [inert]" are checked through the hosts (composed tree).
 *
 * No listener is ever bound to a tracked element: everything is global and removed by deactivate().
 *
 *   import { activate, formatShortcut } from "./keys.js";
 *
 *   const deactivate = activate();           every detected shortcut clicks its element
 *   formatShortcut(button);                  "⌘ S" on macOS, "Ctrl+S" on Windows / Linux
 *   deactivate();
 */

/** name of the attribute by which elements declare their shortcut */
export const ATTRIBUTE = "data-keybinding";

/** selector of an open modal: with one open only elements inside the topmost one get the press (PLAN.md 4.1) */
export const DEFAULT_MODAL_SELECTOR = "dialog:modal, popover-modal:popover-open";

export type Platform = "mac" | "other";

export type Action = "click" | "focus";

export type ParsedAttr = {
  /** text before the first "::", trimmed. null when the attribute has no "::" */
  prefix: string | null;
  /** normalised shortcuts, "mod" NOT resolved yet: that depends on the platform, see resolveMod() */
  shortcuts: string[];
};

/** the part of KeyboardEvent the library reads: plain object is enough (unit tests, generator) */
export type KeyEventLike = {
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
};

export type DetectContext = {
  event: KeyboardEvent;
  /** the shortcut which matched, normalised */
  shortcut: string;
  /** all elements left after the modal filter, the last one is `el` */
  candidates: Element[];
};

export type TrackContext = {
  /** all shortcuts of the element, normalised, "mod" resolved for this platform */
  shortcuts: string[];
};

export type Options = {
  /** shortcut pressed and element found. Returns the action: "click" (default), "focus", not a string = nothing */
  onDetect?: (el: Element, prefix: string | null, attrValue: string, ctx: DetectContext) => unknown;
  /** element with data-keybinding appeared in the DOM (also found by the initial scan) */
  onCreated?: (el: Element, prefix: string | null, attrValue: string, ctx: TrackContext) => void;
  /** element with data-keybinding left the DOM (or lost the attribute) */
  onRemoved?: (el: Element, prefix: string | null, attrValue: string, ctx: TrackContext) => void;
  /**
   * Shadow roots tracked next to the document (PLAN.md 4.3): the ones autoBindShadowDom can't find
   * (closed), or the only ones tracked when it is switched off.
   */
  roots?: ShadowRoot[];
  /**
   * Default true: open shadow roots are found and tracked by the library itself - the ones present at
   * activation, the ones of elements added later (nested ones too) and of custom elements defined later,
   * no `roots` needed. false: only the document and what is given in `roots` is tracked.
   * Can't see: closed shadow roots (hand them over in `roots`) and a shadow root attached to an element
   * which is already on the page and is not a custom element being defined (nothing reports that).
   * Cost: every open shadow root of the page is observed, also of components without any shortcut.
   */
  autoBindShadowDom?: boolean;
  /** what counts as an open modal, default DEFAULT_MODAL_SELECTOR */
  modalSelector?: string;
};

// ---------------------------------------------------------------------------------------------------------
// part 1: pure functions
// ---------------------------------------------------------------------------------------------------------

/** order of modifiers in a normalised shortcut. "mod" is there only until resolveMod() */
const MODIFIERS = ["mod", "ctrl", "alt", "shift", "meta"];

/** symbol of the key => event.code: physical position of the key. The closed list of PLAN.md 2.2 */
const KEY_TO_CODE: [string, string][] = [
  ["up", "ArrowUp"],
  ["down", "ArrowDown"],
  ["left", "ArrowLeft"],
  ["right", "ArrowRight"],
  ["home", "Home"],
  ["end", "End"],
  ["pageup", "PageUp"],
  ["pagedown", "PageDown"],
  ["enter", "Enter"],
  ["escape", "Escape"],
  ["tab", "Tab"],
  ["space", "Space"],
  ["backspace", "Backspace"],
  ["delete", "Delete"],
  ["insert", "Insert"],
  ["minus", "Minus"],
  ["equal", "Equal"],
  ["comma", "Comma"],
  ["period", "Period"],
  ["slash", "Slash"],
  ["backslash", "Backslash"],
  ["semicolon", "Semicolon"],
  ["quote", "Quote"],
  ["backquote", "Backquote"],
  ["bracketleft", "BracketLeft"],
  ["bracketright", "BracketRight"],
];

for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  KEY_TO_CODE.push([letter, `Key${letter.toUpperCase()}`]);
}

for (let digit = 0; digit <= 9; digit += 1) {
  KEY_TO_CODE.push([String(digit), `Digit${digit}`]);
}

for (let f = 1; f <= 12; f += 1) {
  KEY_TO_CODE.push([`f${f}`, `F${f}`]);
}

// Set and Map, not plain objects: names like "constructor" or "toString" must not be found
const KEYS = new Set(KEY_TO_CODE.map(([key]) => key));

const CODES = new Map(KEY_TO_CODE.map(([key, code]) => [code, key]));

/** all accepted symbols, in the order they are listed in error messages */
export const SYMBOLS: string[] = ["ctrl", "alt", "shift", "meta", "mod", ...KEYS];

/** how keys which are not a single letter / digit are shown to humans */
const LABELS = new Map([
  ["up", "↑"],
  ["down", "↓"],
  ["left", "←"],
  ["right", "→"],
  ["home", "Home"],
  ["end", "End"],
  ["pageup", "PageUp"],
  ["pagedown", "PageDown"],
  ["enter", "Enter"],
  ["escape", "Esc"],
  ["tab", "Tab"],
  ["space", "Space"],
  ["backspace", "Backspace"],
  ["delete", "Delete"],
  ["insert", "Insert"],
  ["minus", "-"],
  ["equal", "="],
  ["comma", ","],
  ["period", "."],
  ["slash", "/"],
  ["backslash", "\\"],
  ["semicolon", ";"],
  ["quote", "'"],
  ["backquote", "`"],
  ["bracketleft", "["],
  ["bracketright", "]"],
]);

const MODIFIER_LABELS: Record<Platform, Map<string, string>> = {
  mac: new Map([
    ["ctrl", "⌃"],
    ["alt", "⌥"],
    ["shift", "⇧"],
    ["meta", "⌘"],
  ]),
  other: new Map([
    ["ctrl", "Ctrl"],
    ["alt", "Alt"],
    ["shift", "Shift"],
    ["meta", "Win"],
  ]),
};

/** primary modifier of the platform, what "mod" stands for */
function primary(platform: Platform): string {
  return platform === "mac" ? "meta" : "ctrl";
}

/**
 * Platform of the browser (or of node). Touches navigator only when called, never at import, and works
 * also where there is no navigator.
 */
export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") {
    return "other";
  }

  const text = `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`;

  return /mac|darwin|iphone|ipad|ipod/i.test(text) ? "mac" : "other";
}

/**
 * One shortcut ("Shift + MOD+s") to its normalised form with "mod" kept ("mod+shift+s"): lower case, no
 * whitespace, modifiers in fixed order. Independent of the platform.
 * Throws an Error with a bare message (no "keys:" prefix, no context): callers add what was being parsed.
 */
function parseShortcut(text: string): string {
  if (text.trim() === "") {
    throw new Error("empty shortcut");
  }

  const modifiers = new Set<string>();

  let key: string | null = null;

  for (const part of text.split("+")) {
    const symbol = part.trim().toLowerCase();

    if (symbol === "") {
      throw new Error(`empty symbol in shortcut "${text.trim()}"`);
    }

    if (MODIFIERS.includes(symbol)) {
      if (modifiers.has(symbol)) {
        throw new Error(`repeated modifier "${symbol}" in shortcut "${text.trim()}"`);
      }

      modifiers.add(symbol);
    } else if (KEYS.has(symbol)) {
      if (key !== null) {
        throw new Error(`two keys ("${key}" and "${symbol}") in shortcut "${text.trim()}"`);
      }

      key = symbol;
    } else {
      throw new Error(`unknown symbol "${symbol}"`);
    }
  }

  // "mod" is one of these two, depending on the platform. Rejected everywhere: otherwise the value would be
  // one shortcut on the machine of the developer and another one (or a repeated modifier) on the other platform
  for (const other of ["ctrl", "meta"]) {
    if (modifiers.has("mod") && modifiers.has(other)) {
      throw new Error(
        `"mod" together with "${other}" in shortcut "${text.trim()}" ("mod" already means "${other}" on some platforms)`,
      );
    }
  }

  if (key === null) {
    throw new Error(`shortcut "${text.trim()}" has no key, only modifiers`);
  }

  return [...MODIFIERS.filter((modifier) => modifiers.has(modifier)), key].join("+");
}

/**
 * Normalised shortcut with "mod" to the normalised shortcut of the platform:
 * "mod+shift+s" => "shift+meta+s" on mac, "ctrl+shift+s" elsewhere. Without "mod": returned as it is.
 */
export function resolveMod(shortcut: string, platform: Platform): string {
  const symbols = shortcut.split("+");

  const key = symbols.pop() as string;

  const modifiers = symbols.map((symbol) => (symbol === "mod" ? primary(platform) : symbol));

  return [...MODIFIERS.filter((modifier) => modifiers.includes(modifier)), key].join("+");
}

/**
 * One shortcut ("Shift + mod+S") to its normalised form on the platform ("shift+meta+s" on mac,
 * "ctrl+shift+s" elsewhere): lower case, no whitespace, modifiers in fixed order, "mod" resolved.
 * Throws on anything which is not zero or more modifiers + exactly one key (PLAN.md 2.4).
 */
export function normaliseShortcut(text: string, platform: Platform): string {
  try {
    return resolveMod(parseShortcut(text), platform);
  } catch (e) {
    throw new Error(`keys: ${(e as Error).message}`, { cause: e });
  }
}

/**
 * Value of data-keybinding ("[<prefix>::]<shortcut>[|<shortcut>...]") to prefix + normalised shortcuts.
 * Independent of the platform: "mod" stays "mod" (resolveMod() turns it into the real modifier).
 * Throws on invalid value: the message names the problem, the whole value and (when given) the element.
 *
 * @param where description of the element for the error message, like `<button id="save">`
 */
export function parseAttr(value: string, where: string = ""): ParsedAttr {
  const separator = value.indexOf("::");

  let prefix: string | null = null;

  let rest = value;

  if (separator >= 0) {
    prefix = value.slice(0, separator).trim();

    rest = value.slice(separator + 2);
  }

  const shortcuts: string[] = [];

  for (const part of rest.split("|")) {
    try {
      const shortcut = parseShortcut(part);

      if (!shortcuts.includes(shortcut)) {
        shortcuts.push(shortcut);
      }
    } catch (e) {
      const message = (e as Error).message;

      const on = where === "" ? "" : ` on ${where}`;

      const allowed = message.startsWith("unknown symbol") ? `. Allowed: ${SYMBOLS.join(", ")}` : "";

      throw new Error(`keys: ${message} in ${ATTRIBUTE}="${value}"${on}${allowed}`, { cause: e });
    }
  }

  return { prefix, shortcuts };
}

/** shortcuts of a parsed attribute on the platform: "mod" resolved, the same shortcut only once */
function resolveAll(shortcuts: string[], platform: Platform): string[] {
  return [...new Set(shortcuts.map((shortcut) => resolveMod(shortcut, platform)))];
}

/**
 * Keyboard event to normalised shortcut, matched by physical position of the key (event.code).
 * null when the key is not one of the accepted ones (modifier pressed alone, media keys...).
 */
export function eventToShortcut(event: KeyEventLike): string | null {
  const key = CODES.get(event.code);

  if (key === undefined) {
    return null;
  }

  const pressed = new Map([
    ["ctrl", event.ctrlKey],
    ["alt", event.altKey],
    ["shift", event.shiftKey],
    ["meta", event.metaKey],
  ]);

  return [...MODIFIERS.filter((modifier) => pressed.get(modifier) === true), key].join("+");
}

/**
 * Normalised shortcut with the primary modifier of the platform written as "mod": "shift+meta+s" on mac
 * and "ctrl+shift+s" elsewhere both give "mod+shift+s". Returned as it is when it doesn't have that
 * modifier, and when it has both ctrl and meta: "mod" next to one of them is not a valid shortcut.
 * Used by the generator on the homepage.
 */
export function shortcutWithMod(shortcut: string, platform: Platform): string {
  const symbols = shortcut.split("+");

  if (symbols.includes(primary(platform)) && !(symbols.includes("ctrl") && symbols.includes("meta"))) {
    return ["mod", ...symbols.filter((symbol) => symbol !== primary(platform))].join("+");
  }

  return shortcut;
}

export type PickDeps<E, M> = {
  /** PLAN.md 4.4 */
  isActionable: (el: E) => boolean;
  /** open modals in the order of opening, the topmost one is the last */
  modals: M[];
  /** is el inside of the modal */
  contains: (modal: M, el: E) => boolean;
};

/**
 * Who gets the press (PLAN.md 4.1).
 *
 * @param candidates registered elements with the pressed shortcut, in the order of registration
 * @returns target: the element to trigger or null, candidates: what was left after the filters (a tie when > 1)
 */
export function pickTarget<E, M>(candidates: E[], deps: PickDeps<E, M>): { target: E | null; candidates: E[] } {
  let left = candidates.filter((el) => deps.isActionable(el));

  if (deps.modals.length > 0) {
    const top = deps.modals[deps.modals.length - 1];

    left = left.filter((el) => deps.contains(top, el));
  }

  if (left.length > 0) {
    return { target: left[left.length - 1], candidates: left };
  }

  return { target: null, candidates: left };
}

/** parsed attribute to text for humans */
function formatParsed(parsed: ParsedAttr, platform: Platform): string {
  return resolveAll(parsed.shortcuts, platform)
    .map((shortcut) => {
      const labels = shortcut.split("+").map((symbol) => {
        return MODIFIER_LABELS[platform].get(symbol) ?? LABELS.get(symbol) ?? symbol.toUpperCase();
      });

      return labels.join(platform === "mac" ? " " : "+");
    })
    .join(" | ");
}

/**
 * Value of data-keybinding to text for humans in the convention of the platform:
 * "save::mod+s|alt+5" => "⌘ S | ⌥ 5" on mac, "Ctrl+S | Alt+5" elsewhere (alternatives joined with " | "). Prefix is not included.
 * Throws on invalid value like parseAttr().
 */
export function formatShortcutValue(value: string, platform: Platform): string {
  return formatParsed(parseAttr(value), platform);
}

// ---------------------------------------------------------------------------------------------------------
// part 2: DOM glue
// ---------------------------------------------------------------------------------------------------------

type Entry = {
  prefix: string | null;
  attrValue: string;
  /** normalised, "mod" resolved for this platform: compared with the pressed shortcut */
  shortcuts: string[];
};

/** `<button id="save">`: for error messages */
function describe(el: Element): string {
  const id = el.id === "" ? "" : ` id="${el.id}"`;

  return `<${el.tagName.toLowerCase()}${id}>`;
}

/**
 * Text of the shortcut of the element for humans ("⌘ S" on macOS, "Ctrl+S" on Windows / Linux), to be
 * shown in a tooltip or a label. null when the element has no data-keybinding. Works without activate().
 */
export function formatShortcut(element: Element): string | null {
  const value = element.getAttribute(ATTRIBUTE);

  if (value === null) {
    return null;
  }

  return formatParsed(parseAttr(value, describe(element)), detectPlatform());
}

/**
 * The closest element matching the selector, the element itself included - like el.closest(), but it
 * doesn't stop at a shadow root: from there it continues with the host (composed tree).
 */
function closestComposed(el: Element, selector: string): Element | null {
  let current: Element | null = el;

  while (current) {
    const found: Element | null = current.closest(selector);

    if (found) {
      return found;
    }

    const root = current.getRootNode();

    current = root instanceof ShadowRoot ? root.host : null;
  }

  return null;
}

/**
 * Like container.contains(el), but an element in a shadow root is inside of everything its host is
 * inside of (composed tree).
 */
function containsComposed(container: Element, el: Element): boolean {
  let current: Element | null = el;

  while (current) {
    if (container.contains(current)) {
      return true;
    }

    const root = current.getRootNode();

    current = root instanceof ShadowRoot ? root.host : null;
  }

  return false;
}

/**
 * Can the element be triggered right now (PLAN.md 4.4). Checked at keydown, not at registration.
 * Not visible = display: none on it or on an ancestor (also outside of its shadow root), closed <details>,
 * closed dialog / popover, content-visibility: hidden, visibility: hidden.
 */
export function isActionable(el: Element): boolean {
  if (el.matches(":disabled")) {
    return false;
  }

  if (el.getAttribute("aria-disabled") === "true") {
    return false;
  }

  if (closestComposed(el, "[inert]") !== null) {
    return false;
  }

  return el.checkVisibility({ visibilityProperty: true });
}

/** is the user typing: shortcuts without ctrl / meta / alt are ignored there (PLAN.md 4.2) */
function isEditable(target: EventTarget | undefined): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target instanceof HTMLInputElement) {
    // these don't take text: a key pressed there is not typing
    return !["button", "submit", "reset", "checkbox", "radio", "range", "color", "file", "image"].includes(target.type);
  }

  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable;
}

/** executes the action on the element. Any element can carry data-keybinding, also one without click() (svg) */
function execute(el: Element, action: Action) {
  if (action === "focus") {
    (el as HTMLElement | SVGElement).focus();
  } else if (el instanceof HTMLElement) {
    el.click();
  } else {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window }));
  }
}

/** an error nothing can catch (thrown from the observer): loud in the console, the rest of the work goes on */
function report(error: unknown) {
  if (typeof reportError === "function") {
    reportError(error);
  } else {
    queueMicrotask(() => {
      throw error;
    });
  }
}

/** what the observer watches in every root */
const OBSERVE: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: [ATTRIBUTE],
};

let active = false;

/** is the library running: activate() was called and its deactivate() not yet */
export function isActive(): boolean {
  return active;
}

/**
 * Starts the library: scan, observer, global listeners. Returns deactivate() which stops everything.
 * Called again without deactivate(): nothing is started, the call is ignored with a console.log and the
 * returned function does nothing (isActive() tells before calling). Throws when the start fails: an element present on the page
 * has invalid data-keybinding, onCreated of the initial scan throws, a value in `roots` is not a shadow
 * root. After such a throw nothing is left running.
 */
export function activate(options: Options = {}): () => void {
  if (active) {
    // not an error: the page keeps working with the first activation. Only said out loud, because the
    // options of this call (callbacks, roots) are not used
    console.log(
      "keys: activate() called while already active: this call is ignored together with its options, the first activation keeps working. To start again call the deactivate() returned by the first one",
    );

    // deactivate() of an ignored call: does nothing, it must not stop the activation of somebody else
    return function () {};
  }

  const platform = detectPlatform();

  const modalSelector = options.modalSelector ?? DEFAULT_MODAL_SELECTOR;

  /** on unless switched off explicitly */
  const autoBind = options.autoBindShadowDom !== false;

  /** roots handed over in options: tracked for the whole life of this activation, connected or not */
  const manualRoots = options.roots ?? [];

  /** document, manualRoots and, with autoBindShadowDom, the shadow roots found on the page */
  const trackedRoots = new Set<Document | ShadowRoot>([document, ...manualRoots]);

  /** autoBindShadowDom: shadow roots found by the library itself, they come and go with their hosts */
  const autoRoots = new Set<ShadowRoot>();

  /** manualRoots which were a part of the page after the last batch: to notice a host which came back */
  let connectedManualRoots = new Set<ShadowRoot>();

  /** autoBindShadowDom: names of custom elements seen on the page before their definition */
  const awaited = new Set<string>();

  /** what is on the page right now, in the order of registration. The single source of truth for keydown */
  const registry = new Map<Element, Entry>();

  /** open modals in the order of opening, the topmost one is the last */
  let modalStack: Element[] = [];

  let stopped = false;

  const observer = new MutationObserver(onMutations);

  /** part of the page (also through hosts of shadow roots) and in one of the roots the library watches */
  function isTracked(el: Element): boolean {
    return el.isConnected && trackedRoots.has(el.getRootNode() as Document | ShadowRoot);
  }

  function parse(el: Element, attrValue: string): Entry {
    const { prefix, shortcuts } = parseAttr(attrValue, describe(el));

    return { prefix, attrValue, shortcuts: resolveAll(shortcuts, platform) };
  }

  function register(el: Element, entry: Entry) {
    registry.set(el, entry);

    options.onCreated?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  function unregister(el: Element, entry: Entry) {
    registry.delete(el);

    options.onRemoved?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  /**
   * One step of a batch. A broken element (invalid value) or a throwing callback must not stop the rest:
   * the error is reported, the next step runs. After deactivate() (also called from a callback in the
   * middle of the batch) nothing runs any more.
   */
  function guarded(run: () => void) {
    if (stopped) {
      return;
    }

    try {
      run();
    } catch (e) {
      report(e);
    }
  }

  /** elements with data-keybinding in the node: the node itself and everything under it, shadow roots not entered */
  function addAll(touched: Set<Element>, node: Node) {
    if (node instanceof Element && node.hasAttribute(ATTRIBUTE)) {
      touched.add(node);
    }

    if (node instanceof Element || node instanceof Document || node instanceof DocumentFragment) {
      // only the top node of an added subtree is reported by the observer
      for (const el of node.querySelectorAll(`[${ATTRIBUTE}]`)) {
        touched.add(el);
      }
    }
  }

  /**
   * autoBindShadowDom: starts to track all open shadow roots in the node (the node itself and everything
   * under it, nested ones too) which are not tracked yet. One walk: custom elements which are not defined
   * yet are noticed on the way.
   *
   * @returns the newly tracked roots, their elements are to be registered by the caller
   */
  function discover(node: Node): ShadowRoot[] {
    if (!autoBind || !(node instanceof Element || node instanceof Document || node instanceof DocumentFragment)) {
      return [];
    }

    const found: ShadowRoot[] = [];

    const elements = Array.from(node.querySelectorAll("*"));

    if (node instanceof Element) {
      elements.unshift(node);
    }

    for (const el of elements) {
      const root = el.isConnected ? el.shadowRoot : null;

      if (root) {
        if (!trackedRoots.has(root)) {
          trackedRoots.add(root);

          autoRoots.add(root);

          observer.observe(root, OBSERVE);

          found.push(root, ...discover(root));
        }
      } else if (el.isConnected && el.localName.includes("-") && !customElements.get(el.localName)) {
        awaitDefinition(el.localName);
      }
    }

    return found;
  }

  /**
   * A custom element which is on the page before its class is defined has no shadow root, and nothing in
   * the DOM changes when it gets one: wait for the definition of its name, then look at those elements again.
   */
  function awaitDefinition(name: string) {
    if (awaited.has(name)) {
      return;
    }

    awaited.add(name);

    customElements.whenDefined(name).then(
      () => {
        if (stopped) {
          return;
        }

        const touched = new Set<Element>();

        for (const root of [...trackedRoots]) {
          for (const el of root.querySelectorAll(CSS.escape(name))) {
            for (const found of discover(el)) {
              addAll(touched, found);
            }
          }
        }

        reconcile(touched, false);
      },
      // rejected for names which can never be a custom element (font-face, annotation-xml...): nothing to wait for
      () => {},
    );
  }

  /**
   * All mutations of one batch together: the final state of the DOM is compared with the registry, so an
   * element which was only moved (removed + added) gives no events.
   */
  function onMutations(records: MutationRecord[]) {
    const touched = new Set<Element>();

    let elementRemoved = false;

    for (const record of records) {
      if (record.type === "attributes") {
        touched.add(record.target as Element);
      }

      for (const node of record.addedNodes) {
        addAll(touched, node);

        for (const root of discover(node)) {
          addAll(touched, root);
        }
      }

      for (const node of record.removedNodes) {
        // text nodes come and go all the time (el.textContent = "..."), only an element can take tracked ones away
        if (node instanceof Element) {
          elementRemoved = true;
        }
      }
    }

    // a root from options whose host came back: querySelectorAll of the added subtree didn't enter it
    // (and el.shadowRoot of a closed one is null), so it is scanned here
    const connectedNow = new Set(manualRoots.filter((root) => root.isConnected));

    for (const root of connectedNow) {
      if (!connectedManualRoots.has(root)) {
        addAll(touched, root);

        for (const found of discover(root)) {
          addAll(touched, found);
        }
      }
    }

    connectedManualRoots = connectedNow;

    reconcile(touched, elementRemoved);
  }

  /**
   * Brings the registry in line with the DOM.
   *
   * @param touched elements which might be new or have a changed attribute
   * @param elementRemoved something left the page: every registered element is checked, because the
   *   removed subtree can't be searched for the ones which sat in shadow roots inside of it
   */
  function reconcile(touched: Set<Element>, elementRemoved: boolean) {
    if (elementRemoved) {
      // found by discover() and gone with its host: forgotten, so it is found again when the host comes back
      for (const root of autoRoots) {
        if (!root.isConnected) {
          autoRoots.delete(root);

          trackedRoots.delete(root);
        }
      }

      for (const [el, entry] of [...registry]) {
        if (!isTracked(el)) {
          guarded(() => unregister(el, entry));
        }
      }
    }

    for (const el of touched) {
      const before = registry.get(el);

      const attrValue = isTracked(el) ? el.getAttribute(ATTRIBUTE) : null;

      if (before?.attrValue === attrValue || (before === undefined && attrValue === null)) {
        // nothing changed (moved element), or not ours
        continue;
      }

      // two steps guarded separately: a throwing onRemoved must not cost the element its new shortcut
      if (before) {
        guarded(() => unregister(el, before));
      }

      if (attrValue !== null) {
        guarded(() => register(el, parse(el, attrValue)));
      }
    }
  }

  /**
   * Open modals, the topmost one last. The order of opening comes from "toggle" events; that event is
   * asynchronous and doesn't leave shadow roots, so an open modal which is not on the stack yet was opened
   * a moment ago (or somewhere the event can't be heard): it goes on top.
   */
  function openModals(): Element[] {
    const open = new Set<Element>();

    for (const root of trackedRoots) {
      for (const modal of root.querySelectorAll(modalSelector)) {
        open.add(modal);
      }
    }

    // Set.delete() returns true for the ones which are open: they stay, in their order, and leave the set
    modalStack = [...modalStack.filter((modal) => open.delete(modal)), ...open];

    return modalStack;
  }

  function onToggle(event: Event) {
    const target = event.target;

    if (target instanceof Element && "newState" in event) {
      modalStack = modalStack.filter((modal) => modal !== target);

      if (event.newState === "open" && target.matches(modalSelector)) {
        modalStack.push(target);
      }
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.repeat || event.isComposing) {
      return;
    }

    const shortcut = eventToShortcut(event);

    if (shortcut === null) {
      return;
    }

    if (!event.ctrlKey && !event.metaKey && !event.altKey && isEditable(event.composedPath()[0])) {
      return;
    }

    const registered: Element[] = [];

    for (const [el, entry] of registry) {
      if (entry.shortcuts.includes(shortcut)) {
        registered.push(el);
      }
    }

    if (registered.length === 0) {
      return;
    }

    const { target, candidates } = pickTarget(registered, {
      isActionable,
      modals: openModals(),
      contains: containsComposed,
    });

    if (target === null) {
      return;
    }

    if (candidates.length > 1) {
      console.warn(
        `keys: ${candidates.length} elements with shortcut "${shortcut}", the one registered last wins`,
        candidates,
      );
    }

    const entry = registry.get(target) as Entry;

    let action: unknown = "click";

    if (options.onDetect) {
      action = options.onDetect(target, entry.prefix, entry.attrValue, { event, shortcut, candidates });
    }

    if (typeof action !== "string") {
      return;
    }

    if (action !== "click" && action !== "focus") {
      throw new Error(`keys: onDetect returned unknown action "${action}", allowed: "click", "focus" or not a string`);
    }

    event.preventDefault();

    execute(target, action);
  }

  function deactivate() {
    // called again (React cleanup, stale reference): must not switch off a later activate()
    if (stopped) {
      return;
    }

    stopped = true;

    observer.disconnect();

    document.removeEventListener("keydown", onKeydown);

    document.removeEventListener("toggle", onToggle, true);

    registry.clear();

    trackedRoots.clear();

    autoRoots.clear();

    modalStack = [];

    active = false;
  }

  active = true;

  // one try around the whole start: whatever fails, nothing is left running
  try {
    // 1. autoBindShadowDom: open shadow roots present right now join the tracked ones
    for (const root of [...trackedRoots]) {
      discover(root);
    }

    // 2. everything validated before anything is registered and before the first callback
    const found: [Element, Entry][] = [];

    for (const root of trackedRoots) {
      for (const el of root.querySelectorAll(`[${ATTRIBUTE}]`)) {
        if (isTracked(el)) {
          found.push([el, parse(el, el.getAttribute(ATTRIBUTE) as string)]);
        }
      }
    }

    connectedManualRoots = new Set(manualRoots.filter((root) => root.isConnected));

    // 3. modals open already: on the stack in the order of the document, later ones go on top
    openModals();

    // 4. observer and global listeners
    for (const root of trackedRoots) {
      observer.observe(root, OBSERVE);
    }

    document.addEventListener("keydown", onKeydown);

    // toggle doesn't bubble: capture
    document.addEventListener("toggle", onToggle, true);

    // 5. the whole registry first, callbacks after: a callback may change the DOM, and the observer has to
    //    compare that change with a complete registry
    for (const [el, entry] of found) {
      registry.set(el, entry);
    }

    for (const [el, entry] of found) {
      if (stopped) {
        break;
      }

      if (registry.get(el) === entry) {
        if (isTracked(el)) {
          options.onCreated?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
        } else {
          // taken away by onCreated of an earlier element, before its own turn: it was never announced
          registry.delete(el);
        }
      }
    }
  } catch (e) {
    deactivate();

    throw e;
  }

  return deactivate;
}
