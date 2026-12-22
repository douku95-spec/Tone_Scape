// Shows a new medal the moment it is earned. Tap to dismiss.
import { useEffect, useState } from 'react';
import { studio } from '../audio/studio';
import { TIER_NAMES, type Award } from '../progress/medals';
import { store } from '../progress/store';
import { Medal } from './Medal';

const SHOWN_MS = 4500;

export function MedalBanner() {
  const [queue, setQueue] = useState<Award[]>([]);
  const award = queue[0];
  const dismiss = () => setQueue((q) => q.slice(1));

  useEffect(() => store.onAward((awards) => setQueue((q) => [...q, ...awards])), []);

  useEffect(() => {
    if (!award) return;
    // A chime would be heard by the mic as singing, unless it goes to headphones.
    if (!studio.listening || store.progress.settings.headphones) studio.chime('medal');
    const timer = setTimeout(dismiss, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [award]);

  const single = award && award.medal.goals.length === 1;

  return (
    <div className="banner-area" role="status">
      {award && (
        <button type="button" className="banner" key={award.medal.id + award.tier} onClick={dismiss}>
          <Medal tier={single ? 3 : award.tier} />
          <strong>
            New medal: {award.medal.name}
            {!single && ` (${TIER_NAMES[award.tier - 1].toLowerCase()})`}
          </strong>
          <span className="visually-hidden">{award.medal.task}. Dismiss</span>
        </button>
      )}
    </div>
  );
}
