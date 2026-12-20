import { useEffect, useState } from 'react';

export function useCountdown(expiresAt) {
  const [remainingMs, setRemainingMs] = useState(() =>
    expiresAt ? Math.max(0, expiresAt - Date.now()) : 0
  );

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(0);
      return undefined;
    }

    const tick = () => {
      setRemainingMs(Math.max(0, expiresAt - Date.now()));
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt]);

  const isExpired = Boolean(expiresAt) && remainingMs <= 0;
  const isLow = remainingMs > 0 && remainingMs <= 5 * 60 * 1000;

  return { remainingMs, isExpired, isLow };
}
