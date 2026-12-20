import { SAMPLE_ROOM_ID, STORAGE_KEYS } from '../constants/room';
import { generateId, generateRoomId } from '../utils/id';
import { readStorage, removeStorage, writeStorage } from '../utils/storage';

const ROOMS_CHANGED_EVENT = 'echoroom:rooms-changed';

function normalizeRoomId(roomId = '') {
  return String(roomId).toLowerCase().trim();
}

function notifyRoomsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ROOMS_CHANGED_EVENT));
  }
}

export function subscribeToRooms(callback) {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(ROOMS_CHANGED_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(ROOMS_CHANGED_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

function createSampleRoom() {
  const now = Date.now();
  const minute = 60 * 1000;

  return {
    id: SAMPLE_ROOM_ID,
    name: 'Product Sync',
    createdAt: now - 22 * minute,
    durationMinutes: 360,
    expiresAt: now + 338 * minute,
    maxParticipants: 10,
    hasPassword: false,
    password: '',
    isLocked: false,
    allowNewParticipants: true,
    messageExpirationMinutes: 0,
    ownerId: 'p_sample_owner',
    isSample: true,
    participants: [
      {
        id: 'p_sample_owner',
        username: 'QuietHarbor14',
        isOwner: true,
        isMock: true,
        isOnline: true,
        joinedAt: now - 22 * minute,
      },
      {
        id: 'p_sample_2',
        username: 'SilverReed42',
        isOwner: false,
        isMock: true,
        isOnline: true,
        joinedAt: now - 17 * minute,
      },
      {
        id: 'p_sample_3',
        username: 'SubtlePrism08',
        isOwner: false,
        isMock: true,
        isOnline: true,
        joinedAt: now - 12 * minute,
      },
      {
        id: 'p_sample_4',
        username: 'CalmKestrel71',
        isOwner: false,
        isMock: true,
        isOnline: false,
        joinedAt: now - 19 * minute,
      },
    ],
    messages: [
      {
        id: 'm_sys_1',
        type: 'system',
        text: 'Room created. Messages are temporary and leave no account history.',
        createdAt: now - 22 * minute,
      },
      {
        id: 'm_sample_1',
        type: 'user',
        senderId: 'p_sample_owner',
        senderName: 'QuietHarbor14',
        senderIsOwner: true,
        text: 'Welcome in. We can wrap the Q3 release notes here before the room clears automatically.',
        createdAt: now - 16 * minute,
        expiresAt: null,
        attachment: null,
      },
      {
        id: 'm_sample_2',
        type: 'user',
        senderId: 'p_sample_2',
        senderName: 'SilverReed42',
        senderIsOwner: false,
        text: 'Sounds good. No login required keeps external review threads way lighter.',
        createdAt: now - 14 * minute,
        expiresAt: null,
        attachment: null,
      },
      {
        id: 'm_sample_3',
        type: 'user',
        senderId: 'p_sample_3',
        senderName: 'SubtlePrism08',
        senderIsOwner: false,
        text: 'Just verified the mobile drawer and countdown timer. Ready to share the link whenever.',
        createdAt: now - 8 * minute,
        expiresAt: null,
        attachment: null,
      },
      {
        id: 'm_sample_4',
        type: 'user',
        senderId: 'p_sample_owner',
        senderName: 'QuietHarbor14',
        senderIsOwner: true,
        text: 'Perfect. Remember this frontend is running in local preview mode—connect a Socket.IO server when ready for live multi-user sync.',
        createdAt: now - 3 * minute,
        expiresAt: null,
        attachment: null,
      },
    ],
  };
}

function purgeExpiredMessages(room, now = Date.now()) {
  const validMessages = (room.messages || []).filter(
    (msg) => !msg.expiresAt || msg.expiresAt > now
  );
  return {
    changed: validMessages.length !== (room.messages || []).length,
    messages: validMessages,
  };
}

function loadRawRooms() {
  const stored = readStorage(STORAGE_KEYS.rooms, null);
  const now = Date.now();

  if (!stored || typeof stored !== 'object') {
    const seeded = { [SAMPLE_ROOM_ID]: createSampleRoom() };
    writeStorage(STORAGE_KEYS.rooms, seeded);
    return seeded;
  }

  let dirty = false;
  const cleaned = {};

  Object.entries(stored).forEach(([id, room]) => {
    if (!room || !room.id) {
      dirty = true;
      return;
    }
    if (room.expiresAt && room.expiresAt <= now) {
      // Refresh sample room if it expires so landing/join demos stay usable
      if (room.id === SAMPLE_ROOM_ID) {
        cleaned[id] = createSampleRoom();
        dirty = true;
      } else {
        dirty = true;
      }
      return;
    }
    const { changed, messages } = purgeExpiredMessages(room, now);
    if (changed) {
      cleaned[id] = { ...room, messages };
      dirty = true;
    } else {
      cleaned[id] = room;
    }
  });

  if (!cleaned[SAMPLE_ROOM_ID]) {
    cleaned[SAMPLE_ROOM_ID] = createSampleRoom();
    dirty = true;
  }

  if (dirty) {
    writeStorage(STORAGE_KEYS.rooms, cleaned);
  }

  return cleaned;
}

function saveRawRooms(rooms) {
  const ok = writeStorage(STORAGE_KEYS.rooms, rooms);
  if (ok) {
    notifyRoomsChanged();
  }
  return ok;
}

export function getSession() {
  return readStorage(STORAGE_KEYS.session, { userId: generateId('usr'), memberships: {} });
}

export function ensureSession() {
  const existing = readStorage(STORAGE_KEYS.session, null);
  if (existing && existing.userId) {
    return {
      userId: existing.userId,
      memberships: existing.memberships || {},
    };
  }
  const fresh = { userId: generateId('usr'), memberships: {} };
  writeStorage(STORAGE_KEYS.session, fresh);
  return fresh;
}

export function getRoomMembership(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return null;
  const session = ensureSession();
  return session.memberships[normalizedId] || null;
}

export function setRoomMembership(roomId, membership) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return;
  const session = ensureSession();
  session.memberships[normalizedId] = membership;
  writeStorage(STORAGE_KEYS.session, session);
}

export function clearRoomMembership(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return;
  const session = ensureSession();
  delete session.memberships[normalizedId];
  writeStorage(STORAGE_KEYS.session, session);
}

export function isExistingParticipant(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return false;
  const room = getRoomById(normalizedId);
  if (!room) return false;
  const session = ensureSession();
  return (room.participants || []).some((p) => p.id === session.userId);
}

/**
 * List active rooms stored locally in this browser (for quick preview access).
 */
export function listActiveRooms() {
  const rooms = loadRawRooms();
  return Object.values(rooms)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .map((room) => ({
      id: room.id,
      name: room.name,
      hasPassword: Boolean(room.hasPassword),
      isLocked: Boolean(room.isLocked),
      allowNewParticipants: room.allowNewParticipants !== false,
      participantCount: room.participants.filter((p) => p.isOnline).length,
      maxParticipants: room.maxParticipants,
      expiresAt: room.expiresAt,
      isSample: Boolean(room.isSample),
    }));
}

export function getRoomById(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return null;
  const rooms = loadRawRooms();
  return rooms[normalizedId] || null;
}

export function getRoomPreview(roomId) {
  const room = getRoomById(roomId);
  if (!room) return null;
  const session = ensureSession();
  const isReturningMember = (room.participants || []).some(
    (p) => p.id === session.userId
  );
  return {
    id: room.id,
    name: room.name,
    hasPassword: Boolean(room.hasPassword),
    isReturningMember,
    isLocked: Boolean(room.isLocked),
    allowNewParticipants: room.allowNewParticipants !== false,
    participantCount: room.participants.filter((p) => p.isOnline).length,
    maxParticipants: room.maxParticipants,
    expiresAt: room.expiresAt,
    isExpired: room.expiresAt <= Date.now(),
    isSample: Boolean(room.isSample),
  };
}

export function createRoom({
  name,
  username,
  durationMinutes = 60,
  maxParticipants = 10,
  password = '',
}) {
  const rooms = loadRawRooms();
  let roomId = generateRoomId();
  while (rooms[roomId]) {
    roomId = generateRoomId();
  }

  const now = Date.now();
  const session = ensureSession();
  const ownerId = session.userId;
  const cleanName = name.trim();
  const cleanUsername = username.trim();
  const cleanPassword = (password || '').trim();

  const newRoom = {
    id: roomId,
    name: cleanName,
    createdAt: now,
    durationMinutes: Number(durationMinutes),
    expiresAt: now + Number(durationMinutes) * 60 * 1000,
    maxParticipants: Number(maxParticipants),
    hasPassword: cleanPassword.length > 0,
    password: cleanPassword,
    isLocked: false,
    allowNewParticipants: true,
    messageExpirationMinutes: 0,
    ownerId,
    isSample: false,
    participants: [
      {
        id: ownerId,
        username: cleanUsername,
        isOwner: true,
        isMock: false,
        isOnline: true,
        joinedAt: now,
      },
    ],
    messages: [
      {
        id: generateId('msg'),
        type: 'system',
        text: `${cleanUsername} created this room. It will automatically expire in ${
          durationMinutes >= 60 ? `${durationMinutes / 60} hour${durationMinutes === 60 ? '' : 's'}` : `${durationMinutes} minutes`
        }.`,
        createdAt: now,
      },
    ],
  };

  rooms[roomId] = newRoom;
  saveRawRooms(rooms);

  setRoomMembership(roomId, {
    participantId: ownerId,
    username: cleanUsername,
    isOwner: true,
    joinedAt: now,
  });

  return newRoom;
}

export function validateAndJoinRoom({ roomId, username, password = '' }) {
  const rooms = loadRawRooms();
  const normalizedId = (roomId || '').toLowerCase().trim();
  const room = rooms[normalizedId];

  if (!room) {
    return { ok: false, error: 'Room not found in this browser. Check the room ID or create a new room.' };
  }

  if (room.expiresAt <= Date.now()) {
    return { ok: false, error: 'This room has expired and is no longer available.' };
  }

  const session = ensureSession();
  const existingParticipant = room.participants.find((p) => p.id === session.userId);

  if (!existingParticipant) {
    if (room.isLocked) {
      return { ok: false, error: 'This room is currently locked by the owner.' };
    }
    if (room.allowNewParticipants === false) {
      return { ok: false, error: 'New participants are currently disabled for this room.' };
    }
    const onlineCount = room.participants.filter((p) => p.isOnline).length;
    if (onlineCount >= room.maxParticipants) {
      return { ok: false, error: 'This room has reached its maximum participant limit.' };
    }
  }

  if (room.hasPassword && !existingParticipant) {
    if (!password) {
      return { ok: false, error: 'This room requires a password.', needsPassword: true };
    }
    if (password !== room.password) {
      return { ok: false, error: 'Incorrect room password. Please try again.', needsPassword: true };
    }
  }

  const cleanUsername = username.trim();
  const now = Date.now();

  let updatedParticipants;
  let isOwner = false;

  if (existingParticipant) {
    isOwner = Boolean(existingParticipant.isOwner);
    updatedParticipants = room.participants.map((p) =>
      p.id === session.userId ? { ...p, username: cleanUsername, isOnline: true } : p
    );
  } else {
    updatedParticipants = [
      ...room.participants,
      {
        id: session.userId,
        username: cleanUsername,
        isOwner: false,
        isMock: false,
        isOnline: true,
        joinedAt: now,
      },
    ];
  }

  const systemNotice = existingParticipant
    ? null
    : {
        id: generateId('msg'),
        type: 'system',
        text: `${cleanUsername} joined the room.`,
        createdAt: now,
      };

  rooms[normalizedId] = {
    ...room,
    participants: updatedParticipants,
    messages: systemNotice ? [...room.messages, systemNotice] : room.messages,
  };

  const saved = saveRawRooms(rooms);
  if (!saved) {
    return {
      ok: false,
      error: 'Unable to save room session in this browser (storage may be full or blocked).',
    };
  }

  setRoomMembership(normalizedId, {
    participantId: session.userId,
    username: cleanUsername,
    isOwner,
    joinedAt: existingParticipant?.joinedAt || now,
  });

  return { ok: true, room: rooms[normalizedId] };
}

export function addMessage(roomId, { senderId, senderName, senderIsOwner, text, attachment = null }) {
  const normalizedId = normalizeRoomId(roomId);
  const rooms = loadRawRooms();
  const room = rooms[normalizedId];
  if (!room) return null;

  const now = Date.now();
  const msgExpiryMinutes = Number(room.messageExpirationMinutes || 0);
  const message = {
    id: generateId('msg'),
    type: 'user',
    senderId,
    senderName,
    senderIsOwner: Boolean(senderIsOwner),
    text: (text || '').trim(),
    attachment,
    createdAt: now,
    expiresAt: msgExpiryMinutes > 0 ? now + msgExpiryMinutes * 60 * 1000 : null,
  };

  rooms[normalizedId] = {
    ...room,
    messages: [...room.messages, message],
  };

  saveRawRooms(rooms);
  return message;
}

export function addSystemMessage(roomId, text) {
  const normalizedId = normalizeRoomId(roomId);
  const rooms = loadRawRooms();
  const room = rooms[normalizedId];
  if (!room) return null;

  const message = {
    id: generateId('msg'),
    type: 'system',
    text,
    createdAt: Date.now(),
  };

  rooms[normalizedId] = {
    ...room,
    messages: [...room.messages, message],
  };
  saveRawRooms(rooms);
  return message;
}

export function updateRoomSettings(roomId, updates, actorName = 'Room owner') {
  const normalizedId = normalizeRoomId(roomId);
  const rooms = loadRawRooms();
  const room = rooms[normalizedId];
  if (!room) return null;

  const now = Date.now();
  const next = { ...room };
  const notices = [];

  if (typeof updates.name === 'string' && updates.name.trim() && updates.name.trim() !== room.name) {
    next.name = updates.name.trim();
    notices.push(`${actorName} renamed the room to "${next.name}".`);
  }

  if (typeof updates.durationMinutes === 'number' && updates.durationMinutes > 0) {
    next.durationMinutes = updates.durationMinutes;
    next.expiresAt = now + updates.durationMinutes * 60 * 1000;
    const label =
      updates.durationMinutes >= 60
        ? `${updates.durationMinutes / 60} hour${updates.durationMinutes === 60 ? '' : 's'}`
        : `${updates.durationMinutes} minutes`;
    notices.push(`${actorName} reset room expiration to ${label} from now.`);
  }

  if (typeof updates.isLocked === 'boolean' && updates.isLocked !== room.isLocked) {
    next.isLocked = updates.isLocked;
    notices.push(
      updates.isLocked
        ? `${actorName} locked the room. No new participants can join.`
        : `${actorName} unlocked the room.`
    );
  }

  if (
    typeof updates.allowNewParticipants === 'boolean' &&
    updates.allowNewParticipants !== room.allowNewParticipants
  ) {
    next.allowNewParticipants = updates.allowNewParticipants;
    notices.push(
      updates.allowNewParticipants
        ? `${actorName} enabled new participants.`
        : `${actorName} paused new participants.`
    );
  }

  if (
    typeof updates.messageExpirationMinutes === 'number' &&
    updates.messageExpirationMinutes !== room.messageExpirationMinutes
  ) {
    next.messageExpirationMinutes = updates.messageExpirationMinutes;
    notices.push(
      updates.messageExpirationMinutes === 0
        ? `${actorName} set messages to match the room lifetime.`
        : `${actorName} set new messages to expire after ${
            updates.messageExpirationMinutes >= 60
              ? `${updates.messageExpirationMinutes / 60}h`
              : `${updates.messageExpirationMinutes}m`
          }.`
    );
  }

  if (notices.length > 0) {
    next.messages = [
      ...next.messages,
      ...notices.map((text, idx) => ({
        id: generateId(`sys${idx}`),
        type: 'system',
        text,
        createdAt: now + idx,
      })),
    ];
  }

  rooms[normalizedId] = next;
  saveRawRooms(rooms);
  return next;
}

export function leaveRoom(roomId, participantId, username) {
  const normalizedId = normalizeRoomId(roomId);
  const rooms = loadRawRooms();
  const room = rooms[normalizedId];
  clearRoomMembership(normalizedId);
  if (!room) return;

  const updatedParticipants = room.participants.filter(
    (p) => p.id !== participantId || p.isOwner
  ).map((p) => (p.id === participantId ? { ...p, isOnline: false } : p));

  rooms[normalizedId] = {
    ...room,
    participants: updatedParticipants,
    messages: [
      ...room.messages,
      {
        id: generateId('msg'),
        type: 'system',
        text: `${username || 'A participant'} left the room.`,
        createdAt: Date.now(),
      },
    ],
  };

  saveRawRooms(rooms);
}

export function destroyRoom(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  const rooms = loadRawRooms();
  delete rooms[normalizedId];
  saveRawRooms(rooms);
  clearRoomMembership(normalizedId);
}

export function purgeAllLocalData() {
  removeStorage(STORAGE_KEYS.rooms);
  removeStorage(STORAGE_KEYS.session);
  notifyRoomsChanged();
}

export function getRoomsChangeEventName() {
  return ROOMS_CHANGED_EVENT;
}
