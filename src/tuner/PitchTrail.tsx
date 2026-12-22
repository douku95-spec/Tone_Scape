import { useEffect, useRef } from 'react';
import { TOLERANCES } from '../pitch/judge';
import { isNatural, labelOf } from '../pitch/notes';
import { readColours } from '../ui/colours';
import { TRAIL_S, type TunerSession } from './session';

/** Semitones visible from top to bottom. */
const SPAN = 11;
/** The view follows the voice once it is this far from the middle. */
const FOLLOW = 3.5;
const HOME = 57; // A3
const LABELS_PX = 48;
const HEAD_PX = 22;
/** Height of a note name, so neighbours don't overlap. */
const LABEL_PX = 15;

export function PitchTrail({ session }: { session: TunerSession }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const g = canvas.getContext('2d')!;
    const jump = matchMedia('(prefers-reduced-motion: reduce)');
    const dark = matchMedia('(prefers-color-scheme: dark)');
    let colours = readColours(canvas);
    let centre = session.getState().target ?? HOME;
    let frame = 0;

    function draw() {
      const { width, height } = canvas.getBoundingClientRect();
      const { target, tolerance, verdict, resting, status } = session.getState();
      const last = session.trail.at(-1);
      const now = status === 'listening' ? session.now() : (last?.t ?? 0);
      const singing = last !== undefined && now - last.t < 0.15;

      let goal = singing ? centre : (target ?? centre);
      if (singing) goal = Math.min(last.midi + FOLLOW, Math.max(last.midi - FOLLOW, target ?? centre));
      centre = jump.matches ? goal : centre + (goal - centre) * 0.12;

      const semitone = height / SPAN;
      const yOf = (midi: number) => height / 2 - (midi - centre) * semitone;
      const right = width - HEAD_PX;
      const xOf = (t: number) => right - ((now - t) / TRAIL_S) * (right - LABELS_PX);

      g.clearRect(0, 0, width, height);

      const aim = target ?? (resting ? null : (verdict?.note ?? null));
      if (aim !== null) {
        const half = (TOLERANCES[tolerance] / 100) * semitone;
        g.globalAlpha = 0.16;
        g.fillStyle = colours.on;
        g.fillRect(LABELS_PX, yOf(aim) - half, width - LABELS_PX, half * 2);
        g.globalAlpha = 1;
      }

      g.textBaseline = 'middle';
      let labelled = Infinity;
      for (let note = Math.floor(centre - SPAN / 2); note <= centre + SPAN / 2 + 1; note++) {
        const y = yOf(note);
        const natural = isNatural(note);
        g.strokeStyle = note === aim ? colours.on : colours.line;
        g.lineWidth = natural || note === aim ? 1.5 : 1;
        g.setLineDash(natural || note === aim ? [] : [2, 6]);
        g.beginPath();
        g.moveTo(LABELS_PX, y);
        g.lineTo(width, y);
        g.stroke();
        const fits = y > 9 && y < height - 9;
        // On a short screen, drop names that would print over each other.
        const crowded = labelled - y < LABEL_PX || (aim !== null && Math.abs(y - yOf(aim)) < LABEL_PX);
        if (fits && (note === aim || (natural && !crowded))) {
          labelled = y;
          g.font = `${note === aim ? 650 : 450} 14px ${colours.font}`;
          g.fillStyle = note === aim ? colours.ink : colours.quiet;
          g.fillText(labelOf(note), 16, y);
        }
      }
      g.setLineDash([]);

      // The voice, one stroke per run of the same colour.
      g.save();
      g.beginPath();
      g.rect(LABELS_PX, 0, width, height);
      g.clip();
      g.lineWidth = 4;
      g.lineCap = g.lineJoin = 'round';
      session.trail.forEach((point, i) => {
        const before = session.trail[i - 1];
        const joined = before && point.t - before.t < 0.12;
        if (!joined || point.shade !== before.shade) {
          if (i > 0) g.stroke();
          g.strokeStyle = colours[point.shade];
          g.beginPath();
          const from = joined ? before : point;
          g.moveTo(xOf(from.t), yOf(from.midi));
        }
        g.lineTo(xOf(point.t), yOf(point.midi));
      });
      if (session.trail.length) g.stroke();
      g.restore();

      if (singing) {
        g.beginPath();
        g.arc(xOf(last.t), yOf(last.midi), 9, 0, Math.PI * 2);
        g.fillStyle = colours[last.shade];
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = colours.wall;
        g.stroke();
      }

      const settled = Math.abs(goal - centre) < 0.01;
      frame = status === 'listening' || !settled ? requestAnimationFrame(draw) : 0;
    }

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const resize = new ResizeObserver(() => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * devicePixelRatio);
      canvas.height = Math.round(height * devicePixelRatio);
      g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      cancelAnimationFrame(frame);
      draw();
    });
    const recolour = () => {
      colours = readColours(canvas);
      wake();
    };

    resize.observe(canvas);
    dark.addEventListener('change', recolour);
    void document.fonts.ready.then(wake);
    const unsubscribe = session.subscribe(wake);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      dark.removeEventListener('change', recolour);
      unsubscribe();
    };
  }, [session]);

  return <canvas ref={canvasRef} className="trail" role="img" aria-label="Your pitch over the last eight seconds" />;
}
