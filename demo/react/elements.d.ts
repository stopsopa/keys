/** JSX types of the web components used by the React demos */
import type { DetailedHTMLProps, HTMLAttributes } from "react";

type Props = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "alert-box": Props & { type?: "note" | "tip" | "important" | "warning" | "caution" };
      "demo-card": Props;
      "nested-card": Props;
      "late-card": Props;
    }
  }
}
