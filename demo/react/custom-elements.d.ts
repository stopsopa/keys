/**
 * JSX types of the web components used by the React demos:
 *   <alert-box>   libs/alert-box.js (skill alert-webcomponent)
 *   <demo-card>   ../shared/demo-card.ts (demo 6 and 7), <late-card>: the same class defined later (demo 7)
 *   <ace-editor>  libs/ace-web-component.js (skill ace-editor-web-component)
 * <popover-modal> is declared by libs/PopoverModal.tsx itself. Nothing to import: tsconfig.app.json includes demo/.
 */
import type { DetailedHTMLProps, HTMLAttributes } from "react";

type DemoCardAttributes = {
  /** suffix of data-testid of the button in the shadow root and of its counter */
  name?: string;
  /** data-keybinding of the button in the shadow root */
  keybinding?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "alert-box": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        type?: "note" | "tip" | "important" | "warning" | "caution";
        alert?: string;
      };
      "demo-card": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & DemoCardAttributes;
      "late-card": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & DemoCardAttributes;
      "ace-editor": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        lang?: string;
        value?: string;
        readonly?: boolean;
      };
    }
  }
}
