import { useEffect, useState } from 'react';

export function useCountdown(expiresAt) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return undefined;

    setNow(Date.now());
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, [expiresAt]);

  // Compute remainingMs synchronously from expiresAt so switching rooms or
  // transitioning from loading -> loaded never flickers an "Expired" state.
  const remainingMs = expiresAt ? Math.max(0, expiresAt - now) : 0;
  const isExpired = Boolean(expiresAt) && remainingMs <= 0;
  const isLow = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;

  return { remainingMs, isExpired, isLow };
}
