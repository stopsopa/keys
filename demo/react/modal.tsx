/** Demo 5: one shortcut on the page and in modals, the topmost modal wins. Twin: demo/vanilla/modal.ts */
import { useRef, useState } from "react";

import { Modal } from "../lib/PopoverModal.tsx";
import { Control, Count, KeyButton, Page, render, useCounts, useKeys, useLog } from "./common.tsx";

function ModalDemo() {
  const log = useLog();

  const counts = useCounts();

  const [open, setOpen] = useState(false);

  const [secondOpen, setSecondOpen] = useState(false);

  const dialog = useRef<HTMLDialogElement>(null);

  useKeys(log);

  return (
    <Page id="modal" log={log}>
      <p>Four buttons, one shortcut: alt+k. Only the topmost open modal gets it.</p>
      <div className="row">
        <KeyButton name="page" keybinding="page::alt+k" counts={counts}>
          on the page: alt+k
        </KeyButton>
        page <Count name="page" counts={counts} />
        modal <Count name="modal" counts={counts} />
        second <Count name="second" counts={counts} />
        dialog <Count name="dialog" counts={counts} />
      </div>
      <div className="row">
        <Control id="open-modal" onClick={() => setOpen(true)}>
          open modal
        </Control>
        <Control id="open-dialog" onClick={() => dialog.current!.showModal()}>
          open native dialog
        </Control>
      </div>
      <Modal
        className="gcp-css"
        data-testid="modal"
        header="Modal"
        width="420px"
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Control id="open-second" onClick={() => setSecondOpen(true)}>
              open second
            </Control>
            <Control id="close-modal" onClick={() => setOpen(false)}>
              close
            </Control>
          </>
        }
      >
        <KeyButton name="modal" keybinding="modal::alt+k" counts={counts}>
          in the modal: alt+k
        </KeyButton>
      </Modal>
      <Modal
        className="gcp-css"
        data-testid="second"
        header="Second modal"
        width="320px"
        open={secondOpen}
        onClose={() => setSecondOpen(false)}
        footer={
          <Control id="close-second" onClick={() => setSecondOpen(false)}>
            close second
          </Control>
        }
      >
        <KeyButton name="second" keybinding="second::alt+k" counts={counts}>
          in the second: alt+k
        </KeyButton>
      </Modal>
      <dialog data-testid="dialog" ref={dialog}>
        <KeyButton name="dialog" keybinding="dialog::alt+k" counts={counts}>
          in the dialog: alt+k
        </KeyButton>
        <Control id="close-dialog" onClick={() => dialog.current!.close()}>
          close dialog
        </Control>
      </dialog>
    </Page>
  );
}

render(<ModalDemo />);
