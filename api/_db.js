import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export const SAMPLE_ROOM_ID = 'echo-7x4m-k9p2';

const ONLINE_WINDOW_MS = 25 * 1000;
const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

let cachedSql = null;
let initPromise = null;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

export function normalizeRoomId(value = '') {
  return String(value).toLowerCase().trim();
}

export function generateRandomChars(length = 4) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

export function generateRoomId() {
  return `echo-${generateRandomChars(4)}-${generateRandomChars(4)}`;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${generateRandomChars(8)}`;
}

export function generateOwnerToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function verifyOwnerToken(token, storedHash) {
  if (!token || !storedHash) return false;
  const tokenBuf = Buffer.from(String(token));
  const storedBuf = Buffer.from(String(storedHash));
  if (tokenBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, storedBuf);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

async function runSchemaInit(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS echo_rooms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 60,
      expires_at BIGINT NOT NULL,
      max_participants INTEGER NOT NULL DEFAULT 10,
      has_password BOOLEAN NOT NULL DEFAULT FALSE,
      password_hash TEXT,
      is_locked BOOLEAN NOT NULL DEFAULT FALSE,
      allow_new_participants BOOLEAN NOT NULL DEFAULT TRUE,
      message_expiration_minutes INTEGER NOT NULL DEFAULT 0,
      owner_id TEXT NOT NULL,
      owner_token_hash TEXT NOT NULL,
      is_sample BOOLEAN NOT NULL DEFAULT FALSE
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS echo_participants (
      room_id TEXT NOT NULL REFERENCES echo_rooms(id) ON DELETE CASCADE,
      id TEXT NOT NULL,
      username TEXT NOT NULL,
      is_owner BOOLEAN NOT NULL DEFAULT FALSE,
      is_online BOOLEAN NOT NULL DEFAULT TRUE,
      joined_at BIGINT NOT NULL,
      last_seen_at BIGINT NOT NULL,
      typing_until BIGINT,
      PRIMARY KEY (room_id, id)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS echo_messages (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL REFERENCES echo_rooms(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'user',
      sender_id TEXT,
      sender_name TEXT,
      sender_is_owner BOOLEAN NOT NULL DEFAULT FALSE,
      text TEXT NOT NULL DEFAULT '',
      attachment_json TEXT,
      created_at BIGINT NOT NULL,
      expires_at BIGINT
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_echo_messages_room_created
    ON echo_messages (room_id, created_at ASC)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_echo_participants_room
    ON echo_participants (room_id)
  `;
}

