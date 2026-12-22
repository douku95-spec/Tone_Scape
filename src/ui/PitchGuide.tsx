// The pitch guide: a ladder of note lines with a band around each target, and
// the singer's voice drawn across it.
import type { TracePoint } from '../practice/guided';
import { pitchAt, type Slot } from '../practice/plan';
import type { Result } from '../practice/score';
import { useCanvas } from './useCanvas';

export type Rung = { note: number; name: string; step?: number };

export type GuideFrame = {
  /** The stretch of time shown, in plan seconds. */
  from: number;
  to: number;
  position: number;
  slots: (Slot & { result?: Result })[];
  /** Index into `slots` of the note to sing now, or -1. */
  current: number;
  rungs: Rung[];
  trail: TracePoint[];
  /** Cents either side of a note that count as on pitch. */
  tolerance: number;
};

const LABELS_PX = 56;
const EDGE_PX = 10;
const PAD = 18;
/** The voice line breaks after a gap this long. */
const BREAK_S = 0.12;

const MARKS = { on: '✓', sharp: '↓', flat: '↑', missed: '–' } as const;

export function PitchGuide({ view, label }: { view: () => GuideFrame; label: string }) {
  const ref = useCanvas((g, width, height, colours) => {
    const { from, to, position, slots, current, rungs, trail, tolerance } = view();
    if (!rungs.length || to <= from) return;

    const notes = [...rungs.map((r) => r.note), ...slots.flatMap((s) => [s.note, s.endNote ?? s.note])];
    const lowest = Math.min(...notes) - 1.3;
    // A little height even for a single note, so its band isn't enormous.
    const highest = Math.max(Math.max(...notes) + 1.3, lowest + 6);
    const semitone = (height - PAD * 2) / (highest - lowest);
    const yOf = (midi: number) => PAD + (highest - midi) * semitone;
    const xOf = (at: number) => LABELS_PX + ((at - from) / (to - from)) * (width - LABELS_PX - EDGE_PX);
    const half = Math.max(4, (tolerance / 100) * semitone);
    const now = slots[current];

    g.textBaseline = 'middle';
    for (const rung of rungs) {
      const y = yOf(rung.note);
      const lit = now !== undefined && now.endNote === undefined && now.note === rung.note;
      g.strokeStyle = lit ? colours.on : colours.line;
      g.lineWidth = lit ? 1.5 : 1;
      g.beginPath();
      g.moveTo(LABELS_PX, y);
      g.lineTo(width, y);
      g.stroke();
      g.fillStyle = lit ? colours.on : colours.quiet;
      if (rung.step !== undefined) {
        g.font = `500 12px ${colours.font}`;
        g.fillText(String(rung.step), 8, y);
      }
      g.font = `${lit ? 700 : 550} 14px ${colours.font}`;
      g.fillStyle = lit ? colours.on : colours.ink;
      g.fillText(rung.name, rung.step === undefined ? 12 : 22, y);
    }

    slots.forEach((slot, i) => {
      const x0 = xOf(slot.at) + 1;
      const x1 = Math.max(x0 + 2, xOf(slot.at + slot.dur) - 1);
      const colour = slot.result
        ? colours[slot.result.kind === 'missed' ? 'moving' : slot.result.kind]
        : colours.on;
      g.globalAlpha = i === current ? 0.36 : slot.result ? 0.28 : 0.14;

      if (slot.endNote !== undefined) {
        g.strokeStyle = colour;
        g.lineWidth = Math.max(10, half * 2);
        g.lineCap = 'round';
        g.beginPath();
        for (let step = 0; step <= 24; step++) {
          const at = slot.at + (slot.dur * step) / 24;
          g.lineTo(xOf(at), yOf(pitchAt(slot, at)));
        }
        g.stroke();
        g.lineCap = 'butt';
      } else {
        g.fillStyle = colour;
        g.fillRect(x0, yOf(slot.note) - half, x1 - x0, half * 2);
      }
      g.globalAlpha = 1;

      const above = yOf(slot.note) - half - 9;
      g.textAlign = 'center';
      if (slot.result) {
        g.font = `700 13px ${colours.font}`;
        g.fillStyle = colour;
        g.fillText(MARKS[slot.result.kind], (x0 + x1) / 2, above);
      } else if (slot.label) {
        g.font = `${i === current ? 700 : 500} 14px ${colours.font}`;
        g.fillStyle = i === current ? colours.ink : colours.quiet;
        g.fillText(slot.label, (x0 + x1) / 2, above);
      }
      g.textAlign = 'start';
    });

    g.save();
    g.beginPath();
    g.rect(LABELS_PX, 0, width - LABELS_PX, height);
    g.clip();

    if (position > from && position < to) {
      g.strokeStyle = colours.line;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(xOf(position), 0);
      g.lineTo(xOf(position), height);
      g.stroke();
    }

    g.lineWidth = 3.5;
    g.lineCap = g.lineJoin = 'round';
    let open = false;
    let before: TracePoint | undefined;
    for (const point of trail) {
      if (point.at < from || point.at > to) continue;
      const joined = before !== undefined && point.at - before.at < BREAK_S;
      if (!joined || point.shade !== before!.shade) {
        if (open) g.stroke();
        open = true;
        g.strokeStyle = colours[point.shade];
        g.beginPath();
        const start = joined ? before! : point;
        g.moveTo(xOf(start.at), yOf(start.midi));
      }
      g.lineTo(xOf(point.at), yOf(point.midi));
      before = point;
    }
    if (open) g.stroke();

    if (before && position - before.at < 0.2) {
      g.beginPath();
      g.arc(xOf(before.at), yOf(before.midi), 7, 0, Math.PI * 2);
      g.fillStyle = colours[before.shade];
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = colours.wall;
      g.stroke();
    }
    g.restore();
  });

  return <canvas ref={ref} className="guide" role="img" aria-label={label} />;
}
