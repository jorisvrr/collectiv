/** Finds an element that a component marked with data-part. A missing part is a mistake in the markup, so it fails loudly. */
export const part = <T extends HTMLElement = HTMLElement>(root: ParentNode, name: string): T => {
  const element = root.querySelector<T>(`[data-part="${name}"]`);
  if (!element) throw new Error(`The page has no element with data-part="${name}"`);
  return element;
};

export const parts = <T extends HTMLElement = HTMLElement>(root: ParentNode, name: string): T[] => [
  ...root.querySelectorAll<T>(`[data-part="${name}"]`),
];

/** Sets or removes an attribute without a value, used as a state for the stylesheets. */
export const flag = (element: Element, name: string, on: boolean): void => {
  element.toggleAttribute(name, on);
};

/** A 2D context that is certain to exist. */
export const context2d = (
  canvas: HTMLCanvasElement,
  options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D => {
  const context = canvas.getContext('2d', options);
  if (!context) throw new Error('This browser has no 2D canvas');
  return context;
};
