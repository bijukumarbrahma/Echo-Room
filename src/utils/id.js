import { ALIAS_ADJECTIVES, ALIAS_NOUNS } from '../constants/room';

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function randomChars(length) {
  const values = new Uint32Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(values);
  } else {
    for (let i = 0; i < length; i += 1) {
      values[i] = Math.floor(Math.random() * ID_ALPHABET.length);
    }
  }
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += ID_ALPHABET[values[i] % ID_ALPHABET.length];
  }
  return result;
}

export function generateRoomId() {
  return `echo-${randomChars(4)}-${randomChars(4)}`;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${randomChars(6)}`;
}

export function generateAlias() {
  const adj = ALIAS_ADJECTIVES[Math.floor(Math.random() * ALIAS_ADJECTIVES.length)];
  const noun = ALIAS_NOUNS[Math.floor(Math.random() * ALIAS_NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${adj}${noun}${num}`;
}

export function getInitials(name = '') {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  const camelParts = cleaned.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_-]+/);
  if (camelParts.length >= 2) {
    return `${camelParts[0][0]}${camelParts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
