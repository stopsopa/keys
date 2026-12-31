/** Demo 5: one shortcut on the page and in modals, the topmost modal wins. Twin: demo/vanilla/modal.ts */
import { useEffect, useRef, useState } from "react";

import { Modal } from "../lib/PopoverModal.tsx";
import { activate } from "../../keys/keys.ts";
import { TIP } from "../vanilla/shared.ts";
import { Control, Count, KeyButton, Page, Section, render, useCounts, useLog } from "./common.tsx";

function ModalDemo() {
  const log = useLog();

  const counts = useCounts();

  const [open, setOpen] = useState(false);

  const [secondOpen, setSecondOpen] = useState(false);

  const dialog = useRef<HTMLDialogElement>(null);

  const { write, clear } = log;

  useEffect(() => {
    // StrictMode (dev) runs effects twice: without it every "created" would be in the log two times
    clear();

    return activate({
      onCreated(el, _prefix, attrValue) {
        write(`+ created ${el.tagName} ${attrValue}`);
      },
      onRemoved(el, _prefix, attrValue) {
        write(`- removed ${el.tagName} ${attrValue}`);
      },
      onDetect(el, _prefix, attrValue) {
        const action = "click";

        write(`> detect  ${el.tagName} ${attrValue} -> ${action}`);

        return action;
      },
    });
  }, [write, clear]);

  return (
    <Page id="modal" log={log}>
      <p>
        Four buttons, one shortcut: alt+k. Only the topmost open modal gets it. Modals are opened by shortcuts too:
        alt+j, inside of it alt+i, native dialog alt+l. Esc closes.
      </p>
      <p>
        page <Count name="page" counts={counts} /> modal <Count name="modal" counts={counts} /> second{" "}
        <Count name="second" counts={counts} /> dialog <Count name="dialog" counts={counts} />
      </p>
      <Section name="page" title="Button on the page">
        <KeyButton name="page" keybinding="page::alt+k" counts={counts}>
          on the page: alt+k
        </KeyButton>
      </Section>
      <Section name="modal" title="Modals: popover-modal">
        <div className="row">
          <Control id="open-modal" data-keybinding="open-modal::alt+j" interestfor={TIP} onClick={() => setOpen(true)}>
            open modal: alt+j
          </Control>
        </div>{" "}
        <Modal
          className="gcp-css"
          data-testid="modal"
          header="Modal"
          width="420px"
          open={open}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Control
                id="open-second"
                data-keybinding="open-second::alt+i"
                interestfor={TIP}
                onClick={() => setSecondOpen(true)}
              >
                open second: alt+i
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
      </Section>
      <Section name="dialog" title="Native dialog">
        <div className="row">
          <Control
            id="open-dialog"
            data-keybinding="open-dialog::alt+l"
            interestfor={TIP}
            onClick={() => dialog.current!.showModal()}
          >
            open native dialog: alt+l
          </Control>
        </div>
        <dialog data-testid="dialog" ref={dialog}>
          <KeyButton name="dialog" keybinding="dialog::alt+k" counts={counts}>
            in the dialog: alt+k
          </KeyButton>
          <Control id="close-dialog" onClick={() => dialog.current!.close()}>
            close dialog
          </Control>
        </dialog>
      </Section>
    </Page>
  );
}

render(<ModalDemo />);
