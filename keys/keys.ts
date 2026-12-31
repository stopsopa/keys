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
 *        parseAttr, normaliseShortcut, eventToShortcut, pickTarget, formatShortcutValue, shortcutWithMod
 *   2. thin DOM glue calling them: activate(), formatShortcut() - covered by Playwright (e2e/)
 *
 * How activate() works:
 *   1. scans the document (and extra roots) for [data-keybinding], validates and registers every element
 *   2. one MutationObserver keeps the registry up to date (added / removed / moved nodes, changed attribute)
 *   3. one keydown listener on the document: event -> shortcut -> registered elements with it -> the one
 *      which should get the press (actionable, inside the topmost modal, registered last)
 *   4. onDetect() decides about the action (default "click"), the action is executed
 *
 * Shadow DOM: the observer of the document doesn't see inside of shadow roots, so by default the library
 * finds the open ones itself and tracks them like the document (autoBindShadowDom, default true).
 * Closed ones have to be handed over: activate({ roots }).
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
  /** normalised shortcuts, "mod" resolved for the platform */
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
  /** all shortcuts of the element, normalised */
  shortcuts: string[];
};

export type Options = {
  /** shortcut pressed and element found. Returns the action: "click" (default), "focus", not a string = nothing */
  onDetect?: (el: Element, prefix: string | null, attrValue: string, ctx: DetectContext) => unknown;
  /** element with data-keybinding appeared in the DOM (also found by the initial scan) */
  onCreated?: (el: Element, prefix: string | null, attrValue: string, ctx: TrackContext) => void;
  /** element with data-keybinding left the DOM (or lost the attribute) */
  onRemoved?: (el: Element, prefix: string | null, attrValue: string, ctx: TrackContext) => void;
  /** extra roots tracked next to the document: open shadow roots of web components (PLAN.md 4.3) */
  roots?: (ShadowRoot | Element)[];
  /**
   * Default true: open shadow roots are found and tracked by the library itself - the ones present at
   * activation and the ones of elements added later (nested ones too), no `roots` needed.
   * false: only the document and what is given in `roots` is tracked.
   * Can't see: closed shadow roots (hand them over in `roots`) and a shadow root attached to an element
   * which is already on the page and is not a custom element being defined (nothing reports that).
   */
  autoBindShadowDom?: boolean;
  /** what counts as an open modal, default DEFAULT_MODAL_SELECTOR */
  modalSelector?: string;
};

// ---------------------------------------------------------------------------------------------------------
// part 1: pure functions
// ---------------------------------------------------------------------------------------------------------

/** order of modifiers in a normalised shortcut */
const MODIFIERS = ["ctrl", "alt", "shift", "meta"];

/** event.code => symbol of the key. The closed list of PLAN.md 2.2 */
const CODES: Record<string, string> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
  Enter: "enter",
  Escape: "escape",
  Tab: "tab",
  Space: "space",
  Backspace: "backspace",
  Delete: "delete",
  Insert: "insert",
  Minus: "minus",
  Equal: "equal",
  Comma: "comma",
  Period: "period",
  Slash: "slash",
  Backslash: "backslash",
  Semicolon: "semicolon",
  Quote: "quote",
  Backquote: "backquote",
  BracketLeft: "bracketleft",
  BracketRight: "bracketright",
};

for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  CODES[`Key${letter.toUpperCase()}`] = letter;
}

for (let digit = 0; digit <= 9; digit += 1) {
  CODES[`Digit${digit}`] = String(digit);
}

for (let f = 1; f <= 12; f += 1) {
  CODES[`F${f}`] = `f${f}`;
}

const KEYS = new Set(Object.values(CODES));

/** all accepted symbols, in the order they are listed in error messages */
export const SYMBOLS: string[] = [...MODIFIERS, "mod", ...KEYS];

/** how keys which are not a single letter / digit are shown to humans */
const LABELS: Record<string, string> = {
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  enter: "Enter",
  escape: "Esc",
  tab: "Tab",
  space: "Space",
  backspace: "Backspace",
  delete: "Delete",
  insert: "Insert",
  minus: "-",
  equal: "=",
  comma: ",",
  period: ".",
  slash: "/",
  backslash: "\\",
  semicolon: ";",
  quote: "'",
  backquote: "`",
  bracketleft: "[",
  bracketright: "]",
};

const MODIFIER_LABELS: Record<Platform, Record<string, string>> = {
  mac: { ctrl: "⌃", alt: "⌥", shift: "⇧", meta: "⌘" },
  other: { ctrl: "Ctrl", alt: "Alt", shift: "Shift", meta: "Win" },
};

/** primary modifier of the platform, what "mod" stands for */
function primary(platform: Platform): string {
  return platform === "mac" ? "meta" : "ctrl";
}

