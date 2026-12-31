/** types of the used part of ace-web-component.js (downloaded without types) */
export type AceNative = {
  session: {
    addMarker: (range: unknown, className: string, type: string) => number;
    removeMarker: (id: number) => void;
  };
};

export default class AceEditorComponent extends HTMLElement {
  value: string;
  /** resolved when the editor is built, never when Ace could not be loaded */
  ready: Promise<unknown>;
  getEditor(): AceNative | null;
}
