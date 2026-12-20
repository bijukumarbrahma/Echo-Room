import { ensureDb } from '../../_db.js';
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
    const body = await parseJsonBody(req);
    const userId = cleanText(body.userId, 64);
    const isTyping = Boolean(body.isTyping);

    if (!userId) {
      sendJson(res, 200, { ok: true });
      return;
    }

    const now = Date.now();
    const typingUntil = isTyping ? now + 4000 : null;

    await sql`
      UPDATE echo_participants
      SET typing_until = ${typingUntil}, last_seen_at = ${now}, is_online = TRUE
      WHERE room_id = ${roomId} AND id = ${userId}
    `;

    sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error('Error in /api/rooms/[roomId]/typing:', err);
    sendJson(res, 200, { ok: false });
  }
}
