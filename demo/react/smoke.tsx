/**
 * PLACEHOLDER React page: proves that vite builds a page importing the library straight from keys/keys.ts.
 * Twin of demo/vanilla/smoke.html: the same data-testid, the same text. Replace with real demos, PLAN.md section 5.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ATTRIBUTE } from "../../keys/keys.ts";

function Smoke() {
  return (
    <>
      <p>
        <a href="../../index.html" data-testid="link-home">
          home
        </a>
      </p>
      <p data-testid="status">keys loaded: {ATTRIBUTE}</p>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Smoke />
  </StrictMode>,
);
