import { useCallback, useEffect, useState } from 'react';
import { getSocketClient, isBackendConfigured, SOCKET_EVENTS } from '../services/socketClient';

/**
 * Socket.IO client hook ready for backend integration.
 * When VITE_SOCKET_URL is unset, it stays in explicit 'preview' mode
 * instead of pretending mock data is a live socket connection.
 */
export function useSocket(roomId, username) {
  const backendReady = isBackendConfigured();
  const [status, setStatus] = useState(backendReady ? 'connecting' : 'preview');

  useEffect(() => {
    if (!backendReady || !roomId) {
      setStatus('preview');
      return undefined;
    }

    const socket = getSocketClient();
    if (!socket) return undefined;

    const handleConnect = () => {
      setStatus('connected');
      socket.emit(SOCKET_EVENTS.JOIN_ROOM, { roomId, username });
    };

    const handleDisconnect = () => setStatus('disconnected');
    const handleError = () => setStatus('error');

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleError);

    if (!socket.connected) {
      socket.connect();
    } else {
      handleConnect();
    }

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleError);
    };
  }, [backendReady, roomId, username]);

  const emitTyping = useCallback(
    (isTyping) => {
      if (!backendReady || !roomId) return;
      const socket = getSocketClient();
      if (!socket?.connected) return;
      socket.emit(isTyping ? SOCKET_EVENTS.TYPING_START : SOCKET_EVENTS.TYPING_STOP, {
        roomId,
        username,
      });
    },
    [backendReady, roomId, username]
  );

  return {
    connectionStatus: status,
    isLiveSocket: status === 'connected',
    emitTyping,
  };
}
