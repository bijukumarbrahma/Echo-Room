import {
  SAMPLE_ROOM_ID,
  ensureDb,
  ensureSampleRoom,
  generateId,
  generateOwnerToken,
  generateRoomId,
  hashPassword,
  hashToken,
  loadRoomSnapshot,
  purgeExpiredData,
  serializeParticipant,
} from '../_db.js';
import { allowMethods, cleanText, parseJsonBody, sendJson } from '../_http.js';

const ALLOWED_DURATIONS = new Set([15, 60, 360, 1440]);
const ALLOWED_CAPACITIES = new Set([2, 5, 10, 25, 50]);

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  try {
    const sql = await ensureDb();
    await purgeExpiredData(sql);
    await ensureSampleRoom(sql);

    if (req.method === 'GET') {
      const now = Date.now();
      const rows = await sql`
        SELECT * FROM echo_rooms
        WHERE id = ${SAMPLE_ROOM_ID} OR is_sample = TRUE
        ORDER BY created_at DESC
        LIMIT 5
      `;

      const rooms = [];
      for (const row of rows) {
        const participants = await sql`
          SELECT * FROM echo_participants WHERE room_id = ${row.id}
        `;
        const onlineCount = participants
          .map((p) => serializeParticipant(p, now))
          .filter((p) => p.isOnline).length;

        rooms.push({
          id: row.id,
          name: row.name,
          hasPassword: Boolean(row.has_password),
          isLocked: Boolean(row.is_locked),
          allowNewParticipants: row.allow_new_participants !== false,
          participantCount: onlineCount,
          maxParticipants: Number(row.max_participants || 50),
          expiresAt: Number(row.expires_at || 0),
          isSample: Boolean(row.is_sample),
        });
      }

      sendJson(res, 200, { rooms });
      return;
    }

    // POST — create a new room
    const body = await parseJsonBody(req);
    const name = cleanText(body.name, 48);
    const username = cleanText(body.username, 24);
    const ownerId = cleanText(body.ownerId, 64) || generateId('usr');
    const rawPassword = String(body.password || '').trim();
    const durationMinutes = ALLOWED_DURATIONS.has(Number(body.durationMinutes))
      ? Number(body.durationMinutes)
      : 60;
    const maxParticipants = ALLOWED_CAPACITIES.has(Number(body.maxParticipants))
      ? Number(body.maxParticipants)
      : 10;

    if (name.length < 2) {
      sendJson(res, 400, { error: 'Room name must be at least 2 characters.' });
      return;
    }
    if (username.length < 2) {
      sendJson(res, 400, { error: 'Username must be at least 2 characters.' });
      return;
    }
    if (rawPassword && (rawPassword.length < 4 || rawPassword.length > 64)) {
      sendJson(res, 400, { error: 'Password must be between 4 and 64 characters.' });
      return;
    }

    let roomId = generateRoomId();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const exists = await sql`SELECT 1 FROM echo_rooms WHERE id = ${roomId} LIMIT 1`;
      if (exists.length === 0) break;
      roomId = generateRoomId();
    }

    const now = Date.now();
    const expiresAt = now + durationMinutes * 60 * 1000;
    const ownerToken = generateOwnerToken();
    const ownerTokenHash = hashToken(ownerToken);
    const hasPassword = rawPassword.length > 0;
    const passwordHash = hasPassword ? hashPassword(rawPassword) : null;

    await sql`
      INSERT INTO echo_rooms (
        id, name, created_at, duration_minutes, expires_at,
        max_participants, has_password, password_hash,
        is_locked, allow_new_participants, message_expiration_minutes,
        owner_id, owner_token_hash, is_sample
      ) VALUES (
        ${roomId}, ${name}, ${now}, ${durationMinutes}, ${expiresAt},
        ${maxParticipants}, ${hasPassword}, ${passwordHash},
        FALSE, TRUE, 0,
        ${ownerId}, ${ownerTokenHash}, FALSE
      )
    `;

    await sql`
      INSERT INTO echo_participants (
        room_id, id, username, is_owner, is_online, joined_at, last_seen_at
      ) VALUES (
        ${roomId}, ${ownerId}, ${username}, TRUE, TRUE, ${now}, ${now}
      )
    `;

    const durationLabel =
      durationMinutes >= 60
        ? `${durationMinutes / 60} hour${durationMinutes === 60 ? '' : 's'}`
        : `${durationMinutes} minutes`;

    await sql`
      INSERT INTO echo_messages (
        id, room_id, type, text, created_at
      ) VALUES (
        ${generateId('sys')}, ${roomId}, 'system',
        ${`${username} created this room. It will automatically expire in ${durationLabel}.`},
        ${now}
      )
    `;

    const room = await loadRoomSnapshot(sql, roomId, ownerId);

    sendJson(res, 201, {
      room,
      ownerToken,
      participantId: ownerId,
    });
  } catch (err) {
    console.error('Error in /api/rooms:', err);
    sendJson(res, 500, { error: 'Server error while accessing rooms.' });
  }
}
