// The shell: which screen is showing, the tabs, and the first-run welcome.
import { useEffect, useState } from 'react';
import { studio } from './audio/studio';
import { MedalBanner } from './medals/MedalBanner';
import { MedalsScreen } from './medals/MedalsScreen';
import { useProgress } from './progress/store';
import { QuizScreen } from './quiz/QuizScreen';
import { RangeCheck } from './range/RangeCheck';
import { Welcome } from './range/Welcome';
import { go, useRoute, type Route } from './route';
import { ScalesScreen } from './scales/ScalesScreen';
import { SettingsScreen } from './settings/SettingsScreen';
import { TunerScreen } from './tuner/TunerScreen';
import { WarmupScreen } from './warmups/WarmupScreen';

const TABS: [Route, string, string][] = [
  ['tuner', 'Tuner', 'M4 14a8 8 0 1116 0M12 14l4-5M4 19h16'],
  ['scales', 'Scales', 'M4 20h4v-4h4v-4h4V8h4'],
  ['warmups', 'Warm-ups', 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-3 2-4 2-6 2 1 3 2 3 4'],
  ['quiz', 'Quiz', 'M9 18V5l10-2v13M9 18a3 2.5 0 11-6 0 3 2.5 0 016 0zM19 16a3 2.5 0 11-6 0 3 2.5 0 016 0z'],
  ['medals', 'Medals', 'M8 3l4 7 4-7M12 10a5.5 5.5 0 100 11 5.5 5.5 0 000-11z'],
];

export function App() {
  const route = useRoute();
  const progress = useProgress();
  const [checking, setChecking] = useState(false);

  useEffect(() => studio.preload(), []);

  let screen;
  if (checking) screen = <RangeCheck onDone={() => setChecking(false)} onCancel={() => setChecking(false)} />;
  else if (!progress.range) screen = <Welcome onCheck={() => setChecking(true)} />;
  else if (route === 'scales') screen = <ScalesScreen />;
  else if (route === 'warmups') screen = <WarmupScreen />;
  else if (route === 'quiz') screen = <QuizScreen />;
  else if (route === 'medals') screen = <MedalsScreen />;
  else if (route === 'settings') screen = <SettingsScreen onCheckRange={() => setChecking(true)} />;
  else screen = <TunerScreen />;

  const tabs = !checking && progress.range;

  return (
    <div className="app">
      <main className="screen">{screen}</main>
      {tabs && (
        <nav className="tabs" aria-label="Sections">
          {TABS.map(([name, label, icon]) => (
            <button key={name} type="button" aria-current={route === name ? 'page' : undefined} onClick={() => go(name)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
            </button>
          ))}
        </nav>
      )}
      <MedalBanner />
    </div>
  );
}
