// Settings, backup, install, help, privacy and credits.
import { useRef, useState, useSyncExternalStore } from 'react';
import { studio } from '../audio/studio';
import { InstallSteps } from '../install/InstallSteps';
import { PRESETS } from '../music/range';
import { TOLERANCES, type Tolerance } from '../pitch/judge';
import { labelOf } from '../pitch/notes';
import { readBackup, saveBackup } from '../progress/backup';
import { store, useProgress } from '../progress/store';
import { saveRange } from '../range/RangeCheck';
import { back } from '../route';
import { TOLERANCE_NAMES } from '../tuner/TunerScreen';
import { Choice } from '../ui/Choice';
import { Header } from '../ui/Header';
import { PRIVACY } from '../ui/problems';
import { CAUTION } from '../warmups/WarmupScreen';

const SOURCE = { check: 'from your range check', low: 'low voice preset', high: 'high voice preset' };

export function SettingsScreen({ onCheckRange }: { onCheckRange: () => void }) {
  const progress = useProgress();
  const { saveFailed } = useSyncExternalStore(store.subscribe, store.getState);
  const { settings } = progress;
  const range = progress.range!;
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  async function restore(chosen: File | undefined) {
    if (!chosen) return;
    try {
      store.restore(await readBackup(chosen));
      setMessage({ text: 'Backup restored. Your medals and best scores are here.' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'That file couldn’t be read.', bad: true });
    }
    // Lets the same file be chosen again.
    if (file.current) file.current.value = '';
  }

  return (
    <>
      <Header title="Settings and help" onBack={back} />
      <div className="scroll settings">
        <section>
          <h2 className="label">Your range</h2>
          <p>
            <strong>
              {labelOf(range.low)} to {labelOf(range.high)}
            </strong>{' '}
            <span className="aka">{SOURCE[range.source]}</span>
          </p>
          <div className="chips">
            <button
              type="button"
              onClick={() => {
                studio.context();
                onCheckRange();
              }}
            >
              Check again
            </button>
            <button type="button" aria-pressed={range.source === 'low'} onClick={() => saveRange(PRESETS.low)}>
              Low voice
            </button>
            <button type="button" aria-pressed={range.source === 'high'} onClick={() => saveRange(PRESETS.high)}>
              High voice
            </button>
          </div>
        </section>

        <section>
          <h2 className="label">How close counts as on pitch</h2>
          <Choice
            label="How close counts as on pitch"
            value={settings.tolerance}
            options={(Object.keys(TOLERANCES) as Tolerance[]).map((t) => [t, TOLERANCE_NAMES[t]])}
            onChange={(tolerance) => store.setSettings({ tolerance })}
          />
          <p className="note-text">
            Within {TOLERANCES[settings.tolerance]} cents. There are 100 cents between one piano key and the next.
          </p>
        </section>

        <section>
          <h2 className="label">Note names in scales and warm-ups</h2>
          <Choice
            label="Note names"
            value={settings.noteNames}
            options={[
              ['letters', 'C D E'],
              ['solfege', 'Do re mi'],
            ]}
            onChange={(noteNames) => store.setSettings({ noteNames })}
          />
          {settings.noteNames === 'solfege' && <p className="note-text">Do is always the first note of the scale.</p>}
        </section>

        <section>
          <h2 className="label">Scale speed</h2>
          <Choice
            label="Scale speed"
            value={settings.speed}
            options={[
              ['slow', 'Slow'],
              ['medium', 'Medium'],
              ['fast', 'Fast'],
            ]}
            onChange={(speed) => store.setSettings({ speed })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={settings.headphones}
              onChange={(e) => store.setSettings({ headphones: e.target.checked })}
            />
            <span>
              I’m wearing headphones
              <small>In Echo, the note keeps sounding while you sing it.</small>
            </span>
          </label>
        </section>

        <section>
          <h2 className="label">Backup</h2>
          <p>Your progress is saved in this browser only. Keep a copy in case it gets cleared.</p>
          {saveFailed && (
            <p className="warning" role="alert">
              This browser isn’t saving progress. Private browsing can cause this. Save a backup before you leave.
            </p>
          )}
          <div className="pair">
            <button type="button" className="button" onClick={() => void saveBackup(progress)}>
              Save a backup
            </button>
            <button type="button" className="button" onClick={() => file.current?.click()}>
              Restore
            </button>
          </div>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Backup file to restore"
            onChange={(e) => void restore(e.target.files?.[0])}
          />
          {message && (
            <p className={message.bad ? 'warning' : 'note-text'} role="status">
              {message.text}
            </p>
          )}
        </section>

        <section>
          <h2 className="label">Install</h2>
          <InstallSteps />
        </section>

        <section>
          <h2 className="label">Help</h2>
          <dl className="help">
            <dt>On pitch</dt>
            <dd>You’re on the note. Keep it there.</dd>
            <dt>Sharp ↓</dt>
            <dd>A little high. Ease down.</dd>
            <dt>Flat ↑</dt>
            <dd>A little low. Lift up.</dd>
            <dt>No reading?</dt>
            <dd>
              Sing on “ah” or “oo”, hold the phone about a forearm away, and find a quieter spot. Whispers and very
              breathy sounds have no pitch to measure.
            </dd>
          </dl>
          <p className="warning">{CAUTION}</p>
        </section>

        <section>
          <h2 className="label">Privacy</h2>
          <p>{PRIVACY}</p>
          <p>There are no accounts, adverts or tracking. A backup file goes only where you put it.</p>
        </section>

        <section>
          <h2 className="label">Credits</h2>
          <p>
            Piano: Salamander Grand Piano by Alexander Holm (CC BY 3.0), trimmed. Voice examples: VocalSet by Wilkins,
            Seetharaman, Wahl and Pardo (CC BY 4.0), edited; the siren is re-pitched. Pitch detection: pitchy (MIT).
            Typeface: Hanken Grotesk (OFL).
          </p>
          <p>
            <a href="sounds/CREDITS.txt" target="_blank" rel="noreferrer">
              Full sound credits
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
