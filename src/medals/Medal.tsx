/** A medal on its ribbon: bronze, silver or gold, or an empty outline. */
export function Medal({ tier }: { tier: number }) {
  return (
    <svg className="medal" data-tier={tier} viewBox="0 0 48 56" aria-hidden="true">
      <path className="ribbon" d="M10 2h11l7 20h-11zM38 2H27l-7 20h11z" />
      <circle className="disc" cx="24" cy="36" r="17" />
      <path className="star" d="M24 27l2.6 5.6 6 .7-4.4 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.4-4.2 6-.7z" />
    </svg>
  );
}
