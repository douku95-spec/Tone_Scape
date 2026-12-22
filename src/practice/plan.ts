// A plan is a timed piece of practice: what the app sounds, what the singer
// should sing, and when. All times are seconds from the start of the plan.

export type ClipName = 'lip-trill' | 'siren';

export type Cue = {
  at: number;
  dur: number;
  /** A piano note, or a recorded voice clip. */
  note?: number;
  clip?: ClipName;
};

export type Slot = {
  at: number;
  dur: number;
  note: number;
  /** Set for a glide from `note` to this. */
  endNote?: number;
  /** Shown big while the slot is current, for example a vowel. */
  label?: string;
  /** Sung as a lip trill. */
  trill?: boolean;
  scored: boolean;
};

export type Caption = { at: number; words: string; hint?: string };

export type Plan = {
  length: number;
  cues: Cue[];
  slots: Slot[];
  captions: Caption[];
  /** Where each repetition starts. Resuming goes back to the last one. */
  marks: number[];
};

export const emptyPlan = (): Plan => ({ length: 0, cues: [], slots: [], captions: [], marks: [0] });

/** The target pitch at a moment inside a slot, following the curve of a glide. */
export function pitchAt(slot: Slot, at: number): number {
  if (slot.endNote === undefined) return slot.note;
  const along = Math.min(1, Math.max(0, (at - slot.at) / slot.dur));
  return slot.note + (slot.endNote - slot.note) * (0.5 - 0.5 * Math.cos(Math.PI * along));
}

export const slotAt = (plan: Plan, at: number) => plan.slots.findIndex((s) => at >= s.at && at < s.at + s.dur);

export const captionAt = (plan: Plan, at: number) => plan.captions.findLast((c) => c.at <= at) ?? null;

export const markAt = (plan: Plan, at: number) => plan.marks.findLast((m) => m <= at) ?? 0;
