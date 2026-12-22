// A one-time suggestion to install, so progress isn't lost.
import { store, useProgress } from '../progress/store';
import { InstallSteps, useCanInstall } from './InstallSteps';

export function InstallCard() {
  const { seen } = useProgress();
  const canInstall = useCanInstall();
  if (!canInstall || seen.install) return null;

  return (
    <aside className="card install-card" aria-label="Install Tone Scope">
      <div className="card-head">
        <h2>Keep your progress</h2>
        <button
          type="button"
          className="text-button"
          onClick={() => store.update((p) => ({ ...p, seen: { ...p.seen, install: true } }))}
        >
          Not now
        </button>
      </div>
      <InstallSteps />
    </aside>
  );
}
