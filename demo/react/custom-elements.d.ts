/**
 * JSX types of the web components used by the React demos:
 *   <alert-box>   libs/alert-box.js (skill alert-webcomponent)
 *   <demo-card>   ../shared/demo-card.ts (demo 6)
 *   <ace-editor>  libs/ace-web-component.js (skill ace-editor-web-component)
 * <popover-modal> is declared by libs/PopoverModal.tsx itself. Nothing to import: tsconfig.app.json includes demo/.
 */
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "alert-box": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        type?: "note" | "tip" | "important" | "warning" | "caution";
        alert?: string;
      };
      "demo-card": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
      "ace-editor": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        lang?: string;
        value?: string;
        readonly?: boolean;
      };
    }
  }
}
