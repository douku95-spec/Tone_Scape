/** State that React can follow with useSyncExternalStore. */
export class Observable<S extends object> {
  private listeners = new Set<() => void>();

  constructor(protected state: S) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getState = () => this.state;

  protected set(change: Partial<S>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }
}
