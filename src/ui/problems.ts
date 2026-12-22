import type { MicProblem } from '../audio/mic';

/** What went wrong with the mic, and how to fix it. */
export const PROBLEMS: Record<MicProblem | 'lost', [string, string]> = {
  insecure: ['The mic needs a secure page', 'Open this app from an address that starts with https.'],
  blocked: ['The mic is blocked', 'Allow the microphone for this site in your browser settings, then try again.'],
  missing: ['No microphone found', 'Connect one, then try again.'],
  busy: ['Another app is using the mic', 'Close it, then try again.'],
  lost: ['The mic was interrupted', 'Try again to carry on.'],
  failed: ['The mic didn’t start', 'Try again.'],
};

export const PRIVACY = 'Your voice stays on this device. Nothing is recorded or sent.';