export async function ensureDb() {
  const sql = getSql();
  if (!initPromise) {
    initPromise = runSchemaInit(sql).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return sql;
}

export async function purgeExpiredData(sql, roomId = null) {
  const now = Date.now();
  // Delete expired non-sample rooms (messages & participants cascade automatically)
  await sql`
    DELETE FROM echo_rooms
    WHERE expires_at <= ${now} AND is_sample = FALSE
  `;
  if (roomId) {
    await sql`
      DELETE FROM echo_messages
      WHERE room_id = ${roomId} AND expires_at IS NOT NULL AND expires_at <= ${now}
    `;
  }
}

export async function ensureSampleRoom(sql) {
  const now = Date.now();
  const existing = await sql`
    SELECT id, expires_at FROM echo_rooms WHERE id = ${SAMPLE_ROOM_ID} LIMIT 1
  `;

  if (existing.length > 0 && Number(existing[0].expires_at) > now + 60 * 1000) {
    return;
  }

  if (existing.length > 0) {
    await sql`DELETE FROM echo_rooms WHERE id = ${SAMPLE_ROOM_ID}`;
  }

  const expiresAt = now + 24 * 60 * 60 * 1000;
  const ownerTokenHash = hashToken(generateOwnerToken());

  await sql`
    INSERT INTO echo_rooms (
      id, name, created_at, duration_minutes, expires_at,
      max_participants, has_password, password_hash,
      is_locked, allow_new_participants, message_expiration_minutes,
      owner_id, owner_token_hash, is_sample
    ) VALUES (
      ${SAMPLE_ROOM_ID}, 'Community Lounge', ${now}, 1440, ${expiresAt},
      50, FALSE, NULL,
      FALSE, TRUE, 0,
      'system_lounge', ${ownerTokenHash}, TRUE
    )
    ON CONFLICT (id) DO NOTHING
  `;

  await sql`
    INSERT INTO echo_messages (
      id, room_id, type, sender_id, sender_name, sender_is_owner, text, created_at
    ) VALUES (
      ${generateId('sys')}, ${SAMPLE_ROOM_ID}, 'system', NULL, NULL, FALSE,
      'Welcome to the shared live room. Messages sent here appear instantly for anyone who opens this link.',
      ${now}
    )
    ON CONFLICT (id) DO NOTHING
  `;
}

export function serializeParticipant(row, now = Date.now()) {
  const lastSeen = Number(row.last_seen_at || 0);
  const typingUntil = Number(row.typing_until || 0);
  const online = Boolean(row.is_online) && now - lastSeen <= ONLINE_WINDOW_MS;

  return {
    id: row.id,
    username: row.username,
    isOwner: Boolean(row.is_owner),
    isOnline: online,
    isTyping: online && typingUntil > now,
    joinedAt: Number(row.joined_at || 0),
    lastSeenAt: lastSeen,
  };
}

export function serializeMessage(row) {
  let attachment = null;
  if (row.attachment_json) {
    try {
      attachment = JSON.parse(row.attachment_json);
    } catch {
      attachment = null;
    }
  }
  return {
    id: row.id,
    type: row.type || 'user',
    senderId: row.sender_id || null,
    senderName: row.sender_name || null,
    senderIsOwner: Boolean(row.sender_is_owner),
    text: row.text || '',
    attachment,
    createdAt: Number(row.created_at || 0),
    expiresAt: row.expires_at ? Number(row.expires_at) : null,
  };
}

export function serializeRoom(row, participants = [], messages = []) {
  const now = Date.now();
  return {
    id: row.id,
    name: row.name,
    createdAt: Number(row.created_at || 0),
    durationMinutes: Number(row.duration_minutes || 60),
    expiresAt: Number(row.expires_at || 0),
    isExpired: Number(row.expires_at || 0) <= now,
    maxParticipants: Number(row.max_participants || 10),
    hasPassword: Boolean(row.has_password),
    isLocked: Boolean(row.is_locked),
    allowNewParticipants: row.allow_new_participants !== false,
    messageExpirationMinutes: Number(row.message_expiration_minutes || 0),
    ownerId: row.owner_id,
    isSample: Boolean(row.is_sample),
    participants,
    messages,
  };
}

export async function loadRoomSnapshot(sql, roomId, viewerUserId = '') {
  const rows = await sql`
    SELECT * FROM echo_rooms WHERE id = ${roomId} LIMIT 1
  `;
  if (rows.length === 0) return null;

  const roomRow = rows[0];
  const now = Date.now();

  await purgeExpiredData(sql, roomId);

  if (viewerUserId) {
    await sql`
      UPDATE echo_participants
      SET last_seen_at = ${now}, is_online = TRUE
      WHERE room_id = ${roomId} AND id = ${viewerUserId}
    `;
  }

  const participantRows = await sql`
    SELECT * FROM echo_participants
    WHERE room_id = ${roomId}
    ORDER BY is_owner DESC, joined_at ASC
  `;

  const participants = participantRows.map((row) => serializeParticipant(row, now));
  const messageRows = await sql`
    SELECT * FROM echo_messages
    WHERE room_id = ${roomId}
      AND (expires_at IS NULL OR expires_at > ${now})
    ORDER BY created_at ASC
    LIMIT 250
  `;
  const messages = messageRows.map(serializeMessage);

  return serializeRoom(roomRow, participants, messages);
}
