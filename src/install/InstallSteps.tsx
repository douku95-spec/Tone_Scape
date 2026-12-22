// How to add Tone Scope to the home screen on this device, and why.
import { useSyncExternalStore } from 'react';
import { saveBackup } from '../progress/backup';
import type { Progress } from '../progress/model';
import { useProgress } from '../progress/store';
import { installer, isInstalled, isIOS } from './platform';

/** True when there is anything that an install on an iPhone would leave behind. */
export const hasProgress = (p: Progress) => p.stats.days.length > 0 || Object.keys(p.medals).length > 0;

export function useCanInstall() {
  const { offer } = useSyncExternalStore(installer!.subscribe, installer!.getState);
  if (isInstalled()) return false;
  return offer !== null || isIOS();
}

export function InstallSteps() {
  const progress = useProgress();
  const { offer } = useSyncExternalStore(installer!.subscribe, installer!.getState);

  if (isInstalled()) return <p>Tone Scope is installed on this device.</p>;
  if (offer) {
    return (
      <button type="button" className="button" onClick={() => void installer!.install()}>
        Install Tone Scope
      </button>
    );
  }
  if (!isIOS()) return <p>Use your browser’s menu to add this page to your home screen.</p>;

  return (
    <>
      <p>
        In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Safari can delete saved progress
        after a week away; the installed app keeps its own.
      </p>
      {hasProgress(progress) && (
        <>
          <p>The installed app starts empty. Save a backup here first, then restore it there from Settings.</p>
          <button type="button" className="button" onClick={() => void saveBackup(progress)}>
            Save a backup
          </button>
        </>
      )}
    </>
  );
}
