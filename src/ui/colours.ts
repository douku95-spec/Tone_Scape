/** Reads the theme's colours for drawing on a canvas. */
export function readColours(el: Element) {
  const css = getComputedStyle(el);
  const token = (name: string) => css.getPropertyValue(`--${name}`).trim();
  return {
    ink: token('ink'),
    quiet: token('quiet'),
    line: token('line'),
    on: token('on'),
    sharp: token('sharp'),
    flat: token('flat'),
    moving: token('moving'),
    wall: token('wall'),
    font: css.fontFamily,
  };
}

export type Colours = ReturnType<typeof readColours>;
