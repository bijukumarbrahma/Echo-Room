import { MAX_ATTACHMENT_SIZE_BYTES } from '../constants/room';
import { extractRoomId } from './format';

export function validateUsername(username) {
  const trimmed = (username || '').trim();
  if (!trimmed) return 'Choose an anonymous username.';
  if (trimmed.length < 2) return 'Username must be at least 2 characters.';
  if (trimmed.length > 24) return 'Username must be 24 characters or fewer.';
  return '';
}

export function validateRoomName(roomName) {
  const trimmed = (roomName || '').trim();
  if (!trimmed) return 'Enter a room name.';
  if (trimmed.length < 2) return 'Room name must be at least 2 characters.';
  if (trimmed.length > 48) return 'Room name must be 48 characters or fewer.';
  return '';
}

export function validateRoomIdInput(input) {
  const roomId = extractRoomId(input);
  if (!roomId) return 'Enter a room ID or invitation link.';
  if (roomId.length < 4) return 'That room ID looks too short.';
  return '';
}

export function validatePassword(password) {
  if (!password) return '';
  if (password.length < 4) return 'Password must be at least 4 characters.';
  if (password.length > 64) return 'Password must be 64 characters or fewer.';
  return '';
}

export function validateAttachment(file) {
  if (!file) return 'No file selected.';
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return 'File exceeds the 5 MB preview limit.';
  }
  return '';
}
