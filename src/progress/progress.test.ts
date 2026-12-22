import { describe, expect, it } from 'vitest';
import { held, roundFinished, routineFinished, soloSung, sungBack } from './actions';
import { backupText, parseBackup } from './backup';
import { award, MEDALS, tierFor } from './medals';
import { freshProgress, merge, sanitize, type Progress } from './model';
import { streaks, today } from './streak';

const day = '2026-10-05';
const medal = (id: string) => MEDALS.find((m) => m.id === id)!;
const tier = (id: string, p: Progress) => tierFor(medal(id), p);

describe('medals', () => {
  it('are eleven', () => {
    expect(MEDALS).toHaveLength(11);
  });

  it('are earned by holding a note', () => {
    expect(tier('first-note', held(freshProgress(), 1.9))).toBe(0);
    expect(tier('first-note', held(freshProgress(), 2))).toBe(1);
    expect(tier('steady-voice', held(freshProgress(), 7.2))).toBe(2);
  });

  it('count only whole-octave solos for scales and keys', () => {
    let p = soloSung(freshProgress(), 'ionian', 0, 12, 15, day);
    expect(tier('major-scale', p)).toBe(2);
    expect(tier('minor-scale', p)).toBe(0);
    p = soloSung(p, 'ionian', 2, 10, 15, day);
    expect(tier('key-traveller', p)).toBe(1);
    const short = soloSung(freshProgress(), 'ionian', 0, 9, 9, day);
    expect(short.stats.scaleBest).toEqual({});
    expect(short.stats.days).toEqual([day]);
  });

  it('count modes sung well enough', () => {
    let p = freshProgress();
    for (const mode of ['ionian', 'aeolian', 'dorian'] as const) p = soloSung(p, mode, 0, 10, 15, day);
    expect(tier('mode-explorer', p)).toBe(1);
  });

  it('are earned in the quiz', () => {
    let p = roundFinished(freshProgress(), 3, 8, 80, day);
    expect(tier('good-ear', p)).toBe(1);
    expect(tier('perfect-round', p)).toBe(0);
    p = roundFinished(p, 4, 10, 100, day);
    expect(tier('perfect-round', p)).toBe(2);
    for (let i = 0; i < 10; i++) p = sungBack(p);
    expect(tier('sing-it-back', p)).toBe(1);
  });

  it('keep the best score of a level', () => {
    const p = roundFinished(roundFinished(freshProgress(), 2, 9, 90, day), 2, 4, 40, day);
    expect(p.stats.quizBest[2]).toEqual({ correct: 9, points: 90 });
    expect(p.stats.quizPassed).toBe(2);
  });

  it('are announced once and never taken away', () => {
    const first = award(routineFinished(freshProgress(), day));
    expect(first.awards.map((a) => a.medal.id)).toEqual(['warmed-up']);
    expect(award(first.progress).awards).toEqual([]);
    const lost = { ...first.progress, stats: freshProgress().stats };
    expect(award(lost).progress.medals['warmed-up']).toBe(1);
  });
});

describe('streaks', () => {
  it('count days in a row', () => {
    expect(streaks(['2026-10-01', '2026-10-02', '2026-10-03'], '2026-10-03')).toEqual({ current: 3, longest: 3 });
    expect(streaks(['2026-10-01', '2026-10-02'], '2026-10-03').current).toBe(2);
  });

  it('forgive one missed day a week, but not two', () => {
    expect(streaks(['2026-10-01', '2026-10-03', '2026-10-04'], '2026-10-04').current).toBe(3);
    expect(streaks(['2026-10-01', '2026-10-03', '2026-10-05'], '2026-10-05').current).toBe(1);
    expect(streaks(['2026-10-01', '2026-10-04'], '2026-10-04').current).toBe(1);
  });

  it('end after a longer gap', () => {
    expect(streaks(['2026-10-01', '2026-10-02'], '2026-10-09')).toEqual({ current: 0, longest: 2 });
  });

  it('use the singer’s own date', () => {
    expect(today(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('saved progress', () => {
  const earned = award(soloSung(held(freshProgress(), 4.5), 'ionian', 0, 14, 15, day)).progress;

  it('survives a round trip through a backup file', () => {
    expect(parseBackup(backupText(earned))).toEqual(earned);
  });

  it('rejects other files', () => {
    expect(() => parseBackup('hello')).toThrow('isn’t a Tone Scope backup');
    expect(() => parseBackup('{"progress":{}}')).toThrow('isn’t a Tone Scope backup');
  });

  it('cleans up anything odd', () => {
    const odd = sanitize({
      range: { low: 'x', high: 3 },
      settings: { tolerance: 'loose', headphones: 'yes' },
      stats: { bestHold: -4, days: ['today', day], majorKeys: [0, 0, 99], quizPassed: 40 },
      medals: { '<b>': 2, 'good-ear': 9 },
    });
    expect(odd.range).toBeNull();
    expect(odd.settings).toEqual(freshProgress().settings);
    expect(odd.stats).toMatchObject({ bestHold: 0, days: [day], majorKeys: [0], quizPassed: 10 });
    expect(odd.medals).toEqual({ 'good-ear': 3 });
    expect(sanitize(null)).toEqual(freshProgress());
  });

  it('never loses anything when a backup is restored', () => {
    const newer = award(roundFinished(freshProgress(), 7, 10, 150, '2026-10-06')).progress;
    const both = merge(newer, earned);
    expect(both.stats.quizPassed).toBe(7);
    expect(both.stats.bestHold).toBe(4.5);
    expect(both.stats.days).toEqual([day, '2026-10-06']);
    expect(both.medals).toMatchObject({ 'major-scale': 3, 'good-ear': 2 });
  });
});
