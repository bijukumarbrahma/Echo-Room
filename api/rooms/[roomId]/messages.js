import { ensureDb, generateId, serializeMessage } from '../../_db.js';
import {
  allowMethods,
  cleanText,
  getRoomIdParam,
  parseJsonBody,
  sendJson,
} from '../../_http.js';

const MAX_ATTACHMENT_DATA_LENGTH = 3 * 1024 * 1024; // ~2 MB raw file in base64

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;

  const roomId = getRoomIdParam(req);
  if (!roomId) {
    sendJson(res, 400, { error: 'Missing room ID.' });
    return;
  }

  try {
    const sql = await ensureDb();
    const body = await parseJsonBody(req);
    const senderId = cleanText(body.senderId, 64);
    const text = String(body.text || '').trim().slice(0, 4000);
    const rawAttachment = body.attachment || null;

    if (!senderId) {
      sendJson(res, 401, { error: 'Join the room before sending messages.' });
      return;
    }

    let attachmentJson = null;
    if (rawAttachment && typeof rawAttachment === 'object' && rawAttachment.name) {
      const dataUrl =
        typeof rawAttachment.dataUrl === 'string' ? rawAttachment.dataUrl : null;
      if (dataUrl && dataUrl.length > MAX_ATTACHMENT_DATA_LENGTH) {
        sendJson(res, 413, { error: 'Attachment exceeds the 2 MB live upload limit.' });
        return;
      }
      attachmentJson = JSON.stringify({
        name: cleanText(rawAttachment.name, 120),
        size: Number(rawAttachment.size || 0),
        type: cleanText(rawAttachment.type || 'application/octet-stream', 100),
        dataUrl,
      });
    }

    if (!text && !attachmentJson) {
      sendJson(res, 400, { error: 'Message cannot be empty.' });
      return;
    }

    const roomRows = await sql`
      SELECT * FROM echo_rooms WHERE id = ${roomId} LIMIT 1
    `;
    if (roomRows.length === 0) {
      sendJson(res, 404, { error: 'Room not found or has expired.' });
      return;
    }

    const roomRow = roomRows[0];
    const now = Date.now();
    if (Number(roomRow.expires_at) <= now) {
      sendJson(res, 410, { error: 'This room has expired.' });
      return;
    }

    const memberRows = await sql`
      SELECT * FROM echo_participants WHERE room_id = ${roomId} AND id = ${senderId} LIMIT 1
    `;
    if (memberRows.length === 0) {
      sendJson(res, 403, { error: 'Join the room before sending messages.' });
      return;
    }

    const member = memberRows[0];
    const msgExpiryMinutes = Number(roomRow.message_expiration_minutes || 0);
    const expiresAt = msgExpiryMinutes > 0 ? now + msgExpiryMinutes * 60 * 1000 : null;
    const messageId = generateId('msg');

    const inserted = await sql`
      INSERT INTO echo_messages (
        id, room_id, type, sender_id, sender_name, sender_is_owner,
        text, attachment_json, created_at, expires_at
      ) VALUES (
        ${messageId}, ${roomId}, 'user', ${senderId}, ${member.username},
        ${Boolean(member.is_owner)}, ${text}, ${attachmentJson}, ${now}, ${expiresAt}
      )
      RETURNING *
    `;

    await sql`
      UPDATE echo_participants
      SET last_seen_at = ${now}, is_online = TRUE, typing_until = NULL
      WHERE room_id = ${roomId} AND id = ${senderId}
    `;

    sendJson(res, 201, { message: serializeMessage(inserted[0]) });
  } catch (err) {
    console.error('Error in /api/rooms/[roomId]/messages:', err);
    sendJson(res, 500, { error: 'Could not send message.' });
  }
}
