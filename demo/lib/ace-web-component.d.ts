/** types of the used part of ace-web-component.js (downloaded without types) */
export type AceNative = {
  session: {
    addMarker: (range: unknown, className: string, type: string) => number;
    removeMarker: (id: number) => void;
  };
};

export default class AceEditorComponent extends HTMLElement {
  value: string;
  getEditor(): AceNative | null;
}
