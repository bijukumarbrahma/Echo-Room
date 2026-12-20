import { Link } from 'react-router-dom';

export function Logo({ to = '/', size = 'md', showWordmark = true }) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-sm' : 'text-[15px]';

  const mark = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#111111" />
        <circle cx="16" cy="16" r="3.6" fill="#8B5CF6" />
        <circle
          cx="16"
          cy="16"
          r="8.2"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeOpacity="0.8"
        />
        <circle
          cx="16"
          cy="16"
          r="12.2"
          stroke="#FFFFFF"
          strokeWidth="1"
          strokeOpacity="0.28"
        />
      </svg>
      {showWordmark && (
        <span className={`${textSize} font-semibold tracking-tight text-[#111111]`}>
          EchoRoom
        </span>
      )}
    </span>
  );

  if (!to) return mark;
  return (
    <Link to={to} className="inline-flex items-center rounded-md focus-visible:outline-offset-4">
      {mark}
    </Link>
  );
}