/**
 * Platform of the browser (or of node). Touches navigator only when called, never at import.
 */
export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") {
    return "other";
  }

  const text = `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`;

  return /mac|darwin|iphone|ipad/i.test(text) ? "mac" : "other";
}

/**
 * One shortcut ("Shift + mod+S") to its normalised form ("shift+meta+s" on mac, "ctrl+shift+s" elsewhere):
 * lower case, no whitespace, modifiers in fixed order, "mod" resolved for the platform.
 * Throws on anything which is not zero or more modifiers + exactly one key (PLAN.md 2.4).
 */
export function normaliseShortcut(text: string, platform: Platform): string {
  const symbols = text.split("+").map((symbol) => symbol.trim().toLowerCase());

  if (text.trim() === "") {
    throw new Error("empty shortcut");
  }

  const modifiers = new Set<string>();

  const seen = new Set<string>();

  let key: string | null = null;

  for (const symbol of symbols) {
    if (symbol === "") {
      throw new Error(`empty symbol in shortcut "${text.trim()}"`);
    }

    if (symbol === "mod" || MODIFIERS.includes(symbol)) {
      if (seen.has(symbol)) {
        throw new Error(`repeated modifier "${symbol}" in shortcut "${text.trim()}"`);
      }

      seen.add(symbol);

      modifiers.add(symbol === "mod" ? primary(platform) : symbol);
    } else if (KEYS.has(symbol)) {
      if (key !== null) {
        throw new Error(`two keys ("${key}" and "${symbol}") in shortcut "${text.trim()}"`);
      }

      key = symbol;
    } else {
      throw new Error(`unknown symbol "${symbol}"`);
    }
  }

  if (key === null) {
    throw new Error(`shortcut "${text.trim()}" has no key, only modifiers`);
  }

  return [...MODIFIERS.filter((modifier) => modifiers.has(modifier)), key].join("+");
}

/**
 * Value of data-keybinding ("[<prefix>::]<shortcut>[|<shortcut>...]") to prefix + normalised shortcuts.
 * Throws on invalid value: the message names the problem, the whole value and (when given) the element.
 *
 * @param where description of the element for the error message, like `<button id="save">`
 */
export function parseAttr(value: string, platform: Platform = detectPlatform(), where: string = ""): ParsedAttr {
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
      const shortcut = normaliseShortcut(part, platform);

      if (!shortcuts.includes(shortcut)) {
        shortcuts.push(shortcut);
      }
    } catch (e) {
      const on = where === "" ? "" : ` on ${where}`;

      throw new Error(`keys: ${(e as Error).message} in ${ATTRIBUTE}="${value}"${on}. Allowed: ${SYMBOLS.join(", ")}`, {
        cause: e,
      });
    }
  }

  return { prefix, shortcuts };
}

/**
 * Keyboard event to normalised shortcut, matched by physical position of the key (event.code).
 * null when the key is not one of the accepted ones (modifier pressed alone, media keys...).
 */
export function eventToShortcut(event: KeyEventLike): string | null {
  const key = CODES[event.code];

  if (key === undefined) {
    return null;
  }

  const pressed: Record<string, boolean> = {
    ctrl: event.ctrlKey,
    alt: event.altKey,
    shift: event.shiftKey,
    meta: event.metaKey,
  };

  return [...MODIFIERS.filter((modifier) => pressed[modifier]), key].join("+");
}

/**
 * Normalised shortcut with the primary modifier of the platform written as "mod": "shift+meta+s" on mac
 * and "ctrl+shift+s" elsewhere both give "mod+shift+s". Shortcut without that modifier is returned as it is.
 * Used by the generator on the homepage.
 */
export function shortcutWithMod(shortcut: string, platform: Platform): string {
  const symbols = shortcut.split("+");

  if (symbols.includes(primary(platform))) {
    return ["mod", ...symbols.filter((symbol) => symbol !== primary(platform))].join("+");
  }

  return shortcut;
}

export type PickDeps<T> = {
  /** PLAN.md 4.4 */
  isActionable: (el: T) => boolean;
  /** open modals in the order of opening, the topmost one is the last */
  modals: T[];
  /** is el inside of the modal */
  contains: (modal: T, el: T) => boolean;
};

/**
 * Who gets the press (PLAN.md 4.1).
 *
 * @param candidates registered elements with the pressed shortcut, in the order of registration
 * @returns target: the element to trigger or null, candidates: what was left after the filters (a tie when > 1)
 */
