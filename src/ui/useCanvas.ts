import { useEffect, useRef } from 'react';
import { readColours, type Colours } from './colours';

type Draw = (g: CanvasRenderingContext2D, width: number, height: number, colours: Colours) => void;

/** A sharp canvas that redraws every frame while it is on screen. */
export function useCanvas(draw: Draw) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  latest.current = draw;

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const dark = matchMedia('(prefers-color-scheme: dark)');
    let colours = readColours(canvas);
    let width = 0;
    let height = 0;
    let frame = 0;

    const resize = new ResizeObserver(() => {
      ({ width, height } = canvas.getBoundingClientRect());
      canvas.width = Math.round(width * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    });
    const recolour = () => (colours = readColours(canvas));
    const tick = () => {
      if (width && height) {
        g.clearRect(0, 0, width, height);
        latest.current(g, width, height, colours);
      }
      frame = requestAnimationFrame(tick);
    };

    resize.observe(canvas);
    dark.addEventListener('change', recolour);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      dark.removeEventListener('change', recolour);
    };
  }, []);

  return ref;
}
