import { io } from 'socket.io-client';

/**
 * Contract of events expected from the future Node.js + Socket.IO backend.
 * Keeping these centralized ensures a seamless switch from local preview mode.
 */
export const SOCKET_EVENTS = {
  JOIN_ROOM: 'room:join',
  LEAVE_ROOM: 'room:leave',
  SEND_MESSAGE: 'message:send',
  RECEIVE_MESSAGE: 'message:received',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  PARTICIPANTS_UPDATED: 'participants:updated',
  ROOM_UPDATED: 'room:updated',
  ROOM_DESTROYED: 'room:destroyed',
  ERROR: 'room:error',
};

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let socketInstance = null;

/**
 * Returns a lazy Socket.IO client instance when VITE_SOCKET_URL is configured.
 * Returns null in local preview mode so the frontend never makes failed polling requests.
 */
export function getSocketClient() {
  if (!SOCKET_URL) return null;

  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }

  return socketInstance;
}

export function isBackendConfigured() {
  return Boolean(SOCKET_URL);
}
