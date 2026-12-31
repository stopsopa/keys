/**
 * Demo 5 - modal (React twin of ../vanilla/modal.html): the same shortcut (alt+s) on a button of the
 * page and on a button in the modal (PLAN.md 4.1). Modal closed: the page button gets the press (the
 * button in the closed modal is not visible = not actionable). Modal open: only elements inside of the
 * topmost modal are left, so the modal button gets it and alt+o of the page is blocked.
 *
 * The modal is <Modal> of libs/PopoverModal.tsx (skill popover-react-modal-dialog): it stays mounted
 * while closed, so its buttons are registered from the start like in the vanilla twin.
 */
import { useState } from "react";

import { Modal } from "../../libs/PopoverModal.tsx";

import { Count, KeyButton, Page, Row, mount, useCount, useKeys, useLog } from "./shared.tsx";

function App() {
  const log = useLog();

  useKeys(log);

  const [open, setOpen] = useState(false);

  const [modalCount, modalPress] = useCount();

  return (
    <Page
      slug="modal"
      log={log}
      intro={
        <p>
          Two buttons with the same shortcut: one on the page, one in the modal. While the modal is open only elements
          inside of it get the press.
        </p>
      }
    >
      <Row title="page" controls={<p>Button of the page and the button opening the modal.</p>}>
        <KeyButton testid="btn-page-save" keybinding="page::alt+s">
          Save (page)
        </KeyButton>
        <KeyButton testid="btn-open" keybinding="open::alt+o" onClick={() => setOpen(true)}>
          Open modal
        </KeyButton>
      </Row>
      <Row
        title="modal"
        controls={
          <>
            <p>Presses of the button in the modal:</p>
            <Count testid="btn-modal-save" value={modalCount} />
          </>
        }
      >
        <Modal
          id="modal"
          className="gcp-css"
          data-testid="modal"
          header="Modal"
          width="420px"
          open={open}
          onClose={() => setOpen(false)}
          footer={
            <button
              type="button"
              className="secondary"
              data-testid="btn-close"
              data-keybinding="close::alt+c"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          }
        >
          <p>
            The page button has the same shortcut, but now this one wins. The shortcut opening the modal is blocked.
          </p>
          <button type="button" data-testid="btn-modal-save" data-keybinding="modal::alt+s" onClick={modalPress}>
            Save (modal)
          </button>
        </Modal>
      </Row>
    </Page>
  );
}

mount(<App />);
