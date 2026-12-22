// What kind of device this is, and whether the app can be added to the home screen.
import { Observable } from '../util/observable';

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  // iPads say they are Macs, but Macs have no touch screen.
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

type InstallEvent = Event & { prompt: () => Promise<void> };

/** Holds on to the browser's offer to install, which arrives once, early. */
class Installer extends Observable<{ offer: InstallEvent | null }> {
  constructor() {
    super({ offer: null });
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.set({ offer: event as InstallEvent });
    });
    window.addEventListener('appinstalled', () => this.set({ offer: null }));
  }

  async install() {
    await this.state.offer?.prompt();
    this.set({ offer: null });
  }
}

export const installer = typeof window === 'undefined' ? null : new Installer();
