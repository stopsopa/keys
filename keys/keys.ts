/**
 * keys - keyboard shortcuts declared in the DOM.
 *
 * An element says which shortcut triggers it: <button data-keybinding="save::mod+s|alt+5">.
 * After activate() the library tracks such elements (MutationObserver) and on keydown "clicks" the one
 * which should get the press. Importing this file does nothing by itself.
 *
 *   import { activate } from "./keys.js";
 *
 *   const deactivate = activate();   // every detected shortcut clicks its element
 *   deactivate();                    // stops everything
 *
 * Two parts:
 *   1. pure functions, no DOM: parseAttr, normaliseShortcut, eventToShortcut, pickTarget, formatShortcutValue
 *      (unit tests: tests/keys.test.ts)
 *   2. thin DOM glue calling them: activate, formatShortcut (e2e tests: e2e/)
 *
 * No listener is ever bound to a tracked element. The only listeners are global, on the document.
 *
 * Design, format of the attribute, API and all decisions: PLAN.md
 */

/** name of the attribute by which elements declare their shortcut */
export const ATTRIBUTE = "data-keybinding";

/** elements which count as an open modal (PLAN.md 4.1) */
export const MODAL_SELECTOR = "dialog:modal, popover-modal:popover-open";

export type Platform = "mac" | "other";

export type ParsedAttr = {
  /** text before the first "::", trimmed. null when there is no "::" */
  prefix: string | null;
  /** normalised, "mod" not resolved yet: that depends on the platform */
  shortcuts: string[];
};

export type KeyEvent = {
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
  /** all elements left after the modal filter, in order of registration */
  candidates: HTMLElement[];
};

export type ElementContext = {
  /** all shortcuts of the element, normalised */
  shortcuts: string[];
};

export type Action = "click" | "focus";

export type ActivateOptions = {
  /** shortcut pressed and element found. Returned string = action to execute, anything else = do nothing */
  onDetect?: (
    el: HTMLElement,
    prefix: string | null,
    attrValue: string,
    ctx: DetectContext,
  ) => Action | null | undefined | void;
  /** element with data-keybinding appeared in the DOM */
  onCreated?: (el: HTMLElement, prefix: string | null, attrValue: string, ctx: ElementContext) => void;
  /** element with data-keybinding left the DOM */
  onRemoved?: (el: HTMLElement, prefix: string | null, attrValue: string, ctx: ElementContext) => void;
  /** shadow roots which autoBindShadowDom can't find, or the only ones to track when it is off */
  roots?: ShadowRoot[];
  /**
   * Finds open shadow roots by itself: existing ones, added later, nested, of components defined later.
   * Not found: closed roots, and attachShadow() called on an element which is already on the page (the browser
   * reports it in no way) - use roots for them. Default true. false: only the document and roots are tracked,
   * nothing searches through added parts of the page.
   */
  autoBindShadowDom?: boolean;
  /** what counts as an open modal */
  modalSelector?: string;
};

// ---------------------------------------------------------------------------------------------------------
// pure functions
// ---------------------------------------------------------------------------------------------------------

// this order is the normalised order
const MODIFIERS = ["mod", "ctrl", "alt", "shift", "meta"];

/** symbol of the key -> event.code (physical position, independent of the keyboard layout) */
const KEY_TO_CODE: Record<string, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  enter: "Enter",
  escape: "Escape",
  tab: "Tab",
  space: "Space",
  backspace: "Backspace",
  delete: "Delete",
  insert: "Insert",
  minus: "Minus",
  equal: "Equal",
  comma: "Comma",
  period: "Period",
  slash: "Slash",
  backslash: "Backslash",
  semicolon: "Semicolon",
  quote: "Quote",
  backquote: "Backquote",
  bracketleft: "BracketLeft",
  bracketright: "BracketRight",
};

for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  KEY_TO_CODE[letter] = `Key${letter.toUpperCase()}`;
}

for (let i = 0; i <= 9; i += 1) {
  KEY_TO_CODE[String(i)] = `Digit${i}`;
}

for (let i = 1; i <= 12; i += 1) {
  KEY_TO_CODE[`f${i}`] = `F${i}`;
}

