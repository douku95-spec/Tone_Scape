// The timings for hearing and singing a scale, and the summary afterwards.
import type { Step } from '../music/scales';
import { emptyPlan, type Plan } from '../practice/plan';
import type { Result } from '../practice/score';
import type { Speed } from '../progress/model';

/** Seconds per note. */
export const BEAT: Record<Speed, number> = { slow: 1.4, medium: 1, fast: 0.7 };

const COUNT_FROM_S = 1.9;
const SING_AT_S = 3.4;

/** The app plays the scale while the guide lights up each note. */
export function listenPlan(steps: Step[], beat: number): Plan {
  const plan = emptyPlan();
  steps.forEach((step, i) => {
    const at = 0.2 + i * beat;
    plan.cues.push({ at, dur: beat * 1.1, note: step.note });
    plan.slots.push({ at, dur: beat, note: step.note, scored: false });
  });
  plan.length = 0.2 + steps.length * beat + 0.4;
  return plan;
}

/** Only the first note is played, then the singer has the whole scale. */
export function soloPlan(steps: Step[], beat: number): Plan {
  const plan = emptyPlan();
  plan.cues.push({ at: 0, dur: 1.6, note: steps[0].note });
  plan.captions.push({ at: 0, words: 'Listen', hint: 'Your first note.' });
  ['3', '2', '1'].forEach((n, i) => plan.captions.push({ at: COUNT_FROM_S + i * 0.5, words: n, hint: 'Get ready.' }));
  plan.captions.push({ at: SING_AT_S, words: 'Sing', hint: 'Follow the highlighted note.' });

  let at = SING_AT_S;
  steps.forEach((step, i) => {
    const dur = i === steps.length - 1 ? beat * 1.5 : beat;
    plan.slots.push({ at, dur, note: step.note, scored: true });
    at += dur;
  });
  plan.length = at + 0.5;
  return plan;
}

/** The parent scale going up, then the mode going up. */
export function comparePlan(parent: Step[], mode: Step[], beat: number): Plan {
  const plan = emptyPlan();
  let at = 0.2;
  for (const scale of [parent, mode]) {
    for (const step of scale) {
      plan.cues.push({ at, dur: beat * 1.1, note: step.note });
      plan.slots.push({ at, dur: beat, note: step.note, scored: false });
      at += beat;
    }
    at += 0.8;
  }
  plan.length = at;
  return plan;
}

export type Summary = {
  on: number;
  total: number;
  sharp: string[];
  flat: string[];
  missed: string[];
};

export function summarise(steps: Step[], results: (Result | undefined)[]): Summary {
  const top = (steps.length + 1) / 2;
  const summary: Summary = { on: 0, total: steps.length, sharp: [], flat: [], missed: [] };
  steps.forEach((step, i) => {
    const where = i + 1 < top ? ' going up' : i + 1 > top ? ' coming down' : '';
    const name = `${step.name} (step ${step.degree}${where})`;
    const kind = results[i]?.kind ?? 'missed';
    if (kind === 'on') summary.on++;
    else summary[kind].push(name);
  });
  return summary;
}

/** True when the mic caught nothing, so listing every note would say nothing. */
export const silent = ({ missed, total }: Summary) => missed.length === total;

export function praise(summary: Summary): string {
  const { on, total } = summary;
  if (silent(summary)) return 'I didn’t catch any notes. Sing out, with the phone about a forearm away.';
  if (on === total) return 'Every note on pitch. Lovely.';
  if (on >= total * 0.8) return 'Really close. A note or two to tidy.';
  if (on >= total * 0.5) return 'Good going. Listen again, then have another go.';
  return 'That’s how it starts. Try Echo to learn each note.';
}
