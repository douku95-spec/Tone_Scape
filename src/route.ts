// Which screen is showing, kept in the address so the back button works.
import { useSyncExternalStore } from 'react';

export const ROUTES = ['tuner', 'scales', 'warmups', 'quiz', 'medals', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

const current = (): Route => {
  const name = location.hash.slice(1);
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'tuner';
};

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export const useRoute = () => useSyncExternalStore(subscribe, current);

let moved = false;

export const go = (route: Route) => {
  moved = true;
  location.hash = route;
};

/** Returns to the screen before, or the tuner if this one was opened directly. */
export const back = () => (moved ? history.back() : go('tuner'));
