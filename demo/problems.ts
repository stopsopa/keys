/**
 * Shortcuts which are valid for the library, but don't work or do harm (PLAN.md 2.3). One source for the table
 * on the homepage (tab Format) and for the warning of the generator. It is knowledge about browsers and systems,
 * not a part of the library.
 */
import { normaliseShortcut } from "../keys/keys.ts";
import type { Platform } from "../keys/keys.ts";

export type Problem = {
  level: string;
  /** null: every platform */
  platform: Platform | null;
  /** "*" at the end: any key, "<letter>" / "<digit>": any of them */
  shortcuts: string[];
  problem: string;
};

export const PROBLEMS: Problem[] = [
  {
    level: "never arrives",
    platform: "mac",
    shortcuts: [
      "meta+h",
      "meta+q",
      "meta+tab",
      "meta+space",
      "meta+backquote",
      "ctrl+up",
      "ctrl+down",
      "ctrl+left",
      "ctrl+right",
      "meta+shift+3",
      "meta+shift+4",
      "meta+shift+5",
    ],
    problem:
      "handled by the operating system (hide, quit, app switcher, Spotlight, Mission Control, screenshot), the page gets no keydown",
  },
  {
    level: "never arrives",
    platform: "other",
    shortcuts: ["meta+*", "alt+tab", "alt+f4", "alt+space"],
    problem: "Windows key combinations and window management belong to the system",
  },
  {
    level: "can't cancel",
    platform: null,
    shortcuts: ["mod+w", "mod+t", "mod+n", "mod+shift+t", "mod+shift+n", "ctrl+tab", "ctrl+shift+tab"],
    problem:
      "reserved by the browser: keydown may arrive, preventDefault() is ignored - tab / window closes or opens anyway",
  },
  {
    level: "risky",
    platform: null,
    shortcuts: ["f11", "f12", "mod+l", "mod+shift+i"],
    problem: "fullscreen, address bar, devtools - depends on the browser if it can be cancelled",
  },
  {
    level: "risky",
    platform: "mac",
    shortcuts: ["meta+left", "meta+right"],
    problem: "history back / forward - depends on the browser if it can be cancelled",
  },
  {
    level: "risky",
    platform: "other",
    shortcuts: ["alt+left", "alt+right"],
    problem: "history back / forward - depends on the browser if it can be cancelled",
  },
  {
    level: "steals",
    platform: null,
    shortcuts: ["mod+s", "mod+p", "mod+f", "mod+r", "f5", "mod+a", "mod+c", "mod+v", "mod+x", "mod+z"],
    problem: "works, but takes away what the user expects (save, print, find, reload, clipboard, undo)",
  },
  {
    level: "steals",
    platform: null,
    shortcuts: [
      "tab",
      "enter",
      "space",
      "escape",
      "up",
      "down",
      "left",
      "right",
      "backspace",
      "home",
      "end",
      "pageup",
      "pagedown",
    ],
    problem: "works, but breaks keyboard navigation, scrolling, activating the focused element, closing of dialogs",
  },
  {
    level: "layout",
    platform: "mac",
    shortcuts: ["alt+<letter>", "alt+<digit>"],
    problem: "types a character (alt+h → ˙) - fine outside of inputs",
  },
  {
    level: "layout",
    platform: "other",
    shortcuts: ["alt+<letter>", "alt+<digit>"],
    problem: "collides with the browser menu / accesskey",
  },
];

function matches(pattern: string, shortcut: string, platform: Platform): boolean {
  const key = shortcut.split("+").pop()!;

  if (pattern === "meta+*") {
    return shortcut.split("+").includes("meta");
  }

  if (pattern === "alt+<letter>") {
    return shortcut === `alt+${key}` && /^[a-z]$/.test(key);
  }

  if (pattern === "alt+<digit>") {
    return shortcut === `alt+${key}` && /^[0-9]$/.test(key);
  }

  return normaliseShortcut(pattern, platform) === shortcut;
}

/** shortcut: as returned by eventToShortcut() on this platform */
export function findProblems(shortcut: string, platform: Platform): Problem[] {
  return PROBLEMS.filter(
    (problem) =>
      (problem.platform === null || problem.platform === platform) &&
      problem.shortcuts.some((pattern) => matches(pattern, shortcut, platform)),
  );
}
