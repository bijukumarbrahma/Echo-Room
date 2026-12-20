import { STORAGE_KEYS } from '../constants/room';
import { generateId } from '../utils/id';
import { readStorage, writeStorage } from '../utils/storage';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function normalizeRoomId(roomId = '') {
  return String(roomId).toLowerCase().trim();
}

async function apiRequest(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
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

export function getJoinedRoomIds() {
  const session = ensureSession();
  return Object.keys(session.memberships || {});
}

export async function listActiveRooms() {
  try {
    const res = await apiRequest('/rooms');
    if (!res.ok) return [];
    return res.data?.rooms || [];
  } catch {
    return [];
  }
}

export async function getRoomPreview(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId || normalizedId.length < 4) return null;
  try {
    const session = ensureSession();
    const res = await apiRequest(
      `/rooms/${encodeURIComponent(normalizedId)}?preview=1&userId=${encodeURIComponent(
        session.userId
      )}`
    );
    if (!res.ok) return null;
    return res.data?.preview || null;
  } catch {
    return null;
  }
}

export async function fetchRoomState(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) return { status: 'not_found', room: null, isMember: false };

  const session = ensureSession();
  const membership = session.memberships[normalizedId] || null;
  const userId = membership?.participantId || session.userId;

  const res = await apiRequest(
    `/rooms/${encodeURIComponent(normalizedId)}?userId=${encodeURIComponent(userId)}`
  );

  if (res.status === 404) {
    return { status: 'not_found', room: null, isMember: false };
  }
  if (!res.ok) {
    return {
      status: 'error',
      error: res.data?.error || 'Could not reach room server.',
      room: null,
      isMember: false,
    };
  }

  if (res.data?.isMember && res.data?.room) {
    return { status: 'ok', room: res.data.room, isMember: true };
  }

  return {
    status: 'not_member',
    room: res.data?.preview || null,
    isMember: false,
  };
}

export async function createRoom({
  name,
  username,
  durationMinutes = 60,
  maxParticipants = 10,
  password = '',
}) {
  const session = ensureSession();
  const res = await apiRequest('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      name: name.trim(),
      username: username.trim(),
      durationMinutes: Number(durationMinutes),
      maxParticipants: Number(maxParticipants),
      password: (password || '').trim(),
      ownerId: session.userId,
    }),
  });

  if (!res.ok || !res.data?.room) {
    throw new Error(res.data?.error || 'Could not create room. Please try again.');
  }

  const { room, ownerToken, participantId } = res.data;

  setRoomMembership(room.id, {
    participantId: participantId || session.userId,
    username: username.trim(),
    isOwner: true,
    ownerToken,
    joinedAt: Date.now(),
  });

  return room;
}

export async function validateAndJoinRoom({ roomId, username, password = '' }) {
  const normalizedId = normalizeRoomId(roomId);
  if (!normalizedId) {
    return { ok: false, error: 'Enter a valid room ID.' };
  }

  try {
    const session = ensureSession();
    const res = await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}/join`, {
      method: 'POST',
      body: JSON.stringify({
        username: username.trim(),
        userId: session.userId,
        password: (password || '').trim(),
      }),
    });

    if (!res.ok || !res.data?.room) {
      return {
        ok: false,
        error: res.data?.error || 'Could not join room. Check the ID and try again.',
        needsPassword: Boolean(res.data?.needsPassword),
      };
    }

    const existingMembership = getRoomMembership(normalizedId);
    setRoomMembership(normalizedId, {
      participantId: res.data.participantId || session.userId,
      username: username.trim(),
      isOwner: Boolean(res.data.isOwner),
      ownerToken: existingMembership?.ownerToken || null,
      joinedAt: existingMembership?.joinedAt || Date.now(),
    });

    return { ok: true, room: res.data.room };
  } catch {
    return {
      ok: false,
      error: 'Network error while joining room. Please check your connection and retry.',
    };
  }
}

export async function sendMessage(roomId, { text, attachment = null }) {
  const normalizedId = normalizeRoomId(roomId);
  const membership = getRoomMembership(normalizedId);
  if (!membership) {
    return { ok: false, error: 'Join the room before sending messages.' };
  }

  try {
    const res = await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        senderId: membership.participantId,
        text: (text || '').trim(),
        attachment,
      }),
    });

    if (!res.ok || !res.data?.message) {
      return { ok: false, error: res.data?.error || 'Could not send message.' };
    }

    return { ok: true, message: res.data.message };
  } catch {
    return { ok: false, error: 'Network error. Message was not sent.' };
  }
}

export async function sendTypingStatus(roomId, isTyping) {
  const normalizedId = normalizeRoomId(roomId);
  const membership = getRoomMembership(normalizedId);
  if (!membership) return;

  try {
    await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}/typing`, {
      method: 'POST',
      body: JSON.stringify({
        userId: membership.participantId,
        isTyping: Boolean(isTyping),
      }),
    });
  } catch {
    // Non-critical typing signal
  }
}

export async function updateRoomSettings(roomId, updates, actorName = 'Room owner') {
  const normalizedId = normalizeRoomId(roomId);
  const membership = getRoomMembership(normalizedId);

  try {
    const res = await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}`, {
      method: 'PATCH',
      headers: membership?.ownerToken
        ? { 'X-Owner-Token': membership.ownerToken }
        : {},
      body: JSON.stringify({
        ...updates,
        actorName,
        ownerToken: membership?.ownerToken || '',
      }),
    });

    if (!res.ok || !res.data?.room) {
      return { ok: false, error: res.data?.error || 'Could not save room settings.' };
    }

    return { ok: true, room: res.data.room };
  } catch {
    return { ok: false, error: 'Network error while saving settings.' };
  }
}

export async function leaveRoom(roomId, participantId, username) {
  const normalizedId = normalizeRoomId(roomId);
  clearRoomMembership(normalizedId);

  try {
    await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}/leave`, {
      method: 'POST',
      body: JSON.stringify({
        userId: participantId,
        username,
      }),
    });
  } catch {
    // Ignore leave network errors
  }
}

export async function destroyRoom(roomId) {
  const normalizedId = normalizeRoomId(roomId);
  const membership = getRoomMembership(normalizedId);

  try {
    const res = await apiRequest(`/rooms/${encodeURIComponent(normalizedId)}`, {
      method: 'DELETE',
      headers: membership?.ownerToken
        ? { 'X-Owner-Token': membership.ownerToken }
        : {},
      body: JSON.stringify({
        ownerToken: membership?.ownerToken || '',
      }),
    });

    if (!res.ok) {
      return { ok: false, error: res.data?.error || 'Could not destroy room.' };
    }

    clearRoomMembership(normalizedId);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while destroying room.' };
  }
}
