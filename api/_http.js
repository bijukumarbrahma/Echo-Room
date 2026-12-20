export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function allowMethods(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    sendJson(res, 405, { error: `Method ${req.method} not allowed.` });
    return false;
  }
  return true;
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      // Guard against oversized payloads (~3.5 MB cap)
      if (data.length > 3.5 * 1024 * 1024) {
        req.destroy();
        resolve({});
      }
    });
    req.on('end', () => {
      if (!data.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export function getRoomIdParam(req) {
  const raw = req.query?.roomId;
  if (Array.isArray(raw)) return String(raw[0] || '').toLowerCase().trim();
  if (typeof raw === 'string' && raw.trim()) return raw.toLowerCase().trim();

  // Fallback parsing from req.url if needed
  const match = String(req.url || '').match(/\/api\/rooms\/([^/?]+)/i);
  return match ? decodeURIComponent(match[1]).toLowerCase().trim() : '';
}

export function cleanText(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}
