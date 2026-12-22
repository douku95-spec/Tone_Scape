// The medal shelf: what has been earned, what comes next, and the daily streak.
import { MEDALS, TIER_NAMES, tierFor } from '../progress/medals';
import { useProgress } from '../progress/store';
import { streaks, today } from '../progress/streak';
import { Header } from '../ui/Header';
import { Medal } from './Medal';

export function MedalsScreen() {
  const progress = useProgress();
  const { current, longest } = streaks(progress.stats.days, today());
  // What was awarded stays awarded, whatever the numbers say now.
  const tierOf = (m: (typeof MEDALS)[number]) => Math.max(tierFor(m, progress), progress.medals[m.id] ?? 0);
  const earned = MEDALS.filter((m) => tierOf(m) > 0).length;

  return (
    <>
      <Header title="Medals" />
      <div className="scroll">
        <dl className="totals">
          <div>
            <dt>Medals</dt>
            <dd>
              {earned}
              <small> of {MEDALS.length}</small>
            </dd>
          </div>
          <div>
            <dt>Days in a row</dt>
            <dd>{current}</dd>
          </div>
          <div>
            <dt>Longest</dt>
            <dd>{longest}</dd>
          </div>
        </dl>
        <p className="note-text">
          A day counts when you finish a warm-up, a solo or echo scale, or a quiz round. Missing one day a week doesn’t
          break the run.
        </p>

        <ul className="shelf">
          {MEDALS.map((medal) => {
            const tier = tierOf(medal);
            const max = medal.goals.length;
            const next = tier < max ? tier : null;
            const single = max === 1;
            return (
              <li key={medal.id} data-tier={tier} data-locked={tier === 0 || undefined}>
                <Medal tier={single && tier ? 3 : tier} />
                <div>
                  <h2>
                    {medal.name}
                    {tier > 0 && !single && <span className="aka"> {TIER_NAMES[tier - 1]}</span>}
                  </h2>
                  <p>{medal.task}</p>
                  {next === null ? (
                    <p className="change">Complete</p>
                  ) : (
                    <p className="change">
                      {tier > 0 ? 'Next' : 'Locked'}
                      {!single && ` · ${TIER_NAMES[next]}: ${medal.goalLabels[next]}`}
                      {` · ${medal.progress(medal.value(progress))}`}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