// Map, not an object: names like "constructor" must not be found
const KEYS = new Map(Object.entries(KEY_TO_CODE));

const CODES = new Map(Object.entries(KEY_TO_CODE).map(([key, code]) => [code, key]));

/** texts for humans, keys missing here are shown in upper case */
const LABELS: Record<string, string> = {
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  home: "Home",
  end: "End",
  pageup: "Page Up",
  pagedown: "Page Down",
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

/** "Shift + MOD+s" -> "mod+shift+s". where: end of the error message, says what was being parsed */
function parseShortcut(text: string, where: string): string {
  const symbols = text.split("+").map((symbol) => symbol.trim().toLowerCase());

  const modifiers = new Set<string>();

  let key: string | null = null;

  if (text.trim() === "") {
    throw new Error(`keys: empty shortcut ${where}`);
  }

  for (const symbol of symbols) {
    if (MODIFIERS.includes(symbol)) {
      if (modifiers.has(symbol)) {
        throw new Error(`keys: repeated modifier "${symbol}" ${where}`);
      }

      modifiers.add(symbol);
    } else if (KEYS.has(symbol)) {
      if (key !== null) {
        throw new Error(`keys: two keys "${key}" and "${symbol}" in one shortcut ${where}`);
      }

      key = symbol;
    } else {
      throw new Error(
        `keys: unknown symbol "${symbol}" ${where}. Allowed: ctrl, alt, shift, meta, mod, ${[...KEYS.keys()].join(", ")}`,
      );
    }
  }

  // mod is one of these two, depending on the platform. Rejected everywhere: otherwise the shortcut would
  // work on the machine of the developer and throw on the other platform
  for (const other of ["ctrl", "meta"]) {
    if (modifiers.has("mod") && modifiers.has(other)) {
      throw new Error(`keys: repeated modifier, "mod" already means "${other}" on some platforms ${where}`);
    }
  }

  if (key === null) {
    throw new Error(`keys: shortcut "${text.trim()}" has no key, only modifiers ${where}`);
  }

  return [...MODIFIERS.filter((modifier) => modifiers.has(modifier)), key].join("+");
}

/** normalised shortcut with "mod" -> normalised shortcut of the platform */
function resolveMod(shortcut: string, platform: Platform): string {
  const symbols = shortcut.split("+");

  const primary = platform === "mac" ? "meta" : "ctrl";

  const resolved = symbols.map((symbol) => (symbol === "mod" ? primary : symbol));

  const key = resolved.pop();

  return [...MODIFIERS.filter((modifier) => resolved.includes(modifier)), key].join("+");
}

/**
 * Value of the attribute -> prefix and shortcuts. Throws when it is not valid (PLAN.md 2.4).
 * on: description of the element for the error message, for example <button id="save">
 */
export function parseAttr(value: string, on = ""): ParsedAttr {
  const where = `in ${ATTRIBUTE}="${value}"${on === "" ? "" : ` on ${on}`}`;

  const separator = value.indexOf("::");

  const prefix = separator === -1 ? null : value.slice(0, separator).trim();

  const rest = separator === -1 ? value : value.slice(separator + 2);

  const shortcuts = rest.split("|").map((text) => parseShortcut(text, where));

  return { prefix, shortcuts: [...new Set(shortcuts)] };
}

/** case, order of modifiers, whitespace, "mod" resolved for the platform */
export function normaliseShortcut(text: string, platform: Platform): string {
  return resolveMod(parseShortcut(text, `in "${text}"`), platform);
}

/** Pressed keys -> normalised shortcut. null: only modifiers, or a key which is not on the list of symbols */
export function eventToShortcut(event: KeyEvent): string | null {
  const key = CODES.get(event.code);

  if (key === undefined) {
    return null;
  }

  const modifiers: string[] = [];

  if (event.ctrlKey) {
    modifiers.push("ctrl");
  }

  if (event.altKey) {
    modifiers.push("alt");
  }

  if (event.shiftKey) {
    modifiers.push("shift");
  }

  if (event.metaKey) {
    modifiers.push("meta");
  }

  return [...modifiers, key].join("+");
}

/**
 * Which of the elements with the pressed shortcut gets the press (PLAN.md 4.1).
 * candidates: in order of registration. modals: open ones, the topmost is the last.
 * Returned candidates = everything left after the filters, target = the last of them.
 */
export function pickTarget<E, M>(
  candidates: E[],
  deps: { isActionable: (el: E) => boolean; modals: M[]; isInside: (el: E, modal: M) => boolean },
): { target: E | null; candidates: E[] } {
  let left = candidates.filter((el) => deps.isActionable(el));

  if (deps.modals.length > 0) {
    const topmost = deps.modals[deps.modals.length - 1];

    left = left.filter((el) => deps.isInside(el, topmost));
  }

  return { target: left.length > 0 ? left[left.length - 1] : null, candidates: left };
}

/** Value of the attribute -> text for humans: "⌘ S" on macOS, "Ctrl+S" elsewhere. Alternatives joined with "/" */
export function formatShortcutValue(value: string, platform: Platform): string {
  return formatParsed(parseAttr(value), platform);
}

function formatParsed({ shortcuts }: ParsedAttr, platform: Platform): string {
  const texts = shortcuts.map((shortcut) =>
    resolveMod(shortcut, platform)
      .split("+")
      .map((symbol) => MODIFIER_LABELS[platform][symbol] ?? LABELS[symbol] ?? symbol.toUpperCase())
      .join(platform === "mac" ? " " : "+"),
  );

  return [...new Set(texts)].join(" / ");
}

// ---------------------------------------------------------------------------------------------------------
// DOM glue
// ---------------------------------------------------------------------------------------------------------

/** platform of this browser */
export function detectPlatform(): Platform {
  const { userAgentData, platform } = navigator as Navigator & { userAgentData?: { platform?: string } };

  return /mac|iphone|ipad|ipod/i.test(userAgentData?.platform || platform) ? "mac" : "other";
}

/** <button id="save"> - for error messages */
function describe(el: Element): string {
  return `<${el.tagName.toLowerCase()}${el.id ? ` id="${el.id}"` : ""}>`;
}

/** Shortcut of the element as text for humans, null when it has no data-keybinding. Works without activate() */
export function formatShortcut(el: Element): string | null {
  const value = el.getAttribute(ATTRIBUTE);

  if (value === null) {
    return null;
  }

  return formatParsed(parseAttr(value, describe(el)), detectPlatform());
}

/** the closest element matching the selector, looking also outside of the shadow root the element lives in */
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

/** like container.contains(el), but an element in a shadow root is inside of everything its host is inside of */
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

/** can the element be triggered right now (PLAN.md 4.4) */
function isActionable(el: HTMLElement): boolean {
  return (
    !el.matches(":disabled") &&
    el.getAttribute("aria-disabled") !== "true" &&
    closestComposed(el, "[inert]") === null &&
    el.checkVisibility()
  );
}

/** is the user typing: the real target of the event, also inside of an open shadow root */
function isEditable(event: Event): boolean {
  const target = event.composedPath()[0];

  return target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"));
}

type Entry = { prefix: string | null; attrValue: string; shortcuts: string[] };

let isActive = false;

/** starts the library, returns function which stops it (PLAN.md 4.5) */
export function activate(options: ActivateOptions = {}): () => void {
  if (isActive) {
    throw new Error("keys: already active, call the function returned by the previous activate() first");
  }

  const {
    onDetect,
    onCreated,
    onRemoved,
    roots = [],
    autoBindShadowDom = true,
    modalSelector = MODAL_SELECTOR,
  } = options;

  const platform = detectPlatform();

  // document, roots given in options and, with autoBindShadowDom, the ones found on the page
  const trackedRoots = new Set<Document | ShadowRoot>([document, ...roots]);

  // names of custom elements which are on the page, but not defined yet
  const awaitedNames = new Set<string>();

  // what is on the page right now, in order of registration
  const registry = new Map<HTMLElement, Entry>();

  // open modals in order of opening, known from "toggle" events
  let modalStack: Element[] = [];

  // shadow roots being a part of the page, to notice when a host comes back
  let connectedRoots = new Set<ShadowRoot>();

  let stopped = false;

  function isTracked(el: Element): boolean {
    return el.isConnected && trackedRoots.has(el.getRootNode() as Document | ShadowRoot);
  }

  function observe(root: Document | ShadowRoot) {
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: [ATTRIBUTE] });
  }

  /** autoBindShadowDom: starts tracking of all open shadow roots in node, also nested. Returns the new ones */
  function discover(node: Node): ShadowRoot[] {
    if (!autoBindShadowDom || !(node instanceof Element || node instanceof Document || node instanceof ShadowRoot)) {
      return [];
    }

    const found: ShadowRoot[] = [];

    for (const el of [...(node instanceof Element ? [node] : []), ...node.querySelectorAll("*")]) {
      if (!el.isConnected) {
        continue;
      }

      const root = el.shadowRoot;

      if (root) {
        if (!trackedRoots.has(root)) {
          trackedRoots.add(root);

          observe(root);

          found.push(root, ...discover(root));
        }
      } else if (el.localName.includes("-") && el.matches(":not(:defined)")) {
        awaitDefinition(el.localName);
      }
    }

    return found;
  }

  /** component defined later gets its shadow root without any mutation of the DOM */
  function awaitDefinition(name: string) {
    if (awaitedNames.has(name)) {
      return;
    }

    awaitedNames.add(name);

    customElements.whenDefined(name).then(
      () => {
        if (stopped) {
          return;
        }

        const touched = new Set<HTMLElement>();

        for (const root of [...trackedRoots]) {
          for (const el of root.querySelectorAll(name)) {
            for (const found of discover(el)) {
              addAll(touched, found);
            }
          }
        }

        reconcile(touched, false);
      },
      () => {}, // reserved name, like font-face: never a component
    );
  }

  function addAll(touched: Set<HTMLElement>, node: Node) {
    for (const el of findIn(node)) {
      touched.add(el);
    }
  }

  function read(el: HTMLElement): Entry | null {
    const attrValue = el.getAttribute(ATTRIBUTE);

    if (attrValue === null || !isTracked(el)) {
      return null;
    }

    const { prefix, shortcuts } = parseAttr(attrValue, describe(el));

    return {
      prefix,
      attrValue,
      shortcuts: [...new Set(shortcuts.map((shortcut) => resolveMod(shortcut, platform)))],
    };
  }

  function created(el: HTMLElement, entry: Entry) {
    registry.set(el, entry);

    onCreated?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  function removed(el: HTMLElement, entry: Entry) {
    registry.delete(el);

    onRemoved?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
  }

  function* findIn(node: Node): Generator<HTMLElement> {
    if (node instanceof Element && node.hasAttribute(ATTRIBUTE)) {
      yield node as HTMLElement;
    }

    if (node instanceof Element || node instanceof Document || node instanceof DocumentFragment) {
      yield* node.querySelectorAll<HTMLElement>(`[${ATTRIBUTE}]`);
    }
  }

  /**
   * All mutations of one batch together: the final state of the DOM is compared with the registry, so an
   * element which was only moved gives no events.
   */
  function onMutations(records: MutationRecord[]) {
    const touched = new Set<HTMLElement>();

    let anyRemoved = false;

    for (const record of records) {
      if (record.type === "attributes") {
        touched.add(record.target as HTMLElement);
      }

      for (const node of record.addedNodes) {
        addAll(touched, node);

        for (const root of discover(node)) {
          addAll(touched, root);
        }
      }

      if (record.removedNodes.length > 0) {
        anyRemoved = true;
      }
    }

    // querySelectorAll doesn't see inside of shadow roots: host added again = its root has to be scanned
    const nowConnected = new Set(roots.filter((root) => root.isConnected));

    for (const root of nowConnected) {
      if (!connectedRoots.has(root)) {
        addAll(touched, root);

        for (const found of discover(root)) {
          addAll(touched, found);
        }
      }
    }

    connectedRoots = nowConnected;

    reconcile(touched, anyRemoved);
  }

  /** compares touched elements (and all registered ones, when something was removed) with the registry */
  function reconcile(touched: Set<HTMLElement>, anyRemoved: boolean) {
    // found by discover() and gone: forgotten, so it is found again when the component comes back
    if (anyRemoved) {
      for (const root of trackedRoots) {
        if (!root.isConnected && !roots.includes(root as ShadowRoot)) {
          trackedRoots.delete(root);
        }
      }
    }

    // one broken element or callback must not stop the rest of the batch. Lands in the console as uncaught error
    function guarded(run: () => void) {
      if (stopped) {
        return;
      }

      try {
        run();
      } catch (error) {
        reportError(error);
      }
    }

    if (anyRemoved) {
      for (const [el, entry] of [...registry]) {
        if (!isTracked(el)) {
          guarded(() => removed(el, entry));
        }
      }
    }

    for (const el of touched) {
      const before = registry.get(el);

      if (before && el.getAttribute(ATTRIBUTE) === before.attrValue) {
        continue;
      }

      if (before) {
        guarded(() => removed(el, before));
      }

      guarded(() => {
        const entry = read(el);

        if (entry) {
          created(el, entry);
        }
      });
    }
  }

  function openModals(): Element[] {
    const open = new Set<Element>();

    for (const root of trackedRoots) {
      for (const el of root.querySelectorAll(modalSelector)) {
        open.add(el);
      }
    }

    // "toggle" is asynchronous: a modal not on the stack yet was opened a moment ago, so it is above the others
    modalStack = [...modalStack.filter((el) => open.delete(el)), ...open];

    return modalStack;
  }

  function onToggle(event: Event) {
    const el = event.target;

    if (el instanceof Element && (event as ToggleEvent).newState === "open" && el.matches(modalSelector)) {
      modalStack = [...modalStack.filter((modal) => modal !== el), el];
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

    if (!event.ctrlKey && !event.metaKey && !event.altKey && isEditable(event)) {
      return;
    }

    const matching = [...registry].filter(([, entry]) => entry.shortcuts.includes(shortcut)).map(([el]) => el);

    if (matching.length === 0) {
      return;
    }

    const { target, candidates } = pickTarget(matching, {
      isActionable,
      modals: openModals(),
      isInside: (el, modal) => containsComposed(modal, el),
    });

    if (target === null) {
      return;
    }

    if (candidates.length > 1) {
      console.warn(`keys: ${candidates.length} elements with shortcut "${shortcut}", the last one gets it`, candidates);
    }

    const { prefix, attrValue } = registry.get(target)!;

    const action: unknown = onDetect ? onDetect(target, prefix, attrValue, { event, shortcut, candidates }) : "click";

    if (typeof action !== "string") {
      return;
    }

    if (action === "click") {
      event.preventDefault();

      target.click();
    } else if (action === "focus") {
      event.preventDefault();

      target.focus();
    } else {
      throw new Error(`keys: onDetect returned unknown action "${action}". Allowed: "click", "focus"`);
    }
  }

  const observer = new MutationObserver(onMutations);

  function deactivate() {
    // called again after another activate(): must not switch off the new one
    if (stopped) {
      return;
    }

    stopped = true;

    isActive = false;

    observer.disconnect();

    document.removeEventListener("keydown", onKeydown);

    document.removeEventListener("toggle", onToggle, true);

    registry.clear();
  }

  isActive = true;

  try {
    const found: [HTMLElement, Entry][] = [];

    for (const root of [...trackedRoots]) {
      discover(root);
    }

    // everything validated before the first callback
    for (const root of trackedRoots) {
      for (const el of findIn(root)) {
        const entry = read(el);

        if (entry) {
          found.push([el, entry]);
        }
      }
    }

    connectedRoots = new Set(roots.filter((root) => root.isConnected));

    openModals();

    for (const root of trackedRoots) {
      observe(root);
    }

    document.addEventListener("keydown", onKeydown);

    // toggle doesn't bubble: capture
    document.addEventListener("toggle", onToggle, true);

    // the whole registry first: callbacks may change the DOM, the observer compares it with a complete registry
    for (const [el, entry] of found) {
      registry.set(el, entry);
    }

    for (const [el, entry] of found) {
      onCreated?.(el, entry.prefix, entry.attrValue, { shortcuts: entry.shortcuts });
    }
  } catch (error) {
    deactivate();

    throw error;
  }

  return deactivate;
}
