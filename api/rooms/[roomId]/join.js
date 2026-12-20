import {
  SAMPLE_ROOM_ID,
  ensureDb,
  ensureSampleRoom,
  generateId,
  loadRoomSnapshot,
  purgeExpiredData,
  serializeParticipant,
  verifyPassword,
} from '../../_db.js';
import {
  allowMethods,
  cleanText,
  getRoomIdParam,
  parseJsonBody,
  sendJson,
} from '../../_http.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;

  const roomId = getRoomIdParam(req);
  if (!roomId) {
    sendJson(res, 400, { error: 'Missing room ID.' });
    return;
  }

  try {
    const sql = await ensureDb();
    await purgeExpiredData(sql, roomId);
    if (roomId === SAMPLE_ROOM_ID) {
      await ensureSampleRoom(sql);
    }

    const body = await parseJsonBody(req);
    const username = cleanText(body.username, 24);
    const userId = cleanText(body.userId, 64) || generateId('usr');
    const password = String(body.password || '').trim();

    if (username.length < 2) {
      sendJson(res, 400, { error: 'Username must be at least 2 characters.' });
      return;
    }

    const roomRows = await sql`
      SELECT * FROM echo_rooms WHERE id = ${roomId} LIMIT 1
    `;
    if (roomRows.length === 0) {
      sendJson(res, 404, { error: 'Room not found. Check the room ID or create a new room.' });
      return;
    }

    const roomRow = roomRows[0];
    const now = Date.now();

    if (Number(roomRow.expires_at) <= now) {
      sendJson(res, 410, { error: 'This room has expired and is no longer available.' });
      return;
    }

    const existingRows = await sql`
      SELECT * FROM echo_participants WHERE room_id = ${roomId}
    `;
    const existingMember = existingRows.find((p) => p.id === userId);

    if (!existingMember) {
      if (roomRow.is_locked) {
        sendJson(res, 403, { error: 'This room is currently locked by the owner.' });
        return;
      }
      if (roomRow.allow_new_participants === false) {
        sendJson(res, 403, { error: 'New participants are currently disabled for this room.' });
        return;
      }
      const onlineCount = existingRows
        .map((p) => serializeParticipant(p, now))
        .filter((p) => p.isOnline).length;
      if (onlineCount >= Number(roomRow.max_participants || 10)) {
        sendJson(res, 403, { error: 'This room has reached its maximum participant limit.' });
        return;
      }
      if (roomRow.has_password) {
        if (!password) {
          sendJson(res, 401, {
            error: 'This room requires a password.',
            needsPassword: true,
          });
          return;
        }
        if (!verifyPassword(password, roomRow.password_hash)) {
          sendJson(res, 401, {
            error: 'Incorrect room password. Please try again.',
            needsPassword: true,
          });
          return;
        }
      }
    }

    const isOwner = Boolean(existingMember?.is_owner || roomRow.owner_id === userId);

    if (existingMember) {
      await sql`
        UPDATE echo_participants
        SET username = ${username}, is_online = TRUE, last_seen_at = ${now}
        WHERE room_id = ${roomId} AND id = ${userId}
      `;
    } else {
      await sql`
        INSERT INTO echo_participants (
          room_id, id, username, is_owner, is_online, joined_at, last_seen_at
        ) VALUES (
          ${roomId}, ${userId}, ${username}, ${isOwner}, TRUE, ${now}, ${now}
        )
      `;

      await sql`
        INSERT INTO echo_messages (id, room_id, type, text, created_at)
        VALUES (
          ${generateId('sys')}, ${roomId}, 'system',
          ${`${username} joined the room.`},
          ${now}
        )
      `;
    }

    const room = await loadRoomSnapshot(sql, roomId, userId);

    sendJson(res, 200, {
      ok: true,
      room,
      participantId: userId,
      isOwner,
    });
  } catch (err) {
    console.error('Error in /api/rooms/[roomId]/join:', err);
    sendJson(res, 500, { error: 'Server error while joining room.' });
  }
}
