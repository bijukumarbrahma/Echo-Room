import { ensureDb, generateId } from '../../_db.js';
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
    const username = cleanText(body.username || 'A participant', 24);

    if (!userId) {
      sendJson(res, 200, { ok: true });
      return;
    }

    const existing = await sql`
      SELECT * FROM echo_participants WHERE room_id = ${roomId} AND id = ${userId} LIMIT 1
    `;

    if (existing.length > 0) {
      if (existing[0].is_owner) {
        await sql`
          UPDATE echo_participants
          SET is_online = FALSE, typing_until = NULL
          WHERE room_id = ${roomId} AND id = ${userId}
        `;
      } else {
        await sql`
          DELETE FROM echo_participants
          WHERE room_id = ${roomId} AND id = ${userId}
        `;
      }

      await sql`
        INSERT INTO echo_messages (id, room_id, type, text, created_at)
        VALUES (
          ${generateId('sys')}, ${roomId}, 'system',
          ${`${existing[0].username || username} left the room.`},
          ${Date.now()}
        )
      `;
    }

    sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error('Error in /api/rooms/[roomId]/leave:', err);
    sendJson(res, 500, { error: 'Server error while leaving room.' });
  }
}