export function pickTarget<T>(candidates: T[], deps: PickDeps<T>): { target: T | null; candidates: T[] } {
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

/**
 * Value of data-keybinding to text for humans in the convention of the platform:
 * "save::mod+s|alt+5" => "⌘ S / ⌥ 5" on mac, "Ctrl+S / Alt+5" elsewhere. Prefix is not included.
 * Throws on invalid value like parseAttr().
 */
export function formatShortcutValue(value: string, platform: Platform): string {
  const { shortcuts } = parseAttr(value, platform);

  return shortcuts
    .map((shortcut) => {
      const labels = shortcut.split("+").map((symbol) => {
        return MODIFIER_LABELS[platform][symbol] ?? LABELS[symbol] ?? symbol.toUpperCase();
      });

      return labels.join(platform === "mac" ? " " : "+");
    })
    .join(" / ");
}

// ---------------------------------------------------------------------------------------------------------
// part 2: DOM glue
// ---------------------------------------------------------------------------------------------------------

type Entry = ParsedAttr & {
  attrValue: string;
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

  parseAttr(value, detectPlatform(), describe(element)); // for the error message with the element

  return formatShortcutValue(value, detectPlatform());
}

/**
 * Can the element be triggered right now (PLAN.md 4.4). Checked at keydown, not at registration.
 */
export function isActionable(el: Element): boolean {
  if (el.matches(":disabled")) {
    return false;
  }

  if (el.getAttribute("aria-disabled") === "true") {
    return false;
  }

  if (el.closest("[inert]") !== null) {
    return false;
  }

  return el.checkVisibility();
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

/** what the observer watches in every root */
const OBSERVE: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: [ATTRIBUTE],
};

/** the node (when it is an element) and all elements under it, shadow roots not entered */
function elementsOf(node: ParentNode): Element[] {
  const inside = Array.from(node.querySelectorAll("*"));

  return node instanceof Element ? [node, ...inside] : inside;
}

/** open shadow roots of the node and of everything under it, nested ones included */
function findShadowRoots(node: ParentNode): ShadowRoot[] {
  const found: ShadowRoot[] = [];

  for (const el of elementsOf(node)) {
    if (el.shadowRoot) {
      found.push(el.shadowRoot, ...findShadowRoots(el.shadowRoot));
    }
  }

  return found;
}

let active = false;

/**
 * Starts the library: scan, observer, global listeners. Returns deactivate() which stops everything.
 * Throws when called again without deactivate() and when an element present on the page has invalid
 * data-keybinding (nothing is started then).
 */
export function activate(options: Options = {}): () => void {
  if (active) {
    throw new Error("keys: activate() called while already active, call the returned deactivate() first");
  }

  const platform = detectPlatform();

  const modalSelector = options.modalSelector ?? DEFAULT_MODAL_SELECTOR;

  const roots: (Document | ShadowRoot | Element)[] = [document, ...(options.roots ?? [])];

  /** on unless switched off explicitly */
  const autoBind = options.autoBindShadowDom !== false;

  /** autoBindShadowDom: shadow roots found by the library itself, they come and go with their hosts */
  const autoRoots = new Set<ShadowRoot>();

  /** autoBindShadowDom: names of custom elements seen on the page before their definition */
  const awaited = new Set<string>();

  /** what is on the page right now, in the order of registration. The single source of truth for keydown */
  const registry = new Map<Element, Entry>();

  /** open modals in the order of opening, fed by toggle events */
  let modals: Element[] = [];

  function isTracked(el: Element): boolean {
    const top = el.getRootNode();

    return roots.some((root) => root === top || (root instanceof Element && root.contains(el)));
  }

  function parse(el: Element, attrValue: string): Entry {
    return { ...parseAttr(attrValue, platform, describe(el)), attrValue };
  }

  function register(el: Element, entry: Entry) {
    registry.set(el, entry);

    options.onCreated?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  function unregister(el: Element, entry: Entry) {
    registry.delete(el);

    options.onRemoved?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  /** brings one element of the registry in line with the DOM. Moved element: nothing changed, no events */
  function reconcile(el: Element) {
    const entry = registry.get(el);

    const attrValue = isTracked(el) ? el.getAttribute(ATTRIBUTE) : null;

    if (entry !== undefined && entry.attrValue === attrValue) {
      return;
    }

    if (entry !== undefined) {
      unregister(el, entry);
    }

    if (attrValue !== null) {
      register(el, parse(el, attrValue));
    }
  }

  function onMutations(records: MutationRecord[]) {
    // all mutations of one batch together: element removed and added back (moved) shows up once
    const touched = new Set<Element>();

    function collect(node: Node) {
      if (node instanceof Element) {
        if (node.hasAttribute(ATTRIBUTE)) {
          touched.add(node);
        }

        // only the top node of a subtree is reported, also for an already detached one
        for (const el of node.querySelectorAll(`[${ATTRIBUTE}]`)) {
          touched.add(el);
        }
      }
    }

    for (const record of records) {
      if (record.type === "attributes") {
        touched.add(record.target as Element);
      } else {
        record.removedNodes.forEach(collect);

        record.addedNodes.forEach(collect);
      }
    }

    if (autoBind) {
      // host gone: its shadow root is not tracked any more, elements inside get onRemoved
      for (const root of autoRoots) {
        if (!root.host.isConnected) {
          autoRoots.delete(root);

          roots.splice(roots.indexOf(root), 1);

          root.querySelectorAll(`[${ATTRIBUTE}]`).forEach((el) => touched.add(el));
        }
      }

      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element && node.isConnected) {
            bindShadowRoots(node).forEach((el) => touched.add(el));
          }
        });
      }
    }

    reconcileAll(touched);
  }

  /**
   * autoBindShadowDom: starts to track open shadow roots under the node which are not tracked yet.
   *
   * @returns elements with data-keybinding found inside of them, to be registered by the caller
   */
  function bindShadowRoots(node: ParentNode): Element[] {
    const found: Element[] = [];

    const scanned: ParentNode[] = [node];

    for (const root of findShadowRoots(node)) {
      scanned.push(root);

      if (!roots.includes(root)) {
        roots.push(root);

        autoRoots.add(root);

        observer.observe(root, OBSERVE);

        found.push(...root.querySelectorAll(`[${ATTRIBUTE}]`));
      }
    }

    // custom element not defined yet has no shadow root, and nothing reports when it gets one:
    // wait for the definition of its name, then look again
    for (const place of scanned) {
      for (const el of elementsOf(place)) {
        if (el.localName.includes("-") && !customElements.get(el.localName) && !awaited.has(el.localName)) {
          awaited.add(el.localName);

          customElements.whenDefined(el.localName).then(() => {
            if (!stopped) {
              reconcileAll(new Set(roots.flatMap((root) => bindShadowRoots(root))));
            }
          });
        }
      }
    }

    return found;
  }

  function reconcileAll(touched: Set<Element>) {
    const errors: unknown[] = [];

    for (const el of touched) {
      try {
        reconcile(el);
      } catch (e) {
        errors.push(e);
      }
    }

    for (const e of errors) {
      // invalid value on an element created later: nothing can catch it here, make it loud in the console
      queueMicrotask(() => {
        throw e;
      });
    }
  }

  function openModals(): Element[] {
    const open = new Set<Element>();

    for (const root of roots) {
      for (const modal of root.querySelectorAll(modalSelector)) {
        open.add(modal);
      }
    }

    // order of opening from the toggle events, modals not seen there (opened before activate()) go first
    modals = modals.filter((modal) => open.has(modal));

    return [...[...open].filter((modal) => !modals.includes(modal)), ...modals];
  }

  function onToggle(event: Event) {
    const target = event.target;

    if (target instanceof Element && "newState" in event) {
      modals = modals.filter((modal) => modal !== target);

      if (event.newState === "open") {
        modals.push(target);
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
      contains: (modal, el) => modal.contains(el),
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

    if (action === "click") {
      (target as HTMLElement).click();
    } else {
      (target as HTMLElement).focus();
    }
  }

  // 0. autoBindShadowDom: open shadow roots present right now join the roots
  if (autoBind) {
    for (const root of [...roots]) {
      for (const shadow of findShadowRoots(root)) {
        if (!roots.includes(shadow)) {
          roots.push(shadow);

          autoRoots.add(shadow);
        }
      }
    }
  }

  // 1. validate everything first: when it throws nothing was started
  const found: [Element, Entry][] = [];

  for (const root of roots) {
    for (const el of root.querySelectorAll(`[${ATTRIBUTE}]`)) {
      found.push([el, parse(el, el.getAttribute(ATTRIBUTE) as string)]);
    }
  }

  // 2. observer and global listeners
  const observer = new MutationObserver(onMutations);

  for (const root of roots) {
    observer.observe(root, OBSERVE);
  }

  document.addEventListener("keydown", onKeydown);

  document.addEventListener("toggle", onToggle, true);

  active = true;

  let stopped = false;

  if (autoBind) {
    // nothing new to bind here (step 0 did it): this starts waiting for custom elements not defined yet
    bindShadowRoots(document);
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

    autoRoots.clear();

    modals = [];

    active = false;
  }

  // 3. the initial scan reports every element (a throwing onCreated must not leave the library half started)
  try {
    for (const [el, entry] of found) {
      if (!registry.has(el)) {
        register(el, entry);
      }
    }
  } catch (e) {
    deactivate();

    throw e;
  }

  return deactivate;
}
