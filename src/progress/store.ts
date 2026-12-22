// The one copy of the singer's progress, saved in the browser on this device.
import { useSyncExternalStore } from 'react';
import { Observable } from '../util/observable';
import { award, type Award } from './medals';
import { merge, sanitize, type Progress, type Settings } from './model';

const KEY = 'tone-scope:progress';

function load(): Progress {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return sanitize(null);
  }
}

class ProgressStore extends Observable<{ progress: Progress; saveFailed: boolean }> {
  private awardListeners = new Set<(awards: Award[]) => void>();

  constructor() {
    super({ progress: load(), saveFailed: false });
    // Ask the browser not to clear the data when space runs low.
    void navigator.storage?.persist?.().catch(() => {});
  }

  get progress() {
    return this.state.progress;
  }

  /** Applies a change, awards any medals it earns and saves. */
  update(change: (p: Progress) => Progress) {
    const changed = change(this.progress);
    if (changed === this.progress) return;
    const { progress, awards } = award(changed);
    let saveFailed = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      saveFailed = true;
    }
    this.set({ progress, saveFailed });
    if (awards.length) this.awardListeners.forEach((listener) => listener(awards));
  }

  setSettings(change: Partial<Settings>) {
    this.update((p) => ({ ...p, settings: { ...p.settings, ...change } }));
  }

  restore(backup: Progress) {
    this.update((p) => merge(p, backup));
  }

  onAward(listener: (awards: Award[]) => void) {
    this.awardListeners.add(listener);
    return () => void this.awardListeners.delete(listener);
  }
}

export const store = new ProgressStore();

export const useProgress = () => useSyncExternalStore(store.subscribe, store.getState).progress;
