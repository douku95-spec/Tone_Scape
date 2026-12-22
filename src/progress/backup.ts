// Saving progress to a file, and reading it back.
import { isIOS } from '../install/platform';
import { sanitize, type Progress } from './model';
import { today } from './streak';

const APP = 'tone-scope';
const MOST_BYTES = 1_000_000;

export function backupText(progress: Progress): string {
  return JSON.stringify({ app: APP, savedAt: new Date().toISOString(), progress }, null, 2);
}

export function parseBackup(text: string): Progress {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t a Tone Scope backup.');
  }
  const file = data as { app?: unknown; progress?: unknown } | null;
  if (file?.app !== APP || !file.progress) throw new Error('That file isn’t a Tone Scope backup.');
  return sanitize(file.progress);
}

export async function readBackup(file: File): Promise<Progress> {
  if (file.size > MOST_BYTES) throw new Error('That file is too big to be a Tone Scope backup.');
  return parseBackup(await file.text());
}

export async function saveBackup(progress: Progress): Promise<void> {
  const name = `tone-scope-backup-${today()}.json`;
  const file = new File([backupText(progress)], name, { type: 'application/json' });

  // iPhones save files most reliably through the share sheet.
  if (isIOS() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
