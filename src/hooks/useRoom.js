import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRoomState, getRoomMembership } from '../services/roomService';

const POLL_INTERVAL_MS = 1200;

export function useRoom(roomId, { poll = true } = {}) {
  const [room, setRoom] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [error, setError] = useState('');
  const inFlightRef = useRef(false);

  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      if (!roomId) {
        setLoading(false);
        setNotFound(true);
        return;
      }
      if (inFlightRef.current && silent) return;
      inFlightRef.current = true;

      try {
        const localMembership = getRoomMembership(roomId);
        setMembership(localMembership);

        const result = await fetchRoomState(roomId);

        if (result.status === 'not_found') {
          setRoom(null);
          setNotFound(true);
          setIsMember(false);
          setConnectionStatus('connected');
          setError('');
        } else if (result.status === 'error') {
          setConnectionStatus('error');
          setError(result.error || 'Connection error.');
        } else if (result.status === 'not_member') {
          setRoom(result.room);
          setNotFound(false);
          setIsMember(false);
          setConnectionStatus('connected');
          setError('');
        } else {
          setRoom((prev) => {
            const incoming = result.room;
            if (!prev || prev.id !== incoming.id) return incoming;
            const pendingTemps = (prev.messages || []).filter((m) =>
              String(m.id).startsWith('temp_')
            );
            if (pendingTemps.length === 0) return incoming;
            return {
              ...incoming,
              messages: [...(incoming.messages || []), ...pendingTemps],
            };
          });
          setNotFound(false);
          setIsMember(true);
          setConnectionStatus('connected');
          setError('');
        }
      } catch {
        setConnectionStatus('error');
        setError('Unable to reach server. Retrying…');
      } finally {
        inFlightRef.current = false;
        setLoading(false);
      }
    },
    [roomId]
  );

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError('');
    setConnectionStatus('connecting');
    refresh({ silent: false });

    if (!poll) return undefined;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refresh({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh({ silent: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [poll, refresh]);

  return {
    room,
    setRoom,
    membership,
    loading,
    notFound,
    isMember,
    connectionStatus,
    error,
    refresh,
  };
}
