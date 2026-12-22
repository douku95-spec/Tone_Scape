import type { ReactNode } from 'react';
import { go } from '../route';

export function Header({ title, onBack, backLabel = 'Back', children }: { title: string; onBack?: () => void; backLabel?: string; children?: ReactNode }) {
  return (
    <header>
      {onBack && (
        <button type="button" className="icon-button back" onClick={onBack} aria-label={backLabel}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      <h1>{title}</h1>
      <div className="header-actions">
        {children}
        {!onBack && (
          <button type="button" className="icon-button" onClick={() => go('settings')} aria-label="Settings and help">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
              <circle cx="15" cy="7" r="2.5" />
              <circle cx="9" cy="17" r="2.5" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
