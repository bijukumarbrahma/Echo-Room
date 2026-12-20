import {
  SAMPLE_ROOM_ID,
  ensureDb,
  ensureSampleRoom,
  generateId,
  hashToken,
  loadRoomSnapshot,
  purgeExpiredData,
  serializeParticipant,
  verifyOwnerToken,
} from '../../_db.js';
import {
  allowMethods,
  cleanText,
  getRoomIdParam,
  parseJsonBody,
  sendJson,
} from '../../_http.js';

const ALLOWED_DURATIONS = new Set([15, 60, 360, 1440]);
const ALLOWED_MSG_EXPIRIES = new Set([0, 1, 5, 60, 360]);

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'PATCH', 'DELETE'])) return;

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

    const roomRows = await sql`
      SELECT * FROM echo_rooms WHERE id = ${roomId} LIMIT 1
    `;
    if (roomRows.length === 0) {
      sendJson(res, 404, { error: 'Room not found or has expired.' });
      return;
    }

    const roomRow = roomRows[0];

    if (req.method === 'GET') {
      const previewOnly = String(req.query?.preview || '') === '1';
      const userId = cleanText(req.query?.userId || '', 64);
      const now = Date.now();

      const participantRows = await sql`
        SELECT * FROM echo_participants WHERE room_id = ${roomId}
      `;
      const participants = participantRows.map((p) => serializeParticipant(p, now));
      const isMember = Boolean(
        userId && participantRows.some((p) => p.id === userId)
      );

      if (previewOnly || !isMember) {
        sendJson(res, 200, {
          preview: {
            id: roomRow.id,
            name: roomRow.name,
            hasPassword: Boolean(roomRow.has_password),
            isReturningMember: isMember,
            isLocked: Boolean(roomRow.is_locked),
            allowNewParticipants: roomRow.allow_new_participants !== false,
            participantCount: participants.filter((p) => p.isOnline).length,
            maxParticipants: Number(roomRow.max_participants || 10),
            expiresAt: Number(roomRow.expires_at || 0),
            isExpired: Number(roomRow.expires_at || 0) <= now,
            isSample: Boolean(roomRow.is_sample),
          },
          isMember,
        });
        return;
      }

      const room = await loadRoomSnapshot(sql, roomId, userId);
      sendJson(res, 200, { room, isMember: true });
      return;
    }

    // PATCH or DELETE — requires valid ownerToken
    const body = await parseJsonBody(req);
    const ownerToken = String(req.headers['x-owner-token'] || body.ownerToken || '').trim();
    const isAuthorized =
      Boolean(ownerToken) &&
      verifyOwnerToken(hashToken(ownerToken), roomRow.owner_token_hash);

    if (!isAuthorized) {
      sendJson(res, 403, { error: 'Only the room owner can modify or destroy this room.' });
      return;
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM echo_rooms WHERE id = ${roomId}`;
      sendJson(res, 200, { ok: true });
      return;
    }

    // PATCH — update room settings
    const now = Date.now();
    const actorName = cleanText(body.actorName || 'Room owner', 24) || 'Room owner';
    const notices = [];

    let nextName = roomRow.name;
    let nextDuration = Number(roomRow.duration_minutes || 60);
    let nextExpiresAt = Number(roomRow.expires_at || now);
    let nextLocked = Boolean(roomRow.is_locked);
    let nextAllowNew = roomRow.allow_new_participants !== false;
    let nextMsgExpiry = Number(roomRow.message_expiration_minutes || 0);

    if (typeof body.name === 'string') {
      const candidate = cleanText(body.name, 48);
      if (candidate.length >= 2 && candidate !== roomRow.name) {
        nextName = candidate;
        notices.push(`${actorName} renamed the room to "${nextName}".`);
      }
    }

    if (
      typeof body.durationMinutes === 'number' &&
      ALLOWED_DURATIONS.has(body.durationMinutes)
    ) {
      nextDuration = body.durationMinutes;
      nextExpiresAt = now + nextDuration * 60 * 1000;
      const label =
        nextDuration >= 60
          ? `${nextDuration / 60} hour${nextDuration === 60 ? '' : 's'}`
          : `${nextDuration} minutes`;
      notices.push(`${actorName} reset room expiration to ${label} from now.`);
    }

    if (typeof body.isLocked === 'boolean' && body.isLocked !== nextLocked) {
      nextLocked = body.isLocked;
      notices.push(
        nextLocked
          ? `${actorName} locked the room. No new participants can join.`
          : `${actorName} unlocked the room.`
      );
    }

    if (
      typeof body.allowNewParticipants === 'boolean' &&
      body.allowNewParticipants !== nextAllowNew
    ) {
      nextAllowNew = body.allowNewParticipants;
      notices.push(
        nextAllowNew
          ? `${actorName} enabled new participants.`
          : `${actorName} paused new participants.`
      );
    }

    if (
      typeof body.messageExpirationMinutes === 'number' &&
      ALLOWED_MSG_EXPIRIES.has(body.messageExpirationMinutes) &&
      body.messageExpirationMinutes !== nextMsgExpiry
    ) {
      nextMsgExpiry = body.messageExpirationMinutes;
      notices.push(
        nextMsgExpiry === 0
          ? `${actorName} set messages to match the room lifetime.`
          : `${actorName} set new messages to expire after ${
              nextMsgExpiry >= 60 ? `${nextMsgExpiry / 60}h` : `${nextMsgExpiry}m`
            }.`
      );
    }

    await sql`
      UPDATE echo_rooms
      SET name = ${nextName},
          duration_minutes = ${nextDuration},
          expires_at = ${nextExpiresAt},
          is_locked = ${nextLocked},
          allow_new_participants = ${nextAllowNew},
          message_expiration_minutes = ${nextMsgExpiry}
      WHERE id = ${roomId}
    `;

    for (let i = 0; i < notices.length; i += 1) {
      await sql`
        INSERT INTO echo_messages (id, room_id, type, text, created_at)
        VALUES (${generateId(`sys${i}`)}, ${roomId}, 'system', ${notices[i]}, ${now + i})
      `;
    }

    const updatedRoom = await loadRoomSnapshot(sql, roomId, roomRow.owner_id);
    sendJson(res, 200, { room: updatedRoom });
  } catch (err) {
    console.error('Error in /api/rooms/[roomId]:', err);
    sendJson(res, 500, { error: 'Server error while loading room.' });
  }
}
