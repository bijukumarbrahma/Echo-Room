import { useCallback, useEffect, useState } from 'react';
import {
  getRoomById,
  getRoomMembership,
  subscribeToRooms,
} from '../services/roomService';

export function useRoom(roomId) {
  const [room, setRoom] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    const foundRoom = getRoomById(roomId);
    const foundMembership = roomId ? getRoomMembership(roomId) : null;
    setRoom(foundRoom);
    setMembership(foundMembership);
    setLoading(false);
  }, [roomId]);

  useEffect(() => {
    setLoading(true);
    refresh();
    const unsubscribe = subscribeToRooms(refresh);
    // Periodically sweep expiring messages even without user interaction
    const interval = window.setInterval(refresh, 5000);
    return () => {
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [refresh]);

  return { room, membership, loading, refresh };
}
